"use client";

import { useRouter, useParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import authService from '@/services/auth.service';
import vendorApi, { Product } from '@/services/vendorApi';
import uploadApi from '@/services/uploadApi';
import Toast from '@/components/Toast';
import { useCurrency } from '@/contexts/CurrencyContext';

export default function EditProductPage() {
    const { currency } = useCurrency();
    const router = useRouter();
    const params = useParams();
    const productId = params.id as string;

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [toast, setToast] = useState('');
    const [product, setProduct] = useState<Product | null>(null);
    const [uploadedImages, setUploadedImages] = useState<string[]>([]);
    const [mainImageUrl, setMainImageUrl] = useState('');
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        shortDescription: '',
        price: '',
        originalPrice: '',
        discount: '',
        sku: '',
        stock: '',
        lowStockThreshold: '',
        tags: '',
        isFeatured: false,
        isActive: true,
        weight: '',
        metaTitle: '',
        metaDescription: '',
        keywords: '',
    });

    useEffect(() => {
        const user = authService.getCurrentUser();
        if (!user || user.role !== 'vendor') {
            router.replace('/');
            return;
        }
        fetchProduct();
    }, [router, productId]);

    async function fetchProduct() {
        try {
            setLoading(true);
            const data = await vendorApi.getProduct(productId);
            setProduct(data);

            // Set uploaded images from product
            setUploadedImages(data.images || []);
            setMainImageUrl(data.mainImage || data.images?.[0] || '');

            // Populate form
            setFormData({
                name: data.name,
                description: data.description,
                shortDescription: data.shortDescription || '',
                price: data.price.toString(),
                originalPrice: data.originalPrice?.toString() || '',
                discount: data.discount?.toString() || '',
                sku: data.sku,
                stock: data.stock.toString(),
                lowStockThreshold: data.lowStockThreshold.toString(),
                tags: data.tags.join(', '),
                isFeatured: data.isFeatured,
                isActive: data.isActive,
                weight: data.weight?.toString() || '',
                metaTitle: data.seo?.metaTitle || '',
                metaDescription: data.seo?.metaDescription || '',
                keywords: data.seo?.keywords?.join(', ') || '',
            });
        } catch (err: any) {
            console.error('Failed to load product', err);
            setToast(err.response?.data?.message || 'Failed to load product');
        } finally {
            setLoading(false);
        }
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        if (type === 'checkbox') {
            const checked = (e.target as HTMLInputElement).checked;
            setFormData(prev => ({ ...prev, [name]: checked }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        if (uploadedImages.length + files.length > 10) {
            setToast('Maximum 10 images allowed');
            return;
        }

        setUploading(true);
        try {
            const fileArray = Array.from(files);
            const result = await uploadApi.uploadMultipleImages(fileArray);

            const newImageUrls = result.files.map(f => f.url);
            setUploadedImages(prev => [...prev, ...newImageUrls]);

            // Set first image as main image if not set
            if (!mainImageUrl && newImageUrls.length > 0) {
                setMainImageUrl(newImageUrls[0]);
            }

            setToast(`${files.length} image(s) uploaded successfully`);
        } catch (err: any) {
            console.error('Failed to upload images', err);
            setToast(err.response?.data?.error || 'Failed to upload images');
        } finally {
            setUploading(false);
            // Reset file input
            e.target.value = '';
        }
    };

    const handleRemoveImage = (url: string) => {
        setUploadedImages(prev => prev.filter(img => img !== url));
        if (mainImageUrl === url) {
            const remaining = uploadedImages.filter(img => img !== url);
            setMainImageUrl(remaining[0] || '');
        }
    };

    const handleSetMainImage = (url: string) => {
        setMainImageUrl(url);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name || !formData.description || !formData.price || !formData.sku || !formData.stock) {
            setToast('Please fill in all required fields');
            return;
        }

        setSaving(true);
        try {
            const productData: any = {
                name: formData.name,
                description: formData.description,
                shortDescription: formData.shortDescription || undefined,
                price: parseFloat(formData.price),
                originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : undefined,
                discount: formData.discount ? parseFloat(formData.discount) : undefined,
                sku: formData.sku,
                stock: parseInt(formData.stock),
                lowStockThreshold: parseInt(formData.lowStockThreshold),
                images: uploadedImages,
                mainImage: mainImageUrl || uploadedImages[0] || undefined,
                tags: formData.tags ? formData.tags.split(',').map(tag => tag.trim()).filter(Boolean) : [],
                isFeatured: formData.isFeatured,
                isActive: formData.isActive,
                weight: formData.weight ? parseFloat(formData.weight) : undefined,
                seo: {
                    metaTitle: formData.metaTitle || undefined,
                    metaDescription: formData.metaDescription || undefined,
                    keywords: formData.keywords ? formData.keywords.split(',').map(kw => kw.trim()).filter(Boolean) : [],
                },
            };

            await vendorApi.updateProduct(productId, productData);
            setToast(
                product?.approvalStatus === 'rejected'
                    ? 'Product resubmitted for admin approval'
                    : 'Product updated successfully!'
            );

            setTimeout(() => {
                router.push('/vendor/products');
            }, 1500);
        } catch (err: any) {
            console.error('Failed to update product', err);
            setToast(err.response?.data?.message || 'Failed to update product. Please try again.');
            setSaving(false);
        }
    };

    async function handleUpdateStock() {
        const newStock = prompt('Enter new stock quantity:', formData.stock);
        if (newStock === null) return;

        const stockNum = parseInt(newStock);
        if (isNaN(stockNum) || stockNum < 0) {
            setToast('Invalid stock quantity');
            return;
        }

        try {
            await vendorApi.updateProductStock(productId, stockNum);
            setFormData(prev => ({ ...prev, stock: stockNum.toString() }));
            setToast('Stock updated successfully');
        } catch (err: any) {
            console.error('Failed to update stock', err);
            setToast(err.response?.data?.message || 'Failed to update stock');
        }
    }

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <p className="text-gray-500">Loading product...</p>
            </div>
        );
    }

    if (!product) {
        return (
            <div className="max-w-4xl mx-auto py-8 px-4">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
                    <h3 className="font-semibold mb-2">Product Not Found</h3>
                    <p>The product you&apos;re looking for doesn&apos;t exist or you don&apos;t have access to it.</p>
                    <button
                        onClick={() => router.push('/vendor/products')}
                        className="mt-3 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
                    >
                        Back to Products
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto py-8 px-4">
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-allegro-orange">Edit Product</h1>
                    <p className="text-gray-600 mt-1">Update product details</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={handleUpdateStock}
                        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                    >
                        Quick Stock Update
                    </button>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 bg-white border rounded-lg p-6 shadow-sm">
                {/* Basic Information */}
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold border-b pb-2">Basic Information</h2>

                    <div>
                        <label htmlFor="name" className="block text-sm font-medium mb-1">
                            Product Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="name"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            className="w-full border p-2 rounded focus-ring"
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="shortDescription" className="block text-sm font-medium mb-1">
                            Short Description
                        </label>
                        <input
                            id="shortDescription"
                            name="shortDescription"
                            value={formData.shortDescription}
                            onChange={handleChange}
                            className="w-full border p-2 rounded focus-ring"
                        />
                    </div>

                    <div>
                        <label htmlFor="description" className="block text-sm font-medium mb-1">
                            Full Description <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            id="description"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows={5}
                            className="w-full border p-2 rounded focus-ring"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="sku" className="block text-sm font-medium mb-1">
                                SKU <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="sku"
                                name="sku"
                                value={formData.sku}
                                onChange={handleChange}
                                className="w-full border p-2 rounded focus-ring bg-gray-50"
                                required
                                disabled
                            />
                            <p className="text-xs text-gray-500 mt-1">SKU cannot be changed</p>
                        </div>

                        <div>
                            <label htmlFor="tags" className="block text-sm font-medium mb-1">
                                Tags (comma-separated)
                            </label>
                            <input
                                id="tags"
                                name="tags"
                                value={formData.tags}
                                onChange={handleChange}
                                className="w-full border p-2 rounded focus-ring"
                            />
                        </div>
                    </div>
                </div>

                {/* Pricing */}
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold border-b pb-2">Pricing</h2>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label htmlFor="price" className="block text-sm font-medium mb-1">
                                Price ({currency.symbol}) <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="price"
                                name="price"
                                type="number"
                                step="0.01"
                                value={formData.price}
                                onChange={handleChange}
                                className="w-full border p-2 rounded focus-ring"
                                required
                            />
                        </div>

                        <div>
                            <label htmlFor="originalPrice" className="block text-sm font-medium mb-1">
                                Original Price ({currency.symbol})
                            </label>
                            <input
                                id="originalPrice"
                                name="originalPrice"
                                type="number"
                                step="0.01"
                                value={formData.originalPrice}
                                onChange={handleChange}
                                className="w-full border p-2 rounded focus-ring"
                            />
                        </div>

                        <div>
                            <label htmlFor="discount" className="block text-sm font-medium mb-1">
                                Discount (%)
                            </label>
                            <input
                                id="discount"
                                name="discount"
                                type="number"
                                step="0.01"
                                min="0"
                                max="100"
                                value={formData.discount}
                                onChange={handleChange}
                                className="w-full border p-2 rounded focus-ring"
                            />
                        </div>
                    </div>
                </div>

                {/* Inventory */}
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold border-b pb-2">Inventory</h2>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label htmlFor="stock" className="block text-sm font-medium mb-1">
                                Stock Quantity <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="stock"
                                name="stock"
                                type="number"
                                value={formData.stock}
                                onChange={handleChange}
                                className="w-full border p-2 rounded focus-ring"
                                required
                            />
                        </div>

                        <div>
                            <label htmlFor="lowStockThreshold" className="block text-sm font-medium mb-1">
                                Low Stock Alert
                            </label>
                            <input
                                id="lowStockThreshold"
                                name="lowStockThreshold"
                                type="number"
                                value={formData.lowStockThreshold}
                                onChange={handleChange}
                                className="w-full border p-2 rounded focus-ring"
                            />
                        </div>

                        <div>
                            <label htmlFor="weight" className="block text-sm font-medium mb-1">
                                Weight (kg)
                            </label>
                            <input
                                id="weight"
                                name="weight"
                                type="number"
                                step="0.01"
                                value={formData.weight}
                                onChange={handleChange}
                                className="w-full border p-2 rounded focus-ring"
                            />
                        </div>
                    </div>
                </div>

                {/* Product Images */}
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold border-b pb-2">Product Images</h2>

                    <div>
                        <label htmlFor="imageUpload" className="block text-sm font-medium mb-1">
                            Upload Images (Max 10 images, 5MB each)
                        </label>
                        <input
                            id="imageUpload"
                            type="file"
                            accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                            multiple
                            onChange={handleImageUpload}
                            className="w-full border p-2 rounded focus-ring"
                            disabled={uploading}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Accepted formats: JPG, PNG, GIF, WEBP. Max size: 5MB per image.
                        </p>
                    </div>

                    {uploading && (
                        <div className="flex items-center gap-2 text-blue-600">
                            <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <span>Uploading images...</span>
                        </div>
                    )}

                    {/* Image Preview Grid */}
                    {uploadedImages.length > 0 ? (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {uploadedImages.map((url, index) => (
                                <div key={index} className="relative group">
                                    <img
                                        src={url}
                                        alt={`Product ${index + 1}`}
                                        className={`w-full h-32 object-cover rounded border-2 ${
                                            mainImageUrl === url ? 'border-allegro-orange' : 'border-gray-300'
                                        }`}
                                    />
                                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all rounded flex items-center justify-center gap-2">
                                        {mainImageUrl !== url && (
                                            <button
                                                type="button"
                                                onClick={() => handleSetMainImage(url)}
                                                className="opacity-0 group-hover:opacity-100 bg-blue-600 text-white px-2 py-1 rounded text-xs"
                                            >
                                                Set Main
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveImage(url)}
                                            className="opacity-0 group-hover:opacity-100 bg-red-600 text-white px-2 py-1 rounded text-xs"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                    {mainImageUrl === url && (
                                        <span className="absolute top-2 right-2 bg-allegro-orange text-white px-2 py-0.5 rounded text-xs font-medium">
                                            Main
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-12 w-12 mx-auto text-gray-400"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                />
                            </svg>
                            <p className="mt-2 text-sm text-gray-600">No images uploaded yet</p>
                            <p className="text-xs text-gray-500">Use the file input above to upload product images</p>
                        </div>
                    )}
                </div>

                {/* SEO */}
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold border-b pb-2">SEO (Optional)</h2>

                    <div>
                        <label htmlFor="metaTitle" className="block text-sm font-medium mb-1">
                            Meta Title
                        </label>
                        <input
                            id="metaTitle"
                            name="metaTitle"
                            value={formData.metaTitle}
                            onChange={handleChange}
                            className="w-full border p-2 rounded focus-ring"
                        />
                    </div>

                    <div>
                        <label htmlFor="metaDescription" className="block text-sm font-medium mb-1">
                            Meta Description
                        </label>
                        <textarea
                            id="metaDescription"
                            name="metaDescription"
                            value={formData.metaDescription}
                            onChange={handleChange}
                            rows={2}
                            className="w-full border p-2 rounded focus-ring"
                        />
                    </div>

                    <div>
                        <label htmlFor="keywords" className="block text-sm font-medium mb-1">
                            Keywords (comma-separated)
                        </label>
                        <input
                            id="keywords"
                            name="keywords"
                            value={formData.keywords}
                            onChange={handleChange}
                            className="w-full border p-2 rounded focus-ring"
                        />
                    </div>
                </div>

                {/* Status */}
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold border-b pb-2">Status</h2>

                    {product?.approvalStatus === 'pending' && (
                        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                            Waiting for admin approval. This product becomes visible to customers once it is approved.
                        </p>
                    )}
                    {product?.approvalStatus === 'rejected' && (
                        <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                            Rejected by admin{product.rejectionReason ? `: ${product.rejectionReason}` : '.'}{' '}
                            Saving your changes resubmits it for approval.
                        </p>
                    )}

                    <div className="flex items-center gap-6">
                        {/* Vendors can only switch visibility on/off once the product is approved */}
                        {(product?.approvalStatus ?? 'approved') === 'approved' && (
                            <label className="flex items-center">
                                <input
                                    type="checkbox"
                                    name="isActive"
                                    checked={formData.isActive}
                                    onChange={handleChange}
                                    className="mr-2"
                                />
                                <span className="text-sm">Active (visible to customers)</span>
                            </label>
                        )}

                        <label className="flex items-center">
                            <input
                                type="checkbox"
                                name="isFeatured"
                                checked={formData.isFeatured}
                                onChange={handleChange}
                                className="mr-2"
                            />
                            <span className="text-sm">Featured Product</span>
                        </label>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end gap-3 pt-4 border-t">
                    <button
                        type="button"
                        onClick={() => router.push('/vendor/products')}
                        className="px-6 py-2 border border-gray-300 rounded hover:bg-gray-50"
                        disabled={saving}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="px-6 py-2 bg-allegro-orange text-white rounded hover:bg-green-700 disabled:opacity-50"
                        disabled={saving}
                    >
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </form>

            <Toast message={toast} onClose={() => setToast('')} />
        </div>
    );
}
