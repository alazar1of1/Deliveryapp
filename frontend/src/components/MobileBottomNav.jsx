import { NavLink } from 'react-router-dom';
import {
  Home,
  Store,
  ShoppingCart,
  ClipboardList,
  User,
  LayoutDashboard,
  Package,
  Tags,
  Users,
  Truck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const MobileBottomNav = () => {
  const { user } = useAuth();
  const { cartCount } = useCart();

  const itemClass = ({ isActive }) =>
    `relative flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold transition-colors ${
      isActive ? 'text-orange-600' : 'text-slate-500 hover:text-slate-900'
    }`;

  if (user?.role === 'admin') {
    return (
      <nav
        aria-label="Mobile Admin Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden"
      >
        <div className="mx-auto flex max-w-md items-stretch">
          <NavLink to="/admin" end className={itemClass}>
            <LayoutDashboard className="h-5 w-5" />
            <span>Overview</span>
          </NavLink>
          <NavLink to="/admin/products" className={itemClass}>
            <Package className="h-5 w-5" />
            <span>Products</span>
          </NavLink>
          <NavLink to="/admin/categories" className={itemClass}>
            <Tags className="h-5 w-5" />
            <span>Categories</span>
          </NavLink>
          <NavLink to="/admin/orders" className={itemClass}>
            <ClipboardList className="h-5 w-5" />
            <span>Orders</span>
          </NavLink>
          <NavLink to="/admin/delivery-staff" className={itemClass}>
            <Users className="h-5 w-5" />
            <span>Staff</span>
          </NavLink>
        </div>
      </nav>
    );
  }

  if (user?.role === 'delivery') {
    return (
      <nav
        aria-label="Mobile Delivery Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden"
      >
        <div className="mx-auto flex max-w-md items-stretch">
          <NavLink to="/delivery" className={itemClass}>
            <Truck className="h-5 w-5" />
            <span>Deliveries</span>
          </NavLink>
          <NavLink to="/" end className={itemClass}>
            <Home className="h-5 w-5" />
            <span>Home</span>
          </NavLink>
          <NavLink to="/products" className={itemClass}>
            <Store className="h-5 w-5" />
            <span>Catalog</span>
          </NavLink>
        </div>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden"
    >
      <div className="mx-auto flex max-w-md items-stretch">
        <NavLink to="/" end className={itemClass}>
          <Home className="h-5 w-5" />
          <span>Home</span>
        </NavLink>
        <NavLink to="/products" className={itemClass}>
          <Store className="h-5 w-5" />
          <span>Products</span>
        </NavLink>
        <NavLink to="/cart" className={itemClass}>
          <div className="relative">
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -right-2 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </NavLink>
        {user?.role === 'customer' ? (
          <NavLink to="/my-orders" className={itemClass}>
            <ClipboardList className="h-5 w-5" />
            <span>Orders</span>
          </NavLink>
        ) : (
          <NavLink to="/login" className={itemClass}>
            <User className="h-5 w-5" />
            <span>Account</span>
          </NavLink>
        )}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
