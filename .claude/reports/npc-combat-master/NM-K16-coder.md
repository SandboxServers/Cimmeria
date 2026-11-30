# NM-K16 coder report

Files: crates/upk/src/patcher/depends.rs (new), patcher/mod.rs, patcher/tests/depends.rs (new), patcher/tests/mod.rs (refusal test deleted, mod added), docs/engine/upk-patcher-capabilities.md (U11, U12, U23), docs/engine/ue3-package-format.md.

Checks (lane logs under C:/Users/Steve/AppData/Local/cimmeria-build/logs/nm-k16/): fmt --check 20261130-101501-23344.log ok; clippy -D warnings --all-targets 20261130-101503-63704.log ok; nextest -p cimmeria-upk patcher 20261130-101507-68480.log 67 passed.

Revert proof: depends_table skips the queued additions; add_depends_writes_parent_and_new_lists fails (left [1, 3], right [1, 3, 4]); log C:/Users/Steve/AppData/Local/cimmeria-build/logs/nm-k16/20261130-101456-66272.log. Restored, mtime touched, re-ran green.

Deviations: mod.rs is 555 lines with about 84 changed lines (spec: under 545 and 45) because rustfmt expanded the new methods; under the 700 hard cap. U23 is marked unit-tested on fixtures only, not applied to a real client file. Audit and ledger notes A1-A3 untouched. No live-DB use.
