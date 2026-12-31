export type ProductCategory =
  | 'Laptops'
  | 'MacBooks'
  | 'Desktops'
  | 'Workstations'
  | 'Accessories';

export type ProductCondition = 'Refurbished A+' | 'Like New' | 'Brand New';

export type ModelType =
  | 'laptop'
  | 'macbook'
  | 'thinkpad'
  | 'desktop'
  | 'accessory';

export type PaymentMethod = 'COD' | 'UPI_ON_DELIVERY' | 'STORE_PICKUP';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface Product {
  id: string;
  sku: string;
  title: string;
  brand: string;
  category: ProductCategory;
  condition: ProductCondition;
  price: number;
  mrp: number;
  competitorPrice: number;
  rating: number;
  reviewCount: number;
  stock: number;
  ram: string;
  storage: string;
  processor: string;
  display: string;
  warrantyMonths: number;
  description: string;
  imageUrl: string;
  modelType: ModelType;
  accentColor: string;
  highlights: string[];
  featured: boolean;
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductDraft {
  sku: string;
  title: string;
  brand: string;
  category: ProductCategory;
  condition: ProductCondition;
  price: string;
  mrp: string;
  competitorPrice: string;
  stock: string;
  ram: string;
  storage: string;
  processor: string;
  display: string;
  warrantyMonths: string;
  description: string;
  imageUrl: string;
  modelType: ModelType;
  accentColor: string;
  highlightsText: string;
  featured: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  userId: string;
  customerName: string;
  phone: string;
  address: string;
  pincode: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  totalAmount: number;
  itemCount: number;
  itemsSummary: string;
  source: 'cloud' | 'local';
  createdAt: string;
  updatedAt: string;
}

export interface OrderDraft {
  customerName: string;
  phone: string;
  address: string;
  pincode: string;
  paymentMethod: PaymentMethod;
}

export interface Competitor {
  id: string;
  name: string;
  area: string;
  distanceKm: number;
  warrantyMonths: number;
  avgDiscountPercent: number;
  hasOnlineStore: boolean;
  hasCod: boolean;
  has3dPreview: boolean;
  strength: string;
  gap: string;
}

export type SortOption =
  | 'featured'
  | 'price_asc'
  | 'price_desc'
  | 'discount_desc'
  | 'rating_desc';

export type PriceBracket =
  | 'all'
  | 'under_15k'
  | '15k_25k'
  | '25k_40k'
  | 'above_40k';

export interface ProductFilters {
  search: string;
  category: ProductCategory | 'All';
  brand: string | 'All';
  priceBracket: PriceBracket;
  inStockOnly: boolean;
  sortBy: SortOption;
}

export type AppView = 'store' | 'product' | 'competitors' | 'account' | 'admin';
