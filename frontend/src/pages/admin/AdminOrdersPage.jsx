import { useEffect, useState } from 'react';
import { MapPin, Phone, User, XCircle } from 'lucide-react';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import { formatPrice } from '../../utils/format';

const ORDER_STATUSES = [
  'Pending',
  'Assigned',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const AdminOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [staff, setStaff] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordersRes, staffRes] = await Promise.all([
        api.get('/orders', {
          params: statusFilter !== 'all' ? { status: statusFilter } : {},
        }),
        api.get('/admin/delivery-staff'),
      ]);
      setOrders(ordersRes.data);
      setStaff(staffRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleAssignDelivery = async (orderId, deliveryPersonId) => {
    if (!deliveryPersonId) return;
    setBusyId(orderId);
    try {
      await api.put(`/orders/${orderId}/assign`, { deliveryPersonId });
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to assign delivery person');
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (orderId, orderStatus) => {
    setBusyId(orderId);
    try {
      await api.put(`/orders/${orderId}/status`, { orderStatus });
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Order Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Review orders, assign delivery personnel, and update order statuses.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-orange-500"
        >
          <option value="all">All Statuses</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="mt-6 space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No orders match the selected filter.
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {orders.map((order) => {
            const isClosed = ['Delivered', 'Cancelled'].includes(order.orderStatus);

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
                    <span className="text-xs text-slate-500">
                      {new Date(order.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-extrabold text-orange-600">
                      {formatPrice(order.totalPrice)}
                    </span>
                    <p className="text-xs text-slate-500">
                      {order.paymentMethod} &bull; {order.paymentStatus}
                    </p>
                  </div>
                </div>

                <div className="grid gap-6 p-6 lg:grid-cols-3">
                  {/* Customer & Delivery Address */}
                  <div className="space-y-2 text-sm text-slate-600">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Customer Info
                    </h3>
                    <p className="flex items-center gap-2 font-semibold text-slate-900">
                      <User className="h-4 w-4 text-slate-400" />
                      <span>{order.customerName}</span>
                    </p>
                    {order.customer?.email && (
                      <p className="pl-6 text-xs text-slate-500">{order.customer.email}</p>
                    )}
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-slate-400" />
                      <span>{order.phone}</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <span>{order.deliveryAddress}</span>
                    </p>
                    {order.customerLocation?.latitude != null && (
                      <a
                        href={`https://www.google.com/maps?q=${order.customerLocation.latitude},${order.customerLocation.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 pl-6 text-xs font-semibold text-orange-600 hover:underline"
                      >
                        Shared Pin: {order.customerLocation.latitude.toFixed(4)},{' '}
                        {order.customerLocation.longitude.toFixed(4)}
                      </a>
                    )}
                  </div>

                  {/* Ordered Products */}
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

                  {/* Controls */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Dispatch & Status
                    </h3>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Assign Delivery Person
                      </label>
                      <select
                        disabled={isClosed || busyId === order._id}
                        value={order.assignedDeliveryPerson?._id || ''}
                        onChange={(e) => handleAssignDelivery(order._id, e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-orange-500 disabled:bg-slate-100"
                      >
                        <option value="">Select delivery staff...</option>
                        {staff.map((person) => (
                          <option key={person._id} value={person._id}>
                            {person.name} ({person.phone})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Update Order Status
                      </label>
                      <select
                        disabled={order.orderStatus === 'Cancelled' || busyId === order._id}
                        value={order.orderStatus}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-orange-500 disabled:bg-slate-100"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    {!isClosed && (
                      <button
                        type="button"
                        disabled={busyId === order._id}
                        onClick={() => handleStatusChange(order._id, 'Cancelled')}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                      >
                        <XCircle className="h-4 w-4" />
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminOrdersPage;
