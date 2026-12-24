#!/usr/bin/env python3
"""Unit tests for build_backend_release.py and upload_ftps.py.

Run from repository root:
    python scripts/tests/test_deploy_scripts.py
"""

from __future__ import annotations

import hashlib
import importlib.util
import io
import json
import os
import posixpath
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest import mock

REPO_ROOT = Path(__file__).resolve().parents[2]
BUILD_SCRIPT = REPO_ROOT / "scripts/deploy/build_backend_release.py"
UPLOAD_SCRIPT = REPO_ROOT / "scripts/deploy/upload_ftps.py"


def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


upload_ftps = load_module("upload_ftps", UPLOAD_SCRIPT)


class BuildBackendReleaseTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory(prefix="caz-build-test-")
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.src = self.root / "backend"
        self.src.mkdir()

        # Minimal valid Laravel layout.
        self.write("artisan", "#!/usr/bin/env php\n")
        self.write("composer.json", '{"name":"test/app"}\n')
        self.write("composer.lock", '{"packages":[]}\n')
        self.write("public/index.php", "<?php echo 'ok';\n")
        self.write("public/.htaccess", "RewriteEngine On\n")
        self.write("bootstrap/app.php", "<?php return 'app';\n")
        self.write("bootstrap/cache/packages.php", "<?php return [];\n")
        self.write("bootstrap/cache/services.php", "<?php return [];\n")
        self.write("vendor/autoload.php", "<?php // autoload\n")
        self.write("vendor/laravel/framework/src/Illuminate/Foundation/Console/stubs/maintenance-mode.stub", "<?php\n")

        # Files that must NEVER be shipped.
        self.write(".env", "APP_KEY=base64:supersecret\n")
        self.write(".env.production", "APP_KEY=base64:prodsecret\n")
        self.write(".env.example", "APP_KEY=\n")
        self.write("auth.json", '{"http-basic":{}}\n')
        self.write("Dockerfile", "FROM php:8.3\n")
        self.write("phpunit.xml", "<phpunit/>\n")
        self.write("compose.yaml", "services: {}\n")
        self.write("public/hot", "http://localhost:5173\n")
        self.write("public/release.json", '{"status":"old"}\n')
        self.write("bootstrap/cache/config.php", "<?php return ['cached' => true];\n")
        self.write("tests/Feature/SecretTest.php", "<?php\n")
        self.write("node_modules/left-pad/index.js", "module.exports={}\n")
        self.write("vendor/bin/phpunit", "#!/usr/bin/env php\n")
        self.write("vendor/bin/.gitignore", "*\n")
        self.write("storage/logs/laravel.log", "secret log\n")
        self.write("storage/app/public/upload.txt", "user upload\n")
        self.write("storage/framework/sessions/sess1", "session\n")
        self.write("storage/framework/views/view.php", "<?php cached view\n")
        self.write("storage/framework/cache/data/cache1", "cache\n")
        self.write("storage/framework/down", "{}")
        self.write("deploy-runner.php", "<?php runner\n")

    def write(self, rel: str, content: str) -> None:
        p = self.src / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")

    def run_builder(self, sha: str = "a" * 40) -> Path:
        out = self.root / "out" / "release.zip"
        proc = subprocess.run(
            [sys.executable, str(BUILD_SCRIPT), "--source", str(self.src), "--output", str(out), "--sha", sha],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(proc.returncode, 0, msg=f"Builder failed:\n{proc.stdout}\n{proc.stderr}")
        return out

    def test_excludes_sensitive_and_state_files_and_builds_valid_manifest(self) -> None:
        sha = "b" * 40
        zip_path = self.run_builder(sha)

        with zipfile.ZipFile(zip_path, "r") as zf:
            names = set(zf.namelist())

            # Required runtime files included.
            for required in [
                "artisan",
                "composer.json",
                "public/index.php",
                "public/.htaccess",
                "bootstrap/app.php",
                "vendor/autoload.php",
                "bootstrap/cache/packages.php",
                "bootstrap/cache/services.php",
                ".release-manifest.json",
            ]:
                self.assertIn(required, names, f"Expected {required} in release zip")

            # Forbidden files excluded.
            forbidden = [
                ".env",
                ".env.production",
                ".env.example",
                "auth.json",
                "Dockerfile",
                "phpunit.xml",
                "compose.yaml",
                "public/hot",
                "public/release.json",
                "bootstrap/cache/config.php",
                "tests/Feature/SecretTest.php",
                "node_modules/left-pad/index.js",
                "vendor/bin/phpunit",
                "storage/logs/laravel.log",
                "storage/app/public/upload.txt",
                "storage/framework/sessions/sess1",
                "storage/framework/views/view.php",
                "storage/framework/cache/data/cache1",
                "storage/framework/down",
                "deploy-runner.php",
            ]
            for f in forbidden:
                self.assertNotIn(f, names, f"Forbidden file {f} leaked into release zip!")

            # Required empty storage directories present as directory entries.
            for dir_entry in ["storage/framework/views/", "storage/framework/sessions/", "storage/logs/"]:
                self.assertIn(dir_entry, names)

            manifest = json.loads(zf.read(".release-manifest.json").decode("utf-8"))
            self.assertEqual(manifest["sha"], sha)
            self.assertIn("artisan", manifest["files"])
            for rel, digest in manifest["files"].items():
                actual = hashlib.sha256(zf.read(rel)).hexdigest()
                self.assertEqual(actual, digest, f"SHA-256 mismatch inside zip for {rel}")

    def test_fails_if_vendor_missing(self) -> None:
        import shutil

        shutil.rmtree(self.src / "vendor")
        out = self.root / "should_not_exist.zip"
        proc = subprocess.run(
            [sys.executable, str(BUILD_SCRIPT), "--source", str(self.src), "--output", str(out), "--sha", "c" * 40],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertNotEqual(proc.returncode, 0)
        self.assertFalse(out.exists())


class FakeFTP_TLS:
    """In-memory mock of ftplib.FTP_TLS recording protocol order."""

    def __init__(self, context=None, timeout=None):
        self.calls: list[tuple] = []
        self.remote_files: dict[str, bytes] = {}
        self.cwd_path = "/home/testuser/api.johanlopezrey1.helioho.st"
        self.app_root = self.cwd_path
        self.dirs = {self.cwd_path}
        self.entries = ["artisan", "public", "app", "vendor", ".env"]
        self.reported_size_override: int | None = None
        self.context = context

    def set_debuglevel(self, level):
        pass

    def connect(self, host, port, timeout=90):
        self.calls.append(("connect", host, port))

    def login(self, user, passwd):
        self.calls.append(("login", user))
        self.password_used = passwd

    def prot_p(self):
        self.calls.append(("prot_p",))

    def set_pasv(self, pasv):
        self.calls.append(("set_pasv", pasv))

    def cwd(self, path):
        from ftplib import error_perm

        self.calls.append(("cwd", path))
        target = path if path.startswith("/") else posixpath.join(self.cwd_path, path)
        target = posixpath.normpath(target)
        if target not in self.dirs and target != "/api.johanlopezrey1.helioho.st":
            raise error_perm(f"550 Directory {path} not found")
        self.cwd_path = target

    def pwd(self):
        return self.cwd_path

    def mkd(self, path):
        from ftplib import error_perm

        self.calls.append(("mkd", path))
        target = posixpath.normpath(posixpath.join(self.cwd_path, path))
        if target in self.dirs:
            raise error_perm("550 Directory already exists")
        self.dirs.add(target)

    def abs_path(self, path: str) -> str:
        p = path if path.startswith("/") else posixpath.join(self.cwd_path, path)
        return posixpath.normpath(p)

    def nlst(self):
        if self.entries:
            return list(self.entries)
        # List only files/dirs directly inside current directory.
        prefix = self.cwd_path.rstrip("/") + "/"
        found = set()
        for d in self.dirs:
            if d.startswith(prefix) and "/" not in d[len(prefix):].strip("/"):
                found.add(d[len(prefix):].rstrip("/"))
        for f in self.remote_files:
            if f.startswith(prefix) and "/" not in f[len(prefix):]:
                found.add(f[len(prefix):])
        return sorted(found)

    def storbinary(self, cmd, fp, blocksize=8192):
        target = self.abs_path(cmd.split(" ", 1)[1])
        data = fp.read()
        self.calls.append(("storbinary", target, len(data)))
        self.remote_files[target] = data

    def size(self, name):
        abs_name = self.abs_path(name)
        if self.reported_size_override is not None:
            return self.reported_size_override
        return len(self.remote_files.get(abs_name, b""))

    def delete(self, name):
        abs_name = self.abs_path(name)
        self.calls.append(("delete", abs_name))
        if abs_name not in self.remote_files:
            from ftplib import error_perm

            raise error_perm("550 File not found")
        self.remote_files.pop(abs_name, None)

    def rename(self, src, dst):
        abs_src, abs_dst = self.abs_path(src), self.abs_path(dst)
        self.calls.append(("rename", abs_src, abs_dst))
        if abs_src not in self.remote_files:
            from ftplib import error_perm

            raise error_perm("550 Source file not found")
        self.remote_files[abs_dst] = self.remote_files.pop(abs_src)

    def quit(self):
        self.calls.append(("quit",))


class UploadFtpsTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory(prefix="caz-ftps-test-")
        self.addCleanup(self.tmp.cleanup)
        self.zip_path = Path(self.tmp.name) / "release.zip"
        self.zip_path.write_bytes(b"PK\x03\x04" + os.urandom(4096))

    def run_uploader(self, fake: FakeFTP_TLS, extra_env: dict | None = None) -> dict:
        env = {
            "FTP_SERVER": "tommy2.heliohost.org",
            "FTP_PORT": "21",
            "FTP_USERNAME": "caz-deploy",
            "FTP_PASSWORD": "super-secret-password",
            "FTP_REMOTE_DIR": fake.app_root,
            "DEPLOY_ZIP": str(self.zip_path),
            "DEPLOY_ID": "12345-1-abc1234",
            "DEPLOY_SHA": "d" * 40,
        }
        if extra_env:
            env.update(extra_env)

        fake_factory = lambda context=None, timeout=None: fake

        with mock.patch.dict(os.environ, env, clear=True), mock.patch.object(upload_ftps, "FTP_TLS", fake_factory):
            upload_ftps.main()

        return fake.remote_files

    def test_uploads_in_safe_order_with_tls_and_last_trigger(self) -> None:
        fake = FakeFTP_TLS()
        files = self.run_uploader(fake)

        kinds = [c[0] for c in fake.calls]
        self.assertIn("prot_p", kinds, "Data channel TLS encryption (prot_p) was not enabled")
        self.assertIn(("set_pasv", True), fake.calls)

        work_abs = f"{fake.app_root}/.deploy-incoming"
        # Find indices in ordered call log (all stored as canonical absolute paths).
        zip_upload_idx = next(i for i, c in enumerate(fake.calls) if c[0] == "storbinary" and c[1].endswith(".zip.part"))
        zip_rename_idx = next(
            i for i, c in enumerate(fake.calls)
            if c == ("rename", f"{work_abs}/release-12345-1-abc1234.zip.part", f"{work_abs}/release.zip")
        )
        trigger_upload_idx = next(i for i, c in enumerate(fake.calls) if c[0] == "storbinary" and ".trigger" in c[1])
        trigger_rename_idx = next(
            i for i, c in enumerate(fake.calls)
            if c == ("rename", f"{work_abs}/deploy-12345-1-abc1234.trigger.part", f"{work_abs}/deploy.trigger")
        )

        self.assertLess(zip_upload_idx, zip_rename_idx)
        self.assertLess(zip_rename_idx, trigger_upload_idx)
        self.assertLess(trigger_upload_idx, trigger_rename_idx)

        # Final files exist ONLY inside .deploy-incoming (never polluting app root), and no .part leftovers.
        self.assertIn(f"{work_abs}/release.zip", files)
        self.assertIn(f"{work_abs}/deploy.trigger", files)
        self.assertNotIn(f"{fake.app_root}/release.zip", files)
        self.assertFalse(any(k.endswith(".part") for k in files), f"Leftover .part files: {list(files)}")
        self.assertEqual(files[f"{work_abs}/release.zip"], self.zip_path.read_bytes())

        trigger = json.loads(files[f"{work_abs}/deploy.trigger"].decode("utf-8"))
        self.assertEqual(trigger["deployId"], "12345-1-abc1234")
        self.assertEqual(trigger["sha"], "d" * 40)

        # Password never appears in any command argument recorded.
        for call in fake.calls:
            self.assertNotIn("super-secret-password", " ".join(str(x) for x in call))

    def test_refuses_non_laravel_remote_directory(self) -> None:
        fake = FakeFTP_TLS()
        fake.entries = ["index.html", "readme.txt"]
        with self.assertRaises(SystemExit) as ctx:
            self.run_uploader(fake)
        self.assertNotEqual(ctx.exception.code, 0)
        self.assertFalse(any(c[0] == "storbinary" for c in fake.calls), "Uploader wrote files to a non-Laravel directory!")

    def test_aborts_on_size_mismatch_without_triggering_deploy(self) -> None:
        fake = FakeFTP_TLS()
        fake.reported_size_override = 123  # Wrong size.
        with self.assertRaises(SystemExit) as ctx:
            self.run_uploader(fake)
        self.assertNotEqual(ctx.exception.code, 0)
        self.assertFalse(any(c[0] == "storbinary" and ".trigger" in c[1] for c in fake.calls), "Trigger must never be sent after size mismatch!")


class HostNormalizationTests(unittest.TestCase):
    def test_plain_hostname_defaults_to_port_21(self):
        self.assertEqual(upload_ftps.normalize_host_and_port("tommy2.heliohost.org", ""), ("tommy2.heliohost.org", 21))

    def test_tolerates_surrounding_whitespace_scheme_and_trailing_slash(self):
        self.assertEqual(
            upload_ftps.normalize_host_and_port("  ftps://tommy2.heliohost.org/ \n", " 21 "),
            ("tommy2.heliohost.org", 21),
        )
        self.assertEqual(
            upload_ftps.normalize_host_and_port("ftp://tommy2.heliohost.org:2121", ""),
            ("tommy2.heliohost.org", 2121),
        )

    def test_tolerates_surrounding_quotes_and_key_equals_prefix(self):
        self.assertEqual(
            upload_ftps.normalize_host_and_port('"tommy2.heliohost.org"', ""),
            ("tommy2.heliohost.org", 21),
        )
        self.assertEqual(
            upload_ftps.normalize_host_and_port("FTP_SERVER=ftp://tommy2.heliohost.org/ ", ""),
            ("tommy2.heliohost.org", 21),
        )
        self.assertEqual(
            upload_ftps.normalize_host_and_port("ftpserver=tommy2.heliohost.org", ""),
            ("tommy2.heliohost.org", 21),
        )

    def test_rejects_invalid_host_characters_and_bad_ports(self):
        for bad in ["", "bad host.com", "host with space", "host:abc", "..", "host..evil", "under_score.com"]:
            with self.assertRaises(SystemExit, msg=f"Expected rejection for {bad!r}"):
                upload_ftps.normalize_host_and_port(bad, "")
        # Error output must never include the secret value itself.
        try:
            upload_ftps.normalize_host_and_port("super_secret_host!!@xyz.com", "")
            self.fail("Expected SystemExit")
        except SystemExit as exc:
            self.assertNotIn("super_secret_host", str(exc.code))
        with self.assertRaises(SystemExit):
            upload_ftps.normalize_host_and_port("tommy2.heliohost.org", "99999")


prepare_cf = load_module("prepare_cf_secrets", REPO_ROOT / "scripts/ci/prepare_cf_secrets.py")


class CloudflareSecretCleanerTests(unittest.TestCase):
    def test_extracts_prefixed_token_from_curly_quotes_and_labels(self):
        tok = "cfut_" + ("a1B2" * 10) + ("12345678")  # 5 + 40 + 8 = 53 chars
        self.assertEqual(len(tok), 53)
        self.assertEqual(prepare_cf.clean_token(f'“{tok}”'), tok)
        self.assertEqual(prepare_cf.clean_token(f"Token: {tok}, please use"), tok)
        self.assertEqual(prepare_cf.clean_token(f"Bearer {tok}"), tok)

    def test_legacy_token_wrappers_stripped(self):
        tok = "a" * 40
        self.assertEqual(prepare_cf.clean_token(f'  "{tok}"\n'), tok)
        self.assertEqual(prepare_cf.clean_token(f"CLOUDFLARE_API_TOKEN={tok}"), tok)

    def test_account_id_from_url_and_quotes(self):
        acct = "0123456789abcdef0123456789abcdef"
        self.assertEqual(prepare_cf.clean_account_id(f"https://dash.cloudflare.com/{acct}/workers-and-pages"), acct)
        self.assertEqual(prepare_cf.clean_account_id(f'“{acct}”'), acct)

    def test_rejects_unrecoverable_and_never_leaks_secret(self):
        with self.assertRaises(ValueError):
            prepare_cf.clean_token("short")
        with self.assertRaises(ValueError):
            prepare_cf.clean_token("abc—def_—0123456789012345678901234567890123")
        with self.assertRaises(ValueError):
            prepare_cf.clean_account_id("not-an-account")


if __name__ == "__main__":
    unittest.main(verbosity=2)
