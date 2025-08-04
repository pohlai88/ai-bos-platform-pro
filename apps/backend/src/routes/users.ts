import { NextResponse } from 'next/server';
import type { AuthenticatedRequest } from '../middleware/auth';
import { requireAuth } from '../middleware/auth';

export const GET = requireAuth(async (req: AuthenticatedRequest) => {
  try {
    // Mock user data
    const _users = [
      { id: '1', email: 'admin@example.com', name: 'Admin User', role: 'admin' },
      { id: '2', email: 'user@example.com', name: 'Regular User', role: 'user' },
    ];
    return NextResponse.json({ success: true, users: _users });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to fetch users' }, { status: 500 });
  }
});

export const POST = requireAuth(async (req: AuthenticatedRequest) => {
  try {
    const _body = await req.json();
    // Mock user creation
    const _newUser = {
      id: Date.now().toString(),
      email: _body.email,
      name: _body.name,
      role: _body.role ?? 'user',
    };
    return NextResponse.json({ success: true, user: _newUser });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to create user' }, { status: 500 });
  }
});


export {};
