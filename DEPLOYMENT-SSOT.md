# 🚀 **AI-BOS SSOT Deployment Strategy**

## **📋 Overview**

This document outlines the **Single Source of Truth (SSOT)** deployment strategy
for AI-BOS, standardizing deployments across Vercel (Frontend), Railway
(Backend), and Supabase (Database).

---

## **🎯 Deployment Architecture**

### **Current Setup:**

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Vercel        │    │   Railway       │    │   Supabase      │
│   Frontend      │    │   Backend       │    │   Database      │
│                 │    │                 │    │                 │
│ • Next.js App   │◄──►│ • Express API   │◄──►│ • PostgreSQL    │
│ • Static Assets │    │ • API Routes    │    │ • Auth Service  │
│ • Edge Functions│    │ • Middleware    │    │ • Storage       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### **Standardized Configuration:**

- **Frontend**: `apps/frontend/vercel.json`
- **Backend**: `apps/backend/railway.json`
- **Database**: Supabase dashboard configuration
- **Environment**: Platform-specific templates

---

## **📁 File Structure**

```
├── apps/
│   ├── frontend/
│   │   ├── vercel.json              # Vercel configuration
│   │   └── .env.local              # Local environment
│   └── backend/
│       ├── railway.json             # Railway configuration
│       └── .env.local              # Local environment
├── scripts/
│   ├── deploy.js                   # SSOT deployment script
│   ├── env-manager.js              # Environment management
│   └── test-env-access.js          # Environment testing
├── .env.vercel.template            # Vercel environment template
├── .env.railway.template           # Railway environment template
├── .env.supabase.template          # Supabase environment template
└── DEPLOYMENT-SSOT.md              # This documentation
```

---

## **🔧 Configuration Files**

### **1. Vercel Configuration (`apps/frontend/vercel.json`)**

```json
{
  "version": 2,
  "name": "ai-bos-frontend",
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/next"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "/"
    }
  ],
  "env": {
    "NODE_ENV": "production"
  },
  "functions": {
    "apps/frontend/src/app/api/**/*.ts": {
      "maxDuration": 30
    }
  }
}
```

### **2. Railway Configuration (`apps/backend/railway.json`)**

```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "NIXPACKS",
    "buildCommand": "cd ../.. && pnpm install && pnpm build --filter=@ai-bos/backend"
  },
  "deploy": {
    "startCommand": "cd ../.. && pnpm start --filter=@ai-bos/backend",
    "healthcheckPath": "/api/health",
    "healthcheckTimeout": 300
  }
}
```

---

## **🚀 Deployment Commands**

### **SSOT Deployment Script:**

```bash
# Validate deployment environment
pnpm deploy:validate

# Build specific target
pnpm deploy:build vercel
pnpm deploy:build railway

# Deploy specific target
pnpm deploy:deploy vercel
pnpm deploy:deploy railway

# Generate environment files
pnpm deploy:env vercel
pnpm deploy:env railway

# Check deployment status
pnpm deploy:status

# Get help
pnpm deploy:help
```

### **Direct Commands:**

```bash
# Frontend (Vercel)
cd apps/frontend
vercel --prod

# Backend (Railway)
cd apps/backend
railway up

# Database (Supabase)
supabase db push
```

---

## **🔐 Environment Variables**

### **Required for All Platforms:**

| Variable      | Frontend | Backend | Database | Description                      |
| ------------- | -------- | ------- | -------- | -------------------------------- |
| `NODE_ENV`    | ✅       | ✅      | ❌       | Environment (production/staging) |
| `APP_VERSION` | ✅       | ✅      | ❌       | Application version              |
| `APP_NAME`    | ✅       | ✅      | ❌       | Application name                 |

### **Frontend (Vercel) Specific:**

| Variable                        | Required | Description            |
| ------------------------------- | -------- | ---------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | ✅       | Supabase project URL   |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅       | Supabase anonymous key |
| `NEXT_PUBLIC_BACKEND_URL`       | ✅       | Railway backend URL    |
| `NEXT_PUBLIC_ENVIRONMENT`       | ✅       | Frontend environment   |

### **Backend (Railway) Specific:**

| Variable                    | Required | Description               |
| --------------------------- | -------- | ------------------------- |
| `SUPABASE_URL`              | ✅       | Supabase project URL      |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅       | Supabase service role key |
| `DATABASE_URL`              | ✅       | Supabase database URL     |
| `JWT_SECRET`                | ✅       | JWT signing secret        |
| `PORT`                      | ✅       | Server port (3001)        |

### **Database (Supabase) Specific:**

| Variable                | Required | Description         |
| ----------------------- | -------- | ------------------- |
| `SUPABASE_ACCESS_TOKEN` | ✅       | Supabase CLI token  |
| `SUPABASE_PROJECT_ID`   | ✅       | Supabase project ID |
| `SUPABASE_DB_PASSWORD`  | ✅       | Database password   |

---

## **📋 Deployment Checklist**

### **Pre-Deployment:**

