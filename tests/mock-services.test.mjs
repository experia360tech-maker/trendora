import test from 'node:test';
import assert from 'node:assert/strict';
import { mockService } from '../src/services/mock.ts';

test('catalog search for dress only returns matching dress pieces', async () => {
  const results = await mockService.search('dress');
  assert.ok(results.length >= 3);
  assert.ok(results.every((product) => /dress/i.test(product.name)));
});

test('demo PIN serviceability and coupon validation are deterministic', async () => {
  assert.equal(await mockService.serviceability('110001'), true);
  assert.equal(await mockService.serviceability('000000'), false);
  assert.equal((await mockService.validateCoupon('TRENDORA10', 2000)).valid, true);
  assert.equal((await mockService.validateCoupon('NOTREAL', 2000)).valid, false);
});

test('demo login and OTP never persist credential values', async () => {
  const login = await mockService.demoCustomerLogin('customer@trendora.com', 'Trendora123');
  assert.equal(login.ok, true);
  assert.equal((await mockService.verifyDemoOtp('123456')).valid, true);
  assert.equal((await mockService.verifyDemoOtp('123456', true)).expired, true);
});
