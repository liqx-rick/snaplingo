# SnapLingo AI Extension Packaging Script
$ErrorActionPreference = "Stop"

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$outputZip = "SnapLingo-AI-v0.1.0-$timestamp.zip"

Write-Host "开始打包 SnapLingo AI 扩展..." -ForegroundColor Green

# Create temp directory
$tempDir = "temp-package"
if (Test-Path $tempDir) {
    Remove-Item -Recurse -Force $tempDir
}
New-Item -ItemType Directory -Force $tempDir | Out-Null

# Files and folders to include
$includePaths = @(
    "manifest.json",
    "background.js",
    "content-script.js",
    "_locales",
    "assets",
    "components",
    "options",
    "popup",
    "prompts",
    "styles",
    "ui",
    "utils",
    "vendor"
)

Write-Host "复制必需文件..." -ForegroundColor Cyan

foreach ($path in $includePaths) {
    $source = Join-Path $PSScriptRoot $path
    $dest = Join-Path $tempDir $path
    
    if (Test-Path $source) {
        if (Test-Path $source -PathType Container) {
            Copy-Item -Path $source -Destination $dest -Recurse -Force
            Write-Host "  OK $path" -ForegroundColor Gray
        } else {
            Copy-Item -Path $source -Destination $dest -Force
            Write-Host "  OK $path" -ForegroundColor Gray
        }
    } else {
        Write-Warning "  Missing: $path"
    }
}

# Remove local development files that must not be distributed (contain private API keys)
Write-Host "`n移除本地开发文件..." -ForegroundColor Cyan
Get-ChildItem -Path $tempDir -Recurse -Filter "*.local.js" | ForEach-Object {
    Remove-Item -Force $_.FullName
    Write-Host "  Removed $($_.FullName.Replace($tempDir, ''))" -ForegroundColor Yellow
}
Get-ChildItem -Path $tempDir -Recurse -Filter "*.local.json" | ForEach-Object {
    Remove-Item -Force $_.FullName
    Write-Host "  Removed $($_.FullName.Replace($tempDir, ''))" -ForegroundColor Yellow
}

# Verify required files
Write-Host "`n验证打包内容..." -ForegroundColor Cyan

$requiredFiles = @(
    "manifest.json",
    "background.js",
    "content-script.js",
    "_locales\zh_CN\messages.json",
    "assets\icons\icon16.png",
    "assets\icons\icon128.png",
    "vendor\vue.global.prod.js",
    "vendor\marked.min.js"
)

$missing = @()
foreach ($file in $requiredFiles) {
    $fullPath = Join-Path $tempDir $file
    if (-not (Test-Path $fullPath)) {
        $missing += $file
        Write-Host "  FAIL $file" -ForegroundColor Red
    }
}

if ($missing.Count -gt 0) {
    Write-Host "`nERROR: Missing required files!" -ForegroundColor Red
    Remove-Item -Recurse -Force $tempDir
    exit 1
}

# Remove old zip if exists
if (Test-Path $outputZip) {
    Remove-Item -Force $outputZip
}

# Create zip
Write-Host "`n正在创建 ZIP 文件..." -ForegroundColor Cyan
Compress-Archive -Path "$tempDir\*" -DestinationPath $outputZip -Force

# Cleanup
Remove-Item -Recurse -Force $tempDir

# Show results
$zipInfo = Get-Item $outputZip
$sizeInMB = [math]::Round($zipInfo.Length / 1MB, 2)

Write-Host "`nSUCCESS! Package created:" -ForegroundColor Green
Write-Host "  File: $outputZip" -ForegroundColor Cyan
Write-Host "  Size: $sizeInMB MB" -ForegroundColor Cyan
Write-Host "  Path: $($zipInfo.FullName)" -ForegroundColor Cyan

