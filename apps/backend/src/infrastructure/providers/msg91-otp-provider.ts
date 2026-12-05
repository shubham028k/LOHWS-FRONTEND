export interface OtpProvider {
  sendOtp(phone: string): Promise<void>;
  verifyOtp(phone: string, code: string): Promise<boolean>;
}

export class Msg91OtpProvider implements OtpProvider {
  constructor(
    private readonly authKey: string,
    private readonly templateId: string,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async sendOtp(phone: string) {
    const url = new URL('https://control.msg91.com/api/v5/otp');
    url.searchParams.set('template_id', this.templateId);
    url.searchParams.set('mobile', phone.replace(/\D/g, ''));
    url.searchParams.set('otp_length', '6');
    url.searchParams.set('otp_expiry', '5');
    const response = await this.fetcher(url, {
      method: 'POST',
      headers: {
        authkey: this.authKey,
        'content-type': 'application/json',
      },
      body: '{}',
      signal: AbortSignal.timeout(10_000),
    });
    const result = await readJson(response);
    if (!response.ok || !isRecord(result) || result.type !== 'success') {
      throw new Error(`MSG91 could not send OTP (HTTP ${response.status}).`);
    }
  }

  async verifyOtp(phone: string, code: string) {
    const url = new URL('https://control.msg91.com/api/v5/otp/verify');
    url.searchParams.set('mobile', phone.replace(/\D/g, ''));
    url.searchParams.set('otp', code);
    const response = await this.fetcher(url, {
      method: 'GET',
      headers: { authkey: this.authKey },
      signal: AbortSignal.timeout(10_000),
    });
    const result = await readJson(response);
    if (!response.ok) {
      throw new Error(`MSG91 OTP verification failed with HTTP ${response.status}.`);
    }
    return isRecord(result) && result.type === 'success';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new Error('MSG91 returned invalid JSON.');
  }
}
