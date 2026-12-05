# Lab evidence-quality contract (C19)

**Type:** contract (C19), packet NM-Q05. **Binds:** NM-V00 rerun, NM-V10, NM-V11, NM-V12 and NM-V13. Every lab results file under `lab/` for these packets meets this contract. A results file that does not meet it grades no row above UNRESOLVED.

**Why.** Lab session 1 graded rows Unresolved because the client log files were 0 bytes, and a "queued to base" line was read as a receipt. This contract makes each result say what was tested, which record backs each claim, and which claims are only driver reports.

## 1. Required header

Every results file opens with these fields. A missing field is written as `not recorded`, never left blank.

- **Server:** server commit and database revision.
- **Client build:** `SGW.exe` file size and sha256, read by the lab tooling from the installed client. The client binary is never copied into git or into a results file.
- **Patch state:** patch ids, the order they were applied, and the zip hash of each patch. A stock-client run says `stock, no patch`.
- **Entities:** template, spawn and entity ids for every NPC the session touched.
- **Session window:** session start and end timestamps in UTC.
- **Clean-client state:** whether the client profile was reset before the session, and which mods or overrides were present.

## 2. Separate records per row

Each row names three records separately. None of them stands in for another.

- **Server record:** the server log line (for example `wire_sent` with the sequence id) or the wire send. This proves the server sent something.
- **Client-receipt record:** the client's own log row or telemetry row that shows the client received the send. A `queued_to_base` entry is a send, never a receipt. A driver claim is not a receipt.
- **Presentation record:** the visual or audio evidence that the client showed or played the effect: a frame read against its timeline window, or a sound record. A still that cannot show the motion is recorded as weak.

## 3. Media, crash, hitch and package load

Per row, the results file also records:

- **Media reference:** the screenshot or video path, kept outside git, with its timeline window (start and end, UTC). A path is recorded, the file is not copied in.
- **Crash:** yes or no, with the time of any crash and the lab log that shows it.
- **Hitch:** the frame-time or stall observation, with the window it covers, or `none seen` with the window checked.
- **Package load:** the packages or content loaded during the window, or `none recorded`.

## 4. Labels

Each row carries exactly one of these labels:

- **PASS:** the server record, the client-receipt record and the presentation record all agree on the same row.
- **FAIL:** a record contradicts the expected result.
- **PARTIAL:** some of the three records agree. A partial result is never promoted to PASS later in the file, and never by a later note.
- **UNRESOLVED:** the records were taken but do not decide the row.
- **NOT TESTED:** the step was not run.

A row is PASS only when all three records agree. Any row missing one record is PARTIAL or UNRESOLVED, whatever the other records show.

## 5. Logs versus observation

A driver claim with no log row is class D. A class D claim cannot grade a row, on its own, to PASS, FAIL or PARTIAL. It can support an UNRESOLVED note and a question for the next run.

Client log evidence for a row comes from the instance's own profile (`<root>\<label>\profile\Documents\My Games\Firesky\SGWGame\Logs`), never from the real Documents folder; `Launch.log` is near-empty by design, so client receipt is read from `client.ue3.log` telemetry rows and driver events.

The classes used in the results files are: S (server log row), D (driver claim with no server row), F (frame read against its window) and weak (few frames, or a still that cannot show the motion). A row graded on D alone is UNRESOLVED.

## 6. Coordinator checklist

The lab coordinator ticks every item before the session ends. An unticked item is written in the results file with the reason.

- [ ] Client log evidence read from the instance's own profile (`<root>\<label>\profile\Documents\My Games\Firesky\SGWGame\Logs`, never the real Documents folder) after the client exits or flushes. `Launch.log` is near-empty by design; client receipt is proved by `client.ue3.log` telemetry rows and driver events, not by `Launch.log` size.
- [ ] Patch hashes were read from the installed patch files and match the header.
- [ ] Clean-client state was recorded in the header.
- [ ] Each graded row has its server, client-receipt and presentation records named.
- [ ] Each media reference has its timeline window.
- [ ] No row is graded on a class D claim alone.
- [ ] No IP address, account name, password or token is written in the file or in its media names.

## Acceptance check (Q05)

- **Q05-1:** this file has all six sections (headers, records, media, labels, logs versus observation, checklist).
- **Q05-2:** this file states that it is C19, and it names NM-V00 (the rerun), NM-V10, NM-V11, NM-V12 and NM-V13 as bound.
- **Q05-3:** this file contains no IP address, account, credential or token.
