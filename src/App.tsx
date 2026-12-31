import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Truck,
  X,
  MessageCircle,
  CheckCircle2,
} from 'lucide-react';
import type {
  AppView,
  CartItem,
  Competitor,
  ModelType,
  OrderRecord,
  OrderStatus,
  PriceBracket,
  Product,
  ProductCategory,
  ProductFilters,
  SortOption,
} from './types/store';
import { SEED_COMPETITORS, SEED_PRODUCTS, STORE_INFO } from './data/seedData';
import {
  calcCartTotals,
  filterAndSortProducts,
} from './utils/storeLogic';
import {
  createOrderInDb,
  createProductInDb,
  deleteProductFromDb,
  fetchCompetitorsFromDb,
  fetchOrdersFromDb,
  fetchProductsFromDb,
  updateOrderStatusInDb,
  updateProductInDb,
} from './lib/firebase';
import { useFirebase } from './context/FirebaseProvider';
import { BrandMark } from './components/BrandMark';
import { Showcase3D } from './components/Showcase3D';
import { ProductCard } from './components/ProductCard';
import { ProductDetailView } from './components/ProductDetailView';
import { CartDrawer } from './components/CartDrawer';
import { CompetitorsView } from './components/CompetitorsView';
import { AccountView } from './components/AccountView';
import { AdminPanel } from './components/AdminPanel';
import { Footer } from './components/Footer';

const STORAGE_KEYS = {
  cart: 'pc_sion_cart_v1',
  products: 'pc_sion_products_v1',
  orders: 'pc_sion_orders_v1',
};

const CATEGORIES: (ProductCategory | 'All')[] = [
  'All',
  'Laptops',
  'MacBooks',
  'Desktops',
  'Workstations',
  'Accessories',
];

