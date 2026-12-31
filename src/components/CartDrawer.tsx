import { useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CartItem,
  OrderDraft,
  OrderRecord,
  PaymentMethod,
} from '../types/store';
import { STORE_INFO } from '../data/seedData';
import {
  buildWhatsAppOrderUrl,
  calcCartTotals,
  formatINR,
  generateOrderCode,
  validateOrderDraft,
} from '../utils/storeLogic';
import { ProductImage } from './ProductImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  userId: string | null;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onPlaceOrder: (order: OrderRecord) => Promise<{ savedToCloud: boolean }>;
}

const INITIAL_DRAFT: OrderDraft = {
  customerName: '',
  phone: '',
  address: '',
  pincode: '',
  paymentMethod: 'COD',
};

export function CartDrawer({
  open,
  items,
  userId,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onPlaceOrder,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [draft, setDraft] = useState<OrderDraft>(INITIAL_DRAFT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    order: OrderRecord;
    whatsappUrl: string;
    savedToCloud: boolean;
  } | null>(null);

  if (!open) return null;

  const totals = calcCartTotals(items, STORE_INFO.freeShippingThreshold);

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('cart');
      setConfirmedOrder(null);
    }
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateOrderDraft(draft);
    setErrors(check.errors);
    setSubmitError(null);
    if (!check.valid) return;
    if (items.length === 0) {
      setSubmitError('Your cart is empty.');
      return;
    }

    setSubmitting(true);
    try {
      const orderCode = generateOrderCode();
      const nowIso = new Date().toISOString();
      const summary = items
        .map((i) => `${i.quantity}x ${i.product.sku}`)
        .join(', ');

      const newOrder: OrderRecord = {
        id: orderCode.toLowerCase(),
        orderCode,
        userId: userId ?? 'guest-local',
        customerName: draft.customerName.trim(),
        phone: draft.phone.trim(),
        address: draft.address.trim(),
        pincode: draft.pincode.trim(),
        paymentMethod: draft.paymentMethod,
        status: 'pending',
        totalAmount: totals.grandTotal,
        itemCount: totals.itemCount,
        itemsSummary: summary.slice(0, 500),
        source: userId ? 'cloud' : 'local',
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const whatsappUrl = buildWhatsAppOrderUrl(
        STORE_INFO.whatsappNumber,
        orderCode,
        newOrder.customerName,
        newOrder.phone,
        newOrder.address,
        newOrder.pincode,
        newOrder.paymentMethod,
        items,
        totals.grandTotal,
      );

      const { savedToCloud } = await onPlaceOrder(newOrder);
      setConfirmedOrder({ order: newOrder, whatsappUrl, savedToCloud });
      setDraft(INITIAL_DRAFT);
      setErrors({});
      onClearCart();
      setStep('confirmed');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Could not place order. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/45" role="dialog" aria-modal="true" aria-label="Shopping Cart">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#2874F0]" />
            <h2 className="text-base font-bold text-slate-900">
              {step === 'cart'
                ? `Your Cart (${totals.itemCount})`
                : step === 'checkout'
                  ? 'Delivery & COD Checkout'
                  : 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close cart drawer"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h3 className="mt-3 text-xl font-bold text-slate-900">
                Order #{confirmedOrder.order.orderCode} Confirmed
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Thank you, {confirmedOrder.order.customerName}. Our Sion store team is preparing your hardware for dispatch.
              </p>

              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm">
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Order Total</span>
                  <span className="font-mono font-bold text-slate-900">
                    {formatINR(confirmedOrder.order.totalAmount)}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Payment Mode</span>
                  <span className="font-medium text-slate-900">
                    {confirmedOrder.order.paymentMethod.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Pincode</span>
                  <span className="font-mono text-slate-900">
                    {confirmedOrder.order.pincode}
                  </span>
                </div>
                <div className="mt-2 border-t border-slate-200 pt-2 text-xs text-slate-500">
                  {confirmedOrder.savedToCloud
                    ? 'Saved to your account orders in real-time.'
                    : 'Saved on this device. Tap below to send instant confirmation on WhatsApp.'}
                </div>
              </div>

              <a
                href={confirmedOrder.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Send Receipt on WhatsApp
              </a>

              <button
                type="button"
                onClick={handleClose}
                className="mt-3 w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Continue Shopping
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <ShoppingBag className="h-12 w-12 text-slate-300" />
              <p className="mt-3 text-base font-semibold text-slate-900">
                Your shopping cart is empty
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Browse laptops, MacBooks, and desktops with 12-month warranty.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="mt-5 rounded-lg bg-[#2874F0] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Browse Products
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-4">
              {items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="flex gap-3 border-b border-slate-100 pb-4"
                >
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-[#F5F7FA] border border-slate-100">
                    <ProductImage src={product.imageUrl} alt={product.title} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-slate-900 line-clamp-2">
                      {product.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {product.ram} · {product.storage}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {formatINR(product.price * quantity)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, -1)}
                          aria-label={`Decrease quantity of ${product.title}`}
                          className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, 1)}
                          disabled={quantity >= product.stock}
                          aria-label={`Increase quantity of ${product.title}`}
                          className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          aria-label={`Remove ${product.title} from cart`}
                          className="ml-1 rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="co-name" className="block text-xs font-semibold text-slate-700">
                  Full Name *
                </label>
                <input
                  id="co-name"
                  type="text"
                  value={draft.customerName}
                  onChange={(e) => setDraft({ ...draft, customerName: e.target.value })}
                  placeholder="e.g. Rohan Sharma"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
                {errors.customerName && (
                  <p className="mt-1 text-xs text-rose-600">{errors.customerName}</p>
                )}
              </div>

              <div>
                <label htmlFor="co-phone" className="block text-xs font-semibold text-slate-700">
                  Mobile / WhatsApp Number *
                </label>
                <input
                  id="co-phone"
                  type="tel"
                  value={draft.phone}
                  onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  placeholder="9820123456"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>
                )}
              </div>

              <div>
                <label htmlFor="co-address" className="block text-xs font-semibold text-slate-700">
                  Full Delivery Address *
                </label>
                <textarea
                  id="co-address"
                  rows={3}
                  value={draft.address}
                  onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                  placeholder="Flat/Building, Street, Landmark, City"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
                {errors.address && (
                  <p className="mt-1 text-xs text-rose-600">{errors.address}</p>
                )}
              </div>

              <div>
                <label htmlFor="co-pincode" className="block text-xs font-semibold text-slate-700">
                  6-Digit Pincode *
                </label>
                <input
                  id="co-pincode"
                  type="text"
                  maxLength={6}
                  value={draft.pincode}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      pincode: e.target.value.replace(/\D/g, '').slice(0, 6),
                    })
                  }
                  placeholder="400022"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
                {errors.pincode && (
                  <p className="mt-1 text-xs text-rose-600">{errors.pincode}</p>
                )}
              </div>

              <fieldset>
                <legend className="block text-xs font-semibold text-slate-700">
                  Payment Method
                </legend>
                <div className="mt-1.5 space-y-2">
                  {(
                    [
                      ['COD', 'Cash on Delivery (COD)'],
                      ['UPI_ON_DELIVERY', 'UPI on Delivery'],
                      ['STORE_PICKUP', 'Pickup at Sion Koliwada Store'],
                    ] as [PaymentMethod, string][]
                  ).map(([val, label]) => (
                    <label
                      key={val}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm ${
                        draft.paymentMethod === val
                          ? 'border-[#2874F0] bg-blue-50 font-semibold text-slate-900'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={draft.paymentMethod === val}
                        onChange={() => setDraft({ ...draft, paymentMethod: val })}
                        className="accent-[#2874F0]"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {submitError && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {submitError}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Drawer Footer Totals */}
        {step !== 'confirmed' && items.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50 px-5 py-4">
            <div className="space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between text-slate-600">
                <span>
                  Subtotal ({totals.itemCount}{' '}
                  {totals.itemCount === 1 ? 'item' : 'items'})
                </span>
                <span className="font-mono">{formatINR(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className={totals.shippingFee === 0 ? 'font-semibold text-emerald-700' : 'font-mono'}>
                  {totals.shippingFee === 0 ? 'FREE' : formatINR(totals.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <span>Total Amount</span>
                <span className="font-mono">{formatINR(totals.grandTotal)}</span>
              </div>
              {totals.totalSavings > 0 && (
                <p className="text-xs font-medium text-emerald-700">
                  You save {formatINR(totals.totalSavings)} off MRP on this order.
                </p>
              )}
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="mt-3.5 w-full rounded-lg bg-[#2874F0] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Proceed to Checkout
              </button>
            ) : (
              <div className="mt-3.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 rounded-lg bg-[#2874F0] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  {submitting ? 'Confirming...' : `Place Order (${formatINR(totals.grandTotal)})`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
