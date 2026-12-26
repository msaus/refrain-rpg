#!/usr/bin/env python3
"""Download and validate an existing Meshy task's GLB without generating assets."""
from __future__ import annotations

import hashlib
import json
import os
import struct
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

API_ROOT = "https://api.meshy.ai/openapi/v2/tasks/"
LEGACY_API_ROOT = "https://api.meshy.ai/openapi/v1/"
DEFAULT_MAX_BYTES = 256 * 1024 * 1024
ALLOWED_HOST_SUFFIXES = (".meshy.ai", ".amazonaws.com", ".cloudfront.net")
ALLOWED_HOSTS = {"assets.meshy.ai"}


def validate_output_path(value: str) -> Path:
    path = Path(value)
    if (
        path.is_absolute()
        or not value.startswith("public/assets/")
        or path.suffix.lower() != ".glb"
        or any(part in ("", ".", "..") for part in value.split("/"))
        or "\\\\" in value
    ):
        raise ValueError("OUTPUT_PATH must be a relative .glb path under public/assets/.")
    return path


def validate_url(url: str) -> None:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != "https" or not parsed.hostname:
        raise ValueError("Download URL must use HTTPS.")
    host = parsed.hostname.lower()
    if host not in ALLOWED_HOSTS and not any(host.endswith(suffix) for suffix in ALLOWED_HOST_SUFFIXES):
        raise ValueError("Download URL host is not an approved Meshy/CDN host.")
    if parsed.username or parsed.password:
        raise ValueError("Credentials embedded in the URL are not accepted.")


ASSET_FIELD_PATHS = {
    "model_urls.glb": ("model_urls", "glb"),
    "rigged_character_glb_url": ("rigged_character_glb_url",),
    "animation_glb_url": ("animation_glb_url",),
    "basic_animations.running_glb_url": ("basic_animations", "running_glb_url"),
    "basic_animations.walking_glb_url": ("basic_animations", "walking_glb_url"),
}


def describe_task_shape(task: dict) -> str:
    """Describe response keys without logging signed URLs or other values."""
    def keys(value: object) -> str:
        if isinstance(value, dict):
            return ",".join(sorted(str(key) for key in value.keys())) or "(empty)"
        return f"({type(value).__name__})"

    output = task.get("output")
    result = task.get("result")
    return (
        f"top-level keys=[{keys(task)}]; "
        f"output keys=[{keys(output)}]; "
        f"result keys=[{keys(result)}]"
    )


def select_asset_url(task: dict, asset_field: str) -> str:
    path = ASSET_FIELD_PATHS.get(asset_field)
    if path is None:
        raise ValueError(f"Unsupported MESHY_ASSET_FIELD: {asset_field}")

    # Meshy API v2 calls this object "output"; v1 calls it "result".
    value = task.get("output") or task.get("result") or {}
    for key in path:
        value = value.get(key) if isinstance(value, dict) else None
    if not isinstance(value, str) or not value:
        raise RuntimeError(
            f"Meshy task output/result does not contain {asset_field}; "
            f"response shape: {describe_task_shape(task)}"
        )
    validate_url(value)
    return value


def legacy_endpoint_for_asset(asset_field: str) -> str | None:
    if asset_field in ("rigged_character_glb_url", "basic_animations.running_glb_url",
                       "basic_animations.walking_glb_url"):
        return "rigging"
    if asset_field == "animation_glb_url":
        return "animations"
    return None


