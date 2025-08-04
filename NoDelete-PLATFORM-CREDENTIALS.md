# 🔐 **AI-BOS Platform Credentials**

## **⚠️ SECURITY WARNING**

This file contains sensitive credentials. Never commit this file to version
control. Add this file to `.gitignore` to prevent accidental commits.

---

## **🚀 Platform Credentials**

### **Vercel (Frontend)**

- **Project ID**: `prj_wgWbK4ss71d10NY1Ap8pGI8TC01c`
- **Access Token**: `dAGR5WSkPd7wsblgTyLgYP1C`
- **URL**: https://aibos-saas-windows-1.vercel.app

### **Railway (Backend)**

- **Project ID**:
  `bc314f91-bc314f91-0d43-48d0-8451-9360231a4ca10d43-48d0-8451-9360231a4ca1`
- **Access Token**: `d9bbbf9b-92fd-4e10-b678-9e4b18887fdb`
- **URL**: https://aibos-railay-1-production.up.railway.app

### **Supabase (Database)**

- **Project ID**: `xyzeoeukvcmlelqnxeoh`
- **URL**: https://xyzeoeukvcmlelqnxeoh.supabase.co
- **Database URL**:
  `postgresql://postgres:Weepohlai88!@db.xyzeoeukvcmlelqnxeoh.supabase.co:5432/postgres`

---

## **🔐 Generated Production Secrets**

### **JWT & Encryption Keys**

```bash
JWT_SECRET=73030dcf8acb567d8813cb8e6ec5e765b425df1ec89a5af7f63823c991748b485e04668b7cf94d758524e5845225a547c0a11d5bf276c442d0af1d21b238d5a7
ENCRYPTION_KEY=6f28b42d70cba722fb5df0999d9ab67823333bf978ac3a5dc8f300eb7a313319
API_KEY=658PwNPov82K/OfVXWdBHYs0waUXn365JfRfd63EwJE=
SESSION_SECRET=JqLFKzJknOORtnf84NY7W3ymDsVeB2/pxRIGfqyZFGA=
CSRF_SECRET=LKqcEZUsmlDE/SadlPCl7xXF9VyfT5k28XRgnPeIbk8=
```

---

## **🤖 AI Configuration (Ollama)**

### **Ollama Setup**

- **Provider**: Ollama (Hosted on Railway)
- **Model**: llama2
- **Base URL**: http://localhost:11434 (for local development)
- **Production URL**: https://ai-bos-ollama-production.up.railway.app (for
  production)
- **Status**: ✅ Deployed and Ready

### **Environment Variables**

```bash
# Frontend (Vercel)
NEXT_PUBLIC_AI_PROVIDER=ollama
NEXT_PUBLIC_AI_MODEL=llama2
NEXT_PUBLIC_OLLAMA_BASE_URL=https://ai-bos-ollama-production.up.railway.app

# Backend (Railway)
AI_PROVIDER=ollama
AI_MODEL=llama2
OLLAMA_BASE_URL=https://ai-bos-ollama-production.up.railway.app
USE_LOCAL_MODEL=true
```

---

## **📊 Monitoring & Analytics**

### **Sentry (Error Tracking)**

- **Purpose**: Track application errors and performance
- **Project Name**: aibos
- **Project ID**: 4509778125258752
- **Security Token**: c90c43da701d11f0b8fa1ab30d3e5ef1
- **Frontend DSN**:
  https://1b5ee64cf036bfdf066025c06fdbfb7d@o4509778117656576.ingest.us.sentry.io/4509778125258752
- **Backend DSN**:
  https://66d4fb2602f6edb5e73d9b4e428fc0e1@o4509778117656576.ingest.us.sentry.io/4509778125258752
- **Status**: ✅ Configured

### **Analytics (Optional)**

- **Google Analytics**: For user behavior tracking
- **Vercel Analytics**: Built-in with Vercel
- **Custom Analytics**: For specific metrics

---

## **🔧 Deployment Commands**

### **Environment Setup**

```bash
# Generate secrets
pnpm secrets:generate

# Validate deployment
pnpm deploy:validate

# Build applications
pnpm deploy:build vercel
pnpm deploy:build railway

# Deploy applications
pnpm deploy:deploy vercel
pnpm deploy:deploy railway
```

### **Platform CLI Setup**

```bash
# Vercel CLI
npm i -g vercel
vercel login

# Railway CLI
npm i -g @railway/cli
railway login
```

---

## **📋 Environment Variable Checklist**

### **Vercel Environment Variables**

- [x] `NEXT_PUBLIC_SUPABASE_URL`
- [x] `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [x] `NEXT_PUBLIC_BACKEND_URL`
- [x] `NEXT_PUBLIC_ENVIRONMENT`
- [x] `NEXT_PUBLIC_AI_PROVIDER`
- [x] `NEXT_PUBLIC_AI_MODEL`
- [x] `NEXT_PUBLIC_OLLAMA_BASE_URL`
- [x] `NEXT_PUBLIC_SENTRY_DSN`
- [x] `NEXT_PUBLIC_SENTRY_PROJECT_ID`
- [x] `NEXT_PUBLIC_SENTRY_PROJECT_NAME`
- [ ] `NEXT_PUBLIC_ANALYTICS_ID` (if using analytics)

### **Railway Environment Variables**

- [x] `SUPABASE_URL`
- [x] `SUPABASE_SERVICE_ROLE_KEY`
- [x] `DATABASE_URL`
- [x] `JWT_SECRET`
- [x] `AI_PROVIDER`
- [x] `AI_MODEL`
- [x] `OLLAMA_BASE_URL`
- [x] `SENTRY_DSN`
- [x] `SENTRY_PROJECT_ID`
- [x] `SENTRY_PROJECT_NAME`
- [x] `SENTRY_ENVIRONMENT`

### **Supabase Environment Variables**

- [x] `SUPABASE_PROJECT_ID`
- [x] `SUPABASE_URL`
- [x] `SUPABASE_ANON_KEY`
- [x] `SUPABASE_SERVICE_ROLE_KEY`
- [x] `DATABASE_URL`

---

## **🚨 Security Best Practices**

1. **Never commit credentials to version control**
2. **Use environment variables for all secrets**
3. **Rotate secrets regularly (every 90 days)**
4. **Use least-privilege access for platform tokens**
5. **Monitor for unauthorized access**
6. **Backup credentials securely**

---

## **📞 Support & Troubleshooting**

### **Platform Support**

- **Vercel**: [vercel.com/support](https://vercel.com/support)
- **Railway**: [railway.app/support](https://railway.app/support)
- **Supabase**: [supabase.com/support](https://supabase.com/support)

### **Common Issues**

1. **Environment variable not set**: Check platform settings
2. **Build failures**: Check logs and dependencies
3. **Deployment errors**: Verify credentials and permissions
4. **Database connection**: Check connection strings and firewall

---

**📅 Created**: December 2024  
**🎯 Purpose**: Platform credentials documentation  
**🔒 Security**: Sensitive information - keep secure  
**⚠️ Note**: Never commit this file to version control
