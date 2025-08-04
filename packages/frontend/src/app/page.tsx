'use client';

import { useAuth } from '@/contexts/auth-context';
import { LoginForm } from '@/components/auth/login-form';
import { RegisterForm } from '@/components/auth/register-form';
import { Dashboard } from '@/components/dashboard/dashboard';
import { useState } from 'react';

export default function HomePage() {
  const { isAuthenticated, isLoading } = useAuth();
  const [showRegister, setShowRegister] = useState(false);

  if (isLoading) {
    return (
      <div className='min-h-screen flex items-center justify-center'>
        <div className='animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600'></div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Dashboard />;
  }

  return (
    <div className='min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-secondary-50'>
      <div className='w-full max-w-md'>
        <div className='text-center mb-8'>
          <h1 className='text-4xl font-bold text-primary-900 mb-2'>AI-BOS</h1>
          <p className='text-secondary-600'>Next Generation AI Governance Platform</p>
        </div>

        <div className='card'>
          <div className='card-header'>
            <h2 className='card-title'>{showRegister ? 'Create Account' : 'Welcome Back'}</h2>
            <p className='card-description'>
              {showRegister
                ? 'Sign up to start using AI-BOS Platform'
                : 'Sign in to your AI-BOS account'}
            </p>
          </div>
          <div className='card-content'>
            {showRegister ? (
              <RegisterForm onSuccess={() => setShowRegister(false)} />
            ) : (
              <LoginForm />
            )}
          </div>
          <div className='card-footer'>
            <button onClick={() => setShowRegister(!showRegister)} className='btn btn-ghost w-full'>
              {showRegister ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
            </button>
          </div>
        </div>

        <div className='mt-8 text-center text-sm text-secondary-500'>
          <p>© 2024 AI-BOS Platform. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
