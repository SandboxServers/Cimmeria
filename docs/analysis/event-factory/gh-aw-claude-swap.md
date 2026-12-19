# gh aw with a Claude subscription token: the engine-swap options

> **Historical (2026-12-16):** the Python event factory was retired by [factory-replacement](../factory-replacement/README.md). Kept as a record; nothing is dispatched from here.

Owner question (2026-12-12): keep gh aw (`.github/workflows/*.md` compiled to `.lock.yml`) on GitHub-hosted runners, but have the agent step run Claude Code authenticated with a subscription OAuth token (`CLAUDE_CODE_OAUTH_TOKEN`, made by `claude setup-token`) in place of the Copilot CLI. The owner accepts the fragility, the ToS risk and the prompt-injection responsibility, and wants the most reliable workable hack.

This note sits beside [design.md](design.md) and does not change it. It does correct one claim there: design.md §4.3 rejected "Option D, an OAuth token smuggled into gh aw" because it would defeat the AWF proxy. That is no longer true. AWF v0.29.21+ can send a static Anthropic credential as `Authorization: Bearer`, so the OAuth token stays in the API-proxy sidecar the same way an API key does (§2).

**Owner ruling, 2026-12-12 (final).** Option 1 is the factory engine. It replaces design.md Option B (BD-2 yes). BD-1, BD-3 and BD-4 are resolved in §8, and the `environment: lab` gate in §7 is dropped. The campaign packets are in [packets-wave3.md](packets-wave3.md) and [packets-wave4.md](packets-wave4.md); step 1 of the campaign is the §6 test, run by the owner as EF-U2.

**Status: research only. Nothing below has run.** Every claim comes from reading source at gh-aw **v1.4.8** (released 2026-12-05) and gh-aw-firewall (AWF) **v0.29.23**, the version v1.4.8 lock files pin. The one live check is a string scan of the local Claude Code binary. The scratch-repo test in §6 is what turns this into evidence.

## 1. Verdict

**Recommended: Option 1, `engine: claude` with the OAuth token as the proxy's static Anthropic key and `auth-scheme: Bearer`.** It is a frontmatter-only hack: no lock patching, no fork. It keeps the AWF firewall, the credential-isolating API proxy, the MCP gateway, safe outputs, threat detection and token-usage logging, because the compiler still emits the normal Claude engine. Open risks: whether the `oauth-2025-04-20` beta header reaches Anthropic (two non-secret ways to send it, §2.3), whether the detection job inherits the auth scheme, and whether Anthropic keeps accepting subscription tokens from this path.

| Option | Works? | Keeps sandbox and safe outputs | Fragility | Effort |
| --- | --- | --- | --- | --- |
| 1. `engine: claude` + hooks | Very likely (3 unknowns, §2.4) | All of it | Low to medium: uses documented fields, but relies on an Anthropic header quirk | ~0.5 day including the scratch test |
| 2. Imported declarative engine | Yes, with work | Firewall and safe outputs yes; Claude tool allowlists, harness and parser only if you rebuild them; detection falls back to Copilot | Medium: an evolving behaviors schema you now own | 2 to 4 days |
| 3. Post-compile lock patch | Yes | Yes, if the patch only touches auth | High: anchors move with each release, and the patch must be redone on every compile | 1 day, plus every upgrade |
| 4. Fork or vendor gh aw | Yes | Yes | Highest: upstream releases every few days, and setup actions and AWF are pinned to upstream | 3+ days, plus ongoing rebases |

## 2. Option 1: `engine: claude` plus the existing hooks

### 2.1 What the compiler and runtime check

