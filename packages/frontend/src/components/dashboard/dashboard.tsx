'use client';

import { useAuth } from '@/contexts/auth-context';
import { LogOut, User, Settings, BarChart3, MessageSquare, Shield } from 'lucide-react';

export function Dashboard() {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <div className='min-h-screen bg-secondary-50'>
      {/* Header */}
      <header className='bg-white shadow-sm border-b border-secondary-200'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
          <div className='flex justify-between items-center h-16'>
            <div className='flex items-center'>
              <h1 className='text-2xl font-bold text-primary-900'>AI-BOS</h1>
              <span className='ml-2 text-sm text-secondary-500'>Platform</span>
            </div>

            <div className='flex items-center space-x-4'>
              <div className='flex items-center space-x-2'>
                <User className='h-5 w-5 text-secondary-400' />
                <span className='text-sm font-medium text-secondary-900'>{user?.name}</span>
                <span className='badge badge-secondary'>{user?.role}</span>
              </div>

              <button onClick={handleLogout} className='btn btn-ghost btn-sm'>
                <LogOut className='h-4 w-4' />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
          {/* Welcome Card */}
          <div className='card'>
            <div className='card-header'>
              <h3 className='card-title'>Welcome, {user?.name}!</h3>
              <p className='card-description'>
                You're logged in as a {user?.role} in the AI-BOS Platform.
              </p>
            </div>
            <div className='card-content'>
              <div className='space-y-2 text-sm'>
                <p>
                  <strong>Email:</strong> {user?.email}
                </p>
                <p>
                  <strong>Role:</strong> {user?.role}
                </p>
                <p>
                  <strong>Tenant ID:</strong> {user?.tenantId}
                </p>
                <p>
                  <strong>Last Login:</strong>{' '}
                  {user?.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Never'}
                </p>
              </div>
            </div>
          </div>

          {/* AI Query Card */}
          <div className='card'>
            <div className='card-header'>
              <div className='flex items-center space-x-2'>
                <MessageSquare className='h-5 w-5 text-primary-600' />
                <h3 className='card-title'>AI Queries</h3>
              </div>
              <p className='card-description'>Submit AI queries with governance controls.</p>
            </div>
            <div className='card-content'>
              <button className='btn btn-primary w-full'>New AI Query</button>
            </div>
          </div>

          {/* Governance Card */}
          <div className='card'>
            <div className='card-header'>
              <div className='flex items-center space-x-2'>
                <Shield className='h-5 w-5 text-success-600' />
                <h3 className='card-title'>Governance</h3>
              </div>
              <p className='card-description'>Manage AI governance rules and policies.</p>
            </div>
            <div className='card-content'>
              <button className='btn btn-outline w-full'>View Rules</button>
            </div>
          </div>

          {/* Analytics Card */}
          <div className='card'>
            <div className='card-header'>
              <div className='flex items-center space-x-2'>
                <BarChart3 className='h-5 w-5 text-warning-600' />
                <h3 className='card-title'>Analytics</h3>
              </div>
              <p className='card-description'>View AI usage analytics and insights.</p>
            </div>
            <div className='card-content'>
              <button className='btn btn-outline w-full'>View Analytics</button>
            </div>
          </div>

          {/* Settings Card */}
          <div className='card'>
            <div className='card-header'>
              <div className='flex items-center space-x-2'>
                <Settings className='h-5 w-5 text-secondary-600' />
                <h3 className='card-title'>Settings</h3>
              </div>
              <p className='card-description'>Manage your account and platform settings.</p>
            </div>
            <div className='card-content'>
              <button className='btn btn-outline w-full'>Open Settings</button>
            </div>
          </div>

          {/* Quick Stats */}
          <div className='card'>
            <div className='card-header'>
              <h3 className='card-title'>Quick Stats</h3>
              <p className='card-description'>Your recent activity summary.</p>
            </div>
            <div className='card-content'>
              <div className='space-y-3'>
                <div className='flex justify-between items-center'>
                  <span className='text-sm text-secondary-600'>Total Queries</span>
                  <span className='text-lg font-semibold text-primary-600'>0</span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-sm text-secondary-600'>Valid Responses</span>
                  <span className='text-lg font-semibold text-success-600'>0</span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-sm text-secondary-600'>Blocked Queries</span>
                  <span className='text-lg font-semibold text-error-600'>0</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
