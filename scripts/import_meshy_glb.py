#!/usr/bin/env python3
"""Fetch a Meshy task's signed GLB URL via API v2, then validate and import it."""
from __future__ import annotations

import hashlib
import json
import os
import struct
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

DEFAULT_OUTPUT = "public/assets/environment/trees/broadleaf.glb"
DEFAULT_MAX_BYTES = 256 * 1024 * 1024
API_ROOT = "https://api.meshy.ai/openapi/v2/tasks/"
ALLOWED_HOST_SUFFIXES = (".meshy.ai", ".amazonaws.com", ".cloudfront.net")
ALLOWED_HOSTS = {"assets.meshy.ai"}


def get_glb_url(task_id: str, api_key: str) -> str:
    if not task_id or any(ch not in "0123456789abcdef-" for ch in task_id.lower()):
        raise ValueError("MESHY_TASK_ID is not a valid task identifier.")
    request = urllib.request.Request(
        API_ROOT + urllib.parse.quote(task_id, safe=""),
        headers={"Authorization": f"Bearer {api_key}", "Accept": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            task = json.load(response)
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"Meshy task lookup failed with HTTP {exc.code}.") from exc
    status = task.get("status")
    if status != "SUCCEEDED":
        raise RuntimeError(f"Meshy task is not ready (status: {status or 'unknown'}).")
    url = ((task.get("output") or {}).get("model_urls") or {}).get("glb")
    if not isinstance(url, str) or not url:
        # Meshy MCP/connected-app tasks can expose their downloadable artifact
        # through the Meshy app while the REST task response omits model_urls.
        # In that case, use the already-configured short-lived signed URL secret.
        url = os.environ.get("MESHY_SIGNED_DOWNLOAD_URL", "").strip()
        if url:
            print("Meshy REST response omitted model_urls.glb; using the configured signed-download fallback.")
    if not isinstance(url, str) or not url:
        raise RuntimeError(
            "Meshy returned no output.model_urls.glb and MESHY_SIGNED_DOWNLOAD_URL is not configured."
        )
    return url


def validate_url(url: str) -> None:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != "https" or not parsed.hostname:
        raise ValueError("Download URL must use HTTPS.")
    host = parsed.hostname.lower()
    if host not in ALLOWED_HOSTS and not any(host.endswith(suffix) for suffix in ALLOWED_HOST_SUFFIXES):
        raise ValueError("Download URL host is not an approved Meshy/CDN host.")
    if parsed.username or parsed.password:
        raise ValueError("Credentials embedded in the URL are not accepted.")


class SafeRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        validate_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def validate_glb(path: Path) -> None:
    size = path.stat().st_size
    if size < 20:
        raise ValueError("Downloaded file is too small to be a valid GLB.")
    with path.open("rb") as stream:
        magic, version, declared_length = struct.unpack("<4sII", stream.read(12))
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
        if not isinstance(document, dict) or "asset" not in document:
            raise ValueError("GLB document has no asset metadata.")
        remaining = size - 20 - json_length
        if remaining:
            if remaining < 8:
                raise ValueError("Truncated GLB binary chunk.")
            binary_length, binary_type = struct.unpack("<II", stream.read(8))
            if binary_type != 0x004E4942 or binary_length != remaining - 8:
                raise ValueError("Invalid GLB binary chunk.")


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


def main() -> int:
    api_key = os.environ.get("MESHY_API_KEY", "").strip()
    task_id = os.environ.get("MESHY_TASK_ID", "").strip()
    if not api_key or not task_id:
        print("MESHY_API_KEY and MESHY_TASK_ID are required.", file=sys.stderr)
        return 2

    output_value = os.environ.get("OUTPUT_PATH", DEFAULT_OUTPUT)
    output = Path(output_value)
    if output.is_absolute() or ".." in output.parts or not output_value.startswith("public/assets/") or output.suffix.lower() != ".glb":
        print("OUTPUT_PATH must be a relative .glb path under public/assets/.", file=sys.stderr)
        return 2
    try:
        max_bytes = int(os.environ.get("MAX_GLB_BYTES", str(DEFAULT_MAX_BYTES)))
    except ValueError:
        print("MAX_GLB_BYTES must be an integer.", file=sys.stderr)
        return 2
    if max_bytes <= 0:
        print("MAX_GLB_BYTES must be positive.", file=sys.stderr)
        return 2

    output.parent.mkdir(parents=True, exist_ok=True)
    existing_asset = output.exists()

    fd, temporary_name = tempfile.mkstemp(prefix="meshy-", suffix=".glb", dir=output.parent)
    os.close(fd)
    temporary = Path(temporary_name)
    try:
        url = get_glb_url(task_id, api_key)
        download(url, temporary, max_bytes)
        validate_glb(temporary)
        if existing_asset:
            def sha256(path: Path) -> str:
                digest = hashlib.sha256()
                with path.open("rb") as stream:
                    for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                        digest.update(chunk)
                return digest.hexdigest()

            if sha256(temporary) != sha256(output):
                raise RuntimeError(
                    f"A different valid GLB already exists at {output}; it was preserved unchanged."
                )
            print(f"Existing asset matches the downloaded Meshy GLB: {output}")
            temporary.unlink(missing_ok=True)
            return 0
        temporary.replace(output)
    except (OSError, urllib.error.URLError, ValueError, RuntimeError, struct.error) as exc:
        temporary.unlink(missing_ok=True)
        print(f"Meshy GLB import failed: {exc}", file=sys.stderr)
        return 1

    print(f"Validated GLB: {output} ({output.stat().st_size} bytes)")
    subprocess.run(["git", "config", "user.name", "github-actions[bot]"], check=True)
    subprocess.run(["git", "config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"], check=True)
    subprocess.run(["git", "add", "--", str(output)], check=True)
    subprocess.run(["git", "commit", "-m", "Import Meshy GLB asset"], check=True)
    target = os.environ.get("TARGET_BRANCH", "fix/meshy-api-glb-download")
    subprocess.run(["git", "push", "origin", f"HEAD:{target}"], check=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
