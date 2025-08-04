#!/usr/bin/env node

/**
 * Script to update all API routes to use the new middleware functions
 */

import fs from 'fs';
import path from 'path';
// Logger removed - using console instead

const API_ROUTES_DIR = 'apps/backend/src/app/api';

// Function to update a single file
function updateApiRoute(filePath: string): void {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let updated = false;

    // Replace old imports with new ones
    if (
      content.includes('requireRole') ||
      content.includes('standardRateLimit') ||
      content.includes('aiRateLimit')
    ) {
      content = content.replace(
        /import.*requireRole.*from.*middleware\/auth['"];?\n?/g,
        "import { requireAdmin, requireUser } from '../../../middleware/auth';\n"
      );

      content = content.replace(
        /import.*standardRateLimit.*from.*middleware\/rateLimit['"];?\n?/g,
        "import { rateLimitMiddleware } from '../../../middleware/rateLimit';\n"
      );

      content = content.replace(
        /import.*aiRateLimit.*from.*middleware\/rateLimit['"];?\n?/g,
        "import { rateLimitMiddleware } from '../../../middleware/rateLimit';\n"
      );

      // Add new imports
      if (!content.includes('securityMiddleware')) {
        content = content.replace(
          /import.*NextRequest.*NextResponse.*from.*next\/server['"];?\n?/g,
          "import { NextRequest, NextResponse } from 'next/server';\n"
        );

        const importIndex = content.indexOf('import');
        if (importIndex !== -1) {
          const newImports = `import { securityMiddleware } from '../../../middleware/security';\nimport { withErrorHandling } from '../../../middleware/errorHandler';\n`;
          content = content.replace(
            /import.*NextRequest.*NextResponse.*from.*next\/server['"];?\n?/,
            `import { NextRequest, NextResponse } from 'next/server';\n${newImports}`
          );
        }
      }

      // Replace middleware chain
      content = content.replace(
        /const withMiddleware = \(handler: \(req: AuthenticatedRequest\) => Promise<NextResponse>\) => \{[\s\S]*?return cors\(standardRateLimit\(requireRole\('admin'\)\)\);\n\};/g,
        `const withMiddleware = (handler: (req: NextRequest) => Promise<NextResponse>) => {
    return withErrorHandling(async (request: NextRequest) => {
        // Apply security middleware
        const securityResponse = securityMiddleware(request);
        if (securityResponse) return securityResponse;

        // Apply rate limiting
        const rateLimitResponse = await rateLimitMiddleware(request);
        if (rateLimitResponse) return rateLimitResponse;

        // Apply authentication
        const authResponse = await requireAdmin()(request);
        if (authResponse) return authResponse;

        return handler(request);
    });
};`
      );

      // Replace AuthenticatedRequest with NextRequest
      content = content.replace(/AuthenticatedRequest/g, 'NextRequest');

      // Replace createSuccessResponse and createErrorResponse
      content = content.replace(
        /createSuccessResponse\(([^,]+),\s*([^)]+)\)/g,
        "NextResponse.json({ status: 'success', data: $1, message: $2 })"
      );

      content = content.replace(
        /createErrorResponse\(([^,]+),\s*(\d+)\)/g,
        "NextResponse.json({ status: 'error', message: $1 }, { status: $2 })"
      );

      updated = true;
    }

    if (updated) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`✅ Updated: ${filePath}`);
    } else {
      console.log(`⏭️  No changes needed: ${filePath}`);
    }
  } catch (error: any) {
    console.error(`❌ Error updating ${filePath}: ${error.message}`);
  }
}

// Function to recursively find and update API route files
function updateApiRoutes(dir: string): void {
  const files = fs.readdirSync(dir);

  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      updateApiRoutes(filePath);
    } else if (file === 'route.ts') {
      updateApiRoute(filePath);
    }
  }
}

// Main execution
console.log('🔄 Updating API routes to use new middleware...\n');

if (fs.existsSync(API_ROUTES_DIR)) {
  updateApiRoutes(API_ROUTES_DIR);
  console.log('\n✅ API routes update completed!');
} else {
  console.error(`❌ API routes directory not found: ${API_ROUTES_DIR}`);
}
