'use client';

import { useState, useEffect, Suspense } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle, XCircle, Loader2, Mail } from 'lucide-react';
import authService from '@/services/auth.service';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'no-token'>('loading');
  const [message, setMessage] = useState('');
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendSent, setResendSent] = useState(false);

  useEffect(() => {
    if (!token) {
      setStatus('no-token');
      return;
    }

    const verify = async () => {
      try {
        const result = await authService.verifyEmail(token);
        setMessage(result.message);
        setStatus('success');
      } catch (err: any) {
        setMessage(err.response?.data?.message || 'Verification failed. The link may have expired.');
        setStatus('error');
      }
    };

    verify();
  }, [token]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail) return;

    setResending(true);
    try {
      await authService.resendVerification(resendEmail);
      setResendSent(true);
    } catch {
      // Still show success for security
      setResendSent(true);
    } finally {
      setResending(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="text-center py-12">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        >
          <Loader2 className="h-16 w-16 text-allegro-orange mx-auto mb-4" />
        </motion.div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Verifying your email...</h3>
        <p className="text-gray-600">Please wait a moment.</p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="text-center py-8">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        >
          <CheckCircle className="h-20 w-20 text-green-500 mx-auto mb-4" />
        </motion.div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Email Verified!</h3>
        <p className="text-gray-600 mb-6">{message}</p>
        <p className="text-gray-600 mb-8">
          Your account is now fully activated. You can start shopping on KmerCart.
        </p>
        <div className="space-y-3">
          <Link
            href="/"
            className="block w-full bg-allegro-orange text-white py-3 px-4 rounded-lg font-medium text-center hover:bg-allegro-orange-dark transition-colors"
          >
            Start Shopping
          </Link>
          <Link
            href="/login"
            className="block text-allegro-orange hover:text-allegro-orange-dark font-medium transition-colors"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  if (status === 'no-token') {
    return (
      <div className="text-center py-8">
        <Mail className="h-16 w-16 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No verification token</h3>
        <p className="text-gray-600 mb-6">
          Please click the verification link in the email we sent you.
        </p>
        {!resendSent ? (
          <form onSubmit={handleResend} className="space-y-4 text-left">
            <p className="text-sm text-gray-600 text-center">
              Didn&apos;t receive the email? Enter your email to resend.
            </p>
            <input
              type="email"
              required
              value={resendEmail}
              onChange={(e) => setResendEmail(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-allegro-orange focus:border-transparent outline-none"
              placeholder="Your email address"
            />
            <button
              type="submit"
              disabled={resending}
              className="w-full bg-allegro-orange text-white py-3 px-4 rounded-lg font-medium hover:bg-allegro-orange-dark transition-colors disabled:opacity-50"
            >
              {resending ? 'Sending...' : 'Resend Verification Email'}
            </button>
          </form>
        ) : (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
            If that email exists, a new verification link has been sent.
          </div>
        )}
      </div>
    );
  }

  // Error state
  return (
    <div className="text-center py-8">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15 }}
      >
        <XCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
      </motion.div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">Verification Failed</h3>
      <p className="text-gray-600 mb-6">{message}</p>

      {!resendSent ? (
        <form onSubmit={handleResend} className="space-y-4 text-left">
          <p className="text-sm text-gray-600 text-center">
            Enter your email to get a new verification link.
          </p>
          <input
            type="email"
            required
            value={resendEmail}
            onChange={(e) => setResendEmail(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-allegro-orange focus:border-transparent outline-none"
            placeholder="Your email address"
          />
          <button
            type="submit"
            disabled={resending}
            className="w-full bg-allegro-orange text-white py-3 px-4 rounded-lg font-medium hover:bg-allegro-orange-dark transition-colors disabled:opacity-50"
          >
            {resending ? 'Sending...' : 'Resend Verification Email'}
          </button>
        </form>
      ) : (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
          If that email exists, a new verification link has been sent.
        </div>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-allegro-gray flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="max-w-md w-full space-y-8"
      >
        {/* Header */}
        <div className="text-center">
          <Link href="/" className="inline-block mb-4 group">
            <span className="inline-flex p-4 rounded-2xl bg-white shadow-lg ring-2 ring-orange-100 group-hover:shadow-xl group-hover:ring-orange-200 transition-all duration-300">
              <img src="/images/kmercart.jpeg" alt="KmerCart" className="h-24 w-24 object-contain mx-auto group-hover:scale-105 transition-transform duration-300" />
            </span>
          </Link>
          <h2 className="text-2xl font-bold text-gray-900">Email Verification</h2>
        </div>

        {/* Content */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="bg-white rounded-lg shadow-lg p-8"
        >
          <Suspense fallback={
            <div className="text-center py-8 text-gray-500">Loading...</div>
          }>
            <VerifyEmailContent />
          </Suspense>
        </motion.div>
      </motion.div>
    </div>
  );
}
