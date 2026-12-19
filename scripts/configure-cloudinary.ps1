$ErrorActionPreference = "Stop"
$env:GT_CLOUD_SETUP_NAME = Read-Host "Cloud name (press Enter for dcghseh2p)"
if ([string]::IsNullOrWhiteSpace($env:GT_CLOUD_SETUP_NAME)) { $env:GT_CLOUD_SETUP_NAME = "dcghseh2p" }
$env:GT_CLOUD_SETUP_KEY = Read-Host "NEW Cloudinary API key"
try {
    $secret = Read-Host "NEW Cloudinary API secret" -AsSecureString
    $env:GT_CLOUD_SETUP_SECRET = [System.Net.NetworkCredential]::new("", $secret).Password
    node scripts/configure-cloudinary.mjs
    $result = $LASTEXITCODE
} finally {
    Remove-Item Env:GT_CLOUD_SETUP_NAME -ErrorAction SilentlyContinue
    Remove-Item Env:GT_CLOUD_SETUP_KEY -ErrorAction SilentlyContinue
    Remove-Item Env:GT_CLOUD_SETUP_SECRET -ErrorAction SilentlyContinue
    if ($secret) { $secret.Dispose() }
}
exit $result
