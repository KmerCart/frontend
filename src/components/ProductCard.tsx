'use client';

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { Star, ShoppingCart, Heart, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import { Product } from '@/types';
import { useCartStore } from '@/store/cartStore';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTranslations } from '@/hooks/useTranslations';

interface ProductCardProps {
    product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
    const addItem = useCartStore((state) => state.addItem);
    const { currentLocale } = useLanguage();
    const t = useTranslations();
    const [imageError, setImageError] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const [isWishlisted, setIsWishlisted] = useState(false);
    const [addedToCart, setAddedToCart] = useState(false);

    const allImages = product.images && product.images.length > 0
        ? product.images
        : [product.image];

    const handleAddToCart = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        addItem(product);
        setAddedToCart(true);
        setTimeout(() => setAddedToCart(false), 1500);
    };

    const handleWishlist = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsWishlisted(!isWishlisted);
    };

    const handlePrevImage = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setCurrentImageIndex((prev) =>
            prev === 0 ? allImages.length - 1 : prev - 1
        );
    }, [allImages.length]);

    const handleNextImage = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setCurrentImageIndex((prev) =>
            prev === allImages.length - 1 ? 0 : prev + 1
        );
    }, [allImages.length]);

    const handleDotClick = useCallback((event: React.MouseEvent, index: number) => {
        event.preventDefault();
        event.stopPropagation();
        setCurrentImageIndex(index);
    }, []);

    const formatPrice = (price: number) => {
        try {
            return new Intl.NumberFormat(currentLocale === 'fr' ? 'fr-FR' : 'en-US', {
                style: 'currency',
                currency: 'CFA',
            }).format(price);
        } catch {
            const number = new Intl.NumberFormat(currentLocale === 'fr' ? 'fr-FR' : 'en-US').format(price);
            return `${number} CFA`;
        }
    };

    const discountPercent = product.originalPrice
        ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
        : 0;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl overflow-hidden group relative h-full flex flex-col"
            style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <Link href={`/product/${product.id}`} className="flex flex-col h-full">
                {/* Image Section */}
                <div className="relative aspect-square overflow-hidden bg-gray-50">
                    {/* Carousel Images */}
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentImageIndex}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="absolute inset-0"
                        >
                            <Image
                                src={imageError ? '/placeholder-product.svg' : allImages[currentImageIndex]}
                                alt={product.title}
                                fill
                                className="object-contain p-4 group-hover:scale-105 transition-transform duration-500"
                                unoptimized
                                onError={() => {
                                    if (!imageError) setImageError(true);
                                }}
                            />
                        </motion.div>
                    </AnimatePresence>

                    {/* Top Row: Discount Badge + Wishlist */}
                    <div className="absolute top-3 left-3 right-3 z-10 flex items-start justify-between">
                        <div className="flex flex-wrap gap-1.5">
                            {discountPercent > 0 && (
                                <span className="bg-allegro-orange text-white text-xs font-bold px-2.5 py-1 rounded-full">
                                    -{discountPercent}%
                                </span>
                            )}
                            {product.tags?.includes('new') && (
                                <span className="bg-emerald-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                                    NEW
                                </span>
                            )}
                            {product.tags?.includes('bestseller') && (
                                <span className="bg-blue-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                                    HOT
                                </span>
                            )}
                        </div>

                        {/* Wishlist Button */}
                        <motion.button
                            whileTap={{ scale: 0.8 }}
                            onClick={handleWishlist}
                            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 backdrop-blur-sm ${
                                isWishlisted
                                    ? 'bg-red-50 text-red-500'
                                    : 'bg-white/80 text-gray-400 hover:text-red-500 hover:bg-white'
                            }`}
                            style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}
                        >
                            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
                        </motion.button>
                    </div>

                    {/* Carousel Navigation Arrows */}
                    {allImages.length > 1 && isHovered && (
                        <>
                            <motion.button
                                initial={{ opacity: 0, x: -5 }}
                                animate={{ opacity: 1, x: 0 }}
                                onClick={handlePrevImage}
                                className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-gray-700 hover:bg-white transition-colors"
                                style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </motion.button>
                            <motion.button
                                initial={{ opacity: 0, x: 5 }}
                                animate={{ opacity: 1, x: 0 }}
                                onClick={handleNextImage}
                                className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-gray-700 hover:bg-white transition-colors"
                                style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}
                            >
                                <ChevronRight className="h-4 w-4" />
                            </motion.button>
                        </>
                    )}

                    {/* Carousel Dots */}
                    {allImages.length > 1 && (
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5">
                            {allImages.map((_, index) => (
                                <button
                                    key={index}
                                    onClick={(e) => handleDotClick(e, index)}
                                    className={`rounded-full transition-all duration-200 ${
                                        index === currentImageIndex
                                            ? 'w-5 h-1.5 bg-allegro-orange'
                                            : 'w-1.5 h-1.5 bg-gray-300 hover:bg-gray-400'
                                    }`}
                                />
                            ))}
                        </div>
                    )}

                    {/* Quick View Overlay on Hover */}
                    <AnimatePresence>
                        {isHovered && product.inStock && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 10 }}
                                className="absolute bottom-3 right-3 z-10"
                            >
                                <div className="flex items-center gap-1.5 bg-white/90 backdrop-blur-sm text-gray-600 text-xs font-medium px-3 py-1.5 rounded-full"
                                    style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}
                                >
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>{currentLocale === 'fr' ? 'Aperçu' : 'Quick view'}</span>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Out of Stock Overlay */}
                    {!product.inStock && (
                        <div className="absolute inset-0 bg-white/70 backdrop-blur-[2px] flex items-center justify-center">
                            <span className="bg-gray-900 text-white px-5 py-2 rounded-full text-sm font-semibold tracking-wide">
                                {t('common.outOfStock')}
                            </span>
                        </div>
                    )}
                </div>

                {/* Content Section */}
                <div className="p-4 flex flex-col flex-1">
                    {/* Seller */}
                    <p className="text-xs font-medium text-allegro-orange mb-1.5 uppercase tracking-wide">
                        {product.seller.name}
                    </p>

                    {/* Title */}
                    <h3 className="text-sm font-semibold text-gray-900 mb-2 line-clamp-2 leading-snug group-hover:text-allegro-orange transition-colors">
                        {product.title}
                    </h3>

                    {/* Rating */}
                    <div className="flex items-center gap-1.5 mb-3">
                        <div className="flex items-center gap-0.5">
                            {[...Array(5)].map((_, i) => (
                                <Star
                                    key={i}
                                    className={`h-3.5 w-3.5 ${
                                        i < Math.floor(product.rating)
                                            ? 'text-amber-400 fill-current'
                                            : 'text-gray-200 fill-current'
                                    }`}
                                />
                            ))}
                        </div>
                        <span className="text-xs text-gray-400">
                            ({product.reviewCount})
                        </span>
                    </div>

                    {/* Price + Cart Row - pushed to bottom */}
                    <div className="flex items-end justify-between mt-auto">
                        <div>
                            <div className="flex items-baseline gap-2">
                                <span className="text-xl font-bold text-gray-900">
                                    {formatPrice(product.price)}
                                </span>
                            </div>
                            {product.originalPrice && (
                                <span className="text-xs text-gray-400 line-through">
                                    {formatPrice(product.originalPrice)}
                                </span>
                            )}
                        </div>

                        {/* Add to Cart Button */}
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={handleAddToCart}
                            disabled={!product.inStock}
                            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 ${
                                !product.inStock
                                    ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                                    : addedToCart
                                        ? 'bg-emerald-500 text-white'
                                        : 'bg-allegro-orange text-white hover:bg-allegro-orange-dark'
                            }`}
                            style={product.inStock && !addedToCart ? { boxShadow: '0 4px 12px rgba(255,90,0,0.3)' } : {}}
                        >
                            <AnimatePresence mode="wait">
                                {addedToCart ? (
                                    <motion.svg
                                        key="check"
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        exit={{ scale: 0 }}
                                        className="h-5 w-5"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={3}
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </motion.svg>
                                ) : (
                                    <motion.div
                                        key="cart"
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        exit={{ scale: 0 }}
                                    >
                                        <ShoppingCart className="h-4.5 w-4.5" />
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.button>
                    </div>
                </div>
            </Link>
        </motion.div>
    );
}
