import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Banknote,
  CheckCircle2,
  Crosshair,
  MapPin,
  Phone,
  Trash2,
  User,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import LocationMapPreview from '../components/LocationMapPreview';
import { formatPrice } from '../utils/format';

const CheckoutPage = () => {
  const { user } = useAuth();
  const { items, cartTotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod] = useState('Cash on Delivery');
  const [locationData, setLocationData] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationMsg, setLocationMsg] = useState('');
  const [manualMode, setManualMode] = useState(false);
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-900">Your cart is empty</h2>
        <p className="mt-2 text-sm text-slate-500">
          Add products to your cart before proceeding to checkout.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-block rounded-xl bg-orange-600 px-6 py-3 text-sm font-bold text-white"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  const handleShareCurrentLocation = () => {
    setLocationMsg('');
    if (!navigator.geolocation) {
      setLocationMsg('Geolocation is not supported by your browser. Enter coordinates manually.');
      setManualMode(true);
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLoc = {
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy || 0),
        };
        setLocationData(nextLoc);
        setManualLat(String(nextLoc.latitude));
        setManualLng(String(nextLoc.longitude));
        setLocationMsg('Location captured! Your delivery person will see this pin.');
        setLocating(false);
      },
      (err) => {
        setLocationMsg(
          err.message || 'Could not access GPS. You can enter coordinates manually below.'
        );
        setManualMode(true);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleApplyManualCoords = () => {
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setLocationMsg('Latitude must be a valid number between -90 and 90.');
      return;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      setLocationMsg('Longitude must be a valid number between -180 and 180.');
      return;
    }
    setLocationData({ latitude: lat, longitude: lng, accuracy: null });
    setLocationMsg('Location pin set.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!customerName.trim() || !phone.trim() || !deliveryAddress.trim()) {
      setError('Please fill in your full name, phone number, and delivery address.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/orders', {
        customerName: customerName.trim(),
        phone: phone.trim(),
        deliveryAddress: deliveryAddress.trim(),
        paymentMethod,
        customerLocation: locationData || undefined,
        products: items.map((item) => ({
          product: item._id,
          quantity: item.quantity,
        })),
      });
      clearCart();
      navigate('/my-orders', {
        state: { orderSuccess: 'Your order has been placed successfully!' },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Checkout</h1>
      <p className="mt-1 text-sm text-slate-500">
        Enter your delivery details, optionally share your live GPS pin, and confirm your Cash on Delivery order.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Full Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter contact phone number"
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Delivery Address
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <textarea
                required
                rows={3}
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Street address, apartment/house number, and landmark"
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
          </div>

          {/* Share Location for Delivery */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-800">
                  Share Delivery Location Pin
                </p>
                <p className="text-xs text-slate-500">
                  Helps your assigned delivery person navigate straight to you.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleShareCurrentLocation}
                  disabled={locating}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  <span>{locating ? 'Locating...' : 'Use Current Location'}</span>
                </button>
                {locationData && (
                  <button
                    type="button"
                    onClick={() => {
                      setLocationData(null);
                      setLocationMsg('');
                    }}
                    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:text-rose-600"
                    title="Clear location"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-2">
              <button
                type="button"
                onClick={() => setManualMode((m) => !m)}
                className="text-xs font-semibold text-orange-600 hover:underline"
              >
                {manualMode ? 'Hide manual coordinates' : 'Or enter coordinates manually'}
              </button>
            </div>

            {manualMode && (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="number"
                  step="any"
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                  placeholder="Latitude (e.g. 9.03)"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-500"
                />
                <input
                  type="number"
                  step="any"
                  value={manualLng}
                  onChange={(e) => setManualLng(e.target.value)}
                  placeholder="Longitude (e.g. 38.74)"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-500"
                />
                <button
                  type="button"
                  onClick={handleApplyManualCoords}
                  className="rounded-lg bg-orange-600 px-3 py-2 text-xs font-bold text-white hover:bg-orange-700"
                >
                  Set Pin
                </button>
              </div>
            )}

            {locationMsg && (
              <p className="mt-2 text-xs font-medium text-slate-600">{locationMsg}</p>
            )}

            {locationData && (
              <div className="mt-3">
                <LocationMapPreview
                  latitude={locationData.latitude}
                  longitude={locationData.longitude}
                  compact
                />
              </div>
            )}
          </div>

          {/* Payment Method: Cash on Delivery Only */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Payment Method
            </label>
            <div className="flex items-center justify-between rounded-xl border-2 border-orange-500 bg-orange-50/70 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-600 text-white">
                  <Banknote className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Cash on Delivery</p>
                  <p className="text-xs text-slate-600">
                    Pay in cash when our delivery person arrives at your doorstep.
                  </p>
                </div>
              </div>
              <CheckCircle2 className="h-5 w-5 text-orange-600" />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-orange-600 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-700 disabled:opacity-60"
          >
            {submitting ? 'Placing Order...' : `Place Order (${formatPrice(cartTotal)})`}
          </button>
        </form>

        {/* Order Review */}
        <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Order Items</h2>
          <ul className="mt-4 divide-y divide-slate-100">
            {items.map((item) => (
              <li key={item._id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-800">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    Qty: {item.quantity} &times; {formatPrice(item.price)}
                  </p>
                </div>
                <span className="font-bold text-slate-900">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">Total</span>
              <span className="text-xl font-extrabold text-orange-600">
                {formatPrice(cartTotal)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