- **No compile-time check of the credential.** `ClaudeEngine.GetRequiredSecretNames` returns `ANTHROPIC_API_KEY` (unless WIF, Databricks OIDC or `copilot-requests` is configured). That name is only used to (a) emit an activation-job step `validate_multi_secret.sh ANTHROPIC_API_KEY 'Claude Code' ...`, which checks that the secret is **non-empty**, with no format check for Anthropic, and (b) list the secret for redaction (`GH_AW_SECRET_NAMES`). See `pkg/workflow/claude_engine.go`, `secrets_validation.go`, and lines 253-257 of `.github/workflows/engine-conformance-claude.lock.yml`.
- **The real credential never enters the agent container.** The execute step passes `ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}` to the host-side `awf` command, which hands it to the api-proxy sidecar. The agent container gets `ANTHROPIC_BASE_URL` pointing at the proxy and the placeholder `ANTHROPIC_AUTH_TOKEN=sk-ant-placeholder-key-for-credential-isolation` (AWF `docs/api-proxy-sidecar.md`, `credential-protection.js`).
- **Why the documented `CLAUDE_CODE_OAUTH_TOKEN` route fails.** The gh-aw docs say OAuth tokens are ignored (`reference/auth.mdx` line 228; `engines/claude.md`). In the code: `engine.env: CLAUDE_CODE_OAUTH_TOKEN: ${{ secrets.X }}` is a strict-mode error (`strict_mode_env_validation.go` allows secrets only on keys in `GetSupportedEnvVarKeys`, which is `ANTHROPIC_API_KEY`). With `strict: false` it is still dropped from the step env by `FilterEnvForSecrets` and kept out of the container by `--exclude-env`. Claude Code would never see it.
- **The route that does work.** AWF's Anthropic provider (`containers/api-proxy/providers/anthropic/auth.js`) supports a static-key auth-scheme override, and gh-aw v1.4.8 exposes it as `sandbox.agent.targets.anthropic.auth-scheme` (schema: "Optional HTTP authentication scheme for static credentials, for example Bearer"). `awf_config_build.go` lines 249-269 write it to the AWF config as `apiProxy.targets.anthropic.authScheme`. The sidecar then sends `Authorization: Bearer <ANTHROPIC_API_KEY value>` in place of `x-api-key`. An OAuth access token (`sk-ant-oat01-...`) in that slot is exactly what Anthropic's OAuth path expects. This needs AWF v0.29.21 or later (`specs/awf-config-sources-spec.md` line 166); v1.4.8 pins v0.29.23.

### 2.2 The frontmatter

Store the OAuth token in a repository secret **named `ANTHROPIC_API_KEY`**. That satisfies the activation validation step and redaction without touching anything else. Mapping a `CLAUDE_CODE_OAUTH_TOKEN` secret through `engine.env: ANTHROPIC_API_KEY: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}` passes strict mode, but the validation step still reads `secrets.ANTHROPIC_API_KEY` and would fail on an empty secret. Use the plain name, and say in the secret's description and in a workflow comment that it holds an OAuth token.

```yaml
engine:
  id: claude
  model: <concrete-model-id>        # example placeholder: a full model ID the subscription allows, not an alias (see 2.4 b)
  env:
    ANTHROPIC_BETAS: oauth-2025-04-20   # non-secret, strict-legal, reaches the container via --env-all
sandbox:
  agent:
    targets:
      anthropic:
        auth-scheme: Bearer           # sidecar sends Authorization: Bearer <secret>
strict: true
```

### 2.3 The beta header

Anthropic's API has required `anthropic-beta: oauth-2025-04-20` on OAuth-bearer requests. AWF adds that beta **only** on its OIDC path (`buildOidcHeaders`), not for static keys. It does preserve and merge an `anthropic-beta` header sent by the client (AWF `docs/auth-matrix.md` line 159). Inside the container, Claude Code sees a placeholder auth token and a custom base URL, so it will not add the OAuth beta by itself. There are two non-secret ways to make it add the beta. Both are in the local Claude Code binary's strings:

1. `ANTHROPIC_BETAS=oauth-2025-04-20`. Claude Code appends listed betas. The binary also has the messages "experimental betas are disabled by your organization's policy", "is generally available; the header is not sent" and "dropped on 3P", so it can drop entries. Test it.
2. Fallback: `ANTHROPIC_CUSTOM_HEADERS="anthropic-beta: oauth-2025-04-20"`. A raw header on every request, which the proxy merges.

If neither reaches the wire, use the narrow Option-3 patch in §4.3. If Anthropic no longer requires the beta, neither is needed.

### 2.4 Unknowns the scratch test settles

