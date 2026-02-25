'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Home, Search, ArrowLeft } from 'lucide-react';

export default function NotFound() {
    return (
        <div className="min-h-screen bg-white flex items-center justify-center px-4">
            <div className="max-w-lg w-full text-center">
                {/* Animated 404 */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                    className="mb-8"
                >
                    <h1 className="text-[120px] sm:text-[160px] font-black text-gray-100 leading-none select-none">
                        404
                    </h1>
                </motion.div>

                {/* Logo */}
                <Link href="/" className="inline-block mb-6 group">
                    <span className="inline-flex p-3 rounded-xl bg-gray-50 ring-1 ring-gray-200 group-hover:ring-allegro-orange/50 group-hover:shadow-md transition-all duration-300">
                        <img src="/images/kmercart.jpeg" alt="KmerCart" className="h-20 w-20 object-contain mx-auto group-hover:scale-105 transition-transform duration-300" />
                    </span>
                </Link>
                {/* Message */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                >
                    <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">
                        Page introuvable
                    </h2>
                    <p className="text-gray-500 mb-10 max-w-md mx-auto">
                        Désolé, la page que vous recherchez n&apos;existe pas ou a été déplacée.
                    </p>
                </motion.div>

                {/* Actions */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="flex flex-col sm:flex-row items-center justify-center gap-3"
                >
                    <Link
                        href="/"
                        className="flex items-center gap-2 bg-allegro-orange text-white px-6 py-3 rounded-xl font-medium hover:bg-allegro-orange-dark transition-colors w-full sm:w-auto justify-center"
                    >
                        <Home className="h-4 w-4" />
                        Accueil
                    </Link>
                    <Link
                        href="/search"
                        className="flex items-center gap-2 bg-gray-100 text-gray-700 px-6 py-3 rounded-xl font-medium hover:bg-gray-200 transition-colors w-full sm:w-auto justify-center"
                    >
                        <Search className="h-4 w-4" />
                        Rechercher
                    </Link>
                    <button
                        onClick={() => window.history.back()}
                        className="flex items-center gap-2 text-gray-500 px-6 py-3 rounded-xl font-medium hover:text-gray-700 hover:bg-gray-50 transition-colors w-full sm:w-auto justify-center"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Retour
                    </button>
                </motion.div>
            </div>
        </div>
    );
}
