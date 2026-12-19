import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingCart, Check, Box, Image as ImageIcon } from 'lucide-react';
import api from '../api/axios';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Product3DViewer from '../components/Product3DViewer';
import { formatPrice, resolveImageUrl } from '../utils/format';

const ProductDetailPage = () => {
  const { id } = useParams();
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [viewMode, setViewMode] = useState('3d'); // '3d' | 'photo'
  const [added, setAdded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/products/${id}`)
      .then((res) => setProduct(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Product not found'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-slate-900">{error || 'Product not found'}</h2>
        <Link
          to="/products"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-orange-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Products
        </Link>
      </div>
    );
  }

  const canShop = !user || user.role === 'customer';
  const outOfStock = product.stock <= 0;

  const handleAdd = () => {
    addToCart(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <Link
        to="/products"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-orange-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Products
      </Link>

      <div className="mt-5 grid gap-6 overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:mt-6 sm:gap-8 sm:p-6 md:grid-cols-2 md:p-8">
        <div>
          {/* 3D / Photo View Switcher */}
          <div className="mb-3 inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                viewMode === '3d'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Box className="h-3.5 w-3.5 text-orange-400" />
              3D View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('photo')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                viewMode === 'photo'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Photo
            </button>
          </div>

          {viewMode === '3d' ? (
            <Product3DViewer product={product} heightClass="h-72 sm:h-96" />
          ) : (
            <div className="overflow-hidden rounded-2xl bg-slate-100">
              <img
                src={resolveImageUrl(product.image)}
                alt={product.name}
                className="h-72 w-full object-cover sm:h-96"
              />
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between">
          <div>
            {product.category?.name && (
              <span className="inline-block rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                {product.category.name}
              </span>
            )}
            <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-2 text-2xl font-extrabold text-orange-600 sm:mt-3">
              {formatPrice(product.price)}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:mt-4 sm:text-base">
              {product.description}
            </p>

            <div className="mt-5 flex items-center gap-3 text-sm sm:mt-6">
              <span className="font-medium text-slate-500">Availability:</span>
              {outOfStock ? (
                <span className="font-semibold text-rose-600">Out of Stock</span>
              ) : (
                <span className="font-semibold text-emerald-600">
                  {product.stock} available in stock
                </span>
              )}
            </div>
          </div>

          {canShop && (
            <div className="mt-6 border-t border-slate-100 pt-5 sm:mt-8 sm:pt-6">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={outOfStock}
                    className="p-3 text-slate-600 hover:text-slate-900 disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold text-slate-900">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    disabled={outOfStock || quantity >= product.stock}
                    className="p-3 text-slate-600 hover:text-slate-900 disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={outOfStock}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold text-white shadow-sm transition ${
                    outOfStock
                      ? 'cursor-not-allowed bg-slate-300'
                      : added
                        ? 'bg-emerald-600'
                        : 'bg-orange-600 hover:bg-orange-700'
                  }`}
                >
                  {added ? <Check className="h-5 w-5" /> : <ShoppingCart className="h-5 w-5" />}
                  <span>
                    {outOfStock
                      ? 'Out of Stock'
                      : added
                        ? 'Added to Cart'
                        : `Add to Cart — ${formatPrice(product.price * quantity)}`}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;
