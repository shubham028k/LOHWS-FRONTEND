export interface EmailProvider {
  sendVerificationEmail(to: string, name: string | null, code: string): Promise<void>;
  sendNotificationEmail(
    to: string,
    name: string | null,
    notificationType: string,
    message: string,
  ): Promise<void>;
}

export type Msg91EmailConfiguration = {
  authKey: string;
  domain: string;
  fromEmail: string;
  fromName: string;
  verificationTemplateId: string;
  notificationTemplateId: string;
};

export class Msg91EmailProvider implements EmailProvider {
  constructor(
    private readonly configuration: Msg91EmailConfiguration,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  sendVerificationEmail(to: string, name: string | null, code: string) {
    return this.sendTemplate(
      this.configuration.verificationTemplateId,
      to,
      name,
      { name: name ?? 'LOHWS user', otp: code },
    );
  }

  sendNotificationEmail(
    to: string,
    name: string | null,
    notificationType: string,
    message: string,
  ) {
    return this.sendTemplate(
      this.configuration.notificationTemplateId,
      to,
      name,
      { name: name ?? 'LOHWS user', type: notificationType, message },
    );
  }

  private async sendTemplate(
    templateId: string,
    to: string,
    name: string | null,
    variables: Record<string, string>,
  ) {
    const response = await this.fetcher('https://control.msg91.com/api/v5/email/send', {
      method: 'POST',
      headers: {
        authkey: this.configuration.authKey,
        accept: 'application/json',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        recipients: [{ to: [{ name: name ?? 'LOHWS user', email: to }], variables }],
        from: {
          name: this.configuration.fromName,
          email: this.configuration.fromEmail,
        },
        domain: this.configuration.domain,
        template_id: templateId,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const result = await readJson(response);
    if (
      !response.ok ||
      !isRecord(result) ||
      result.status !== 'success' ||
      result.hasError === true
    ) {
      throw new Error(`MSG91 email delivery failed with HTTP ${response.status}.`);
    }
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
