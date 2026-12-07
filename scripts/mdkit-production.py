"""Build, select, and verify a release of the mdkit.cn static site."""

import argparse
import base64
from datetime import datetime, timezone
import hashlib
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tarfile
import time
from urllib.error import HTTPError
from urllib.request import Request, urlopen


REPO = "CatsInJune/tiptap-markdown-react"
SITE = "https://mdkit.cn"
CHANNEL = "mdkit-production"
ARCHIVE_NAME = "mdkit-site.tar.gz"
ICP_RECORD = "豫ICP备2026063315号-1"
RELEASE_PATTERN = re.compile(r"mdkit-[0-9]+-[0-9]+")
REQUEST_PATTERN = re.compile(r"[0-9]+-[0-9]+")
COMMIT_PATTERN = re.compile(r"[0-9a-f]{40}")
CHECKSUM_PATTERN = re.compile(r"[0-9a-f]{64}")
ASSET_PATTERN = re.compile(r"/assets/[A-Za-z0-9_.-]+\.(js|css)")
MAX_METADATA = 64 * 1024


class AssetReferences(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.scripts = set()
        self.styles = set()
        self.feed(html)
        if not self.scripts or not self.styles:
            raise ValueError("The homepage lacks root-relative JavaScript or CSS assets.")

    def handle_starttag(self, tag, attributes):
        attributes = dict(attributes)
        if tag == "script":
            path = attributes.get("src") or ""
            if ASSET_PATTERN.fullmatch(path) and path.endswith(".js"):
                self.scripts.add(path)
        if tag == "link" and attributes.get("rel") == "stylesheet":
            path = attributes.get("href") or ""
            if ASSET_PATTERN.fullmatch(path) and path.endswith(".css"):
                self.styles.add(path)


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False) + "\n", encoding="utf-8")


def checksum(path):
    with path.open("rb") as handle:
        digest = hashlib.sha256()
        for part in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(part)
        return digest.hexdigest()


def summarize(message):
    print(message, flush=True)
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with Path(summary).open("a", encoding="utf-8") as output:
            output.write(message + "\n\n")


def validate_identity(metadata, release, commit=None):
    if not isinstance(metadata, dict) or not RELEASE_PATTERN.fullmatch(release) or metadata.get("release") != release:
        raise ValueError("Release metadata does not match the requested release.")
    confirmed = metadata.get("commit")
    if not isinstance(confirmed, str) or not COMMIT_PATTERN.fullmatch(confirmed):
        raise ValueError("Release metadata must contain a full Git SHA.")
    if commit is not None and confirmed != commit:
        raise ValueError("Release metadata does not match the requested commit.")


