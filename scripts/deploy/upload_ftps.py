#!/usr/bin/env python3
"""Upload release.zip atomically over explicit FTPS (FTP over TLS).

Uses only Python's standard library (ftplib) and validates the remote directory
before touching anything. Upload order guarantees HelioHost's PHP runner never
processes a partially uploaded archive:
  1. Upload release.zip to a temporary name and verify byte size.
  2. Rename temporary archive atomically to release.zip.
  3. Upload deploy.trigger last (renamed atomically) to start the deploy.

Configuration is read from environment variables so secrets never appear on the
command line or in process listings.
"""

from __future__ import annotations

import json
import os
import posixpath
import re
import ssl
import sys
import tempfile
import time
from ftplib import FTP_TLS, error_perm
from pathlib import Path

WORK_SUBDIR = ".deploy-incoming"


def env_required(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if not value:
        raise SystemExit(
            f"Missing required environment variable: {name}. "
            "Configure it in the GitHub Environment 'staging' secrets."
        )
    return value


def ensure_remote_dir(ftp: FTP_TLS, path: str) -> None:
    """Create a directory relative to current cwd without changing cwd."""
    try:
        ftp.mkd(path)
    except error_perm:
        # Directory already exists (or server restricts MKD); verified on write below.
        pass


def connect_ftps(host: str, port: int, user: str, password: str) -> FTP_TLS:
    context = ssl.create_default_context()
    # Standard TLS verification (never disabled). Session reuse handled by ftplib.
    ftp = FTP_TLS(context=context, timeout=90)
    ftp.set_debuglevel(0)
    ftp.connect(host=host, port=port, timeout=90)
    ftp.login(user=user, passwd=password)
    # Encrypt data channel explicitly.
    ftp.prot_p()
    ftp.set_pasv(True)
    return ftp


def normalize_host_and_port(raw_host: str, raw_port: str) -> tuple[str, int]:
    """Accept a bare hostname and tolerate common paste wrappers safely."""
    host = raw_host.strip()

    # Strip accidental KEY= prefix (e.g. pasting 'FTP_SERVER=tommy2.heliohost.org').
    if "=" in host and host.split("=", 1)[0].strip().upper() in ("FTP_SERVER", "HOST", "FTP_HOST"):
        host = host.split("=", 1)[1].strip()

    # Strip surrounding quotes and whitespace (possibly nested e.g. '"ftp://host"').
    for _ in range(3):
        host = host.strip().strip("\"'").strip()

    lowered = host.lower()
    for scheme in ("ftps://", "ftp://"):
        if lowered.startswith(scheme):
            host = host[len(scheme):]
            break
    # Strip any path suffix if a URL-like value was pasted (e.g. host.example.com/path).
    host = host.split("/")[0].strip()

    port_str = raw_port.strip()
    if ":" in host:
        candidate_host, _, candidate_port = host.rpartition(":")
        if not port_str and candidate_port.isdigit():
            host = candidate_host
            port_str = candidate_port

    if not host or not re.fullmatch(r"[A-Za-z0-9.-]+", host) or ".." in host:
        issues = []
        if "_" in host:
            issues.append("underscore '_'")
        if "=" in host:
            issues.append("'=' sign")
        if "@" in host:
            issues.append("'@' sign")
        if re.search(r"\s", host):
            issues.append("internal whitespace")
        if '"' in host or "'" in host:
            issues.append("unpaired quote characters")
        if any(ord(ch) > 127 for ch in host):
            issues.append("non-ASCII characters (e.g. full-width dots)")
        detail = ", ".join(issues) if issues else f"length={len(host)}"
        raise SystemExit(
            f"Invalid FTP_SERVER hostname ({detail}). Expected a plain hostname like tommy2.heliohost.org "
            "(letters, digits, dots, hyphens only; no quotes or extra text)."
        )

    port = int(port_str or "21")
    if port < 1 or port > 65535:
        raise SystemExit(f"Invalid FTP_PORT value: {port}")
    return host, port


def main() -> None:
    host, port = normalize_host_and_port(env_required("FTP_SERVER"), os.environ.get("FTP_PORT", ""))
    user = env_required("FTP_USERNAME")
    password = env_required("FTP_PASSWORD")
    remote_dir = os.environ.get("FTP_REMOTE_DIR", ".").strip() or "."
    zip_path = Path(os.environ.get("DEPLOY_ZIP", "release.zip"))
    deploy_id = env_required("DEPLOY_ID")
    deploy_sha = env_required("DEPLOY_SHA")

    if not zip_path.is_file() or zip_path.stat().st_size == 0:
        raise SystemExit(f"Release archive not found or empty: {zip_path}")

    local_size = zip_path.stat().st_size
    start = time.monotonic()

    try:
        ftp = connect_ftps(host, port, user, password)
    except ssl.SSLError as exc:
        raise SystemExit(
            f"FTPS TLS handshake failed for {host}:{port}: {exc}. "
            "Check that FTP_SERVER matches the hostname on the server's TLS certificate."
        ) from exc
    except Exception as exc:
        raise SystemExit(
            f"FTPS connection/login failed for {host}:{port} (check host, port 21 explicit FTPS, "
            f"FTP user credentials, and passive mode support): {type(exc).__name__}: {exc}"
        ) from exc

    try:
        ftp.cwd(remote_dir)
        cwd_path = ftp.pwd()
        print(f"Connected to {host}:{port} via FTPS; remote directory: {cwd_path}")

        # Safety guard: refuse to deploy into a directory that is not a Laravel app root.
        try:
            remote_entries = set(ftp.nlst())
        except error_perm as exc:
            raise SystemExit(f"Cannot list remote directory '{remote_dir}': {exc}") from exc

        normalized_entries = {posixpath.basename(e.rstrip("/")) for e in remote_entries}
        if "artisan" not in normalized_entries or "public" not in normalized_entries:
            raise SystemExit(
                f"Refusing upload: remote directory '{remote_dir}' ({cwd_path}) does not contain "
                "'artisan' and 'public'. Set FTP_REMOTE_DIR to the Laravel application root "
                "(the parent of public/, NOT the public/ folder itself)."
            )

        work_dir = WORK_SUBDIR
        ensure_remote_dir(ftp, work_dir)

        # All paths below stay relative to remote_dir (never cd into work_dir).
        remote_tmp_zip = posixpath.join(work_dir, f"release-{deploy_id}.zip.part")
        remote_final_zip = posixpath.join(work_dir, "release.zip")
        remote_trigger = posixpath.join(work_dir, "deploy.trigger")
        remote_trigger_tmp = posixpath.join(work_dir, f"deploy-{deploy_id}.trigger.part")

        # 1. Upload archive to temporary name, then verify remote byte size.
        print(f"Uploading release archive ({local_size / (1024 * 1024):.2f} MiB) via FTPS...")
        with open(zip_path, "rb") as fh:
            ftp.storbinary(f"STOR {remote_tmp_zip}", fh, blocksize=65536)

        remote_size = ftp.size(remote_tmp_zip)
        if remote_size != local_size:
            try:
                ftp.delete(remote_tmp_zip)
            except Exception:
                pass
            raise SystemExit(
                f"Uploaded size mismatch on server (expected {local_size}, got {remote_size}). "
                "Aborted before triggering deploy."
            )

        # 2. Atomic rename of complete archive.
        try:
            ftp.delete(remote_final_zip)
        except error_perm:
            pass  # Fine if no previous archive exists.
        ftp.rename(remote_tmp_zip, remote_final_zip)
        print("Archive uploaded and verified; switched into place.")

        # 3. Upload trigger marker LAST so runner only sees complete releases.
        trigger_payload = {
            "deployId": deploy_id,
            "sha": deploy_sha,
            "createdAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        }
        trigger_bytes = json.dumps(trigger_payload).encode("utf-8")
        tmp_file_path = None
        try:
            with tempfile.NamedTemporaryFile("wb", delete=False, suffix=".trigger") as tmp:
                tmp.write(trigger_bytes)
                tmp_file_path = tmp.name
            with open(tmp_file_path, "rb") as tfh:
                ftp.storbinary(f"STOR {remote_trigger_tmp}", tfh)
            try:
                ftp.delete(remote_trigger)
            except error_perm:
                pass
            ftp.rename(remote_trigger_tmp, remote_trigger)
        finally:
            if tmp_file_path and os.path.exists(tmp_file_path):
                os.unlink(tmp_file_path)

        elapsed = time.monotonic() - start
        print(f"Deploy trigger '{deploy_id}' published in {elapsed:.1f}s.")

        summary_file = os.environ.get("GITHUB_STEP_SUMMARY")
        if summary_file:
            with open(summary_file, "a", encoding="utf-8") as fh:
                fh.write("### Backend package upload (FTPS)\n\n")
                fh.write("| Property | Value |\n|---|---|\n")
                fh.write(f"| Deploy ID | `{deploy_id}` |\n")
                fh.write(f"| Remote target | `{cwd_path}` |\n")
                fh.write(f"| Upload duration | {elapsed:.1f}s |\n")
                fh.write("| Protocol | Explicit FTPS (TLS encrypted, size verified) |\n\n")

    finally:
        try:
            ftp.quit()
        except Exception:
            try:
                ftp.close()
            except Exception:
                pass


if __name__ == "__main__":
    main()
