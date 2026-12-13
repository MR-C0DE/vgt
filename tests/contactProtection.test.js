import { describe, expect, it } from 'vitest';
import { escapeHtml, isAllowedContactOrigin, safeEmailSubject, validateContactSubmission } from '../utils/contactProtection';

const validBody = {
  firstname: 'Jean',
  lastname: 'Dupont',
  email: 'jean@example.com',
  telephone: '+1 (613) 555-0100',
  object: 'Question au sujet du service',
  message: 'Bonjour, pourriez-vous me confirmer l’heure du prochain service ?',
  language: 'fr',
  website: '',
  startedAt: 1_000,
};

describe('contact protection', () => {
  it('accepts and normalizes a legitimate message', () => {
    const result = validateContactSubmission(validBody, 10_000);
    expect(result.ok).toBe(true);
    expect(result.data.email).toBe('jean@example.com');
  });

  it('silently rejects honeypot submissions and forms sent too quickly', () => {
    expect(validateContactSubmission({ ...validBody, website: 'spam.example' }, 10_000)).toMatchObject({ ok: false, reason: 'bot', status: 200 });
    expect(validateContactSubmission({ ...validBody, startedAt: 9_000 }, 10_000)).toMatchObject({ ok: false, reason: 'bot', status: 200 });
  });

  it('silently rejects advertisements, HTML payloads, and multiple links', () => {
    expect(validateContactSubmission({ ...validBody, message: 'Our SEO agency can increase your traffic today.' }, 10_000)).toMatchObject({ ok: false, reason: 'spam' });
    expect(validateContactSubmission({ ...validBody, message: '<script>alert(1)</script> Bonjour.' }, 10_000)).toMatchObject({ ok: false, reason: 'spam' });
    expect(validateContactSubmission({ ...validBody, message: 'Visit https://one.example.com and https://two.example.com now.' }, 10_000)).toMatchObject({ ok: false, reason: 'spam' });
  });

  it('rejects malformed fields and oversized values', () => {
    expect(validateContactSubmission({ ...validBody, email: 'not-an-email' }, 10_000)).toMatchObject({ ok: false, reason: 'email', status: 400 });
    expect(validateContactSubmission({ ...validBody, message: 'x'.repeat(5001) }, 10_000)).toMatchObject({ ok: false, reason: 'too_large', status: 400 });
  });

  it('filters paired random tokens before delivery and accepts ordinary short requests', () => {
    const pair = { object: 'wQMqfVupbzAScmWn', message: 'uSahXFtjMmKQcToP' };
    expect(validateContactSubmission({ ...validBody, ...pair }, 10_000)).toMatchObject({ ok: false, status: 200, reason: 'spam' });
    expect(validateContactSubmission({ ...validBody, object: pair.object, message: 'Merci beaucoup !' }, 10_000).ok).toBe(true);
    expect(validateContactSubmission({ ...validBody, object: 'Renseignements', message: 'Remerciements' }, 10_000).ok).toBe(true);
    expect(validateContactSubmission({ ...validBody, email: 'one,two@example.com' }, 10_000).ok).toBe(false);
  });

  it('accepts only the contact page origins', () => {
    expect(isAllowedContactOrigin({ headers: { origin: 'https://voiceofgodtabernacle.org', host: 'voiceofgodtabernacle.org' } })).toBe(true);
    expect(isAllowedContactOrigin({ headers: { origin: 'https://spam.example', host: 'voiceofgodtabernacle.org' } })).toBe(false);
  });

  it('escapes HTML and removes email header newlines', () => {
    expect(escapeHtml('<img src=x onerror=alert(1)>')).toBe('&lt;img src=x onerror=alert(1)&gt;');
    expect(safeEmailSubject('Hello\r\nBcc: spam@example.com')).toBe('Hello Bcc: spam@example.com');
  });
});
