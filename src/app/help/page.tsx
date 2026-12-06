'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HelpCircle, ChevronDown, Mail, Phone, MessageCircle, Package, CreditCard, RotateCcw, UserCircle, Store } from 'lucide-react';
import Link from 'next/link';
import { useCurrency } from '@/contexts/CurrencyContext';

const faqs = [
  {
    category: 'Orders',
    icon: Package,
    questions: [
      { q: 'How do I track my order?', a: 'Go to "My Orders" in your profile to see the real-time status and tracking information for all your orders.' },
      { q: 'Can I cancel my order?', a: 'You can cancel your order if it hasn\'t been shipped yet. Go to "My Orders", select the order, and click "Cancel Order".' },
      { q: 'How long does delivery take?', a: 'Delivery times vary by location. Standard delivery within Cameroon takes 3-7 business days. Express delivery is available in select cities.' },
    ],
  },
  {
    category: 'Payments',
    icon: CreditCard,
    questions: [
      { q: 'What payment methods are accepted?', a: 'We accept Mobile Money (MTN, Orange), bank transfers, and cash on delivery in select areas.' },
      { q: 'Is my payment information secure?', a: 'Yes, all payments are processed securely. We do not store your payment details on our servers.' },
    ],
  },
  {
    category: 'Returns & Refunds',
    icon: RotateCcw,
    questions: [
      { q: 'What is the return policy?', a: 'You can return most items within 30 days of delivery. The item must be in its original condition.' },
      { q: 'How do I request a return?', a: 'Go to "My Orders", select the order, and click "Request Return". Choose the items and reason, then submit.' },
      { q: 'When will I receive my refund?', a: 'Refunds are processed within 5-10 business days after the return is approved and the item is received.' },
    ],
  },
  {
    category: 'Account',
    icon: UserCircle,
    questions: [
      { q: 'How do I create an account?', a: 'Click "Login/Register" in the header, then select "Register" to create a new account with your email.' },
      { q: 'I forgot my password. What do I do?', a: 'Click "Forgot Password" on the login page. Enter your email and we\'ll send you a password reset link.' },
    ],
  },
  {
    category: 'Selling',
    icon: Store,
    questions: [
      { q: 'How do I become a vendor?', a: 'Register an account and select "Vendor" as your role. Submit your business information for approval.' },
      { q: 'What are the commission rates?', a: 'Standard commission is 15% per sale. This covers platform fees, payment processing, and customer support.' },
      { q: 'How do I receive payouts?', a: 'Go to your Vendor Dashboard > Payouts to request a payout. Minimum payout amount is {minPayout}.' },
    ],
  },
];

export default function HelpPage() {
  const { formatPrice } = useCurrency();
  const [openIndex, setOpenIndex] = useState<string | null>(null);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Help Center</h1>
        <p className="text-lg text-gray-600">Find answers to frequently asked questions</p>
      </div>

      {/* Contact Options */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
        <a href="mailto:support@kmercart.com" className="bg-white rounded-xl shadow-sm p-6 text-center hover:shadow-md transition group">
          <Mail className="w-8 h-8 text-allegro-orange mx-auto mb-3" />
          <h3 className="font-semibold text-gray-900">Email Support</h3>
          <p className="text-sm text-gray-500 mt-1">support@kmercart.com</p>
        </a>
        <a href="tel:+237600000000" className="bg-white rounded-xl shadow-sm p-6 text-center hover:shadow-md transition group">
          <Phone className="w-8 h-8 text-allegro-orange mx-auto mb-3" />
          <h3 className="font-semibold text-gray-900">Phone Support</h3>
          <p className="text-sm text-gray-500 mt-1">+237 6XX XXX XXX</p>
        </a>
        <div className="bg-white rounded-xl shadow-sm p-6 text-center">
          <MessageCircle className="w-8 h-8 text-allegro-orange mx-auto mb-3" />
          <h3 className="font-semibold text-gray-900">Live Chat</h3>
          <p className="text-sm text-gray-500 mt-1">Coming Soon</p>
        </div>
      </div>

      {/* FAQ Sections */}
      <div className="space-y-8">
        {faqs.map((section) => (
          <div key={section.category} className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center gap-3 p-5 border-b border-gray-200 bg-gray-50">
              <section.icon className="w-5 h-5 text-allegro-orange" />
              <h2 className="font-semibold text-gray-900">{section.category}</h2>
            </div>
            <div className="divide-y divide-gray-100">
              {section.questions.map((item, i) => {
                const key = `${section.category}-${i}`;
                const isOpen = openIndex === key;
                return (
                  <div key={key}>
                    <button
                      onClick={() => setOpenIndex(isOpen ? null : key)}
                      className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50 transition"
                    >
                      <span className="text-sm font-medium text-gray-900">{item.q}</span>
                      <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <p className="px-5 pb-5 text-sm text-gray-600">{item.a.replace('{minPayout}', formatPrice(5000))}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
