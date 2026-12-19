import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Package, ClipboardList, Clock, ArrowRight } from 'lucide-react';
import api from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import { formatPrice } from '../../utils/format';

const AdminDashboardPage = () => {
  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/admin/stats'), api.get('/orders')])
      .then(([statsRes, ordersRes]) => {
        setStats(statsRes.data);
        setRecentOrders(ordersRes.data.slice(0, 5));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    {
      label: 'Total Customers',
      value: stats.totalCustomers,
      icon: Users,
      color: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Total Products',
      value: stats.totalProducts,
      icon: Package,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Total Orders',
      value: stats.totalOrders,
      icon: ClipboardList,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Pending Orders',
      value: stats.pendingOrders,
      icon: Clock,
      color: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-slate-900">Dashboard Overview</h1>
      <p className="mt-1 text-sm text-slate-500">
        Monitor store inventory, customers, and active deliveries.
      </p>

      {/* Statistics Cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 sm:text-sm">{label}</span>
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${color}`}
              >
                <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900 sm:mt-3 sm:text-3xl">
              {loading ? '...' : value}
            </p>
          </div>
        ))}
      </div>

      {/* Recent Orders */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-6">
          <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1 text-sm font-semibold text-orange-600 hover:underline"
          >
            <span>Manage All</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading recent orders...</div>
        ) : recentOrders.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No orders placed yet.</div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {recentOrders.map((order) => (
                <div key={order._id} className="space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">
                      #{order._id.slice(-6).toUpperCase()}
                    </span>
                    <StatusBadge status={order.orderStatus} />
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-700">{order.customerName}</span>
                    <span className="font-bold text-slate-900">
                      {formatPrice(order.totalPrice)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Courier: {order.assignedDeliveryPerson?.name || 'Unassigned'}
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Order</th>
                    <th className="px-6 py-3">Customer</th>
                    <th className="px-6 py-3">Total</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Delivery Person</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((order) => (
                    <tr key={order._id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-semibold text-slate-900">
                        #{order._id.slice(-6).toUpperCase()}
                      </td>
                      <td className="px-6 py-3.5 text-slate-700">{order.customerName}</td>
                      <td className="px-6 py-3.5 font-semibold text-slate-900">
                        {formatPrice(order.totalPrice)}
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge status={order.orderStatus} />
                      </td>
                      <td className="px-6 py-3.5 text-slate-500">
                        {order.assignedDeliveryPerson?.name || 'Unassigned'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboardPage;
