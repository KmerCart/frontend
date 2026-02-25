'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import authService from '@/services/auth.service';
import { useToast } from '@/contexts/ToastContext';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (res: { credential: string }) => void }) => void;
          renderButton: (
            parent: HTMLElement,
            options: { theme?: string; size?: string; type?: string; width?: number; text?: string }
          ) => void;
        };
      };
    };
  }
}

interface SocialLoginButtonsProps {
  mode?: 'login' | 'register';
  googleLabel?: string;
}

export default function SocialLoginButtons({ mode = 'login' }: SocialLoginButtonsProps) {
  const router = useRouter();
  const { success: toastSuccess, error: toastError } = useToast();
  const buttonContainerRef = useRef<HTMLDivElement>(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const googleCallbackRef = useRef<((res: { credential: string }) => void) | null>(null);

  const handleAuthSuccess = useCallback(() => {
    toastSuccess(mode === 'register' ? 'Account created successfully' : 'Signed in successfully');
    router.push('/');
  }, [mode, router, toastSuccess]);

  const handleAuthError = useCallback(
    (err: any) => {
      const msg = err.response?.data?.message || (mode === 'register' ? 'Sign up failed' : 'Sign in failed');
      toastError(msg);
    },
    [mode, toastError]
  );

  useEffect(() => {
    googleCallbackRef.current = (res: { credential: string }) => {
      authService
        .loginWithGoogle(res.credential)
        .then(handleAuthSuccess)
        .catch(handleAuthError);
    };
  }, [handleAuthSuccess, handleAuthError]);

  const initGoogle = useCallback(() => {
    if (!window.google?.accounts?.id) return;
    setScriptLoaded(true);
  }, []);

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId || !scriptLoaded || !window.google?.accounts?.id) return;

    const tryRender = () => {
      const el = buttonContainerRef.current;
      if (!el) return false;

      window.google!.accounts.id.initialize({
        client_id: clientId,
        callback: (response: { credential: string }) => {
          googleCallbackRef.current?.(response);
        },
      });

      el.innerHTML = '';
      const w = el.offsetWidth > 0 ? el.offsetWidth : 320;
      window.google!.accounts.id.renderButton(el, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        width: w,
      });
      return true;
    };

    if (tryRender()) return;

    const id = setInterval(() => {
      if (tryRender()) clearInterval(id);
    }, 50);
    return () => clearInterval(id);
  }, [scriptLoaded]);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  if (!googleClientId) {
    return (
      <div className="mt-6 relative z-10 rounded-lg border border-gray-200 bg-gray-50 py-3 px-4 text-center text-sm text-gray-500">
        Google sign-in is not configured (missing NEXT_PUBLIC_GOOGLE_CLIENT_ID).
      </div>
    );
  }

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={initGoogle}
      />

      <div className="mt-6 relative z-10 w-full min-h-[44px]">
        {!scriptLoaded && (
          <div
            className="w-full h-11 rounded-lg border border-gray-200 bg-gray-100 animate-pulse"
            aria-hidden
          />
        )}
        <div
          ref={buttonContainerRef}
          className="block w-full"
          style={{ minHeight: 44, visibility: scriptLoaded ? 'visible' : 'hidden' }}
          aria-hidden={!scriptLoaded}
        />
      </div>
    </>
  );
}
