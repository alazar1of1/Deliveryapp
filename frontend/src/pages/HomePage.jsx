import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PackageCheck, ShieldCheck, Clock, Tag } from 'lucide-react';
import api from '../api/axios';
import ProductCard from '../components/ProductCard';

const HomePage = () => {
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clock, setClock] = useState(() => new Date().toLocaleTimeString());

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/products?featured=true')])
      .then(([catRes, prodRes]) => {
        setCategories(catRes.data);
        setFeaturedProducts(prodRes.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900">
        <img
          src="/images/hero-delivery.jpg"
          alt="Courier delivering a package to a doorstep"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-slate-900/35" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-4 py-10 sm:gap-10 sm:px-6 sm:py-24 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-400/30 bg-orange-500/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-orange-200 sm:px-3.5 sm:text-xs">
              Cash on Delivery Available
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:mt-5 sm:text-5xl lg:text-6xl">
              Fast and Reliable Delivery at Your Doorstep.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:mt-5 sm:text-lg">
              Order fresh groceries, hot meals, beverages, and everyday essentials in
              minutes. Our dedicated local couriers deliver straight to your home with
              simple, stress-free Cash on Delivery.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-8 sm:gap-4">
              <Link
                to="/products"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-orange-600/30 transition hover:bg-orange-500 sm:flex-initial sm:px-7 sm:py-3.5 sm:text-base"
              >
                <span>Order Now</span>
                <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
              </Link>
              <a
                href="#categories"
                className="inline-flex flex-1 items-center justify-center rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 sm:flex-initial sm:px-6 sm:py-3.5 sm:text-base"
              >
                Categories
              </a>
            </div>
          </div>

          {/* LCD Dispatch Display Board */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border-4 border-slate-700 bg-slate-900 p-3 shadow-2xl">
              <div className="lcd-screen rounded-xl border border-emerald-500/30 p-5 text-emerald-300">
                <div className="flex items-center justify-between border-b border-emerald-500/20 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                    <span className="font-lcd lcd-glow text-sm font-bold tracking-widest">
                      Smart DELIVERY
                    </span>
                  </div>
                  <span className="font-lcd-mono text-xs text-emerald-400/90">
                    {clock}
                  </span>
                </div>

                <div className="mt-4 space-y-2.5 font-lcd-mono text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-400/75">STATUS</span>
                    <span className="lcd-glow font-bold text-emerald-300">
                      SYSTEM ONLINE
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-400/75">PAYMENT</span>
                    <span className="text-emerald-200">CASH ON DELIVERY</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-400/75">LOCATION SHARE</span>
                    <span className="text-emerald-200">GPS PIN READY</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-400/75">CATEGORIES</span>
                    <span className="lcd-glow font-bold text-emerald-300">
                      {String(categories.length).padStart(2, '0')} ACTIVE
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-400/75">FEATURED ITEMS</span>
                    <span className="lcd-glow font-bold text-emerald-300">
                      {String(featuredProducts.length).padStart(2, '0')} READY
                    </span>
                  </div>
                </div>

                <div className="mt-4 border-t border-emerald-500/20 pt-3 text-center font-lcd-mono text-xs tracking-wider text-emerald-400/90">
                  &gt;&gt; FAST &amp; RELIABLE DOORSTEP DISPATCH &lt;&lt;
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value Highlights */}
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-start gap-4 rounded-xl p-2">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Quick Turnaround</h3>
              <p className="mt-1 text-sm text-slate-500">
                Orders are promptly reviewed, assigned, and dispatched by our team.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4 rounded-xl p-2">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Cash on Delivery</h3>
              <p className="mt-1 text-sm text-slate-500">
                No cards required online—pay safely in cash right when your order arrives.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4 rounded-xl p-2">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-600">
              <PackageCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Clear Order Tracking</h3>
              <p className="mt-1 text-sm text-slate-500">
                Check your order status anytime from Pending through Delivered.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Product Categories */}
      <section id="categories" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Product Categories
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:mt-2 sm:text-sm">
              Browse items organized across our most popular delivery categories.
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 hover:text-orange-700 sm:text-sm"
          >
            <span>View all</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 flex gap-3 overflow-x-auto no-scrollbar sm:mt-8 sm:grid sm:grid-cols-2 lg:grid-cols-5">
            {[...Array(5)].map((_, idx) => (
              <div key={idx} className="h-28 w-40 shrink-0 animate-pulse rounded-2xl bg-slate-200 sm:w-auto" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <p className="mt-6 text-sm text-slate-500">No categories available yet.</p>
        ) : (
          <div className="mt-6 flex snap-x gap-3 overflow-x-auto no-scrollbar pb-2 sm:mt-8 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pb-0 md:grid-cols-3 lg:grid-cols-5">
            {categories.map((category) => (
              <Link
                key={category._id}
                to={`/products?category=${category._id}`}
                className="group w-44 shrink-0 snap-start rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md sm:w-auto sm:p-5"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600 transition group-hover:bg-orange-600 group-hover:text-white sm:h-10 sm:w-10">
                  <Tag className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900 sm:mt-4 sm:text-base">{category.name}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                  {category.description || 'Explore products in this category'}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Products */}
      <section className="bg-slate-100/70 py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Featured Products
              </h2>
              <p className="mt-1 text-xs text-slate-500 sm:mt-2 sm:text-sm">
                Handpicked items ready for fast doorstep delivery.
              </p>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 sm:px-4 sm:py-2 sm:text-sm"
            >
              <span>Shop Catalog</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-6 lg:grid-cols-3">
              {[...Array(6)].map((_, idx) => (
                <div key={idx} className="h-60 animate-pulse rounded-2xl bg-slate-200 sm:h-80" />
              ))}
            </div>
          ) : featuredProducts.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 sm:mt-8">
              No products available yet. Log in as Admin to add products.
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-6 lg:grid-cols-3">
              {featuredProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default HomePage;
