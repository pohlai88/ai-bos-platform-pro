import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

/**
 * Security Headers Middleware
 * Implements comprehensive security headers for the AI-BOS API
 */
export function securityHeaders(request: NextRequest): NextResponse {
  const _response = NextResponse.next();

  // Content Security Policy
  _response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https:; frame-ancestors 'none';"
  );

  // XSS Protection
  _response.headers.set('X-XSS-Protection', '1; mode=block');

  // Content Type Options
  _response.headers.set('X-Content-Type-Options', 'nosniff');

  // Frame Options
  _response.headers.set('X-Frame-Options', 'DENY');

  // Referrer Policy
  _response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Permissions Policy
  _response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()'
  );

  // Strict Transport Security (for HTTPS)
  if (process.env['NODE_ENV'] === 'production') {
    _response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload'
    );
  }

  // Cache Control for API responses
  if (request.nextUrl.pathname.startsWith('/api/')) {
    _response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    _response.headers.set('Pragma', 'no-cache');
    _response.headers.set('Expires', '0');
  }

  return _response;
}

/**
 * CORS Middleware
 * Handles Cross-Origin Resource Sharing
 */
export function corsMiddleware(request: NextRequest): NextResponse {

  const _response = NextResponse.next();

  const _allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'https://app.aibos.com',
    'https://admin.aibos.com',
  ];

  const _origin = request.headers.get('_origin');

  if (_origin && _allowedOrigins.includes(_origin)) {
    _response.headers.set('Access-Control-Allow-Origin', _origin);
  }

  _response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  _response.headers.set(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With'
  );
  _response.headers.set('Access-Control-Allow-Credentials', 'true');
  _response.headers.set('Access-Control-Max-Age', '86400');

  return response;
}

/**
 * Request Validation Middleware
 * Validates incoming requests for security
 */
export function requestValidation(request: NextRequest): NextResponse | null {
  // Block requests with suspicious headers

  const _suspiciousHeaders = ['x-forwarded-for', 'x-real-ip', 'x-forwarded-proto'];
  for (const header of _suspiciousHeaders) {
    if (request.headers.get(header)) {
      return NextResponse.json({ error: 'Suspicious request headers detected' }, { status: 400 });
    }
  }

  // Validate content type for POST/PUT requests
  if (['POST', 'PUT', 'PATCH'].includes(request.method)) {
    const _contentType = request.headers.get('content-type');
    if (!_contentType?.includes('application/json')) {
      return NextResponse.json(
        { error: 'Invalid content type. Expected application/json' },
        { status: 400 }
      );
    }
  }

  return null;
}

/**
 * Security Middleware Chain
 * Combines all security measures
 */
export function securityMiddleware(request: NextRequest): NextResponse {
  // Apply request validation first
  const _validationResult = requestValidation(request);
  if (_validationResult) {
    return _validationResult;
  }

  // Apply CORS
  let _response = corsMiddleware(request);

  // Apply security headers
  _response = securityHeaders(request);

  return _response;
}



export {};
