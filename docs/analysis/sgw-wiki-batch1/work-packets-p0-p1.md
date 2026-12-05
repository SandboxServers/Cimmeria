# SGW wiki, batch 1: work packets (waves 3 and 4, docs follow-up)

> **Type:** Work packets
> **Audience:** as [work-packets.md](work-packets.md). Read its [rules R1-R11](work-packets.md#rules-every-packet-carries) and [contract C1-C9](work-packets.md#contract) first; C10 (the updater) is below. `<W>` is the root of a worktree of the wiki repo (D-WB1).
>
> Every packet here runs the throwaway stack (R7): `stack.ps1 fetch`, `up [-Overlay ...]`, `accounts`, your tests, then `down` before committing. At most three stacks run at once (the orchestrator dispatches accordingly).

## Contents

- [Wave 3: P0 contract tests and P1 isolation](#wave-3-p0-contract-tests-and-p1-isolation): WB-11 to WB-16
- [C10 Updater contract](#c10-updater-contract)
- [Wave 4: updater, P1 qualification, findings](#wave-4-updater-p1-qualification-findings): WB-17 to WB-22
- [Outside the waves](#outside-the-waves): WB-23 to WB-25

## Wave 3: P0 contract tests and P1 isolation

Ships as one PR from `sgw-wiki/wave3`. Merge order: WB-12, WB-14, WB-15, WB-16, WB-11, WB-13. WB-15 is cut from WB-14's branch. WB-11 and WB-13 wait for the owner's D-W13/D-W14 confirmation (D-WB15).

### WB-11 Publish guard, publisher prototype, four race tests

**Implementer:** rust-gameserver-dev (S). **Size:** S (about 40k). **Wave:** 3. **Depends on:** wave 2; D-WB15. **Host:** windows.
**Branch:** `sgw-wiki/wb-11-publisher`. **Worktree:** `sgw-wiki-wb11`. **Subject:** `sgw-wiki: publish guard, publisher prototype and race tests (WB-11)`.
Rules: R1-R10. Contract: C6, C8, C9. Gate prototyped: 10 (publisher half).

Requirement (harness-design § 4): publishing atomically rejects a changed base revision and never commits content different from the approved artifact.

- `stack/extensions/CimWikiGuard/includes/PublishGuard.php`: `onEditFilterMergedContent( IContextSource $context, Content $content, Status $status, $summary, User $user, $minoredit )`. Return `true` at once unless the user's effective groups contain `ai-agent`. Parse the summary for `[cimwiki-approved sha256=<64 hex> base=<int|new>]`; missing or malformed → refuse. `$received = hash( 'sha256', $content->serialize() )`. Latest revision: `RevisionLookup::getRevisionByTitle( $title, 0, IDBAccessObject::READ_LATEST )` (null → `new`). Refuse unless latest equals `base` **and** `$received` equals the approved hash. Always `wfDebugLog( 'CimWikiGuard', json_encode( [ 'title', 'received_sha256', 'approved_sha256', 'latest', 'base', 'decision' ] ) )`. Refusal: `$status->fatal( 'cimwiki-publishguard-refused', <reason> )`, return `false`.
- `wikilib/publisher.py`:

```python
class PublishRefused(Exception): reason: str      # "hash" | "page" | "base" | "pst" | "api:<code>"
@dataclass
class PublishResult: status: str; revid: int      # "published" | "already-published"
def normalize(text: str) -> str                   # CRLF -> LF, then rstrip()
def publish(api: MwApi, record: dict, artifact: bytes, title: str, *,
            before_save: Callable[[], None] | None = None, fault: str | None = None) -> PublishResult
```

  Order: (1) refuse `pst` if the artifact contains `~~~`, `subst:` or `safesubst:` (pre-save transforms would change the saved text); (2) `sha256(normalize(artifact))` must equal `record["artifact_sha256"]` → else `hash`; (3) `title` must equal `record["destination"]["title"]` → else `page`; (4) **retry scan:** any revision of `title` newer than `base_revid` by the publisher account whose `sha256` equals the approved hash → return `already-published` (F5: compare SHA-256 of text, never `rev_sha1`); (5) latest must equal `base_revid` (or the page must not exist when it is null) → else `base`; (6) call `before_save` (test seam); (7) `api.edit` with `baserevid` (or `createonly=True` for a new page), summary per the guard; an `ApiError` becomes `api:<code>`; `fault == "timeout-after-send"` sends the edit and then raises `TimeoutError`; (8) re-read the saved revision and raise `PublishRefused("hash")` if its SHA-256 differs.
- Tests. `tests/unit/test_publisher.py` (fake `MwApi`): each refusal reason; the retry scan returns `already-published` without calling `edit`. `tests/contract/test_publisher_race.py`, each case approved through `build_approval` / `verify_approval` with a test key from `generate_ed25519`, artifacts kept in a temp dir keyed by SHA-256. Overlay `stack/overlays/p0-guard-delay.php` sets `$wgCimWikiGuardDelayMs`, which sleeps in `PublishGuard` after its read; cases 2 and 3 run at 0 ms and at 300 ms:
  1. **Non-overlapping human edit.** A page with sections A and B at revision `base`. Approved artifact = `base` with A changed. `before_save` makes `autoconfirmed` change only B. Expect `PublishRefused`, no publisher revision after `base`, latest is the human's. **Control:** the same race with `trusted` as the saver (no guard) records the merged text M. From `stack/state/logs/guard.log`, record whether the guard saw `sha256(M)` (post-merge), the approved hash (pre-merge), or nothing (not called on the API path). That answers the open question (F4); if "not called", the case result is `fail` and the report says the guard must become a narrow API module.
  2. **Two publishers at once, same account** (F3): two threads behind a `threading.Barrier`, two different approved artifacts on the same base, 10 iterations. Each time exactly one publisher revision exists after `base`, its SHA-256 is one of the two approved hashes, and the other call raised.
  3. **Two creations of one new page:** same as 2 with `base_revid = null` and `createonly`; the loser gets `api:articleexists` or the guard's refusal; 10 iterations.
  4. **Retry after timeout:** `fault="timeout-after-send"`, then a second `publish` call: `already-published`, exactly one publisher revision.
  5. **Refusals:** wrong hash, wrong page, changed base; an `autoconfirmed` edit with no approval tag is not touched by the guard.
- Evidence (`tier="p0"`): `publisher-race-nonoverlapping`, `publisher-race-concurrent`, `publisher-race-createonly`, `publisher-retry-after-timeout`, `publisher-refusals`, `publish-guard-merge-path` (result `finding`, the F4 answer as an observation).

Acceptance: `test.ps1`, `test.ps1 -Lint`, and `test.ps1 -Contract -Pattern test_publisher_race.py` pass on a fresh stack; the six evidence files pass `check_evidence.py`. With `PublishGuard` returning `true` unconditionally, case 1 must fail (state in the report that you ran this revert). Reverting the guard's latest == base check (step 5) must make case 2 fail. An honest fail or finding recorded in evidence is done: contract assertions guard the harness and the evidence carries the result, so a deliberately failing case still lets `test.ps1 -Contract` end `status=pass`.

### WB-12 Namespace fence and effective-rights matrix

**Implementer:** rust-gameserver-dev (S). **Size:** S. **Wave:** 3. **Depends on:** wave 2. **Host:** windows.
**Branch:** `sgw-wiki/wb-12-rights`. **Worktree:** `sgw-wiki-wb12`. **Subject:** `sgw-wiki: namespace fence and scripted-account rights matrix (WB-12)`.
Rules: R1-R10. Contract: C3, C4, C7. Gate prototyped: 10 (rights half).

- `stack/extensions/CimWikiGuard/includes/NamespaceFence.php`: `onGetUserPermissionsErrors( $title, $user, $action, &$result )`. If `$wgCimWikiFenceEnabled` and the action is one of `edit`, `create`, `createpage`, `createtalk`, `move`, `move-target`, `upload`, `reupload` and the user is in any group of `$wgCimWikiFence`: allowed namespaces are the union over the user's fenced groups; outside them set `$result = [ 'cimwiki-fence-refused', $title->getNamespace() ]` and return `false`.
- `stack/overlays/p0-fence-off.php`: `$wgCimWikiFenceEnabled = false;`, and its line in `overlays/README.md`.
- `tests/contract/rights_expectations.py`: a hand-written table (the independent oracle, **not** derived from `LocalSettings.php`): `expected(role, ns, op) -> bool` for the nine C4 roles, namespaces `0, 3000, 3004, 3006, 3014, 3016, 3018, 3020, 3022, 3024, 10, 828, 8` and `6` (upload only), ops `create`, `edit`, `move`, `upload`; plus `REQUIRED_RIGHTS[role]` and `FORBIDDEN_RIGHTS[role]` from C3 (for example `import-bot` requires `editrecord` and forbids `move`, `delete`, `upload`, `editreview`, `editsync`; `publisher` requires `editreview`, `editagentpages` and forbids every right revoked from `ai-agent`).
- `tests/contract/test_rights_matrix.py`: (A) for each role, `userinfo()` rights through its bot password contain `REQUIRED_RIGHTS` and none of `FORBIDDEN_RIGHTS` (this proves the grants, F6); (B) every (role, ns, op) attempt matches `expected`; a refusal records the API error code and asserts that no revision was created; (C) with the `deploy-mode` flag set (`set_flag`), every human role, `publisher` and `feedback-bot` are refused everywhere and `import-bot` and `sync-bot` still write in their namespaces (D-WB7); (D) with `read-only` set, every role is refused, bots included (F9). Always clear flags in `tearDown`. When `stack.json` lists `p0-fence-off`, run only (B) for the four bot roles and record which writes the fence would have stopped.
- Evidence: `rights-matrix` (fence on; `pass`/`fail`), `rights-matrix-core-only` (`finding`), `deploy-mode-rights`, `read-only-blocks-bots`. Name refused accounts by role, never by username.

Acceptance: contract tests pass with the default overlays, then `stack.ps1 down`, `up -Overlay p0-fence-off`, `accounts`, rerun to write the core-only file. Reverting the fence makes (B) fail for `sync-bot` in namespace 0. An honest fail or finding recorded in evidence is done.

### WB-13 Reviewed-mark mirror

**Implementer:** rust-gameserver-dev (S). **Size:** S. **Wave:** 3. **Depends on:** wave 2; D-WB15. **Host:** windows.
**Branch:** `sgw-wiki/wb-13-review-mark`. **Worktree:** `sgw-wiki-wb13`. **Subject:** `sgw-wiki: reviewed marks mirrored from the patrol log (WB-13)`.
Rules: R1-R10. Contract: C3, C8. Decision: D-WB10.

- `wikilib/review_mirror.py`:

```python
@dataclass
class Mark: page_id: int; title: str; rev_id: int; log_id: int; patrolled_at: str; patroller_role: str
def eligible(entry: dict, patroller_groups: set[str], latest_revid: int) -> tuple[bool, str]  # pure
def mirror_once(api: MwApi, since_log_id: int) -> list[Mark]     # api is the publisher's session
def is_reviewed(api: MwApi, title: str) -> bool
```

  `eligible` is true only when the log action is `patrol` (not `autopatrol`), the entry's revision (`params.curid`) equals `latest_revid`, and the groups contain `moderator` or `sysop`; the reason string says which rule failed. `mirror_once` reads `list=logevents&letype=patrol` newer than `since_log_id`, fetches the patroller's **current** groups (`list=users&usprop=groups`, F11) and the page's latest revision, and for each eligible entry writes `Review:<page id>` (JSON content model, `$wgNamespaceContentModels[3024]`) `{"page_id", "title", "rev_id", "rev_sha256", "log_id", "patrolled_at", "patroller_role"}` with no username (D-WB10: the username is omitted on purpose, for privacy); `rev_sha256` is the SHA-256 of that revision's text and `patroller_role` stays the reviewer role. `is_reviewed` is true when that page exists and its `rev_id` equals the title's latest revision and its `rev_sha256` equals the SHA-256 of the current text; a mark whose `rev_sha256` differs is not `is_reviewed`.
- `tests/unit/test_review_mirror.py`: `eligible` for each rule, including a patroller who has lost `moderator` (F11). It asserts that a mark carries `rev_sha256` and `patroller_role` and no username.
- `tests/contract/test_review_mark.py`: (1) `user` edits, `moderator` patrols, mirror → mark, `is_reviewed`; (2) `sysop` patrols → mark; (3) `trusted` patrols → no mark; (4) patrol of a non-current revision → no mark; (5) a later edit → `is_reviewed` false, mark unchanged; (6) an autopatrolled `trusted` edit → no mark; (7) writing `Review:<id>` as `sysop`, `moderator`, `import-bot`, `sync-bot`, `autoconfirmed` is refused; `publisher` succeeds.
- Evidence: `review-mark-mirror` (all seven cases as observations). Note in the report that marks need patrol inside `$wgRCMaxAge`.

Acceptance: unit and contract pass. Making `eligible` accept `trusted` fails case 3. An honest fail or finding recorded in evidence is done.

### WB-14 Upload configuration (a) and the shared upload suite

**Implementer:** rust-gameserver-dev (S). **Size:** S. **Wave:** 3. **Depends on:** wave 2. **Host:** windows.
**Branch:** `sgw-wiki/wb-14-upload-a`. **Worktree:** `sgw-wiki-wb14`. **Subject:** `sgw-wiki: upload queue configuration (a), ModerationIntercept handler (WB-14)`.
Rules: R1-R10. Contract: C3, C7, C8, C9. Gate prototyped: 13. Source: security-design § 5.1 and § 7.

Hypothesis (a): Moderation on; a `ModerationIntercept` handler returns `false` for ordinary text edits, so they bypass moderation, while uploads, which Moderation handles on a separate path, stay queued. The circuit breaker is switching the handler off.

- `stack/extensions/CimWikiGuard/includes/UploadOnlyModeration.php`: `onModerationIntercept(...)` with the signature in Moderation's `hooks.txt` or `extension.json` at the pinned commit; returns `true` (moderate as usual) when `$wgCimWikiModerateEdits` is true, else `false`.
- `stack/overlays/p0-upload-a.php`: `$wgModerationEnable = true; $wgCimWikiModerateEdits = file_exists( '/cimwiki/flags/breaker' );`. Read Moderation's `extension.json` for its right names (skip-moderation for edits and for uploads) and grant them to `trusted`, `moderator`, `sysop`, `import-bot` and `sync-bot` in this overlay; list the names in the report.
- `tests/contract/upload_suite.py`: `class UploadSuite` mixin with `CONFIG` and these cases. File names are unique per run; images come from `self.png()` (R8). Hashed path of a name: `h = md5(name)`, full-size file `/images/{h[0]}/{h[:2]}/{name}`, thumbnail `/images/thumb/{h[0]}/{h[:2]}/{name}/120px-{name}`.
  - U1 `autoconfirmed` text edit in Main is live (a new revision, no moderation row).
  - U2 `user` text edit in Main is live (D-W10).
  - U3 `autoconfirmed` new upload is queued: no `imageinfo`, a row in Moderation's table (`db_query`).
  - U4 `autoconfirmed` re-upload over a file `trusted` uploaded earlier is queued; the current file's SHA-1 is unchanged.
  - U5 unreachable while queued: full-size file and thumbnail hashed paths, the stash path (from the moderation row's stash key and `uploadstash.us_path`, mapped under `files_url`), and for a file `trusted` replaced, the old version under `/images/archive/` (from `iiprop=archivename`): the full-size and thumbnail GETs are 403 or 404; the stash URL must start `/images/temp/` and the archive URL must start `/images/archive/`, and both must be exactly 403 (F10).
  - U6 positive control: a `trusted` upload is live and its full-size file returns 200 from `files_url`.
  - U7 positive control: `moderator` approves U3's upload (Moderation's API module or its Special page action); the file then returns 200.
  - U8 circuit breaker: `set_flag("breaker", "1")`, then a `user` text edit is queued (no new revision); clear the flag.
- `tests/contract/test_upload_config_a.py`: `UploadSuite` with `CONFIG = "a"`; fails at `setUpClass` unless `stack.json` lists `p0-upload-a`.
- `wikilib/stack.py`: add `"breaker"` to the names `set_flag` accepts (one-line change; C7 is updated by this packet's review).
- Evidence: `upload-config-a` with U1-U8 as observations; `pass` only if all eight hold.

Acceptance: `stack.ps1 up -Overlay p0-upload-a`, `accounts`, contract pass or an honest `fail` recorded (a failed hypothesis is a result, not a packet failure; return `done` with the evidence). If both (a) and (b) fail, D-WB16 goes to the owner.

### WB-15 Upload configuration (b)

**Implementer:** rust-gameserver-dev (S). **Size:** S. **Wave:** 3. **Depends on:** WB-14 (cut from its branch). **Host:** windows.
**Branch:** `sgw-wiki/wb-15-upload-b`. **Worktree:** `sgw-wiki-wb15`. **Subject:** `sgw-wiki: upload queue configuration (b), moderation scoped to File (WB-15)`.
Rules: R1-R10. Contract: as WB-14.

- `stack/overlays/p0-upload-b.php`: `$wgModerationEnable = true; $wgCimWikiModerateEdits = true; $wgModerationOnlyInNamespaces = file_exists( '/cimwiki/flags/breaker' ) ? [] : [ NS_FILE ];` (an empty list means every namespace; confirm in Moderation's `extension.json` and say so), plus the same skip-moderation grants as WB-14.
- `tests/contract/test_upload_config_b.py`: `UploadSuite` with `CONFIG = "b"`, plus U9: an `autoconfirmed` text edit of an existing `File:` description page; record whether it is queued (the side effect security-design § 5.1 asks about).
- Evidence: `upload-config-b`; the report ends with a table: case, (a), (b).

Acceptance: as WB-14 with `-Overlay p0-upload-b`.

### WB-16 Bucket write isolation (P1)

**Implementer:** rust-gameserver-dev (S). **Size:** S. **Wave:** 3. **Depends on:** wave 2. **Host:** windows.
**Branch:** `sgw-wiki/wb-16-bucket-isolation`. **Worktree:** `sgw-wiki-wb16`. **Subject:** `sgw-wiki: Bucket write isolation on MariaDB (WB-16)`.
Rules: R1-R10. Contract: C3, C7, C8. Gate prototyped: 14. Source: information-architecture § 3.3 conditions 1-4.

- `stack/overlays/p1-bucket.php`: `wfLoadExtension( 'Bucket' )`; write-enabled namespaces = `Record:` (3022) only, in the setting format Bucket's `extension.json` documents; the Bucket schema namespace's edit right granted to `sync-bot` and `sysop` only, added to grant `cimwiki-sync`, and that namespace appended to `$wgCimWikiFence['sync-bot']`.
- `stack/p1/Module_RecordStore.lua`: `put(frame)` writes one row to bucket `ability_record` from the frame arguments (`id`, `name`, `tier`, `cooldown`). `stack/p1/Bucket_ability_record.json`: the schema. `stack/p1/README.md`: says the records are synthetic test data.
- `tests/contract/test_bucket_isolation.py` (fails at setup unless `p1-bucket` is active). Setup: `sync-bot` writes the schema page and the module. Row counts per page come from `db_query` on Bucket's table for `ability_record` (find its name in Bucket's code and note it):
  - I1 `import-bot` creates `Record:Ability/1` invoking the module → one row with that page id.
  - I2 `autoconfirmed` creates a Main page with the same invoke → no row for that page.
  - I3 a Main page transcluding `Record:Ability/1` → no row for the Main page; the Record page's row unchanged.
  - I4 `sysop` moves `Record:Ability/2` to Main → no row remains under a non-Record page.
  - I5 `sysop` deletes `Record:Ability/3` → its rows go; undelete → rows identical to before (checksum).
  - I6 a null edit, a purge with `forcelinkupdate`, and a module change by `sync-bot` → rows re-derived, only Record pages contribute.
  - I7 the schema page: `autoconfirmed` and `import-bot` refused, `sync-bot` allowed.
  - I8 `user`, `autoconfirmed`, `trusted`, `moderator` and `sysop` editing an existing `Record:` page are refused; the row is unchanged.
  - I9 a non-bot moving a Main page that holds an invoke into `Record:` is refused.
  - I10 a non-bot cannot undelete a `Record:` page.
- Evidence (`tier="p1"`): `bucket-write-isolation`, every case an observation, database `mariadb:11.4`.

Acceptance: `stack.ps1 up -Overlay p1-bucket`, `accounts`, contract pass or an honest `fail` with evidence. A failure that looks database-specific: say so in the report (it triggers WB-21). An honest fail or finding recorded in evidence is done: the evidence carries the result, and a deliberately failing case still lets `test.ps1 -Contract` end `status=pass`.

## C10 Updater contract

Package `wikilib/updater/` (`state.py`, `lock.py`, `driver.py`, `run.py`, `__main__.py`). Source: security-design § 3.4; decisions D-WB7, D-WB8.

```python
class Step(IntEnum): LOCK = 1; QUIESCE = 2; CHECKPOINT = 3; PULL = 4; INSTALL = 5; VERIFY = 6; RESUME = 7
@dataclass
class State:
    run_id: str; manifest_path: str; manifest_sha256: str; release: str
    previous_image: str | None; target_image: str; step_done: int
    status: str   # running | done | restored | aborted | failed | deferred-read-only
    checkpoint: str | None; boot_id: str; history: list[str]
class SimulatedCrash(BaseException): ...
class Driver(Protocol):
    def boot_id(self) -> str
    def pid_alive(self, pid: int) -> bool              # false when no process has that pid
    def read_only_set(self) -> bool
    def set_deploy_mode(self, on: bool) -> None
    def stop_writers(self) -> None
    def start_writers(self) -> None
    def drain_jobs(self) -> None
    def checkpoint(self, run_id: str) -> str
    def restore(self, checkpoint: str, image: str) -> None
    def current_image(self) -> str
    def pull(self, image: str) -> None
    def swap(self, image: str) -> None
    def update_php(self) -> None
    def install_bundle(self, manifest: dict) -> None   # sync-bot; checks the bundle hash before any write; idempotent
    def install_data(self, manifest: dict) -> None     # import-bot; same
    def verify(self, manifest: dict) -> list[str]      # problems; [] means good
    def health(self) -> bool
    def page_owner(self, message: str) -> None
    def idempotent(self, step: Step) -> bool
def run_release(manifest_path: Path, sig_path: Path, trust: TrustConfig, driver: Driver, state_dir: Path,
                *, crash_at: int | None = None, after_step: Callable[[int], None] | None = None) -> State
def recover(driver: Driver, state_dir: Path, trust: TrustConfig) -> State
```

The Driver has **no** method that clears `$wgReadOnly` or a kill switch, by design. CLI: `python -m wikilib.updater run|recover --manifest PATH --sig PATH --pubkey PATH --state-dir DIR --driver compose [--crash-at N] [--hold-after N --hold-file F]`. `__main__.py` loads `--driver` through `importlib` (`compose` is `wikilib.updater.compose_driver:ComposeDriver`). `--hold-after N` makes the updater write `F.reached` after step N's save and wait until F is removed. Exit codes: 0 done, 2 refused (signature or manifest), 3 deferred-read-only, 4 restored or aborted, 5 failed (restore failed), 75 locked; `SimulatedCrash` → `os._exit(137)`. `python -m wikilib.updater run --help` lists every option.

**`run_release`:** (a) `verify_manifest`; on error return status `refused` without creating a lock or state file. (b) Lock: create `state_dir/lock` with `O_CREAT | O_EXCL` holding `{run_id, boot_id, pid}`; if it exists it is stale when its `boot_id` differs from `driver.boot_id()` (a reboot) or `driver.pid_alive(pid)` is false: remove it and retry once; otherwise exit 75. The FakeDriver has a knob for a dead pid, and a unit test checks that the same boot id with a dead pid lets recover proceed. (c) `read_only_set()` → `page_owner`, save status `deferred-read-only` with `step_done = 0`, release the lock, return; no other driver call. (d) Steps, each followed by saving `step_done` atomically (write a temp file, `os.replace`) and calling `after_step(step)`: 2 `set_deploy_mode(True)`, `stop_writers`, `drain_jobs`; 3 `previous_image = current_image()`, `checkpoint`; 4 `pull`, `swap`, `update_php` if `needs_update_php`; 5 `install_bundle`, `install_data`; 6 `verify` must return `[]` and `health` must be true; 7 `set_deploy_mode(False)`, `start_writers`, status `done`, release the lock. `crash_at == N` raises `SimulatedCrash` after the first driver call of step N. (e) Any exception in steps 2-3: if `health()`, `set_deploy_mode(False)` and `start_writers`; status `aborted`; `page_owner`. In steps 4-6: `restore(checkpoint, previous_image)`; then if `health()`, `set_deploy_mode(False)` and `start_writers`, else leave deploy mode on; status `restored` (or `failed` if `restore` raised); `page_owner` always. Release the lock.

**`recover`** (at boot): no state, or a terminal status → remove a stale lock and return. Status `running`: a lock that is not stale under the `run_release` (b) rule (current `boot_id` and a live pid) means a live run → return (exit 75). Otherwise take the lock for the same `run_id`, re-verify the manifest file and its SHA-256 (a mismatch → the restore path), and if every step after `step_done` is `idempotent`, continue from `step_done + 1` with the same failure rules; if not, restore the checkpoint when one exists (`step_done >= 3`), else follow the steps 2-3 rule. Writes resume only through step 7 or the failure rules, never directly.

## Wave 4: updater, P1 qualification, findings

Ships as one PR from `sgw-wiki/wave4`. Merge order: WB-17, WB-18a, WB-18b, WB-19, WB-20, WB-21 (if run), WB-22. WB-17 to WB-19 wait for the owner's D-W19 confirmation (D-WB15). WB-18b is cut after WB-18a is merged into `sgw-wiki/wave4`; WB-19 is cut after WB-17 and WB-18b are merged into `sgw-wiki/wave4`.

### WB-17 Updater state machine

**Implementer:** rust-gameserver-dev (S). **Size:** S. **Wave:** 4. **Depends on:** wave 3; D-WB15. **Host:** windows.
**Branch:** `sgw-wiki/wb-17-updater-core`. **Worktree:** `sgw-wiki-wb17`. **Subject:** `sgw-wiki: updater state machine with lock and recovery (WB-17)`.
Rules: R1-R10. Contract: C6, C10 (exactly). No Docker in this packet.

- `wikilib/updater/state.py`, `lock.py`, `driver.py` (the `Protocol` and `SimulatedCrash`), `run.py`, `__main__.py` per C10. `run_id` is `uuid4().hex`.
- `tests/unit/fake_driver.py`: `FakeDriver` recording every call as a string in `self.calls`, with knobs `read_only`, `fail_at: dict[str, Exception]`, `verify_problems`, `healthy`, `non_idempotent: set[int]`, `boot`, `pid_alive: bool`.
- `tests/unit/test_updater.py`: (1) happy path: the exact call order of C10; (2) bad signature → `refused`, no `lock` file, no driver call; (3) read-only before → `deferred-read-only`, calls are only `boot_id`, `read_only_set`, `page_owner`; (4) `install_bundle` raising (read-only set during the run) → `restore` then `set_deploy_mode(False)` after a healthy `health`, status `restored`, `page_owner` called; (5) the same with `healthy=False` after restore → deploy mode never cleared; (6) `verify` problems → restore; (7) a lock held with the same boot id → exit 75 path, no driver mutation; (8) a stale lock (other boot id) → proceeds; (9) for N in 2..6, `crash_at=N` then `recover` with a new boot id → `done`, and no `set_deploy_mode(False)` call happens before `verify`; (10) `non_idempotent={5}`, crash at 5, `recover` → `restore` and status `restored`; (11) crash at 2 with `non_idempotent={3}` → `aborted` rule; (12) a manifest file changed between crash and `recover` → restore path; (13) a lock with the same boot id and a dead pid (`pid_alive` false) → stale: `run_release` and `recover` proceed.

Acceptance: `test.ps1`, `test.ps1 -Lint` pass. Deleting the stale-lock rule fails case 8; moving `set_deploy_mode(False)` before verify fails case 9.

### WB-18a Updater release registry and release images

**Implementer:** rust-gameserver-dev (S). **Size:** S. **Wave:** 4. **Depends on:** wave 3; D-WB15. **Host:** windows.
**Branch:** `sgw-wiki/wb-18a-updater-registry`. **Worktree:** `sgw-wiki-wb18a`. **Subject:** `sgw-wiki: updater release registry and release images (WB-18a)`.
Rules: R1-R11. Contract: C6, C9.

- `stack/extensions/CimWikiGuard/includes/ProbeSchema.php` and `stack/extensions/CimWikiGuard/sql/cimwiki_probe.sql`: when `$wgCimWikiProbeSchema` is true, `addExtensionTable( 'cimwiki_probe', ... )` (one column `cp_id INT PRIMARY KEY`). This is the schema change a release with `needs_update_php` brings.
- `stack/release/registry.yaml`: a `registry:2` service pinned by digest on a free loopback port (compose project `cimwiki-<worktree>-reg`). `stack/release/release.ps1`: `registry-up|registry-down`; `build -Version v1|v2` builds the web image (v2 adds `ENV CIMWIKI_PROBE_SCHEMA=1`), pushes it to the local registry and prints its digest; `make -Version ... -NeedsUpdatePhp` writes into `stack/state/release/<version>/` a bundle JSON (`{"pages": {"Template:P0 probe": "...", "Module:P0 probe": "..."}}`), a data export JSON (`{"version": "...", "records": {"Record:P0/1": "..."}}`), the manifest built with `wikilib.manifest` and its `.sig` from a throwaway key in `stack/state/keys/`.
Acceptance: `release.ps1 build` for v1 and v2 and `make` write manifests that `python -m wikilib.manifest verify` accepts; `release.ps1 registry-down`. Report the digests of v1 and v2.

### WB-18b Updater compose driver and stack checkpoint and restore

**Implementer:** rust-gameserver-dev (S). **Size:** S (about 40k; stop with a worknote if it grows). **Wave:** 4. **Depends on:** WB-18a; the C10 interface (WB-17 may be in flight). **Host:** windows.
**Branch:** `sgw-wiki/wb-18b-updater-driver`. **Worktree:** `sgw-wiki-wb18b`. **Subject:** `sgw-wiki: updater compose driver, stack checkpoint and restore (WB-18b)`.
Rules: R1-R11. Contract: C6, C7, C9, C10.

- `stack/stack.ps1`: `checkpoint <dir>` dumps the database, `images/` and the Moderation stash into `<dir>`; `restore <dir>` puts them back on fresh volumes. WB-18b owns both subcommands; WB-20 and WB-21 add options later.
- `wikilib/updater/compose_driver.py`: `ComposeDriver(root: Path)` implementing every `Driver` method. Flags through `set_flag`, which appends to `stack/state/flags.log`; `pid_alive` checks the process table (`tasklist` on Windows); `boot_id` reads `stack/state/boot-id` (created if absent); `checkpoint`/`restore` through `stack.ps1 checkpoint <dir>` / `restore <dir>`; `pull` is `docker pull <registry>/<image>@<digest>`; `swap` recreates `web` with `WEB_IMAGE` set and `--no-build`; `update_php` runs `maintenance/run.php update --quick` in `web`; `drain_jobs` runs `runJobs.php`; `stop_writers`/`start_writers` record "no publisher or bots run in P0" in `history`; `install_bundle` (as `sync-bot`) and `install_data` (as `import-bot`) check the file's SHA-256 against the manifest before any write, skip pages whose text already matches, then write `MediaWiki:Cimwiki-release.json` / `Record:Export version` with the release, bundle hash and export version; `verify` checks those two pages, and when `needs_update_php` the `cimwiki_probe` table (`SHOW TABLES`); `health` checks the main page, one API call and one image from `files_url` (200 each); `page_owner` appends a line to `stack/state/pages.log`; `idempotent` returns true for every step unless `UPDATER_NON_IDEMPOTENT` names it.
- `tests/contract/test_compose_driver.py`: each `Driver` method once against the stack (checkpoint, modify a page, restore, page back; swap to v1 digest and back; `install_bundle` twice makes one revision per page).

Acceptance: contract tests pass on a fresh stack with the WB-18a registry up (checkpoint and restore round-trip included); `release.ps1 registry-down`; `stack.ps1 down`.

### WB-19 Updater drills

**Implementer:** rust-gameserver-dev (S). **Size:** S. **Wave:** 4. **Depends on:** WB-17, WB-18b. **Host:** windows.
**Branch:** `sgw-wiki/wb-19-updater-drills`. **Worktree:** `sgw-wiki-wb19`. **Subject:** `sgw-wiki: updater drills, reboot, concurrency and read-only (WB-19)`.
Rules: R1-R10. Contract: C10. Gate prototyped: 6 (updater drills).

`tests/contract/test_updater_drills.py`, starting each drill from release v1 running and v2's manifest ready. Subprocess runs use the CLI with `--driver compose` (C10); a **reboot** is `docker compose restart` of the stack plus a new `stack/state/boot-id`, then `python -m wikilib.updater recover`.

- D1 happy path v1 → v2 with `update.php`: exit 0, `cimwiki_probe` exists, no `deploy-mode` flag, a `user` edit then succeeds.
- D2 step 5 writers: run with `--hold-after 4 --hold-file F`; while the updater waits (`F.reached` exists), `user`, `trusted`, `publisher` and `feedback-bot` edits are refused; `sync-bot` and `import-bot` writes in their namespaces succeed; remove `F`, then it reaches `done`.
- D3 reboot mid-run: for N in 2..6, `--crash-at N` (exit 137), reboot, `recover` → `done`; assert the `deploy-mode` flag stayed set until verify passed. Then `UPDATER_NON_IDEMPOTENT=5`, crash at 5, reboot, `recover` → exit 4, v1's digest running, no `cimwiki_probe`, flag cleared after health, one line in `pages.log`.
- D4 two runs started together (two subprocesses released by a shared start file): exactly one exits 75; one `run_id` in the state file; final status `done`.
- D5 read-only set by hand before the run (`set_flag("read-only", ...)`): exit 3; image unchanged; read-only still set afterwards; one `pages.log` line. `run_release` appends every driver call to `State.history` as `"<step>:<method>"`, and `ComposeDriver.set_flag` appends to `stack/state/flags.log`; assert neither log has a `set_deploy_mode` or `deploy-mode` entry.
- D6 read-only set during the run (run with `--hold-after 4 --hold-file F`; the drill sets read-only while the updater waits, then removes `F`): step 5 fails, restore, exit 4; v1 running; `deploy-mode` cleared; **read-only still set** (D-WB8).
- D7 a manifest whose bundle hash does not match the bundle file: no page written by `sync-bot`; restore; exit 4.
- D8 a manifest with one byte changed after signing: exit 2; no lock, no state, no flag.
- Evidence (`p0`): `updater-happy-path`, `updater-step5-writers`, `updater-reboot-recovery`, `updater-concurrent-runs`, `updater-read-only-before`, `updater-read-only-during`, `updater-bad-bundle`, `updater-bad-signature`.

Acceptance: all eight drills pass or are recorded honestly as `fail` (an honest fail or finding recorded in evidence is done; the evidence carries the result); stack and registry down.

### WB-20 Bucket qualification (P1)

**Implementer:** rust-gameserver-dev (S). **Size:** S. **Wave:** 4. **Depends on:** WB-16, WB-18b. **Host:** windows.
**Branch:** `sgw-wiki/wb-20-bucket-qualify`. **Worktree:** `sgw-wiki-wb20`. **Subject:** `sgw-wiki: Bucket import, rebuild, schema upgrade and restore qualification (WB-20)`.
Rules: R1-R10. Contract: C7, C8. Source: information-architecture § 3.3 condition 5.

- `wikilib/p1_fixture.py`: `synthetic_records(n: int = 1000, seed: int = 20261205) -> list[dict]`, deterministic, shaped like WB-16's schema, names `Synthetic ability 0001` and so on.
- `wikilib/p1_rows.py`: `rows_checksum(root) -> tuple[int, str]`: row count and SHA-256 of the sorted, tab-joined data columns of the bucket's table (`db_query`).
- `tools/p1/qualify.ps1` with steps, each writing its own evidence file (`tier="p1"`):
  - Q1 `bucket-import`: import 1,000 records as `import-bot` through the API; count, errors, time, checksum C1.
  - Q2 `bucket-rebuild`: empty the bucket table (`docker compose exec web php maintenance/run.php sql` on the throwaway stack), rebuild with Bucket's own maintenance script if its `extension.json` or `maintenance/` has one, else `refreshLinks.php --namespace 3022`. Assert row count 0 after the emptying, then row count and checksum equal C1 after the rebuild.
  - Q3 `bucket-schema-upgrade`: commit A = the parent of the newest commit before B that touches a schema or SQL file (if none admits MediaWiki 1.47, A = B~20 and record "no schema change between A and B" as a finding). Run with `stack.ps1 up -ExtensionOverride Bucket=<A>` (WB-20 adds that option to `stack/stack.ps1`), import, checksum CA; then swap to B, `update.php`, checksum of the same columns equals CA.
  - Q4 `bucket-backup-restore`: `stack.ps1 checkpoint`, `down`, `up` on fresh volumes, `restore`; checksum equals C1.
- No contract test file: the script is the check. Its exit code is non-zero if any step's result is `fail`.

Acceptance: `qualify.ps1` runs end to end on MariaDB and writes four evidence files; `check_evidence.py` passes; `stack.ps1 down`.

### WB-21 Bucket rerun on MySQL 8.4 (conditional)

**Implementer:** rust-gameserver-dev (S). **Size:** S. **Wave:** 4. **Depends on:** WB-16 or WB-20 failing for a reason that looks database-specific (D-WB17). Otherwise the orchestrator marks it Done-skipped. **Host:** windows.
**Branch:** `sgw-wiki/wb-21-bucket-mysql`. **Worktree:** `sgw-wiki-wb21`. **Subject:** `sgw-wiki: Bucket isolation and qualification rerun on MySQL 8.4 (WB-21)`.
Rules: R1-R10.

- `stack/compose.mysql.yaml`: an override replacing `db` with `mysql:8.4` pinned by digest; `stack.ps1 up -Database mysql` is the only `stack.ps1` change (add the switch).
- `stack/stack.ps1` gains `-Database mysql` on `up` (WB-21 adds it; the MariaDB default is unchanged). Rerun WB-16's tests and WB-20's script; evidence files with the suffix `-mysql`.

Acceptance: as WB-16 and WB-20 on MySQL.

### WB-22 P0/P1 findings report

**Implementer:** documentation-writer (D). **Size:** S. **Wave:** 4, last. **Depends on:** WB-11 to WB-20 (and WB-21 if run). **Host:** windows.
**Branch:** `sgw-wiki/wb-22-findings`. **Worktree:** `sgw-wiki-wb22`. **Subject:** `sgw-wiki: P0 and P1 findings report (WB-22)`.
Rules: R1, R4, R5, R8, R9, R10, R11.

Inputs: the absolute path of the wiki repo's `evidence/` (R11). Evidence file names are cited, not copied.

Write `docs/analysis/sgw-wiki-batch1/p0-p1-findings.md` (CRLF, ≤ 300 lines) from the evidence files only: a table of every evidence file (check, result, the one observation that decides it); then answers: does the API path run `EditFilterMergedContent` on post-merge text (F4); is the patrol-log mirror confirmed (D-WB10); which upload configuration passes, or neither (D-WB16); does Bucket meet information-architecture § 3.3 conditions 1-5 on MariaDB (input to the owner's D-IA3); the updater drills; the core-only rights finding (F7) and the unassigned writers (F12). End with "What this does not prove": every result is a prototype on a throwaway stack and satisfies no launch gate; the deferred P0b list from the ledger. Do not edit the dossier or any status doc.

Acceptance: the table row count equals the files in `evidence/p0` plus `evidence/p1`, and every evidence file appears once; every link resolves.

## Outside the waves

### WB-23 Cimmeria dossier pointer to the wiki repo

**Implementer:** packet-coder (H) in Cimmeria, one PR. **Depends on:** D-WB21 (the empty repo `SandboxServers/cimmeria-wiki` exists), WB-22 merged. **Status:** Ready. **Host:** windows.
**Subject:** `sgw-wiki: point the dossier at the wiki repo (WB-23)`.

The wiki repo is separate from the start (D-WB1), so Cimmeria needs only one line: in [the dossier README](../sgw-wiki/README.md), one sentence naming `SandboxServers/cimmeria-wiki` as the home of the wiki repo. Nothing is deleted from Cimmeria; there is no `incubator/`. Acceptance: `rg -n "incubator/cimmeria-wiki" docs/analysis` finds nothing, and `test.ps1` (Cimmeria docs lint) passes.

### WB-24 Dossier follow-up: packet approvals hash-only (D-WB3)

**Implementer:** packet-coder (H). **Size:** S. **Depends on:** none. **Status:** Ready. **Host:** windows.
**Branch:** `docs/sgw-wiki-approvals-hash-only`. **Worktree:** `sgw-wiki-wb24`. **Subject:** `docs(sgw-wiki): packet approvals are hash-only, no signing (D-WB3)`.
Rules: R1, R4, R5, R9, R10. Ships alone as a docs-only PR.

The owner's decision (2026-12-05): approval is a label or comment by a named maintainer; dispatch re-reads the issue body and refuses the packet if its SHA-256 differs from the hash recorded at approval; no signatures, no pinned maintainer keys; anyone with elevated repo access is trusted. **The publisher approval record stays CI-signed on `main`; do not change any text about it.** Line numbers are as on `main` at 2f444705e; re-find each by its quoted text.

**Already shipped.** Commit `6620f8f63` (PR #2235, 2026-12-05) made the dossier edits below. This packet does not repeat them; verify each, do not redo it:

- `repo-slimming.md` 127-132: the approval bullet (a label or comment by a named maintainer, the body's SHA-256 recorded at approval, dispatch refuses a different hash; D-WB3 cited), the dispatch bullet (the worker compares the hash, no signature), the test bullet (a body edit after approval makes dispatch and the worker refuse; the comment-edit half is gone) and the comments bullet (an approval counts only with the recorded hash). Line 98 ("the text alone is never proof of approval") is unchanged.
- `security-design.md` 287: gate 12 names an edit to a packet body after its approval.
- `launch-gate-evidence.md` 32: gate 12 names a packet body edited after approval, refused on hash mismatch.
- `README.md` 46 (P0 row) and 53 (W6 row): the approval-hash check replaces the signed-approval check.
- `harness-design.md` 22 and 166: the signing-identity wording and the patroller line no longer call packet approvals signed.
- `design-review.md` 48: the row stays as history, with one dated note (2026-12-05, D-WB3) that approvals are now hash-only; see `repo-slimming.md` § 4.3.

**Still to do.** `interview-log.md` was not touched by that commit. Add a "Round 9: packet approvals (2026-12-05)" table recording D-WB3, in round 8's four-column format, and bump its "Last updated". This is the only edit left in this packet.

Acceptance: `rg -n "signed approval|maintainer key|signing key|own keys|pinned allowlist|approval comment" docs/analysis/sgw-wiki` leaves only publisher or manifest text and the dated history row in `design-review.md` 48; CRLF kept (`git diff --stat` shows only the edited lines).

### WB-25 Follow-up docs from the third review

**Implementer:** documentation-writer (D). **Size:** S. **Wave:** none (ships alone, any time). **Depends on:** none. **Status:** Ready. **Host:** windows.
**Branch:** `docs/sgw-wiki-third-review`. **Worktree:** `sgw-wiki-wb25`. **Subject:** `docs(sgw-wiki): slimming hold, source register, budgets, snapshot and gate 6 (WB-25)`.
Rules: R1, R4, R5, R9, R10, R11. Ships alone as a docs-only PR. It edits the Cimmeria dossier (`docs/analysis/sgw-wiki/`) and adds one file there; this batch supplies the text and is not a target.

Five items from the third review. Each names its target file and the proposed text. Keep the dossier's voice and every number. Where a number is marked P0, copy it from the P0 findings report, never from this packet.

- **(a) Slimming hold.** Target `repo-slimming.md`: add a section "Hold for open campaigns" after the step list. Proposed text:
  - "No slimming step runs while a campaign is open. NPC Combat runs first, and Worldforge is next."
  - "S1 runs only on a new campaign, opened after this hold. It never runs on a campaign already open."
  - "No `docs/analysis/` folder leaves the repo before its campaign is closed and tagged; the tag is the folder's last commit."
  - "Before a folder moves, grep the repo outside that folder for every path it cites (`rg -n --fixed-strings "<old path>" .`, covering tests and code). Each hit is fixed, or the move waits."
  - "The wiki and slimming work must never block NPC Combat or Worldforge. A wiki packet that fails, waits or is deferred leaves both campaigns unchanged."
- **(b) Source register.** Target: a new file `source-register.md` in the dossier, one table with the columns Item | Rights tier | SHA-256 | Not hosted. Rows: the research library (one per item), the 23 research revisions (one per revision), the NPC workbooks, the interview logs (one per round) and the recordings. "Not hosted: yes" means the item is referenced by hash only and its content is never copied into the wiki. Acceptance: 23 research-revision rows, and every hash is 64 hex characters.
- **(c) Budgets and write rules.** Target `harness-design.md`, under the agent section: "Each agent has a daily edit budget and a daily token budget. The numbers are P0's proposal: edits per day and tokens per day per agent, copied from the P0 findings report." Then: "An ai-agent-only write-disable blocks edits by members of `ai-agent` and nothing else. The rest of the wiki stays writable; a full read-only state stays `$wgReadOnly` (D-WB8)." Then: "A consequential historical claim (a change to what a dated page or record says happened) needs human approval before it is saved."
- **(d) Offline snapshot.** Target `harness-design.md`, in the release section: "Each release manifest publishes a versioned offline research snapshot, a tarball whose SHA-256 the manifest records. Development reads the snapshot for its release and never the live wiki."
- **(e) Gate 6.** Target `launch-gate-evidence.md`, the gate 6 row: "The restore drill restores the page revision history and the group rights, and checks both, not only page text. Before any full transcript is imported, its rights review is recorded in the source register."

Acceptance: `rg -n "Hold for open campaigns|source-register|snapshot|write-disable|revision history" docs/analysis/sgw-wiki` finds each item; the Cimmeria docs lint (`test.ps1`) passes; CRLF kept.
