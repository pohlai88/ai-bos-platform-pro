import { NextResponse } from 'next/server';
import type { AuthenticatedRequest } from '../middleware/auth';
import { requireAuth } from '../middleware/auth';

export const POST = async (req: Request): Promise<Response> => {
  try {
    const _body = await req.json();
    const { email, password } = _body;

    // Mock authentication
    if (email === 'admin@example.com' && password === 'password') {
      return NextResponse.json({
        success: true,
        token: 'mock-jwt-token',
        user: { id: '1', email, name: 'Admin User' },
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid credentials' }, { status: 401 });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Authentication failed' }, { status: 500 });
  }
};

export const GET = requireAuth(async (req: AuthenticatedRequest) => {
  try {
    if (!req.user) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
    }
    return NextResponse.json({
      success: true,
      user: { id: req.user.id, email: req.user.email, name: req.user.email },
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }
});


export {};