const HERO_META: Record<ModelType, { title: string; spec: string }> = {
  laptop: { title: 'Dell Latitude 5320', spec: 'i5 11th Gen · 16GB · 256GB NVMe' },
  macbook: { title: 'MacBook Pro M1', spec: '8-Core M1 · 512GB · Retina' },
  thinkpad: { title: 'ThinkPad T480', spec: 'i7 · 16GB · 512GB · 2GB VRAM' },
  desktop: { title: 'RTX Workstation PC', spec: 'i7-12700 · 32GB · RTX 3060 12GB' },
  accessory: { title: 'Pro Upgrade Kit', spec: '1TB NVMe · Wireless Mouse · 65W GaN' },
};

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const { user, authReady, isAdmin } = useFirebase();

  const [view, setView] = useState<AppView>('store');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [heroModel, setHeroModel] = useState<ModelType>('laptop');
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [products, setProducts] = useState<Product[]>(() =>
    readJsonStorage<Product[]>(STORAGE_KEYS.products, SEED_PRODUCTS),
  );
  const [usingCloudCatalog, setUsingCloudCatalog] = useState(false);

  const [competitors, setCompetitors] = useState<Competitor[]>(SEED_COMPETITORS);

  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readJsonStorage<OrderRecord[]>(STORAGE_KEYS.orders, []),
  );

  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = readJsonStorage<{ productId: string; quantity: number }[]>(
      STORAGE_KEYS.cart,
      [],
    );
    const seedMap = new Map(
      readJsonStorage<Product[]>(STORAGE_KEYS.products, SEED_PRODUCTS).map((p) => [
        p.id,
        p,
      ]),
    );
    return saved
      .map((entry) => {
        const prod = seedMap.get(entry.productId);
        return prod ? { product: prod, quantity: Math.max(1, entry.quantity) } : null;
      })
      .filter((x): x is CartItem => x !== null);
  });

  const [filters, setFilters] = useState<ProductFilters>({
    search: '',
    category: 'All',
    brand: 'All',
    priceBracket: 'all',
    inStockOnly: false,
    sortBy: 'featured',
  });

  const catalogRef = useRef<HTMLElement | null>(null);
  const studioRef = useRef<HTMLElement | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  }, []);

  // Load live catalog from Firestore when available
  useEffect(() => {
    let active = true;
    fetchProductsFromDb()
      .then((cloudProducts) => {
        if (!active) return;
        if (cloudProducts.length > 0) {
          setProducts(cloudProducts);
          setUsingCloudCatalog(true);
        }
      })
      .catch(() => {
        // Fallback smoothly to cached/seed catalog
      });

    fetchCompetitorsFromDb()
      .then((cloudComp) => {
        if (!active) return;
        if (cloudComp.length > 0) setCompetitors(cloudComp);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Load authenticated user's / admin's Firestore orders once auth is ready
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    fetchOrdersFromDb(user.uid, isAdmin)
      .then((cloudOrders) => {
        if (!active) return;
        setOrders((prev) => {
          const localOnly = prev.filter((o) => o.source === 'local');
          const cloudIds = new Set(cloudOrders.map((c) => c.id));
          return [...cloudOrders, ...localOnly.filter((l) => !cloudIds.has(l.id))];
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authReady, user, isAdmin]);

  // Persist cart & local products/orders to localStorage
  useEffect(() => {
    try {
      const compact = cart.map((i) => ({
        productId: i.product.id,
        quantity: i.quantity,
      }));
      window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(compact));
    } catch {}
  }, [cart]);

  useEffect(() => {
    if (!usingCloudCatalog) {
      try {
        window.localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
      } catch {}
    }
  }, [products, usingCloudCatalog]);

  useEffect(() => {
    try {
      const localOnly = orders.filter((o) => o.source === 'local');
      window.localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(localOnly));
    } catch {}
  }, [orders]);

  const brands = useMemo(() => {
    const set = new Set(products.map((p) => p.brand));
    return ['All', ...Array.from(set).sort()];
  }, [products]);

  const visibleProducts = useMemo(
    () => filterAndSortProducts(products, filters),
    [products, filters],
  );

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId],
  );

  const cartTotals = useMemo(
    () => calcCartTotals(cart, STORE_INFO.freeShippingThreshold),
    [cart],
  );

  const navigate = (next: AppView) => {
    setView(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProduct = (product: Product) => {
    setSelectedProductId(product.id);
    setView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (product: Product) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: i.quantity + 1 }
            : i,
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    notify(`Added "${product.brand} ${product.category}" to cart`);
  };

  const handleBuyNow = (product: Product) => {
    handleAddToCart(product);
    setCartOpen(true);
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.product.id !== productId) return i;
          const next = Math.min(i.product.stock, i.quantity + delta);
          return next <= 0 ? null : { ...i, quantity: next };
        })
        .filter((x): x is CartItem => x !== null),
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const handlePlaceOrder = async (order: OrderRecord) => {
    let savedToCloud = false;
    if (user && user.emailVerified) {
      try {
        await createOrderInDb({
          id: order.id,
          orderCode: order.orderCode,
          userId: user.uid,
          customerName: order.customerName,
          phone: order.phone,
          address: order.address,
          pincode: order.pincode,
          paymentMethod: order.paymentMethod,
          status: 'pending',
          totalAmount: order.totalAmount,
          itemCount: order.itemCount,
          itemsSummary: order.itemsSummary,
        });
        savedToCloud = true;
      } catch {
        savedToCloud = false;
      }
    }
    const stored: OrderRecord = {
      ...order,
      source: savedToCloud ? 'cloud' : 'local',
    };
    setOrders((prev) => [stored, ...prev]);
    return { savedToCloud };
  };

  const handleSaveProduct = async (
    product: Product,
    isEdit: boolean,
  ): Promise<'cloud' | 'local'> => {
    let mode: 'cloud' | 'local' = 'local';
    if (isAdmin && user) {
      if (isEdit && usingCloudCatalog) {
        await updateProductInDb(product.id, {
          sku: product.sku,
          title: product.title,
          brand: product.brand,
          category: product.category,
          condition: product.condition,
          price: product.price,
          mrp: product.mrp,
          competitorPrice: product.competitorPrice,
          rating: product.rating,
          reviewCount: product.reviewCount,
          stock: product.stock,
          ram: product.ram,
          storage: product.storage,
          processor: product.processor,
          display: product.display,
          warrantyMonths: product.warrantyMonths,
          description: product.description,
          imageUrl: product.imageUrl,
          modelType: product.modelType,
          accentColor: product.accentColor,
          highlights: product.highlights,
          featured: product.featured,
        });
        mode = 'cloud';
      } else {
        await createProductInDb(product, user.uid);
        setUsingCloudCatalog(true);
        mode = 'cloud';
      }
    }

    setProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        return prev.map((p) => (p.id === product.id ? product : p));
      }
      return [product, ...prev];
    });
    return mode;
  };

  const handleDeleteProduct = async (
    productId: string,
  ): Promise<'cloud' | 'local'> => {
    let mode: 'cloud' | 'local' = 'local';
    if (isAdmin && usingCloudCatalog) {
      await deleteProductFromDb(productId);
      mode = 'cloud';
    }
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
    return mode;
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    status: OrderStatus,
  ): Promise<'cloud' | 'local'> => {
    const target = orders.find((o) => o.id === orderId);
    let mode: 'cloud' | 'local' = 'local';
    if (isAdmin && target?.source === 'cloud') {
      await updateOrderStatusInDb(orderId, status);
      mode = 'cloud';
    }
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, status, updatedAt: new Date().toISOString() }
          : o,
      ),
    );
    return mode;
  };

  const handleSyncSeedToCloud = async (): Promise<number> => {
    if (!isAdmin || !user) return 0;
    let count = 0;
    for (const item of products) {
      await createProductInDb(item, user.uid);
      count += 1;
    }
    setUsingCloudCatalog(true);
    return count;
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      category: 'All',
      brand: 'All',
      priceBracket: 'all',
      inStockOnly: false,
      sortBy: 'featured',
    });
  };

  const scrollToCatalog = () => {
    if (view !== 'store') {
      setView('store');
      window.setTimeout(() => {
        catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToStudio = () => {
    if (view !== 'store') {
      setView('store');
      window.setTimeout(() => {
        studioRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      studioRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const activeFiltersCount =
    (filters.category !== 'All' ? 1 : 0) +
    (filters.brand !== 'All' ? 1 : 0) +
    (filters.priceBracket !== 'all' ? 1 : 0) +
    (filters.inStockOnly ? 1 : 0) +
    (filters.search.trim().length > 0 ? 1 : 0);

  return (
    <div className="flex min-h-screen flex-col bg-[#F1F3F6] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract (compact 56px height <= 7% mobile viewport) */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('store')}
            className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2874F0] rounded"
          >
            <BrandMark size={30} />
            <span>{STORE_INFO.name}</span>
          </button>

          {/* Zone 2: 4 Single-Line Nav Links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            aria-label="Primary navigation"
          >
            <button
              type="button"
              onClick={() => navigate('store')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                view === 'store' || view === 'product'
                  ? 'font-semibold text-[#2874F0]'
                  : ''
              }`}
            >
              Store
            </button>
            <button
              type="button"
              onClick={scrollToStudio}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              3D Studio
            </button>
            <button
              type="button"
              onClick={() => navigate('competitors')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                view === 'competitors' ? 'font-semibold text-[#2874F0]' : ''
              }`}
            >
              Competitors
            </button>
            <button
              type="button"
              onClick={() => navigate('account')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                view === 'account' || view === 'admin'
                  ? 'font-semibold text-[#2874F0]'
                  : ''
              }`}
            >
              {user ? 'Account' : 'Login'}
            </button>
          </nav>

          {/* Zone 3: Primary Action (Cart) + Mobile Drawer Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping cart with ${cartTotals.itemCount} items`}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2874F0] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <ShoppingCart className="h-4 w-4 shrink-0" />
              <span>Cart ({cartTotals.itemCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <nav
            className="border-t border-slate-200 bg-white px-4 py-3 md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => navigate('store')}
                className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-800 hover:bg-slate-100"
              >
                Store
              </button>
              <button
                type="button"
                onClick={scrollToStudio}
                className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-800 hover:bg-slate-100"
              >
                3D Studio
              </button>
              <button
                type="button"
                onClick={() => navigate('competitors')}
                className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-800 hover:bg-slate-100"
              >
                Competitors
              </button>
              <button
                type="button"
                onClick={() => navigate('account')}
                className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-800 hover:bg-slate-100"
              >
                {user ? 'My Account' : 'Login / Sign Up'}
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'product' && selectedProduct ? (
          <ProductDetailView
            product={selectedProduct}
            onBack={() => navigate('store')}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
          />
        ) : view === 'competitors' ? (
          <CompetitorsView
            competitors={competitors}
            onGoToStore={() => navigate('store')}
          />
        ) : view === 'account' ? (
          <AccountView
            orders={orders}
            productCount={products.length}
            onBackToStore={() => navigate('store')}
            onOpenAdmin={() => navigate('admin')}
          />
        ) : view === 'admin' && user && isAdmin ? (
          <AdminPanel
            products={products}
            orders={orders}
            competitors={competitors}
            usingCloudCatalog={usingCloudCatalog}
            onSaveProduct={handleSaveProduct}
            onDeleteProduct={handleDeleteProduct}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onSyncSeedToCloud={handleSyncSeedToCloud}
            onBackToAccount={() => navigate('account')}
          />
        ) : view === 'admin' ? (
          <AccountView
            orders={orders}
            productCount={products.length}
            onBackToStore={() => navigate('store')}
            onOpenAdmin={() => navigate('admin')}
          />
        ) : (
          <>
            {/* Hero Section + Live 3D Interactive Showroom */}
            <section
              ref={studioRef}
              className="border-b border-slate-200 bg-white"
            >
              <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:py-11">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
                  {/* Left Value Pitch */}
                  <div className="lg:col-span-5">
                    <p className="text-xs font-semibold text-[#2874F0]">
                      Sion Koliwada, Mumbai
                      <span className="mx-1.5 text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      {STORE_INFO.followers}
                    </p>
                    <h1 className="mt-2.5 text-[clamp(2rem,3.6vw,3.1rem)] font-extrabold leading-[1.08] tracking-tight text-slate-900">
                      Certified Laptops & Desktops, Inspected in 3D.
                    </h1>
                    <p className="mt-3.5 max-w-lg text-[15px] leading-relaxed text-slate-600">
                      Direct imported business laptops, MacBooks, and custom workstations from{' '}
                      <strong className="font-semibold text-slate-900">Perfect Computer</strong>. Backed by a 12-month warranty and Pan-India Cash on Delivery — beating nearby Sion and Lamington Road prices.
                    </p>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={scrollToCatalog}
                        className="rounded-lg bg-[#2874F0] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
                      >
                        Shop All Hardware
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('competitors')}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
                      >
                        Compare Local Prices
                      </button>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-5 text-xs text-slate-600">
                      <span className="font-medium text-slate-800">
                        12-Month Warranty
                      </span>
                      <span className="text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-medium text-slate-800">
                        Pan-India COD
                      </span>
                      <span className="text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      <a
                        href={STORE_INFO.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[#2874F0] hover:underline"
                      >
                        Visit GTB Nagar Store
                      </a>
                    </div>
                  </div>

                  {/* Right Live 3D Showcase */}
                  <div className="lg:col-span-7">
                    <Showcase3D
                      modelType={heroModel}
                      labelTitle={HERO_META[heroModel].title}
                      specLine={HERO_META[heroModel].spec}
                      onSelectModel={setHeroModel}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Flipkart-Style Responsive Product Catalog */}
            <section
              ref={catalogRef}
              className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6"
              aria-label="Product catalog"
            >
              {/* Search & Category Bar */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="relative flex-1 max-w-xl">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <label htmlFor="store-search" className="sr-only">
                      Search laptops, MacBooks, desktops, processors, or RAM
                    </label>
                    <input
                      id="store-search"
                      type="search"
                      value={filters.search}
                      onChange={(e) =>
                        setFilters({ ...filters, search: e.target.value })
                      }
                      placeholder="Search Dell Latitude, ThinkPad, MacBook M1, 16GB RAM..."
                      className="w-full rounded-lg border border-slate-300 bg-[#F8FAFC] py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2874F0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4 text-slate-400 hidden sm:block" />
                    <select
                      aria-label="Filter by brand"
                      value={filters.brand}
                      onChange={(e) =>
                        setFilters({ ...filters, brand: e.target.value })
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#2874F0] focus:outline-none"
                    >
                      {brands.map((b) => (
                        <option key={b} value={b}>
                          {b === 'All' ? 'All Brands' : b}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter by price range"
                      value={filters.priceBracket}
                      onChange={(e) =>
                        setFilters({
                          ...filters,
                          priceBracket: e.target.value as PriceBracket,
                        })
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#2874F0] focus:outline-none"
                    >
                      <option value="all">All Prices</option>
                      <option value="under_15k">Under ₹15,000</option>
                      <option value="15k_25k">₹15,000 – ₹25,000</option>
                      <option value="25k_40k">₹25,000 – ₹40,000</option>
                      <option value="above_40k">Above ₹40,000</option>
                    </select>

                    <select
                      aria-label="Sort products"
                      value={filters.sortBy}
                      onChange={(e) =>
                        setFilters({
                          ...filters,
                          sortBy: e.target.value as SortOption,
                        })
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#2874F0] focus:outline-none"
                    >
                      <option value="featured">Sort: Featured</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                      <option value="discount_desc">Highest Discount</option>
                      <option value="rating_desc">Top Rated</option>
                    </select>
                  </div>
                </div>

                {/* Category Segmented Tabs */}
                <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar" role="tablist" aria-label="Product categories">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={filters.category === cat}
                        onClick={() => setFilters({ ...filters, category: cat })}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          filters.category === cat
                            ? 'bg-[#2874F0] text-white'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="hidden sm:flex items-center gap-3 shrink-0 text-xs text-slate-500 tabular-nums">
                    <span>
                      Showing <strong className="text-slate-900">{visibleProducts.length}</strong> of {products.length}
                    </span>
                    {activeFiltersCount > 0 && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="font-semibold text-[#2874F0] hover:underline"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Uniform Flipkart-Style Product Grid */}
              {visibleProducts.length === 0 ? (
                <div className="mt-6 rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
                  <p className="text-base font-bold text-slate-900">
                    No matching products found
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Try adjusting your search keywords, brand, or price range.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 rounded-lg bg-[#2874F0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    Reset All Filters
                  </button>
                </div>
              ) : (
                <div
                  className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                  data-testid="product-grid"
                >
                  {visibleProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onView={handleOpenProduct}
                      onAddToCart={handleAddToCart}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Buyer Trust & Local Sion Advantage Strip */}
            <section className="mx-auto max-w-[1280px] px-4 pb-2 sm:px-6">
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-[#2874F0]" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      12-Month Hardware Warranty
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      2x–4x longer coverage than nearby Sion repair shops.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Truck className="h-5 w-5 shrink-0 text-[#2874F0]" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Pan-India COD Delivery
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Free shipping on orders above ₹15,000 across India.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 shrink-0 text-[#2874F0]" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Walk-In Sion Koliwada Store
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Test before buying near Raoli Camp Post Office, GTB Nagar.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MessageCircle className="h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Direct WhatsApp Support
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Video call inspection & instant replies on {STORE_INFO.phoneDisplay}.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <Footer onNavigate={navigate} />

      <CartDrawer
        open={cartOpen}
        items={cart}
        userId={user?.uid ?? null}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onPlaceOrder={handlePlaceOrder}
      />

      {/* Ephemeral Action Toast */}
      {toast && (
        <div
          role="status"
          className="fixed right-4 bottom-16 z-50 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg sm:bottom-5"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}
