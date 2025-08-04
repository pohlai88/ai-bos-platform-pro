# AI-BOS Deployment Guide

## Overview

This guide covers deploying the AI-BOS platform to various environments.

## Prerequisites

- Docker and Docker Compose
- Kubernetes cluster (for production)
- PostgreSQL database
- Node.js 18+ and pnpm

## Local Development

### Using Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Manual Setup

```bash
# Install dependencies
pnpm install

# Set up environment
cp .env.template .env.local
# Edit .env.local with your values

# Start development servers
pnpm dev
```

## Staging Deployment

### Environment Setup

```bash
# Copy staging environment
cp .env.template .env.staging
# Configure staging values
```

### Docker Deployment

```bash
# Build images
docker build -f docker/frontend/Dockerfile -t aibos-frontend:staging .
docker build -f docker/backend/Dockerfile -t aibos-backend:staging .

# Deploy with docker-compose
docker-compose -f docker-compose.staging.yml up -d
```

## Production Deployment

### Kubernetes Deployment

```bash
# Apply Kubernetes manifests
kubectl apply -f k8s/

# Check deployment status
kubectl get pods
kubectl get services
```

### Environment Configuration

```bash
# Set production environment
cp .env.template .env.production
# Configure production values

# Apply secrets
kubectl apply -f k8s/secrets.yaml
```

## CI/CD Pipeline

### GitHub Actions

The deployment pipeline is configured in `.github/workflows/deploy.yml`:

1. **Build**: Compile TypeScript and build Docker images
2. **Test**: Run unit and integration tests
3. **Deploy**: Deploy to staging/production based on branch

### Manual Deployment

```bash
# Build and deploy
pnpm build
pnpm deploy:staging  # or pnpm deploy:production
```

## Monitoring

### Health Checks

- Frontend: `http://localhost:3000/health`
- Backend: `http://localhost:3001/api/health`
- Admin Dashboard: `http://localhost:3002/health`

### Logs

```bash
# View application logs
kubectl logs -f deployment/aibos-backend
kubectl logs -f deployment/aibos-frontend

# View system logs
docker-compose logs -f
```

## Troubleshooting

### Common Issues

1. **Database Connection**: Check DATABASE_URL in environment
2. **Port Conflicts**: Ensure ports 3000, 3001, 3002 are available
3. **Memory Issues**: Increase Docker memory allocation

### Rollback

```bash
# Kubernetes rollback
kubectl rollout undo deployment/aibos-backend

# Docker rollback
docker-compose down
docker-compose up -d --force-recreate
```
