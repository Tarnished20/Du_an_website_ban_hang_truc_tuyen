import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SupabaseService {
  private readonly logger = new Logger(SupabaseService.name);
  private readonly url: string | undefined;
  private readonly apiKey: string | undefined;

  constructor(private configService: ConfigService) {
    this.url = (
      this.configService.get<string>('SUPABASE_URL') ||
      this.configService.get<string>('NEXT_PUBLIC_SUPABASE_URL')
    )
      ?.trim()
      .replace(/\/+$/, '');
    this.apiKey = (
      this.configService.get<string>('SUPABASE_ANON_KEY') ||
      this.configService.get<string>('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY')
    )?.trim();
  }

  private ensureConfig() {
    if (
      !this.url ||
      !this.apiKey ||
      this.url.includes('your-project') ||
      this.apiKey.startsWith('your_')
    ) {
      throw new BadRequestException(
        'Chưa cấu hình NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY trong file .env.',
      );
    }
    return { url: this.url, apiKey: this.apiKey };
  }

  private async postAuth(path: string, body: Record<string, unknown>) {
    const { url, apiKey } = this.ensureConfig();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      apikey: apiKey,
    };
    // New Supabase publishable keys (sb_publishable_...) are not JWTs;
    // only attach Bearer header for legacy JWT anon keys.
    if (!apiKey.startsWith('sb_')) {
      headers.Authorization = `Bearer ${apiKey}`;
    }

    let res: Response;
    try {
      res = await fetch(`${url}/auth/v1/${path}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
    } catch (err: any) {
      this.logger.error(`Lỗi kết nối Supabase (${path}): ${err?.message}`);
      throw new InternalServerErrorException(
        `Không thể kết nối tới Supabase Auth: ${err?.message}`,
      );
    }

    const contentType = res.headers.get('content-type') || '';
    const rawText = await res.text();
    let data: any = null;
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      const looksLikeHtml =
        contentType.includes('text/html') ||
        rawText.trimStart().startsWith('<');
      const snippet = rawText.slice(0, 200).replace(/\s+/g, ' ').trim();
      this.logger.error(
        `Supabase (${url}/auth/v1/${path}) trả về non-JSON (status ${res.status}, content-type: ${contentType}): ${snippet}`,
      );
      if (looksLikeHtml && !/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) {
        throw new BadRequestException(
          `URL Supabase (${url}) chưa đúng định dạng Project URL (cần dạng https://<project-ref>.supabase.co).`,
        );
      }
      throw new BadRequestException(
        `Supabase Auth trả về lỗi (${res.status}): ${snippet || 'Phản hồi không hợp lệ (không phải JSON)'}`,
      );
    }

    if (!res.ok) {
      const msg =
        data?.msg ||
        data?.error_description ||
        data?.message ||
        `Supabase trả về lỗi (${res.status})`;
      throw new BadRequestException(msg);
    }

    return data;
  }

  async sendEmailOtp(email: string, shouldCreateUser = true) {
    await this.postAuth('otp', {
      email,
      create_user: shouldCreateUser,
    });
  }

  async verifyEmailOtp(email: string, token: string) {
    const data = await this.postAuth('verify', {
      email,
      token: token.trim(),
      type: 'email',
    });

    if (!data?.user && !data?.access_token) {
      throw new BadRequestException('Mã OTP không hợp lệ hoặc đã hết hạn');
    }

    return data.user ?? { email };
  }
}
