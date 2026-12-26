import json
import os
import struct
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts.import_meshy_glb import (
    MCP_VERSION, MeshyRemoteMCP, MeshyError, _preflight, import_one,
    load_manifest, validate_download_url, validate_glb, validate_output_path,
)


def make_glb(binary=b""):
    payload = json.dumps({"asset": {"version": "2.0"}}, separators=(",", ":")).encode()
    payload += b" " * ((4 - len(payload) % 4) % 4)
    chunks = struct.pack("<II", len(payload), 0x4E4F534A) + payload
    if binary:
        binary += b"\0" * ((4 - len(binary) % 4) % 4)
        chunks += struct.pack("<II", len(binary), 0x004E4942) + binary
    return struct.pack("<4sII", b"glTF", 2, 12 + len(chunks)) + chunks


class MCPTests(unittest.TestCase):
    def test_current_protocol_lists_tools_without_initialize(self):
        with patch.object(MeshyRemoteMCP, "_request", return_value={"result": {"tools": [{"name": "get_task"}]}}) as call:
            client = MeshyRemoteMCP("msy-test")
        self.assertEqual(client.tools, [{"name": "get_task"}])
        self.assertEqual(call.call_args.args[0], "tools/list")

    def test_request_adds_protocol_metadata_and_tool_name_header(self):
        with patch("scripts.import_meshy_glb.urllib.request.urlopen") as opener:
            response = opener.return_value.__enter__.return_value
            response.read.return_value = b'{"jsonrpc":"2.0","id":1,"result":{}}'
            response.headers.get.side_effect = lambda k, d="": d if k == "Content-Type" else ""
            client = MeshyRemoteMCP("msy-test")
            request = opener.call_args.args[0]
            sent = json.loads(request.data)
        self.assertEqual(request.get_header("Mcp-method"), "tools/list")
        self.assertIsNone(request.get_header("Mcp-name"))
        self.assertEqual(sent["params"]["_meta"]["io.modelcontextprotocol/protocolVersion"], MCP_VERSION)

    def test_tool_call_uses_tool_name_header_and_arguments(self):
        client = object.__new__(MeshyRemoteMCP)
        client.endpoint = "https://mcp.meshy.ai/mcp"
        client.api_key = "msy-test"
        client.request_id = 0
        client.client_info = {"name": "test", "version": "1"}
        client.tools = [{"name": "get_task", "inputSchema": {"type": "object", "properties": {"task_id": {"type": "string"}}}}]
        with patch.object(MeshyRemoteMCP, "_request", return_value={"result": {"structuredContent": {"status": "SUCCEEDED"}}}) as call:
            self.assertEqual(client.call("get_task", {"task_id": "t1"}), {"status": "SUCCEEDED"})
        self.assertEqual(call.call_args.args[:2], ("tools/call", {"name": "get_task", "arguments": {"task_id": "t1"}}))
        self.assertEqual(call.call_args.args[2], "get_task")
        self.assertEqual(call.call_args.args[3], {"type": "object", "properties": {"task_id": {"type": "string"}}})

    def test_builds_required_custom_parameter_header(self):
        schema = {"type": "object", "properties": {
            "label": {"type": "string", "x-mcp-header": "Label"},
            "options": {"type": "object", "properties": {
                "region": {"type": "string", "x-mcp-header": "Region"}
            }}
        }}
        headers = MeshyRemoteMCP._parameter_headers(schema, {"label": "hello", "options": {"region": "東京"}})
        self.assertEqual(headers["Mcp-Param-Label"], "hello")
        self.assertEqual(headers["Mcp-Param-Region"], "=?base64?5p2x5Lqs?=")

    def test_rejects_meshy_tool_error(self):
        client = object.__new__(MeshyRemoteMCP)
        client.tools = [{"name": "get_task", "inputSchema": {"type": "object", "properties": {}}}]
        client._request = lambda *a, **k: {"result": {"isError": True, "content": [{"text": "task denied"}]}}
        with self.assertRaisesRegex(MeshyError, "task denied"):
            client.call("get_task", {"task_id": "x"})


