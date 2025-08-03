# 🚀 ai-bos-platform-pro - Fresh Deployment Guide

## **🎯 Overview**

This guide will help you deploy ai-bos-platform-pro to completely new platforms with a fresh start.

---

## **📋 Prerequisites**

- [ ] GitHub account
- [ ] Vercel account
- [ ] Railway account
- [ ] Supabase account (existing or new)
- [ ] Node.js and pnpm installed

---

## **🚀 Step-by-Step Deployment**

### **1. GitHub Repository Setup**

```bash
# Run the GitHub setup script
node scripts/setup-github-ai-bos-platform-pro.js

# Create new repository on GitHub
# Go to: https://github.com/new
# Repository name: ai-bos-platform-pro
# Description: AI-BOS Platform - Manifest-Driven UI SaaS Platform
# Make it private or public as needed

# Connect local repository to GitHub
git remote add origin https://github.com/YOUR_USERNAME/ai-bos-platform-pro.git
git push -u origin main
```

### **2. Vercel Frontend Deployment**

```bash
# Install Vercel CLI (if not installed)
npm i -g vercel

# Login to Vercel
vercel login

# Deploy to Vercel
pnpm deploy:ai-bos-platform-pro:vercel

# Or manually:
cd apps/frontend
vercel --yes
vercel --prod
```

### **3. Railway Backend Deployment**

```bash
# Install Railway CLI (if not installed)
npm i -g @railway/cli

# Login to Railway
railway login

# Deploy to Railway
pnpm deploy:ai-bos-platform-pro:railway

# Or manually:
cd apps/backend
railway init
railway up
```

### **4. Environment Variables Setup**

#### **Vercel Environment Variables**
Copy from `.env.vercel.ai-bos-platform-pro` to Vercel dashboard:
- Go to your Vercel project settings
- Navigate to Environment Variables
- Add all variables from the file

#### **Railway Environment Variables**
Copy from `.env.railway.ai-bos-platform-pro` to Railway dashboard:
- Go to your Railway project settings
- Navigate to Variables
- Add all variables from the file

### **5. Ollama AI Hosting (Optional)**

```bash
# Create new Ollama Railway project
cd ollama-railway
railway init --name ai-bos-platform-pro-ollama
railway up

# Update environment variables with new Ollama URL
# Copy the new Railway URL to your environment files
```

---

## **🔧 Configuration Files**

### **Environment Files**
- `.env.vercel.ai-bos-platform-pro` - Vercel frontend environment
- `.env.railway.ai-bos-platform-pro` - Railway backend environment

### **Deployment Scripts**
- `scripts/deploy-ai-bos-platform-pro.js` - Main deployment script
- `scripts/setup-github-ai-bos-platform-pro.js` - GitHub setup script

### **Package.json Scripts**
- `pnpm deploy:ai-bos-platform-pro:vercel` - Deploy to Vercel
- `pnpm deploy:ai-bos-platform-pro:railway` - Deploy to Railway
- `pnpm deploy:ai-bos-platform-pro:all` - Deploy to both

---

## **✅ Verification Checklist**

- [ ] GitHub repository created and connected
- [ ] Vercel frontend deployed and accessible
- [ ] Railway backend deployed and accessible
- [ ] Environment variables configured
- [ ] Database connection working
- [ ] AI integration working (if applicable)
- [ ] All features tested and working

---

## **🔗 Useful Links**

- **GitHub Repository**: https://github.com/YOUR_USERNAME/ai-bos-platform-pro
- **Vercel Dashboard**: https://vercel.com/dashboard
- **Railway Dashboard**: https://railway.app/dashboard
- **Supabase Dashboard**: https://supabase.com/dashboard

---

## **🚨 Troubleshooting**

### **Common Issues**

1. **Environment Variables Not Set**
   - Ensure all variables are copied to platform dashboards
   - Check for typos in variable names

2. **Database Connection Issues**
   - Verify Supabase credentials
   - Check network connectivity

3. **Deployment Failures**
   - Check build logs for errors
   - Verify Node.js version compatibility
   - Ensure all dependencies are installed

### **Support**

If you encounter issues:
1. Check the platform-specific logs
2. Verify all prerequisites are met
3. Ensure environment variables are correctly set

---

**📅 Created**: December 2024  
**🎯 Project**: ai-bos-platform-pro  
**🚀 Status**: Ready for Deployment
