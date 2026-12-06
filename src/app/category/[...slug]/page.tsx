'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Filter, Grid, List, ChevronDown, ChevronRight, Loader2 } from 'lucide-react';
import { useTranslations } from '@/hooks/useTranslations';
import { useLanguage } from '@/contexts/LanguageContext';
import ProductCard from '@/components/ProductCard';
import productsApi, { Product as ApiProduct } from '@/services/productsApi';
import categoriesApi from '@/services/categoriesApi';
import { Product, Category } from '@/types';
import { useCurrency } from '@/contexts/CurrencyContext';

interface CategoryPageProps {
    params: { slug: string[] };
}

export default function CategoryPage({ params }: CategoryPageProps) {
    const { formatPrice } = useCurrency();
    const categorySlug = params?.slug?.[0] ?? '';
    const subcategorySlug = params?.slug?.[1];

    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [sortBy, setSortBy] = useState('featured');
    const [showFilters, setShowFilters] = useState(false);
    const NO_MAX_PRICE = 999_999_999;
    const [priceRange, setPriceRange] = useState<{ min: number; max: number }>({ min: 0, max: NO_MAX_PRICE });
    const [inStockOnly, setInStockOnly] = useState(false);
    const [categoryProducts, setCategoryProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [categoryLoading, setCategoryLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [category, setCategory] = useState<Category | null>(null);
    const [subcategory, setSubcategory] = useState<Category | null>(null);
    const [subcategories, setSubcategories] = useState<Category[]>([]);
    const [errorState, setErrorState] = useState<string | null>(null);
    const { currentLocale } = useLanguage();
    const t = useTranslations();

    useEffect(() => {
        if (!categorySlug) return;

        async function loadCategory() {
            try {
                setCategoryLoading(true);
                setErrorState(null);
                const cat = await categoriesApi.getBySlug(categorySlug);
                setCategory(cat);

                const subs = await categoriesApi.getSubcategories(cat._id);
                setSubcategories(subs);

                if (subcategorySlug) {
                    const sub = subs.find((s: Category) => s.slug === subcategorySlug);
                    if (sub) {
                        setSubcategory(sub);
                    } else {
                        try {
                            const subCat = await categoriesApi.getBySlug(subcategorySlug);
                            setSubcategory(subCat);
                        } catch {
                            setErrorState('Subcategory not found');
                            return;
                        }
                    }
                } else {
                    setSubcategory(null);
                }
            } catch (err) {
                console.error('Failed to load category:', err);
                setErrorState('Could not load category. Make sure the backend server is running.');
            } finally {
                setCategoryLoading(false);
            }
        }

        loadCategory();
    }, [categorySlug, subcategorySlug]);

    // Fetch products when category/filters change
    useEffect(() => {
        if (!category) return;
        fetchProducts();
    }, [category, subcategory, sortBy, priceRange, inStockOnly, page]);

    async function fetchProducts() {
        if (!category) return;

        try {
            setLoading(true);

            let sortField = 'createdAt';
            let sortOrder: 'asc' | 'desc' = 'desc';

            switch (sortBy) {
                case 'price-low':
                    sortField = 'price';
                    sortOrder = 'asc';
                    break;
                case 'price-high':
                    sortField = 'price';
                    sortOrder = 'desc';
                    break;
                case 'rating':
                    sortField = 'rating';
                    sortOrder = 'desc';
                    break;
                case 'newest':
                    sortField = 'createdAt';
                    sortOrder = 'desc';
                    break;
            }

            const query: Parameters<typeof productsApi.getProducts>[0] = {
                page,
                limit: 20,
                category: subcategory ? subcategory._id : category._id,
                sortBy: sortField,
                sortOrder,
            };
            if (priceRange.min > 0) query.minPrice = priceRange.min;
            if (priceRange.max < NO_MAX_PRICE) query.maxPrice = priceRange.max;
            if (inStockOnly) query.inStock = true;

            const response = await productsApi.getProducts(query);

            const transformedProducts: Product[] = response.products
                .map((p: ApiProduct) => ({
                    id: p._id,
                    title: p.name,
                    price: p.price,
                    originalPrice: p.originalPrice,
                    image: p.mainImage || p.images[0] || '/placeholder-product.svg',
                    images: p.images || [],
                    description: p.description || '',
                    rating: p.rating || 0,
                    reviewCount: p.reviewCount || 0,
                    seller: {
                        name: p.vendorId?.businessName || 'Unknown Seller',
                        rating: p.vendorId?.rating || 0,
                        reviewCount: 0,
                    },
                    inStock: p.stock > 0,
                    category: category._id,
                    tags: p.tags,
                }));

            setCategoryProducts(transformedProducts);
            setTotalPages(response.pagination.pages);
        } catch (error) {
            console.error('Failed to fetch category products', error);
            setCategoryProducts([]);
        } finally {
            setLoading(false);
        }
    }

    if (categoryLoading) {
        return (
            <div className="bg-white min-h-screen flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-allegro-orange" />
            </div>
        );
    }

    if (errorState || !category) {
        return (
            <div className="bg-white min-h-screen flex flex-col items-center justify-center gap-4 px-4">
                <h2 className="text-2xl font-bold text-gray-900">
                    {errorState || 'Category not found'}
                </h2>
                <p className="text-gray-600 text-center max-w-md">
                    Could not load &quot;{categorySlug}&quot;. Check that the backend API is running.
                </p>
                <div className="flex gap-3 mt-2">
                    <button
                        onClick={() => window.location.reload()}
                        className="px-6 py-2 bg-allegro-orange text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                        Retry
                    </button>
                    <Link href="/" className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                        Home
                    </Link>
                </div>
            </div>
        );
    }

    const displayName = subcategory ? subcategory.name : category.name;

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.1 },
        },
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.5 },
        },
    };

    return (
        <div className="bg-white min-h-screen">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="mb-8"
                >
                    {/* Breadcrumb */}
                    <nav className="mb-4">
                        <div className="flex items-center space-x-2 text-sm text-gray-500">
                            <Link href="/" className="hover:text-allegro-orange transition-colors">
                                {t('home.hero.title')}
                            </Link>
                            <ChevronRight className="h-3.5 w-3.5" />
                            {subcategory ? (
                                <>
                                    <Link
                                        href={`/category/${category.slug}`}
                                        className="hover:text-allegro-orange transition-colors"
                                    >
                                        {category.name}
                                    </Link>
                                    <ChevronRight className="h-3.5 w-3.5" />
                                    <span className="text-gray-900">{subcategory.name}</span>
                                </>
                            ) : (
                                <span className="text-gray-900">{category.name}</span>
                            )}
                        </div>
                    </nav>

                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">{displayName}</h1>
                            <p className="text-gray-600 mt-2">
                                {categoryProducts.length} {categoryProducts.length !== 1 ? t('common.products') : t('common.product')} {t('common.productsFound')}
                            </p>
                        </div>

                        {/* View Mode Toggle */}
                        <div className="flex items-center space-x-2">
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`p-2 rounded-lg transition-colors ${viewMode === 'grid'
                                    ? 'bg-allegro-orange text-white'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                            >
                                <Grid className="h-5 w-5" />
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={`p-2 rounded-lg transition-colors ${viewMode === 'list'
                                    ? 'bg-allegro-orange text-white'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                            >
                                <List className="h-5 w-5" />
                            </button>
                        </div>
                    </div>
                </motion.div>

                {/* Filters and Sorting */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className="mb-8 bg-gray-50 p-4 rounded-lg"
                >
                    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                        <button
                            onClick={() => setShowFilters(!showFilters)}
                            className="flex items-center space-x-2 text-gray-700 hover:text-allegro-orange transition-colors"
                        >
                            <Filter className="h-5 w-5" />
                            <span>{t('common.filters')}</span>
                            <ChevronDown className={`h-4 w-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
                        </button>

                        <div className="flex items-center space-x-2">
                            <span className="text-sm text-gray-600">{t('common.sortBy')}</span>
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-allegro-orange focus:border-transparent outline-none"
                            >
                                <option value="featured">{t('common.featured')}</option>
                                <option value="price-low">{t('common.priceLowToHigh')}</option>
                                <option value="price-high">{t('common.priceHighToLow')}</option>
                                <option value="rating">{t('common.highestRated')}</option>
                                <option value="newest">{t('common.newest')}</option>
                            </select>
                        </div>
                    </div>

                    {/* Filter Panel */}
                    {showFilters && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4 pt-4 border-t border-gray-200"
                        >
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {/* Price Range */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('common.priceRange')}
                                    </label>
                                    <div className="flex items-center space-x-2">
                                        <input
                                            type="number"
                                            value={priceRange.min}
                                            onChange={(e) => setPriceRange({ ...priceRange, min: Number(e.target.value) })}
                                            className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                                            placeholder={t('common.min')}
                                        />
                                        <span className="text-gray-500">to</span>
                                        <input
                                            type="number"
                                            value={priceRange.max >= NO_MAX_PRICE ? '' : priceRange.max}
                                            onChange={(e) => setPriceRange({ ...priceRange, max: e.target.value === '' ? NO_MAX_PRICE : Number(e.target.value) })}
                                            className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                                            placeholder={t('common.max')}
                                        />
                                    </div>
                                </div>

                                {/* Availability */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {t('common.availability')}
                                    </label>
                                    <label className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={inStockOnly}
                                            onChange={(e) => setInStockOnly(e.target.checked)}
                                            className="h-4 w-4 text-allegro-orange focus:ring-allegro-orange border-gray-300 rounded"
                                        />
                                        <span className="ml-2 text-sm text-gray-700">{t('common.inStockOnly')}</span>
                                    </label>
                                </div>

                                {/* Subcategories */}
                                {!subcategory && subcategories.length > 0 && (
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            {t('common.subcategories')}
                                        </label>
                                        <div className="space-y-1">
                                            {subcategories.map((sub) => (
                                                <Link
                                                    key={sub._id}
                                                    href={`/category/${category.slug}/${sub.slug}`}
                                                    className="flex items-center text-sm text-gray-700 hover:text-allegro-orange transition-colors py-1"
                                                >
                                                    <ChevronRight className="h-3.5 w-3.5 mr-1" />
                                                    {sub.name}
                                                    {sub.productCount > 0 && (
                                                        <span className="ml-auto text-xs text-gray-400">({sub.productCount})</span>
                                                    )}
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}
                </motion.div>

                {/* Products Grid */}
                {loading ? (
                    <div className="flex items-center justify-center py-16">
                        <Loader2 className="h-8 w-8 animate-spin text-allegro-orange" />
                    </div>
                ) : (
                    <motion.div
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                        className={`grid gap-6 ${viewMode === 'grid'
                            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                            : 'grid-cols-1'
                        }`}
                    >
                        {categoryProducts.map((product) => (
                            <motion.div key={product.id} variants={itemVariants}>
                                {viewMode === 'grid' ? (
                                    <ProductCard product={product} />
                                ) : (
                                    <div className="bg-white border border-gray-200 rounded-lg p-6 flex items-center space-x-6 hover:shadow-lg transition-shadow">
                                        <Image
                                            src={product.image}
                                            alt={product.title}
                                            width={96}
                                            height={96}
                                            className="w-24 h-24 object-cover rounded-lg"
                                            unoptimized
                                        />
                                        <div className="flex-1">
                                            <h3 className="text-lg font-medium text-gray-900 mb-2">{product.title}</h3>
                                            <p className="text-gray-600 text-sm mb-2">{t('product.by')} {product.seller.name}</p>
                                            <div className="flex items-center space-x-4">
                                                <span className="text-xl font-bold text-gray-900">
                                                    {formatPrice(product.price)}
                                                </span>
                                                <div className="flex items-center space-x-1">
                                                    <span className="text-yellow-400">★</span>
                                                    <span className="text-sm text-gray-600">
                                                        {product.rating} ({product.reviewCount})
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <button className="bg-allegro-orange text-white px-6 py-2 rounded-lg hover:bg-allegro-orange-dark transition-colors">
                                            {t('common.addToCart')}
                                        </button>
                                    </div>
                                )}
                            </motion.div>
                        ))}
                    </motion.div>
                )}

                {/* No Products Found */}
                {!loading && categoryProducts.length === 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="text-center py-16"
                    >
                        <div className="text-gray-400 mb-4">
                            <Filter className="h-16 w-16 mx-auto" />
                        </div>
                        <h3 className="text-xl font-medium text-gray-900 mb-2">
                            {currentLocale === 'fr' ? 'Aucun produit trouvé' : 'No products found'}
                        </h3>
                        <p className="text-gray-600 mb-6">
                            {currentLocale === 'fr'
                                ? 'Essayez de modifier vos filtres ou parcourez d\'autres catégories'
                                : 'Try adjusting your filters or browse other categories'}
                        </p>
                        <button
                            onClick={() => {
                                setPriceRange({ min: 0, max: NO_MAX_PRICE });
                                setInStockOnly(false);
                            }}
                            className="bg-allegro-orange text-white px-6 py-3 rounded-lg hover:bg-allegro-orange-dark transition-colors"
                        >
                            {currentLocale === 'fr' ? 'Effacer les filtres' : 'Clear Filters'}
                        </button>
                    </motion.div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex justify-center mt-10 gap-2">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                            <button
                                key={p}
                                onClick={() => setPage(p)}
                                className={`w-10 h-10 rounded-lg text-sm font-medium transition-colors ${
                                    p === page
                                        ? 'bg-allegro-orange text-white'
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                            >
                                {p}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
