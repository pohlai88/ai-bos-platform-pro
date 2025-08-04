# 🔍 AI-BOS TypeScript Error Analysis Script for Windows
# PowerShell script to analyze your 4000+ TypeScript errors

Write-Host "🔍 Analyzing AI-BOS TypeScript Errors..." -ForegroundColor Green
Write-Host ""

# Run TypeScript check and capture output
Write-Host "Running TypeScript check..." -ForegroundColor Yellow
$tscOutput = pnpm tsc --noEmit 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ No TypeScript errors found!" -ForegroundColor Green
    exit 0
}

Write-Host "📊 Error Analysis Results:" -ForegroundColor Cyan
Write-Host ""

# Count total errors
$totalErrors = ($tscOutput | Measure-Object -Line).Lines
Write-Host "Total errors: $totalErrors" -ForegroundColor Red
Write-Host ""

# Analyze error patterns
Write-Host "🎯 Top Error Patterns:" -ForegroundColor Yellow

# Extract error codes using regex
$errorCodes = $tscOutput | Select-String -Pattern 'error TS\d+' | ForEach-Object { $_.Matches[0].Value }
$errorCodeCounts = $errorCodes | Group-Object | Sort-Object Count -Descending | Select-Object -First 10

foreach ($errorGroup in $errorCodeCounts) {
    $errorCode = $errorGroup.Name
    $count = $errorGroup.Count
    $percentage = [math]::Round(($count / $totalErrors) * 100, 1)

    # Color code based on error type
    switch -Wildcard ($errorCode) {
        "*TS2339*" { $color = "Red" }      # Unknown type errors
        "*TS2551*" { $color = "Yellow" }   # Property typo errors
        "*TS2307*" { $color = "Magenta" }  # Import errors
        "*TS2322*" { $color = "Cyan" }     # Type assignment errors
        "*TS2584*" { $color = "Blue" }     # DOM library errors
        default { $color = "White" }
    }

    Write-Host "  $errorCode : $count errors ($percentage%)" -ForegroundColor $color
}

Write-Host ""

# Find files with most errors
Write-Host "📁 Files with Most Errors:" -ForegroundColor Yellow
$fileErrors = $tscOutput | Select-String -Pattern '^[^/].*\.tsx?:\d+:\d+' | ForEach-Object {
    $line = $_.Line
    if ($line -match '^([^:]+):') {
        $filePath = $matches[1]
        return $filePath
    }
}

$fileErrorCounts = $fileErrors | Group-Object | Sort-Object Count -Descending | Select-Object -First 10

foreach ($fileGroup in $fileErrorCounts) {
    $filePath = $fileGroup.Name
    $count = $fileGroup.Count
    Write-Host "  $filePath : $count errors" -ForegroundColor White
}

Write-Host ""

# Show specific error examples
Write-Host "🔍 Error Examples by Type:" -ForegroundColor Yellow

# TS2339 - Unknown type errors
$ts2339Errors = $tscOutput | Select-String "TS2339" | Select-Object -First 3
if ($ts2339Errors) {
    Write-Host "  TS2339 (Unknown type) examples:" -ForegroundColor Red
    foreach ($error in $ts2339Errors) {
        Write-Host "    $($error.Line.Trim())" -ForegroundColor Gray
    }
    Write-Host ""
}

# TS2551 - Property typo errors
$ts2551Errors = $tscOutput | Select-String "TS2551" | Select-Object -First 3
if ($ts2551Errors) {
    Write-Host "  TS2551 (Property typo) examples:" -ForegroundColor Yellow
    foreach ($error in $ts2551Errors) {
        Write-Host "    $($error.Line.Trim())" -ForegroundColor Gray
    }
    Write-Host ""
}

# TS2307 - Import errors
$ts2307Errors = $tscOutput | Select-String "TS2307" | Select-Object -First 3
if ($ts2307Errors) {
    Write-Host "  TS2307 (Import errors) examples:" -ForegroundColor Magenta
    foreach ($error in $ts2307Errors) {
        Write-Host "    $($error.Line.Trim())" -ForegroundColor Gray
    }
    Write-Host ""
}

# TS2584 - DOM library errors
$ts2584Errors = $tscOutput | Select-String "TS2584" | Select-Object -First 3
if ($ts2584Errors) {
    Write-Host "  TS2584 (DOM library) examples:" -ForegroundColor Blue
    foreach ($error in $ts2584Errors) {
        Write-Host "    $($error.Line.Trim())" -ForegroundColor Gray
    }
    Write-Host ""
}

# Provide fixing recommendations
Write-Host "🎯 Recommended Fixing Strategy:" -ForegroundColor Green
Write-Host ""

$topError = $errorCodeCounts[0]
$topErrorCode = $topError.Name
$topErrorCount = $topError.Count

Write-Host "1. Start with $topErrorCode ($topErrorCount errors)" -ForegroundColor Cyan
switch -Wildcard ($topErrorCode) {
    "*TS2339*" {
        Write-Host "   → Add Zod validation to all API routes" -ForegroundColor White
        Write-Host "   → Replace 'const { prop } = body' with 'const validated = Schema.parse(body)'" -ForegroundColor White
    }
    "*TS2551*" {
        Write-Host "   → Fix property name typos (e.g., 'role' → 'roles')" -ForegroundColor White
        Write-Host "   → Use Code Spell Checker extension" -ForegroundColor White
    }
    "*TS2307*" {
        Write-Host "   → Fix import paths and missing packages" -ForegroundColor White
        Write-Host "   → Check package.json exports" -ForegroundColor White
    }
    "*TS2584*" {
        Write-Host "   → Add 'dom' to lib in tsconfig.json" -ForegroundColor White
        Write-Host "   → Update target to include DOM types" -ForegroundColor White
    }
}

Write-Host ""
Write-Host "2. Use Error Lens extension to see errors inline" -ForegroundColor Cyan
Write-Host "3. Use TypeScript Toolbox for bulk fixes" -ForegroundColor Cyan
Write-Host "4. Use Cursor AI for complex type-safe fixes" -ForegroundColor Cyan

Write-Host ""
Write-Host "💡 Pro Tips:" -ForegroundColor Yellow
Write-Host "• Install Error Lens extension: code --install-extension usernamehw.errorlens" -ForegroundColor White
Write-Host "• Install Pretty TS Errors: code --install-extension yoavbls.pretty-ts-errors" -ForegroundColor White
Write-Host "• Run this script after each batch of fixes to track progress" -ForegroundColor White

Write-Host ""
Write-Host "🚀 Ready to tackle your $totalErrors TypeScript errors!" -ForegroundColor Green
