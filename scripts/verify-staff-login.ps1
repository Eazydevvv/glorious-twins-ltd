$ErrorActionPreference = "Stop"
$env:GT_RESET_EMAIL = Read-Host "Existing staff email"
$mode = Read-Host "Type RESET to set a new password, or CHECK to test existing password"
if ($mode -ne "RESET" -and $mode -ne "CHECK") {
    Remove-Item Env:GT_RESET_EMAIL -ErrorAction SilentlyContinue
    Write-Host "Cancelled. No changes made."
    exit 1
}
$env:GT_RESET_MODE = $mode.ToLowerInvariant()
try {
    $secret = Read-Host "Staff password (new password if RESET)" -AsSecureString
    $env:GT_RESET_PASSWORD = [System.Net.NetworkCredential]::new("", $secret).Password
    node --env-file=.env.local scripts/verify-staff-login.mjs
    $result = $LASTEXITCODE
} finally {
    Remove-Item Env:GT_RESET_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:GT_RESET_EMAIL -ErrorAction SilentlyContinue
    Remove-Item Env:GT_RESET_MODE -ErrorAction SilentlyContinue
    if ($secret) { $secret.Dispose() }
}
exit $result
