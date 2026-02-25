'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Smartphone,
    Shirt,
    Home,
    Car,
    Dumbbell,
    Book,
    ChevronDown,
    Grid3X3,
    Loader2,
    LucideIcon,
} from 'lucide-react';
import categoriesApi from '@/services/categoriesApi';
import { Category } from '@/types';

const iconMap: Record<string, LucideIcon> = {
    Smartphone,
    ShirtIcon: Shirt,
    Home,
    Car,
    Dumbbell,
    Book,
    Grid3X3,
};

/** Fallback when API returns no categories so the nav is never empty */
const FALLBACK_CATEGORIES: { slug: string; name: string; icon: string; children?: { slug: string; name: string }[] }[] = [
    { slug: 'electronics', name: 'Electronics', icon: 'Smartphone', children: [{ slug: 'smartphones', name: 'Smartphones' }, { slug: 'laptops-computers', name: 'Laptops & Computers' }, { slug: 'audio-headphones', name: 'Audio & Headphones' }, { slug: 'gaming', name: 'Gaming' }] },
    { slug: 'fashion', name: 'Fashion', icon: 'ShirtIcon', children: [{ slug: 'womens-clothing', name: "Women's Clothing" }, { slug: 'mens-clothing', name: "Men's Clothing" }, { slug: 'shoes', name: 'Shoes' }] },
    { slug: 'home-garden', name: 'Home & Garden', icon: 'Home', children: [{ slug: 'furniture', name: 'Furniture' }, { slug: 'kitchen-dining', name: 'Kitchen & Dining' }] },
    { slug: 'automotive', name: 'Automotive', icon: 'Car', children: [{ slug: 'car-parts', name: 'Car Parts' }, { slug: 'car-accessories', name: 'Car Accessories' }] },
    { slug: 'sports-outdoors', name: 'Sports & Outdoors', icon: 'Dumbbell', children: [{ slug: 'fitness-gym', name: 'Fitness & Gym' }, { slug: 'outdoor-recreation', name: 'Outdoor Recreation' }] },
    { slug: 'books-media', name: 'Books & Media', icon: 'Book', children: [{ slug: 'books', name: 'Books' }, { slug: 'stationery', name: 'Stationery' }] },
    { slug: 'health-beauty', name: 'Health & Beauty', icon: 'Grid3X3', children: [{ slug: 'skincare', name: 'Skincare' }, { slug: 'makeup', name: 'Makeup' }] },
    { slug: 'phones-accessories', name: 'Phones & Accessories', icon: 'Smartphone', children: [{ slug: 'phone-cases', name: 'Phone Cases' }, { slug: 'chargers-cables', name: 'Chargers & Cables' }] },
];

interface DropdownPosition {
    top: number;
    left: number;
}

export default function CategoryNav() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeCategory, setActiveCategory] = useState<string | null>(null);
    const [dropdownPosition, setDropdownPosition] = useState<DropdownPosition>({ top: 0, left: 0 });
    const categoryRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

    useEffect(() => {
        categoriesApi.getTree()
            .then((data) => {
                if (data && Array.isArray(data) && data.length > 0) {
                    setCategories(data as Category[]);
                }
            })
            .catch((err) => {
                console.error('Failed to load categories:', err);
            })
            .finally(() => setLoading(false));
    }, []);

    const getIcon = (iconName?: string) => {
        if (!iconName) return Grid3X3;
        return iconMap[iconName] || Grid3X3;
    };

    const handleMouseEnter = (categorySlug: string) => {
        const element = categoryRefs.current[categorySlug];
        if (element) {
            const rect = element.getBoundingClientRect();
            setDropdownPosition({
                top: rect.bottom + window.scrollY,
                left: rect.left,
            });
        }
        setActiveCategory(categorySlug);
    };

    /** Use API categories when available, otherwise fallback so nav is never empty */
    const displayCategories = categories.length > 0
        ? categories
        : FALLBACK_CATEGORIES.map((c) => ({
            _id: c.slug,
            name: c.name,
            slug: c.slug,
            icon: c.icon,
            order: 0,
            isActive: true,
            productCount: 0,
            children: c.children?.map((ch) => ({ _id: ch.slug, name: ch.name, slug: ch.slug })),
        })) as Category[];

    const activeCategoryData = activeCategory
        ? displayCategories.find((c) => c.slug === activeCategory)
        : null;
    const activeChildren = activeCategoryData?.children;

    return (
        <>
            <nav className="bg-white border-b border-gray-200 sticky top-16 z-50 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center space-x-1 overflow-x-auto scrollbar-hide py-3 min-h-[52px]">
                        {loading ? (
                            <div className="flex items-center justify-center w-full py-1">
                                <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                            </div>
                        ) : (
                            displayCategories.map((category) => {
                                const Icon = getIcon(category.icon);
                                return (
                                    <div
                                        key={category._id || category.slug}
                                        ref={(el) => { categoryRefs.current[category.slug] = el; }}
                                        className="relative"
                                        onMouseEnter={() => handleMouseEnter(category.slug)}
                                        onMouseLeave={() => setActiveCategory(null)}
                                    >
                                        <Link
                                            href={`/category/${category.slug}`}
                                            className={`flex items-center space-x-2 px-4 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap ${
                                                activeCategory === category.slug
                                                    ? 'text-allegro-orange bg-orange-50'
                                                    : 'text-gray-700 hover:text-allegro-orange hover:bg-gray-50'
                                            }`}
                                        >
                                            <Icon className="h-4 w-4" />
                                            <span>{category.name}</span>
                                            {category.children && category.children.length > 0 && (
                                                <ChevronDown
                                                    className={`h-4 w-4 transition-transform ${
                                                        activeCategory === category.slug ? 'rotate-180' : ''
                                                    }`}
                                                />
                                            )}
                                        </Link>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </nav>

            {/* Dropdown rendered outside nav to avoid overflow clipping */}
            <AnimatePresence>
                {activeCategory && activeChildren && activeChildren.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.15 }}
                        className="fixed w-56 bg-white rounded-lg shadow-xl border border-gray-200 z-[9999]"
                        style={{
                            top: dropdownPosition.top + 4,
                            left: dropdownPosition.left,
                        }}
                        onMouseEnter={() => setActiveCategory(activeCategory)}
                        onMouseLeave={() => setActiveCategory(null)}
                    >
                        <div className="py-2">
                            {activeChildren.map((child) => (
                                <Link
                                    key={child._id}
                                    href={`/category/${activeCategory}/${child.slug}`}
                                    className="block px-4 py-2 text-sm text-gray-700 hover:text-allegro-orange hover:bg-gray-50 transition-colors"
                                >
                                    {child.name}
                                </Link>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
