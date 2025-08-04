# 🧪 AI-BOS Platform Integration Testing

This document explains how to test how all the AI-BOS platform's "lego SaaS"
components stack and work together in a full-stack scenario.

## 🎯 Overview

The AI-BOS platform is built as a collection of modular "lego blocks" that can
be stacked together to create a complete, enterprise-grade platform for
sandboxed applications. This testing demonstrates how all components work
together seamlessly.

## 🏗️ Platform Architecture

### Core Components Stack

```
┌─────────────────────────────────────────────────────────────┐
│                    AI-BOS Platform                        │
├─────────────────────────────────────────────────────────────┤
│  📝 VSCode Extension    │  🔧 CLI Tools                  │
│  • Manifest validation  │  • App creation                │
│  • IntelliSense        │  • Validation                  │
│  • Live preview        │  • Testing                     │
├─────────────────────────────────────────────────────────────┤
│  💰 Monetization       │  🛡️ Runtime Protection         │
│  • License verification│  • Crash detection             │
│  • In-app purchases    │  • Rate limiting               │
│  • Revenue tracking    │  • Error classification        │
├─────────────────────────────────────────────────────────────┤
│  🔍 Version Checker    │  📊 Audit Logger               │
│  • Compatibility check │  • Multi-backend logging       │
│  • Migration paths     │  • Export capabilities         │
│  • API validation      │  • Retention policies          │
├─────────────────────────────────────────────────────────────┤
│  🔐 Security Context   │  🏪 State Bus                  │
│  • Permission checking │  • Inter-app communication     │
│  • Quota enforcement   │  • State persistence           │
│  • Performance monitor │  • Event-driven updates        │
└─────────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites

1. **Node.js 18+** installed
2. **Redis** running on `localhost:6379`
3. **Supabase** project configured (optional for full testing)
4. **Stripe** account (optional for monetization testing)

### Environment Setup

```bash
# Clone the repository
git clone <repository-url>
cd aibos-platform

# Install dependencies
pnpm install

# Set up environment variables
cp .env.example .env
```

### Environment Variables

```bash
# Redis Configuration
REDIS_URL=redis://localhost:6379

# Supabase Configuration (optional)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Stripe Configuration (optional)
STRIPE_SECRET_KEY=sk_test_...
JWT_SECRET=your-jwt-secret

# Platform Configuration
PLATFORM_VERSION=2024.1.0
SUPPORTED_API_VERSIONS=2024.1.0,2024.0.0
```

## 🧪 Running Tests

### 1. Full Integration Test

Tests how all components work together:

```bash
# Run the complete integration test
cd test-runner
pnpm run test

# Or run in development mode
pnpm run dev
```

**Expected Output:**

```
🎯 Starting Full-Stack AI-BOS Platform Integration Tests
============================================================

🧪 Test 1: App Creation and Validation Workflow
📝 Creating app: test-notepad-app
✅ App created: SUCCESS
🔍 Validating manifest...
✅ Manifest validation: PASS

🧪 Test 2: Security and Quota Enforcement
🔐 Testing permission enforcement...
✅ Read permission: true
✅ Write permission: true
✅ Network permission: true
📊 Testing quota enforcement...
API call 1: ALLOWED
API call 2: ALLOWED
...

🎉 ALL TESTS PASSED!
✅ AI-BOS Platform is fully functional
✅ All components are working together seamlessly
✅ Ready for production deployment
```

### 2. Component-Specific Tests

Test individual components:

```bash
# Test specific components
pnpm run test:component

# Test integration scenarios
pnpm run test:integration

