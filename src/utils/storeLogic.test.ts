import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcCartTotals,
  calcCompetitorSavings,
  calcDiscountPercent,
  filterAndSortProducts,
  formatINR,
  validateOrderDraft,
  validateProductDraft,
} from './storeLogic';
import { SEED_PRODUCTS } from '../data/seedData';

test('formatINR formats Indian lakh/thousand grouping properly', () => {
  assert.equal(formatINR(33000), '₹33,000');
  assert.equal(formatINR(120000), '₹1,20,000');
  assert.equal(formatINR(0), '₹0');
});

test('discount and competitor savings calculations', () => {
  assert.equal(calcDiscountPercent(33000, 120000), 73);
  assert.equal(calcDiscountPercent(5000, 4000), 0);
  assert.equal(calcCompetitorSavings(33000, 36500), 3500);
  assert.equal(calcCompetitorSavings(40000, 35000), 0);
});

test('filterAndSortProducts filters by search, brand, price bracket and sorts accurately', () => {
  const thinkpads = filterAndSortProducts(SEED_PRODUCTS, {
    search: 'ThinkPad',
    category: 'All',
    brand: 'Lenovo',
    priceBracket: '25k_40k',
    inStockOnly: true,
    sortBy: 'price_desc',
  });
  assert.ok(thinkpads.length >= 2);
  assert.ok(thinkpads.every((p) => p.brand === 'Lenovo'));
  assert.ok(thinkpads[0].price >= thinkpads[1].price);

  const budget = filterAndSortProducts(SEED_PRODUCTS, {
    search: '',
    category: 'All',
    brand: 'All',
    priceBracket: 'under_15k',
    inStockOnly: false,
    sortBy: 'price_asc',
  });
  assert.ok(budget.length >= 2);
  assert.ok(budget.every((p) => p.price < 15000));
});

test('calcCartTotals applies free shipping above ₹15,000 threshold', () => {
  const smallCart = calcCartTotals([
    { product: SEED_PRODUCTS.find((p) => p.price < 10000)!, quantity: 1 },
  ]);
  assert.equal(smallCart.shippingFee, 199);
  assert.equal(smallCart.grandTotal, smallCart.subtotal + 199);

  const bigCart = calcCartTotals([
    { product: SEED_PRODUCTS[0], quantity: 2 },
  ]);
  assert.equal(bigCart.shippingFee, 0);
  assert.equal(bigCart.itemCount, 2);
  assert.equal(bigCart.grandTotal, SEED_PRODUCTS[0].price * 2);
});

test('validateOrderDraft enforces Indian mobile & 6-digit pincode', () => {
  const bad = validateOrderDraft({
    customerName: 'A',
    phone: '1234',
    address: 'short',
    pincode: '4000',
    paymentMethod: 'COD',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.customerName);
  assert.ok(bad.errors.phone);
  assert.ok(bad.errors.address);
  assert.ok(bad.errors.pincode);

  const good = validateOrderDraft({
    customerName: 'Rohan Sharma',
    phone: '9820123456',
    address: 'Sardar Nagar No 1, Sion Koliwada, Mumbai',
    pincode: '400022',
    paymentMethod: 'COD',
  });
  assert.equal(good.valid, true);
});

test('validateProductDraft blocks invalid price/mrp and bad SKU characters', () => {
  const bad = validateProductDraft({
    sku: 'BAD SKU!!',
    title: 'Hi',
    brand: 'Dell',
    category: 'Laptops',
    condition: 'Refurbished A+',
    price: '50000',
    mrp: '40000',
    competitorPrice: '52000',
    stock: '-1',
    ram: '16 GB',
    storage: '512 GB',
    processor: 'i5',
    display: '14"',
    warrantyMonths: '12',
    description: 'Valid description text',
    imageUrl: '/test.jpg',
    modelType: 'laptop',
    accentColor: '#2563EB',
    highlightsText: 'Fast SSD',
    featured: false,
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.sku);
  assert.ok(bad.errors.title);
  assert.ok(bad.errors.mrp);
  assert.ok(bad.errors.stock);
});
