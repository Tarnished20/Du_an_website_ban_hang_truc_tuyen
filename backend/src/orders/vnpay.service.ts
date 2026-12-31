import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class VnpayService {
  constructor(private configService: ConfigService) {}

  isConfigured(): boolean {
    const tmnCode = this.configService.get<string>('VNPAY_TMN_CODE');
    const secret = this.configService.get<string>('VNPAY_HASH_SECRET');
    return Boolean(
      tmnCode &&
        secret &&
        !tmnCode.startsWith('your_') &&
        !secret.startsWith('your_'),
    );
  }

  createPaymentUrl(params: {
    orderCode: string;
    amountVnd: number;
    orderInfo: string;
    ipAddr: string;
  }): string | null {
    if (!this.isConfigured()) {
      return null;
    }

    const tmnCode = this.configService.get<string>('VNPAY_TMN_CODE')!;
    const secretKey = this.configService.get<string>('VNPAY_HASH_SECRET')!;
    const vnpUrl =
      this.configService.get<string>('VNPAY_URL') ||
      'https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html';
    const returnUrl =
      this.configService.get<string>('VNPAY_RETURN_URL') ||
      'http://localhost:3000/checkout/vnpay-return';

    const now = new Date();
    const createDate = this.formatVnpDate(now);
    const expireDate = this.formatVnpDate(
      new Date(now.getTime() + 15 * 60 * 1000),
    );

    const vnpParams: Record<string, string> = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: tmnCode,
      vnp_Locale: 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: params.orderCode,
      vnp_OrderInfo: params.orderInfo,
      vnp_OrderType: 'other',
      vnp_Amount: String(params.amountVnd * 100),
      vnp_ReturnUrl: returnUrl,
      vnp_IpAddr: params.ipAddr || '127.0.0.1',
      vnp_CreateDate: createDate,
      vnp_ExpireDate: expireDate,
    };

    const sortedKeys = Object.keys(vnpParams).sort();
    const signData = sortedKeys
      .map((key) => `${key}=${this.vnpEncode(vnpParams[key])}`)
      .join('&');

    const secureHash = crypto
      .createHmac('sha512', secretKey)
      .update(Buffer.from(signData, 'utf-8'))
      .digest('hex');

    return `${vnpUrl}?${signData}&vnp_SecureHash=${secureHash}`;
  }

  verifyReturnQuery(query: Record<string, string>): {
    isValid: boolean;
    isSuccess: boolean;
    orderCode: string;
    transactionNo: string;
    responseCode: string;
    amountVnd: number;
  } {
    const secretKey = this.configService.get<string>('VNPAY_HASH_SECRET') || '';
    const secureHash = query.vnp_SecureHash || '';

    const cloned: Record<string, string> = {};
    for (const [k, v] of Object.entries(query)) {
      if (k !== 'vnp_SecureHash' && k !== 'vnp_SecureHashType' && v !== undefined) {
        cloned[k] = String(v);
      }
    }

    const signData = Object.keys(cloned)
      .sort()
      .map((key) => `${key}=${this.vnpEncode(cloned[key])}`)
      .join('&');

    const signed = crypto
      .createHmac('sha512', secretKey)
      .update(Buffer.from(signData, 'utf-8'))
      .digest('hex');

    const isValid =
      this.isConfigured() &&
      secureHash.toLowerCase() === signed.toLowerCase();
    const responseCode = cloned.vnp_ResponseCode || '';
    const rawAmount = Number(cloned.vnp_Amount || 0);
    const amountVnd = Number.isFinite(rawAmount) ? Math.round(rawAmount / 100) : 0;

    return {
      isValid,
      isSuccess: isValid && responseCode === '00',
      orderCode: cloned.vnp_TxnRef || '',
      transactionNo: cloned.vnp_TransactionNo || '',
      responseCode,
      amountVnd,
    };
  }

  private vnpEncode(val: string): string {
    return encodeURIComponent(val).replace(/%20/g, '+');
  }

  private formatVnpDate(date: Date): string {
    const vnTime = new Date(date.getTime() + 7 * 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return (
      vnTime.getUTCFullYear().toString() +
      pad(vnTime.getUTCMonth() + 1) +
      pad(vnTime.getUTCDate()) +
      pad(vnTime.getUTCHours()) +
      pad(vnTime.getUTCMinutes()) +
      pad(vnTime.getUTCSeconds())
    );
  }
}
