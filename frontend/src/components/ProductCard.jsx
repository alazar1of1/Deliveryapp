import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Check, Eye, Box } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Product3DModal from './Product3DModal';
import { formatPrice, resolveImageUrl } from '../utils/format';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [added, setAdded] = useState(false);
  const [open3D, setOpen3D] = useState(false);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, active: false });

  const canShop = !user || user.role === 'customer';
  const outOfStock = product.stock <= 0;

  const handleAdd = () => {
    addToCart(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  const handlePointerMove = (e) => {
    if (e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: (0.5 - y) * 12,
      rotateY: (x - 0.5) * 14,
      glareX: x * 100,
      glareY: y * 100,
      active: true,
    });
  };

  const resetTilt = () => {
    setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, active: false });
  };

  return (
    <>
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        style={{
          transform: tilt.active
            ? `perspective(950px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) scale3d(1.015, 1.015, 1.015)`
            : 'perspective(950px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
          transition: tilt.active ? 'transform 80ms ease-out' : 'transform 260ms ease-out',
          transformStyle: 'preserve-3d',
        }}
        className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-xl"
      >
        {/* Dynamic 3D Specular Glare Overlay */}
        {tilt.active && (
          <div
            className="pointer-events-none absolute inset-0 z-20 opacity-30"
            style={{
              background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.85), transparent 60%)`,
            }}
          />
        )}

        <div className="relative block h-32 overflow-hidden bg-slate-100 sm:h-48">
          <Link to={`/products/${product._id}`} className="block h-full w-full">
            <img
              src={resolveImageUrl(product.image)}
              alt={product.name}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          </Link>

          {product.category?.name && (
            <span className="pointer-events-none absolute left-2 top-2 max-w-[65%] truncate rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-slate-700 shadow-sm backdrop-blur sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-xs">
              {product.category.name}
            </span>
          )}

          {/* 3D Interactive Trigger Button on Every Product */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setOpen3D(true);
            }}
            className="absolute bottom-2 right-2 z-30 inline-flex items-center gap-1 rounded-full bg-slate-900/85 px-2.5 py-1 text-[11px] font-bold text-white shadow-md backdrop-blur transition hover:bg-orange-600 sm:bottom-3 sm:right-3"
            title="Inspect in 3D"
          >
            <Box className="h-3 w-3 text-orange-400" />
            <span>3D</span>
          </button>

          {outOfStock && (
            <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-semibold text-white sm:right-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-xs">
              Out of Stock
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-3 sm:p-5">
          <Link to={`/products/${product._id}`}>
            <h3 className="line-clamp-1 text-sm font-bold text-slate-900 transition group-hover:text-orange-600 sm:text-base">
              {product.name}
            </h3>
          </Link>
          <p className="mt-1 line-clamp-2 flex-1 text-xs text-slate-500 sm:mt-1.5 sm:text-sm">
            {product.description}
          </p>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 sm:mt-4 sm:pt-4">
            <div>
              <span className="text-sm font-extrabold text-slate-900 sm:text-lg">
                {formatPrice(product.price)}
              </span>
              <p className="text-[11px] text-slate-400 sm:text-xs">{product.stock} left</p>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <Link
                to={`/products/${product._id}`}
                className="hidden rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 sm:inline-flex"
                title="View Details"
              >
                <Eye className="h-4 w-4" />
              </Link>
              {canShop && (
                <button
                  onClick={handleAdd}
                  disabled={outOfStock}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-sm ${
                    outOfStock
                      ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                      : added
                        ? 'bg-emerald-600 text-white'
                        : 'bg-orange-600 text-white hover:bg-orange-700'
                  }`}
                >
                  {added ? (
                    <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  ) : (
                    <ShoppingCart className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  )}
                  <span>{added ? 'Added' : 'Add'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {open3D && (
        <Product3DModal
          product={product}
          canShop={canShop}
          onClose={() => setOpen3D(false)}
          onAddToCart={(prod) => addToCart(prod, 1)}
        />
      )}
    </>
  );
};

export default ProductCard;
