import io
import json
import tempfile
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stdout
from http.client import HTTPConnection
from pathlib import Path
from uuid import uuid4

import feedback


class FeedbackTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.database = Path(directory.name) / "feedback.sqlite3"
        self.server = feedback.FeedbackServer(self.database, 0)
        self.addCleanup(self.server.server_close)
        self.thread = threading.Thread(target=self.server.serve_forever, args=(.02,))
        self.thread.start()
        self.addCleanup(self.thread.join)
        self.addCleanup(self.server.shutdown)
        self.vote = dict(id=str(uuid4()), page="home", lang="zh", vote="no", reason="")

    def request(self, body, path=feedback.ENDPOINT, method="POST", mime="application/json"):
        connection = HTTPConnection(*self.server.server_address, timeout=5)
        try:
            connection.request(method, path, body, {"Content-Type": mime})
            response = connection.getresponse()
            return response.status, json.loads(response.read())
        finally:
            connection.close()

    def submit(self, **changes):
        return self.request(json.dumps({**self.vote, **changes}).encode("utf-8"))

    def report(self):
        output = io.StringIO()
        with redirect_stdout(output):
            feedback.report(self.database)
        return output.getvalue()

    def test_vote_change_reason_and_report_by_page_and_language(self):
        self.assertEqual(self.submit(), (200, {"ok": True}))
        self.assertIn("home\tzh\t1\t0\t1", self.report())
        self.submit(reason="例子缺了一步")
        self.submit(lang="en", reason="The example is incomplete")
        self.submit(page="installation", vote="yes")
        self.submit(id=str(uuid4()), vote="yes")
        self.submit()  # A repeat vote on refresh should preserve submitted comments.
        self.assertIn("例子缺了一步", self.report())
        self.submit(reason="第二步报错")
        self.assertNotIn("例子缺了一步", self.report())
        self.assertIn("第二步报错", self.report())
        self.assertEqual(self.submit(vote="yes", reason="例子缺了一步")[0], 200)
        report = self.report()
        self.assertIn("home\tzh\t2\t2\t0", report)
        self.assertIn("home\ten\t1\t0\t1", report)
        self.assertIn("installation\tzh\t1\t1\t0", report)
        self.assertIn("The example is incomplete", report)
        self.assertNotIn("例子缺了一步", report)
        self.assertNotIn("第二步报错", report)
        self.assertNotIn(self.vote["id"], report)

    def test_simultaneous_retries_count_once(self):
        with ThreadPoolExecutor(max_workers=5) as pool:
            results = list(pool.map(lambda _: self.submit(), range(5)))
        self.assertEqual(results, [(200, {"ok": True})] * 5)
        self.assertIn("home\tzh\t1\t0\t1", self.report())

    def test_rejects_invalid_values_and_no_public_read(self):
        for changes in (dict(id="xxx"), dict(lang="xx"), dict(page="../docs"),
                        dict(reason="a" * 501), dict(reason="\ud800"), dict(vote=True)):
            with self.subTest(changes=changes):
                self.assertEqual(self.submit(**changes)[0], 400)
        self.assertEqual(self.request(b"{")[0], 400)
        self.assertEqual(self.request(b"x" * 8193)[0], 413)
        self.assertEqual(self.request(b"{}", mime="text/plain")[0], 415)
        self.assertEqual(self.request(None, method="GET")[0], 405)
        self.assertEqual(self.request(None, path="/report", method="GET")[0], 404)
        self.assertNotIn("home", self.report())
        self.assertEqual(self.submit(reason="🙂" * 500)[0], 200)

    def test_save_failure_is_retryable(self):
        self.server.database = self.database.parent / "missing" / "db"
        self.assertEqual(self.submit(), (503, {"ok": False}))
        self.server.database = self.database
        self.assertEqual(self.submit(), (200, {"ok": True}))
        self.assertIn("home\tzh\t1\t0\t1", self.report())


if __name__ == "__main__":
    unittest.main()
