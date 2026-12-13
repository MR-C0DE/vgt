const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const URL_PATTERN = /(?:https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|co|info|biz|xyz|top|site|online)\b)/gi;
const HAS_URL_PATTERN = /(?:https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|co|info|biz|xyz|top|site|online)\b)/i;
const HTML_PATTERN = /<\s*\/?\s*(?:a|script|iframe|img|style|form|object|embed)\b/i;
const ADVERTISING_PATTERN = /\b(?:seo|backlinks?|guest\s*posts?|casino|crypto(?:currency)?|forex|investment\s+opportunity|marketing\s+agency|increase\s+(?:your\s+)?traffic|website\s+ranking|google\s+ranking|promotional?\s+offer|bulk\s+email|buy\s+followers?|adult\s+content|viagra|loan\s+offer)\b/i;

const limits = {
  firstname: 80,
  lastname: 80,
  email: 254,
  telephone: 40,
  object: 160,
  message: 5000,
};

const cleanText = (value, maxLength) => typeof value === 'string'
  ? value.normalize('NFKC').replace(CONTROL_CHARACTERS, '').trim().slice(0, maxLength)
  : '';

const looksLikeSpam = ({ firstname, lastname, email, object, message }) => {
  // Match the paired, mixed-case tokens seen in submissions to the contact form.
  const mixedToken = value => /^[A-Za-z]{12,}$/.test(value) && /[a-z][A-Z]/.test(value);
  if (mixedToken(object) && mixedToken(message)) return true;

  const content = `${object}\n${message}`;
  let score = 0;

  const links = content.match(URL_PATTERN) || [];
  if (links.length === 1) score += 2;
  if (links.length > 1) score += 4;
  if (HTML_PATTERN.test(content)) score += 4;
  if (ADVERTISING_PATTERN.test(content)) score += 3;
  if (/(.)\1{7,}/u.test(content)) score += 2;
  if (/\b(?:telegram|whatsapp)\b.{0,40}\+?\d{7,}/i.test(content)) score += 2;
  if ((content.match(/[A-ZÀ-Þ]/g) || []).length > 40) {
    const letters = content.match(/[A-ZÀ-ÖØ-öø-ÿ]/g) || [];
    const uppercase = content.match(/[A-ZÀ-ÖØ-Þ]/g) || [];
    if (letters.length && uppercase.length / letters.length > 0.75) score += 2;
  }
  if (HAS_URL_PATTERN.test(`${firstname} ${lastname} ${email.split('@')[0]}`)) score += 3;

  return score >= 3;
};

export const validateContactSubmission = (body, now = Date.now()) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false, status: 400, reason: 'invalid' };

  if (typeof body.website === 'string' && body.website.trim()) return { ok: false, status: 200, reason: 'bot' };
  const startedAt = Number(body.startedAt);
  if (Number.isFinite(startedAt) && startedAt > 0 && now - startedAt < 2500) return { ok: false, status: 200, reason: 'bot' };

  const data = {
    firstname: cleanText(body.firstname, limits.firstname),
    lastname: cleanText(body.lastname, limits.lastname),
    email: cleanText(body.email, limits.email).toLowerCase(),
    telephone: cleanText(body.telephone, limits.telephone),
    object: cleanText(body.object, limits.object),
    message: cleanText(body.message, limits.message),
    language: body.language === 'en' ? 'en' : 'fr',
  };

  const originalFields = ['firstname', 'lastname', 'email', 'telephone', 'object', 'message'];
  if (originalFields.some(field => typeof body[field] === 'string' && body[field].length > limits[field])) {
    return { ok: false, status: 400, reason: 'too_large' };
  }
  if (!data.firstname || !data.lastname || !data.object || data.message.length < 8) return { ok: false, status: 400, reason: 'missing' };
  if (!/^[^\s@<>,;:"()\\]+@[^\s@<>,;:"()\\]+\.[^\s@<>,;:"()\\]{2,}$/u.test(data.email)) return { ok: false, status: 400, reason: 'email' };
  if (data.telephone && !/^[\d\s()+.\-#]{6,40}$/u.test(data.telephone)) return { ok: false, status: 400, reason: 'telephone' };
  if (/[<>]/.test(`${data.firstname}${data.lastname}`)) return { ok: false, status: 400, reason: 'name' };
  if (looksLikeSpam(data)) return { ok: false, status: 200, reason: 'spam' };

  return { ok: true, data };
};

export const isAllowedContactOrigin = req => {
  const origin = req.headers?.origin;
  if (!origin) return true;
  const host = req.headers?.host;
  const allowed = new Set([
    host ? `https://${host}` : '',
    host ? `http://${host}` : '',
    'https://voiceofgodtabernacle.org',
    'https://www.voiceofgodtabernacle.org',
    'https://voiceofgodtabernacle.com',
    'https://www.voiceofgodtabernacle.com',
  ]);
  return allowed.has(origin);
};

export const escapeHtml = value => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

export const safeEmailSubject = value => String(value ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, 180);
