import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Header from '@/components/Header';
import CategoryNav from '@/components/CategoryNav';
import Footer from '@/components/Footer';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { CurrencyProvider } from '@/contexts/CurrencyContext';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
    title: 'KmerCart - Modern E-commerce Marketplace',
    description: 'Discover amazing products from trusted sellers worldwide. Shop electronics, fashion, home goods and more.',
    keywords: 'ecommerce, marketplace, online shopping, electronics, fashion, krakow, poland',
    icons: {
        icon: '/images/kmercart.jpeg',
        apple: '/images/kmercart.jpeg',
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="fr">
            <head>
                <link rel="preconnect" href="https://accounts.google.com" />
            </head>
            <body className={inter.className}>
                <LanguageProvider>
                    <CurrencyProvider>
                        <ToastProvider>
                            <Header />
                            <CategoryNav />
                            <main className="min-h-screen bg-allegro-gray">
                                {children}
                            </main>
                            <Footer />
                        </ToastProvider>
                    </CurrencyProvider>
                </LanguageProvider>
            </body>
        </html>
    );
}
