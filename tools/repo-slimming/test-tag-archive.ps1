<#
.SYNOPSIS
    Tests for tag-archive.ps1 in a throwaway repository with a bare remote. No Pester needed;
    exits non-zero on a failure. Pushes only to that bare remote, never to a real origin.

        pwsh -NoProfile -File tools/repo-slimming/test-tag-archive.ps1
#>
$ErrorActionPreference = 'Stop'
$script = Join-Path $PSScriptRoot 'tag-archive.ps1'

$script:failed = 0
function Check([bool]$cond, [string]$what) {
    if ($cond) { Write-Host "ok   $what" } else { Write-Host "FAIL $what"; $script:failed++ }
}

# Runs the script in a child pwsh (it exits, so it cannot run in-process) and returns its exit code and text.
function Invoke-Tag([string]$repo, [string]$name, [string]$sha, [switch]$dry, [string]$message = 'archive test') {
    $argList = @('-NoProfile', '-File', $script, '-C', $repo, '-Name', $name, '-Sha', $sha, '-Message', $message)
    if ($dry) { $argList += '-DryRun' }
    $out = (& pwsh @argList 2>&1 | Out-String)
    return @{ code = $LASTEXITCODE; out = $out }
}

$tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("tag-archive-test-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory $tmp | Out-Null
# Isolate git from the developer's global and system config (commit.gpgsign, core.hooksPath ...).
$emptyConfig = Join-Path $tmp 'empty.gitconfig'
New-Item -ItemType File $emptyConfig | Out-Null
$env:GIT_CONFIG_GLOBAL = $emptyConfig
$env:GIT_CONFIG_SYSTEM = $emptyConfig
try {
    $origin = Join-Path $tmp 'origin.git'
    $main = Join-Path $tmp 'main'
    & git init -q --bare $origin
    New-Item -ItemType Directory $main | Out-Null
    & git -C $main init -q -b main
    & git -C $main config user.email 'test@example.invalid'
    & git -C $main config user.name 'test'
    & git -C $main remote add origin $origin
    Set-Content -LiteralPath (Join-Path $main 'a.txt') 'one'
    & git -C $main add -- a.txt
    & git -C $main commit -q -m 'first'
    $first = (& git -C $main rev-parse HEAD).Trim()
    Set-Content -LiteralPath (Join-Path $main 'a.txt') 'two'
    & git -C $main commit -q -am 'second'
    $second = (& git -C $main rev-parse HEAD).Trim()
    & git -C $main push -q origin main
    # A commit no branch of origin/main reaches: it is not an ancestor of origin/main.
    & git -C $main checkout -q --orphan loose
    Set-Content -LiteralPath (Join-Path $main 'b.txt') 'loose'
    & git -C $main add -- b.txt
    & git -C $main commit -q -m 'loose'
    $loose = (& git -C $main rev-parse HEAD).Trim()
    & git -C $main checkout -q main
    # A tag that exists only on origin.
    & git -C $main tag archive/ledger/remote-only $first
    & git -C $main push -q origin refs/tags/archive/ledger/remote-only
    & git -C $main tag -d archive/ledger/remote-only | Out-Null
    # A tag that exists only locally.
    & git -C $main tag archive/ledger/local-only $first

    # --- refusals -----------------------------------------------------------------------
    foreach ($bad in 'archive/ledger/Foo', 'archive/other/x', 'archive/legacy-cpp/x', 'archive/ledger/a..b', 'archive/ledger/a.lock', 'archive/ledger/-x', 'archive/ledger/a.', "archive/legacy-cpp`n") {
        $r = Invoke-Tag $main $bad $first
        Check ($r.code -eq 2 -and $r.out -match 'bad-tag-name') "refuses the name '$bad' (exit $($r.code))"
    }
    $r = Invoke-Tag $main 'archive/ledger/short' $first.Substring(0, 12)
    Check ($r.code -eq 2 -and $r.out -match 'sha-not-full-40-hex') "refuses a short SHA (exit $($r.code))"
    $r = Invoke-Tag $main 'archive/ledger/upper' $first.ToUpper()
    Check ($r.code -eq 2 -and $r.out -match 'sha-not-full-40-hex') "refuses an upper-case SHA (exit $($r.code))"
    $r = Invoke-Tag $main 'archive/ledger/long-msg' $first -message ('x' * 201)
    Check ($r.code -eq 2 -and $r.out -match 'message-not-one-line-200') "refuses a 201-character message (exit $($r.code))"
    $r = Invoke-Tag $main 'archive/ledger/two-line' $first -message "one`ntwo"
    Check ($r.code -eq 2 -and $r.out -match 'message-not-one-line-200') "refuses a two-line message (exit $($r.code))"
    $r = Invoke-Tag $main 'archive/ledger/nosuch' ('0' * 40)
    Check ($r.code -eq 2 -and $r.out -match 'no-such-commit') "refuses a SHA that names no commit (exit $($r.code))"
    $r = Invoke-Tag $main 'archive/ledger/loose' $loose
    Check ($r.code -eq 2 -and $r.out -match 'not-ancestor-of-origin-main') "refuses a non-ancestor of origin/main (exit $($r.code))"
    $r = Invoke-Tag $main 'archive/ledger/local-only' $first
    Check ($r.code -eq 2 -and $r.out -match 'tag-exists-local') "refuses a tag that exists locally (exit $($r.code))"
    $r = Invoke-Tag $main 'archive/ledger/remote-only' $first
    Check ($r.code -eq 2 -and $r.out -match 'tag-exists-remote') "refuses a tag that exists on origin (exit $($r.code))"
    $remoteTags = (& git -C $origin tag -l 'archive/*' | Out-String).Trim()
    Check ($remoteTags -eq 'archive/ledger/remote-only') "refusals push nothing (origin tags: $remoteTags)"

    # --- success paths ------------------------------------------------------------------
    $r = Invoke-Tag $main 'archive/ledger/dry-slug' $second -dry
    Check ($r.code -eq 0 -and $r.out -match 'dry-run: git -C .* tag -a archive/ledger/dry-slug') "dry run prints the tag command (exit $($r.code))"
    Check ($r.out -match 'dry-run: git -C .* push origin refs/tags/archive/ledger/dry-slug') 'dry run prints the push command'
    Check ($null -eq (& git -C $main tag -l 'archive/ledger/dry-slug')) 'dry run creates no local tag'
    Check ([string]::IsNullOrWhiteSpace((& git -C $origin tag -l 'archive/ledger/dry-slug'))) 'dry run pushes nothing'

    $r = Invoke-Tag $main 'archive/ledger/sgw-handoff-pack-v1.2' $second
    Check ($r.code -eq 0 -and $r.out -match 'status=ok') "accepts a dotted slug (exit $($r.code)): $($r.out.Trim())"
    $type = (& git -C $main cat-file -t 'refs/tags/archive/ledger/sgw-handoff-pack-v1.2' | Out-String).Trim()
    Check ($type -eq 'tag') 'the tag is annotated'
    $target = (& git -C $main rev-parse 'archive/ledger/sgw-handoff-pack-v1.2^{commit}' | Out-String).Trim()
    Check ($target -eq $second) 'the tag names the given commit'
    $pushed = (& git -C $origin rev-parse -q --verify 'refs/tags/archive/ledger/sgw-handoff-pack-v1.2' 2>$null | Out-String).Trim()
    Check ($pushed.Length -eq 40) 'the tag was pushed to origin'
}
finally {
    Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath 'Env:GIT_CONFIG_GLOBAL', 'Env:GIT_CONFIG_SYSTEM' -ErrorAction SilentlyContinue
}

if ($script:failed -gt 0) { Write-Host "$($script:failed) check(s) failed"; exit 1 }
Write-Host 'all tag-archive checks passed'
exit 0
