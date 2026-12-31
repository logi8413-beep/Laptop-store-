import type {
  CartItem,
  OrderDraft,
  Product,
  ProductDraft,
  ProductFilters,
} from '../types/store';

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function calcDiscountPercent(price: number, mrp: number): number {
  if (!Number.isFinite(price) || !Number.isFinite(mrp) || mrp <= 0 || price >= mrp) {
    return 0;
  }
  return Math.round(((mrp - price) / mrp) * 100);
}

export function calcCompetitorSavings(price: number, competitorPrice: number): number {
  if (!Number.isFinite(price) || !Number.isFinite(competitorPrice)) return 0;
  return Math.max(0, Math.round(competitorPrice - price));
}

export function matchesPriceBracket(price: number, bracket: ProductFilters['priceBracket']): boolean {
  switch (bracket) {
    case 'under_15k':
      return price < 15000;
    case '15k_25k':
      return price >= 15000 && price <= 25000;
    case '25k_40k':
      return price > 25000 && price <= 40000;
    case 'above_40k':
      return price > 40000;
    default:
      return true;
  }
}

export function filterAndSortProducts(
  products: Product[],
  filters: ProductFilters,
): Product[] {
  const needle = filters.search.trim().toLowerCase();

  const filtered = products.filter((item) => {
    if (filters.category !== 'All' && item.category !== filters.category) {
      return false;
    }
    if (filters.brand !== 'All' && item.brand !== filters.brand) {
      return false;
    }
    if (!matchesPriceBracket(item.price, filters.priceBracket)) {
      return false;
    }
    if (filters.inStockOnly && item.stock <= 0) {
      return false;
    }
    if (needle.length > 0) {
      const haystack = [
        item.title,
        item.brand,
        item.category,
        item.processor,
        item.ram,
        item.storage,
        item.sku,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(needle)) {
        return false;
      }
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case 'price_asc':
        return a.price - b.price;
      case 'price_desc':
        return b.price - a.price;
      case 'discount_desc':
        return calcDiscountPercent(b.price, b.mrp) - calcDiscountPercent(a.price, a.mrp);
      case 'rating_desc':
        return b.rating - a.rating || b.reviewCount - a.reviewCount;
      case 'featured':
      default:
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return b.rating - a.rating;
    }
  });
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  mrpTotal: number;
  totalSavings: number;
  shippingFee: number;
  grandTotal: number;
}

