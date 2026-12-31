import { ShoppingCart, Star, Box } from 'lucide-react';
import type { Product } from '../types/store';
import {
  calcCompetitorSavings,
  calcDiscountPercent,
  formatINR,
  getEmiEstimate,
} from '../utils/storeLogic';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  onView: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({ product, onView, onAddToCart }: ProductCardProps) {
  const discount = calcDiscountPercent(product.price, product.mrp);
  const compSave = calcCompetitorSavings(product.price, product.competitorPrice);
  const outOfStock = product.stock <= 0;

  return (
    <article
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      data-testid={`product-card-${product.id}`}
    >
      {/* Uniform 4:3 Studio Product Photography */}
      <button
        type="button"
        onClick={() => onView(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F7FA] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2874F0]"
        aria-label={`View details for ${product.title}`}
      >
        <ProductImage
          src={product.imageUrl}
          alt={product.title}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/75 text-xs font-semibold text-rose-700">
            Out of Stock
          </div>
        )}
      </button>

      {/* Clean Flipkart-inspired Vertical Field Order */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate font-medium text-slate-600">
            {product.brand}
            <span className="mx-1.5 text-slate-300" aria-hidden="true">
              ·
            </span>
            {product.condition}
          </span>
          <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-emerald-700 px-1.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
            {product.rating.toFixed(1)}
            <Star className="h-2.5 w-2.5 fill-current" />
          </span>
        </div>

        <button
          type="button"
          onClick={() => onView(product)}
          className="mt-1.5 text-left text-[15px] font-semibold leading-snug text-slate-900 line-clamp-2 hover:text-[#2874F0] focus-visible:outline-none focus-visible:underline"
        >
          {product.title}
        </button>

        <p className="mt-1 text-xs text-slate-500 line-clamp-1">
          {product.ram.replace(' DDR4', '').replace(' 3200MHz', '')} · {product.storage.replace('PCIe ', '')} · {product.warrantyMonths}m Warranty
        </p>

        {/* Price Baseline Row */}
        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
          <span className="font-mono text-lg font-bold text-slate-900">
            {formatINR(product.price)}
          </span>
          {product.mrp > product.price && (
            <span className="font-mono text-xs text-slate-400 line-through">
              {formatINR(product.mrp)}
            </span>
          )}
          {discount > 0 && (
            <span className="text-xs font-semibold text-emerald-700">
              {discount}% off
            </span>
          )}
        </div>

        <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
          {compSave > 0 ? (
            <span className="font-medium text-indigo-700">
              Save {formatINR(compSave)} vs nearby dealers
            </span>
          ) : (
            <span>No-Cost EMI from {formatINR(getEmiEstimate(product.price))}/mo</span>
          )}
          <span className="mx-1.5 text-slate-300" aria-hidden="true">
            ·
          </span>
          <span>{product.reviewCount} reviews</span>
        </div>

        {/* Contiguous Bottom Actions */}
        <div className="mt-auto flex items-center gap-2 pt-4">
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onAddToCart(product)}
            aria-label={`Add ${product.title} to cart`}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              outOfStock
                ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                : 'bg-[#2874F0] text-white hover:bg-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2874F0] focus-visible:ring-offset-1'
            }`}
          >
            <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
            {outOfStock ? 'Unavailable' : 'Add to Cart'}
          </button>
          <button
            type="button"
            onClick={() => onView(product)}
            aria-label={`Inspect ${product.title} in 3D`}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <Box className="h-3.5 w-3.5" />
            3D View
          </button>
        </div>
      </div>
    </article>
  );
}
