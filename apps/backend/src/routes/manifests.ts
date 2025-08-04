import { NextResponse } from 'next/server';
import type { AuthenticatedRequest } from '../middleware/auth';
import { requireAuth } from '../middleware/auth';

export const GET = requireAuth(async (req: AuthenticatedRequest) => {
  try {
    // Mock manifest data
    const _manifests = [
      { id: '1', name: 'Foundation Manifest', version: '1.0.0', type: 'foundation' },
      { id: '2', name: 'Application Manifest', version: '2.0.0', type: 'application' },
    ];
    return NextResponse.json({ success: true, manifests: _manifests });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to fetch manifests' },
      { status: 500 }
    );
  }
});

export const POST = requireAuth(async (req: AuthenticatedRequest) => {
  try {
    const _body = await req.json();
    // Mock manifest creation
    const _newManifest = {
      id: Date.now().toString(),
      name: _body.name,
      version: _body.version ?? '1.0.0',
      type: _body.type ?? 'application',
    };
    return NextResponse.json({ success: true, manifest: _newManifest });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to create manifest' },
      { status: 500 }
    );
  }
});