export function calcCartTotals(
  items: CartItem[],
  freeShippingThreshold = 15000,
): CartTotals {
  let itemCount = 0;
  let subtotal = 0;
  let mrpTotal = 0;

  for (const entry of items) {
    const qty = Math.max(0, Math.floor(entry.quantity));
    itemCount += qty;
    subtotal += entry.product.price * qty;
    mrpTotal += entry.product.mrp * qty;
  }

  const shippingFee = subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : 199;
  return {
    itemCount,
    subtotal,
    mrpTotal,
    totalSavings: Math.max(0, mrpTotal - subtotal),
    shippingFee,
    grandTotal: subtotal + shippingFee,
  };
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const SKU_REGEX = /^[a-zA-Z0-9_-]+$/;
const PHONE_REGEX = /^[0-9+\-\s]+$/;
const PINCODE_REGEX = /^[0-9]{6}$/;

export function validateProductDraft(draft: ProductDraft): ValidationResult {
  const errors: Record<string, string> = {};

  const sku = draft.sku.trim();
  if (sku.length < 2 || sku.length > 40 || !SKU_REGEX.test(sku)) {
    errors.sku = 'SKU must be 2–40 chars (letters, numbers, hyphen or underscore).';
  }

  const title = draft.title.trim();
  if (title.length < 3 || title.length > 140) {
    errors.title = 'Title must be between 3 and 140 characters.';
  }

  const brand = draft.brand.trim();
  if (brand.length < 2 || brand.length > 40) {
    errors.brand = 'Brand must be between 2 and 40 characters.';
  }

  const price = Number(draft.price);
  const mrp = Number(draft.mrp);
  const competitorPrice = Number(draft.competitorPrice);
  const stock = Number(draft.stock);
  const warranty = Number(draft.warrantyMonths);

  if (!Number.isFinite(price) || price <= 0 || price > 2000000) {
    errors.price = 'Enter a valid selling price between ₹1 and ₹20,00,000.';
  }
  if (!Number.isFinite(mrp) || mrp < price || mrp > 3000000) {
    errors.mrp = 'MRP must be greater than or equal to selling price.';
  }
  if (!Number.isFinite(competitorPrice) || competitorPrice <= 0 || competitorPrice > 3000000) {
    errors.competitorPrice = 'Enter a valid competitor reference price.';
  }
  if (!Number.isInteger(stock) || stock < 0 || stock > 10000) {
    errors.stock = 'Stock must be a whole number (0–10,000).';
  }
  if (!Number.isInteger(warranty) || warranty < 0 || warranty > 60) {
    errors.warrantyMonths = 'Warranty must be between 0 and 60 months.';
  }
  if (draft.ram.trim().length < 1 || draft.ram.trim().length > 40) {
    errors.ram = 'Enter RAM specification (max 40 chars).';
  }
  if (draft.storage.trim().length < 1 || draft.storage.trim().length > 40) {
    errors.storage = 'Enter storage specification (max 40 chars).';
  }
  if (draft.processor.trim().length < 1 || draft.processor.trim().length > 80) {
    errors.processor = 'Enter processor specification (max 80 chars).';
  }
  if (draft.display.trim().length < 1 || draft.display.trim().length > 60) {
    errors.display = 'Enter display specification (max 60 chars).';
  }
  if (draft.description.trim().length < 5 || draft.description.trim().length > 800) {
    errors.description = 'Description must be 5–800 characters.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateOrderDraft(draft: OrderDraft): ValidationResult {
  const errors: Record<string, string> = {};

  const name = draft.customerName.trim();
  if (name.length < 2 || name.length > 80) {
    errors.customerName = 'Please enter your full name (2–80 characters).';
  }

  const phone = draft.phone.trim();
  const digits = phone.replace(/\D/g, '');
  if (
    phone.length < 10 ||
    phone.length > 15 ||
    !PHONE_REGEX.test(phone) ||
    digits.length < 10
  ) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  }

  const address = draft.address.trim();
  if (address.length < 8 || address.length > 260) {
    errors.address = 'Enter full delivery address (min 8 characters).';
  }

  const pincode = draft.pincode.trim();
  if (!PINCODE_REGEX.test(pincode)) {
    errors.pincode = 'Enter a valid 6-digit pincode.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function generateOrderCode(timestamp = Date.now()): string {
  const tail = String(timestamp).slice(-6);
  const rand = Math.floor(10 + Math.random() * 89);
  return `PC-${tail}${rand}`;
}

export function parseHighlights(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 6);
}

export function buildWhatsAppOrderUrl(
  whatsappNumber: string,
  orderCode: string,
  customerName: string,
  phone: string,
  address: string,
  pincode: string,
  paymentMethod: string,
  items: CartItem[],
  grandTotal: number,
): string {
  const lines = [
    `Hello Perfect Computer! New Order: *${orderCode}*`,
    `Name: ${customerName}`,
    `Phone: ${phone}`,
    `Address: ${address} - ${pincode}`,
    `Payment: ${paymentMethod.replace(/_/g, ' ')}`,
    'Items:',
    ...items.map(
      (i) => `- ${i.quantity}x ${i.product.title} (${formatINR(i.product.price * i.quantity)})`,
    ),
    `Total: *${formatINR(grandTotal)}*`,
  ];
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildWhatsAppInquiryUrl(whatsappNumber: string, product: Product): string {
  const text = `Hi Perfect Computer (Sion), I'm interested in *${product.title}* (SKU: ${product.sku}) listed at ${formatINR(product.price)}. Is it available in stock?`;
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export function getEmiEstimate(price: number, months = 6): number {
  if (!Number.isFinite(price) || price <= 0 || months <= 0) return 0;
  return Math.round(price / months);
}

export function isValidProductId(id: string): boolean {
  return id.length >= 1 && id.length <= 128 && SKU_REGEX.test(id);
}
