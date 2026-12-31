import { useMemo, useState } from 'react';
import {
  CloudUpload,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Competitor,
  ModelType,
  OrderRecord,
  OrderStatus,
  Product,
  ProductCategory,
  ProductCondition,
  ProductDraft,
} from '../types/store';
import { IMAGE_ASSETS, STORE_INFO } from '../data/seedData';
import {
  calcDiscountPercent,
  formatINR,
  parseHighlights,
  validateProductDraft,
} from '../utils/storeLogic';
import { useFirebase } from '../context/FirebaseProvider';
import { ProductImage } from './ProductImage';

interface AdminPanelProps {
  products: Product[];
  orders: OrderRecord[];
  competitors: Competitor[];
  usingCloudCatalog: boolean;
  onSaveProduct: (
    product: Product,
    isEdit: boolean,
  ) => Promise<'cloud' | 'local'>;
  onDeleteProduct: (productId: string) => Promise<'cloud' | 'local'>;
  onUpdateOrderStatus: (
    orderId: string,
    status: OrderStatus,
  ) => Promise<'cloud' | 'local'>;
  onSyncSeedToCloud: () => Promise<number>;
  onBackToAccount?: () => void;
}

const EMPTY_DRAFT: ProductDraft = {
  sku: '',
  title: '',
  brand: 'Dell',
  category: 'Laptops',
  condition: 'Refurbished A+',
  price: '',
  mrp: '',
  competitorPrice: '',
  stock: '5',
  ram: '16 GB DDR4',
  storage: '512 GB NVMe SSD',
  processor: 'Intel Core i5 11th Gen',
  display: '14.0" FHD IPS',
  warrantyMonths: '12',
  description: '',
  imageUrl: IMAGE_ASSETS.dell,
  modelType: 'laptop',
  accentColor: '#2563EB',
  highlightsText: '12-Month Hardware Warranty\nPan-India Shipping with COD',
  featured: false,
};

const PHOTO_PRESETS = [
  { label: 'Dell Laptop Photo', url: IMAGE_ASSETS.dell, modelType: 'laptop' as ModelType },
  { label: 'MacBook Pro Photo', url: IMAGE_ASSETS.macbook, modelType: 'macbook' as ModelType },
  { label: 'ThinkPad Photo', url: IMAGE_ASSETS.thinkpad, modelType: 'thinkpad' as ModelType },
  { label: 'HP EliteBook Photo', url: IMAGE_ASSETS.hp, modelType: 'laptop' as ModelType },
  { label: 'Desktop PC Photo', url: IMAGE_ASSETS.desktop, modelType: 'desktop' as ModelType },
  { label: 'Accessories Kit Photo', url: IMAGE_ASSETS.accessories, modelType: 'accessory' as ModelType },
];

