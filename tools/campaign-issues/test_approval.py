"""Tests for approval.py: a packet is approved only by a hash-bound comment from a writer."""

import io
import json
import subprocess
import unittest
from contextlib import redirect_stdout

import approval
from approval import Comment, body_hash, check

BODY = "Packet RS-14\n\nSteps: edit approval.py.\n"
GOOD = f"Looks right.\napproved-sha256: {body_hash(BODY)}\n"
AT = "2026-01-02T00:00:00Z"


def comment(login, text, is_bot=False):
    """A comment by login, created at a fixed time."""
    return Comment(login=login, body=text, created_at=AT, is_bot=is_bot)


def roles(**by_login):
    """A role lookup: the named logins get their role, everyone else reads only."""
    return lambda login: by_login.get(login, "read")


class ApprovalTest(unittest.TestCase):
    def test_body_edited_after_approval_fails(self):
        edited = BODY + "Extra line added after approval.\n"
        result = check(edited, "author", [comment("maintainer", GOOD)], roles(maintainer="write"))
        self.assertEqual(result, (False, "hash mismatch"))

    def test_correct_hash_from_read_role_fails(self):
        result = check(BODY, "author", [comment("reader", GOOD)], roles(reader="read"))
        self.assertEqual(result, (False, "role read cannot approve"))

    def test_valid_approval_passes(self):
        result = check(BODY, "author", [comment("maintainer", GOOD)], roles(maintainer="write"))
        self.assertEqual(result, (True, "approved by maintainer"))

    def test_label_without_comment_fails(self):
        result = check(BODY, "author", [comment("maintainer", "LGTM")], roles(maintainer="admin"))
        self.assertEqual(result, (False, "no approval"))

    def test_author_approval_fails(self):
        result = check(BODY, "author", [comment("author", GOOD)], roles(author="admin"))
        self.assertEqual(result, (False, "author cannot approve"))

    def test_bot_approval_fails(self):
        result = check(BODY, "author", [comment("ci[bot]", GOOD, is_bot=True)], roles())
        self.assertEqual(result, (False, "bot cannot approve"))

    def test_rest_bot_type_cannot_approve(self):
        item = {"user": {"login": "helper", "type": "Bot"}, "body": GOOD, "created_at": AT}
        comments = approval.read_comments(7, "owner/name", lambda args: json.dumps([[item]]))
        result = check(BODY, "author", comments, roles(helper="write"))
        self.assertEqual(result, (False, "bot cannot approve"))

    def test_null_user_comment_is_skipped(self):
        item = {"user": None, "body": GOOD, "created_at": AT}
        comments = approval.read_comments(7, "owner/name", lambda args: json.dumps([[item]]))
        self.assertEqual(comments, [])

    def test_missing_user_type_is_an_error(self):
        item = {"user": {"login": "maintainer"}, "body": GOOD, "created_at": AT}
        with self.assertRaises(ValueError):
            approval.read_comments(7, "owner/name", lambda args: json.dumps([[item]]))

    def test_unclosed_fence_before_approval_does_not_approve(self):
        text = f"Quoted:\n~~~\nnever closed\napproved-sha256: {body_hash(BODY)}\n"
        result = check(BODY, "author", [comment("maintainer", text)], roles(maintainer="write"))
        self.assertEqual(result, (False, "no approval"))

    def test_unbalanced_html_comment_does_not_approve(self):
        open_text = f"<!-- note\napproved-sha256: {body_hash(BODY)}\n"
        closed_text = f"<!-- note -->\n{GOOD}"
        result = check(BODY, "author", [comment("maintainer", open_text)], roles(maintainer="write"))
        self.assertEqual(result, (False, "no approval"))
        result = check(BODY, "author", [comment("maintainer", closed_text)], roles(maintainer="write"))
        self.assertEqual(result, (True, "approved by maintainer"))

    def test_triage_role_fails(self):
        result = check(BODY, "author", [comment("triager", GOOD)], roles(triager="triage"))
        self.assertEqual(result, (False, "role triage cannot approve"))

    def test_crlf_body_hashes_like_lf(self):
        self.assertEqual(body_hash("a\r\nb\r\n"), body_hash("a\nb\n"))
        crlf_body = BODY.replace("\n", "\r\n")
        result = check(crlf_body, "author", [comment("maintainer", GOOD)], roles(maintainer="write"))
        self.assertEqual(result, (True, "approved by maintainer"))
        line = "approved-sha256: " + "0" * 64 + "\r\n"
        self.assertEqual(approval.approved_hash(comment("x", line)), "0" * 64)

    def test_approval_line_inside_code_fence_does_not_approve(self):
        text = f"Example:\n```\napproved-sha256: {body_hash(BODY)}\n```\n"
        result = check(BODY, "author", [comment("maintainer", text)], roles(maintainer="write"))
        self.assertEqual(result, (False, "no approval"))

    def test_two_approval_lines_do_not_approve(self):
        text = GOOD + f"approved-sha256: {body_hash(BODY)}\n"
        result = check(BODY, "author", [comment("maintainer", text)], roles(maintainer="write"))
        self.assertEqual(result, (False, "no approval"))

    def test_uppercase_or_padded_hash_is_rejected(self):
        upper = f"approved-sha256: {body_hash(BODY).upper()}\n"
        padded = f"approved-sha256: {body_hash(BODY)} \n"
        for text in (upper, padded):
            result = check(BODY, "author", [comment("maintainer", text)], roles(maintainer="write"))
            self.assertEqual(result, (False, "no approval"))

    def test_failing_role_lookup_skips_that_commenter(self):
        def role_of(login):
            if login == "broken":
                raise subprocess.CalledProcessError(1, ["gh"])
            return "write" if login == "maintainer" else "read"

        newer = Comment("broken", GOOD, "2026-02-01T00:00:00Z", False)
        older = comment("maintainer", GOOD)
        result = check(BODY, "author", [older, newer], role_of)
        self.assertEqual(result, (True, "approved by maintainer"))

    def test_untrusted_label_refuses_valid_approval(self):
        result = check(
            BODY,
            "author",
            [comment("maintainer", GOOD)],
            roles(maintainer="write"),
            labels=("intake:untrusted",),
        )
        self.assertEqual(result, (False, "refused: issue carries intake:untrusted"))

    def test_repo_argument_reaches_both_gh_calls(self):
        item = {"user": {"login": "maintainer", "type": "User"}, "body": GOOD, "created_at": AT}
        data = {"body": BODY, "author": {"login": "author"}, "labels": []}
        calls = []

        def fake_run(args):
            calls.append(args)
            if args[:3] == ["gh", "issue", "view"]:
                return json.dumps(data)
            if "--paginate" in args:
                return json.dumps([[item]])
            return "write\n"

        with redirect_stdout(io.StringIO()):
            code = approval.main(["check", "--issue", "7", "--repo", "owner/name"], run=fake_run)
        self.assertEqual(code, 0)
        self.assertIn("owner/name", calls[0])
        self.assertIn("repos/owner/name/issues/7/comments", calls[1])
        self.assertIn("repos/owner/name/collaborators/maintainer/permission", calls[2])


if __name__ == "__main__":
    unittest.main()
