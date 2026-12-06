#!/usr/bin/env python3
"""Link campaign issues: sub-issues and single-select Project fields (RS-16, D-RS28).

Usage:
  python tools/campaign-issues/link.py sub --parent <n> --child <m> [--dry-run]
  python tools/campaign-issues/link.py field --issue <n> --project <number> --field <name> --value <option> [--dry-run]

Ids are read through `gh api graphql`, then one mutation runs. The owner and the
repository come from `gh repo view`. `field` adds the issue to the organisation
Project when it is absent, then sets the option. `--dry-run` runs the reads, prints
each mutation's GraphQL document and variables, and runs no mutation. gh runs through
an injectable runner, so the tests never call it. Exit 0 on success, 1 on any error.
"""

import argparse
import json
import subprocess
import sys

ISSUE_QUERY = """query($owner: String!, $repo: String!, $number: Int!) {
  repository(owner: $owner, name: $repo) { issue(number: $number) { id } }
}"""

SUB_MUTATION = """mutation($issueId: ID!, $subIssueId: ID!) {
  addSubIssue(input: {issueId: $issueId, subIssueId: $subIssueId}) { issue { number } }
}"""

PROJECT_QUERY = """query($owner: String!, $number: Int!) {
  organization(login: $owner) {
    projectV2(number: $number) {
      id
      fields(first: 50) { nodes { ... on ProjectV2SingleSelectField { id name options { id name } } } }
      items(first: 100) { nodes { id content { ... on Issue { number repository { nameWithOwner } } } } }
    }
  }
}"""

ADD_ITEM_MUTATION = """mutation($projectId: ID!, $contentId: ID!) {
  addProjectV2ItemById(input: {projectId: $projectId, contentId: $contentId}) { item { id } }
}"""

SET_FIELD_MUTATION = """mutation($projectId: ID!, $itemId: ID!, $fieldId: ID!, $optionId: String!) {
  updateProjectV2ItemFieldValue(input: {projectId: $projectId, itemId: $itemId,
    fieldId: $fieldId, value: {singleSelectOptionId: $optionId}}) { projectV2Item { id } }
}"""

DRY_ITEM = "<item id returned by addProjectV2ItemById>"


class LinkError(Exception):
    """A link that cannot be made: an unknown issue, project, field or option."""


# Errors that end a run with exit 1: our own, gh failing, or a malformed reply.
FAILURES = (LinkError, OSError, ValueError, KeyError, TypeError, subprocess.CalledProcessError)


def default_runner(args):
    """Run a command and return its stdout; gh failures raise CalledProcessError."""
    return subprocess.run(args, capture_output=True, text=True, check=True).stdout


def graphql(run, query, variables):
    """Run one GraphQL document through gh api and return its data."""
    args = ["gh", "api", "graphql", "-f", f"query={query}"]
    for key, value in variables.items():
        args += ["-F" if isinstance(value, int) else "-f", f"{key}={value}"]
    response = json.loads(run(args))
    if response.get("errors"):
        raise LinkError(response["errors"][0].get("message", "graphql error"))
    return response.get("data") or {}


def mutate(run, query, variables, dry_run):
    """Run one mutation, or with dry_run print its document and variables instead."""
    if dry_run:
        print(query)
        print(json.dumps(variables, sort_keys=True))
        return {}
    return graphql(run, query, variables)


def repo_owner_and_name(run):
    """The owner login and the repository name, read through gh repo view."""
    data = json.loads(run(["gh", "repo", "view", "--json", "owner,name"]))
    return data["owner"]["login"], data["name"]


def issue_node_id(run, owner, repo, number):
    """The GraphQL node id of an issue in the repository."""
    data = graphql(run, ISSUE_QUERY, {"owner": owner, "repo": repo, "number": number})
    issue = (data.get("repository") or {}).get("issue")
    if not issue:
        raise LinkError(f"issue #{number} not found in {owner}/{repo}")
    return issue["id"]


def project_of(run, owner, number):
    """The organisation Project with this number: its id, fields and items."""
    data = graphql(run, PROJECT_QUERY, {"owner": owner, "number": number})
    project = (data.get("organization") or {}).get("projectV2")
    if not project:
        raise LinkError(f"project {number} not found for {owner}")
    return project


def is_same_issue(content, number, full_name):
    """True when a Project item's content is issue number in the repository full_name."""
    content = content or {}
    repository = content.get("repository") or {}
    return content.get("number") == number and repository.get("nameWithOwner") == full_name


def link_sub(run, parent, child, dry_run):
    """Make the child issue a sub-issue of the parent issue."""
    owner, repo = repo_owner_and_name(run)
    variables = {
        "issueId": issue_node_id(run, owner, repo, parent),
        "subIssueId": issue_node_id(run, owner, repo, child),
    }
    mutate(run, SUB_MUTATION, variables, dry_run)
    return f"#{child} is a sub-issue of #{parent}"


def link_field(run, issue, number, field_name, option, dry_run):
    """Add the issue to the Project if absent, then set the single-select field."""
    owner, repo = repo_owner_and_name(run)
    content_id = issue_node_id(run, owner, repo, issue)
    project = project_of(run, owner, number)
    nodes = project["fields"]["nodes"] or []
    field = next((n for n in nodes if n.get("name") == field_name), None)
    if field is None:
        raise LinkError(f"no single-select field named {field_name!r} in project {number}")
    options = {o["name"]: o["id"] for o in field.get("options") or []}
    if option not in options:
        raise LinkError(f"no option {option!r} in {field_name!r}; options: {', '.join(options)}")
    item_id = next(
        (n["id"] for n in project["items"]["nodes"] or []
         if is_same_issue(n.get("content"), issue, f"{owner}/{repo}")),
        None,
    )
    if item_id is None:
        added = mutate(
            run, ADD_ITEM_MUTATION, {"projectId": project["id"], "contentId": content_id}, dry_run
        )
        item_id = DRY_ITEM if dry_run else added["addProjectV2ItemById"]["item"]["id"]
    variables = {
        "projectId": project["id"],
        "itemId": item_id,
        "fieldId": field["id"],
        "optionId": options[option],
    }
    mutate(run, SET_FIELD_MUTATION, variables, dry_run)
    return f"#{issue} has {field_name} = {option}"


def main(argv=None, run=default_runner):
    """Run the command line; return the exit code."""
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    commands = parser.add_subparsers(dest="command", required=True)
    sub = commands.add_parser("sub", help="make an issue a sub-issue of another")
    sub.add_argument("--parent", type=int, required=True, help="the parent issue number")
    sub.add_argument("--child", type=int, required=True, help="the sub-issue number")
    field = commands.add_parser("field", help="add an issue to a Project and set a field")
    field.add_argument("--issue", type=int, required=True, help="the issue number")
    field.add_argument("--project", type=int, required=True, help="the Project number")
    field.add_argument("--field", required=True, help="the single-select field name")
    field.add_argument("--value", required=True, help="the option name")
    for command in (sub, field):
        command.add_argument(
            "--dry-run", action="store_true", help="print the mutations without running them"
        )
    args = parser.parse_args(argv)
    try:
        if args.command == "sub":
            message = link_sub(run, args.parent, args.child, args.dry_run)
        else:
            message = link_field(
                run, args.issue, args.project, args.field, args.value, args.dry_run
            )
    except FAILURES as error:
        print(f"link.py: {error}", file=sys.stderr)
        return 1
    print(message)
    return 0


if __name__ == "__main__":
    sys.exit(main())
