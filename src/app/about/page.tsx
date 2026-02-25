'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ShoppingBag, Users, Globe, Shield, Truck, HeadphonesIcon } from 'lucide-react';

export default function AboutPage() {
  const features = [
    { icon: ShoppingBag, title: 'Wide Selection', description: 'Thousands of products from trusted vendors across Cameroon and beyond.' },
    { icon: Shield, title: 'Secure Shopping', description: 'Your payments and personal data are protected with industry-standard encryption.' },
    { icon: Truck, title: 'Fast Delivery', description: 'Reliable delivery partners ensuring your orders arrive on time.' },
    { icon: HeadphonesIcon, title: '24/7 Support', description: 'Our customer service team is always ready to help you.' },
    { icon: Users, title: 'Vendor Community', description: 'We empower local businesses to reach customers nationwide.' },
    { icon: Globe, title: 'Bilingual Platform', description: 'Available in both English and French for all Cameroonians.' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-16">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">About KmerCart</h1>
        <p className="text-xl text-gray-600 max-w-3xl mx-auto">
          KmerCart is Cameroon&apos;s premier e-commerce marketplace, connecting buyers with trusted local and international vendors.
          We&apos;re building the future of online shopping in Central Africa.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
        {features.map((feature, i) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white rounded-xl shadow-sm p-6 text-center"
          >
            <div className="w-14 h-14 bg-allegro-orange/10 rounded-xl flex items-center justify-center mx-auto mb-4">
              <feature.icon className="w-7 h-7 text-allegro-orange" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">{feature.title}</h3>
            <p className="text-sm text-gray-600">{feature.description}</p>
          </motion.div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm p-8 mb-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Our Mission</h2>
        <p className="text-gray-600 leading-relaxed mb-4">
          At KmerCart, we believe every Cameroonian deserves access to quality products at fair prices.
          Our mission is to democratize e-commerce by providing a platform that is accessible, reliable, and affordable.
        </p>
        <p className="text-gray-600 leading-relaxed">
          We support local entrepreneurs by giving them the tools and reach they need to grow their businesses,
          while ensuring our customers enjoy a world-class shopping experience with secure payments, fast delivery,
          and responsive customer support.
        </p>
      </div>

      <div className="bg-gradient-to-r from-allegro-orange to-orange-600 rounded-xl p-8 text-white text-center">
        <h2 className="text-2xl font-bold mb-3">Want to sell on KmerCart?</h2>
        <p className="text-orange-100 mb-6">Join our growing community of vendors and reach thousands of customers.</p>
        <Link href="/register" className="inline-block px-8 py-3 bg-white text-allegro-orange font-semibold rounded-lg hover:bg-gray-100 transition">
          Become a Vendor
        </Link>
      </div>
    </div>
  );
}
