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
| Repository permissions | **Contents: Read and write**. Metadata: Read-only is added by itself |
| Everything else | No access. In particular: no Workflows, Pull requests, Administration, Actions or Issues |
| Where can it be installed | Only this account |

Then generate one private key, and install the App on **this repository only**.

Why no Workflows permission: with it missing, GitHub itself refuses a commit from this App that changes a workflow file. That is a second lock behind the factory's own path check.

Do not add this App to any ruleset's bypass list.

## 2. Create the Environment and limit all three to `main`

Repository settings, Environments:

1. New Environment `factory-push`.
2. Add the secret `FACTORY_PUSH_APP_PRIVATE_KEY`: the whole key file.
3. Add the variable `FACTORY_PUSH_APP_ID`: the App's id.
4. Deployment branches and tags: "Selected branches and tags", with the one rule `main`.
5. If you choose (a) for R4-C6: set the same rule on `factory-app` and `factory-inference`.

Then delete the downloaded key file. If you need the key again, make a new one.

After the last point, start one triage run (or wait for the next one) and check that it still works. Triage runs on `main`, so it should.

## 3. Check the first App's permissions

The existing factory App opens the pull request, so its installation needs:

- Issues: Read and write
- Pull requests: Read and write
- Actions: Read-only
- Contents: Read-only

Add what is missing, then accept the new permissions on the installation page. Do **not** give it Contents write. The design session did not check what it has today.

## 4. Add the label and the variable

1. Label `factory:build`. Suggested text: "An approver asks the factory to write this change".
2. Repository variable `FACTORY_CODE` with the value `off`.

## 5. Turn the lane on

Only after the probes pass and the R4-21 pull request has merged:

1. Set `FACTORY_CODE` to `on`.
2. Add `factory:build` to the first pilot issue.

To turn it off again: [UAT § Rollback](uat.md#rollback).

## Decisions to give first

R4-C1 to R4-C5 are needed for step 5. R4-C6 is needed for step 2. The rest can wait until the pilot. All eleven are in the [ledger](../README.md#owner-calls).