def fetch_task(task_url: str, api_key: str) -> dict:
    request = urllib.request.Request(
        task_url,
        headers={"Authorization": f"Bearer {api_key}", "Accept": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.load(response)
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"Meshy task lookup failed with HTTP {exc.code}.") from exc


def get_glb_url(task_id: str, api_key: str, asset_field: str = "model_urls.glb") -> str:
    if not task_id or any(ch not in "0123456789abcdef-" for ch in task_id.lower()):
        raise ValueError("MESHY_TASK_ID is not a valid task identifier.")

    encoded_task_id = urllib.parse.quote(task_id, safe="")
    task = fetch_task(API_ROOT + encoded_task_id, api_key)
    status = task.get("status")
    if status != "SUCCEEDED":
        raise RuntimeError(f"Meshy task is not ready (status: {status or 'unknown'}).")

    try:
        return select_asset_url(task, asset_field)
    except RuntimeError as v2_error:
        legacy_endpoint = legacy_endpoint_for_asset(asset_field)
        if legacy_endpoint is None:
            raise

        # Existing tasks created through the legacy API use /openapi/v1/
        # and expose their signed file URLs under "result", not "output".
        legacy_url = LEGACY_API_ROOT + legacy_endpoint + "/" + encoded_task_id
        try:
            legacy_task = fetch_task(legacy_url, api_key)
        except RuntimeError as legacy_error:
            # Preserve both failures: hiding the legacy HTTP/status error made
            # it impossible to distinguish an API-key, route, or task issue.
            raise RuntimeError(
                f"Meshy v2 response is missing {asset_field}; "
                f"legacy {legacy_endpoint} lookup also failed: {legacy_error}"
            ) from legacy_error
        if legacy_task.get("status") != "SUCCEEDED":
            raise RuntimeError(
                f"Meshy v2 response is missing {asset_field}; "
                f"legacy {legacy_endpoint} task status is "
                f"{legacy_task.get('status') or 'unknown'}."
            )
        try:
            return select_asset_url(legacy_task, asset_field)
        except RuntimeError as legacy_error:
            raise RuntimeError(
                f"Meshy v2 response is missing {asset_field}; "
                f"legacy {legacy_endpoint} response is also missing it: {legacy_error}"
            ) from legacy_error


class SafeRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        validate_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def validate_glb(path: Path) -> None:
    size = path.stat().st_size
    if size < 20:
        raise ValueError("Downloaded file is too small to be a valid GLB.")
    with path.open("rb") as stream:
        header = stream.read(12)
        if len(header) != 12:
            raise ValueError("GLB header is truncated.")
        magic, version, declared_length = struct.unpack("<4sII", header)
        if magic != b"glTF" or version != 2 or declared_length != size:
            raise ValueError("Invalid GLB header, version, or declared file length.")

        chunk_header = stream.read(8)
        if len(chunk_header) != 8:
            raise ValueError("GLB JSON chunk header is missing.")
        json_length, json_type = struct.unpack("<II", chunk_header)
        if json_type != 0x4E4F534A or json_length < 2 or json_length > size - 20:
            raise ValueError("Invalid GLB JSON chunk.")
        raw_json = stream.read(json_length)
        try:
            document = json.loads(raw_json.rstrip(b" \\t\\r\\n\\0").decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise ValueError("GLB JSON chunk is invalid.") from exc
        if not isinstance(document, dict) or not isinstance(document.get("asset"), dict):
            raise ValueError("GLB document has no asset metadata.")
        if document["asset"].get("version") != "2.0":
            raise ValueError("GLB asset version must be 2.0.")

        remaining = size - 20 - json_length
        if remaining:
            if remaining < 8:
                raise ValueError("Truncated GLB binary chunk.")
            binary_header = stream.read(8)
            binary_length, binary_type = struct.unpack("<II", binary_header)
            if binary_type != 0x004E4942 or binary_length != remaining - 8:
                raise ValueError("Invalid GLB binary chunk.")


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def download(url: str, destination: Path, max_bytes: int) -> None:
    validate_url(url)
    opener = urllib.request.build_opener(SafeRedirectHandler())
    request = urllib.request.Request(url, headers={"User-Agent": "refrain-rpg-meshy-import/1.0"})
    total = 0
    with opener.open(request, timeout=60) as response, destination.open("wb") as output:
        validate_url(response.geturl())
        while True:
            chunk = response.read(1024 * 1024)
            if not chunk:
                break
            total += len(chunk)
            if total > max_bytes:
                raise ValueError(f"GLB exceeds the configured limit of {max_bytes} bytes.")
            output.write(chunk)
    if total == 0:
        raise ValueError("Meshy returned an empty file.")


def import_asset(task_id: str, api_key: str, output: Path, max_bytes: int) -> bool:
    """Download and validate; return True when a new asset was written."""
    output.parent.mkdir(parents=True, exist_ok=True)
    fd, temporary_name = tempfile.mkstemp(prefix="meshy-", suffix=".glb", dir=output.parent)
    os.close(fd)
    temporary = Path(temporary_name)
    try:
        url = get_glb_url(task_id, api_key, os.environ.get("MESHY_ASSET_FIELD", "model_urls.glb"))
        download(url, temporary, max_bytes)
        validate_glb(temporary)
        if output.exists():
            if sha256(temporary) != sha256(output):
                raise RuntimeError(f"A different GLB already exists at {output}; the original was preserved.")
            print(f"Existing asset matches downloaded Meshy GLB: {output}")
            return False
        temporary.replace(output)
        print(f"Validated GLB: {output} ({output.stat().st_size} bytes)")
        return True
    finally:
        temporary.unlink(missing_ok=True)


def main() -> int:
    api_key = os.environ.get("MESHY_API_KEY", "").strip()
    task_id = os.environ.get("MESHY_TASK_ID", "").strip()
    if not api_key or not task_id:
        print("MESHY_API_KEY and MESHY_TASK_ID are required.", file=sys.stderr)
        return 2
    try:
        output = validate_output_path(os.environ.get("OUTPUT_PATH", ""))
        max_bytes = int(os.environ.get("MAX_GLB_BYTES", str(DEFAULT_MAX_BYTES)))
        if max_bytes <= 0:
            raise ValueError("MAX_GLB_BYTES must be positive.")
        import_asset(task_id, api_key, output, max_bytes)
    except (OSError, ValueError, RuntimeError, urllib.error.URLError, struct.error) as exc:
        print(f"Meshy GLB import failed: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
