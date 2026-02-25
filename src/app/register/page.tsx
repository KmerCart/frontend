'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Mail, Lock, User, ArrowLeft } from 'lucide-react';
import authService from '@/services/auth.service';
import SocialLoginButtons from '@/components/SocialLoginButtons';
import { useTranslations } from '@/hooks/useTranslations';

export default function RegisterPage() {
    const router = useRouter();
    const t = useTranslations();
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: 'customer', // 'customer' or 'vendor'
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [agreeToTerms, setAgreeToTerms] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Validate passwords match
        if (formData.password !== formData.confirmPassword) {
            setError(t('auth.passwordsDoNotMatch'));
            return;
        }

        // Validate password strength
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;
        if (!passwordRegex.test(formData.password)) {
            setError(t('auth.passwordMustMeetRequirements'));
            return;
        }

        setLoading(true);

        try {
            const { confirmPassword, ...registrationData } = formData;
            await authService.register(registrationData as any);

            // Redirect to home or dashboard after successful registration
            router.push('/');
        } catch (err: any) {
            console.error('Registration error:', err);
            setError(err.response?.data?.message || t('auth.registrationFailed'));
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    return (
        <div className="min-h-screen bg-allegro-gray flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="max-w-md w-full space-y-8"
            >
                {/* Back Button */}
                <Link href="/">
                    <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        className="flex items-center space-x-2 text-gray-600 hover:text-allegro-orange transition-colors mb-4"
                    >
                        <ArrowLeft className="h-5 w-5" />
                        <span>{t('common.backToStore')}</span>
                    </motion.button>
                </Link>

                {/* Header */}
                <div className="text-center">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.6, delay: 0.2 }}
                    >
                        <Link href="/" className="inline-block mb-4 group">
                            <span className="inline-flex p-4 rounded-2xl bg-white shadow-lg ring-2 ring-orange-100 group-hover:shadow-xl group-hover:ring-orange-200 transition-all duration-300">
                                <img src="/images/kmercart.jpeg" alt="KmerCart" className="h-24 w-24 object-contain mx-auto group-hover:scale-105 transition-transform duration-300" />
                            </span>
                        </Link>
                        <h2 className="text-2xl font-bold text-gray-900">{t('auth.createAccount')}</h2>
                        <p className="mt-2 text-gray-600">
                            {t('auth.alreadyHaveAccount')}{' '}
                            <Link href="/login" className="font-medium text-allegro-orange hover:text-allegro-orange-dark transition-colors">
                                {t('auth.signInHere')}
                            </Link>
                        </p>
                    </motion.div>
                </div>

                {/* Registration Form */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.6, delay: 0.4 }}
                    className="bg-white rounded-lg shadow-lg p-8"
                >
                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Role Selection */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-3">
                                {t('auth.registerAs')}
                            </label>
                            <div className="grid grid-cols-2 gap-4">
                                <motion.button
                                    type="button"
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => setFormData({ ...formData, role: 'customer' })}
                                    className={`p-4 border-2 rounded-lg text-center transition-all ${
                                        formData.role === 'customer'
                                            ? 'border-allegro-orange bg-orange-50 text-allegro-orange'
                                            : 'border-gray-300 hover:border-gray-400'
                                    }`}
                                >
                                    <div className="font-semibold mb-1">Customer</div>
                                    <div className="text-xs text-gray-600">Browse and buy products</div>
                                </motion.button>
                                <motion.button
                                    type="button"
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => setFormData({ ...formData, role: 'vendor' })}
                                    className={`p-4 border-2 rounded-lg text-center transition-all ${
                                        formData.role === 'vendor'
                                            ? 'border-allegro-orange bg-orange-50 text-allegro-orange'
                                            : 'border-gray-300 hover:border-gray-400'
                                    }`}
                                >
                                    <div className="font-semibold mb-1">Vendor</div>
                                    <div className="text-xs text-gray-600">Sell your products</div>
                                </motion.button>
                            </div>
                        </div>

                        {/* Name Fields */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-2">
                                    {t('auth.firstName')}
                                </label>
                                <div className="relative">
                                    <input
                                        id="firstName"
                                        name="firstName"
                                        type="text"
                                        required
                                        value={formData.firstName}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-3 pl-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-allegro-orange focus:border-transparent outline-none transition-all"
                                        placeholder={t('auth.firstNamePlaceholder')}
                                    />
                                    <User className="absolute left-4 top-3.5 h-5 w-5 text-gray-400" />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-2">
                                    {t('auth.lastName')}
                                </label>
                                <div className="relative">
                                    <input
                                        id="lastName"
                                        name="lastName"
                                        type="text"
                                        required
                                        value={formData.lastName}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-3 pl-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-allegro-orange focus:border-transparent outline-none transition-all"
                                        placeholder={t('auth.lastNamePlaceholder')}
                                    />
                                    <User className="absolute left-4 top-3.5 h-5 w-5 text-gray-400" />
                                </div>
                            </div>
                        </div>

                        {/* Email Field */}
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                                {t('auth.emailAddress')}
                            </label>
                            <div className="relative">
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 pl-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-allegro-orange focus:border-transparent outline-none transition-all"
                                    placeholder={t('auth.enterEmail')}
                                />
                                <Mail className="absolute left-4 top-3.5 h-5 w-5 text-gray-400" />
                            </div>
                        </div>

                        {/* Password Field */}
                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                                {t('auth.password')}
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    name="password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    required
                                    value={formData.password}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 pl-12 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-allegro-orange focus:border-transparent outline-none transition-all"
                                    placeholder={t('auth.createPassword')}
                                />
                                <Lock className="absolute left-4 top-3.5 h-5 w-5 text-gray-400" />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-3.5 text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                </button>
                            </div>
                        </div>

                        {/* Confirm Password Field */}
                        <div>
                            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                                {t('auth.confirmPassword')}
                            </label>
                            <div className="relative">
                                <input
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    required
                                    value={formData.confirmPassword}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 pl-12 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-allegro-orange focus:border-transparent outline-none transition-all"
                                    placeholder={t('auth.confirmYourPassword')}
                                />
                                <Lock className="absolute left-4 top-3.5 h-5 w-5 text-gray-400" />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    className="absolute right-4 top-3.5 text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                </button>
                            </div>
                        </div>

                        {/* Error Message */}
                        {error && (
                            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                                {error}
                            </div>
                        )}

                        {/* Password Requirements */}
                        <div className="text-sm text-gray-600">
                            <p className="mb-2">{t('auth.passwordRequirements')}</p>
                            <ul className="list-disc list-inside space-y-1">
                                <li>{t('auth.atLeast8Chars')}</li>
                                <li>{t('auth.oneUppercase')}</li>
                                <li>{t('auth.oneLowercase')}</li>
                                <li>{t('auth.oneNumber')}</li>
                                <li>{t('auth.oneSpecialChar')}</li>
                            </ul>
                        </div>

                        {/* Terms Agreement */}
                        <div className="flex items-start">
                            <input
                                id="agree-terms"
                                name="agree-terms"
                                type="checkbox"
                                checked={agreeToTerms}
                                onChange={(e) => setAgreeToTerms(e.target.checked)}
                                className="mt-1 h-4 w-4 text-allegro-orange focus:ring-allegro-orange border-gray-300 rounded"
                            />
                            <label htmlFor="agree-terms" className="ml-2 block text-sm text-gray-700">
                                {t('auth.agreeToTerms')}{' '}
                                <Link href="/terms" className="text-allegro-orange hover:text-allegro-orange-dark transition-colors">
                                    {t('auth.termsOfService')}
                                </Link>{' '}
                                {t('common.and')}{' '}
                                <Link href="/privacy" className="text-allegro-orange hover:text-allegro-orange-dark transition-colors">
                                    {t('auth.privacyPolicy')}
                                </Link>
                            </label>
                        </div>

                        {/* Submit Button */}
                        <motion.button
                            whileHover={{ scale: loading ? 1 : 1.02 }}
                            whileTap={{ scale: loading ? 1 : 0.98 }}
                            type="submit"
                            disabled={!agreeToTerms || loading}
                            className={`w-full py-3 px-4 rounded-lg font-medium text-lg transition-colors focus:outline-none focus:ring-2 focus:ring-allegro-orange focus:ring-offset-2 ${agreeToTerms && !loading
                                ? 'bg-allegro-orange text-white hover:bg-allegro-orange-dark'
                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                }`}
                        >
                            {loading ? t('auth.creatingAccount') : t('auth.createAccountButton')}
                        </motion.button>
                    </form>

                    {/* Divider */}
                    <div className="mt-6">
                        <div className="relative h-5">
                            <div className="absolute inset-0 flex items-center pointer-events-none">
                                <div className="w-full border-t border-gray-300" />
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="px-2 bg-white text-gray-500">{t('auth.orSignUpWith')}</span>
                            </div>
                        </div>

                        <SocialLoginButtons mode="register" googleLabel="Google" />
                    </div>
                </motion.div>
            </motion.div>
        </div>
    );
}
