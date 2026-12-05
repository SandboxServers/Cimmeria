---
name: smg-impact-alertxbr-nm-h09
description: NM-H09 2026-12-05 - KD_WP-Human HM-Hit_SBR_* name alertXBR/sbr hit paths (generic bullet hit); FSB4 headers unencrypted; scratch tool recipes
metadata:
  type: project
---

- `KD_WP-Human` HM-Hit_SBR_burstASR (export 290, 1-based) and HM-Hit_SBR_Sing (291) name `alertXBR/sbr/{burst,sing}/hit`. ARPC and HLPT entries reuse the sbr paths; EMP, EXP, INCD and LBR use `alertXBR/lbr`; DART uses `alertDart/sbr`. This contradicts the known-limitation-audit row 3 claim of "no FMOD path".
- The alertXBR hit waves are named `*_hit_sing_wood1-8`, in alertSing.fsb. lbr is mostly 32 kHz with the same durations as sbr. The QA and Editor trees are byte-identical.
- FSB4 banks are plain: a 48-byte header, then the sample headers. Duration = lengthsamples / deffreq. gatGun.fsb is FSB3, with a 24-byte header.
- Event-to-sounddef mapping needs a real FEV1 parser. A one-byte index regex was noisy.

**Why:** these facts feed AD5-3, the choice of SMG impact sound. **How to apply:** before claiming a sound is "absent", scan the KD export bodies for FMOD paths. Doc: docs/analysis/npc-combat-master/re/smg-impact-candidates.md.
