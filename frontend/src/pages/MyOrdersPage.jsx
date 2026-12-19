import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Package,
  MapPin,
  Phone,
  UserCheck,
  CheckCircle2,
  Crosshair,
} from 'lucide-react';
import api from '../api/axios';
import StatusBadge from '../components/StatusBadge';
import LocationMapPreview from '../components/LocationMapPreview';
import { formatPrice } from '../utils/format';

const WORKFLOW_STEPS = ['Pending', 'Assigned', 'Out for Delivery', 'Delivered'];

const MyOrdersPage = () => {
  const location = useLocation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sharingOrderId, setSharingOrderId] = useState(null);
  const [manualEditOrderId, setManualEditOrderId] = useState(null);
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const successMessage = location.state?.orderSuccess;

  const fetchOrders = (silent = false) => {
    if (!silent) setLoading(true);
    api
      .get('/orders/my-orders')
      .then((res) => setOrders(res.data))
      .catch(() => {
        if (!silent) setOrders([]);
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => fetchOrders(true), 15000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const sendLocationUpdate = async (orderId, latitude, longitude, accuracy = null) => {
    setSharingOrderId(orderId);
    try {
      const res = await api.put(`/orders/${orderId}/location`, {
        latitude,
        longitude,
        accuracy,
      });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.data : o)));
      setManualEditOrderId(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update location');
    } finally {
      setSharingOrderId(null);
    }
  };

  const handleShareGpsLocation = (orderId) => {
    if (!navigator.geolocation) {
      setManualEditOrderId(orderId);
      alert('Geolocation is not supported in this browser. Enter coordinates manually.');
      return;
    }

    setSharingOrderId(orderId);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        sendLocationUpdate(
          orderId,
          Number(pos.coords.latitude.toFixed(6)),
          Number(pos.coords.longitude.toFixed(6)),
          Math.round(pos.coords.accuracy || 0)
        );
      },
      (err) => {
        setSharingOrderId(null);
        setManualEditOrderId(orderId);
        alert(
          `${err.message || 'Could not retrieve GPS location.'} You can enter coordinates manually.`
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleManualSubmit = (e, orderId) => {
    e.preventDefault();
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      alert('Latitude must be between -90 and 90.');
      return;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      alert('Longitude must be between -180 and 180.');
      return;
    }
    sendLocationUpdate(orderId, lat, lng, null);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My Orders</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track the status of your deliveries and share your location with your courier.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="accent-orange-600"
            />
            Auto-refresh (15s)
          </label>
          <button
            onClick={() => fetchOrders()}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Refresh Status
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {loading ? (
        <div className="mt-8 space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Package className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="mt-4 text-lg font-bold text-slate-800">No orders yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            Once you place an order, you can track its delivery status right here.
          </p>
          <Link
            to="/products"
            className="mt-5 inline-block rounded-xl bg-orange-600 px-6 py-2.5 text-sm font-bold text-white"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {orders.map((order) => {
            const activeIdx = WORKFLOW_STEPS.indexOf(order.orderStatus);
            const isCancelled = order.orderStatus === 'Cancelled';
            const isActiveOrder = !['Delivered', 'Cancelled'].includes(order.orderStatus);
            const hasLocation = order.customerLocation?.latitude != null;

            return (
              <div
                key={order._id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Order #{order._id.slice(-8).toUpperCase()}
                    </p>
                    <p className="text-xs text-slate-500">
                      Placed on {new Date(order.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={order.orderStatus} />
                    <span className="text-lg font-extrabold text-slate-900">
                      {formatPrice(order.totalPrice)}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                {!isCancelled && (
                  <div className="border-b border-slate-100 px-6 py-4">
                    <div className="grid grid-cols-4 gap-2">
                      {WORKFLOW_STEPS.map((step, idx) => {
                        const completed = activeIdx >= idx;
                        return (
                          <div key={step} className="flex flex-col">
                            <div
                              className={`h-2 rounded-full ${
                                completed ? 'bg-orange-600' : 'bg-slate-200'
                              }`}
                            />
                            <span
                              className={`mt-1.5 text-xs font-semibold ${
                                completed ? 'text-slate-900' : 'text-slate-400'
                              }`}
                            >
                              {step}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid gap-6 p-6 md:grid-cols-2">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Ordered Products
                    </h4>
                    <ul className="mt-2.5 space-y-2 text-sm">
                      {order.products.map((item, index) => (
                        <li key={index} className="flex justify-between text-slate-700">
                          <span>
                            {item.name} <span className="text-slate-400">&times; {item.quantity}</span>
                          </span>
                          <span className="font-semibold text-slate-900">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 text-sm text-slate-600">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Delivery Details
                    </h4>
                    <p className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <span>{order.deliveryAddress}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                      <span>{order.phone}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Payment: <span className="font-semibold text-slate-700">{order.paymentMethod}</span> ({order.paymentStatus})
                    </p>
                    {order.assignedDeliveryPerson && (
                      <p className="flex items-center gap-2 pt-1 text-xs font-semibold text-sky-700">
                        <UserCheck className="h-4 w-4" />
                        <span>
                          Courier: {order.assignedDeliveryPerson.name} ({order.assignedDeliveryPerson.phone})
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Customer Location Share Section */}
                {(isActiveOrder || hasLocation) && (
                  <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Shared Delivery Location
                        </h4>
                        <p className="text-xs text-slate-500">
                          {hasLocation
                            ? 'Your courier can use this pinned location to reach you.'
                            : 'Share your live GPS pin so the courier knows exactly where to go.'}
                        </p>
                      </div>

                      {isActiveOrder && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={sharingOrderId === order._id}
                            onClick={() => handleShareGpsLocation(order._id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-orange-700 disabled:opacity-60"
                          >
                            <Crosshair className="h-3.5 w-3.5" />
                            <span>
                              {sharingOrderId === order._id
                                ? 'Updating...'
                                : hasLocation
                                  ? 'Update Live Location'
                                  : 'Share My Location'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (manualEditOrderId === order._id) {
                                setManualEditOrderId(null);
                              } else {
                                setManualEditOrderId(order._id);
                                setManualLat(
                                  order.customerLocation?.latitude != null
                                    ? String(order.customerLocation.latitude)
                                    : ''
                                );
                                setManualLng(
                                  order.customerLocation?.longitude != null
                                    ? String(order.customerLocation.longitude)
                                    : ''
                                );
                              }
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                          >
                            Enter Coordinates
                          </button>
                        </div>
                      )}
                    </div>

                    {manualEditOrderId === order._id && isActiveOrder && (
                      <form
                        onSubmit={(e) => handleManualSubmit(e, order._id)}
                        className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3"
                      >
                        <input
                          type="number"
                          step="any"
                          required
                          value={manualLat}
                          onChange={(e) => setManualLat(e.target.value)}
                          placeholder="Latitude (e.g. 9.03)"
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-500"
                        />
                        <input
                          type="number"
                          step="any"
                          required
                          value={manualLng}
                          onChange={(e) => setManualLng(e.target.value)}
                          placeholder="Longitude (e.g. 38.74)"
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-orange-500"
                        />
                        <button
                          type="submit"
                          disabled={sharingOrderId === order._id}
                          className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                        >
                          Save Pin
                        </button>
                      </form>
                    )}

                    {hasLocation && (
                      <div className="mt-3">
                        <LocationMapPreview
                          latitude={order.customerLocation.latitude}
                          longitude={order.customerLocation.longitude}
                          sharedAt={order.customerLocation.sharedAt}
                          compact
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyOrdersPage;
