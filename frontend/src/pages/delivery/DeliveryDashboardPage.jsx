import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Phone,
  Truck,
  User,
  PackageCheck,
} from 'lucide-react';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import LocationMapPreview from '../../components/LocationMapPreview';
import { formatPrice } from '../../utils/format';

const DELIVERY_STATUSES = ['Assigned', 'Out for Delivery', 'Delivered'];

const DeliveryDashboardPage = () => {
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState('active');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const loadOrders = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/delivery/orders');
      setOrders(res.data);
    } catch {
      if (!silent) setOrders([]);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => loadOrders(true), 15000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const activeOrders = useMemo(
    () => orders.filter((o) => ['Assigned', 'Out for Delivery'].includes(o.orderStatus)),
    [orders]
  );

  const completedOrders = useMemo(
    () => orders.filter((o) => o.orderStatus === 'Delivered'),
    [orders]
  );

  const displayedOrders = tab === 'active' ? activeOrders : completedOrders;

  const handleAccept = async (orderId) => {
    setBusyId(orderId);
    try {
      await api.put(`/delivery/orders/${orderId}/accept`);
      await loadOrders();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not accept order');
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusUpdate = async (orderId, orderStatus) => {
    setBusyId(orderId);
    try {
      await api.put(`/delivery/orders/${orderId}/status`, { orderStatus });
      await loadOrders();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update delivery status');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Delivery Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your assigned deliveries, follow customer shared locations, and view completed history.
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
            onClick={() => loadOrders()}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Refresh Orders
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="mt-6 grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5">
          <p className="text-[11px] font-medium text-slate-500 sm:text-sm">Assigned</p>
          <p className="mt-1 text-2xl font-extrabold text-sky-600 sm:mt-2 sm:text-3xl">
            {activeOrders.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5">
          <p className="text-[11px] font-medium text-slate-500 sm:text-sm">On Route</p>
          <p className="mt-1 text-2xl font-extrabold text-indigo-600 sm:mt-2 sm:text-3xl">
            {orders.filter((o) => o.orderStatus === 'Out for Delivery').length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5">
          <p className="text-[11px] font-medium text-slate-500 sm:text-sm">Delivered</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600 sm:mt-2 sm:text-3xl">
            {completedOrders.length}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setTab('active')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
            tab === 'active'
              ? 'bg-orange-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Truck className="h-4 w-4" />
          Assigned Orders ({activeOrders.length})
        </button>
        <button
          onClick={() => setTab('history')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
            tab === 'history'
              ? 'bg-orange-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <PackageCheck className="h-4 w-4" />
          Completed History ({completedOrders.length})
        </button>
      </div>

      {/* Order Cards */}
      {loading ? (
        <div className="mt-6 space-y-4">
          {[...Array(2)].map((_, idx) => (
            <div key={idx} className="h-44 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : displayedOrders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          {tab === 'active'
            ? 'No active orders assigned to you right now.'
            : 'No completed deliveries yet.'}
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {displayedOrders.map((order) => {
            const hasLocation = order.customerLocation?.latitude != null;

            return (
              <div
                key={order._id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <span className="font-extrabold text-slate-900">
                      Order #{order._id.slice(-8).toUpperCase()}
                    </span>
                    <StatusBadge status={order.orderStatus} />
                    {order.deliveryAccepted && order.orderStatus !== 'Delivered' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Accepted
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-extrabold text-orange-600">
                      {formatPrice(order.totalPrice)}
                    </span>
                    <p className="text-xs text-slate-500">{order.paymentMethod}</p>
                  </div>
                </div>

                <div className="grid gap-6 p-6 md:grid-cols-3">
                  <div className="space-y-2 text-sm text-slate-600">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Customer & Address
                    </h3>
                    <p className="flex items-center gap-2 font-semibold text-slate-900">
                      <User className="h-4 w-4 text-slate-400" />
                      <span>{order.customerName}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-slate-400" />
                      <span>{order.phone}</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <span>{order.deliveryAddress}</span>
                    </p>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Ordered Products
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-sm">
                      {order.products.map((item, idx) => (
                        <li key={idx} className="flex justify-between text-slate-700">
                          <span>
                            {item.name}{' '}
                            <span className="text-slate-400">&times; {item.quantity}</span>
                          </span>
                          <span className="font-semibold text-slate-900">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {order.orderStatus !== 'Delivered' ? (
                    <div className="space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Delivery Actions
                      </h3>
                      {!order.deliveryAccepted && (
                        <button
                          type="button"
                          disabled={busyId === order._id}
                          onClick={() => handleAccept(order._id)}
                          className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                        >
                          Accept Assigned Order
                        </button>
                      )}

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                          Update Delivery Status
                        </label>
                        <div className="grid grid-cols-1 gap-2">
                          {DELIVERY_STATUSES.map((status) => {
                            const isCurrent = order.orderStatus === status;
                            return (
                              <button
                                key={status}
                                type="button"
                                disabled={busyId === order._id || isCurrent}
                                onClick={() => handleStatusUpdate(order._id, status)}
                                className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                                  isCurrent
                                    ? 'border-orange-600 bg-orange-50 text-orange-700'
                                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                {isCurrent ? `Current: ${status}` : `Mark as ${status}`}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col justify-center rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
                      <p className="font-bold">Delivery Completed</p>
                      <p className="mt-1 text-xs">
                        Payment Status: <span className="font-semibold">{order.paymentStatus}</span>
                      </p>
                    </div>
                  )}
                </div>

                {/* Customer Shared Location for Navigation */}
                {order.orderStatus !== 'Delivered' && (
                  <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-4">
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Customer Shared Location
                    </h3>
                    {hasLocation ? (
                      <LocationMapPreview
                        latitude={order.customerLocation.latitude}
                        longitude={order.customerLocation.longitude}
                        sharedAt={order.customerLocation.sharedAt}
                        showDirections
                      />
                    ) : (
                      <p className="text-xs text-slate-500">
                        Customer has not shared a GPS pin yet. Deliver using the address above or click Refresh Orders after the customer shares their location.
                      </p>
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

export default DeliveryDashboardPage;