a. **Beta header on the wire.** Above. The proof is a successful first turn, plus a negative run without the header (§6, step 8).
b. **Proxy startup validation and model fetch.** At startup the sidecar probes `POST /v1/messages` with `{}` and fetches `/v1/models`, using the static headers and no OAuth beta. `containers/api-proxy/key-validation.js` handles results like this: 2xx or 400 counts as valid, 401 or 403 is logged as `auth_rejected` (a `warn` log line), and anything else is `inconclusive`. `recordAuthReadiness` only gates renewable (broker) auth (`upstream-dispatch-response.js` line 31), so for a static key a rejected probe should only log a warning. A failed model fetch marks provider discovery `failed`, which could break alias resolution or `allowedModels`. Pinning a concrete `engine.model` avoids depending on the model list. Check the api-proxy log for `key_validation` and `model_cache_refresh_failed`.
c. **Threat-detection job.** `reference/threat-detection.md` line 285: when the detection engine matches the main engine, detection inherits `engine.env`, `api-target` and model aliases. It does not say it inherits `sandbox.agent.targets.*.auth-scheme`. If detection gets `x-api-key: <oauth token>`, it fails. With the default `continue-on-error: true` that applies the warn-mode policy, which converts or aborts some outputs. Fallbacks, in order: a narrow patch on the detection job's AWF config (§4.3); `safe-outputs.threat-detection.engine: false` with custom scan steps; or detection on Copilot with a `COPILOT_GITHUB_TOKEN`. The choice is **BlockedDecision BD-3**.
d. **AI-credit cap.** `apiProxy.maxAiCredits` prices calls as if they used the API. Under a subscription the number is notional, but it still works as a per-run budget stop. Keep it.
e. **Server-side "is this Claude Code" checks.** Anthropic has gated OAuth traffic on looking like Claude Code. The agent *is* Claude Code (`--print --output-format stream-json`, `claude_engine.go` lines 265 and 309), so leave the default system prompt alone. Do not pass `--system-prompt` through `engine.args`; append-style instructions are fine.

### 2.5 What breaks, and what is kept

