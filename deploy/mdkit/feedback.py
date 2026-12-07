#!/usr/bin/env python3
"""Collect anonymous documentation votes and report them to a local maintainer."""
import argparse
import json
import os
import re
import sqlite3
import sys
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from uuid import UUID


ENDPOINT = "/api/doc-feedback"
MAX_BYTES = 8192
PAGE = re.compile(r"[a-z][a-z0-9]*(?:-[a-z0-9]+)*")


def validate(data):
    if not isinstance(data, dict):
        raise ValueError("Expected an object")
    token = data.get("id")
    if not isinstance(token, str):
        raise ValueError("Invalid vote ID")
    vote_id = UUID(token)
    if vote_id.version != 4 or str(vote_id) != token:
        raise ValueError("Invalid vote ID")
    page, lang, vote = data.get("page"), data.get("lang"), data.get("vote")
    if not isinstance(page, str) or len(page) > 64 or not PAGE.fullmatch(page):
        raise ValueError("Invalid document")
    if lang not in ("zh", "en") or vote not in ("yes", "no"):
        raise ValueError("Invalid language or vote")
    reason = data.get("reason", "")
    if not isinstance(reason, str) or len(reason) > 500:
        raise ValueError("Invalid reason")
    reason.encode("utf-8")  # Reject unpaired UTF-16 surrogates before writing to SQLite.
    return page, lang, token, vote, reason.strip() if vote == "no" else ""


def initialize(database):
    with closing(sqlite3.connect(database)) as db, db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS feedback (
                page TEXT NOT NULL, lang TEXT NOT NULL, id TEXT NOT NULL,
                vote TEXT NOT NULL, reason TEXT NOT NULL,
                PRIMARY KEY (page, lang, id)
            ) WITHOUT ROWID
        """)


def save(database, entry):
    with closing(sqlite3.connect(database)) as db, db:
        db.execute("""
            INSERT INTO feedback (page, lang, id, vote, reason) VALUES (?, ?, ?, ?, ?)
            ON CONFLICT (page, lang, id) DO UPDATE
            SET vote = excluded.vote,
                reason = CASE
                    WHEN excluded.vote = 'no' AND excluded.reason = '' THEN feedback.reason
                    ELSE excluded.reason
                END
        """, entry)


def report(database):
    uri = Path(database).resolve().as_uri() + "?mode=ro"
    with closing(sqlite3.connect(uri, uri=True)) as db:
        db.execute("BEGIN")  # Counts and comments reflect the same point in time.
        print("页面\t语言\t评价总数\t有帮助\t需改进")
        for row in db.execute("""
            SELECT page, lang, count(*), sum(vote = 'yes'), sum(vote = 'no') AS needs_work
            FROM feedback GROUP BY page, lang ORDER BY needs_work DESC, page, lang
        """):
            print(*row, sep="\t")
        print("\n改进原因")
        for page, lang, reason in db.execute("""
            SELECT page, lang, reason FROM feedback
            WHERE vote = 'no' AND reason != '' ORDER BY page, lang, reason
        """):
            print(page, lang, json.dumps(reason, ensure_ascii=False), sep="\t")


class FeedbackHandler(BaseHTTPRequestHandler):
    timeout = 10

    def log_message(self, format, *args):
        # The built-in request logger includes the reader's address.
        pass

    def respond(self, status, message):
        body = json.dumps(message).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        self.respond(405 if self.path == ENDPOINT else 404, {"ok": False})

    def do_POST(self):
        if self.path != ENDPOINT:
            return self.respond(404, {"ok": False})
        if self.headers.get_content_type() != "application/json":
            return self.respond(415, {"ok": False})
        try:
            size = int(self.headers.get("Content-Length", ""))
            if not 0 < size <= MAX_BYTES:
                return self.respond(413, {"ok": False})
            raw = self.rfile.read(size)
            if len(raw) != size:
                return self.respond(400, {"ok": False})
            entry = validate(json.loads(raw.decode("utf-8")))
        except (ValueError, RecursionError):
            return self.respond(400, {"ok": False})
        try:
            save(self.server.database, entry)
        except sqlite3.Error:
            print("Could not save documentation feedback.", file=sys.stderr)
            return self.respond(503, {"ok": False})
        self.respond(200, {"ok": True})


class FeedbackServer(ThreadingHTTPServer):
    def __init__(self, database, port):
        self.database = database
        initialize(database)
        super().__init__(("127.0.0.1", port), FeedbackHandler)

    def handle_error(self, request, client_address):
        # A disconnected reader can raise during a response; omit client details.
        print("Documentation feedback request interrupted.", file=sys.stderr)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    serve = commands.add_parser("serve", help="receive votes on the loopback interface")
    serve.add_argument("--db", required=True, type=Path)
    serve.add_argument("--port", type=int, default=8765)
    summary = commands.add_parser("report", help="show vote counts and improvement comments")
    summary.add_argument("--db", required=True, type=Path)
    args = parser.parse_args()
    if args.command == "report":
        report(args.db)
        return
    os.umask(0o077)
    with FeedbackServer(args.db, args.port) as server:
        server.serve_forever()


if __name__ == "__main__":
    main()
