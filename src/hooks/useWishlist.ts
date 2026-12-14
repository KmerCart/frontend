'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useWishlistStore } from '@/store/wishlistStore';
import { useToast } from '@/contexts/ToastContext';

/** Wishlist state and toggle for one product, shared across every heart on the page. */
export function useWishlist(productId: string) {
  const router = useRouter();
  const pathname = usePathname();
  const { success, error } = useToast();
  const isWishlisted = useWishlistStore((s) => s.ids.has(productId));
  const load = useWishlistStore((s) => s.load);
  const toggleInStore = useWishlistStore((s) => s.toggle);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = useCallback(async () => {
    if (!productId || busy) return;
    setBusy(true);
    try {
      const result = await toggleInStore(productId);
      if (result === null) {
        router.push(`/login?redirect=${encodeURIComponent(pathname || '/')}`);
        return;
      }
      success(result ? 'Added to your wishlist' : 'Removed from your wishlist');
    } catch {
      error('Could not update your wishlist. Please try again.');
    } finally {
      setBusy(false);
    }
  }, [productId, busy, toggleInStore, router, pathname, success, error]);

  return { isWishlisted, toggle, busy };
}