- [ ] **Environment Validation**

  ```bash
  pnpm deploy:validate
  ```

- [ ] **Configuration Check**
  - [ ] Vercel configuration exists
  - [ ] Railway configuration exists
  - [ ] Environment templates exist

- [ ] **Code Quality**

  ```bash
  pnpm type-check:workspace
  pnpm lint:workspace
  pnpm test
  ```

- [ ] **Git Status**
  ```bash
  git status
  git add .
  git commit -m "Deploy: [description]"
  ```

### **Deployment Process:**

1. **Database First** (Supabase)

   ```bash
   pnpm deploy:deploy supabase
   ```

2. **Backend Second** (Railway)

   ```bash
   pnpm deploy:deploy railway
   ```

3. **Frontend Last** (Vercel)
   ```bash
   pnpm deploy:deploy vercel
   ```

### **Post-Deployment:**

- [ ] **Health Checks**
  - [ ] Frontend: `https://your-app.vercel.app`
  - [ ] Backend: `https://your-app.railway.app/api/health`
  - [ ] Database: Supabase dashboard

- [ ] **Environment Verification**

  ```bash
  pnpm deploy:status
  ```

- [ ] **Integration Testing**
  - [ ] Frontend → Backend communication
  - [ ] Backend → Database communication
  - [ ] Authentication flow

---

## **🔍 Missing Information for Deployment**

### **1. Platform-Specific Credentials:**

#### **Vercel:**

- [ ] Vercel project ID
- [ ] Vercel team ID (if applicable)
- [ ] Vercel access token

#### **Railway:**

- [ ] Railway project ID
- [ ] Railway access token
- [ ] Railway team ID (if applicable)

#### **Supabase:**

- [ ] Supabase project ID
- [ ] Supabase access token
- [ ] Database connection string
- [ ] Service role key

### **2. Environment Variables:**

#### **Production Secrets:**

- [ ] `JWT_SECRET` (generate secure random string)
- [ ] `ENCRYPTION_KEY` (generate secure random string)
- [ ] `OPENAI_API_KEY` (if using OpenAI)
- [ ] `SENTRY_DSN` (if using Sentry for monitoring)

#### **External Services:**

- [ ] Email service credentials (if applicable)
- [ ] Payment processor keys (if applicable)
- [ ] CDN configuration (if applicable)

### **3. Domain Configuration:**

#### **Custom Domains:**

- [ ] Frontend domain (e.g., `app.yourcompany.com`)
- [ ] Backend domain (e.g., `api.yourcompany.com`)
- [ ] SSL certificates
- [ ] DNS configuration

### **4. Monitoring & Analytics:**

#### **Observability:**

- [ ] Sentry DSN for error tracking
- [ ] Analytics service (Google Analytics, etc.)
- [ ] Log aggregation service
- [ ] Performance monitoring

### **5. Security Configuration:**

#### **Security Headers:**

- [ ] Content Security Policy (CSP)
- [ ] CORS configuration
- [ ] Rate limiting settings
- [ ] Security scanning tools

---

## **🚨 Troubleshooting**

### **Common Issues:**

#### **1. Environment Variable Mismatch**

```bash
# Check environment variables
pnpm env:list
pnpm env:view .env.local
```

#### **2. Build Failures**

```bash
# Validate build process
pnpm deploy:validate
pnpm deploy:build [target]
```

#### **3. Deployment Failures**

```bash
# Check deployment status
pnpm deploy:status

# Re-deploy specific target
pnpm deploy:deploy [target]
```

#### **4. Database Connection Issues**

```bash
# Test database connection
pnpm deploy:validate supabase
```

---

## **📈 Best Practices**

### **1. Environment Management:**

- Use environment templates for consistency
- Never commit secrets to version control
- Use platform-specific secret management

### **2. Deployment Order:**

- Database → Backend → Frontend
- Validate each step before proceeding
- Use health checks to confirm deployment

### **3. Monitoring:**

- Set up alerts for deployment failures
- Monitor application health
- Track performance metrics

### **4. Security:**

- Rotate secrets regularly
- Use least-privilege access
- Enable security scanning

---

## **🎯 Next Steps**

### **Immediate Actions:**

1. **Complete Missing Information:**
   - Gather all platform credentials
   - Set up environment variables
   - Configure custom domains

2. **Test Deployment Process:**

   ```bash
   pnpm deploy:validate
   pnpm deploy:build vercel
   pnpm deploy:build railway
   ```

3. **Set Up Monitoring:**
   - Configure Sentry for error tracking
   - Set up health check alerts
   - Enable performance monitoring

### **Future Enhancements:**

- [ ] Automated deployment pipeline
- [ ] Blue-green deployment strategy
- [ ] Multi-region deployment
- [ ] Disaster recovery plan

---

**📅 Created**: December 2024  
**🎯 Purpose**: SSOT deployment strategy  
**🔄 Status**: Ready for implementation  
**⚠️ Note**: Complete missing information before deployment
