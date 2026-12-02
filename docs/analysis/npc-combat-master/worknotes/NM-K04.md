# NM-K04 worknote (coder session 2 must continue here)

## Done (uncommitted, in the worktree; HEAD is ec3b5962b, T3 committed)
- Step 0: all 8 checks match (TITAN sha c453d285...80cf; row 31 BodyComponent, row 39 SkeletalMesh, row 40 socket flags 0x0007000000000000; `--properties 31` one BodyVisuals; `--tail 31` property end 646, tail 0; Sockets [41]; SocketName Loot / BoneName Origin; names Bone_Heart, Origin, BodyParticles; VFX rows 35169, 35178, 35181 ParticleSystem outer=0). Evidence: ORIGINAL CLIENT VERIFIED.
- Step 1 and 2: `data/client-patches/020-nm-titan-heart/edits/MOB_StraegisTitan.spec.json` and `edits/MOB_StraegisTitan.json` written as the spec says.
- Step 3: create-exports status=ok; 7 of 7 verify checks ok. New refs 47 and 48 (sockets Heart and Base). Names 266 to 277 (+11). Imports 25 to 29 (+4). Ref 32 serial size 646 to 1131.
- Step 4: audit-names --strict: 0 unloadable, 48 audited. `--properties 31` one BodyVisuals; `--tail 31` property end 1131, tail 0.
- Step 5: `data/client-patches/020-nm-titan-heart/patch.json` written.
- Step 6: build ok (zip size 1688, sha256 b144e04f9fc3180e6446b0aa6d09d3c8452e0c6e1b419c3bab9593f4ae9905ab, delta 924 bytes). Apply to copy: rebuilt 1, then already current 1. Patched result sha256 1594b0b17031643b2bd95476987480234befff6b3fe0c185efe4341e825062d2a. `good.zip` saved at `target\nm-patch\k04\good.zip`.
- `docs/analysis/npc-combat-master/worknotes/k-plan-coordination.md` created (LF; convert to CRLF).

## Left
1. Convert the coordination file and this worknote to CRLF; check `git ls-files --eol`.
2. Tests: `crates/patchset/src/titan_heart_tests.rs` (5 tests per spec lines 439-475), plus `#[cfg(test)] mod titan_heart_tests;` after `mod tests;` (line 143) in `crates/patchset/src/lib.rs`. Read `debug_area_rings_tests.rs` lines 28-110 first for `bsdiff_blocks` tuple order.
3. `crates/launcher-core/src/client_changes.rs`: builtin_description arm after `"017-launcher-sign-in"` (ends line 432).
4. `crates/launcher-core/src/client_setup/stock_case.rs`: PATCH_TARGETS entry before `];` (line 64).
5. `data/client-patches/README.md` (CRLF): table row and section (spec lines 482-507, with hashes above).
6. `docs/engine/upk-patcher-capabilities.md` (CRLF): last cell of U24, U25, U26.
7. Revert proof, then lane checks 1-9 (spec lines 519-528), then commit subject `feat(client-patch): Straegis Titan Heart, Base and Idle effects (NM-K04)`.
8. Report at `<WT>\.claude\reports\npc-combat-master\NM-K04-coder-2.md`. Do not overwrite `NM-K04-coder.md`.

## Next step
Item 1 of "Left", then item 2.

## Last check status
`status=ok exit=0` (apply, second run, log 20261202-032758-4568).
