'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import ProductCard from '@/components/ProductCard';
import productsApi, { Product as ApiProduct } from '@/services/productsApi';
import { Product } from '@/types';
import { getRecentlyViewedIds } from '@/hooks/useRecentlyViewed';

const MAX_SHOW = 5;

export default function RecentlyViewed() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ids = getRecentlyViewedIds();
    if (ids.length === 0) {
      setLoading(false);
      return;
    }
    const toFetch = ids.slice(0, MAX_SHOW);
    Promise.all(
      toFetch.map((id) =>
        productsApi.getProductById(id).then((p: ApiProduct) => ({
          id: p._id,
          title: p.name,
          price: p.price,
          originalPrice: p.originalPrice,
          image: p.mainImage || p.images?.[0] || '/placeholder.png',
          images: p.images || [],
          description: p.description || '',
          category: (p.categoryId as any)?.slug || 'general',
          rating: p.rating || 0,
          reviewCount: p.reviewCount || 0,
          inStock: (p.stock || 0) > 0,
          seller: {
            name: (p.vendorId as any)?.businessName || 'Seller',
            rating: (p.vendorId as any)?.rating || 0,
            reviewCount: 0,
          },
        }))
      )
    )
      .then((list) => setProducts(list.filter(Boolean)))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading || products.length === 0) return null;

  return (
    <section className="py-12 border-t border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Recently Viewed</h2>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6"
        >
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
