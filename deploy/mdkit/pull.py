#!/usr/bin/env python3
"""Pull and activate a GitHub release for the mdkit.cn static site."""

import argparse
import fcntl
import filecmp
import hashlib
import http.client
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import socket
import ssl
import sys
import tarfile
import tempfile
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

ROOT = Path("/var/www/tiptap-markdown-react")
HOST = "mdkit.cn"
REPOSITORY = "CatsInJune/tiptap-markdown-react"
CHANNEL = f"https://raw.githubusercontent.com/{REPOSITORY}/mdkit-production/production.json"
RELEASE_API = f"https://api.github.com/repos/{REPOSITORY}/releases/assets"
MARKER = ".mdkit-sha256"
HEALTHY_MARKER = ".mdkit-healthy"
INDEX_LIMIT = 1024 * 1024
JSON_LIMIT = 8192
ARCHIVE_LIMIT = 40 * 1024 * 1024
CONTENT_LIMIT = 160 * 1024 * 1024
MEMBER_LIMIT = 10000
TIMEOUT = 15
RELEASE_ID = re.compile(r"mdkit-[0-9]{1,24}-[0-9]{1,12}")
REQUEST_ID = re.compile(r"[0-9]{1,24}-[0-9]{1,12}")
COMMIT = re.compile(r"[0-9a-f]{40}")
DIGEST = re.compile(r"[0-9a-f]{64}")
STATE_NAME = ".mdkit-pull-state.json"


class Rejected(Exception):
    """An invalid release or failed local health check."""


class GitHubRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        url = urlsplit(newurl)
        if url.scheme != "https" or url.hostname not in {
            "api.github.com",
            "github.com",
            "raw.githubusercontent.com",
            "release-assets.githubusercontent.com",
            "objects.githubusercontent.com",
        }:
            raise Rejected("GitHub redirected to an unexpected host")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


opener = build_opener(GitHubRedirects())


def log(message):
    print(f"mdkit-pull: {message}", flush=True)


def fetch(url, limit, output=None, headers=None):
    headers = {
        "User-Agent": "mdkit-production-pull",
        "Cache-Control": "no-cache",
        **(headers or {}),
    }
    request = Request(url, headers=headers)
    with opener.open(request, timeout=TIMEOUT) as response:
        if output is None:
            data = response.read(limit + 1)
            if len(data) > limit:
                raise Rejected("HTTP response exceeded the allowed size")
            return data
        received = 0
        digest = hashlib.sha256()
        with output.open("xb") as destination:
            while chunk := response.read(65536):
                received += len(chunk)
                if received > limit:
                    raise Rejected("release archive exceeded the allowed size")
                digest.update(chunk)
                destination.write(chunk)
        return digest.hexdigest()


def read_json(data):
    try:
        value = json.loads(data)
    except (UnicodeError, ValueError) as error:
        raise Rejected("invalid JSON") from error
    if not isinstance(value, dict):
        raise Rejected("expected a JSON object")
    return value


def require_match(data, key, regex):
    value = data.get(key)
    if not isinstance(value, str) or not regex.fullmatch(value):
        raise Rejected(f"invalid {key}")
    return value


def parse_manifest(data):
    manifest = read_json(data)
    if type(manifest.get("schema")) is not int or manifest["schema"] != 1:
        raise Rejected("unsupported production manifest schema")
    require_match(manifest, "request_id", REQUEST_ID)
    require_match(manifest, "release", RELEASE_ID)
    require_match(manifest, "commit", COMMIT)
    require_match(manifest, "sha256", DIGEST)
    if type(manifest.get("asset_id")) is not int or manifest["asset_id"] < 1:
        raise Rejected("invalid asset_id")
    if "run_number" in manifest and (type(manifest["run_number"]) is not int or manifest["run_number"] < 1):
        raise Rejected("invalid run_number")
    return manifest


def limited_read(path, limit):
    with path.open("rb") as source:
        content = source.read(limit + 1)
    if len(content) > limit:
        raise Rejected(f"file exceeded the size limit: {path.name}")
    return content


def release_files(directory, manifest):
    try:
        metadata = limited_read(directory / "release.json", JSON_LIMIT)
        index = limited_read(directory / "index.html", INDEX_LIMIT)
    except FileNotFoundError as error:
        raise Rejected("the release is missing index.html or release.json") from error
    release = read_json(metadata)
    for key in ("release", "commit"):
        if release.get(key) != manifest[key]:
            raise Rejected(f"release.json {key} did not match the production manifest")
    if not index or not (directory / "assets").is_dir():
        raise Rejected("the release is missing its HTML or assets")
    return {"/release.json": metadata, "/": index}


