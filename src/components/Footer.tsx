'use client';

import Link from 'next/link';
import { useTranslations } from '@/hooks/useTranslations';

export default function Footer() {
    const t = useTranslations();
    
    return (
        <footer className="bg-allegro-dark-gray text-white py-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    <div>
                        <Link href="/" className="inline-flex items-center mb-4 group">
                            <span className="inline-flex p-2 rounded-lg bg-white/5 ring-1 ring-white/10 group-hover:bg-white/10 group-hover:ring-orange-400/30 transition-all duration-300">
                                <img
                                    src="/images/kmercart.jpeg"
                                    alt="KmerCart"
                                    className="h-20 w-20 object-contain transition-transform duration-300 group-hover:scale-105"
                                />
                            </span>
                        </Link>
                        <p className="text-gray-300">
                            {t('footer.description')}
                        </p>
                    </div>
                    <div>
                        <h4 className="font-semibold mb-4">{t('footer.customerService')}</h4>
                        <ul className="space-y-2 text-gray-300">
                            <li><Link href="/help" className="hover:text-white transition-colors">{t('footer.helpCenter')}</Link></li>
                            <li><Link href="/returns" className="hover:text-white transition-colors">{t('footer.returnsRefunds')}</Link></li>
                            <li><Link href="/help" className="hover:text-white transition-colors">{t('footer.shippingInfo')}</Link></li>
                            <li><Link href="/help" className="hover:text-white transition-colors">{t('footer.contactUs')}</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="font-semibold mb-4">{t('footer.company')}</h4>
                        <ul className="space-y-2 text-gray-300">
                            <li><Link href="/about" className="hover:text-white transition-colors">{t('footer.aboutUs')}</Link></li>
                            <li><Link href="/about" className="hover:text-white transition-colors">{t('footer.careers')}</Link></li>
                            <li><Link href="/about" className="hover:text-white transition-colors">{t('footer.press')}</Link></li>
                            <li><Link href="/about" className="hover:text-white transition-colors">{t('footer.investors')}</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="font-semibold mb-4">{t('footer.legal')}</h4>
                        <ul className="space-y-2 text-gray-300">
                            <li><Link href="/privacy" className="hover:text-white transition-colors">{t('footer.privacyPolicy')}</Link></li>
                            <li><Link href="/terms" className="hover:text-white transition-colors">{t('footer.termsOfService')}</Link></li>
                            <li><Link href="/privacy" className="hover:text-white transition-colors">{t('footer.cookiePolicy')}</Link></li>
                        </ul>
                    </div>
                </div>
                <div className="border-t border-gray-600 mt-8 pt-8 text-center text-gray-300">
                    <p>{t('footer.copyright')}</p>
                </div>
            </div>
        </footer>
    );
}
