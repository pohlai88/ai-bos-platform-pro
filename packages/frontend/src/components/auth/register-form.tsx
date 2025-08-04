'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/contexts/auth-context';
import { Eye, EyeOff, Mail, Lock, User } from 'lucide-react';

const registerSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Please enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
    role: z.enum(['user', 'viewer']).default('user'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

interface RegisterFormProps {
  onSuccess?: () => void;
}

export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const { register: registerUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'user',
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setIsLoading(true);
      await registerUser({
        name: data.name,
        email: data.email,
        password: data.password,
        role: data.role,
      });
      onSuccess?.();
    } catch (error: any) {
      setError('root', {
        type: 'manual',
        message: error.message || 'Registration failed. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className='space-y-4'>
      {errors.root && (
        <div className='p-3 text-sm text-error-700 bg-error-50 border border-error-200 rounded-md'>
          {errors.root.message}
        </div>
      )}

      <div className='space-y-2'>
        <label htmlFor='name' className='text-sm font-medium text-secondary-700'>
          Full Name
        </label>
        <div className='relative'>
          <User className='absolute left-3 top-1/2 transform -translate-y-1/2 text-secondary-400 h-4 w-4' />
          <input
            {...register('name')}
            type='text'
            id='name'
            placeholder='Enter your full name'
            className='input pl-10'
            disabled={isLoading}
          />
        </div>
        {errors.name && <p className='text-sm text-error-600'>{errors.name.message}</p>}
      </div>

      <div className='space-y-2'>
        <label htmlFor='email' className='text-sm font-medium text-secondary-700'>
          Email Address
        </label>
        <div className='relative'>
          <Mail className='absolute left-3 top-1/2 transform -translate-y-1/2 text-secondary-400 h-4 w-4' />
          <input
            {...register('email')}
            type='email'
            id='email'
            placeholder='Enter your email'
            className='input pl-10'
            disabled={isLoading}
          />
        </div>
        {errors.email && <p className='text-sm text-error-600'>{errors.email.message}</p>}
      </div>

      <div className='space-y-2'>
        <label htmlFor='password' className='text-sm font-medium text-secondary-700'>
          Password
        </label>
        <div className='relative'>
          <Lock className='absolute left-3 top-1/2 transform -translate-y-1/2 text-secondary-400 h-4 w-4' />
          <input
            {...register('password')}
            type={showPassword ? 'text' : 'password'}
            id='password'
            placeholder='Create a password'
            className='input pl-10 pr-10'
            disabled={isLoading}
          />
          <button
            type='button'
            onClick={() => setShowPassword(!showPassword)}
            className='absolute right-3 top-1/2 transform -translate-y-1/2 text-secondary-400 hover:text-secondary-600'
            disabled={isLoading}
          >
            {showPassword ? <EyeOff className='h-4 w-4' /> : <Eye className='h-4 w-4' />}
          </button>
        </div>
        {errors.password && <p className='text-sm text-error-600'>{errors.password.message}</p>}
      </div>

      <div className='space-y-2'>
        <label htmlFor='confirmPassword' className='text-sm font-medium text-secondary-700'>
          Confirm Password
        </label>
        <div className='relative'>
          <Lock className='absolute left-3 top-1/2 transform -translate-y-1/2 text-secondary-400 h-4 w-4' />
          <input
            {...register('confirmPassword')}
            type={showConfirmPassword ? 'text' : 'password'}
            id='confirmPassword'
            placeholder='Confirm your password'
            className='input pl-10 pr-10'
            disabled={isLoading}
          />
          <button
            type='button'
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className='absolute right-3 top-1/2 transform -translate-y-1/2 text-secondary-400 hover:text-secondary-600'
            disabled={isLoading}
          >
            {showConfirmPassword ? <EyeOff className='h-4 w-4' /> : <Eye className='h-4 w-4' />}
          </button>
        </div>
        {errors.confirmPassword && (
          <p className='text-sm text-error-600'>{errors.confirmPassword.message}</p>
        )}
      </div>

      <div className='space-y-2'>
        <label htmlFor='role' className='text-sm font-medium text-secondary-700'>
          Role
        </label>
        <select {...register('role')} id='role' className='input' disabled={isLoading}>
          <option value='user'>User</option>
          <option value='viewer'>Viewer</option>
        </select>
        {errors.role && <p className='text-sm text-error-600'>{errors.role.message}</p>}
      </div>

      <button type='submit' disabled={isLoading} className='btn btn-primary w-full'>
        {isLoading ? (
          <div className='flex items-center space-x-2'>
            <div className='animate-spin rounded-full h-4 w-4 border-b-2 border-white'></div>
            <span>Creating account...</span>
          </div>
        ) : (
          'Create Account'
        )}
      </button>
    </form>
  );
}
