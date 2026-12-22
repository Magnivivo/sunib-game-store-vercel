import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface EmailInlineAttachment {
  filename: string;
  path: string;
  cid: string;
  contentDisposition: 'inline';
}

export interface VerificationEmailContent {
  subject: string;
  text: string;
  html: string;
  attachments: EmailInlineAttachment[];
}

export class EmailTemplateUtil {
  private static readonly LOGO_FILENAME = 'SunibGameStore_Logo(1).png';
  private static readonly LOGO_CID = 'sunib-logo';

  private static resolveLogoPath(): string | null {
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    const candidates = [
      path.resolve(currentDir, 'assets', EmailTemplateUtil.LOGO_FILENAME),
      path.resolve(currentDir, '../../src/utils/assets', EmailTemplateUtil.LOGO_FILENAME),
      path.resolve(process.cwd(), 'src/utils/assets', EmailTemplateUtil.LOGO_FILENAME),
    ];

    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
    return null;
  }

  public static buildVerificationEmail(otpCode: string): VerificationEmailContent {
    const cleanCode = otpCode.replace(/\D/g, '').slice(0, 6);
    const logoPath = EmailTemplateUtil.resolveLogoPath();

    const attachments: EmailInlineAttachment[] = logoPath
      ? [
          {
            filename: EmailTemplateUtil.LOGO_FILENAME,
            path: logoPath,
            cid: EmailTemplateUtil.LOGO_CID,
            contentDisposition: 'inline',
          },
        ]
      : [];

    const logoHtml = logoPath
      ? `<img src="cid:${EmailTemplateUtil.LOGO_CID}" alt="SUNIB" width="46" height="36" style="display: block; width: 46px; height: 36px; border: 0; outline: none; text-decoration: none;" />`
      : `<div style="border: 1.5px solid #FFFFFF; border-radius: 4px; padding: 4px 6px; font-size: 11px; font-weight: 800; letter-spacing: 1px; color: #FFFFFF;">SUNIB</div>`;

    const subject = 'Your Sunib Game Store verification code';

    const text = [
      'Sunib Game Store — Verify your email',
      '',
      'Enter this 6-digit code on the Sunib Game Store verification page to verify your email address.',
      '',
      `VERIFICATION CODE: ${cleanCode}`,
      '',
      'Use this code before the timer on the verification page runs out.',
      '',
      "If you didn't request this code, you can ignore this email. For your security, don't share the code with anyone.",
    ].join('\n');

    const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${subject}</title>
    <style>
      @media only screen and (max-width: 480px) {
        .outer-pad {
          padding: 20px 12px !important;
        }
        .header-pad {
          padding: 16px 20px !important;
        }
        .card-body {
          padding: 24px 20px 24px 20px !important;
        }
        .heading {
          font-size: 24px !important;
        }
        .otp-code {
          font-size: 24px !important;
          letter-spacing: 4px !important;
          padding-left: 4px !important;
        }
      }
    </style>
  </head>
  <body style="margin: 0; padding: 0; background-color: #F3F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
    <!-- Preheader text (hidden in email body, shown in inbox preview) -->
    <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; mso-hide: all;">
      Your Sunib Game Store verification code is ${cleanCode}. Use this code before the timer runs out.
    </div>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #F3F5F9; width: 100%; border-collapse: collapse;">
      <tr>
        <td align="center" class="outer-pad" style="padding: 36px 16px;">
          <!-- Main Card -->
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 520px; width: 100%; background-color: #FFFFFF; border-radius: 12px; border: 1px solid #E5E7EB; overflow: hidden; border-collapse: separate;">
            <!-- Dark Header Bar with Gold Accent Stripe -->
            <tr>
              <td class="header-pad" style="background-color: #1C1C1C; padding: 16px 28px; border-bottom: 3px solid #F5C518;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="border-collapse: collapse;">
                  <tr>
                    <td style="vertical-align: middle; padding-right: 12px;">
                      ${logoHtml}
                    </td>
                    <td style="vertical-align: middle; font-size: 15px; font-weight: 600; color: #FFFFFF; letter-spacing: -0.01em;">
                      Sunib Game Store
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Card Body -->
            <tr>
              <td class="card-body" style="padding: 32px 28px 30px 28px;">
                <h1 class="heading" style="margin: 0 0 12px 0; font-size: 28px; line-height: 1.25; font-weight: 700; color: #111827; letter-spacing: -0.02em;">
                  Verify your email
                </h1>

                <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #374151;">
                  Enter this 6-digit code on the Sunib Game Store verification page to verify your email address.
                </p>

                <!-- Warm Cream OTP Highlight Box (mobile-safe single-line code) -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width: 100%; background-color: #FEF7DC; border-radius: 8px; border-collapse: separate;">
                  <tr>
                    <td align="center" style="padding: 20px 12px;">
                      <div style="margin: 0 0 8px 0; font-size: 11px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #4B5563;">
                        VERIFICATION CODE
                      </div>
                      <div class="otp-code" style="margin: 0; font-size: 28px; line-height: 1.25; font-weight: 700; letter-spacing: 6px; padding-left: 6px; color: #111827; white-space: nowrap; word-break: keep-all; font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace, Arial, sans-serif;">
                        ${cleanCode}
                      </div>
                    </td>
                  </tr>
                </table>

                <p style="margin: 24px 0 0 0; font-size: 13px; line-height: 1.5; font-weight: 500; color: #1F2937;">
                  Use this code before the timer on the verification page runs out.
                </p>

                <!-- Subtle Divider -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width: 100%; margin: 20px 0; border-collapse: collapse;">
                  <tr>
                    <td style="border-top: 1px solid #F3F4F6; font-size: 0; line-height: 0;">&nbsp;</td>
                  </tr>
                </table>

                <p style="margin: 0; font-size: 12.5px; line-height: 1.6; color: #4B5563;">
                  If you didn&rsquo;t request this code, you can ignore this email. For your security, don&rsquo;t share the code with anyone.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

    return { subject, text, html, attachments };
  }
}
