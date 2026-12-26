#!/usr/bin/env python3
"""Import existing Meshy GLBs through Meshy's official Remote MCP API.

This tool never generates models. It calls get_task, then download_model, and
validates every downloaded GLB before placing it under public/assets/.
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import re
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
    """Remote MCP or Meshy task error."""


def _safe_error(message: str) -> str:
    import re
    message = re.sub(r"https?://\S+", "[redacted URL]", message)
    message = re.sub(r"(?i)bearer\s+\S+", "Bearer [redacted]", message)
    return message[:800]


class MeshyRemoteMCP:
    """Stateless Streamable HTTP client for Meshy's documented Remote MCP."""

    def __init__(self, api_key: str, endpoint: str = MCP_URL):
        if not api_key.strip():
            raise ValueError("MESHY_API_KEY is required.")
        self.endpoint = endpoint
        self.api_key = api_key.strip()
        self.request_id = 0
        self.client_info = {"name": "refrain-rpg-meshy-import", "version": "1.0.0"}
        self.tools = self._request("tools/list", {}).get("result", {}).get("tools", [])

    @staticmethod
    def _parameter_headers(schema: dict[str, Any] | None, arguments: dict[str, Any]) -> dict[str, str]:
        """Mirror x-mcp-header annotated primitive parameters as required by MCP HTTP."""
        headers: dict[str, str] = {}

        def walk(properties: dict[str, Any], values: dict[str, Any]) -> None:
            for key, definition in properties.items():
                if not isinstance(definition, dict):
                    continue
                value = values.get(key) if isinstance(values, dict) else None
                header_name = definition.get("x-mcp-header")
                if header_name and key in values and value is not None:
                    if not isinstance(header_name, str) or not re.fullmatch(r"[!#$%&'*+.^_`|~0-9A-Za-z-]+", header_name):
                        raise MeshyError("Meshy advertised an invalid x-mcp-header name.")
                    if isinstance(value, bool):
                        text_value = "true" if value else "false"
                    elif isinstance(value, int):
                        text_value = str(value)
                    elif isinstance(value, str):
                        text_value = value
                    else:
                        raise MeshyError(f"Meshy parameter {key} has an unsupported x-mcp-header value type.")
                    safe_ascii = text_value.isascii() and all(0x20 <= ord(ch) <= 0x7E or ch == "\t" for ch in text_value)
                    sentinel = text_value.startswith("=?base64?") and text_value.endswith("?=")
                    if not safe_ascii or text_value != text_value.strip() or sentinel:
                        encoded = base64.b64encode(text_value.encode("utf-8")).decode("ascii")
                        text_value = f"=?base64?{encoded}?="
                    headers[f"Mcp-Param-{header_name}"] = text_value
                nested = definition.get("properties")
                if isinstance(nested, dict) and isinstance(value, dict):
                    walk(nested, value)

        if isinstance(schema, dict):
            properties = schema.get("properties")
            if isinstance(properties, dict):
                walk(properties, arguments)
        return headers

    def _request(
        self,
        method: str,
        params: dict[str, Any],
        tool_name: str | None = None,
        tool_schema: dict[str, Any] | None = None,
        tool_arguments: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        self.request_id += 1
        params = dict(params)
        params["_meta"] = {
            "io.modelcontextprotocol/protocolVersion": MCP_VERSION,
            "io.modelcontextprotocol/clientInfo": self.client_info,
            "io.modelcontextprotocol/clientCapabilities": {},
        }
        payload = {"jsonrpc": "2.0", "id": self.request_id, "method": method, "params": params}
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
            "MCP-Protocol-Version": MCP_VERSION,
            "Mcp-Method": method,
            "User-Agent": "refrain-rpg-meshy-import/1.0",
        }
        if tool_name:
            headers["Mcp-Name"] = tool_name
        if tool_schema is not None and tool_arguments is not None:
            headers.update(self._parameter_headers(tool_schema, tool_arguments))
        request = urllib.request.Request(
            self.endpoint, data=json.dumps(payload).encode(), headers=headers, method="POST"
        )
        try:
            with urllib.request.urlopen(request, timeout=45) as response:
                body = response.read().decode("utf-8")
                content_type = response.headers.get("Content-Type", "application/json")
        except urllib.error.HTTPError as exc:
            try:
                detail = json.loads(exc.read(4096).decode("utf-8", "replace"))
                detail = detail.get("error", {}).get("message", "")
            except (ValueError, AttributeError):
                detail = ""
            raise MeshyError(f"Remote MCP HTTP {exc.code}: {_safe_error(str(detail))}") from exc
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            raise MeshyError(f"Remote MCP transport failed: {type(exc).__name__}") from exc
        messages: list[dict[str, Any]] = []
        if "text/event-stream" in content_type.lower():
            for line in body.splitlines():
                if line.startswith("data:"):
                    try:
                        value = json.loads(line[5:].strip())
                        if isinstance(value, dict):
                            messages.append(value)
                    except json.JSONDecodeError:
                        continue
        else:
            value = json.loads(body)
            messages = value if isinstance(value, list) else [value]
        response = next((m for m in messages if m.get("id") == self.request_id), None)
        if not isinstance(response, dict):
            raise MeshyError(f"Remote MCP returned no response for {method}.")
        if isinstance(response.get("error"), dict):
            raise MeshyError(_safe_error(str(response["error"].get("message", "MCP request failed"))))
        return response

    def call(self, name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        definition = next((item for item in self.tools if item.get("name") == name), None)
        if definition is None:
            raise MeshyError(f"Meshy Remote MCP does not advertise tool {name}.")
        schema = definition.get("inputSchema")
        result = self._request(
            "tools/call", {"name": name, "arguments": arguments}, name,
            schema if isinstance(schema, dict) else None, arguments,
        ).get("result")
        if not isinstance(result, dict):
            raise MeshyError(f"Meshy MCP {name} response is invalid.")
        if result.get("isError"):
            text = next((c.get("text", "") for c in result.get("content", []) if isinstance(c, dict)), "")
            raise MeshyError(_safe_error(text or f"Meshy {name} failed."))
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
        raise MeshyError(f"Meshy {name} returned no structured data.")


def validate_output_path(value: str) -> Path:
    path = Path(value)
    if (path.is_absolute() or not value.startswith("public/assets/") or path.suffix.lower() != ".glb"
            or any(part in ("", ".", "..") for part in value.split("/")) or "\\" in value):
        raise ValueError("output_path must be a relative .glb path under public/assets/.")
    return path


def validate_download_url(url: str) -> None:
    parsed = urllib.parse.urlparse(url)
    host = (parsed.hostname or "").lower()
    if parsed.scheme != "https" or not host:
        raise ValueError("Meshy download URL must use HTTPS.")
    if host not in ALLOWED_HOSTS and not any(host.endswith(s) for s in ALLOWED_SUFFIXES):
        raise ValueError("Meshy download URL host is not an approved Meshy/CDN host.")
    if parsed.username or parsed.password:
        raise ValueError("Credentials embedded in download URL are not accepted.")


class SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        validate_download_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def validate_glb(path: Path) -> None:
    size = path.stat().st_size
    if size < 20:
        raise ValueError("GLB file is too small.")
    with path.open("rb") as stream:
        header = stream.read(12)
        if len(header) != 12:
            raise ValueError("GLB header is truncated.")
        magic, version, declared = struct.unpack("<4sII", header)
        if magic != b"glTF" or version != 2 or declared != size:
            raise ValueError("Invalid GLB 2.0 header or declared file size.")
        chunk = stream.read(8)
        if len(chunk) != 8:
            raise ValueError("GLB JSON chunk is missing.")
        length, kind = struct.unpack("<II", chunk)
        if kind != 0x4E4F534A or length < 2 or length > size - 20:
            raise ValueError("Invalid GLB JSON chunk.")
        try:
            doc = json.loads(stream.read(length).rstrip(b" \t\r\n\0").decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise ValueError("Invalid GLB JSON metadata.") from exc
        asset_metadata = doc.get("asset") if isinstance(doc, dict) else None
        if not isinstance(asset_metadata, dict) or asset_metadata.get("version") != "2.0":
            raise ValueError("GLB asset.version must be 2.0.")
        remaining = size - 20 - length
        if remaining:
            if remaining < 8:
                raise ValueError("Truncated GLB binary chunk.")
            binary = stream.read(8)
            binary_length, binary_type = struct.unpack("<II", binary)
            if binary_type != 0x004E4942 or binary_length != remaining - 8:
                raise ValueError("Invalid GLB binary chunk.")


def download_glb(url: str, path: Path, max_bytes: int) -> None:
    validate_download_url(url)
    opener = urllib.request.build_opener(SafeRedirect())
    request = urllib.request.Request(url, headers={"User-Agent": "refrain-rpg-meshy-import/1.0"})
    total = 0
    with opener.open(request, timeout=90) as response, path.open("wb") as out:
        validate_download_url(response.geturl())
        while True:
            data = response.read(1024 * 1024)
            if not data:
                break
            total += len(data)
            if total > max_bytes:
                raise ValueError(f"GLB exceeds {max_bytes} bytes.")
            out.write(data)
    if total == 0:
        raise ValueError("Meshy returned an empty download.")


def load_manifest(path: Path) -> list[dict[str, Any]]:
    data = json.loads(path.read_text(encoding="utf-8"))
    assets = data.get("assets") if isinstance(data, dict) else None
    if not isinstance(assets, list) or not assets:
        raise ValueError("Manifest must contain a non-empty assets array.")
    normalized, seen = [], set()
    for index, asset in enumerate(assets):
        if not isinstance(asset, dict) or not isinstance(asset.get("task_id"), str) or not asset["task_id"].strip():
            raise ValueError(f"Manifest asset {index} has no task_id.")
        output_path = asset.get("output_path")
        if not isinstance(output_path, str):
            raise ValueError(f"Manifest asset {index} has no output_path.")
        validate_output_path(output_path)
        if output_path in seen:
            raise ValueError(f"Duplicate output_path: {output_path}")
        seen.add(output_path)
        task_type = asset.get("task_type")
        animation = asset.get("animation")
        if task_type is not None and not isinstance(task_type, str):
            raise ValueError(f"Manifest asset {index} task_type must be a string.")
        if animation is not None and animation not in {"walking", "running"}:
            raise ValueError(f"Manifest asset {index} animation must be walking or running.")
        normalized.append({"task_id": asset["task_id"].strip(), "task_type": task_type,
                           "animation": animation, "output_path": output_path})
    return normalized


def import_one(client: MeshyRemoteMCP, asset: dict[str, Any], max_bytes: int) -> bool:
    output = validate_output_path(asset["output_path"])
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.exists():
        if not output.is_file() or output.stat().st_size == 0:
            raise ValueError(f"Existing asset is empty or not a regular file: {output}")
        validate_glb(output)
        print(f"Reusing existing validated GLB: {output}")
        return False
    args = {"task_id": asset["task_id"]}
    if asset.get("task_type"):
        args["task_type"] = asset["task_type"]
    task = client.call("get_task", args)
    status = str(task.get("status", "")).upper()
    if status != "SUCCEEDED":
        raise MeshyError(f"Meshy task {asset['task_id']} is not SUCCEEDED (status={status or 'unknown'}).")
    download_args = {"task_id": asset["task_id"], "format": "glb"}
    if asset.get("animation"):
        download_args["animation"] = asset["animation"]
    download = client.call("download_model", download_args)
    url = download.get("url")
    if not isinstance(url, str) or not url:
        raise MeshyError("Meshy download_model returned no URL.")
    fd, temp_name = tempfile.mkstemp(prefix="meshy-", suffix=".glb", dir=output.parent)
    os.close(fd)
    temp_path = Path(temp_name)
    try:
        download_glb(url, temp_path, max_bytes)  # Signed URL is fetched immediately and never logged.
        validate_glb(temp_path)
        temp_path.replace(output)
        digest = hashlib.sha256(output.read_bytes()).hexdigest()
        print(f"Imported {output} ({output.stat().st_size} bytes, sha256={digest}).")
        return True
    finally:
        temp_path.unlink(missing_ok=True)


def _preflight(assets: list[dict[str, Any]]) -> list[dict[str, Any]]:
    missing = []
    for asset in assets:
        path = validate_output_path(asset["output_path"])
        if path.exists():
            if not path.is_file() or path.stat().st_size == 0:
                raise ValueError(f"Existing asset is empty or not a regular file: {path}")
            validate_glb(path)
            print(f"Reusing existing validated GLB: {path}")
        else:
            missing.append(asset)
    return missing


def _write_output(count: int) -> None:
    output_file = os.environ.get("GITHUB_OUTPUT")
    if output_file:
        with open(output_file, "a", encoding="utf-8") as stream:
            stream.write(f"imported_count={count}\n")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path)
    parser.add_argument("--task-id")
    parser.add_argument("--task-type")
    parser.add_argument("--animation", choices=("walking", "running"))
    parser.add_argument("--output-path")
    parser.add_argument("--max-bytes", type=int, default=MAX_GLB_BYTES)
    args = parser.parse_args(argv)
    if args.max_bytes <= 0:
        parser.error("--max-bytes must be positive")
    if bool(args.manifest) == bool(args.task_id or args.output_path) or bool(args.task_id) != bool(args.output_path):
        parser.error("provide either --manifest or both --task-id and --output-path")
    api_key = os.environ.get("MESHY_API_KEY", "").strip()
    try:
        assets = load_manifest(args.manifest) if args.manifest else [{
            "task_id": args.task_id, "task_type": args.task_type, "animation": args.animation,
            "output_path": args.output_path,
        }]
        assets = _preflight(assets)
        if not assets:
            _write_output(0)
            print("All listed assets already exist and passed GLB validation; no Meshy calls were needed.")
            return 0
        if not api_key:
            raise ValueError("MESHY_API_KEY is required to download missing assets.")
        client = MeshyRemoteMCP(api_key)
        names = {item.get("name") for item in client.tools if isinstance(item, dict)}
        missing_tools = {"get_task", "download_model"} - names
        if missing_tools:
            raise MeshyError("Remote MCP missing required tool(s): " + ", ".join(sorted(missing_tools)))
        imported = sum(import_one(client, asset, args.max_bytes) for asset in assets)
        _write_output(imported)
        print(f"Meshy import complete: {imported} downloaded, {len(assets)-imported} reused.")
        return 0
    except (OSError, ValueError, RuntimeError, urllib.error.URLError, struct.error) as exc:
        print("Meshy import failed: " + _safe_error(str(exc)), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
