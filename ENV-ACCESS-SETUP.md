# 🔧 **Environment File Access Setup**

## **📋 Overview**

This document explains the temporary configuration changes made to allow Cursor
to view and edit `.env` files for easy reference during development.

---

## **✅ Changes Made**

### **1. Cursor Configuration (`.cursorrules`)**

Created a `.cursorrules` file in the project root with the following
configuration:

```yaml
# Temporarily allow .env file access for development reference
- Environment files (.env*, .env.local, .env.template) - TEMPORARILY ALLOWED
- All source code files (.ts, .tsx, .js, .jsx, .json, .md)
- Configuration files (.config.js, .config.ts, turbo.json, package.json)
- Documentation files (.md, .txt)
- Test files (.test.ts, .test.tsx, .spec.ts)
```

### **2. Cursor Ignore Override (`.cursorignore`)**

Created a `.cursorignore` file to override `.gitignore` and explicitly allow
`.env` files:

```yaml
# Override .gitignore to allow .env files for development reference
!.env*
!.env.local
!.env.development
!.env.production
!.env.staging
!.env.template
!.env.example
!.env.validation.json
```

### **3. Environment Manager Script (`scripts/env-manager.js`)**

Created a development tool to easily view and manage environment files:

**Features:**

- List all available `.env` files
- View content of specific files
- View all files at once
- Color-coded console output
- Security warnings

**Commands:**

```bash
# List all environment files
pnpm env:list

# View specific file content
pnpm env:view .env.local

# View all files content
pnpm env:all

# Show help
pnpm env:help
```

### **4. Package.json Scripts**

Added convenient npm scripts for environment management:

```json
{
  "env:list": "node scripts/env-manager.js list",
  "env:view": "node scripts/env-manager.js view",
  "env:all": "node scripts/env-manager.js all",
  "env:help": "node scripts/env-manager.js help"
}
```

---

## **📁 Available Environment Files**

Based on the current project structure, the following `.env` files are
available:

### **Root Level Files:**

1. `.env.example` - Example environment configuration
2. `.env.local` - Local development environment
3. `.env.production` - Production environment
4. `.env.staging` - Staging environment
5. `.env.template` - Environment template
6. `.env.validation.json` - Validation configuration

### **App-Specific Files:**

7. `apps/frontend/.env.local` - Frontend app environment
8. `apps/backend/.env.local` - Backend app environment

---

## **🔍 Usage Examples**

### **Quick Reference Commands:**

```bash
# List all environment files
pnpm env:list

# View local environment
pnpm env:view .env.local

# View frontend environment
pnpm env:view apps/frontend/.env.local

# View backend environment
pnpm env:view apps/backend/.env.local

# View all files (for comprehensive reference)
pnpm env:all
```

### **Direct File Access:**

With the `.cursorrules` configuration, you can now:

- Open any `.env` file directly in Cursor
- Edit environment variables for development
- Reference configuration values
- Compare different environment setups

---

## **⚠️ Security Considerations**

### **Temporary Access Only:**

- This configuration is **temporary** for development reference
- Environment files contain sensitive information (API keys, secrets)
- **Never commit actual `.env` files** to version control

### **Best Practices:**

- Use `.env.example` and `.env.template` for reference
- Keep actual secrets in `.env.local` (gitignored)
- Use the environment manager script for safe viewing
- Remove or restrict access after development phase

### **Security Warnings:**

The environment manager script includes security warnings:

```
⚠️  SECURITY WARNING:
This tool provides access to environment files for development reference only.
Environment files may contain sensitive information like API keys and secrets.
Never commit actual .env files to version control.
```

---

## **🔄 Reverting Changes**

When you're done with development reference, you can:

### **1. Remove .cursorrules:**

```bash
rm .cursorrules
```

### **2. Remove .cursorignore:**

```bash
rm .cursorignore
```

### **3. Remove Environment Manager:**

```bash
rm scripts/env-manager.js
```

### **4. Remove Package Scripts:**

Remove the `env:*` scripts from `package.json`

---

## **📊 Benefits**

### **Development Efficiency:**

- ✅ Quick access to environment configurations
- ✅ Easy reference of API endpoints and settings
- ✅ Simplified environment management
- ✅ Color-coded file viewing

### **Project Organization:**

- ✅ Centralized environment file management
- ✅ Clear separation of environment types
- ✅ Template-based configuration
- ✅ Validation support

### **Security:**

- ✅ Temporary access only
- ✅ Clear security warnings
- ✅ Safe viewing tools
- ✅ No accidental commits

---

## **🎯 Next Steps**

1. **Use the environment manager** for quick reference
2. **Open .env files directly** in Cursor when needed
3. **Reference configuration values** during development
4. **Remove access** when development phase is complete

---

**📅 Created**: December 2024  
**🎯 Purpose**: Development environment configuration reference  
**⚠️ Security**: Temporary access for development only  
**🔄 Status**: Active for development phase
