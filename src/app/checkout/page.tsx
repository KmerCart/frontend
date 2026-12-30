'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import authService from '@/services/auth.service';
import cartApi, { Cart } from '@/services/cartApi';
import ordersApi, { ShippingAddress } from '@/services/ordersApi';
import api from '@/services/api';
import Toast from '@/components/Toast';
import { useCartStore } from '@/store/cartStore';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useTaxRate, computeTax, formatTaxPercent } from '@/hooks/useTaxRate';
import logisticsApi, { CartQuote, LogisticsConfig, PickupPoint } from '@/services/logisticsApi';
import { PickupSelect } from '@/components/PickupSelect';
import { normalizeCameroonPhone, CAMEROON_REGIONS } from '@/utils/phone';

// KmerCart currently delivers in Cameroon only
const DEFAULT_COUNTRY = 'Cameroon';
// Pilot pickup city shown first when it is served
const DEFAULT_PICKUP_CITY = 'Douala';

interface SavedAddress {
  _id?: string;
  label: string;
  fullName: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  phone: string;
  isDefault?: boolean;
}

export default function CheckoutPage() {
  const { formatPrice, currency } = useCurrency();
  const taxRate = useTaxRate();
  const router = useRouter();
  const localItems = useCartStore((s) => s.items);
  const [user, setUser] = useState<any>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [toast, setToast] = useState('');

  // Coupon: the discount shown here is a server preview; the order recomputes it
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<{ code: string; discount: number; description?: string } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>({
    fullName: '',
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: DEFAULT_COUNTRY,
    phone: '',
  });

  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery');

  // Pickup-point delivery (KmerCart Logistics). Only offered when the API enables it for this account.
  const [logistics, setLogistics] = useState<LogisticsConfig>({ enabled: false, mode: null, cities: [] });
  const [deliveryMethod, setDeliveryMethod] = useState<'address' | 'pickup'>('address');
  const [pickupCity, setPickupCity] = useState('');
  const [pickupPoints, setPickupPoints] = useState<PickupPoint[]>([]);
  const [pickupPointId, setPickupPointId] = useState('');
  const [deliveryQuote, setDeliveryQuote] = useState<CartQuote | null>(null);
  const [deliveryError, setDeliveryError] = useState('');
  const [loadingDelivery, setLoadingDelivery] = useState(false);
  const quoteRequestRef = useRef(0);
  const [sameAsBilling, setSameAsBilling] = useState(true);

  // Set once an order is placed: clearing the cart afterwards must not re-run the
  // "cart is empty" check below, which would bounce the user away from their confirmation.
  const orderPlacedRef = useRef(false);
  const emptyCartRedirectRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cancel a pending "cart is empty" redirect if the user leaves the page first
  useEffect(() => () => {
    if (emptyCartRedirectRef.current) clearTimeout(emptyCartRedirectRef.current);
  }, []);

  useEffect(() => {
    if (orderPlacedRef.current) return;

    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      router.push('/login?redirect=/checkout');
      return;
    }

    setUser(currentUser);
    setShippingAddress(prev => ({
      ...prev,
      fullName: `${currentUser.firstName} ${currentUser.lastName}`,
      phone: currentUser.phone || '',
    }));

    fetchCart();
    fetchAddresses();
  }, [router, localItems]);

  useEffect(() => {
    logisticsApi
      .getConfig()
      .then((cfg) => {
        setLogistics(cfg);
        if (cfg.enabled && cfg.cities.length) {
          // Pickup points are the default delivery method for the pilot
          setDeliveryMethod('pickup');
          const preferred = cfg.cities.find((c) => c.toLowerCase() === DEFAULT_PICKUP_CITY.toLowerCase());
          setPickupCity(preferred || cfg.cities[0]);
        }
      })
      .catch(() => setLogistics({ enabled: false, mode: null, cities: [] }));
  }, []);

  // Load pickup points for the chosen city
  useEffect(() => {
    if (deliveryMethod !== 'pickup' || !pickupCity) return;
    let cancelled = false;
    setPickupPoints([]);
    setPickupPointId('');
    setDeliveryQuote(null);
    setDeliveryError('');
    setLoadingDelivery(true);
    logisticsApi
      .getPickupPoints(pickupCity)
      .then((points) => { if (!cancelled) setPickupPoints(points); })
      .catch((error: any) => {
        if (!cancelled) setDeliveryError(error.response?.data?.message || 'Could not load pickup points');
      })
      .finally(() => { if (!cancelled) setLoadingDelivery(false); });
    return () => { cancelled = true; };
  }, [deliveryMethod, pickupCity]);

  // Price delivery whenever the pickup point or the cart changes; old quotes are cleared first
  useEffect(() => {
    setDeliveryQuote(null);
    setDeliveryError('');
    if (deliveryMethod !== 'pickup' || !pickupPointId || !cart || cart._id === 'local') return;
    const requestId = ++quoteRequestRef.current;
    setLoadingDelivery(true);
    logisticsApi
      .quote(pickupCity, pickupPointId)
      .then((q) => { if (requestId === quoteRequestRef.current) setDeliveryQuote(q); })
      .catch((error: any) => {
        if (requestId !== quoteRequestRef.current) return;
        const msg = error.response?.data?.message;
        setDeliveryError(Array.isArray(msg) ? msg[0] : msg || 'Could not price delivery to this pickup point');
      })
      .finally(() => { if (requestId === quoteRequestRef.current) setLoadingDelivery(false); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deliveryMethod, pickupPointId, cart]);

  async function fetchAddresses() {
    try {
      const res = await api.get('/users/me/addresses');
      const list = Array.isArray(res.data) ? res.data : [];
      setSavedAddresses(list);
      const defaultAddr = list.find((a: SavedAddress) => a.isDefault) || list[0];
      if (defaultAddr) {
        setSelectedAddressId(defaultAddr._id || '');
        setShippingAddress({
          fullName: defaultAddr.fullName,
          street: defaultAddr.street,
          city: defaultAddr.city,
          state: defaultAddr.state,
          zipCode: defaultAddr.zipCode,
          country: defaultAddr.country || DEFAULT_COUNTRY,
          phone: defaultAddr.phone,
        });
      }
    } catch {
      // ignore
    }
  }


  async function fetchCart() {
    try {
      setLoading(true);
      const cartData = await cartApi.getCart();

      // If backend cart is empty but local guest cart exists, use the local cart as fallback
      if ((!cartData || !cartData.items || cartData.items.length === 0) && localItems && localItems.length > 0) {
        const mapped: Cart = {
          _id: 'local',
          userId: authService.getCurrentUser()?._id || 'guest',
          items: localItems.map((li) => ({
            productId: {
              _id: (li.product as any).id || (li.product as any)._id || String((li.product as any).id || ''),
              name: (li.product as any).title || (li.product as any).name || 'Product',
              price: (li.product as any).price || (li.product as any).originalPrice || 0,
              mainImage: (li.product as any).image || ((li.product as any).images && (li.product as any).images[0]) || '',
              images: (li.product as any).images || [],
              stock: typeof (li.product as any).inStock === 'boolean' ? ((li.product as any).inStock ? 9999 : 0) : (li.product as any).stock || 0,
              isActive: true,
            },
            quantity: li.quantity,
            price: (li.product as any).price || (li.product as any).originalPrice || 0,
            addedAt: new Date(),
          })),
          updatedAt: new Date(),
        };

        setCart(mapped);
      } else {
        if (!cartData || !cartData.items || cartData.items.length === 0) {
          setToast('Your cart is empty');
          if (emptyCartRedirectRef.current) clearTimeout(emptyCartRedirectRef.current);
          emptyCartRedirectRef.current = setTimeout(() => router.push('/'), 2000);
          return;
        }
        setCart(cartData);
      }
    } catch (error: any) {
      console.error('Failed to fetch cart', error);
      setToast(error.response?.data?.message || 'Failed to load cart');
    } finally {
      setLoading(false);
    }
  }

  const unitPrice = (item: any) => item.productId?.price ?? item.price;

  async function applyCoupon(code = couponInput) {
    const trimmed = code.trim();
    if (!trimmed) return;
    setApplyingCoupon(true);
    setCouponError('');
    try {
      const res = await api.post('/coupons/validate', { code: trimmed });
      setCoupon({ code: res.data.coupon.code, discount: res.data.discount, description: res.data.coupon.description });
      setCouponInput(res.data.coupon.code);
    } catch (error: any) {
      setCoupon(null);
      const msg = error.response?.data?.message;
      setCouponError(Array.isArray(msg) ? msg[0] : msg || 'This coupon cannot be applied');
    } finally {
      setApplyingCoupon(false);
    }
  }

  function removeCoupon() {
    setCoupon(null);
    setCouponInput('');
    setCouponError('');
  }

  // Re-price the coupon whenever the cart changes
  useEffect(() => {
    if (coupon && cart && cart._id !== 'local') applyCoupon(coupon.code);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart]);

  const calculateTotals = () => {
    if (!cart) return { subtotal: 0, discount: 0, tax: 0, shipping: 0, total: 0 };

    // The order is charged at the product's current price, so show that
    const subtotal = cart.items.reduce(
      (sum, item) => sum + unitPrice(item) * item.quantity,
      0
    );
    const discount = Math.min(coupon?.discount || 0, subtotal);
    const tax = computeTax(subtotal - discount, taxRate, currency.decimals); // the server applies the same rate and rounding
    // Home delivery is free; pickup-point delivery uses the server quote (the API recomputes it)
    const shipping = deliveryMethod === 'pickup' ? deliveryQuote?.totalFee || 0 : 0;
    const total = subtotal - discount + tax + shipping;

    return { subtotal, discount, tax, shipping, total };
  };

  const isPickup = deliveryMethod === 'pickup';
  const normalizedPhone = normalizeCameroonPhone(shippingAddress.phone);
  const showPhoneError = shippingAddress.phone.trim() !== '' && !normalizedPhone;

  const handlePlaceOrder = async () => {
    // Pickup orders need contact details only; home delivery also needs a street
    const missing = [
      !shippingAddress.fullName.trim() && 'full name',
      !shippingAddress.phone.trim() && 'phone number',
      !shippingAddress.state.trim() && 'region',
      !shippingAddress.city.trim() && 'city',
      !isPickup && !shippingAddress.street.trim() && 'street address',
    ].filter(Boolean);
    if (missing.length) {
      setToast(`Please enter your ${missing.join(', ')}`);
      return;
    }
    if (!normalizedPhone) {
      setToast('Enter a Cameroon phone number: +237 followed by 9 digits');
      return;
    }
    if (deliveryMethod === 'pickup' && (!pickupPointId || !deliveryQuote)) {
      setToast(deliveryError || 'Please choose a pickup point and wait for the delivery fee');
      return;
    }

    try {
      setPlacing(true);

      const contact: ShippingAddress = {
        ...shippingAddress,
        fullName: shippingAddress.fullName.trim(),
        city: shippingAddress.city.trim(),
        state: shippingAddress.state.trim(),
        country: shippingAddress.country.trim() || DEFAULT_COUNTRY,
        phone: normalizedPhone,
        // Not collected for pickup-point orders
        street: isPickup ? '' : shippingAddress.street.trim(),
        zipCode: isPickup ? '' : shippingAddress.zipCode.trim(),
      };
      const orderData = {
        paymentMethod,
        shippingAddress: contact,
        billingAddress: sameAsBilling ? contact : undefined,
        couponCode: coupon?.code,
        ...(deliveryMethod === 'pickup' ? { pickupPointId, pickupCity } : {}),
      };

      const order = await ordersApi.createOrder(orderData);
      orderPlacedRef.current = true;

      // Store a session fallback for the created order so the details page can show it
      try {
        sessionStorage.setItem(`order:${order._id}`, JSON.stringify(order));
      } catch (e) {
        // ignore
      }

      // Clear server cart and local guest cart after successful order
      try {
        // Clear server cart
        await cartApi.clearCart();
      } catch (e) {
        console.error('Failed to clear server cart after order', e);
      }

      try {
        // Clear local guest cart
        const { clearCart } = (await import('@/store/cartStore')).useCartStore.getState();
        if (typeof clearCart === 'function') clearCart();
      } catch (e) {
        try { localStorage.removeItem('cart-storage'); } catch (e) { /* ignore */ }
      }

      // Redirect to order confirmation (detail page). If GET fails the detail page will use session fallback.
      router.push(`/orders/${order._id}?success=true`);
    } catch (error: any) {
      console.error('Failed to place order', error);
      setToast(error.response?.data?.message || 'Failed to place order');
      setPlacing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading checkout...</p>
      </div>
    );
  }

  const totals = calculateTotals();

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Checkout Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Shipping Address */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-lg shadow p-6"
            >
              <h2 className="text-xl font-semibold mb-4">{isPickup ? 'Contact details' : 'Shipping Address'}</h2>
              {isPickup && (
                <p className="text-sm text-gray-500 -mt-2 mb-4">
                  You collect your parcel at the pickup point you choose below, so no street address is needed.
                </p>
              )}
              {savedAddresses.length > 0 && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Use saved address</label>
                  <select
                    value={selectedAddressId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedAddressId(id);
                      const addr = savedAddresses.find(a => (a._id || '') === id);
                      if (addr) {
                        setShippingAddress({
                          fullName: addr.fullName,
                          street: addr.street,
                          city: addr.city,
                          state: addr.state,
                          zipCode: addr.zipCode,
                          country: addr.country || DEFAULT_COUNTRY,
                          phone: addr.phone,
                        });
                      }
                    }}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-allegro-orange focus:border-transparent"
                  >
                    <option value="">Enter address manually</option>
                    {savedAddresses.map((addr) => (
                      <option key={addr._id || addr.label} value={addr._id || ''}>
                        {addr.label} – {addr.street}, {addr.city}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={shippingAddress.fullName}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, fullName: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-allegro-orange focus:border-transparent"
                  />
                </div>

                {!isPickup && (
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    value={shippingAddress.street}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, street: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-allegro-orange focus:border-transparent"
                  />
                </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    value={shippingAddress.city}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, city: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-allegro-orange focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="checkout-region" className="block text-sm font-medium text-gray-700 mb-1">
                    Region *
                  </label>
                  <select
                    id="checkout-region"
                    value={shippingAddress.state}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, state: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-allegro-orange focus:border-transparent"
                  >
                    <option value="">Choose a region</option>
                    {shippingAddress.state && !CAMEROON_REGIONS.includes(shippingAddress.state) && (
                      <option value={shippingAddress.state}>{shippingAddress.state}</option>
                    )}
                    {CAMEROON_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>

                {!isPickup && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Postal code (optional)
                  </label>
                  <input
                    type="text"
                    value={shippingAddress.zipCode}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, zipCode: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-allegro-orange focus:border-transparent"
                  />
                </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Country *
                  </label>
                  <input
                    type="text"
                    value={shippingAddress.country}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, country: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-allegro-orange focus:border-transparent"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="+237 6XX XXX XXX"
                    aria-invalid={showPhoneError}
                    value={shippingAddress.phone}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, phone: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-allegro-orange focus:border-transparent"
                  />
                  {showPhoneError ? (
                    <p className="text-xs text-red-600 mt-1">Enter a Cameroon number: +237 followed by 9 digits</p>
                  ) : (
                    <p className="text-xs text-gray-500 mt-1">We use this number for delivery updates</p>
                  )}
                </div>
              </div>
            </motion.div>

            {logistics.enabled && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="bg-white rounded-lg shadow p-6"
              >
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">Delivery</h2>
                  {logistics.mode === 'sandbox' && (
                    <span className="text-xs font-medium uppercase tracking-wide bg-yellow-100 text-yellow-800 px-2 py-1 rounded">Sandbox test</span>
                  )}
                </div>
                <div className="space-y-3">
                  <label className="flex items-center p-4 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value="address"
                      checked={deliveryMethod === 'address'}
                      onChange={() => setDeliveryMethod('address')}
                      className="mr-3"
                    />
                    <div>
                      <div className="font-medium">Home delivery</div>
                      <div className="text-sm text-gray-500">Delivered to the address above · Free</div>
                    </div>
                  </label>
                  <label className="flex items-center p-4 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="radio"
                      name="deliveryMethod"
                      value="pickup"
                      checked={deliveryMethod === 'pickup'}
                      onChange={() => setDeliveryMethod('pickup')}
                      className="mr-3"
                    />
                    <div>
                      <div className="font-medium">Pickup point</div>
                      <div className="text-sm text-gray-500">Collect your parcel at a KmerCart Logistics point</div>
                    </div>
                  </label>
                </div>

                {deliveryMethod === 'pickup' && (
                  <div className="mt-4 space-y-4">
                    {logistics.cities.length > 1 && (
                      <label className="block">
                        <span className="block text-sm font-medium text-gray-700 mb-1">City *</span>
                        <select
                          value={pickupCity}
                          onChange={(e) => setPickupCity(e.target.value)}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-allegro-orange focus:border-transparent"
                        >
                          {logistics.cities.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </label>
                    )}
                    <PickupSelect
                      points={pickupPoints}
                      value={pickupPointId}
                      onChange={setPickupPointId}
                      disabled={loadingDelivery && pickupPoints.length === 0}
                    />
                    {(() => {
                      const p = pickupPoints.find((x) => x.id === pickupPointId);
                      if (!p) return null;
                      return (
                        <div className="text-sm text-gray-600 space-y-0.5">
                          {(p.address || p.neighbourhood) && <p>{[p.address, p.neighbourhood].filter(Boolean).join(', ')}</p>}
                          {p.landmark && <p>Landmark: {p.landmark}</p>}
                          {p.openingHours && <p>Open: {p.openingHours}</p>}
                        </div>
                      );
                    })()}
                    {loadingDelivery && <p className="text-sm text-gray-500">Checking delivery…</p>}
                    {deliveryError && <p className="text-sm text-red-600" role="alert">{deliveryError}</p>}
                    {deliveryQuote && (
                      <div className="text-sm bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-1">
                        {deliveryQuote.sellers.map((s) => (
                          <div key={s.vendorId} className="flex justify-between">
                            <span>Parcel from {s.vendorName} ({s.originCity}, {(s.weightGrams / 1000).toFixed(1)} kg)</span>
                            <span>{formatPrice(s.feeXaf)}</span>
                          </div>
                        ))}
                        <div className="flex justify-between font-medium border-t pt-1">
                          <span>Delivery to {deliveryQuote.pickupPoint.name}</span>
                          <span>{formatPrice(deliveryQuote.totalFee)}</span>
                        </div>
                        {(() => {
                          const dates = deliveryQuote.sellers.map((s) => s.estimatedDeliveryDate).filter(Boolean).sort();
                          const last = dates[dates.length - 1];
                          return last ? <p className="text-gray-600">Estimated ready for pickup: {last}</p> : null;
                        })()}
                        <p className="text-gray-500">Your parcel is booked once we confirm your order.</p>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {/* Payment Method */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-lg shadow p-6"
            >
              <h2 className="text-xl font-semibold mb-4">Payment Method</h2>
              <p className="text-sm text-gray-600 mb-4">No online payment is processed. You will pay when your order is delivered or by bank transfer as agreed.</p>
              <div className="space-y-3">
                <label className="flex items-center p-4 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cash_on_delivery"
                    checked={paymentMethod === 'cash_on_delivery'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="mr-3"
                  />
                  <div>
                    <div className="font-medium">Cash on Delivery</div>
                    <div className="text-sm text-gray-500">Pay when you receive your order</div>
                  </div>
                </label>

                <label className="flex items-center p-4 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="bank_transfer"
                    checked={paymentMethod === 'bank_transfer'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="mr-3"
                  />
                  <div>
                    <div className="font-medium">Bank Transfer</div>
                    <div className="text-sm text-gray-500">Transfer payment to our bank account</div>
                  </div>
                </label>
              </div>
            </motion.div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-lg shadow p-6 sticky top-4"
            >
              <h2 className="text-xl font-semibold mb-4">Order Summary</h2>

              {/* Cart Items */}
              <div className="space-y-3 mb-4 max-h-60 overflow-y-auto">
                {cart?.items.map((item) => (
                  <div key={item.productId._id} className="flex items-center gap-3">
                    <img
                      src={item.productId.mainImage || item.productId.images[0] || '/placeholder.png'}
                      alt={item.productId.name}
                      className="w-16 h-16 object-cover rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.productId.name}</p>
                      <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-medium">{formatPrice(unitPrice(item) * item.quantity)}</p>
                  </div>
                ))}
              </div>

              <div className="border-t pt-4 mb-4">
                <label htmlFor="coupon" className="block text-sm font-medium text-gray-700 mb-2">Coupon code</label>
                {coupon ? (
                  <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                    <div className="text-sm">
                      <span className="font-mono font-semibold text-green-800">{coupon.code}</span>
                      {coupon.description && <span className="block text-green-700">{coupon.description}</span>}
                    </div>
                    <button type="button" onClick={removeCoupon} className="text-sm text-gray-600 hover:text-red-600">
                      Remove
                    </button>
                  </div>
                ) : (
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => { e.preventDefault(); applyCoupon(); }}
                  >
                    <input
                      id="coupon"
                      type="text"
                      value={couponInput}
                      onChange={(e) => { setCouponInput(e.target.value); setCouponError(''); }}
                      placeholder="Enter code"
                      maxLength={50}
                      autoComplete="off"
                      className="flex-1 min-w-0 border border-gray-300 rounded-lg px-3 py-2 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-allegro-orange"
                    />
                    <button
                      type="submit"
                      disabled={applyingCoupon || !couponInput.trim()}
                      className="px-4 py-2 rounded-lg text-sm font-medium border border-allegro-orange text-allegro-orange hover:bg-orange-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {applyingCoupon ? 'Checking…' : 'Apply'}
                    </button>
                  </form>
                )}
                {couponError && <p className="text-sm text-red-600 mt-2" role="alert">{couponError}</p>}
              </div>

              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Subtotal</span>
                  <span>{formatPrice(totals.subtotal)}</span>
                </div>
                {totals.discount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount ({coupon?.code})</span>
                    <span>-{formatPrice(totals.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span>Tax ({formatTaxPercent(taxRate)}%)</span>
                  <span>{formatPrice(totals.tax)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>{deliveryMethod === 'pickup' ? 'Delivery (pickup point)' : 'Shipping'}</span>
                  {totals.shipping > 0 ? <span>{formatPrice(totals.shipping)}</span> : deliveryMethod === 'pickup' ? <span className="text-gray-500">—</span> : <span className="text-green-600 font-medium">Free</span>}
                </div>
                <div className="flex justify-between text-lg font-semibold border-t pt-2">
                  <span>Total</span>
                  <span>{formatPrice(totals.total)}</span>
                </div>
              </div>

              <button
                onClick={handlePlaceOrder}
                disabled={placing || (deliveryMethod === 'pickup' && !deliveryQuote)}
                className="w-full mt-6 bg-allegro-orange text-white py-3 rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {placing ? 'Placing Order...' : 'Place Order'}
              </button>

              <p className="text-xs text-gray-500 text-center mt-4">
                By placing your order, you agree to our terms and conditions
              </p>
            </motion.div>
          </div>
        </div>
      </div>

      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  );
}
