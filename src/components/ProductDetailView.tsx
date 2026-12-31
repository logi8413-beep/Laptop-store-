import { useState } from 'react';
import {
  ArrowLeft,
  Box,
  Check,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import type { Product } from '../types/store';
import { STORE_INFO } from '../data/seedData';
import {
  buildWhatsAppInquiryUrl,
  calcCompetitorSavings,
  calcDiscountPercent,
  formatINR,
  getEmiEstimate,
} from '../utils/storeLogic';
import { ProductImage } from './ProductImage';
import { Showcase3D } from './Showcase3D';

interface ProductDetailViewProps {
  product: Product;
  onBack: () => void;
  onAddToCart: (product: Product) => void;
  onBuyNow: (product: Product) => void;
}

export function ProductDetailView({
  product,
  onBack,
  onAddToCart,
  onBuyNow,
}: ProductDetailViewProps) {
  const [mediaTab, setMediaTab] = useState<'photo' | '3d'>('3d');
  const discount = calcDiscountPercent(product.price, product.mrp);
  const compSave = calcCompetitorSavings(product.price, product.competitorPrice);
  const outOfStock = product.stock <= 0;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:py-8">
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Store
      </button>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left Sticky Gallery + 3D Toggle */}
        <div className="lg:col-span-6 lg:sticky lg:top-20">
          <div className="mb-3 flex items-center gap-1.5 rounded-lg bg-slate-200/70 p-1 w-fit">
            <button
              type="button"
              onClick={() => setMediaTab('photo')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mediaTab === 'photo'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Studio Photo
            </button>
            <button
              type="button"
              onClick={() => setMediaTab('3d')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mediaTab === '3d'
                  ? 'bg-white text-[#2874F0] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              Interactive 3D
            </button>
          </div>

          {mediaTab === '3d' ? (
            <Showcase3D
              modelType={product.modelType}
              labelTitle={product.brand + ' ' + product.category}
              specLine={`${product.ram} · ${product.storage}`}
              initialColor={product.modelType === 'thinkpad' ? '#1E293B' : '#94A3B8'}
              compact
            />
          ) : (
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200 bg-[#F5F7FA]">
              <ProductImage src={product.imageUrl} alt={product.title} />
            </div>
          )}

          {/* Action Buttons Under Gallery on Desktop */}
          <div className="mt-4 hidden sm:grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onAddToCart(product)}
              className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors ${
                outOfStock
                  ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                  : 'border-[#2874F0] bg-white text-[#2874F0] hover:bg-blue-50'
              }`}
            >
              <ShoppingCart className="h-4 w-4" />
              Add to Cart
            </button>
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onBuyNow(product)}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold text-white transition-colors ${
                outOfStock
                  ? 'cursor-not-allowed bg-slate-300'
                  : 'bg-[#2874F0] hover:bg-[#1D4ED8]'
              }`}
            >
              Buy Now (COD Available)
            </button>
          </div>
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-700">{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span>{product.condition}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-600">{product.sku}</span>
          </div>

          <h1 className="mt-2 text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
            {product.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2 py-0.5 text-xs font-semibold text-white tabular-nums">
              {product.rating.toFixed(1)}
              <Star className="h-3 w-3 fill-current" />
            </span>
            <span className="text-slate-600 tabular-nums">
              {product.reviewCount} verified buyer ratings
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span
              className={`font-semibold ${
                outOfStock ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {outOfStock ? 'Out of stock' : `${product.stock} in stock at Sion`}
            </span>
          </div>

          {/* Pricing Block */}
          <div className="mt-5 border-y border-slate-100 py-5">
            <div className="flex flex-wrap items-baseline gap-3 tabular-nums">
              <span className="font-mono text-3xl font-bold text-slate-900">
                {formatINR(product.price)}
              </span>
              {product.mrp > product.price && (
                <span className="font-mono text-base text-slate-400 line-through">
                  {formatINR(product.mrp)}
                </span>
              )}
              {discount > 0 && (
                <span className="text-sm font-bold text-emerald-700">
                  {discount}% off
                </span>
              )}
            </div>

            {compSave > 0 && (
              <p className="mt-2 text-sm text-indigo-800">
                Nearby Sion / Lamington Road average:{' '}
                <span className="font-mono line-through text-slate-500">
                  {formatINR(product.competitorPrice)}
                </span>{' '}
                — you save{' '}
                <span className="font-mono font-bold">
                  {formatINR(compSave)}
                </span>
                .
              </p>
            )}

            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
              No-Cost EMI estimate from {formatINR(getEmiEstimate(product.price))}/mo · GST billing available
            </p>
          </div>

          {/* Trust Highlights */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-start gap-2.5 text-xs text-slate-700">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#2874F0]" />
              <div>
                <p className="font-semibold text-slate-900">
                  {product.warrantyMonths}-Month Warranty
                </p>
                <p className="text-slate-500">In-store Sion support</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-xs text-slate-700">
              <Truck className="h-4 w-4 shrink-0 text-[#2874F0]" />
              <div>
                <p className="font-semibold text-slate-900">Pan-India COD</p>
                <p className="text-slate-500">Free above ₹15,000</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-xs text-slate-700">
              <MapPin className="h-4 w-4 shrink-0 text-[#2874F0]" />
              <div>
                <p className="font-semibold text-slate-900">Store Pickup</p>
                <p className="text-slate-500">GTB Nagar / Sion</p>
              </div>
            </div>
          </div>

          {/* Key Description & Highlights */}
          <p className="mt-5 text-sm leading-relaxed text-slate-600">
            {product.description}
          </p>

          <ul className="mt-4 space-y-2">
            {product.highlights.map((h) => (
              <li key={h} className="flex items-start gap-2 text-sm text-slate-700">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{h}</span>
              </li>
            ))}
          </ul>

          {/* Specifications Table */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h2 className="text-sm font-bold text-slate-900">
              Technical Specifications
            </h2>
            <dl className="mt-3 divide-y divide-slate-100 text-sm">
              {[
                ['Processor', product.processor],
                ['Memory (RAM)', product.ram],
                ['Storage', product.storage],
                ['Display / Bundle', product.display],
                ['Condition Grade', product.condition],
                ['Warranty Coverage', `${product.warrantyMonths} Months Hardware Warranty`],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500 shrink-0">{label}</dt>
                  <dd className="text-right font-medium text-slate-900">{val}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* WhatsApp Direct Inquiry */}
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={buildWhatsAppInquiryUrl(STORE_INFO.whatsappNumber, product)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-600 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 sm:w-auto"
            >
              <MessageCircle className="h-4 w-4" />
              Ask on WhatsApp ({STORE_INFO.phoneDisplay})
            </a>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Buy Bar */}
      <div className="fixed right-0 bottom-0 left-0 z-30 flex items-center gap-2 border-t border-slate-200 bg-white px-4 py-2.5 sm:hidden shadow-lg">
        <div className="min-w-0 flex-1 tabular-nums">
          <div className="font-mono text-base font-bold text-slate-900 leading-tight">
            {formatINR(product.price)}
          </div>
          <div className="text-[11px] font-medium text-emerald-700 truncate">
            {discount > 0 ? `${discount}% off · COD` : 'COD Available'}
          </div>
        </div>
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => onAddToCart(product)}
          className="rounded-lg border border-[#2874F0] px-3 py-2 text-xs font-semibold text-[#2874F0] whitespace-nowrap"
        >
          Add
        </button>
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => onBuyNow(product)}
          className="rounded-lg bg-[#2874F0] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
        >
          Buy Now
        </button>
      </div>
    </div>
  );
}
