import json
import struct
import tempfile
import unittest
from pathlib import Path

from scripts.import_meshy_glb import select_asset_url, validate_glb, validate_output_path, validate_url


def make_glb(document=None, binary=b""):
    document = document or {"asset": {"version": "2.0", "generator": "unit-test"}}
    payload = json.dumps(document, separators=(",", ":")).encode("utf-8")
    payload += b" " * ((4 - len(payload) % 4) % 4)
    chunks = struct.pack("<II", len(payload), 0x4E4F534A) + payload
    if binary:
        binary += b"\\0" * ((4 - len(binary) % 4) % 4)
        chunks += struct.pack("<II", len(binary), 0x004E4942) + binary
    return struct.pack("<4sII", b"glTF", 2, 12 + len(chunks)) + chunks


class MeshyGlbValidationTests(unittest.TestCase):
    def test_accepts_valid_glb_with_json_and_binary_chunks(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "valid.glb"
            path.write_bytes(make_glb(binary=b"mesh"))
            validate_glb(path)

    def test_rejects_invalid_magic(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "invalid.glb"
            payload = bytearray(make_glb())
            payload[:4] = b"NOPE"
            path.write_bytes(payload)
            with self.assertRaisesRegex(ValueError, "header"):
                validate_glb(path)

    def test_rejects_declared_length_mismatch(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "invalid.glb"
            payload = bytearray(make_glb())
            struct.pack_into("<I", payload, 8, len(payload) + 4)
            path.write_bytes(payload)
            with self.assertRaisesRegex(ValueError, "file length"):
                validate_glb(path)

    def test_rejects_non_glb2_asset_version(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "invalid.glb"
            path.write_bytes(make_glb({"asset": {"version": "1.0"}}))
            with self.assertRaisesRegex(ValueError, "asset version"):
                validate_glb(path)

    def test_rejects_invalid_json_chunk(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "invalid.glb"
            raw = b"{not-json}" + b" " * 2
            path.write_bytes(struct.pack("<4sII", b"glTF", 2, 20 + len(raw)) +
                             struct.pack("<II", len(raw), 0x4E4F534A) + raw)
            with self.assertRaisesRegex(ValueError, "JSON chunk"):
                validate_glb(path)

    def test_accepts_meshy_and_s3_https_hosts(self):
        validate_url("https://assets.meshy.ai/models/a.glb")
        validate_url("https://bucket.s3.amazonaws.com/model.glb?signature=redacted")

    def test_rejects_non_https_and_untrusted_hosts(self):
        for url in ("http://assets.meshy.ai/a.glb", "https://example.com/a.glb"):
            with self.subTest(url=url), self.assertRaises(ValueError):
                validate_url(url)


    def test_selects_standard_model_glb_url(self):
        task = {"output": {"model_urls": {"glb": "https://assets.meshy.ai/model.glb"}}}
        self.assertEqual(select_asset_url(task, "model_urls.glb"), "https://assets.meshy.ai/model.glb")

    def test_selects_rigged_character_glb_url(self):
        task = {"output": {"rigged_character_glb_url": "https://assets.meshy.ai/rig.glb"}}
        self.assertEqual(select_asset_url(task, "rigged_character_glb_url"), "https://assets.meshy.ai/rig.glb")

    def test_selects_animation_clip_url(self):
        task = {"output": {"animation_glb_url": "https://assets.meshy.ai/attack.glb"}}
        self.assertEqual(select_asset_url(task, "animation_glb_url"), "https://assets.meshy.ai/attack.glb")

    def test_selects_running_animation_from_rigging_task(self):
        task = {"output": {"basic_animations": {"running_glb_url": "https://assets.meshy.ai/run.glb"}}}
        self.assertEqual(select_asset_url(task, "basic_animations.running_glb_url"), "https://assets.meshy.ai/run.glb")

    def test_rejects_missing_or_unsupported_asset_field(self):
        with self.assertRaisesRegex(ValueError, "Unsupported"):
            select_asset_url({"output": {}}, "model_urls.obj")
        with self.assertRaisesRegex(RuntimeError, "does not contain"):
            select_asset_url({"output": {}}, "rigged_character_glb_url")

    def test_accepts_only_glb_paths_under_public_assets(self):
        self.assertEqual(
            validate_output_path("public/assets/environment/trees/tree.glb"),
            Path("public/assets/environment/trees/tree.glb"),
        )
        for path in (
            "../secret.glb",
            "/tmp/tree.glb",
            "public/assets/../../secret.glb",
            "public/assets/tree.gltf",
            "src/tree.glb",
        ):
            with self.subTest(path=path), self.assertRaises(ValueError):
                validate_output_path(path)


if __name__ == "__main__":
    unittest.main()
