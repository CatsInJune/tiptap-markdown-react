import hashlib
import io
import json
from pathlib import Path
import tarfile
import tempfile
import unittest
from unittest.mock import patch

import pull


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
        def fake_fetch(url, limit, output=None, headers=None):
            if output is None:
                self.assertEqual(url, pull.CHANNEL)
                return json.dumps(manifest).encode()
            self.assertEqual(url, f"{pull.RELEASE_API}/{manifest['asset_id']}")
            self.assertEqual(headers["Accept"], "application/octet-stream")
            self.assertIsNotNone(archive, "an installed release should be reused")
            output.write_bytes(archive)
            return hashlib.sha256(archive).hexdigest()

        with patch.object(pull, "fetch", side_effect=fake_fetch), patch.object(pull, "healthy", return_value=healthy):
            pull.live(self.root)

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
