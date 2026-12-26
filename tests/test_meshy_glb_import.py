import json
import struct
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

from scripts.import_meshy_glb import (
    MeshyRemoteMCP, import_one, load_manifest, validate_glb, validate_path, validate_url
)


def make_glb() -> bytes:
    document = json.dumps({"asset": {"version": "2.0"}}).encode()
    document += b" " * ((4 - len(document) % 4) % 4)
    chunk = struct.pack("<II", len(document), 0x4E4F534A) + document
    return struct.pack("<4sII", b"glTF", 2, 12 + len(chunk)) + chunk


class MCPTests(unittest.TestCase):
    @patch("scripts.import_meshy_glb.urllib.request.urlopen")
    def test_current_protocol_headers_and_metadata(self, open_url):
        response = Mock()
        response.read.return_value = json.dumps({"jsonrpc": "2.0", "id": 1, "result": {"tools": []}}).encode()
        response.headers.get.side_effect = lambda key, default=None: "application/json" if key == "Content-Type" else default
        open_url.return_value.__enter__.return_value = response
        client = MeshyRemoteMCP("secret")
        request = open_url.call_args.args[0]
        payload = json.loads(request.data)
        self.assertEqual(request.get_header("Mcp-method"), "tools/list")
        self.assertEqual(payload["params"]["_meta"]["io.modelcontextprotocol/protocolVersion"], "2026-07-28")
        self.assertNotIn("secret", json.dumps(payload))

    def test_tool_result_unwraps_structured_content(self):
        client = object.__new__(MeshyRemoteMCP)
        client.request = Mock(return_value={"result": {"structuredContent": {"status": "SUCCEEDED"}}})
        self.assertEqual(client.call_tool("get_task", {"task_id": "x"}), {"status": "SUCCEEDED"})

    def test_tool_error_is_not_silently_accepted(self):
        client = object.__new__(MeshyRemoteMCP)
        client.request = Mock(return_value={"result": {"isError": True}})
        with self.assertRaises(RuntimeError):
            client.call_tool("get_task", {})


class ValidationTests(unittest.TestCase):
    def test_safe_asset_path(self):
        self.assertEqual(str(validate_path("public/assets/tree.glb")), "public/assets/tree.glb")

    def test_rejects_traversal_and_non_asset_paths(self):
        for value in ("../tree.glb", "public/assets/../tree.glb", "src/tree.glb", "/public/assets/a.glb"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                validate_path(value)

    def test_validates_https_and_host(self):
        validate_url("https://assets.meshy.ai/model.glb?sig=x")
        with self.assertRaises(ValueError):
            validate_url("https://evil.example/model.glb")

    def test_glb_validation(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "model.glb"
            path.write_bytes(make_glb())
            validate_glb(path)
            path.write_bytes(b"not glb")
            with self.assertRaises(ValueError):
                validate_glb(path)

    def test_manifest_duplicate_destinations_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "manifest.json"
            item = {"task_id": "task-1", "output_path": "public/assets/a.glb"}
            path.write_text(json.dumps({"assets": [item, item]}))
            with self.assertRaises(ValueError):
                load_manifest(path)


class ImportTests(unittest.TestCase):
    def test_existing_valid_glb_is_reused_without_meshy_calls(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "existing.glb"
            path.write_bytes(make_glb())
            client = Mock()
            with patch("scripts.import_meshy_glb.validate_path", return_value=path):
                self.assertFalse(import_one(client, {"task_id": "task", "output_path": "public/assets/existing.glb"}, 1000))
            client.call_tool.assert_not_called()

    def test_only_succeeded_tasks_are_downloaded(self):
        client = Mock()
        client.call_tool.return_value = {"status": "IN_PROGRESS"}
        with tempfile.TemporaryDirectory() as folder:
            with patch("scripts.import_meshy_glb.validate_path", return_value=Path(folder) / "missing.glb"):
                with self.assertRaises(RuntimeError):
                    import_one(client, {"task_id": "task", "output_path": "public/assets/missing.glb"}, 1000)
        self.assertEqual(client.call_tool.call_args.args[0], "get_task")
        self.assertEqual(client.call_tool.call_count, 1)


if __name__ == "__main__":
    unittest.main()
