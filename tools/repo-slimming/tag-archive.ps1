# Create an annotated archive tag at a given commit on origin, for `ops` (D-RS17). It runs
# `git tag -a <name> <sha> -m <msg>` and then `git push origin refs/tags/<name>`, and nothing else.
#
#   pwsh tools/repo-slimming/tag-archive.ps1 -C <repo> -Name <tag> -Sha <40-hex> -Message <msg> [-DryRun]
#
# <repo> is the main checkout or any worktree of the repository. <name> must match
# `^archive/(ledger/[a-z0-9][a-z0-9.-]{0,62}|legacy-cpp)$`, contain no `..` and no path component
# ending in `.lock` (git's ref rules). <msg> is one line of at most 200 characters. Refuses (exit 2,
# the reason on stderr) unless <sha> is 40 lowercase hex digits naming a commit, <sha> is an
# ancestor of origin/main, and the tag exists
# neither locally nor on origin (`git ls-remote --tags origin`; an unreadable origin refuses).
# -DryRun prints the two commands and runs neither push nor tag. Exit codes: 0 done or dry run,
# 2 refused, 1 git failed.
[CmdletBinding(PositionalBinding = $false)]
param(
    [Parameter(Mandatory)][string]$C,
    [Parameter(Mandatory)][string]$Name,
    [Parameter(Mandatory)][string]$Sha,
    [Parameter(Mandatory)][string]$Message,
    [switch]$DryRun
)
$ErrorActionPreference = 'Stop'

# Variables that redirect git to another repository, index, object store, injected config or transport.
# GIT_CONFIG_GLOBAL and GIT_CONFIG_SYSTEM are kept: they are the caller's own config choice.
foreach ($v in 'GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'GIT_NAMESPACE', 'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_CONFIG_COUNT', 'GIT_CONFIG_PARAMETERS', 'GIT_SSH_COMMAND', 'GIT_EXEC_PATH') {
    Remove-Item -LiteralPath "Env:$v" -ErrorAction SilentlyContinue
}

function Stop-Refused([string]$reason) {
    [Console]::Error.WriteLine("tag-archive: refused: $reason")
    exit 2
}

if ($Name -cnotmatch '^archive/(ledger/[a-z0-9][a-z0-9.-]{0,62}|legacy-cpp)\z') { Stop-Refused "bad-tag-name ($Name)" }
if ($Name.Contains('..') -or $Name.EndsWith('.') -or (($Name -split '/') | Where-Object { $_.EndsWith('.lock') })) { Stop-Refused "bad-tag-name ($Name)" }
if ($Sha -cnotmatch '^[0-9a-f]{40}\z') { Stop-Refused 'sha-not-full-40-hex' }
if ($Message.Length -gt 200 -or $Message -match '[\r\n]') { Stop-Refused 'message-not-one-line-200' }

$type = (& git -C $C cat-file -t $Sha 2>$null | Out-String).Trim()
if ($LASTEXITCODE -ne 0 -or $type -ne 'commit') { Stop-Refused 'no-such-commit' }

& git -C $C merge-base --is-ancestor $Sha origin/main 2>$null
if ($LASTEXITCODE -ne 0) { Stop-Refused 'not-ancestor-of-origin-main' }

& git -C $C rev-parse -q --verify "refs/tags/$Name" 2>$null | Out-Null
if ($LASTEXITCODE -eq 0) { Stop-Refused 'tag-exists-local' }

$remote = (& git -C $C ls-remote --tags origin "refs/tags/$Name" 2>$null | Out-String).Trim()
if ($LASTEXITCODE -ne 0) { Stop-Refused 'origin-unreadable' }
if ($remote) { Stop-Refused 'tag-exists-remote' }

if ($DryRun) {
    Write-Output "dry-run: git -C $C tag -a $Name $Sha -m <message>"
    Write-Output "dry-run: git -C $C push origin refs/tags/$Name"
    exit 0
}

& git -C $C tag -a $Name $Sha -m $Message
if ($LASTEXITCODE -ne 0) { exit 1 }
& git -C $C push origin "refs/tags/$Name"
if ($LASTEXITCODE -ne 0) { exit 1 }
Write-Output "status=ok tag=$Name sha=$Sha"
exit 0
