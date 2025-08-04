/**
 * 📋 HEADER ACCESS HELPERS
 *
 * Safe header access for API routes
 * Prevents inline header access and null check issues
 */

import { NextRequestFromServer } from '../types/prevention/branded-types';

/**
 * Get authorization header safely
 * Returns token without 'Bearer ' prefix
 */
export function getAuthorizationHeader(req: NextRequestFromServer): string | null {
  const _auth = req.headers.get('authorization');
  if (!auth) return null;

  return auth.startsWith('Bearer ') ? auth.substring(7) : auth;
}

/**
 * Get content type header safely
 */
export function getContentType(req: NextRequestFromServer): string | null {
  return req.headers.get('content-type');
}

/**
 * Get user agent header safely
 */
export function getUserAgent(req: NextRequestFromServer): string | null {
  return req.headers.get('user-agent');
}

/**
 * Get origin header safely
 */
export function getOrigin(req: NextRequestFromServer): string | null {
  return req.headers.get('origin');
}

/**
 * Get referer header safely
 */
export function getReferer(req: NextRequestFromServer): string | null {
  return req.headers.get('referer');
}

/**
 * Check if request has specific header
 */
export function hasHeader(req: NextRequestFromServer, name: string): boolean {
  return req.headers.has(name);
}

/**
 * Get all headers as object
 */
export function getAllHeaders(req: NextRequestFromServer): Record<string, string> {
  return Object.fromEntries(req.headers.entries());
}

/**
 * Validate required headers
 */
export function validateRequiredHeaders(
  req: NextRequestFromServer,
  requiredHeaders: string[]
): { valid: boolean; missing: string[] } {
  const _missing = requiredHeaders.filter((header) => !req.headers.has(header));
  return {
    valid: missing.length === 0,
    missing,
  };
}
