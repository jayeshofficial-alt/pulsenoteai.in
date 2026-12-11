import crypto from 'crypto';

export const NOT_SPECIFIED_PHRASE = 'Not specified in transcript';
export const FREE_MONTHLY_NOTE_LIMIT = 5;
export const REFERRAL_BONUS_NOTES = 5;

export interface NoteLimitCheckInput {
  plan: 'free' | 'pro' | 'team';
  notesUsedThisMonth: number;
  bonusNotes?: number;
  isAdmin?: boolean;
  isGuest?: boolean;
  guestIpNotesThisMonth?: number;
}

export interface NoteLimitCheckResult {
  allowed: boolean;
  status: number;
  error?: 'NOTE_LIMIT_REACHED';
  message?: string;
  limit: number;
  used: number;
  remaining: number;
}

/**
 * Enforces the free-tier monthly note limit (5 notes/month + referral bonus notes for signed-in users,
 * and 5 notes/month per IP for guest users). Pro, Team, and Admin accounts have unlimited notes.
 */
export function checkFreeTierNoteLimit(input: NoteLimitCheckInput): NoteLimitCheckResult {
  if (input.isAdmin || input.plan === 'pro' || input.plan === 'team') {
    return {
      allowed: true,
      status: 200,
      limit: Number.POSITIVE_INFINITY,
      used: input.notesUsedThisMonth,
      remaining: Number.POSITIVE_INFINITY,
    };
  }

  const bonus = Math.max(0, Number(input.bonusNotes || 0));
  const limit = input.isGuest ? FREE_MONTHLY_NOTE_LIMIT : FREE_MONTHLY_NOTE_LIMIT + bonus;
  const effectiveUsed = input.isGuest
    ? Math.max(input.notesUsedThisMonth, input.guestIpNotesThisMonth || 0)
    : input.notesUsedThisMonth;

  if (effectiveUsed >= limit) {
    return {
      allowed: false,
      status: 403,
      error: 'NOTE_LIMIT_REACHED',
      message: input.isGuest
        ? `Guest free limit reached (${FREE_MONTHLY_NOTE_LIMIT}/${FREE_MONTHLY_NOTE_LIMIT} notes this month). Sign in or upgrade to Pro for unlimited notes.`
        : `You have reached your ${limit} free notes limit for this month. Upgrade to Pro or refer a colleague for +${REFERRAL_BONUS_NOTES} extra notes.`,
      limit,
      used: effectiveUsed,
      remaining: 0,
    };
  }

  return {
    allowed: true,
    status: 200,
    limit,
    used: effectiveUsed,
    remaining: Math.max(0, limit - effectiveUsed),
  };
}

/**
 * Verifies a Razorpay webhook payload using timing-safe HMAC-SHA256 comparison.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string | undefined,
  webhookSecret: string | undefined
): boolean {
  if (!rawBody || !signature || !webhookSecret) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  const sigBuf = Buffer.from(signature.trim(), 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

/**
 * Normalizes a string section value, replacing empty/legacy "Not documented" placeholders
 * with the softened "Not specified in transcript" phrase.
 */
export function normalizeSectionValue(value: unknown): string {
  if (typeof value !== 'string') return NOT_SPECIFIED_PHRASE;
  const trimmed = value.trim();
  if (!trimmed) return NOT_SPECIFIED_PHRASE;
  if (/^not documented\.?$/i.test(trimmed)) {
    return NOT_SPECIFIED_PHRASE;
  }
  return trimmed;
}

export interface SoapNotePayload {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
}

/**
 * Validates and normalizes an AI-generated SOAP note object into the strict 4-section schema.
 */
export function validateAndNormalizeSoapNote(parsed: unknown): SoapNotePayload | null {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }
  const obj = parsed as Record<string, unknown>;
  const hasAnySoapKey =
    'subjective' in obj ||
    'objective' in obj ||
    'assessment' in obj ||
    'plan' in obj;

  if (!hasAnySoapKey) {
    return null;
  }

  return {
    subjective: normalizeSectionValue(obj.subjective),
    objective: normalizeSectionValue(obj.objective),
    assessment: normalizeSectionValue(obj.assessment),
    plan: normalizeSectionValue(obj.plan),
  };
}

/**
 * Normalizes any structured document object to guarantee all required keys are populated
 * with either verified content or "Not specified in transcript".
 */
export function normalizeStructuredSections(
  parsed: Record<string, unknown>,
  requiredKeys: string[]
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed)) {
    result[k] = normalizeSectionValue(v);
  }
  for (const key of requiredKeys) {
    result[key] = normalizeSectionValue(parsed[key]);
  }
  return result;
}

