const RESEND_ENDPOINT = 'https://api.resend.com/emails';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function resolveAppUrl(req?: Request): string {
  const explicit = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (explicit) return explicit;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  if (req) {
    const proto = req.headers.get('x-forwarded-proto') || new URL(req.url).protocol.replace(':', '');
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    if (host) return `${proto}://${host}`;
    return new URL(req.url).origin;
  }
  return '';
}

export function isMailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

export async function sendEmail({
  to,
  subject,
  text,
  html,
}: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!apiKey || !from) return false;

  const res = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text,
      ...(html ? { html } : {}),
    }),
    signal: AbortSignal.timeout(12000),
  });
  return res.ok;
}

function renderCardHtml({
  heading,
  lead,
  ctaLabel,
  ctaHref,
  footnote,
}: {
  heading: string;
  lead: string;
  ctaLabel: string;
  ctaHref: string;
  footnote: string;
}): string {
  const safeUrl = escapeHtml(ctaHref);
  return [
    '<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f5f8fd;padding:32px 16px;color:#0d1b38">',
    '<div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #dfe7f3;border-radius:16px;padding:32px">',
    '<div style="font-size:14px;font-weight:700;color:#225be7;margin-bottom:12px">AECS English Studio</div>',
    `<h1 style="font-size:22px;margin:0 0 12px;color:#0d1b38">${escapeHtml(heading)}</h1>`,
    `<p style="font-size:15px;line-height:1.6;margin:0 0 24px;color:#526480">${escapeHtml(lead)}</p>`,
    `<a href="${safeUrl}" style="display:inline-block;background:#225be7;color:#ffffff;font-weight:700;font-size:15px;text-decoration:none;padding:12px 24px;border-radius:999px">${escapeHtml(ctaLabel)}</a>`,
    `<p style="font-size:13px;line-height:1.5;margin:24px 0 0;color:#64748b">${escapeHtml(footnote)}</p>`,
    '</div>',
    '</div>',
  ].join('');
}

export async function sendRegistrationEmail({
  to,
  fullName,
  appUrl,
  token,
}: {
  to: string;
  fullName: string;
  appUrl: string;
  token: string;
}): Promise<boolean> {
  const link = new URL(`/reset#${token}`, appUrl).toString();
  const first = fullName.trim().split(' ')[0] || 'there';
  return sendEmail({
    to,
    subject: 'You have been registered — AECS English Studio',
    text:
      `Hi ${first}, you have been registered at AECS English Studio. Open this single-use link within 30 minutes to set or update your password and confirm your email, then sign in: ` +
      link,
    html: renderCardHtml({
      heading: 'You have been registered.',
      lead: `Welcome to AECS English Studio, ${first}. Click below within 30 minutes to set your own password and confirm your email address so you can sign in anytime.`,
      ctaLabel: 'Set password & sign in',
      ctaHref: link,
      footnote:
        'If you already created a password during sign-up or signed in with Google, you can still use this link if you want to set a new password.',
    }),
  });
}

export async function sendAuthActionEmail({
  kind,
  to,
  appUrl,
  token,
}: {
  kind: 'reset' | 'verify' | 'delete';
  to: string;
  appUrl: string;
  token: string;
}): Promise<boolean> {
  const link =
    kind === 'delete'
      ? new URL(`/account?deleteToken=1#${token}`, appUrl).toString()
      : new URL(`/${kind}#${token}`, appUrl).toString();
  const copy = {
    reset: {
      subject: 'Reset your AECS password',
      heading: 'Reset your password',
      lead: 'Open the single-use link below within 30 minutes to choose a new password for your AECS English Studio account.',
      cta: 'Set new password',
    },
    verify: {
      subject: 'Verify your AECS email',
      heading: 'Confirm your email',
      lead: 'Open the single-use link below within 30 minutes to verify your email address.',
      cta: 'Verify email',
    },
    delete: {
      subject: 'Confirm deleting your AECS account',
      heading: 'Delete your AECS account',
      lead: 'Open this single-use link within 30 minutes if you chose to permanently delete your account and saved learning records.',
      cta: 'Confirm account deletion',
    },
  }[kind];
  return sendEmail({
    to,
    subject: copy.subject,
    text:
      'Open this single-use link within 30 minutes. Ignore this message if you did not request it. ' +
      link,
    html: renderCardHtml({
      heading: copy.heading,
      lead: copy.lead,
      ctaLabel: copy.cta,
      ctaHref: link,
      footnote: 'Ignore this message if you did not request it.',
    }),
  });
}
