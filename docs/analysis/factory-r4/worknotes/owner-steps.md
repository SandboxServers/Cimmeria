# factory-r4: owner steps

> **Type:** How-to · **Audience:** The owner · **Updated:** 2026-12-21
> **Companions:** [ledger](../README.md), [threat model](threat-model.md), [UAT and rollback](uat.md)

Only the owner does these. No agent creates an App, reads a key, or changes a label, variable, secret or Environment. Never paste a key into an issue, a pull request, the board or a chat.

Steps 1 to 4 can be done at any time. They turn nothing on. Do them before the probes (R4-20). Step 5 is the go.

## 1. Create the push App

GitHub, your organisation's or account's settings, Developer settings, GitHub Apps, New GitHub App.

| Field | Value |
|---|---|
| Name | Your choice. It shows as the author of factory commits |
| Homepage | The repository |
| Webhook | Off |
| Repository permissions | **Contents: Read and write** and **Variables: Read-only**. The second lets the push see a pause the moment before it writes. Metadata: Read-only is added by itself |
| Everything else | No access. In particular: no Workflows, Pull requests, Administration, Actions or Issues |
| Where can it be installed | Only this account |

Then generate one private key, and install the App on **this repository only**.

Why no Workflows permission: with it missing, GitHub itself refuses a commit from this App that changes a workflow file. That is a second lock behind the factory's own path check.

Do not add this App to any ruleset's bypass list.

## 2. Create the Environment

Repository settings, Environments:

1. New Environment `factory-push`.
2. Add the secret `FACTORY_PUSH_APP_PRIVATE_KEY`: the whole key file.
3. Add the variable `FACTORY_PUSH_APP_ID`: the App's id.

Leave "Deployment branches and tags" without a restriction, on this Environment and on the two that exist. You decided that on 2026-12-21 (R4-C6); what it means is in the [threat model](threat-model.md#accepted-risk-any-branch-can-use-the-factory-environments).

Then delete the downloaded key file. If you need the key again, make a new one.

## 3. Check the first App's permissions

The existing factory App opens the pull request, so its installation needs:

- Issues: Read and write
- Pull requests: Read and write
- Actions: Read-only
- Contents: Read-only
- Variables: Read and write

Add what is missing, then accept the new permissions on the installation page. Do **not** give it Contents write. The design session did not check what it has today.

## 4. Add the label and the variable

1. Label `factory:plan`. Suggested text: "An approver asks the factory to research and plan this issue".
2. Label `factory:build`. Suggested text: "An approver has read the plan and asks the factory to write this change".
3. Repository variable `FACTORY_CODE` with the value `off`.
4. Label `factory:opt-in`. The factory acts only on an issue that has it.

## 5. Turn the lane on

You approved this on 2026-12-21, on the condition that the planning stages are built first. Do it only after waves 5 to 8 are on `main`, the probes pass, and the R4-21 pull request has merged:

1. Set `FACTORY_CODE` to `on`.
2. Add `factory:plan` to the first test issue, then to the first pilot issue.
3. Read the three comments the factory posts: research, acceptance criteria, plan. If something is wrong, change the issue text or write a comment, and add `factory:plan` again (remove it first if it is still there).
4. When the plan is right, add `factory:build`. That is your approval of this exact plan. If someone edits the issue or the plan after that, the build is refused.
5. After the merge, check the items the factory left for a person, and close the issue. The factory does not close it.

To turn it off again: [UAT § Rollback](uat.md#rollback).

## Decisions to give first

Steps 1 to 4 need no more decisions, and neither does step 5: turn-on, R4-C4 and R4-C5 are decided. Four calls about planning (R4-C13 to R4-C16) are built to the recommendation; say so before wave 7 starts if you want something else. R4-C12, which files the factory may not touch in the release tools, was answered on 2026-12-22 (R4-58). R4-C7 can wait until the third pilot merge, and R4-C8 to R4-C11 until the pilot. They are in the [ledger](../README.md#owner-calls).