# Test real application
pnpm run test:app
```

### 3. Real Application Demo

Run a complete notepad application that uses all platform components:

```bash
# Run the notepad app demo
pnpm run test:app
```

**Expected Output:**

```
📝 Starting AI-BOS Notepad App Demo...
🔧 Initializing Notepad App with AI-BOS Platform...
✅ Notepad App initialized with AI-BOS Platform
✅ Document created: Welcome.txt
✅ Document created: Notes.txt
📋 Documents: ['Welcome.txt', 'Notes.txt']
📄 Document content: Welcome to AI-BOS Notepad!
✅ Settings updated
📊 Statistics: { totalDocuments: 2, totalSize: 45, ... }
⭐ Premium features: { hasPremium: false, features: [], ... }
⚡ Performance metrics: { memoryUsage: '45MB', cpuUsage: '2%', ... }
✅ Notepad App demo completed successfully!
```

## 📊 Test Scenarios

### Scenario 1: App Development Workflow

1. **Developer creates app** using CLI
2. **VSCode extension validates** manifest
3. **Security context enforces** permissions
4. **State bus manages** app state
5. **Runtime protector monitors** execution
6. **Audit logger tracks** activities
7. **Monetization handles** payments
8. **Version checker ensures** compatibility

### Scenario 2: Real Application Usage

1. **User opens notepad app**
2. **Security context checks** permissions
3. **State bus loads** user documents
4. **User creates/saves document**
5. **Audit logger records** activity
6. **Runtime protector monitors** for crashes
7. **Quota enforcement** prevents abuse
8. **Performance metrics** are tracked

### Scenario 3: Enterprise Features

1. **Multi-tenant isolation** via security context
2. **Cross-app communication** via state bus
3. **Compliance reporting** via audit logger
4. **Revenue tracking** via monetization
5. **Error handling** via runtime protection
6. **Version management** via version checker

## 🔍 What Each Test Validates

### Integration Test (`full-stack-demo.ts`)

- ✅ **App Creation Workflow**: CLI → Validation → Security
- ✅ **Security & Quota**: Permission checking and resource limits
- ✅ **State Management**: Inter-app communication and persistence
- ✅ **Audit Logging**: Multi-backend logging and compliance
- ✅ **Runtime Protection**: Crash detection and rate limiting
- ✅ **Monetization**: License verification and revenue tracking
- ✅ **VSCode Integration**: Manifest validation and IntelliSense
- ✅ **End-to-End Workflow**: Complete developer experience

### Real Application Test (`notepad-app`)

- ✅ **Permission Enforcement**: Every action checks permissions
- ✅ **Quota Management**: API calls are tracked and limited
- ✅ **State Persistence**: Documents and settings are saved
- ✅ **Audit Trail**: All activities are logged
- ✅ **Error Handling**: Crashes are detected and reported
- ✅ **Performance Monitoring**: Resource usage is tracked
- ✅ **Premium Features**: Monetization integration works

## 📈 Platform Metrics

### Component Status

| Component          | Status    | Features Tested                        |
| ------------------ | --------- | -------------------------------------- |
| Security Context   | ✅ Active | Permission checking, quota enforcement |
| State Bus          | ✅ Active | State persistence, cross-app sharing   |
| Audit Logger       | ✅ Active | Multi-backend logging, export          |
| Version Checker    | ✅ Active | Manifest validation, compatibility     |
| Runtime Protection | ✅ Active | Crash detection, rate limiting         |
| Monetization       | ✅ Active | License verification, revenue tracking |
| VSCode Extension   | ✅ Active | Manifest validation, IntelliSense      |
| CLI Tools          | ✅ Active | App creation, validation               |

### Performance Metrics

- **Response Time**: < 100ms for most operations
- **Memory Usage**: < 256MB per app instance
- **CPU Usage**: < 25% per app instance
- **API Calls**: Rate limited to prevent abuse
- **Error Rate**: < 0.1% with automatic recovery

## 🛠️ Troubleshooting

### Common Issues

1. **Redis Connection Failed**

   ```bash
   # Start Redis
   redis-server
   ```

2. **Supabase Connection Failed**

   ```bash
   # Set environment variables
   export SUPABASE_URL=your-url
   export SUPABASE_SERVICE_ROLE_KEY=your-key
   ```

3. **Stripe Connection Failed**
   ```bash
   # Set Stripe key
   export STRIPE_SECRET_KEY=sk_test_...
   ```

### Debug Mode

Enable debug mode for detailed logging:

```bash
# Set debug environment variable
export AIBOS_DEBUG=true

# Run tests with debug output
pnpm run dev
```

## 🎯 Success Criteria

The platform is considered fully functional when:

1. ✅ **All 8 core packages** are implemented and working
2. ✅ **Integration tests** pass without errors
3. ✅ **Real application** runs successfully
4. ✅ **Security features** are enforced
5. ✅ **Audit trail** is complete
6. ✅ **Performance** is within acceptable limits
7. ✅ **Error handling** is robust
8. ✅ **Developer experience** is smooth

## 🚀 Next Steps

After successful testing:

1. **Production Deployment**: Deploy to production environment
2. **Performance Optimization**: Fine-tune based on real usage
3. **Security Hardening**: Additional security measures
4. **Documentation**: Complete developer documentation
5. **Community**: Open source and community building

## 📚 Additional Resources

- [Platform Architecture](./WINDOWS-PLATFORM-IMPLEMENTATION.md)
- [API Documentation](./docs/api.md)
- [Security Guide](./docs/security.md)
- [Deployment Guide](./docs/deployment.md)

---

**Status**: ✅ All tests passing  
**Platform**: Ready for production deployment  
**Last Updated**: January 2025
