'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useTranslations } from '@/hooks/useTranslations';

/**
 * Text-only homepage hero: no stock photography and no marketing figures,
 * just the message and the two ways into the catalogue.
 */
export default function HeroSection() {
  const t = useTranslations();

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-green-700 via-emerald-600 to-teal-500 text-white">
      {/* Decorative background elements */}
      <div className="absolute inset-0 opacity-20" aria-hidden="true">
        <div className="absolute -left-40 -top-40 h-80 w-80 rounded-full bg-white/30 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl" />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 text-center"
      >
        <div className="inline-flex items-center gap-2 rounded-full bg-white/20 backdrop-blur-sm px-4 py-2 text-sm font-medium text-white/95 mb-6">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>{t('home.hero.badge')}</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-5 leading-[1.1] drop-shadow-lg">
          {t('home.hero.title')}
        </h1>
        <p className="text-lg lg:text-xl text-white/90 max-w-xl mx-auto mb-9 leading-relaxed">
          {t('home.hero.subtitle')}
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
            <Link
              href="#featured-products"
              className="group inline-flex w-full sm:w-auto items-center justify-center gap-2 bg-white text-allegro-orange px-8 py-4 rounded-xl font-semibold text-lg shadow-xl shadow-black/10 hover:shadow-2xl hover:bg-gray-50 transition-all"
            >
              {t('home.hero.cta')}
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </motion.div>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
            <Link
              href="/category/electronics"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 border-2 border-white/90 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-white hover:text-allegro-orange transition-all"
            >
              {t('category.electronics')}
            </Link>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
