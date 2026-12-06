"""Tests for link.py: sub-issues and Project fields, through a fake gh runner."""

import contextlib
import io
import json
import unittest

import link

PROJECT = {
    "id": "P1",
    "fields": {
        "nodes": [
            {},
            {"id": "F1", "name": "Campaign", "options": [{"id": "O1", "name": "repo-slimming"}]},
        ]
    },
    "items": {"nodes": []},
}


def variables(args):
    """The -f and -F key=value pairs of a gh api call, without the query."""
    found = {}
    for flag, pair in zip(args, args[1:]):
        if flag in ("-f", "-F") and not pair.startswith("query="):
            key, _, value = pair.partition("=")
            found[key] = value
    return found


class FakeGh:
    """A gh stand-in: answers reads from canned data and records every call."""

    def __init__(self, items=()):
        self.calls = []
        self.project = dict(PROJECT, items={"nodes": list(items)})

    def __call__(self, args):
        self.calls.append(list(args))
        if args[:3] == ["gh", "repo", "view"]:
            return json.dumps({"name": "Cimmeria", "owner": {"login": "SandboxServers"}})
        query = next(a[len("query=") :] for a in args if a.startswith("query="))
        if "addSubIssue" in query:
            return json.dumps({"data": {"addSubIssue": {"issue": {"number": 5}}}})
        if "addProjectV2ItemById" in query:
            return json.dumps({"data": {"addProjectV2ItemById": {"item": {"id": "NEW"}}}})
        if "updateProjectV2ItemFieldValue" in query:
            return json.dumps({"data": {"updateProjectV2ItemFieldValue": {"projectV2Item": {}}}})
        if "projectV2(" in query:
            return json.dumps({"data": {"organization": {"projectV2": self.project}}})
        number = variables(args)["number"]
        return json.dumps({"data": {"repository": {"issue": {"id": f"I_{number}"}}}})


def run_main(argv, fake):
    """Run link.main with the fake runner; return (exit code, stdout)."""
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        code = link.main(argv, run=fake)
    return code, out.getvalue()


def mutations(calls):
    """The gh calls that carry a GraphQL mutation."""
    return [call for call in calls if any("mutation" in arg for arg in call)]


class LinkTest(unittest.TestCase):
    def test_sub_issue_mutation_uses_node_ids(self):
        fake = FakeGh()
        code, _ = run_main(["sub", "--parent", "5", "--child", "7"], fake)
        self.assertEqual(code, 0)
        muts = mutations(fake.calls)
        self.assertEqual(len(muts), 1)
        self.assertEqual(variables(muts[0]), {"issueId": "I_5", "subIssueId": "I_7"})

    def test_field_adds_item_when_missing(self):
        fake = FakeGh()
        code, _ = run_main(
            ["field", "--issue", "5", "--project", "1", "--field", "Campaign", "--value", "repo-slimming"],
            fake,
        )
        self.assertEqual(code, 0)
        muts = mutations(fake.calls)
        self.assertEqual(len(muts), 2)
        self.assertEqual(variables(muts[0]), {"projectId": "P1", "contentId": "I_5"})
        self.assertEqual(
            variables(muts[1]),
            {"projectId": "P1", "itemId": "NEW", "fieldId": "F1", "optionId": "O1"},
        )

    def test_field_reuses_existing_item(self):
        same = {"number": 5, "repository": {"nameWithOwner": "SandboxServers/Cimmeria"}}
        fake = FakeGh(items=[{"id": "ITEM5", "content": same}])
        code, _ = run_main(
            ["field", "--issue", "5", "--project", "1", "--field", "Campaign", "--value", "repo-slimming"],
            fake,
        )
        self.assertEqual(code, 0)
        muts = mutations(fake.calls)
        self.assertEqual(len(muts), 1)
        self.assertEqual(
            variables(muts[0]),
            {"projectId": "P1", "itemId": "ITEM5", "fieldId": "F1", "optionId": "O1"},
        )

    def test_field_ignores_item_with_same_number_in_other_repo(self):
        other = {"number": 5, "repository": {"nameWithOwner": "SandboxServers/Elsewhere"}}
        fake = FakeGh(items=[{"id": "OTHER5", "content": other}])
        code, _ = run_main(
            ["field", "--issue", "5", "--project", "1", "--field", "Campaign", "--value", "repo-slimming"],
            fake,
        )
        self.assertEqual(code, 0)
        muts = mutations(fake.calls)
        self.assertEqual(len(muts), 2)
        self.assertEqual(variables(muts[1])["itemId"], "NEW")

    def test_unknown_option_exit_1(self):
        fake = FakeGh()
        code, _ = run_main(
            ["field", "--issue", "5", "--project", "1", "--field", "Campaign", "--value", "nope"],
            fake,
        )
        self.assertEqual(code, 1)
        self.assertEqual(mutations(fake.calls), [])

    def test_dry_run_calls_nothing_mutating(self):
        fake = FakeGh()
        code, sub_out = run_main(["sub", "--parent", "5", "--child", "7", "--dry-run"], fake)
        self.assertEqual(code, 0)
        self.assertIn("addSubIssue", sub_out)
        code, field_out = run_main(
            ["field", "--issue", "5", "--project", "1", "--field", "Campaign", "--value", "repo-slimming", "--dry-run"],
            fake,
        )
        self.assertEqual(code, 0)
        self.assertIn("addProjectV2ItemById", field_out)
        self.assertIn("updateProjectV2ItemFieldValue", field_out)
        self.assertEqual(mutations(fake.calls), [])


if __name__ == "__main__":
    unittest.main()
