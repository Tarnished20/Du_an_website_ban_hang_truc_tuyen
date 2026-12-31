import * as assert from 'node:assert/strict';
import * as crypto from 'node:crypto';
import { describe, it } from 'node:test';
import { ConfigService } from '@nestjs/config';
import { VnpayService } from '../src/orders/vnpay.service';

function makeConfig(overrides: Record<string, string> = {}): ConfigService {
  const map: Record<string, string> = {
    VNPAY_TMN_CODE: 'TESTTMN1',
    VNPAY_HASH_SECRET: 'TESTSECRETKEY1234567890',
    VNPAY_URL: 'https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html',
    VNPAY_RETURN_URL: 'http://localhost:3000/checkout/vnpay-return',
    ...overrides,
  };
  return {
    get: (key: string) => map[key],
  } as unknown as ConfigService;
}

describe('VnpayService', () => {
  it('generates a signed VNPay payment URL with vnp_Amount in VND * 100', () => {
    const service = new VnpayService(makeConfig());
    const url = service.createPaymentUrl({
      orderCode: 'SC-2026-001',
      amountVnd: 290000,
      orderInfo: 'Thanh toan don SC-2026-001',
      ipAddr: '127.0.0.1',
    });

    assert.ok(url, 'Expected a non-null payment URL');
    const parsed = new URL(url);
    assert.equal(parsed.searchParams.get('vnp_Amount'), '29000000');
    assert.equal(parsed.searchParams.get('vnp_TxnRef'), 'SC-2026-001');
    assert.ok(parsed.searchParams.get('vnp_SecureHash'));
  });

  it('verifies a valid VNPay return query and extracts amountVnd', () => {
    const secret = 'TESTSECRETKEY1234567890';
    const service = new VnpayService(
      makeConfig({ VNPAY_HASH_SECRET: secret }),
    );
    const params: Record<string, string> = {
      vnp_Amount: '29000000',
      vnp_ResponseCode: '00',
      vnp_TransactionNo: '14567890',
      vnp_TxnRef: 'SC-2026-001',
    };
    const signData = Object.keys(params)
      .sort()
      .map((k) => `${k}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`)
      .join('&');
    params.vnp_SecureHash = crypto
      .createHmac('sha512', secret)
      .update(Buffer.from(signData, 'utf-8'))
      .digest('hex');

    const result = service.verifyReturnQuery(params);
    assert.equal(result.isValid, true);
    assert.equal(result.isSuccess, true);
    assert.equal(result.orderCode, 'SC-2026-001');
    assert.equal(result.transactionNo, '14567890');
    assert.equal(result.amountVnd, 290000);
  });

  it('rejects a tampered VNPay signature', () => {
    const service = new VnpayService(makeConfig());
    const result = service.verifyReturnQuery({
      vnp_Amount: '10000000',
      vnp_ResponseCode: '00',
      vnp_TxnRef: 'SC-2026-001',
      vnp_SecureHash: 'deadbeef',
    });

    assert.equal(result.isValid, false);
    assert.equal(result.isSuccess, false);
  });

  it('returns null URL when VNPay keys are placeholders', () => {
    const service = new VnpayService(
      makeConfig({ VNPAY_TMN_CODE: 'your_tmn_code' }),
    );
    assert.equal(service.isConfigured(), false);
    assert.equal(
      service.createPaymentUrl({
        orderCode: 'SC-1',
        amountVnd: 100000,
        orderInfo: 'Test',
        ipAddr: '127.0.0.1',
      }),
      null,
    );
  });
});
