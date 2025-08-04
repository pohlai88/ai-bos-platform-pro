# 🚀 AI-BOS Debugging Tools Setup Script
# Run this script to install essential VS Code extensions for efficient debugging

Write-Host "🚀 Installing VS Code Extensions for AI-BOS Debugging..." -ForegroundColor Green

# Essential TypeScript & Error Detection Extensions
$extensions = @(
  "ms-vscode.vscode-typescript-next",
  "dbaeumer.vscode-eslint",
  "esbenp.prettier-vscode",
  "usernamehw.errorlens",
  "bradlc.vscode-tailwindcss",
  "ms-vscode.vscode-js-debug",
  "ms-vscode.vscode-npm-script",
  "ms-vscode.vscode-pnpm",
  "ms-vscode.vscode-turbo",
  "sonarsource.sonarlint-vscode",
  "streetsidesoftware.code-spell-checker",
  "wix.vscode-import-cost",
  "ms-vscode.vscode-git"
)

foreach ($extension in $extensions) {
  Write-Host "📦 Installing $extension..." -ForegroundColor Yellow
  code --install-extension $extension
  if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Successfully installed $extension" -ForegroundColor Green
  }
  else {
    Write-Host "❌ Failed to install $extension" -ForegroundColor Red
  }
}

Write-Host "`n🎉 Extension installation complete!" -ForegroundColor Green
Write-Host "`n📋 Next steps:" -ForegroundColor Cyan
Write-Host "1. Restart VS Code" -ForegroundColor White
Write-Host "2. Open the AI-BOS workspace" -ForegroundColor White
Write-Host "3. Check the Problems panel (Ctrl+Shift+M)" -ForegroundColor White
Write-Host "4. Use Error Lens to see errors inline" -ForegroundColor White
Write-Host "5. Run: pnpm exec tsc --noEmit --pretty" -ForegroundColor White

Write-Host "`n🚀 Happy debugging!" -ForegroundColor Green
