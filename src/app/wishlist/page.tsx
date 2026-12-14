'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, ShoppingCart, Trash2, ArrowLeft } from 'lucide-react';
import wishlistApi from '@/services/wishlistApi';
import { useWishlistStore } from '@/store/wishlistStore';
import cartApi from '@/services/cartApi';
import { useCartStore } from '@/store/cartStore';
import authService from '@/services/auth.service';
import { useCurrency } from '@/contexts/CurrencyContext';
import { getSeller } from '@/utils/seller';

export default function WishlistPage() {
  const { formatPrice } = useCurrency();
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingAll, setAddingAll] = useState(false);
  const [addAllToast, setAddAllToast] = useState('');
  const addItem = useCartStore((s) => s.addItem);

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      router.push('/login');
      return;
    }
    fetchWishlist();
  }, []);

  const fetchWishlist = async () => {
    try {
      const data = await wishlistApi.getWishlist();
      setItems(data.items || data || []);
    } catch (error) {
      console.error('Failed to fetch wishlist', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (productId: string) => {
    try {
      await wishlistApi.removeFromWishlist(productId);
      useWishlistStore.getState().remove(productId);
      setItems(items.filter((item: any) => {
        const id = item.productId?._id || item.productId || item._id;
        return id !== productId;
      }));
    } catch (error) {
      console.error('Failed to remove from wishlist', error);
    }
  };

  const handleAddToCart = async (item: any) => {
    const product = item.productId || item;
    await addItem({
      id: product._id || product.id,
      title: product.name || product.title || 'Product',
      price: product.price || 0,
      image: product.mainImage || product.images?.[0] || '',
      images: product.images || [],
      description: product.description || '',
      category: '',
      rating: product.rating || 0,
      reviewCount: product.reviewCount || 0,
      inStock: (product.stock || 0) > 0,
      seller: { ...getSeller(product.vendorId), reviewCount: 0 },
    });
  };

  const handleAddAllToCart = async () => {
    const inStockItems = items.filter((item: any) => {
      const p = item.productId || item;
      return (p.stock || 0) > 0;
    });
    if (inStockItems.length === 0) {
      setAddAllToast('No items in stock to add');
      return;
    }
    setAddingAll(true);
    setAddAllToast('');
    try {
      for (const item of inStockItems) {
        const product = item.productId || item;
        const id = product._id || product.id;
        try {
          await cartApi.addItem(id, 1);
        } catch {
          // skip failed
        }
      }
      setAddAllToast(`${inStockItems.length} item(s) added to cart`);
      setTimeout(() => router.push('/cart'), 1500);
    } catch {
      setAddAllToast('Failed to add some items');
    } finally {
      setAddingAll(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-allegro-orange"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Wishlist</h1>
          <p className="text-gray-500 mt-1">{items.length} items saved</p>
        </div>
        <div className="flex items-center gap-3">
          {items.length > 0 && (
            <button
              onClick={handleAddAllToCart}
              disabled={addingAll}
              className="flex items-center gap-2 px-4 py-2 bg-allegro-orange text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50"
            >
              <ShoppingCart className="w-4 h-4" />
              {addingAll ? 'Adding...' : 'Add all to cart'}
            </button>
          )}
          <Link href="/" className="flex items-center gap-2 text-allegro-orange hover:text-green-700 transition">
            <ArrowLeft className="w-4 h-4" />
            Continue Shopping
          </Link>
        </div>
      </div>
      {addAllToast && (
        <div className="mb-4 p-3 bg-green-50 text-green-800 rounded-lg text-sm">{addAllToast}</div>
      )}

      {items.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-20 bg-white rounded-xl shadow-sm"
        >
          <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">Your wishlist is empty</h3>
          <p className="text-gray-500 mb-6">Save items you love and want to buy later</p>
          <Link
            href="/"
            className="inline-flex items-center px-6 py-3 bg-allegro-orange text-white rounded-lg hover:bg-green-700 transition font-medium"
          >
            Browse Products
          </Link>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <AnimatePresence>
            {items.map((item: any, index: number) => {
              const product = item.productId || item;
              const productId = product._id || product.id;
              const name = product.name || product.title || 'Product';
              const image = product.mainImage || product.images?.[0] || '/placeholder.png';
              const price = product.price || 0;
              const inStock = (product.stock || 0) > 0;

              return (
                <motion.div
                  key={productId}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white rounded-xl shadow-sm overflow-hidden group"
                >
                  <Link href={`/product/${productId}`}>
                    <div className="aspect-square bg-gray-100 overflow-hidden">
                      <img
                        src={image}
                        alt={name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  </Link>
                  <div className="p-4">
                    <Link href={`/product/${productId}`}>
                      <h3 className="font-medium text-gray-900 truncate hover:text-allegro-orange transition">
                        {name}
                      </h3>
                    </Link>
                    <p className="text-lg font-bold text-allegro-orange mt-1">
                      {formatPrice(price)}
                    </p>
                    <p className={`text-sm mt-1 ${inStock ? 'text-green-600' : 'text-red-500'}`}>
                      {inStock ? 'In Stock' : 'Out of Stock'}
                    </p>
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => handleAddToCart(item)}
                        disabled={!inStock}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-allegro-orange text-white text-sm rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        Add to Cart
                      </button>
                      <button
                        onClick={() => handleRemove(productId)}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

