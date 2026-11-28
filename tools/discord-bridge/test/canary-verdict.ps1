# Offline self-check for the canary verdict in watch.ps1. Loads Get-CanaryPathKey, Read-CanaryTurn and Get-CanaryVerdict from
# watch.ps1 by AST (so the real code runs, without starting the watcher or any agent turn), evaluates the
# cases in the JSON file given as the argument, and prints one JSON array of { name, expect, code }.
param([Parameter(Mandatory)][string]$CasesFile)

$ErrorActionPreference = 'Stop'
$watch = Join-Path (Join-Path $PSScriptRoot '..') 'watch.ps1'
$tokens = $null
$errors = $null
$ast = [System.Management.Automation.Language.Parser]::ParseFile((Resolve-Path -LiteralPath $watch).Path, [ref]$tokens, [ref]$errors)
if ($errors.Count -gt 0) { throw "watch.ps1 has $($errors.Count) parse error(s)" }
foreach ($name in 'Get-CanaryPathKey', 'Read-CanaryTurn', 'Get-CanaryVerdict') {
  $def = $ast.Find({ param($n) $n -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $n.Name -eq $name }, $true)
  if (-not $def) { throw "function $name not found in watch.ps1" }
  . ([scriptblock]::Create($def.Extent.Text))
}

$cases = @(Get-Content -LiteralPath $CasesFile -Raw | ConvertFrom-Json)
$results = foreach ($case in $cases) {
  $verdict = Get-CanaryVerdict -Out ([string]$case.out) -GameFile ([string]$case.game) -ControlCommand ([string]$case.control)
  [pscustomobject]@{ name = [string]$case.name; expect = [int]$case.expect; code = [int]$verdict.Code }
}
ConvertTo-Json -InputObject @($results) -Depth 3
