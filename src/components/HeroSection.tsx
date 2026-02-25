'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { ShoppingBag, Store, Users, Zap, ArrowRight, Sparkles } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTranslations } from '@/hooks/useTranslations';

const stats = [
  { key: 'products' as const, value: '10M+', icon: ShoppingBag },
  { key: 'sellers' as const, value: '500K+', icon: Store },
  { key: 'customers' as const, value: '50M+', icon: Users },
  { key: 'uptime' as const, value: '99.9%', icon: Zap },
];

export default function HeroSection() {
  const { currentLocale } = useLanguage();
  const t = useTranslations();

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-allegro-orange via-orange-500 to-amber-600 text-white">
      {/* Decorative background elements */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute -left-40 -top-40 h-80 w-80 rounded-full bg-white/30 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="absolute right-1/4 top-1/4 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
      </div>
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          {/* Left: Content */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1, duration: 0.4 }}
              className="inline-flex items-center gap-2 rounded-full bg-white/20 backdrop-blur-sm px-4 py-2 text-sm font-medium text-white/95 mb-6"
            >
              <Sparkles className="h-4 w-4" />
              <span>{t('home.hero.badge')}</span>
            </motion.div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold tracking-tight mb-6 leading-[1.1]">
              <span className="block drop-shadow-lg">{t('home.hero.title').split(' ').slice(0, -1).join(' ')}</span>
              <span className="block bg-white/95 text-transparent bg-clip-text drop-shadow-sm">
                {t('home.hero.title').split(' ').slice(-1)[0]}
              </span>
            </h1>
            <p className="text-lg lg:text-xl text-white/90 max-w-xl mb-10 leading-relaxed">
              {t('home.hero.subtitle')}
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <Link
                  href="#featured-products"
                  className="group inline-flex items-center justify-center gap-2 bg-white text-allegro-orange px-8 py-4 rounded-xl font-semibold text-lg shadow-xl shadow-black/10 hover:shadow-2xl hover:bg-gray-50 transition-all"
                >
                  {t('home.hero.cta')}
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <Link
                  href="/category/electronics"
                  className="inline-flex items-center justify-center gap-2 border-2 border-white/90 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-white hover:text-allegro-orange transition-all"
                >
                  {t('category.electronics')}
                </Link>
              </motion.div>
            </div>
          </motion.div>

          {/* Right: Hero image with frame */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex justify-center lg:justify-end"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.35 }}
              className="relative w-full max-w-lg"
            >
              <div className="relative aspect-[4/5] max-h-[500px] rounded-3xl overflow-hidden shadow-2xl ring-4 ring-white/20">
                <Image
                  src="https://media.istockphoto.com/id/1591660312/photo/happy-portrait-and-woman-with-shopping-bags-in-studio-after-sale-promotion-or-discount-smile.jpg?s=2048x2048&w=is&k=20&c=KyOJpfAEaSpFWxDNaFnBHVnKuL15qChpgrShaW-Za8Y="
                  alt="Happy shopper with bags"
                  fill
                  className="object-cover object-center"
                  priority
                  sizes="(max-width: 1024px) 100vw, 512px"
                />
              </div>
              {/* Optional floating accent */}
              <div className="absolute -bottom-4 -right-4 h-24 w-24 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 hidden lg:block" />
            </motion.div>
          </motion.div>
        </div>

        {/* Stats bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="relative z-10 mt-14 lg:mt-20"
        >
          <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-6 lg:p-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
              {stats.map(({ key, value, icon: Icon }, i) => (
                <motion.div
                  key={key}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 + i * 0.08 }}
                  className="flex items-center gap-4"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/20">
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <div className="text-2xl lg:text-3xl font-bold tracking-tight">{value}</div>
                    <div className="text-sm text-white/80">{t(`home.stats.${key}`)}</div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
