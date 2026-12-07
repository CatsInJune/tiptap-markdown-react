import hashlib
import io
import json
from pathlib import Path
import tarfile
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

import pull


class AssetResponse:
    def __init__(self, status, headers, chunks):
        self.status = status
        self.headers = headers
        self.chunks = iter(chunks)

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def read1(self, size):
        chunk = next(self.chunks, b"")
        if isinstance(chunk, Exception):
            raise chunk
        return chunk


class PullTest(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()
        (self.root / "releases").mkdir()
        (self.root / "shared" / "assets").mkdir(parents=True)
        self.previous = self.root / "releases" / "manual-initial"
        self.previous.mkdir()
        (self.previous / "index.html").write_text("old content")
        (self.root / "current").symlink_to(self.previous)

    def archive(self, release, unsafe=None, asset=b"editor"):
        files = {
            "./index.html": b'<script src="/assets/main-abcd.js"></script>',
            "./release.json": json.dumps({"release": release, "commit": "a" * 40}).encode(),
            "./assets/main-abcd.js": asset,
        }
        bundle = io.BytesIO()
        with tarfile.open(fileobj=bundle, mode="w:gz") as archive:
            root = tarfile.TarInfo(".")
            root.type = tarfile.DIRTYPE
            archive.addfile(root)
            for filename, data in files.items():
                entry = tarfile.TarInfo(filename)
                entry.size = len(data)
                archive.addfile(entry, io.BytesIO(data))
            if unsafe:
                archive.addfile(unsafe)
        return bundle.getvalue()

    def request(self, number, unsafe=None, asset=b"editor"):
        request = f"{number}-1"
        release = f"mdkit-{request}"
        bundle = self.archive(release, unsafe, asset)
        return {
            "schema": 1,
            "request_id": request,
            "run_number": number,
            "release": release,
            "commit": "a" * 40,
            "sha256": hashlib.sha256(bundle).hexdigest(),
            "asset_id": number,
        }, bundle

    def run_pull(self, manifest, archive, healthy=True):
        def fake_fetch(url, limit):
            self.assertEqual(url, pull.CHANNEL)
            return json.dumps(manifest).encode()

        def fake_download(asset_id, output):
            self.assertEqual(asset_id, manifest["asset_id"])
            self.assertIsNotNone(archive, "an installed release should be reused")
            output.write_bytes(archive)
            return hashlib.sha256(archive).hexdigest()

        with patch.object(pull, "fetch", side_effect=fake_fetch), patch.object(
            pull, "download_archive", side_effect=fake_download
        ), patch.object(pull, "healthy", return_value=healthy):
            pull.live(self.root)

    def test_asset_timeout_resumes_at_the_last_written_byte(self):
        archive = self.root / "release.tar.gz"
        head = AssetResponse(200, {"Content-Length": "10"}, [b"asset-", TimeoutError()])
        tail = AssetResponse(206, {"Content-Range": "bytes 6-9/10", "Content-Length": "4"}, [b"body"])
        with patch.object(pull.opener, "open", side_effect=[head, tail]) as opener:
            digest = pull.download_archive(123, archive)

        initial, resumed = [call.args[0] for call in opener.call_args_list]
        self.assertEqual(initial.full_url, f"{pull.RELEASE_API}/123")
        self.assertEqual(initial.get_header("Accept"), "application/octet-stream")
        self.assertIsNone(initial.get_header("Range"))
        self.assertEqual(resumed.get_header("Range"), "bytes=6-")
        self.assertEqual(archive.read_bytes(), b"asset-body")
        self.assertEqual(digest, hashlib.sha256(b"asset-body").hexdigest())

    def test_invalid_asset_range_is_discarded_and_a_full_response_restarts(self):
        archive = self.root / "release.tar.gz"
        head = AssetResponse(200, {"Content-Length": "10"}, [b"asset-", TimeoutError()])
        wrong_range = AssetResponse(206, {"Content-Range": "bytes 7-9/10"}, [b"bad"])
        full = AssetResponse(200, {"Content-Length": "10"}, [b"asset-body"])
        with patch.object(pull.opener, "open", side_effect=[head, wrong_range, full]) as opener:
            digest = pull.download_archive(123, archive)

        self.assertEqual(opener.call_args.args[0].get_header("Range"), "bytes=6-")
        self.assertEqual(archive.read_bytes(), b"asset-body")
        self.assertEqual(digest, hashlib.sha256(b"asset-body").hexdigest())

    def test_healthy_channel_uses_raw_github_without_an_api_request(self):
        with patch.object(pull, "fetch", return_value=b"manifest") as fetch:
            self.assertEqual(pull.fetch_channel(), b"manifest")
        fetch.assert_called_once_with(pull.CHANNEL, pull.JSON_LIMIT)

    def test_channel_uses_the_exact_contents_ref_on_timeout_or_raw_404(self):
        missing = HTTPError(pull.CHANNEL, 404, "not found", {}, None)
        for failure in (TimeoutError(), missing):
            with self.subTest(error=type(failure).__name__), patch.object(
                pull, "fetch", side_effect=[failure, b"manifest"]
            ) as fetch:
                self.assertEqual(pull.fetch_channel(), b"manifest")
            self.assertEqual(fetch.call_count, 2)
            self.assertEqual(fetch.call_args.args, (pull.CHANNEL_API, pull.JSON_LIMIT))
            self.assertTrue(pull.CHANNEL_API.endswith("/production.json?ref=mdkit-production"))
            self.assertEqual(fetch.call_args.kwargs["Accept"], "application/vnd.github.raw+json")

    def test_contents_404_leaves_the_current_release_alone(self):
        missing = HTTPError(pull.CHANNEL_API, 404, "not found", {}, None)
        with patch.object(pull, "fetch", side_effect=[TimeoutError(), missing]):
            pull.live(self.root)
        self.assertEqual(pull.current_release(self.root), self.previous)
        self.assertEqual(pull.read_state(self.root), {})

    def test_success_reuses_installed_asset_for_explicit_rollback(self):
        first, archive = self.request(101)
        self.run_pull(first, archive)
        self.assertEqual(pull.current_release(self.root).name, first["release"])
        self.assertEqual(pull.read_state(self.root)["result"], "applied")
        self.assertEqual((self.root / "shared/assets/main-abcd.js").read_bytes(), b"editor")

        second, archive = self.request(102)
        self.run_pull(second, archive)
        rollback = dict(first, request_id="103-1", run_number=103)
        self.run_pull(rollback, None)
        self.assertEqual(pull.current_release(self.root).name, first["release"])

        self.run_pull(second, None)
        self.assertEqual(pull.current_release(self.root).name, first["release"])

    def test_bad_archive_rejected_before_cutover(self):
        request, archive = self.request(101)
        request["sha256"] = "b" * 64
        with self.assertRaisesRegex(pull.Rejected, "SHA-256 mismatch"):
            self.run_pull(request, archive)
        self.assertEqual(pull.current_release(self.root), self.previous)
        self.assertEqual(pull.read_state(self.root)["result"], "rejected")
        self.run_pull(request, None)

    def test_same_request_cannot_choose_a_different_release(self):
        first, archive = self.request(101)
        self.run_pull(first, archive)
        second, archive = self.request(102)
        second.update(request_id=first["request_id"], run_number=first["run_number"])
        with self.assertRaisesRegex(pull.Rejected, "request changed"):
            self.run_pull(second, archive)
        self.assertEqual(pull.current_release(self.root).name, first["release"])

    def test_health_failure_restores_previous_release(self):
        request, archive = self.request(101)
        with self.assertRaisesRegex(pull.Rejected, "local HTTPS"):
            self.run_pull(request, archive, healthy=False)
        self.assertEqual(pull.current_release(self.root), self.previous)
        self.assertEqual(pull.read_state(self.root)["result"], "rejected")

    def test_archives_cannot_write_outside_the_stage_or_install_symlinks(self):
        traversal = tarfile.TarInfo("../outside")
        symlink = tarfile.TarInfo("assets/link")
        symlink.type = tarfile.SYMTYPE
        symlink.linkname = "/etc/shadow"
        for number, entry in enumerate((traversal, symlink), start=101):
            with self.subTest(entry=entry.name):
                request, archive = self.request(number, unsafe=entry)
                with self.assertRaises(pull.Rejected):
                    self.run_pull(request, archive)
                self.assertEqual(pull.current_release(self.root), self.previous)

    def test_an_existing_shared_asset_cannot_be_overwritten(self):
        first, archive = self.request(101)
        self.run_pull(first, archive)
        second, archive = self.request(102, asset=b"changed editor")
        with self.assertRaisesRegex(pull.Rejected, "conflicting shared asset"):
            self.run_pull(second, archive)
        self.assertEqual((self.root / "shared/assets/main-abcd.js").read_bytes(), b"editor")
        self.assertEqual(pull.current_release(self.root).name, first["release"])

    def test_recovers_interruption_before_reading_channel(self):
        request, archive = self.request(101)
        self.run_pull(request, archive)
        pull.write_state(self.root, request, "switching", previous=self.previous.name)
        with patch.object(pull, "healthy", return_value=False), patch.object(
            pull, "fetch", side_effect=TimeoutError
        ):
            with self.assertRaises(TimeoutError):
                pull.live(self.root)
        self.assertEqual(pull.current_release(self.root), self.previous)
        self.assertEqual(pull.read_state(self.root)["result"], "rejected")

    def test_reserved_directories_are_not_pruned(self):
        for number in range(101, 105):
            request, archive = self.request(number)
            self.run_pull(request, archive)
        self.assertEqual(
            {item.name for item in (self.root / "releases").iterdir()},
            {"manual-initial", "mdkit-102-1", "mdkit-103-1", "mdkit-104-1"},
        )


if __name__ == "__main__":
    unittest.main()
