import { Link } from 'react-router-dom';
import { Truck, Mail, Phone, MapPin } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600 text-white">
              <Truck className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold text-white">
              Swift<span className="text-orange-500">Drop</span>
            </span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Simple, dependable local delivery for groceries, hot meals, beverages, and
            everyday essentials with convenient Cash on Delivery.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
            Quick Links
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/" className="transition hover:text-orange-400">
                Home
              </Link>
            </li>
            <li>
              <Link to="/products" className="transition hover:text-orange-400">
                Browse Products
              </Link>
            </li>
            <li>
              <Link to="/cart" className="transition hover:text-orange-400">
                Shopping Cart
              </Link>
            </li>
            <li>
              <Link to="/login" className="transition hover:text-orange-400">
                Login / Register
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
            Contact Information
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-orange-500" />
              <span>240 Market Street, Suite 12, City Center</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-orange-500" />
              <span>+1 (555) 234-5678</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-orange-500" />
              <span>support@swiftdrop.com</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800 py-5 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} SwiftDrop Delivery Management System. All rights reserved.
      </div>
    </footer>
  );
};

export default Footer;
