# 🚀 VS Code Extensions & Debugging Tools Setup

## 📦 **Essential Extensions to Install**

### **1. TypeScript & Error Detection**
```bash
# Install these extensions in VS Code:
code --install-extension ms-vscode.vscode-typescript-next
code --install-extension dbaeumer.vscode-eslint
code --install-extension esbenp.prettier-vscode
code --install-extension usernamehw.errorlens
code --install-extension bradlc.vscode-tailwindcss
```

### **2. Build & Debug Tools**
```bash
code --install-extension ms-vscode.vscode-js-debug
code --install-extension ms-vscode.vscode-npm-script
code --install-extension ms-vscode.vscode-pnpm
code --install-extension ms-vscode.vscode-turbo
```

### **3. Code Quality & Productivity**
```bash
code --install-extension sonarsource.sonarlint-vscode
code --install-extension streetsidesoftware.code-spell-checker
code --install-extension wix.vscode-import-cost
code --install-extension ms-vscode.vscode-git
```

## ⚙️ **VS Code Settings for Better Debugging**

Create `.vscode/settings.json`:
```json
{
  "typescript.preferences.includePackageJsonAutoImports": "on",
  "typescript.suggest.autoImports": true,
  "typescript.updateImportsOnFileMove.enabled": "always",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit",
    "source.organizeImports": "explicit"
  },
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "errorLens.enabled": true,
  "errorLens.messageEnabled": true,
  "errorLens.statusBarMessageEnabled": true,
  "errorLens.statusBarColorsEnabled": true,
  "problems.decorations.enabled": true,
  "typescript.validate.enable": true,
  "javascript.validate.enable": true,
  "eslint.validate": [
    "javascript",
    "javascriptreact",
    "typescript",
    "typescriptreact"
  ],
  "eslint.workingDirectories": [
    "packages/*",
    "apps/*"
  ],
  "files.exclude": {
    "**/node_modules": true,
    "**/dist": true,
    "**/.turbo": true
  },
  "search.exclude": {
    "**/node_modules": true,
    "**/dist": true,
    "**/.turbo": true
  }
}
```

## 🔧 **Debugging Configuration**

Create `.vscode/launch.json`:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug TypeScript",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/tsx",
      "args": ["${file}"],
      "console": "integratedTerminal",
      "skipFiles": ["<node_internals>/**"]
    },
    {
      "name": "Debug Build Process",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/pnpm",
      "args": ["build"],
      "console": "integratedTerminal",
      "env": {
        "NODE_ENV": "development"
      }
    },
    {
      "name": "Debug Integration Test",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/tsx",
      "args": ["simple-integration-test.ts"],
      "console": "integratedTerminal",
      "cwd": "${workspaceFolder}"
    }
  ]
}
```

## 🛠️ **Command Line Tools**

### **Install Global Tools**
```bash
# Install TypeScript globally for better error checking
npm install -g typescript

# Install tsx for running TypeScript directly
npm install -g tsx

# Install turbo for faster builds
npm install -g turbo

# Install pnpm for better package management
npm install -g pnpm
```

### **Useful Commands for Debugging**
```bash
# Check TypeScript errors across all packages
pnpm exec tsc --noEmit

# Check ESLint errors
pnpm exec eslint . --ext .ts,.tsx,.js,.jsx

# Check for unused dependencies
pnpm exec depcheck

# Check for circular dependencies
pnpm exec madge --circular packages/

# Check bundle size
pnpm exec bundle-analyzer
```

## 📋 **Debugging Workflow**

### **1. Quick Error Detection**
```bash
# Run this to see all TypeScript errors at once
pnpm exec tsc --noEmit --pretty
```

### **2. Package-by-Package Debugging**
```bash
# Build one package at a time to isolate issues
pnpm --filter @aibos/types build
pnpm --filter @aibos/state-bus build
pnpm --filter @aibos/security-context build
```

### **3. Integration Testing**
```bash
# Run integration tests after each fix
npx tsx simple-integration-test.ts
```

## 🎯 **VS Code Shortcuts for Debugging**

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+P` | Command Palette |
| `Ctrl+Shift+M` | Problems Panel |
| `F8` | Next Error |
| `Shift+F8` | Previous Error |
| `Ctrl+Shift+O` | Go to Symbol |
| `Ctrl+T` | Go to Type Definition |
| `F12` | Go to Definition |
| `Alt+F12` | Peek Definition |

## 🔍 **Error Analysis Tools**

### **1. TypeScript Error Analyzer**
```bash
# Install this tool to get detailed error explanations
npm install -g typescript-error-translator
```

### **2. Bundle Analyzer**
```bash
# Analyze bundle size and dependencies
npm install -g webpack-bundle-analyzer
```

### **3. Dependency Checker**
```bash
# Check for unused or missing dependencies
npm install -g depcheck
```

## 📊 **Monitoring & Performance**

### **1. Memory Usage Monitor**
```bash
# Monitor memory usage during builds
node --max-old-space-size=4096 node_modules/.bin/pnpm build
```

### **2. Build Performance**
```bash
# Use turbo for faster builds
pnpm turbo build --parallel
```

## 🚀 **Pro Tips for Efficient Debugging**

1. **Use Error Lens** - See errors inline without hovering
2. **Enable Auto-fix** - Let ESLint and Prettier fix issues automatically
3. **Use Problems Panel** - Centralized view of all errors
4. **Enable TypeScript Strict Mode** - Catch more errors early
5. **Use Git Integration** - See which changes caused errors
6. **Enable Live Share** - Debug with team members in real-time

## 🎯 **Recommended Workflow**

1. **Install all recommended extensions**
2. **Configure VS Code settings**
3. **Set up debugging configurations**
4. **Use Error Lens for immediate feedback**
5. **Run TypeScript checks frequently**
6. **Use integration tests to validate fixes**
7. **Commit working changes frequently**

This setup will give you the most efficient debugging experience for your AI-BOS workspace! 