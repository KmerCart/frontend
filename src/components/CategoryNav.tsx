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
    Grid3X3
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTranslations } from '@/hooks/useTranslations';
import categories from '@/data/categories.json';
import { Category } from '@/types';

const iconMap = {
    Smartphone,
    ShirtIcon: Shirt,
    Home,
    Car,
    Dumbbell,
    Book,
    Grid3X3
};

interface DropdownPosition {
    top: number;
    left: number;
}

export default function CategoryNav() {
    const [activeCategory, setActiveCategory] = useState<string | null>(null);
    const [dropdownPosition, setDropdownPosition] = useState<DropdownPosition>({ top: 0, left: 0 });
    const categoryRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
    const { currentLocale } = useLanguage();
    const t = useTranslations();

    const getIcon = (iconName: string) => {
        const Icon = iconMap[iconName as keyof typeof iconMap] || Grid3X3;
        return Icon;
    };

    const handleMouseEnter = (categoryId: string) => {
        const element = categoryRefs.current[categoryId];
        if (element) {
            const rect = element.getBoundingClientRect();
            setDropdownPosition({
                top: rect.bottom + window.scrollY,
                left: rect.left,
            });
        }
        setActiveCategory(categoryId);
    };

    const activeSubcategories = activeCategory
        ? categories.find((c: Category) => c.id === activeCategory)?.subcategories
        : null;

    return (
        <>
            <nav className="bg-white border-b border-gray-200 sticky top-16 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center space-x-1 overflow-x-auto scrollbar-hide py-3">
                        {categories.map((category: Category) => {
                            const Icon = getIcon(category.icon);
                            return (
                                <div
                                    key={category.id}
                                    ref={(el) => { categoryRefs.current[category.id] = el; }}
                                    className="relative"
                                    onMouseEnter={() => handleMouseEnter(category.id)}
                                    onMouseLeave={() => setActiveCategory(null)}
                                >
                                    <Link
                                        href={`/category/${category.id}`}
                                        className={`flex items-center space-x-2 px-4 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap ${
                                            activeCategory === category.id
                                                ? 'text-allegro-orange bg-orange-50'
                                                : 'text-gray-700 hover:text-allegro-orange hover:bg-gray-50'
                                        }`}
                                    >
                                        <Icon className="h-4 w-4" />
                                        <span>{t(`category.${category.id}`)}</span>
                                        {category.subcategories && (
                                            <ChevronDown
                                                className={`h-4 w-4 transition-transform ${
                                                    activeCategory === category.id ? 'rotate-180' : ''
                                                }`}
                                            />
                                        )}
                                    </Link>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </nav>

            {/* Dropdown rendered outside nav to avoid overflow clipping */}
            <AnimatePresence>
                {activeCategory && activeSubcategories && (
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
                            {activeSubcategories.map((subcategory) => (
                                <Link
                                    key={subcategory}
                                    href={`/category/${activeCategory}/${subcategory.toLowerCase().replace(/\s+/g, '-')}`}
                                    className="block px-4 py-2 text-sm text-gray-700 hover:text-allegro-orange hover:bg-gray-50 transition-colors"
                                >
                                    {subcategory}
                                </Link>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