def extract_archive(archive, directory):
    total_size = 0
    seen_files = set()
    try:
        with tarfile.open(archive, mode="r|gz") as bundle:
            for count, member in enumerate(bundle, 1):
                path = PurePosixPath(member.name)
                if count > MEMBER_LIMIT:
                    raise Rejected("too many archive entries")
                if path.is_absolute() or ".." in path.parts or {MARKER, HEALTHY_MARKER}.intersection(path.parts):
                    raise Rejected("unsafe archive path")
                destination = directory.joinpath(*path.parts)
                if member.isdir():
                    destination.mkdir(mode=0o755, parents=True, exist_ok=True)
                    continue
                if not member.isfile() or not path.parts or path in seen_files:
                    raise Rejected("unsupported or duplicate archive entry")
                total_size += member.size
                if member.size < 0 or total_size > CONTENT_LIMIT:
                    raise Rejected("extracted release exceeded the allowed size")
                seen_files.add(path)
                destination.parent.mkdir(mode=0o755, parents=True, exist_ok=True)
                with bundle.extractfile(member) as contents, destination.open("xb") as output:
                    shutil.copyfileobj(contents, output)
    except (tarfile.TarError, EOFError, FileExistsError, NotADirectoryError) as error:
        raise Rejected("invalid release archive") from error


def stage_release(manifest, directory, archive):
    url = f"{RELEASE_API}/{manifest['asset_id']}"
    headers = {"Accept": "application/octet-stream", "X-GitHub-Api-Version": "2026-03-10"}
    if fetch(url, ARCHIVE_LIMIT, archive, headers) != manifest["sha256"]:
        raise Rejected("release archive SHA-256 mismatch")
    extract_archive(archive, directory)
    release_files(directory, manifest)
    (directory / MARKER).write_text(manifest["sha256"] + "\n", encoding="ascii")


def sync_assets(directory, shared):
    if not shared.is_dir() or shared.resolve() != shared:
        raise Rejected("shared assets path is not a dedicated directory")
    for source in (directory / "assets").rglob("*"):
        if not source.is_file():
            continue
        destination = shared / source.relative_to(directory / "assets")
        if destination.is_symlink() or destination.parent.resolve() != destination.parent:
            raise Rejected("shared asset target is a symbolic link")
        if destination.exists():
            if not destination.is_file() or not filecmp.cmp(source, destination, shallow=False):
                raise Rejected(f"conflicting shared asset: {destination.name}")
            continue
        destination.parent.mkdir(mode=0o755, parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=destination.parent, prefix=".mdkit-") as staging:
            with source.open("rb") as content:
                shutil.copyfileobj(content, staging)
            staging.flush()
            os.chmod(staging.name, 0o644)
            # A hard link publishes the already-complete file without overwriting an asset.
            os.link(staging.name, destination)


def install_release(root, manifest):
    releases = root / "releases"
    target = releases / manifest["release"]
    shared = root / "shared" / "assets"
    if target.is_symlink():
        raise Rejected("existing release path is a symbolic link")
    if target.exists():
        if not target.is_dir():
            raise Rejected("existing release path is not a dedicated directory")
        try:
            recorded_digest = limited_read(target / MARKER, 65).decode("ascii").strip()
        except (FileNotFoundError, UnicodeError) as error:
            raise Rejected("existing release is missing a valid archive checksum") from error
        if recorded_digest != manifest["sha256"]:
            raise Rejected("existing release checksum does not match the requested archive")
        release_files(target, manifest)
        sync_assets(target, shared)
        return target

    with tempfile.TemporaryDirectory(dir=releases, prefix=".mdkit-stage-") as staging:
        work = Path(staging)
        directory = work / "site"
        directory.mkdir(mode=0o755)
        stage_release(manifest, directory, work / "release.tar.gz")
        sync_assets(directory, shared)
        directory.rename(target)
    return target


def healthy(expected):
    connection = http.client.HTTPSConnection(HOST, timeout=7)
    try:
        for path, body in expected.items():
            # Connect to local Nginx while verifying the public hostname and certificate.
            if connection.sock is None:
                with socket.create_connection(("127.0.0.1", 443), timeout=7) as transport:
                    connection.sock = ssl.create_default_context().wrap_socket(
                        transport, server_hostname=HOST
                    )
            connection.request("GET", path, headers={"Accept-Encoding": "identity"})
            with connection.getresponse() as response:
                if response.status != 200 or response.read(len(body) + 1) != body:
                    return False
            # Open a fresh local connection even if Nginx left the prior one alive.
            connection.close()
    except (OSError, http.client.HTTPException):
        return False
    finally:
        connection.close()
    return True


def current_release(root):
    current = root / "current"
    if not current.is_symlink():
        raise Rejected("the current site is not a release symlink")
    try:
        directory = current.resolve(strict=True)
    except FileNotFoundError as error:
        raise Rejected("the current release symlink is broken") from error
    if directory.parent != root / "releases" or not (directory / "index.html").is_file():
        raise Rejected("the current symlink does not identify a valid release")
    return directory


def switch(root, target):
    with tempfile.TemporaryDirectory(dir=root, prefix=".mdkit-switch-") as staging:
        pointer = Path(staging) / "current"
        pointer.symlink_to(target, target_is_directory=True)
        os.replace(pointer, root / "current")