class ValidationTests(unittest.TestCase):
    def test_validates_glb_json_and_binary_chunks(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "ok.glb"
            path.write_bytes(make_glb(b"mesh"))
            validate_glb(path)

    def test_rejects_bad_glb_header(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "bad.glb"
            data = bytearray(make_glb())
            data[:4] = b"nope"
            path.write_bytes(data)
            with self.assertRaisesRegex(ValueError, "header"):
                validate_glb(path)

    def test_rejects_non_object_asset_metadata(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "bad.glb"
            document = json.dumps({"asset": []}, separators=(",", ":")).encode()
            document += b" " * ((4 - len(document) % 4) % 4)
            raw = struct.pack("<II", len(document), 0x4E4F534A) + document
            path.write_bytes(struct.pack("<4sII", b"glTF", 2, 12 + len(raw)) + raw)
            with self.assertRaisesRegex(ValueError, "asset.version"):
                validate_glb(path)

    def test_rejects_bad_glb_json(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "bad.glb"
            raw = b"{bad-json}" + b" " * 2
            path.write_bytes(struct.pack("<4sII", b"glTF", 2, 20 + len(raw)) + struct.pack("<II", len(raw), 0x4E4F534A) + raw)
            with self.assertRaisesRegex(ValueError, "JSON"):
                validate_glb(path)

    def test_output_path_must_be_under_public_assets(self):
        self.assertEqual(validate_output_path("public/assets/tree.glb"), Path("public/assets/tree.glb"))
        for value in ("../a.glb", "/tmp/a.glb", "public/assets/../a.glb", "public/assets/a.gltf", "src/a.glb"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                validate_output_path(value)

    def test_download_url_requires_https_and_meshy_cdn_host(self):
        validate_download_url("https://assets.meshy.ai/a.glb?sig=not-logged")
        validate_download_url("https://bucket.s3.amazonaws.com/a.glb")
        for value in ("http://assets.meshy.ai/a.glb", "https://evil.example/a.glb"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                validate_download_url(value)

    def test_manifest_rejects_duplicate_and_unsafe_destinations(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "manifest.json"
            path.write_text(json.dumps({"assets": [
                {"task_id": "x", "output_path": "public/assets/a.glb"},
                {"task_id": "y", "output_path": "public/assets/a.glb"},
            ]}))
            with self.assertRaisesRegex(ValueError, "Duplicate"):
                load_manifest(path)
            path.write_text(json.dumps({"assets": [{"task_id": "x", "output_path": "../a.glb"}]}))
            with self.assertRaises(ValueError):
                load_manifest(path)

    def test_preflight_validates_and_skips_existing_files(self):
        with tempfile.TemporaryDirectory() as temp:
            old = os.getcwd()
            os.chdir(temp)
            self.addCleanup(os.chdir, old)
            Path("public/assets").mkdir(parents=True)
            Path("public/assets/old.glb").write_bytes(make_glb())
            assets = [{"task_id": "old", "output_path": "public/assets/old.glb"},
                      {"task_id": "new", "output_path": "public/assets/new.glb"}]
            self.assertEqual([x["task_id"] for x in _preflight(assets)], ["new"])


class ImportTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.old = os.getcwd()
        os.chdir(self.temp.name)
        self.addCleanup(self.cleanup)

    def cleanup(self):
        os.chdir(self.old)
        self.temp.cleanup()

    def test_existing_valid_glb_reuses_without_meshy_calls(self):
        path = Path("public/assets/tree.glb")
        path.parent.mkdir(parents=True)
        path.write_bytes(make_glb())
        class NeverCall:
            def call(self, *args):
                self.fail("Meshy should not be called for an existing asset")
        self.assertFalse(import_one(NeverCall(), {"task_id": "x", "output_path": str(path)}, 10000))

    def test_empty_existing_file_is_not_reused(self):
        path = Path("public/assets/tree.glb")
        path.parent.mkdir(parents=True)
        path.write_bytes(b"")
        with self.assertRaisesRegex(ValueError, "empty"):
            import_one(object(), {"task_id": "x", "output_path": str(path)}, 10000)

    def test_import_calls_get_task_then_download_model_and_validates(self):
        calls = []
        class FakeClient:
            def call(self, name, args):
                calls.append((name, args))
                return {"status": "SUCCEEDED"} if name == "get_task" else {"url": "https://assets.meshy.ai/signed.glb"}
        def fake_download(url, path, max_bytes):
            path.write_bytes(make_glb(b"tree"))
        with patch("scripts.import_meshy_glb.download_glb", side_effect=fake_download):
            self.assertTrue(import_one(FakeClient(), {"task_id": "x", "task_type": "text-to-3d-refine", "output_path": "public/assets/tree.glb"}, 10000))
        self.assertEqual(calls, [
            ("get_task", {"task_id": "x", "task_type": "text-to-3d-refine"}),
            ("download_model", {"task_id": "x", "format": "glb"}),
        ])
        validate_glb(Path("public/assets/tree.glb"))

    def test_animation_option_is_sent_to_download_model(self):
        calls = []
        class FakeClient:
            def call(self, name, args):
                calls.append((name, args))
                return {"status": "SUCCEEDED"} if name == "get_task" else {"url": "https://assets.meshy.ai/run.glb"}
        with patch("scripts.import_meshy_glb.download_glb", side_effect=lambda u, p, m: p.write_bytes(make_glb())):
            import_one(FakeClient(), {"task_id": "rig", "output_path": "public/assets/run.glb", "animation": "running"}, 10000)
        self.assertEqual(calls[1][1]["animation"], "running")

    def test_task_must_be_succeeded_before_download(self):
        class InProgress:
            def call(self, name, args):
                return {"status": "IN_PROGRESS"}
        with self.assertRaisesRegex(MeshyError, "not SUCCEEDED"):
            import_one(InProgress(), {"task_id": "x", "output_path": "public/assets/tree.glb"}, 10000)
        self.assertFalse(Path("public/assets/tree.glb").exists())


if __name__ == "__main__":
    unittest.main()
