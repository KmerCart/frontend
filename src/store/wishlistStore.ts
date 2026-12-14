import { create } from 'zustand';
import authService from '@/services/auth.service';
import wishlistApi from '@/services/wishlistApi';

interface WishlistStore {
  ids: Set<string>;
  loaded: boolean;
  loading: boolean;
  /** Token the current ids were loaded for, so a new login reloads them */
  loadedFor: string | null;
  load: (force?: boolean) => Promise<void>;
  has: (productId: string) => boolean;
  /** Returns the new state, or null when the user must log in first. Throws on API failure. */
  toggle: (productId: string) => Promise<boolean | null>;
  remove: (productId: string) => void;
  reset: () => void;
}

const idOf = (item: any): string | undefined =>
  item?.productId?._id || (typeof item?.productId === 'string' ? item.productId : undefined);

export const useWishlistStore = create<WishlistStore>()((set, get) => ({
  ids: new Set<string>(),
  loaded: false,
  loading: false,
  loadedFor: null,

  load: async (force = false) => {
    const token = authService.getToken();
    if (!token) {
      set({ ids: new Set(), loaded: true, loadedFor: null });
      return;
    }
    if (get().loading || (get().loadedFor === token && !force)) return;
    set({ loading: true });
    try {
      const data = await wishlistApi.getWishlist();
      const items: any[] = data?.items || [];
      set({ ids: new Set(items.map(idOf).filter(Boolean) as string[]), loaded: true, loadedFor: token });
    } catch {
      set({ loaded: true });
    } finally {
      set({ loading: false });
    }
  },

  has: (productId) => get().ids.has(productId),

  toggle: async (productId) => {
    if (!authService.isAuthenticated()) return null;
    const wasIn = get().ids.has(productId);
    const next = new Set(get().ids);
    if (wasIn) next.delete(productId);
    else next.add(productId);
    set({ ids: next }); // optimistic

    try {
      if (wasIn) await wishlistApi.removeFromWishlist(productId);
      else await wishlistApi.addToWishlist(productId);
      return !wasIn;
    } catch (error: any) {
      // Already in the wishlist on the server: treat as added
      const msg = String(error?.response?.data?.message || '');
      if (!wasIn && error?.response?.status === 400 && /already/i.test(msg)) return true;
      const rollback = new Set(get().ids);
      if (wasIn) rollback.add(productId);
      else rollback.delete(productId);
      set({ ids: rollback });
      throw error;
    }
  },

  remove: (productId) => {
    const next = new Set(get().ids);
    next.delete(productId);
    set({ ids: next });
  },

  reset: () => set({ ids: new Set(), loaded: false, loadedFor: null }),
}));
