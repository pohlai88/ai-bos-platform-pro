# 🔍 **AI-BOS TypeScript Error Analysis Commands**

## 📊 **Error Analysis Strategy for Your 4000+ Errors**

### **1. Find Your Top Error Patterns**
```bash
# Analyze most common error codes
pnpm tsc --noEmit | grep -oP 'error TS\d+' | sort | uniq -c | sort -nr | head -10

# Expected output for your codebase:
#    156 error TS2339  # Property does not exist on type 'unknown'
#    142 error TS2551  # Property does not exist, did you mean...
#     89 error TS2307  # Cannot find module
#     67 error TS2322  # Type assignment errors
#     45 error TS2584  # Cannot find name 'document'
```

### **2. Find Files with Most Errors**
```bash
# Count errors per file
pnpm tsc --noEmit | grep -E '^[^/]' | cut -d: -f1 | sort | uniq -c | sort -nr | head -10

# Expected output:
#     45 apps/backend/src/app/api/manifest/dashboards/route.ts
#     38 apps/backend/src/app/api/manifest/templates/route.ts
#     32 apps/admin-dashboard/src/main.tsx
#     28 packages/shared-infrastructure/src/types/index.ts
```

### **3. Find Specific Error Types**
```bash
# Find all unknown type errors (your biggest issue)
pnpm tsc --noEmit | grep "TS2339" | head -20

# Find all import errors
pnpm tsc --noEmit | grep "TS2307" | head -20

# Find all property typo errors
pnpm tsc --noEmit | grep "TS2551" | head -20
```

### **4. Analyze Error Context**
```bash
# Get full error context for unknown type errors
pnpm tsc --noEmit | grep -A 2 -B 2 "TS2339" | head -30

# Get full error context for import errors
pnpm tsc --noEmit | grep -A 2 -B 2 "TS2307" | head -30
```

---

## 🎯 **Targeted Fixing Commands**

### **Fix by Error Type (Recommended Order)**

#### **1. Fix Unknown Type Errors (TS2339) - Your Biggest Issue**
```bash
# Find all files with unknown type errors
pnpm tsc --noEmit | grep "TS2339" | cut -d: -f1 | sort | uniq

# Expected files to fix:
# apps/backend/src/app/api/manifest/dashboards/route.ts
# apps/backend/src/app/api/manifest/templates/route.ts
# apps/backend/src/app/api/ai/ask/route.ts
```

#### **2. Fix Property Typo Errors (TS2551)**
```bash
# Find all property typo errors
pnpm tsc --noEmit | grep "TS2551" | cut -d: -f1 | sort | uniq

# Common fixes needed:
# - request.user?.role → request.user?.roles?.[0]
# - process.env['DATABSE_URL'] → process.env['DATABASE_URL']
```

#### **3. Fix Import Errors (TS2307)**
```bash
# Find all import errors
pnpm tsc --noEmit | grep "TS2307" | cut -d: -f1 | sort | uniq

# Common issues:
# - @ai-bos/ai-governor (missing package)
# - Relative import path issues
```

#### **4. Fix DOM Library Errors (TS2584)**
```bash
# Find all DOM-related errors
pnpm tsc --noEmit | grep "TS2584" | cut -d: -f1 | sort | uniq

# Fix: Add "dom" to lib in tsconfig.json
```

---

## 🛠 **Batch Fixing Commands**

### **1. Fix All Auto-Fixable Issues**
```bash
# Run ESLint auto-fix
pnpm exec eslint . --ext .ts,.tsx,.js,.jsx --fix

# Run Prettier
pnpm exec prettier --write "**/*.{ts,tsx,js,jsx,json,md}"

# Organize imports
pnpm exec tsc --noEmit --listFiles | xargs -I {} sh -c 'npx organize-imports-cli {}'
```

### **2. Check for Unused Dependencies**
```bash
# Find unused dependencies that might cause import errors
pnpm exec depcheck

# Find circular dependencies
pnpm exec madge --circular packages/
```