export interface GeminiFeatureGateConfig {
  geminiEnabledDefault?: boolean;
  geminiAllowedEmails?: string[];
  geminiDisabledEmails?: string[];
}

/**
 * Evaluates whether the Gemini AI feature is enabled for a specific user.
 * - Explicit deny list takes precedence.
 * - Explicit allow list enables for that user even if default is off.
 * - Otherwise falls back to geminiEnabledDefault (defaults to false if unset).
 */
export function isGeminiFeatureEnabledForUser(
  settings: GeminiFeatureGateConfig | null | undefined,
  userEmail?: string | null
): boolean {
  if (!settings) return false;
  const normalizedEmail = (userEmail || '').toLowerCase().trim();
  const denied = (settings.geminiDisabledEmails || []).map((e) => e.toLowerCase().trim()).filter(Boolean);
  const allowed = (settings.geminiAllowedEmails || []).map((e) => e.toLowerCase().trim()).filter(Boolean);

  if (normalizedEmail && denied.includes(normalizedEmail)) {
    return false;
  }
  if (normalizedEmail && allowed.includes(normalizedEmail)) {
    return true;
  }
  return Boolean(settings.geminiEnabledDefault);
}

/**
 * Extract canonical client IP from Express request headers / socket for guest rate limiting.
 */
export function extractClientIp(headers: Record<string, string | string[] | undefined>, fallbackIp?: string): string {
  const xff = headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  if (Array.isArray(xff) && xff[0]) {
    return xff[0].split(',')[0].trim();
  }
  const realIp = headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return (fallbackIp || 'unknown_ip').replace(/^::ffff:/, '');
}

export interface SessionTokenPayload {
  uid: string;
  email: string;
  role: 'admin' | 'user' | 'client';
  exp: number;
}

/**
 * Signs a compact HMAC-SHA256 session token (`base64url(payload).base64url(sig)`).
 */
