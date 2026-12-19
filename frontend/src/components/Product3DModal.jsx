import { X, ShoppingCart } from 'lucide-react';
import Product3DViewer from './Product3DViewer';
import { formatPrice } from '../utils/format';

const Product3DModal = ({ product, onClose, onAddToCart, canShop }) => {
  if (!product) return null;
  const outOfStock = product.stock <= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
              3D Product Showcase
            </p>
            <h2 className="text-lg font-extrabold text-slate-900">{product.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close 3D modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5">
          <Product3DViewer product={product} heightClass="h-72 sm:h-80" />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xl font-extrabold text-slate-900">
                {formatPrice(product.price)}
              </span>
              <p className="text-xs text-slate-500">
                {outOfStock ? 'Out of Stock' : `${product.stock} available in stock`}
              </p>
            </div>

            {canShop && (
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  onAddToCart?.(product);
                  onClose();
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>{outOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Product3DModal;