def write_state(root, manifest, result, **details):
    payload = {**manifest, "result": result, **details}
    with tempfile.NamedTemporaryFile(
        dir=root, mode="w", encoding="utf-8", prefix=".mdkit-state-", delete=False,
    ) as temporary:
        path = Path(temporary.name)
        try:
            json.dump(payload, temporary)
            temporary.write("\n")
            temporary.flush()
            os.fsync(temporary.fileno())
            os.replace(path, root / STATE_NAME)
        finally:
            path.unlink(missing_ok=True)


def read_state(root):
    path = root / STATE_NAME
    if not path.exists():
        return {}
    return read_json(limited_read(path, JSON_LIMIT))


def record_success(root, manifest, target):
    (target / HEALTHY_MARKER).touch()
    write_state(root, manifest, "applied")
    releases = [
        directory
        for directory in (root / "releases").iterdir()
        if RELEASE_ID.fullmatch(directory.name)
        and not directory.is_symlink()
        and (directory / HEALTHY_MARKER).is_file()
        and directory != target
    ]
    releases.sort(key=lambda directory: (directory / HEALTHY_MARKER).stat().st_mtime, reverse=True)
    for directory in releases[2:]:
        try:
            shutil.rmtree(directory)
        except OSError as error:
            log(f"could not prune old release {directory.name}: {error}")


def recover(root, state):
    """Resolve an interrupted activation before fetching a new request."""
    if state.get("result") != "switching":
        return
    manifest = parse_manifest(json.dumps(state))
    target = root / "releases" / manifest["release"]
    if current_release(root) != target:
        return
    try:
        expected = release_files(target, manifest)
    except Rejected:
        expected = None
    if expected and healthy(expected):
        record_success(root, manifest, target)
        log(f"verified interrupted activation of {target.name}")
        return
    previous_name = state.get("previous")
    if not isinstance(previous_name, str) or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9.-]*", previous_name):
        raise Rejected("interrupted activation has no valid previous release")
    previous = root / "releases" / previous_name
    if previous.is_symlink() or not (previous / "index.html").is_file():
        raise Rejected("previous release is unavailable during recovery")
    switch(root, previous)
    write_state(root, manifest, "rejected", error="local health check failed after interruption")
    log(f"restored {previous.name} after interrupted activation")


def activate(root, manifest):
    previous = current_release(root)
    target = install_release(root, manifest)
    expected = release_files(target, manifest)
    if target != previous:
        write_state(root, manifest, "switching", previous=previous.name)
        switch(root, target)
    if not healthy(expected):
        if target != previous:
            switch(root, previous)
            log(f"restored {previous.name} after local health check failure")
        raise Rejected("local HTTPS did not serve the expected version and HTML")
    record_success(root, manifest, target)
    log(f"applied {manifest['release']} ({manifest['commit']})")


def live(root):
    with (root / ".deployment.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            log("another deployment holds the lock")
            return
        recover(root, read_state(root))
        try:
            data = fetch(CHANNEL, JSON_LIMIT)
        except HTTPError as error:
            if error.code != 404:
                raise
            log("production channel is not published")
            return
        manifest = parse_manifest(data)
        state = read_state(root)
        if "run_number" in manifest and "run_number" in state:
            candidate = (manifest["run_number"], int(manifest["request_id"].split("-")[1]))
            recorded = (state["run_number"], int(state["request_id"].split("-")[1]))
            if candidate < recorded:
                return
        if state.get("request_id") == manifest["request_id"]:
            if any(state.get(key) != manifest[key] for key in ("release", "commit", "sha256", "asset_id")):
                raise Rejected("a production request changed after it was recorded")
            if state.get("result") == "rejected":
                return
            if state.get("result") == "applied" and current_release(root).name == manifest["release"]:
                return
        try:
            activate(root, manifest)
        except Rejected as error:
            write_state(root, manifest, "rejected", error=str(error))
            raise


def dry_run(manifest_file):
    data = limited_read(manifest_file, JSON_LIMIT) if manifest_file else fetch(CHANNEL, JSON_LIMIT)
    manifest = parse_manifest(data)
    with tempfile.TemporaryDirectory(prefix="mdkit-dry-run-") as staging:
        directory = Path(staging) / "site"
        directory.mkdir()
        stage_release(manifest, directory, Path(staging) / "release.tar.gz")
    log(f"validated {manifest['release']} ({manifest['commit']})")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default=ROOT, type=Path)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--manifest-file", type=Path, help="use a local manifest for a dry run")
    options = parser.parse_args()
    if options.manifest_file and not options.dry_run:
        parser.error("--manifest-file requires --dry-run")
    os.umask(0o022)
    try:
        if options.dry_run:
            dry_run(options.manifest_file)
        else:
            live(options.root.resolve(strict=True))
    except (Rejected, OSError, http.client.HTTPException) as error:
        print(f"mdkit-pull: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
