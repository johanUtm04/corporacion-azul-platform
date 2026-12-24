#!/usr/bin/env python3
"""Build a production Laravel release archive for HelioHost shared hosting.

Builds the archive on the CI runner (never on HelioHost, where proc_open is
disabled) including production vendor/ dependencies and an integrity manifest.

Usage:
    python3 scripts/deploy/build_backend_release.py \
        --source backend \
        --output "$RUNNER_TEMP/release.zip" \
        --sha <commit-sha>
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
import zipfile
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath

# Directory names pruned anywhere outside vendor/ (plus specific paths below).
EXCLUDED_DIR_NAMES = {
    ".git",
    ".github",
    ".deploy-incoming",
    ".phpunit.cache",
    "node_modules",
}

# Specific relative directory paths never included.
EXCLUDED_DIR_PATHS = {
    "tests",
    "vendor/bin",
}

# Exact relative file paths never included in the release archive.
EXCLUDED_FILES = {
    ".dockerignore",
    ".editorconfig",
    ".env",
    ".npmrc",
    ".phpunit.result.cache",
    "Dockerfile",
    "auth.json",
    "compose.yaml",
    "phpunit.xml",
    "public/hot",
    "public/release.json",
    "vite.config.js",
    "package.json",
    "package-lock.json",
}

# Directories that must exist on the server even if empty.
REQUIRED_DIRS = [
    "bootstrap/cache",
    "storage/app/public",
    "storage/framework/cache/data",
    "storage/framework/sessions",
    "storage/framework/views",
    "storage/logs",
]

# Bootstrap cache files produced by composer install --no-dev on the runner.
ALLOWED_BOOTSTRAP_CACHE = {
    ".gitignore",
    "packages.php",
    "services.php",
}

# Files inside storage/ that are allowed in the archive (none by default; storage
# on the server is stateful and must never be overwritten or deleted by deploys).
STORAGE_ALLOWED_FILES: set[str] = set()


def normalize_rel(path: Path) -> str:
    return path.as_posix()


def is_excluded(rel: str) -> bool:
    """Return True if a relative POSIX file path must be excluded."""
    name = rel.rsplit("/", 1)[-1]

    # Never ship any .env variant (including .env.example and backups).
    if name == ".env" or name.startswith(".env."):
        return True

    if rel in EXCLUDED_FILES:
        return True

    if name == "deploy-runner.php" or name == ".release-manifest.json":
        return True

    parts = PurePosixPath(rel).parts
    for part in parts[:-1]:
        if part in EXCLUDED_DIR_NAMES:
            return True

    for excluded_dir in EXCLUDED_DIR_PATHS:
        if rel == excluded_dir or rel.startswith(f"{excluded_dir}/"):
            return True

    # Never ship storage state, logs, uploads, sessions, or cached views.
    if rel.startswith("storage/"):
        return rel not in STORAGE_ALLOWED_FILES

    # Keep only package manifest caches in bootstrap/cache (never cached config).
    if rel.startswith("bootstrap/cache/"):
        return name not in ALLOWED_BOOTSTRAP_CACHE

    return False


def is_protected_manifest_path(rel: str) -> bool:
    """Paths that must never be copied or deleted by the server runner."""
    if not rel or "\\" in rel or rel.startswith("/") or "\x00" in rel:
        return True
    parts = rel.split("/")
    if any(p in ("", ".", "..") for p in parts):
        return True
    if any(ord(ch) < 32 for ch in rel):
        return True

    name = parts[-1]
    if name == ".env" or name.startswith(".env."):
        return True
    if rel.startswith("storage/") or rel.startswith(".deploy-incoming/"):
        return True
    if rel in ("deploy-runner.php", "public/release.json"):
        return True
    if rel.startswith("bootstrap/cache/") and name not in ALLOWED_BOOTSTRAP_CACHE:
        return True

    return False


def collect_files(source: Path) -> dict[str, str]:
    files: dict[str, str] = {}
    for root, dirs, filenames in os.walk(source):
        root_path = Path(root)
        rel_root = root_path.relative_to(source)
        rel_root_posix = "" if str(rel_root) == "." else rel_root.as_posix()

        # Prune excluded directories in-place for speed and clarity.
        kept_dirs = []
        for d in sorted(dirs):
            rel_dir = f"{rel_root_posix}/{d}" if rel_root_posix else d
            if d in EXCLUDED_DIR_NAMES:
                continue
            if rel_dir in EXCLUDED_DIR_PATHS:
                continue
            if rel_dir == "tests" or rel_dir.startswith("tests/"):
                continue
            kept_dirs.append(d)
        dirs[:] = kept_dirs

        for filename in sorted(filenames):
            full_path = root_path / filename
            if full_path.is_symlink():
                # Do not follow symlinks (e.g. public/storage symlink must not leak paths).
                continue
            rel = f"{rel_root_posix}/{filename}" if rel_root_posix else filename
            if is_excluded(rel) or is_protected_manifest_path(rel):
                continue
            files[rel] = hashlib.sha256(full_path.read_bytes()).hexdigest()

    return dict(sorted(files.items()))


def build_release(source: Path, output: Path, sha: str) -> dict:
    source = source.resolve()
    if not source.is_dir():
        raise SystemExit(f"Source directory not found: {source}")

    for required in ("artisan", "composer.json", "composer.lock", "public/index.php", "public/.htaccess"):
        if not (source / required).is_file():
            raise SystemExit(f"Missing required Laravel file in source: {required}")

    vendor_autoload = source / "vendor/autoload.php"
    if not vendor_autoload.is_file():
        raise SystemExit(
            "vendor/autoload.php not found. Run 'composer install --no-dev --optimize-autoloader' "
            "on the CI runner before building the release."
        )

    for packages_file in ("bootstrap/cache/packages.php", "bootstrap/cache/services.php"):
        if not (source / packages_file).is_file():
            raise SystemExit(f"Missing {packages_file}. Composer package discovery must run during build.")

    files = collect_files(source)

    # Remove previously generated zip artifacts if output lives inside source.
    output_resolved = output.resolve()
    for rel in list(files):
        if (source / rel).resolve() == output_resolved:
            del files[rel]

    manifest = {
        "version": 1,
        "sha": sha,
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "files": files,
    }
    manifest_bytes = json.dumps(manifest, indent=2, sort_keys=False).encode("utf-8")

    output.parent.mkdir(parents=True, exist_ok=True)

    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        # Explicit directory entries so empty runtime directories exist on extract.
        for dir_rel in REQUIRED_DIRS:
            info = zipfile.ZipInfo(f"{dir_rel}/", date_time=(1980, 1, 1, 0, 0, 0))
            info.external_attr = (0o40755 << 16) | 0x10
            zf.writestr(info, b"")

        for rel, _hash in files.items():
            full_path = source / rel
            info = zipfile.ZipInfo.from_file(full_path, arcname=rel)
            # Normalize timestamp for reproducible builds; default 0644 permissions.
            info.date_time = (1980, 1, 1, 0, 0, 0)
            info.external_attr = 0o100644 << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            zf.writestr(info, full_path.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=6)

        manifest_info = zipfile.ZipInfo(".release-manifest.json", date_time=(1980, 1, 1, 0, 0, 0))
        manifest_info.external_attr = 0o100644 << 16
        manifest_info.compress_type = zipfile.ZIP_DEFLATED
        zf.writestr(manifest_info, manifest_bytes, compress_type=zipfile.ZIP_DEFLATED, compresslevel=6)

    zip_hash = hashlib.sha256(output.read_bytes()).hexdigest()
    zip_size = output.stat().st_size

    return {
        "sha": sha,
        "fileCount": len(files),
        "zipBytes": zip_size,
        "zipSha256": zip_hash,
        "output": str(output),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Build Laravel production release zip with manifest.")
    parser.add_argument("--source", required=True, help="Path to Laravel backend directory")
    parser.add_argument("--output", required=True, help="Path to output release.zip")
    parser.add_argument("--sha", required=True, help="Git commit SHA being deployed")
    args = parser.parse_args()

    result = build_release(Path(args.source), Path(args.output), args.sha)
    print(
        f"Built release.zip: {result['fileCount']} files, "
        f"{result['zipBytes'] / (1024 * 1024):.2f} MiB, sha256={result['zipSha256']}"
    )

    summary_file = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary_file:
        with open(summary_file, "a", encoding="utf-8") as fh:
            fh.write("### Backend release package\n\n")
            fh.write("| Property | Value |\n|---|---|\n")
            fh.write(f"| Commit SHA | `{result['sha']}` |\n")
            fh.write(f"| Files packaged | {result['fileCount']} |\n")
            fh.write(f"| Archive size | {result['zipBytes'] / (1024 * 1024):.2f} MiB |\n")
            fh.write(f"| Archive SHA-256 | `{result['zipSha256']}` |\n\n")


if __name__ == "__main__":
    main()