export function AdminPanel({
  products,
  orders,
  competitors,
  usingCloudCatalog,
  onSaveProduct,
  onDeleteProduct,
  onUpdateOrderStatus,
  onSyncSeedToCloud,
  onBackToAccount,
}: AdminPanelProps) {
  const { user, isAdmin, authBusy, authError, signIn, logout } = useFirebase();
  const [tab, setTab] = useState<'products' | 'orders' | 'competitors'>('products');
  const [search, setSearch] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const stats = useMemo(() => {
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
    const outStock = products.filter((p) => p.stock === 0).length;
    const avgDiscount =
      products.length > 0
        ? Math.round(
            products.reduce((acc, p) => acc + calcDiscountPercent(p.price, p.mrp), 0) /
              products.length,
          )
        : 0;
    const inventoryValue = products.reduce((acc, p) => acc + p.price * p.stock, 0);
    return { lowStock, outStock, avgDiscount, inventoryValue };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      `${p.title} ${p.sku} ${p.brand} ${p.category}`.toLowerCase().includes(q),
    );
  }, [products, search]);

  const openCreate = () => {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setErrors({});
    setEditorOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setDraft({
      sku: p.sku,
      title: p.title,
      brand: p.brand,
      category: p.category,
      condition: p.condition,
      price: String(p.price),
      mrp: String(p.mrp),
      competitorPrice: String(p.competitorPrice),
      stock: String(p.stock),
      ram: p.ram,
      storage: p.storage,
      processor: p.processor,
      display: p.display,
      warrantyMonths: String(p.warrantyMonths),
      description: p.description,
      imageUrl: p.imageUrl,
      modelType: p.modelType,
      accentColor: p.accentColor,
      highlightsText: p.highlights.join('\n'),
      featured: p.featured,
    });
    setErrors({});
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateProductDraft(draft);
    setErrors(check.errors);
    if (!check.valid) return;

    setBusyMessage('Saving product...');
    try {
      const existing = editingId ? products.find((p) => p.id === editingId) : null;
      const slugId =
        editingId ??
        draft.sku
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '-');

      const record: Product = {
        id: slugId,
        sku: draft.sku.trim().toUpperCase(),
        title: draft.title.trim(),
        brand: draft.brand.trim(),
        category: draft.category,
        condition: draft.condition,
        price: Number(draft.price),
        mrp: Number(draft.mrp),
        competitorPrice: Number(draft.competitorPrice),
        rating: existing?.rating ?? 4.7,
        reviewCount: existing?.reviewCount ?? 1,
        stock: Number(draft.stock),
        ram: draft.ram.trim(),
        storage: draft.storage.trim(),
        processor: draft.processor.trim(),
        display: draft.display.trim(),
        warrantyMonths: Number(draft.warrantyMonths),
        description: draft.description.trim(),
        imageUrl: draft.imageUrl.trim() || IMAGE_ASSETS.dell,
        modelType: draft.modelType,
        accentColor: draft.accentColor,
        highlights: parseHighlights(draft.highlightsText),
        featured: draft.featured,
        createdBy: user?.uid ?? 'local-admin',
      };

      const mode = await onSaveProduct(record, Boolean(editingId));
      setEditorOpen(false);
      showToast(
        mode === 'cloud'
          ? `Saved "${record.title}" to Firestore cloud.`
          : `Saved "${record.title}" to browser preview.`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setBusyMessage(null);
    }
  };

  const handleToggleStock = async (product: Product) => {
    const nextStock = product.stock > 0 ? 0 : 8;
    const mode = await onSaveProduct({ ...product, stock: nextStock }, true);
    showToast(
      `Stock set to ${nextStock} (${mode === 'cloud' ? 'Cloud' : 'Preview'}).`,
    );
  };

  const handleDelete = async (product: Product) => {
    const mode = await onDeleteProduct(product.id);
    showToast(
      `Removed "${product.title}" (${mode === 'cloud' ? 'Cloud' : 'Preview'}).`,
    );
  };

  const handleSyncSeed = async () => {
    setBusyMessage('Publishing catalog to cloud...');
    try {
      const count = await onSyncSeedToCloud();
      showToast(`Published ${count} products to live Firestore catalog.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cloud sync failed.');
    } finally {
      setBusyMessage(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-7 sm:px-6">
      {/* Header & Auth Control */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-center md:justify-between">
        <div>
          {onBackToAccount && (
            <button
              type="button"
              onClick={onBackToAccount}
              className="mb-2 text-xs font-semibold text-slate-600 hover:text-[#2874F0]"
            >
              ← Back to Account
            </button>
          )}
          <p className="text-xs font-semibold text-[#2874F0]">
            Admin Panel · {usingCloudCatalog ? 'Live Firestore Sync' : 'Ready to Publish'}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Inventory, Orders & Competitor Manager
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage Perfect Computer catalog pricing, stock availability, COD orders, and Sion market benchmarks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {user ? (
            <>
              <div className="text-right text-xs">
                <p className="font-semibold text-slate-900">{user.email}</p>
                <p className="text-slate-500">
                  {isAdmin ? 'Verified Store Admin' : 'Customer Account'}
                </p>
              </div>
              {isAdmin && !usingCloudCatalog && (
                <button
                  type="button"
                  onClick={handleSyncSeed}
                  disabled={Boolean(busyMessage)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2874F0] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  Publish Seed to Cloud
                </button>
              )}
              <button
                type="button"
                onClick={logout}
                disabled={authBusy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={signIn}
              disabled={authBusy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2874F0] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
            >
              <LogIn className="h-3.5 w-3.5" />
              {authBusy ? 'Connecting...' : 'Admin Google Sign-In'}
            </button>
          )}
        </div>
      </div>

      {!isAdmin && (
        <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-950">
          {user
            ? `Signed in as ${user.email}. Only the authorized store admin (${STORE_INFO.adminEmail}) can push cloud changes; edits made here are saved locally on this browser.`
            : `Local Preview Mode: you can test adding, editing, and managing products right now. Sign in with Google as ${STORE_INFO.adminEmail} to sync products and orders live across all customer devices.`}
        </div>
      )}

      {authError && (
        <p className="mt-3 rounded-lg bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {authError}
        </p>
      )}

      {toast && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800"
        >
          {toast}
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Products</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {products.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
            {stats.outStock} out · {stats.lowStock} low stock
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Stock Value</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatINR(stats.inventoryValue)}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">At selling price</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Orders Logged</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#2874F0] tabular-nums">
            {orders.length}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            {orders.filter((o) => o.status === 'pending').length} pending confirmation
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Avg. Discount vs MRP</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {stats.avgDiscount}%
          </p>
          <p className="mt-0.5 text-xs text-slate-600">Competitive edge in Sion</p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-slate-200/75 p-1" role="tablist">
          {(
            [
              ['products', `Products (${products.length})`],
              ['orders', `Orders (${orders.length})`],
              ['competitors', `Competitors (${competitors.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'products' && (
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU or model..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#2874F0] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {tab === 'products' && (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-3 py-3">SKU</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3 text-right">Price</th>
                  <th className="px-3 py-3 text-right">Competitor</th>
                  <th className="px-3 py-3 text-center">Stock</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-14 shrink-0 overflow-hidden rounded bg-[#F5F7FA] border border-slate-100">
                          <ProductImage src={p.imageUrl} alt={p.title} />
                        </div>
                        <div className="min-w-0 max-w-[260px]">
                          <p className="truncate font-semibold text-slate-900 text-xs sm:text-sm">
                            {p.title}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {p.ram} · {p.storage}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-slate-600">
                      {p.sku}
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-700">{p.category}</td>
                    <td className="px-3 py-3 text-right font-mono text-xs font-bold text-slate-900 tabular-nums">
                      {formatINR(p.price)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                      {formatINR(p.competitorPrice)}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleStock(p)}
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                          p.stock === 0
                            ? 'bg-rose-50 text-rose-700'
                            : p.stock <= 5
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                        }`}
                        title="Click to toggle availability"
                      >
                        {p.stock === 0 ? 'Out of stock' : `${p.stock} units`}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          aria-label={`Edit ${p.title}`}
                          className="rounded p-1.5 text-slate-600 hover:bg-blue-50 hover:text-[#2874F0]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          aria-label={`Delete ${p.title}`}
                          className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                      No products matched &ldquo;{search}&rdquo;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {orders.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-slate-500">
              No customer orders yet. Place a test COD order from the storefront to see it here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-3 py-3">Customer</th>
                    <th className="px-3 py-3">Items</th>
                    <th className="px-3 py-3">Payment</th>
                    <th className="px-3 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                        {ord.orderCode}
                        <span className="block font-sans text-[11px] font-normal text-slate-400">
                          {ord.source === 'cloud' ? 'Cloud' : 'Local'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-xs">
                        <p className="font-semibold text-slate-900">{ord.customerName}</p>
                        <p className="text-slate-500">
                          {ord.phone} · {ord.pincode}
                        </p>
                      </td>
                      <td className="px-3 py-3 max-w-[220px] truncate text-xs text-slate-700">
                        {ord.itemsSummary}
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-600">
                        {ord.paymentMethod.replace(/_/g, ' ')}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-xs font-bold text-slate-900 tabular-nums">
                        {formatINR(ord.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <select
                          aria-label={`Order status for ${ord.orderCode}`}
                          value={ord.status}
                          onChange={(e) =>
                            onUpdateOrderStatus(ord.id, e.target.value as OrderStatus)
                          }
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-[#2874F0] focus:outline-none"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'competitors' && (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {competitors.map((c) => (
            <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-bold text-slate-900">{c.name}</h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {c.distanceKm.toFixed(1)} km · {c.warrantyMonths}m warranty
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{c.area}</p>
              <p className="mt-3 text-xs text-slate-700">
                <span className="font-semibold">Gap to capture:</span> {c.gap}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Product Add/Edit Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Product' : 'Add Product'}
        >
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <h2 className="text-base font-bold text-slate-900">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close product editor"
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pd-sku" className="block text-xs font-semibold text-slate-700">
                    SKU *
                  </label>
                  <input
                    id="pd-sku"
                    type="text"
                    value={draft.sku}
                    onChange={(e) => setDraft({ ...draft, sku: e.target.value })}
                    placeholder="PC-DL-7420-I7"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#2874F0] focus:outline-none"
                  />
                  {errors.sku && <p className="mt-1 text-xs text-rose-600">{errors.sku}</p>}
                </div>

                <div>
                  <label htmlFor="pd-brand" className="block text-xs font-semibold text-slate-700">
                    Brand *
                  </label>
                  <input
                    id="pd-brand"
                    type="text"
                    value={draft.brand}
                    onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
                    placeholder="Dell / HP / Lenovo / Apple"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2874F0] focus:outline-none"
                  />
                  {errors.brand && <p className="mt-1 text-xs text-rose-600">{errors.brand}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="pd-title" className="block text-xs font-semibold text-slate-700">
                  Product Title *
                </label>
                <input
                  id="pd-title"
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="Dell Latitude 7420 — Core i7 11th Gen"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2874F0] focus:outline-none"
                />
                {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="pd-cat" className="block text-xs font-semibold text-slate-700">
                    Category
                  </label>
                  <select
                    id="pd-cat"
                    value={draft.category}
                    onChange={(e) =>
                      setDraft({ ...draft, category: e.target.value as ProductCategory })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2874F0] focus:outline-none"
                  >
                    <option value="Laptops">Laptops</option>
                    <option value="MacBooks">MacBooks</option>
                    <option value="Desktops">Desktops</option>
                    <option value="Workstations">Workstations</option>
                    <option value="Accessories">Accessories</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pd-cond" className="block text-xs font-semibold text-slate-700">
                    Condition
                  </label>
                  <select
                    id="pd-cond"
                    value={draft.condition}
                    onChange={(e) =>
                      setDraft({ ...draft, condition: e.target.value as ProductCondition })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2874F0] focus:outline-none"
                  >
                    <option value="Refurbished A+">Refurbished A+</option>
                    <option value="Like New">Like New</option>
                    <option value="Brand New">Brand New</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pd-photo" className="block text-xs font-semibold text-slate-700">
                    Photo & 3D Model
                  </label>
                  <select
                    id="pd-photo"
                    value={draft.imageUrl}
                    onChange={(e) => {
                      const chosen = PHOTO_PRESETS.find((x) => x.url === e.target.value);
                      setDraft({
                        ...draft,
                        imageUrl: e.target.value,
                        modelType: chosen?.modelType ?? draft.modelType,
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#2874F0] focus:outline-none"
                  >
                    {PHOTO_PRESETS.map((p) => (
                      <option key={p.url} value={p.url}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label htmlFor="pd-price" className="block text-xs font-semibold text-slate-700">
                    Selling Price (₹) *
                  </label>
                  <input
                    id="pd-price"
                    type="number"
                    value={draft.price}
                    onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                  {errors.price && <p className="mt-1 text-xs text-rose-600">{errors.price}</p>}
                </div>
                <div>
                  <label htmlFor="pd-mrp" className="block text-xs font-semibold text-slate-700">
                    MRP (₹) *
                  </label>
                  <input
                    id="pd-mrp"
                    type="number"
                    value={draft.mrp}
                    onChange={(e) => setDraft({ ...draft, mrp: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                  {errors.mrp && <p className="mt-1 text-xs text-rose-600">{errors.mrp}</p>}
                </div>
                <div>
                  <label htmlFor="pd-comp" className="block text-xs font-semibold text-slate-700">
                    Competitor Price *
                  </label>
                  <input
                    id="pd-comp"
                    type="number"
                    value={draft.competitorPrice}
                    onChange={(e) => setDraft({ ...draft, competitorPrice: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                  {errors.competitorPrice && (
                    <p className="mt-1 text-xs text-rose-600">{errors.competitorPrice}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="pd-stock" className="block text-xs font-semibold text-slate-700">
                    Stock Qty *
                  </label>
                  <input
                    id="pd-stock"
                    type="number"
                    value={draft.stock}
                    onChange={(e) => setDraft({ ...draft, stock: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                  {errors.stock && <p className="mt-1 text-xs text-rose-600">{errors.stock}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pd-proc" className="block text-xs font-semibold text-slate-700">
                    Processor *
                  </label>
                  <input
                    id="pd-proc"
                    type="text"
                    value={draft.processor}
                    onChange={(e) => setDraft({ ...draft, processor: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  {errors.processor && <p className="mt-1 text-xs text-rose-600">{errors.processor}</p>}
                </div>
                <div>
                  <label htmlFor="pd-disp" className="block text-xs font-semibold text-slate-700">
                    Display / Bundle *
                  </label>
                  <input
                    id="pd-disp"
                    type="text"
                    value={draft.display}
                    onChange={(e) => setDraft({ ...draft, display: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  {errors.display && <p className="mt-1 text-xs text-rose-600">{errors.display}</p>}
                </div>
                <div>
                  <label htmlFor="pd-ram" className="block text-xs font-semibold text-slate-700">
                    RAM *
                  </label>
                  <input
                    id="pd-ram"
                    type="text"
                    value={draft.ram}
                    onChange={(e) => setDraft({ ...draft, ram: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  {errors.ram && <p className="mt-1 text-xs text-rose-600">{errors.ram}</p>}
                </div>
                <div>
                  <label htmlFor="pd-storage" className="block text-xs font-semibold text-slate-700">
                    Storage *
                  </label>
                  <input
                    id="pd-storage"
                    type="text"
                    value={draft.storage}
                    onChange={(e) => setDraft({ ...draft, storage: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  {errors.storage && <p className="mt-1 text-xs text-rose-600">{errors.storage}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="pd-desc" className="block text-xs font-semibold text-slate-700">
                  Description *
                </label>
                <textarea
                  id="pd-desc"
                  rows={2}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="Condition details, battery health, ideal workload..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-rose-600">{errors.description}</p>
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={draft.featured}
                  onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                  className="accent-[#2874F0]"
                />
                Feature product at top of storefront catalog
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={Boolean(busyMessage)}
                  className="rounded-lg bg-[#2874F0] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  {busyMessage || (editingId ? 'Save Changes' : 'Create Product')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
