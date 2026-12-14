/** The public vendor fields the API returns next to a product (see PUBLIC_VENDOR_FIELDS in the backend) */
type PublicVendor = {
  firstName?: string;
  lastName?: string;
  businessName?: string;
  rating?: number;
  vendorProfile?: { businessName?: string; rating?: number };
};

/**
 * Seller name and rating for display. Prefers the vendor's business name, then their own name;
 * a product whose vendor is missing shows a neutral label instead of "Unknown Seller".
 */
export function getSeller(vendor: unknown): { name: string; rating: number } {
  const v = (vendor && typeof vendor === 'object' ? vendor : {}) as PublicVendor;
  const personal = [v.firstName, v.lastName].filter(Boolean).join(' ').trim();
  const name = v.vendorProfile?.businessName?.trim() || v.businessName?.trim() || personal || 'KmerCart Seller';
  const rating = v.vendorProfile?.rating ?? v.rating ?? 0;
  return { name, rating };
}
