#!/usr/bin/env python3
"""Import completed Meshy GLB tasks through Meshy's official Remote MCP API.

This script only calls get_task and download_model. It never starts generation,
rigging, animation, remesh, or retexture tasks.
"""
from __future__ import annotations

import argparse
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
from typing import Any

MCP_URL = "https://mcp.meshy.ai/mcp"
MCP_VERSION = "2026-07-28"
MAX_GLB_BYTES = 256 * 1024 * 1024
ALLOWED_HOSTS = {"assets.meshy.ai"}
ALLOWED_SUFFIXES = (".meshy.ai", ".amazonaws.com", ".cloudfront.net")


class MeshyError(RuntimeError):
    pass


class MeshyRemoteMCP:
    """Stateless Streamable HTTP client for Meshy's documented Remote MCP."""

    def __init__(self, api_key: str, endpoint: str = MCP_URL, timeout: int = 45):
        if not api_key.strip():
            raise ValueError("MESHY_API_KEY is required.")
        self.api_key = api_key.strip()
        self.endpoint = endpoint
        self.timeout = timeout
        self.request_id = 0
        self.client_info = {"name": "refrain-rpg-meshy-import", "version": "1.0.0"}
        self.tools = self.request("tools/list", {}).get("result", {}).get("tools", [])

    def _headers(self, method: str, name: str | None = None) -> dict[str, str]:
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
            "MCP-Protocol-Version": MCP_VERSION,
            "Mcp-Method": method,
            "User-Agent": "refrain-rpg-meshy-import/1.0",
        }
        if name:
            headers["Mcp-Name"] = name
        return headers

    @staticmethod
    def _decode(body: bytes, content_type: str) -> list[dict[str, Any]]:
        if not body:
            return []
        text = body.decode("utf-8")
        if "text/event-stream" not in content_type.lower():
            value = json.loads(text)
            return value if isinstance(value, list) else [value]
        messages, data = [], []
        for line in text.splitlines() + [""]:
            if line.startswith("data:"):
                data.append(line[5:].lstrip())
            elif not line and data:
                payload = "\n".join(data)
                data.clear()
                if payload and payload != "[DONE]":
                    messages.append(json.loads(payload))
        return messages

    def request(self, method: str, params: dict[str, Any], name: str | None = None) -> dict[str, Any]:
        self.request_id += 1
        request_id = self.request_id
        params = dict(params)
        params["_meta"] = {
            "io.modelcontextprotocol/protocolVersion": MCP_VERSION,
            "io.modelcontextprotocol/clientInfo": self.client_info,
            "io.modelcontextprotocol/clientCapabilities": {},
        }
        payload = {"jsonrpc": "2.0", "id": request_id, "method": method, "params": params}
        req = urllib.request.Request(
            self.endpoint,
            data=json.dumps(payload, separators=(",", ":")).encode(),
            headers=self._headers(method, name),
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as response:
                messages = self._decode(response.read(), response.headers.get("Content-Type", "application/json"))
        except urllib.error.HTTPError as exc:
            # Do not include provider response bodies: they may contain signed URLs.
            raise MeshyError(f"Meshy Remote MCP HTTP {exc.code}.") from exc
        except (urllib.error.URLError, TimeoutError, OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise MeshyError(f"Meshy Remote MCP request failed ({type(exc).__name__}).") from exc
        for message in messages:
            if message.get("id") == request_id:
                if isinstance(message.get("error"), dict):
                    error = message["error"]
                    raise MeshyError(f"Meshy MCP error {error.get('code', 'unknown')}.")
                return message
        raise MeshyError(f"Meshy Remote MCP returned no response for {method}.")

    def call_tool(self, name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        response = self.request("tools/call", {"name": name, "arguments": arguments}, name)
        result = response.get("result")
        if not isinstance(result, dict) or result.get("isError"):
            raise MeshyError(f"Meshy tool {name} failed.")
        structured = result.get("structuredContent")
        if isinstance(structured, dict):
            return structured
        for item in result.get("content", []):
            if isinstance(item, dict) and isinstance(item.get("text"), str):
                try:
                    value = json.loads(item["text"])
                    if isinstance(value, dict):
                        return value
                except json.JSONDecodeError:
                    pass
        raise MeshyError(f"Meshy tool {name} returned no structured data.")


def validate_path(value: str) -> Path:
    path = Path(value)
    if (path.is_absolute() or not value.startswith("public/assets/") or path.suffix.lower() != ".glb"
            or "\\" in value or any(part in ("", ".", "..") for part in value.split("/"))):
        raise ValueError("Output path must be a relative .glb path under public/assets/.")
    return path


def validate_url(url: str) -> None:
    parsed = urllib.parse.urlparse(url)
    host = (parsed.hostname or "").lower()
    if parsed.scheme != "https" or not host or parsed.username or parsed.password:
        raise ValueError("Meshy download URL must be HTTPS without embedded credentials.")
    if host not in ALLOWED_HOSTS and not any(host.endswith(s) for s in ALLOWED_SUFFIXES):
        raise ValueError("Meshy download URL host is not an approved asset/CDN host.")


class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        validate_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def validate_glb(path: Path) -> None:
    size = path.stat().st_size
    if size < 20:
        raise ValueError("GLB is too small.")
    with path.open("rb") as stream:
        header = stream.read(12)
        if len(header) != 12:
            raise ValueError("Truncated GLB header.")
        magic, version, declared = struct.unpack("<4sII", header)
        if magic != b"glTF" or version != 2 or declared != size:
            raise ValueError("Invalid GLB header/version/length.")
        chunk = stream.read(8)
        if len(chunk) != 8:
            raise ValueError("Missing GLB JSON chunk.")
        length, kind = struct.unpack("<II", chunk)
        if kind != 0x4E4F534A or length < 2 or length > size - 20:
            raise ValueError("Invalid GLB JSON chunk.")
        document = json.loads(stream.read(length).rstrip(b" \\t\\r\\n\\0").decode("utf-8"))
        if not isinstance(document, dict) or document.get("asset", {}).get("version") != "2.0":
            raise ValueError("GLB asset.version must be 2.0.")
        remaining = size - 20 - length
        if remaining:
            if remaining < 8:
                raise ValueError("Truncated GLB binary chunk.")
            binary_length, binary_kind = struct.unpack("<II", stream.read(8))
            if binary_kind != 0x004E4942 or binary_length != remaining - 8:
                raise ValueError("Invalid GLB binary chunk.")


def download(url: str, destination: Path, max_bytes: int) -> None:
    validate_url(url)
    opener = urllib.request.build_opener(SafeRedirect())
    request = urllib.request.Request(url, headers={"User-Agent": "refrain-rpg-meshy-import/1.0"})
    total = 0
    with opener.open(request, timeout=90) as response, destination.open("wb") as output:
        validate_url(response.geturl())
        while chunk := response.read(1024 * 1024):
            total += len(chunk)
            if total > max_bytes:
                raise ValueError(f"GLB exceeds {max_bytes} bytes.")
            output.write(chunk)
    if total == 0:
        raise ValueError("Meshy returned an empty file.")


def import_one(client: MeshyRemoteMCP, asset: dict[str, Any], max_bytes: int) -> bool:
    output = validate_path(asset["output_path"])
    if output.exists():
        if not output.is_file() or output.stat().st_size == 0:
            raise ValueError(f"Existing asset is empty or not a file: {output}")
        validate_glb(output)
        print(f"Reusing validated asset: {output}")
        return False
    output.parent.mkdir(parents=True, exist_ok=True)
    task_args = {"task_id": asset["task_id"]}
    if asset.get("task_type"):
        task_args["task_type"] = asset["task_type"]
    task = client.call_tool("get_task", task_args)
    if str(task.get("status", "")).upper() != "SUCCEEDED":
        raise MeshyError(f"Meshy task {asset['task_id']} is not SUCCEEDED.")
    download_args = {"task_id": asset["task_id"], "format": "glb"}
    if asset.get("animation"):
        download_args["animation"] = asset["animation"]
    result = client.call_tool("download_model", download_args)
    url = result.get("url")
    if not isinstance(url, str) or not url:
        raise MeshyError("Meshy download_model returned no URL.")
    fd, name = tempfile.mkstemp(prefix="meshy-", suffix=".glb", dir=output.parent)
    os.close(fd)
    temporary = Path(name)
    try:
        download(url, temporary, max_bytes)
        validate_glb(temporary)
        digest = hashlib.sha256(temporary.read_bytes()).hexdigest()
        temporary.replace(output)
        print(f"Imported {output} ({output.stat().st_size} bytes, sha256={digest})")
        return True
    finally:
        temporary.unlink(missing_ok=True)


def load_manifest(path: Path) -> list[dict[str, Any]]:
    data = json.loads(path.read_text(encoding="utf-8"))
    assets = data.get("assets") if isinstance(data, dict) else None
    if not isinstance(assets, list) or not assets:
        raise ValueError("Manifest must contain a non-empty assets array.")
    seen, normalized = set(), []
    for item in assets:
        if not isinstance(item, dict) or not isinstance(item.get("task_id"), str):
            raise ValueError("Each manifest asset requires a task_id.")
        output = item.get("output_path")
        if not isinstance(output, str):
            raise ValueError("Each manifest asset requires output_path.")
        validate_path(output)
        if output in seen:
            raise ValueError(f"Duplicate output path: {output}")
        seen.add(output)
        animation = item.get("animation")
        if animation not in (None, "walking", "running"):
            raise ValueError("animation must be walking or running.")
        normalized.append({**item, "task_id": item["task_id"].strip()})
    return normalized


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--manifest", type=Path)
    group.add_argument("--task-id")
    parser.add_argument("--task-type")
    parser.add_argument("--animation", choices=("walking", "running"))
    parser.add_argument("--output-path")
    parser.add_argument("--max-bytes", type=int, default=MAX_GLB_BYTES)
    parser.add_argument("--endpoint", default=MCP_URL, help=argparse.SUPPRESS)
    args = parser.parse_args(argv)
    if args.max_bytes <= 0 or (args.task_id and not args.output_path) or (not args.task_id and args.output_path):
        parser.error("Provide a manifest, or a task ID with output path; max-bytes must be positive.")
    try:
        assets = load_manifest(args.manifest) if args.manifest else [{
            "task_id": args.task_id, "task_type": args.task_type,
            "animation": args.animation, "output_path": args.output_path,
        }]
        missing = []
        for asset in assets:
            path = validate_path(asset["output_path"])
            if path.exists():
                if not path.is_file() or path.stat().st_size == 0:
                    raise ValueError(f"Existing asset is empty or not a file: {path}")
                validate_glb(path)
                print(f"Reusing validated asset: {path}")
            else:
                missing.append(asset)
        if not missing:
            print("All assets already exist and passed GLB validation; no Meshy download calls.")
            imported = 0
        else:
            key = os.environ.get("MESHY_API_KEY", "").strip()
            if not key:
                raise ValueError("MESHY_API_KEY is required for missing assets.")
            client = MeshyRemoteMCP(key, args.endpoint)
            available = {tool.get("name") for tool in client.tools if isinstance(tool, dict)}
            if not {"get_task", "download_model"} <= available:
                raise MeshyError("Meshy Remote MCP is missing get_task or download_model.")
            imported = sum(import_one(client, asset, args.max_bytes) for asset in missing)
        if output_file := os.environ.get("GITHUB_OUTPUT"):
            with open(output_file, "a", encoding="utf-8") as stream:
                stream.write(f"imported_count={imported}\\n")
        return 0
    except (OSError, ValueError, RuntimeError, urllib.error.URLError, struct.error) as exc:
        print(f"Meshy import failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
