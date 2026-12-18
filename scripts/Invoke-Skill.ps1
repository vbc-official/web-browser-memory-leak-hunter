<#
.SYNOPSIS
PowerShell runner for standalone skill repository web-browser-memory-leak-hunter.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/web-browser-memory-leak-hunter'
)

$ErrorActionPreference = 'Stop'
$SkillId = '019'
$SkillSlug = 'web-browser-memory-leak-hunter'
$RepoUrl = 'https://github.com/vbc-official/web-browser-memory-leak-hunter.git'

$RequiredInputs = @(
    @{ Field = 'Reproduction Steps'; Detail = 'User flow that triggers memory growth (e.g., switching tabs 10 times, opening/closing a modal, live streaming).' },
    @{ Field = 'Suspect Components or Libraries'; Detail = 'Components using refs, portals, timers, global listeners, or imperative third-party SDKs.' },
    @{ Field = 'Memory Telemetry'; Detail = 'Observed JS heap growth trend or DevTools Heap Snapshot / Allocation Timeline findings.' },
    @{ Field = 'Framework & Environment'; Detail = 'React/Vue/Vanilla lifecycle hooks and whether React StrictMode double-mount is active in dev.' }
)
$Checklist = @(
    'Retainer-chain root cause summary from DevTools Heap Snapshot comparison.',
    'Deterministic cleanup handlers (`AbortController`, `.disconnect()`, `.destroy()`, timer cancellation).',
    'Bounded buffers or `WeakMap` replacements for unbounded caches.',
    'Verified flat memory/DOM-node baseline after repeated mount/unmount cycles.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Hunting Detached DOM Nodes and Event Listener Memory Leaks'
            Category = 'Frontend & Web Engineering'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
