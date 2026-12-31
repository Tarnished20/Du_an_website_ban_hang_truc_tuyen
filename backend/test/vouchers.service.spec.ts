import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BadRequestException } from '@nestjs/common';
import { DiscountType } from '@prisma/client';
import { VouchersService } from '../src/vouchers/vouchers.service';

function makeMockPrisma(voucher: any, existingOrderCount = 0) {
  return {
    voucher: {
      findUnique: async () => voucher,
    },
    order: {
      count: async () => existingOrderCount,
    },
  } as any;
}

describe('VouchersService.validateAndCompute', () => {
  it('computes percentage discount capped by maxDiscountAmount', async () => {
    const service = new VouchersService(
      makeMockPrisma({
        code: 'WELCOME20',
        discountType: DiscountType.PERCENTAGE,
        discountValue: 20,
        minOrderAmount: 0,
        maxDiscountAmount: 100000,
        usageLimit: null,
        usedCount: 0,
        isFirstOrderOnly: true,
        isActive: true,
        expiresAt: null,
      }),
    );

    const result = await service.validateAndCompute('welcome20', 800000, 42);
    assert.equal(result.discountAmount, 100000);
  });

  it('computes fixed VNĐ discount and caps at subtotal', async () => {
    const service = new VouchersService(
      makeMockPrisma({
        code: 'SHOPCO50K',
        discountType: DiscountType.FIXED,
        discountValue: 50000,
        minOrderAmount: 0,
        maxDiscountAmount: null,
        usageLimit: 100,
        usedCount: 5,
        isFirstOrderOnly: false,
        isActive: true,
        expiresAt: null,
      }),
    );

    const normal = await service.validateAndCompute('SHOPCO50K', 200000, 1);
    assert.equal(normal.discountAmount, 50000);

    const capped = await service.validateAndCompute('SHOPCO50K', 30000, 1);
    assert.equal(capped.discountAmount, 30000);
  });

  it('rejects first-order-only voucher when user already has orders', async () => {
    const service = new VouchersService(
      makeMockPrisma(
        {
          code: 'WELCOME20',
          discountType: DiscountType.PERCENTAGE,
          discountValue: 20,
          minOrderAmount: 0,
          maxDiscountAmount: null,
          usageLimit: null,
          usedCount: 0,
          isFirstOrderOnly: true,
          isActive: true,
          expiresAt: null,
        },
        2,
      ),
    );

    await assert.rejects(
      () => service.validateAndCompute('WELCOME20', 300000, 99),
      BadRequestException,
    );
  });

  it('rejects voucher when subtotal is below minOrderAmount', async () => {
    const service = new VouchersService(
      makeMockPrisma({
        code: 'MIN500K',
        discountType: DiscountType.FIXED,
        discountValue: 50000,
        minOrderAmount: 500000,
        maxDiscountAmount: null,
        usageLimit: null,
        usedCount: 0,
        isFirstOrderOnly: false,
        isActive: true,
        expiresAt: null,
      }),
    );

    await assert.rejects(
      () => service.validateAndCompute('MIN500K', 250000, 1),
      BadRequestException,
    );
  });
});