export function createSessionToken(
  payload: Omit<SessionTokenPayload, 'exp'>,
  secret: string,
  ttlMs: number = 24 * 60 * 60 * 1000
): string {
  if (!secret) {
    throw new Error('Session signing secret is required.');
  }
  const fullPayload: SessionTokenPayload = {
    uid: payload.uid,
    email: payload.email.toLowerCase().trim(),
    role: payload.role,
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

/**
 * Verifies an HMAC-SHA256 session token using timing-safe comparison and checks expiry.
 */
export function verifySessionToken(
  token: string | undefined | null,
  secret: string
): SessionTokenPayload | null {
  if (!token || !secret || typeof token !== 'string') return null;
  const parts = token.trim().split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionTokenPayload;
    if (!parsed?.uid || !parsed?.email || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) {
      return null;
    }
    return {
      uid: String(parsed.uid),
      email: String(parsed.email).toLowerCase().trim(),
      role: parsed.role === 'admin' ? 'admin' : parsed.role === 'client' ? 'client' : 'user',
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

function isPrivateOrLoopbackIpv4(ip: string): boolean {
  const parts = ip.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return false;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

/**
 * Validates a remote URL against SSRF risks (blocks non-HTTPS by default, credentials,
 * localhost, internal hostnames, and private/loopback/metadata IP ranges).
 */
export function validateSafeRemoteUrl(
  rawUrl: string,
  allowedProtocols: string[] = ['https:']
): URL | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (!allowedProtocols.includes(parsed.protocol)) return null;
  if (parsed.username || parsed.password) return null;

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return null;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    return null;
  }

  if (isPrivateOrLoopbackIpv4(host)) return null;

  // Block IPv6 loopback, unspecified, link-local, ULA, and IPv4-mapped private addresses
  if (host.includes(':')) {
    if (
      host === '::' ||
      host === '::1' ||
      host.startsWith('fe80:') ||
      host.startsWith('fc') ||
      host.startsWith('fd')
    ) {
      return null;
    }
    const v4MappedDotted = host.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (v4MappedDotted && isPrivateOrLoopbackIpv4(v4MappedDotted[1])) {
      return null;
    }
    const v4MappedHex = host.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (v4MappedHex) {
      const hi = parseInt(v4MappedHex[1], 16);
      const lo = parseInt(v4MappedHex[2], 16);
      const ip4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
      if (isPrivateOrLoopbackIpv4(ip4)) {
        return null;
      }
    }
  }

  return parsed;
}

/**
 * Escapes HTML special characters to prevent XSS in raw HTML templates.
 */
export function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escapes CSV cell values and neutralizes spreadsheet formula prefixes (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Escapes RegExp metacharacters in untrusted search strings.
 */
export function escapeRegex(value: string): string {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Deterministic rule-based structured extractor used as an input-grounded fallback
 * when upstream LLM providers are unavailable or unconfigured. Never invents facts.
 */
export function buildDeterministicStructuredNote(
  rawInput: string,
  requiredKeys: string[]
): Record<string, string> {
  const clean = String(rawInput || '').replace(/\r\n/g, '\n').trim();
  const segments = clean
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const buckets: Record<string, string[]> = {};
  for (const key of requiredKeys) {
    buckets[key] = [];
  }

  const pickTargetKey = (segment: string): string => {
    const lower = segment.toLowerCase();
    const keyMap = new Map(requiredKeys.map((k) => [k.toLowerCase(), k]));

    // Clinical SOAP heuristics
    if (keyMap.has('subjective') && keyMap.has('objective') && keyMap.has('assessment') && keyMap.has('plan')) {
      if (/\b(plan|start|started|add|added|initiate|prescribe|follow[\s-]?up|repeat|recheck|review|continue|return precautions|counsel|refer|qd|bid|tid|qid|prn)\b/i.test(lower)) {
        return keyMap.get('plan')!;
      }
      if (/\b(assessment|diagnosis|impression|differential|likely|acute\s+\w+\s+bronchitis|stable\s+post|uncontrolled|neuropathy|hypertension)\b/i.test(lower)) {
        return keyMap.get('assessment')!;
      }
      if (/\b(bp|blood pressure|hr|heart rate|rr|temp|temperature|spo2|bmi|hba1c|ecg|ekg|echo|lvef|lab|labs|glucose|exam|physical|lungs|s1\/s2|jvp|edema|monofilament|rapid|pcr|vitals?|mmhg|bpm)\b/i.test(lower)) {
        return keyMap.get('objective')!;
      }
      return keyMap.get('subjective')!;
    }

    // Direct label prefix match (e.g. "Risks: ...", "Motivation: ...")
    for (const key of requiredKeys) {
      const readable = key.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
      if (lower.startsWith(`${readable}:`) || lower.startsWith(`${key.toLowerCase()}:`)) {
        return key;
      }
    }

    // Keyword matching per schema field name
    const patterns: Array<[string, RegExp]> = [
      ['plan', /\b(plan|next step|follow[\s-]?up|action item|timeline|rollout|recommend|milestone|week)\b/i],
      ['actionitems', /\b(action|owner|deadline|todo|next step|assign|by\s+(?:monday|tuesday|wednesday|thursday|friday|\d{1,2}))\b/i],
      ['nextsteps', /\b(next|follow[\s-]?up|action|owner|deadline)\b/i],
      ['risks', /\b(risk|caveat|blocker|concern|fallback|issue|failure|defect)\b/i],
      ['defects', /\b(defect|crack|damage|leak|hazard|issue|repair|broken|missing)\b/i],
      ['recommendations', /\b(recommend|repair|mitigate|action|fix|replace|inspect)\b/i],
      ['rollout', /\b(rollout|deploy|phase|stage|staging|production|timeline|weeks?)\b/i],
      ['motivation', /\b(why|problem|reduce|burnout|ticket|latency|goal|because)\b/i],
      ['rationale', /\b(because|rationale|reason|tradeoff|benefit|impact)\b/i],
      ['decision', /\b(decide|decision|approved|chosen|select|migrate|adopt)\b/i],
      ['proposal', /\b(propose|proposal|design|architecture|migrate|oauth|sso|implement)\b/i],
      ['dischargemedications', /\b(med|medication|mg|mcg|bid|tid|daily|aspirin|augmentin|ceftriaxone|antibiotic)\b/i],
      ['followupinstructions', /\b(follow[\s-]?up|return|pulmonology|clinic|weeks?|days?)\b/i],
      ['admissiondate', /\b(admit|admitted|admission)\b/i],
      ['dischargedate', /\b(discharge|discharged)\b/i],
      ['requestedaction', /\b(request|requesting|evaluate|evaluation|consult|consultation)\b/i],
      ['currentmedications', /\b(med|medication|mg|mcg|bid|tid|daily)\b/i],
    ];

    for (const [kNorm, re] of patterns) {
      for (const reqKey of requiredKeys) {
        if (reqKey.toLowerCase() === kNorm && re.test(lower)) {
          return reqKey;
        }
      }
    }

    return requiredKeys[0] || 'summary';
  };

  for (const seg of segments) {
    const target = pickTargetKey(seg);
    if (buckets[target]) {
      buckets[target].push(seg);
    }
  }

  const out: Record<string, string> = {};
  for (const key of requiredKeys) {
    out[key] = buckets[key]?.length ? buckets[key].join(' ') : NOT_SPECIFIED_PHRASE;
  }
  return out;
}
