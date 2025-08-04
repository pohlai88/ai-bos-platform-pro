# 🚀 AI-BOS TypeScript Error-Fixing Extensions Installer
# PowerShell script to install all essential VS Code extensions

Write-Host "🚀 Installing AI-BOS TypeScript Error-Fixing Extensions..." -ForegroundColor Green
Write-Host "This will install the top extensions for fixing your 4000+ TypeScript errors" -ForegroundColor Yellow
Write-Host ""

# Check if VS Code is installed
try {
    $codeVersion = code --version
    Write-Host "✅ VS Code detected: $($codeVersion[0])" -ForegroundColor Green
} catch {
    Write-Host "❌ VS Code not found. Please install VS Code first." -ForegroundColor Red
    exit 1
}

# Array of essential extensions for TypeScript error fixing
$extensions = @(
    # 🏆 Top 5 Critical Extensions
    "usernamehw.errorlens",                    # Error Lens - Inline error highlighting
    "yoavbls.pretty-ts-errors",               # Pretty TypeScript Errors - Human-readable errors
    "DSKWRK.vscode-typescript-toolbox",       # TypeScript Toolbox - Bulk fixes
    "dbaeumer.vscode-eslint",                 # ESLint - Auto-fixable lint errors
    "ChakrounAnas.turbo-console-log",         # Turbo Console Log - Debugging helper

    # 🔧 Specialized AI-BOS Error Fixers
    "mattpocock.ts-error-translator",         # TS Error Translator - Complex error explanations
    "streetsidesoftware.code-spell-checker",  # Code Spell Checker - Catch typos
    "wix.vscode-import-cost",                 # Import Cost - Bundle impact analysis

    # 🎨 Code Quality & Formatting
    "esbenp.prettier-vscode",                 # Prettier - Code formatting
    "bradlc.vscode-tailwindcss",              # Tailwind CSS - CSS IntelliSense
    "ms-vscode.vscode-typescript-next",       # TypeScript Next - Latest TS features

    # 🔍 Additional Helpers
    "ms-vscode.vscode-json",                  # JSON Language Features
    "ms-vscode.vscode-npm-script",            # NPM Scripts
    "ms-vscode.vscode-pnpm",                  # PNPM Support
    "ms-vscode.vscode-turbo",                 # Turbo Support
    "ms-vscode.vscode-git",                   # Git Integration
    "ms-vscode.vscode-js-debug",              # JavaScript Debugger
    "sonarsource.sonarlint-vscode"            # SonarLint - Code quality
)

Write-Host "📦 Installing $($extensions.Count) extensions..." -ForegroundColor Cyan
Write-Host ""

$successCount = 0
$failCount = 0

foreach ($extension in $extensions) {
    try {
        Write-Host "Installing $extension..." -ForegroundColor White -NoNewline
        $result = code --install-extension $extension 2>&1

        if ($LASTEXITCODE -eq 0) {
            Write-Host " ✅" -ForegroundColor Green
            $successCount++
        } else {
            Write-Host " ❌" -ForegroundColor Red
            Write-Host "   Error: $result" -ForegroundColor Red
            $failCount++
        }
    } catch {
        Write-Host " ❌" -ForegroundColor Red
        Write-Host "   Exception: $($_.Exception.Message)" -ForegroundColor Red
        $failCount++
    }
}

Write-Host ""
Write-Host "🎯 Installation Summary:" -ForegroundColor Green
Write-Host "✅ Successfully installed: $successCount extensions" -ForegroundColor Green
if ($failCount -gt 0) {
    Write-Host "❌ Failed to install: $failCount extensions" -ForegroundColor Red
}

Write-Host ""
Write-Host "🚀 Next Steps:" -ForegroundColor Yellow
Write-Host "1. Restart VS Code/Cursor to activate all extensions" -ForegroundColor White
Write-Host "2. Open your AI-BOS workspace" -ForegroundColor White
Write-Host "3. You should see Error Lens highlighting TypeScript errors inline" -ForegroundColor White
Write-Host "4. Use Ctrl+Shift+M to open Problems panel" -ForegroundColor White
Write-Host "5. Use Ctrl+. for quick fixes" -ForegroundColor White

Write-Host ""
Write-Host "💡 Pro Tips:" -ForegroundColor Cyan
Write-Host "• Error Lens will show red underlines for all TypeScript errors" -ForegroundColor White
Write-Host "• Pretty TS Errors will make error messages human-readable" -ForegroundColor White
Write-Host "• TypeScript Toolbox can fix multiple errors at once" -ForegroundColor White
Write-Host "• Use Cursor AI (Cmd+Shift+.) for complex type fixes" -ForegroundColor White

Write-Host ""
Write-Host "🎉 Ready to tackle your 4000+ TypeScript errors efficiently!" -ForegroundColor Green
