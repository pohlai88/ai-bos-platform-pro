# AI-BOS API Documentation

## Overview

This document describes the API endpoints for the AI-BOS platform.

## Base URL

- Development: `http://localhost:3001`
- Production: `https://api.aibos.com`

## Authentication

All API requests require a valid JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Endpoints

### Health Check

- `GET /api/health` - System health status
- `GET /api/health/metrics` - System metrics

### Authentication

- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/refresh` - Refresh token

### Manifests

- `GET /api/manifest/config` - Get manifest configuration
- `GET /api/manifest/health` - Manifest system health
- `GET /api/manifest/permissions` - Get permissions

### AI Services

- `POST /api/ai/ask` - Ask AI question
- `GET /api/ai/health` - AI service health
- `GET /api/ai/models` - Available AI models

### Database

- `GET /api/ai-database` - Database status
- `POST /api/documents` - Create document
- `GET /api/documents` - List documents

### Admin

- `GET /api/admin` - Admin dashboard
- `GET /api/admin/users` - List users

### Lifecycle

- `GET /api/lifecycle` - System lifecycle
- `GET /api/lineage` - Data lineage

## Response Format

All API responses follow this format:

```json
{
  "success": true,
  "data": {},
  "message": "Success",
  "timestamp": "2025-01-03T12:00:00Z"
}
```

## Error Handling

Errors return HTTP status codes and error details:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input",
    "details": {}
  }
}
```