- Kept: the AWF egress allowlist, the credential-isolating proxy (the token stays in the sidecar, is excluded from the container and redacted from logs), the MCP gateway, all safe-output jobs, threat detection (subject to 2.4c), harness retries, token-usage logging (`token-usage.jsonl`), and the Claude tool allowlists.
- Breaks or changes: you are on an unsupported auth path, so a gh-aw or AWF release may change header handling without notice. The subscription's usage limits are shared with the owner's interactive Claude use, and an exhausted window shows up as 429s that the harness waits out within the step timeout. The token is long-lived (about a year per Claude Code's `setup-token`; verify), and a revoked or expired token fails every run at the first turn.
- Fragility: **low to medium.** Every field used is documented in v1.4.8. The fragile part is Anthropic's side: the OAuth beta, and acceptance of subscription tokens outside the interactive CLI.

## 3. Option 2: a custom engine

- **No `engine: id: custom` with raw steps in v1.4.8.** `reference/third-party-agent.md` line 14: "there is no `engine: custom`." Custom engines are **imported declarative definitions** (`engine.behaviors`: installation, execution `command-name`, `harness-script`, MCP `config-adapter`, log parser, `supported-env-var-keys`, `secret-strategy`), for example `.github/workflows/shared/opencode.md` upstream.
- **What it loses compared with Option 1:** Claude-specific per-command bash allowlists and tool restrictions (unless the definition implements them); the Claude harness's resume and retry rules (behavior-defined engines get the conservative generic loop, `reference/engines.md` line 210); the Claude stream-json parser, so token usage and session reconstruction only cover what your parser emits; and threat detection, which falls back to **Copilot** for custom engines unless the definition opts into self-detection (`secret-strategy: universal-llm-consumer`, `reference/threat-detection.md` lines 325-331) or names `detection-engine: claude`, which brings back the Option 1 credential path anyway.
- **What it keeps:** the AWF firewall and safe outputs (framework jobs), and the MCP gateway if you write a config adapter.
- **It does not solve auth by itself.** AWF reads static Anthropic credentials only from `ANTHROPIC_API_KEY` (`auth-matrix.md` line 139). A declarative engine either needs the same `auth-scheme: Bearer` trick, or passes `CLAUDE_CODE_OAUTH_TOKEN` into the container as direct auth, which defeats credential isolation and is what design.md feared.
- Fragility **medium** (you own a definition against an evolving schema). Effort **2 to 4 days**. Not worth it when Option 1 exists.

## 4. Option 3: post-compile patching of the `.lock.yml`

### 4.1 Mechanics

Run `gh aw compile`, then a script that rewrites exact anchors: the inline `printf '%s\n' "{...awf-config...}"` JSON (to add `"authScheme":"Bearer"` under `apiProxy.targets.anthropic`), or the execute step's `env:` block (to add a header env var). In a Claude lock at v1.4.8, the anchors are the AWF config `printf` (around line 1199), the `awf --config ...` command (around line 1228) and `ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}` (lines 1231 and 1316).

### 4.2 Fragility and how to pin it

- The lock file is regenerated on every compile, and the generated text (image digests, AWF flags, step order) changes nearly every release. Anchors break silently unless the script fails loudly.
- The `# gh-aw-metadata` header carries `frontmatter_hash`, `body_hash` and `compiler_version`. The activation step `check_workflow_timestamp_api.cjs` compares the source `.md` against the header, not the lock body, so a body-only patch should pass. **Verify that in the scratch run.**
- If `gh aw compile --validate` runs in CI, or anyone recompiles, the patch is undone.
- Pinning: `gh extension install github/gh-aw --pin v1.4.8`. Make the patch script (PowerShell, beside the workflows) assert the `compiler_version` and each anchor's count (exactly 1), exit non-zero on any mismatch, and then run a verify pass (step 7 in §6). Run compile, patch and verify in one wrapper so nobody compiles by hand.
- Fragility **high**. Effort about 1 day, plus a re-check on every gh-aw bump.

### 4.3 The narrow fallback, used only if Option 1 falls short

If the beta header (2.4a) or detection auth (2.4c) cannot be fixed in frontmatter, patch only that: add `"authScheme":"Bearer"` to the detection job's AWF config JSON, or add one `env:` line. Keep it under 10 lines with exact-match anchors, and file an upstream issue asking for `targets.anthropic.extra-headers` (Copilot already has `extra-headers`) or for detection to inherit `targets`.

## 5. Option 4: fork or vendor gh aw

- gh-aw is MIT. A fork could add a `claude-oauth` provider or Anthropic `extra-headers` in a few dozen lines of Go.
- The cost is maintenance. Upstream ships a release every few days. Compiled locks pin upstream's setup actions and AWF images by SHA and digest, so a fork that changes runtime behavior must also publish its own actions or containers. Every upgrade becomes a rebase plus a recompile of all workflows.
- Fragility **highest**. Effort **3+ days**, plus ongoing rebases. Only worth it as an upstream PR, which Option 1 already makes unnecessary.

## 6. Recommended hack: step list

The owner runs every step that touches the token or a live run. No agent uses the owner's credential.

1. **Scratch repo.** Create a throwaway **private** repository with no other secrets, and note that runs use Actions minutes. Do not use Cimmeria.
2. **Tooling.** Run `gh extension install github/gh-aw --pin v1.4.8`, then `gh aw init` in the scratch repo.
3. **Token.** On the owner's machine, run `claude setup-token`. Store the result as the repository secret `ANTHROPIC_API_KEY` (§2.2).
4. **Minimal workflow** `.github/workflows/oauth-smoke.md`: `on: workflow_dispatch`; `permissions: contents: read`; `engine` and `sandbox` as in §2.2; `safe-outputs: add-comment: {max: 1}` aimed at a fixed test issue, with `threat-detection: true`; a one-line prompt such as "Read README.md and comment its first heading."
5. **Compile.** Run `gh aw compile oauth-smoke`, commit both files and push.
6. **Run.** Run `gh aw run oauth-smoke`, or dispatch it from the Actions tab.
7. **Verify** (artifacts and logs). In the lock file: the AWF config JSON contains `"authScheme":"Bearer"`, and `ANTHROPIC_API_KEY` appears only in host-step `env:` and in `--exclude-env` and redaction. In the run: the api-proxy log shows `key_validation` (any status) and successful `/v1/messages` calls; the agent stdio log has assistant turns; `token-usage.jsonl` is non-empty; the detection job gives a verdict, not "no security verdict"; and the safe-output comment exists. The token string appears nowhere in logs (redaction).
8. **Negative controls.** Rerun with `ANTHROPIC_BETAS` removed. If that also succeeds, the beta is not needed; drop it. Then rerun with `auth-scheme` removed and expect a 401. That proves the Bearer path is the one doing the work. If step 7 failed on the beta, try `ANTHROPIC_CUSTOM_HEADERS` (§2.3) before falling back to §4.3.
9. **Detection.** If detection failed on auth, take the BD-3 decision, then retest.
10. **Pin and guard.** Pin `engine.version` (Claude Code) and the gh-aw version. Add a CI check that runs on the `.lock.yml` files and fails if `"authScheme":"Bearer"` is missing or if `ANTHROPIC_API_KEY` appears in a container `--env`. On every gh-aw bump, rerun steps 5-8 in the scratch repo before Cimmeria.
11. **Then Cimmeria.** Only after BD-1 to BD-4 below are decided.

## 7. Combining with a self-hosted Windows runner (Ghidra, x64dbg, lab)

- **gh aw jobs cannot run on Windows.** `reference/self-hosted-runners.md` line 10: "Runners must be Linux with Docker support. macOS and Windows are not supported." The agent, detection and framework jobs stay on GitHub-hosted `ubuntu-latest` (agent: `runs-on`; framework: `runs-on-slim`; detection: `safe-outputs.threat-detection.runs-on`).
- **Per-job `runs-on` exists** for custom top-level `jobs:` and for `safe-outputs.jobs.<name>.runs-on` (schema lines 2911 and 12875). A safe job, though, runs on agent output and has no `environment:` field, so it is a direct prompt-injection path onto the workstation with no human gate.
- **Recommended shape:** a separate plain Actions workflow, `lab-stage.yml`, with `runs-on: [self-hosted, Windows, cimmeria-lab]`. *(Ruled 2026-12-12: no `environment: lab` gate and no approval; the factory judges when the lab is needed. The campaign names it `factory-research.yml`: the runner is EF-30 and the workflow EF-33.)* Trigger it with `workflow_dispatch`, or from a gh-aw safe output that only adds a label or files an issue naming the probe. Its inputs are an allowlisted probe name plus an artifact ID, never free text that becomes a prompt or a command. It runs fixed scripts (headless Ghidra, lab CLI), uploads artifacts, and a later gh-aw run on a hosted runner analyses them.
- **If the Windows stage itself runs an LLM**, it is `claude -p` directly, on the workstation's own Claude login (design.md Option B's pattern), with no AWF on Windows, so it gets only `--allowedTools`, `--strict-mcp-config` and the runner's own isolation. This is the highest-risk point in the whole design: a workstation with debugger and Ghidra MCP access. Give it a runner group restricted to that one workflow where the repo allows it, no fork-PR triggers, approval for outside contributors' workflow runs, and no App key or repo write token in the job.
- **WSL2 option:** a Linux runner in WSL2 with Docker could host gh aw jobs on the workstation. It shares the host with everything else, so isolation is weak, and it cannot reach Windows GUI tools cleanly. Not recommended.

