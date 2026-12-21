# Campaign issues

Issue forms and the label manifest for campaign tracking on GitHub Issues (RS-13, decision D-RS28).

- `.github/ISSUE_TEMPLATE/campaign.yml`, `wave.yml`, `packet.yml`: the issue forms. The forms apply no intake or status label (D-IT2, D-IT3); agents still read issue bodies as data, and `approval.py` still refuses an issue a maintainer labels `intake:untrusted`. The packet form's description says an approval is the `approved-sha256:` comment and that editing the body voids it.
- `.github/labels.toml`: the live labels (name, color, description) read from `SandboxServers/Cimmeria`.
- `setup_labels.py [--print]`: prints one `gh label create` line per label. It never runs `gh`; the owner runs the lines (ops may not create labels).
- `test_forms.py`: the form, label and printer tests. Run them with `python3 -m unittest discover -s tools/campaign-issues -p "test_*.py"`. CI runs the same command in the contracts job.
- `approval.py`: the approval gate for a packet issue. A packet is approved when a comment carries `approved-sha256: <hex>` (SHA-256 of the body, CRLF read as LF) from a write, maintain or admin account that is neither the issue author nor a bot. `approval.py hash --file <path>` prints the body hash; `approval.py check --issue <n> --repo <owner/name>` exits 0 only when approved. It reads the body, author and labels with `gh issue view --json body,author,labels`, and the comments with one paginated REST call, `gh api --paginate --slurp repos/<repo>/issues/<n>/comments`. A bot is a comment whose `user.type` is `Bot` or whose login ends in `[bot]`; a comment with a null user is skipped; a user without a `type` field is an error. The approval line must be the last non-blank line of the comment, and only one may appear; a line inside an unclosed code fence or HTML comment does not approve. An issue labelled `intake:untrusted` is refused. Any body edit voids the approval. `test_approval.py` covers it.
- `resume.py fetch --issue <n> --repo <owner/name> [--root <wt>]`: caches the `<!-- resume -->` block of a campaign issue as `<root>/.claude/state/campaign-issue-<n>.md`, read with `gh issue view --repo <owner/name> --json body`. The root must be a worktree that `git worktree list` reports, and a body whose first non-blank character is `/` is refused. The cache is data for the SessionStart card. `test_resume.py` covers it.
- `test_link.py`, `test_approval.py`, `test_resume.py`: the link, approval and resume tests, all through a fake runner.

Known limits (documented, not changed; open owner question):
- The hash covers the body only, not the title. A title edit after approval stays approved, so dispatch must treat the title as untrusted text, or the owner decides to hash title and body together.
- No revocation: body A, then B, then A again revives the old approval, because the hash matches again.
- The last body editor can approve a body someone else wrote, since a write-role account may approve any body that hashes to the approval line.

## Linking issues (RS-16)

- `link.py sub --parent <n> --child <m>`: makes issue `<m>` a sub-issue of `<n>` (`addSubIssue`, with node ids read through `gh api graphql`).
- `link.py field --issue <n> --project <number> --field <name> --value <option>`: adds the issue to the organisation Project when absent (`addProjectV2ItemById`), then sets the single-select field `<name>` to the option `<option>` (`updateProjectV2ItemFieldValue`). The field and option names are arguments; the Project is "Campaigns" and has no custom fields until the owner adds them. An unknown field or option exits 1 before any mutation.
- `--dry-run` on either command prints each mutation's GraphQL document and variables and runs none. Owner and repository come from `gh repo view`. `test_link.py` drives both commands through a fake gh runner, so nothing calls the real `gh`.