### **3. Validate Package.json Exports**
```bash
# Check if all packages have proper exports
find packages/ -name "package.json" -exec sh -c 'echo "=== $1 ==="; cat "$1" | jq ".exports // empty"' _ {} \;
```

---

## 📈 **Progress Tracking Commands**

### **1. Error Count Over Time**
```bash
# Save current error count
pnpm tsc --noEmit 2>&1 | wc -l > error-count-$(date +%Y%m%d-%H%M%S).txt

# Compare with previous count
echo "Previous: $(cat error-count-*.txt | tail -2 | head -1)"
echo "Current: $(cat error-count-*.txt | tail -1)"
```

### **2. Error Reduction Progress**
```bash
# Create error reduction script
cat > track-progress.sh << 'EOF'
#!/bin/bash
echo "=== Error Progress Report $(date) ==="
echo "Total errors: $(pnpm tsc --noEmit 2>&1 | wc -l)"
echo "TS2339 errors: $(pnpm tsc --noEmit 2>&1 | grep -c 'TS2339')"
echo "TS2551 errors: $(pnpm tsc --noEmit 2>&1 | grep -c 'TS2551')"
echo "TS2307 errors: $(pnpm tsc --noEmit 2>&1 | grep -c 'TS2307')"
echo "TS2322 errors: $(pnpm tsc --noEmit 2>&1 | grep -c 'TS2322')"
echo "TS2584 errors: $(pnpm tsc --noEmit 2>&1 | grep -c 'TS2584')"
EOF

chmod +x track-progress.sh
./track-progress.sh
```

---

## 🎯 **AI-BOS Specific Error Patterns**

### **Pattern 1: Unknown Type Validation (TS2339)**
```bash
# Find all instances of destructuring from unknown
pnpm tsc --noEmit | grep "TS2339" | grep -E "const \{.*\} ="

# Common pattern in your codebase:
# const { name, description, layout, components, permissions } = body;
```

**Solution:** Add Zod validation
```typescript
import { z } from 'zod';
const DashboardSchema = z.object({
  name: z.string(),
  description: z.string(),
  layout: z.any(),
  components: z.array(z.any()),
  permissions: z.array(z.string())
});
const validated = DashboardSchema.parse(body);
const { name, description, layout, components, permissions } = validated;
```

### **Pattern 2: Property Typo Errors (TS2551)**
```bash
# Find all property typo suggestions
pnpm tsc --noEmit | grep "TS2551" | grep -o "Did you mean '[^']*'"

# Common fixes:
# role → roles
# DATABSE_URL → DATABASE_URL
```

### **Pattern 3: Missing Module Errors (TS2307)**
```bash
# Find all missing module errors
pnpm tsc --noEmit | grep "TS2307" | grep -o "@[^']*"

# Common missing packages:
# @ai-bos/ai-governor
# @ai-bos/shared-infrastructure
```

---

## 🚀 **Efficient Fixing Workflow**

### **Step 1: Analyze (5 minutes)**
```bash
# Run error analysis
./track-progress.sh
pnpm tsc --noEmit | grep -oP 'error TS\d+' | sort | uniq -c | sort -nr | head -5
```

### **Step 2: Fix by Priority (30 minutes)**
1. **TS2339** - Add Zod validation to all API routes
2. **TS2551** - Fix property name typos
3. **TS2307** - Fix import paths and missing packages
4. **TS2584** - Add DOM library to tsconfig

### **Step 3: Validate (5 minutes)**
```bash
# Check progress
./track-progress.sh
pnpm tsc --noEmit | wc -l
```

---

## 💡 **Pro Tips for Efficient Error Fixing**

1. **Start with the most common errors** - TS2339 and TS2551
2. **Use Error Lens extension** - See errors while coding
3. **Fix in batches** - Don't fix one error at a time
4. **Use Cursor AI** - For complex type-safe fixes
5. **Validate frequently** - Check progress every 10-15 minutes

---

**🎯 With these commands, you can systematically reduce your 4000+ errors to zero!** 