## 8. Owner decisions (all resolved 2026-12-12)

- **BD-1, resolved: yes.** Robots may use the lab, Ghidra and x64dbg whenever the factory judges it necessary, with no approval gate and no `research-ok` label. The Windows stage may run an LLM (`claude -p` locally on the workstation runner).
- **BD-2, resolved: replace.** This gh aw path replaces design.md Option B for every hosted stage. `claude -p` survives only on the workstation research tier.
- **BD-3, resolved: the narrow lock patch** (§4.3) if detection does not inherit `auth-scheme`. It is built only if the EF-U2 test shows the need (EF-25).
- **BD-4, resolved: accepted.** The owner rotates the token and carries the shared-quota risk. The factory adds a quota guard that pauses near the limit (EF-27 `quota.py`, EF-28 wiring).

## 9. Sources

- gh-aw v1.4.8 (`github/gh-aw`): `pkg/workflow/claude_engine.go`, `secrets_validation.go`, `strict_mode_env_validation.go`, `awf_config_build.go` (249-269), `awf_config.go` (286-293), `awf_env.go`, `threat_detection_inline_engine.go`, `pkg/parser/schemas/main_workflow_schema.json`, `.github/workflows/engine-conformance-claude.lock.yml`, `docs/src/content/docs/reference/{engines.md, engines/claude.md, auth.mdx, threat-detection.md, third-party-agent.md, self-hosted-runners.md, sandbox.md}`, `specs/awf-config-sources-spec.md`, ADR 59636.
- AWF v0.29.23 (`github/gh-aw-firewall`): `containers/api-proxy/providers/anthropic/auth.js`, `providers/anthropic.js`, `provider-env-constants.json`, `key-validation.js` (358-383), `upstream-dispatch-response.js` (30-34), `credential-protection.js`, `docs/auth-matrix.md` (139, 159), `docs/api-proxy-sidecar.md`.
- Local Claude Code binary: strings `ANTHROPIC_BETAS`, `ANTHROPIC_CUSTOM_HEADERS`, `oauth-2025-04-20`, `CLAUDE_CODE_OAUTH_TOKEN`.
- `D:\temp\gh-aw-demo-web-main\.github\workflows\factory-review-anthropic.lock.yml` (the Copilot-engine lock shape).
