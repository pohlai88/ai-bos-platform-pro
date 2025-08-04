# 🚀 Quick Debugging Guide for AI-BOS Workspace

## ✅ **You Already Have These Critical Extensions!**

- ✅ **Error Lens** - See errors inline without hovering
- ✅ **ESLint** - Catch errors before they compile
- ✅ **Prettier** - Auto-format code to prevent issues

## 🎯 **Immediate Actions for Efficient Debugging**

### **1. Enable Error Lens (Most Important!)**

1. Open VS Code
2. Press `Ctrl+Shift+P` (Command Palette)
3. Type "Error Lens: Toggle"
4. Press Enter to enable
5. **Now you'll see all errors inline!**

### **2. Open Problems Panel**

- Press `Ctrl+Shift+M` to open Problems panel
- This shows all errors across your workspace
- Click any error to jump to the file

### **3. Quick TypeScript Error Check**

```bash
# Run this to see all TypeScript errors at once
pnpm exec tsc --noEmit --pretty
```

### **4. ESLint Auto-Fix**

```bash
# Fix auto-fixable errors
pnpm exec eslint . --ext .ts,.tsx,.js,.jsx --fix
```

## 🔧 **VS Code Settings to Enable**

Press `Ctrl+,` to open settings, then add these:

```json
{
  "errorLens.enabled": true,
  "errorLens.messageEnabled": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit",
    "source.organizeImports": "explicit"
  },
  "editor.formatOnSave": true,
  "typescript.preferences.includePackageJsonAutoImports": "on",
  "typescript.suggest.autoImports": true
}
```

## 🚀 **Efficient Debugging Workflow**

### **Step 1: Quick Error Overview**

```bash
# See all TypeScript errors
pnpm exec tsc --noEmit --pretty

# See all ESLint errors
pnpm exec eslint . --ext .ts,.tsx,.js,.jsx
```

### **Step 2: Fix by Package**

```bash
# Fix one package at a time
pnpm --filter @aibos/runtime-protection build
pnpm --filter @aibos/monetization build
pnpm --filter @aibos/cli build
```

### **Step 3: Validate with Integration Test**

```bash
# Run after each fix
npx tsx simple-integration-test.ts
```

## 🎯 **VS Code Shortcuts for Debugging**

| Shortcut       | Action                               |
| -------------- | ------------------------------------ |
| `Ctrl+Shift+M` | **Problems Panel** (Most Important!) |
| `F8`           | Next Error                           |
| `Shift+F8`     | Previous Error                       |
| `Ctrl+Shift+P` | Command Palette                      |
| `Ctrl+Shift+O` | Go to Symbol                         |
| `F12`          | Go to Definition                     |
| `Alt+F12`      | Peek Definition                      |

## 🔍 **Common Error Patterns & Quick Fixes**

### **1. Type Re-export Errors**

```typescript
// ❌ Wrong
export { MyType } from './types';

// ✅ Correct
export type { MyType } from './types';
```

### **2. Missing Logger Dependency**

```typescript
// ❌ Remove this
import { Logger } from '@aibos/logger';

// ✅ Replace with console or remove
console.log('message');
```

### **3. Unused Imports**

```typescript
// ❌ Remove unused imports
import { z } from 'zod'; // Remove if not used

// ✅ Keep only what you use
import { MyType } from './types';
```

### **4. Type Assertion Issues**

```typescript
// ❌ Avoid 'as any'
const data = response.json() as any;

// ✅ Use proper validation
const data = MySchema.parse(await response.json());
```

## 📊 **Debugging Progress Tracker**

### **Working Packages** ✅

- `@aibos/types`
- `@aibos/audit-logger`
- `@aibos/security-context`
- `@aibos/state-bus`
- `@aibos/version-checker`

### **Need Fixing** 🔧

- `@aibos/runtime-protection`
- `@aibos/monetization`
- `@aibos/cli`
- `@aibos/ai-governance`
- `@aibos/frontend-app`
- `@aibos/backend-api`

## 🚀 **Pro Tips**

1. **Use Error Lens** - See errors inline without hovering
2. **Check Problems Panel** - Centralized view of all errors
3. **Fix One Package at a Time** - Don't try to fix everything at once
4. **Run Integration Tests** - Validate fixes work
5. **Use Auto-fix** - Let ESLint and Prettier fix issues automatically
6. **Commit Working Changes** - Save progress frequently

## 🎯 **Quick Commands Reference**

```bash
# Check all TypeScript errors
pnpm exec tsc --noEmit --pretty

# Fix ESLint errors automatically
pnpm exec eslint . --ext .ts,.tsx,.js,.jsx --fix

# Build specific package
pnpm --filter @aibos/[package-name] build

# Run integration test
npx tsx simple-integration-test.ts

# Check for unused dependencies
pnpm exec depcheck

# Format all files
pnpm exec prettier --write .
```

## 🎉 **You're Ready!**

With Error Lens enabled and these commands, you can efficiently debug and fix
all the errors in your AI-BOS workspace. The key is to:

1. **Use Error Lens** to see errors inline
2. **Use Problems Panel** for overview
3. **Fix packages one by one**
4. **Test frequently** with integration tests

**Happy debugging!** 🚀
