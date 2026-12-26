import test from 'node:test';
import assert from 'node:assert/strict';
import { calculatePricing } from '../src/utils/pricing.ts';

test('calculates item discount, free shipping and final total consistently', () => {
  assert.deepEqual(calculatePricing([{ price: 2000, oldPrice: 3000, qty: 2 }]), {
    mrp: 6000, productDiscount: 2000, subtotal: 4000, couponDiscount: 0, shipping: 0, tax: 0, total: 4000,
  });
});
test('applies the demo coupon and charges shipping when below the threshold', () => {
  assert.deepEqual(calculatePricing([{ price: 1000, oldPrice: 2000, qty: 1 }], 'trendora10'), {
    mrp: 2000, productDiscount: 1000, subtotal: 1000, couponDiscount: 100, shipping: 99, tax: 0, total: 999,
  });
});
test('keeps empty cart total at zero', () => {
  assert.deepEqual(calculatePricing([]), { mrp: 0, productDiscount: 0, subtotal: 0, couponDiscount: 0, shipping: 0, tax: 0, total: 0 });
});