def package(source, output, release, commit):
    site = source / "site/dist"
    version = json.loads((source / "package.json").read_text(encoding="utf-8"))["version"]
    record = {
        "release": release,
        "commit": commit,
        "version": version,
        "built_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    validate_identity(record, release, commit)
    homepage = AssetReferences((site / "index.html").read_text(encoding="utf-8"))
    for asset in homepage.scripts | homepage.styles:
        if not (site / asset.lstrip("/")).is_file():
            raise ValueError(f"Build output is missing {asset}.")
    if not any(ICP_RECORD in (site / path.lstrip("/")).read_text(encoding="utf-8") for path in homepage.scripts):
        raise ValueError("The homepage bundles lack the production ICP filing number.")

    output.mkdir(parents=True, exist_ok=True)
    write_json(site / "release.json", record)
    archive = output / ARCHIVE_NAME

    def archive_entry(member):
        if not (member.isdir() or member.isfile()):
            raise ValueError(f"Unsupported archive entry: {member.name}")
        member.mode = 0o755 if member.isdir() else 0o644
        member.uid = member.gid = 0
        member.uname = member.gname = ""
        return member

    with tarfile.open(archive, "w:gz") as bundle:
        bundle.add(site, arcname=".", filter=archive_entry)
    write_json(output / "release.json", {**record, "sha256": checksum(archive)})
    summarize(f"Packaged `{release}` from `{commit}`.")


def read_package(directory, release, commit=None):
    metadata = json.loads((directory / "release.json").read_text(encoding="utf-8"))
    validate_identity(metadata, release, commit)
    archive = directory / ARCHIVE_NAME
    if checksum(archive) != metadata.get("sha256"):
        raise ValueError("Release archive does not match its SHA-256.")
    with tarfile.open(archive, "r:gz") as bundle:
        member = bundle.getmember("./release.json")
        if not member.isfile() or member.size > MAX_METADATA:
            raise ValueError("The packaged release.json is not a small regular file.")
        with bundle.extractfile(member) as record:
            packaged = json.load(record)
    if packaged != {key: value for key, value in metadata.items() if key != "sha256"}:
        raise ValueError("Archive and release descriptor identify different builds.")
    return metadata


def gh_release(*args):
    return subprocess.run(
        ["gh", "release", *args, "--repo", REPO], check=True, text=True,
    )


def github(method, resource, data=None):
    request = Request(f"https://api.github.com/repos/{REPO}/{resource}", method=method)
    request.add_header("Accept", "application/vnd.github+json")
    request.add_header("Authorization", f"Bearer {os.environ['GH_TOKEN']}")
    request.add_header("X-GitHub-Api-Version", "2022-11-28")
    if data is not None:
        request.add_header("Content-Type", "application/json")
        request.data = json.dumps(data).encode("utf-8")
    with urlopen(request, timeout=20) as response:
        return json.load(response)


def select_production(metadata, asset_id):
    request_id = f"{os.environ['GITHUB_RUN_ID']}-{os.environ['GITHUB_RUN_ATTEMPT']}"
    run_number = int(os.environ["GITHUB_RUN_NUMBER"])
    if not REQUEST_PATTERN.fullmatch(request_id) or run_number < 1:
        raise ValueError("Invalid workflow request identity.")
    pointer = {
        "schema": 1,
        "request_id": request_id,
        "run_number": run_number,
        "asset_id": asset_id,
        **{key: metadata[key] for key in ("release", "commit", "sha256")},
    }
    message = f"Deploy {metadata['release']} to mdkit.cn ({request_id})"
    content = json.dumps(pointer, indent=2) + "\n"

    try:
        github("GET", f"git/ref/heads/{CHANNEL}")
    except HTTPError as error:
        if error.code != 404:
            raise
        tree = github("POST", "git/trees", {
            "tree": [{"path": "production.json", "mode": "100644", "type": "blob", "content": content}],
        })
        root_commit = github("POST", "git/commits", {"message": message, "tree": tree["sha"], "parents": []})
        github("POST", "git/refs", {"ref": f"refs/heads/{CHANNEL}", "sha": root_commit["sha"]})
        return

    payload = {"message": message, "branch": CHANNEL, "content": base64.b64encode(content.encode()).decode("ascii")}
    try:
        current = github("GET", f"contents/production.json?ref={CHANNEL}")
    except HTTPError as error:
        if error.code != 404:
            raise
    else:
        previous = json.loads(base64.b64decode(current["content"]))
        previous_run = previous.get("run_number", 0)
        previous_request = previous.get("request_id", "")
        if type(previous_run) is not int or not REQUEST_PATTERN.fullmatch(previous_request):
            raise ValueError("The existing production pointer has an invalid request identity.")
        old_order = (previous_run, int(previous_request.split("-")[1]))
        new_order = (run_number, int(os.environ["GITHUB_RUN_ATTEMPT"]))
        if previous == pointer:
            return
        if old_order >= new_order:
            raise ValueError("A newer production request already exists. Dispatch a new run to change production.")
        payload["sha"] = current["sha"]
    github("PUT", "contents/production.json", payload)


def find_release_asset(release, metadata):
    version = github("GET", f"releases/tags/{release}")
    if version.get("draft") or not version.get("prerelease") or version.get("tag_name") != release:
        raise ValueError("The site must be published as a prerelease under its exact tag.")
    tag = github("GET", f"git/ref/tags/{release}")["object"]
    if tag.get("type") == "tag":
        tag = github("GET", f"git/tags/{tag['sha']}")["object"]
    if tag.get("type") != "commit" or tag.get("sha") != metadata["commit"]:
        raise ValueError("The release tag does not point at the packaged commit.")
    assets = [asset for asset in version["assets"] if asset["name"] == ARCHIVE_NAME and asset["state"] == "uploaded"]
    if len(assets) != 1:
        raise ValueError("The selected release has no unique uploaded archive.")
    asset = assets[0]
    asset_id = asset["id"]
    if type(asset_id) is not int or asset_id < 1:
        raise ValueError("The release archive has an invalid GitHub asset ID.")
    if asset.get("digest") and asset["digest"] != f"sha256:{metadata['sha256']}":
        raise ValueError("GitHub's archive checksum disagrees with the release descriptor.")
    return asset_id


def publish(directory, operation, release, commit):
    if not RELEASE_PATTERN.fullmatch(release):
        raise ValueError("Malformed production release name.")
    release_url = f"https://github.com/{REPO}/releases/tag/{release}"
    if operation == "rollback":
        directory.mkdir(parents=True, exist_ok=True)
        gh_release("download", release, "--dir", str(directory), "--pattern", ARCHIVE_NAME, "--pattern", "release.json")
        metadata = read_package(directory, release)
    else:
        metadata = read_package(directory, release, commit)
        gh_release(
            "create", release, str(directory / ARCHIVE_NAME), str(directory / "release.json"),
            "--draft", "--prerelease", "--latest=false", "--target", commit,
            "--title", f"mdkit.cn {release}", "--notes", f"Static site build from Git commit `{commit}`.",
        )
        gh_release("edit", release, "--draft=false", "--latest=false")
        summarize(f"Published [static site package `{release}`]({release_url}).")

    asset_id = find_release_asset(release, metadata)
    if operation == "build-only":
        summarize(f"Build-only complete. GitHub archive asset ID `{asset_id}` is ready for the ECS dry run.")
    else:
        select_production(metadata, asset_id)
        summarize(f"Production requested [release `{release}`]({release_url}) from `{metadata['commit']}`.")

    with Path(os.environ["GITHUB_OUTPUT"]).open("a", encoding="utf-8") as outputs:
        outputs.write(f"commit={metadata['commit']}\n")


def public_request(path, limit, content_type):
    request = Request(SITE + path, headers={"Cache-Control": "no-cache", "User-Agent": "mdkit-production-check"})
    with urlopen(request, timeout=8) as response:
        if response.status != 200 or response.url != request.full_url:
            raise ValueError(f"Unexpected HTTPS response for {path}.")
        if not any(kind in response.headers.get_content_type() for kind in content_type):
            raise ValueError(f"Unexpected content type for {path}.")
        return response.read(limit)


def verify(release, commit):
    validate_identity({"release": release, "commit": commit}, release)
    nonce = f"?mdkit_request={os.environ['GITHUB_RUN_ID']}-{os.environ['GITHUB_RUN_ATTEMPT']}"
    deadline = time.monotonic() + 420
    last_failure = "Waiting for ECS to pull the production request."
    while time.monotonic() < deadline:
        try:
            metadata = json.loads(public_request("/release.json" + nonce, MAX_METADATA, ("application/json",)))
            validate_identity(metadata, release, commit)
            homepage = AssetReferences(public_request("/" + nonce, 512 * 1024, ("text/html",)).decode("utf-8"))
            for assets, content_type in ((homepage.scripts, ("javascript",)), (homepage.styles, ("text/css",))):
                for asset in sorted(assets):
                    if not public_request(asset, 256, content_type):
                        raise ValueError(f"The public asset {asset} is empty.")
            summarize(f"**Production verified.** [mdkit.cn]({SITE}/) serves `{release}` from `{commit}` with working JS/CSS.")
            return
        except (OSError, ValueError) as error:
            last_failure = str(error)
            print(f"Waiting for public verification: {last_failure}", flush=True)
            time.sleep(15)
    summarize(f"**Public verification pending.** Expected `{release}` from `{commit}`. Last check: {last_failure}")
    sys.exit(1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    build = commands.add_parser("package")
    build.add_argument("source", type=Path)
    build.add_argument("directory", type=Path)
    build.add_argument("release")
    build.add_argument("commit")
    publication = commands.add_parser("publish")
    publication.add_argument("directory", type=Path)
    publication.add_argument("operation", choices=("build-only", "deploy", "rollback"))
    publication.add_argument("release")
    publication.add_argument("commit")
    validation = commands.add_parser("verify")
    validation.add_argument("release")
    validation.add_argument("commit")
    options = vars(parser.parse_args())
    command = options.pop("command")
    if command == "package":
        options["output"] = options.pop("directory")
        package(**options)
    elif command == "publish":
        publish(**options)
    else:
        verify(**options)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, tarfile.TarError, subprocess.CalledProcessError) as error:
        sys.exit(f"mdkit production: {error}")
