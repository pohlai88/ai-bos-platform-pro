# 🤖 **AI-BOS Ollama Hosting Guide**

## **🎯 Overview**

Since you have Ollama models downloaded locally, you need to host them for
production access. Here are the best options for hosting Ollama with your AI-BOS
platform.

---

## **🚀 Option 1: Railway (Recommended)**

### **Why Railway?**

- ✅ **Easy deployment** - One-click setup
- ✅ **Automatic scaling** - Handles traffic spikes
- ✅ **Cost-effective** - Pay for what you use
- ✅ **Built-in monitoring** - Track performance
- ✅ **Integrates well** - Works with your existing Railway backend

### **Setup Steps:**

1. **Generate Railway Configuration:**

   ```bash
   pnpm ollama:setup-railway
   ```

2. **Create Railway Project:**
   - Go to [railway.app](https://railway.app)
   - Create new project: "ai-bos-ollama"
   - Connect your GitHub repository
   - Set root directory to: `ollama-railway`

3. **Deploy:**
   - Railway will automatically detect the Dockerfile
   - Deploy and get your URL: `https://ai-bos-ollama-production.up.railway.app`

4. **Update Environment Variables:**

   ```bash
   # In Vercel
   NEXT_PUBLIC_OLLAMA_BASE_URL=https://ai-bos-ollama-production.up.railway.app

   # In Railway Backend
   OLLAMA_BASE_URL=https://ai-bos-ollama-production.up.railway.app
   ```

---

## **🔄 Option 2: DigitalOcean Droplet**

### **Cost:** ~$6/month

### **Setup:**

1. **Create Droplet:**
   - Ubuntu 22.04 LTS
   - Basic plan ($6/month)
   - Choose datacenter close to your users

2. **Install Ollama:**

   ```bash
   curl -fsSL https://ollama.ai/install.sh | sh
   ```

3. **Download Models:**

   ```bash
   ollama pull llama2
   ollama pull codellama
   ollama pull mistral
   ```

4. **Configure Firewall:**

   ```bash
   sudo ufw allow 11434
   sudo ufw enable
   ```

5. **Set up Domain (Optional):**
   - Point domain to droplet IP
   - Configure SSL with Let's Encrypt

---

## **☁️ Option 3: AWS EC2**

### **Cost:** ~$15-30/month

### **Setup:**

1. **Launch Instance:**
   - Amazon Linux 2 or Ubuntu
   - t3.medium (2 vCPU, 4GB RAM)
   - Configure security group to allow port 11434

2. **Install Ollama:**

   ```bash
   curl -fsSL https://ollama.ai/install.sh | sh
   ```

3. **Download Models:**

   ```bash
   ollama pull llama2
   ollama pull codellama
   ollama pull mistral
   ```

4. **Configure Security:**
   - Set up IAM roles
   - Configure security groups
   - Set up CloudWatch monitoring

---

## **🌐 Option 4: Google Cloud Run**

### **Cost:** Pay per request

### **Setup:**

1. **Create Container:**

   ```dockerfile
   FROM ollama/ollama:latest
   ENV OLLAMA_HOST=0.0.0.0
   EXPOSE 8080
   CMD ["ollama", "serve"]
   ```

2. **Deploy to Cloud Run:**

   ```bash
   gcloud run deploy ollama-service \
     --image gcr.io/PROJECT_ID/ollama \
     --platform managed \
     --allow-unauthenticated \
     --port 8080
   ```

3. **Configure Auto-scaling:**
   - Set minimum instances to 0
   - Configure maximum instances
   - Set up request timeout

---

## **🏠 Option 5: Local with Port Forwarding**

### **Cost:** Free (for development)

### **Setup:**

1. **Install ngrok:**

   ```bash
   npm install -g ngrok
   ```

2. **Start Ollama locally:**

   ```bash
   ollama serve
   ```

3. **Create tunnel:**

   ```bash
   ngrok http 11434
   ```

4. **Use ngrok URL:**
   - Get URL from ngrok (e.g., `https://abc123.ngrok.io`)
   - Update environment variables with this URL

---

## **📊 Comparison Table**

| Option               | Cost         | Setup      | Scalability | Reliability | Recommendation   |
| -------------------- | ------------ | ---------- | ----------- | ----------- | ---------------- |
| **Railway**          | $5-20/month  | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐  | ⭐⭐⭐⭐⭐  | **Best Choice**  |
| **DigitalOcean**     | $6/month     | ⭐⭐⭐⭐   | ⭐⭐⭐      | ⭐⭐⭐⭐    | Good Alternative |
| **AWS EC2**          | $15-30/month | ⭐⭐⭐     | ⭐⭐⭐⭐    | ⭐⭐⭐⭐⭐  | Enterprise       |
| **Google Cloud Run** | Pay per use  | ⭐⭐⭐     | ⭐⭐⭐⭐⭐  | ⭐⭐⭐⭐    | Serverless       |
| **Local + ngrok**    | Free         | ⭐⭐⭐⭐⭐ | ⭐          | ⭐⭐        | Development Only |

---

## **🔧 Quick Setup with Railway**

### **Step 1: Generate Configuration**

```bash
pnpm ollama:setup-railway
```

### **Step 2: Deploy to Railway**

1. Go to [railway.app](https://railway.app)
2. Create new project: "ai-bos-ollama"
3. Connect GitHub repository
4. Set root directory to: `ollama-railway`
5. Deploy

### **Step 3: Update Environment Variables**

```bash
# Copy these to your platform environment variables
NEXT_PUBLIC_OLLAMA_BASE_URL=https://your-ollama-railway-url
OLLAMA_BASE_URL=https://your-ollama-railway-url
```

### **Step 4: Test Connection**

```bash
# Test Ollama API
curl https://your-ollama-railway-url/api/tags
```

---

## **⚠️ Important Considerations**

### **Model Storage:**

- **Railway**: Models are downloaded on each deployment
- **VPS**: Models persist between restarts
- **Cloud Run**: Models need to be re-downloaded

### **Memory Requirements:**

- **llama2**: ~4GB RAM
- **codellama**: ~6GB RAM
- **mistral**: ~4GB RAM
- **Total**: ~14GB RAM recommended

### **Cost Optimization:**

- Start with smaller models
- Use model quantization
- Monitor usage and scale accordingly

---

## **🚀 Recommended Approach**

### **For Production:**

1. **Use Railway** for easy deployment and management
2. **Start with llama2** (smaller, faster)
3. **Add models gradually** based on usage
4. **Monitor costs** and performance

### **For Development:**

1. **Use local Ollama** with ngrok
2. **Test with smaller models** first
3. **Move to Railway** when ready for production

---

## **📞 Support**

### **Railway Support:**

- [Railway Documentation](https://docs.railway.app)
- [Railway Discord](https://discord.gg/railway)

### **Ollama Support:**

- [Ollama Documentation](https://ollama.ai/docs)
- [Ollama GitHub](https://github.com/ollama/ollama)

---

**🎯 Next Steps:**

1. Run `pnpm ollama:setup-railway`
2. Follow the Railway deployment steps
3. Update your environment variables
4. Test the connection
5. Deploy your AI-BOS platform

**Your AI-BOS platform will be production-ready with hosted Ollama!** 🚀
