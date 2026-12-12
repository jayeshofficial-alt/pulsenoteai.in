import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  FREE_MONTHLY_NOTE_LIMIT,
  NOT_SPECIFIED_PHRASE,
  REFERRAL_BONUS_NOTES,
  checkFreeTierNoteLimit,
  verifyRazorpayWebhookSignature,
  validateAndNormalizeSoapNote,
  isGeminiFeatureEnabledForUser,
  extractClientIp,
  createSessionToken,
  verifySessionToken,
  validateSafeRemoteUrl,
  escapeHtml,
  escapeCsvCell,
  escapeRegex,
  buildDeterministicStructuredNote,
} from '../server/coreGuards.js';
import {
  extractAttachmentContent,
  buildDeterministicAttachmentAnalysis,
} from '../server/attachmentUtils.js';
import {
  injectSeoIntoHtml,
  parseGoogleSiteVerification,
  buildSitemapXml,
  buildRobotsTxt,
  buildRssXml,
  buildLlmsTxt,
} from '../server/seo.js';

test('Free-tier note limit allows 5 notes and blocks 6th with HTTP 403 NOTE_LIMIT_REACHED', () => {
  for (let used = 0; used < FREE_MONTHLY_NOTE_LIMIT; used++) {
    const res = checkFreeTierNoteLimit({ plan: 'free', notesUsedThisMonth: used });
    assert.equal(res.allowed, true);
    assert.equal(res.remaining, FREE_MONTHLY_NOTE_LIMIT - used);
  }

  const blocked = checkFreeTierNoteLimit({ plan: 'free', notesUsedThisMonth: 5 });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.status, 403);
  assert.equal(blocked.error, 'NOTE_LIMIT_REACHED');
  assert.equal(blocked.remaining, 0);
});

test('Guest IP rate limit blocks 6th free note even when account count is 0', () => {
  const blockedByIp = checkFreeTierNoteLimit({
    plan: 'free',
    notesUsedThisMonth: 0,
    guestIpNotesThisMonth: 5,
    isGuest: true,
  });
  assert.equal(blockedByIp.allowed, false);
  assert.equal(blockedByIp.status, 403);
  assert.equal(blockedByIp.error, 'NOTE_LIMIT_REACHED');
});

test('Referral bonus notes extend free monthly limit by +5 and paid plans are unlimited', () => {
  const withBonus = checkFreeTierNoteLimit({
    plan: 'free',
    notesUsedThisMonth: 7,
    bonusNotes: REFERRAL_BONUS_NOTES,
  });
  assert.equal(withBonus.allowed, true);
  assert.equal(withBonus.limit, 10);
  assert.equal(withBonus.remaining, 3);

  const proUser = checkFreeTierNoteLimit({ plan: 'pro', notesUsedThisMonth: 500 });
  assert.equal(proUser.allowed, true);
  assert.equal(proUser.limit, Infinity);

  const adminUser = checkFreeTierNoteLimit({ plan: 'free', notesUsedThisMonth: 99, isAdmin: true });
  assert.equal(adminUser.allowed, true);
});

test('Razorpay webhook HMAC-SHA256 signature verification', () => {
  const secret = 'rzp_webhook_test_secret_123';
  const payload = JSON.stringify({
    event: 'subscription.activated',
    payload: { subscription: { entity: { id: 'sub_test_001', notes: { uid: 'u1', plan: 'pro' } } } },
  });

  const validSig = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  assert.equal(verifyRazorpayWebhookSignature(payload, validSig, secret), true);
  assert.equal(verifyRazorpayWebhookSignature(payload + ' ', validSig, secret), false);
  assert.equal(verifyRazorpayWebhookSignature(payload, validSig, 'wrong_secret'), false);
  assert.equal(verifyRazorpayWebhookSignature(payload, undefined, secret), false);
  assert.equal(verifyRazorpayWebhookSignature(payload, 'invalid_hex_sig', secret), false);
});

test('SOAP note JSON schema validation normalizes missing or legacy fields to "Not specified in transcript"', () => {
  const valid = validateAndNormalizeSoapNote({
    subjective: '45M with 2 days of substernal chest pain.',
    objective: 'BP 150/95, HR 92, ECG normal.',
    assessment: 'Not documented',
    plan: '',
  });

  assert.ok(valid);
  assert.equal(valid.subjective, '45M with 2 days of substernal chest pain.');
  assert.equal(valid.objective, 'BP 150/95, HR 92, ECG normal.');
  assert.equal(valid.assessment, NOT_SPECIFIED_PHRASE);
  assert.equal(valid.plan, NOT_SPECIFIED_PHRASE);

  const invalid = validateAndNormalizeSoapNote({ summary: 'Not a SOAP note' });
  assert.equal(invalid, null);

  const nonObject = validateAndNormalizeSoapNote('raw string');
  assert.equal(nonObject, null);
});

test('Per-user Gemini feature gating respects default, allowlist, and denylist precedence', () => {
  // Default enabled, but explicitly disabled for one user
  const defaultOn = {
    geminiEnabledDefault: true,
    geminiAllowedEmails: ['vip@clinic.org'],
    geminiDisabledEmails: ['blocked@clinic.org'],
  };
  assert.equal(isGeminiFeatureEnabledForUser(defaultOn, 'anyone@clinic.org'), true);
  assert.equal(isGeminiFeatureEnabledForUser(defaultOn, 'BLOCKED@clinic.org'), false);

  // Default disabled, enabled strictly for allowlisted user
  const defaultOff = {
    geminiEnabledDefault: false,
    geminiAllowedEmails: ['dr.patel@clinic.org'],
    geminiDisabledEmails: [],
  };
  assert.equal(isGeminiFeatureEnabledForUser(defaultOff, 'guest@clinic.org'), false);
  assert.equal(isGeminiFeatureEnabledForUser(defaultOff, 'dr.patel@clinic.org'), true);
  assert.equal(isGeminiFeatureEnabledForUser(defaultOff, null), false);

  // Explicit denylist takes precedence over allowlist
  const conflict = {
    geminiEnabledDefault: true,
    geminiAllowedEmails: ['dual@clinic.org'],
    geminiDisabledEmails: ['dual@clinic.org'],
  };
  assert.equal(isGeminiFeatureEnabledForUser(conflict, 'dual@clinic.org'), false);
});

test('extractClientIp parses x-forwarded-for safely', () => {
  assert.equal(
    extractClientIp({ 'x-forwarded-for': '203.0.113.10, 10.0.0.1' }, '127.0.0.1'),
    '203.0.113.10'
  );
  assert.equal(extractClientIp({}, '::ffff:198.51.100.7'), '198.51.100.7');
});

test('Session token signing and verification reject tampering, expiry, and wrong secret', () => {
  const secret = 'test_session_secret_0123456789';
  const token = createSessionToken(
    { uid: 'usr_123', email: 'Doctor@Clinic.org', role: 'user' },
    secret,
    60_000
  );

  const verified = verifySessionToken(token, secret);
  assert.ok(verified);
  assert.equal(verified.uid, 'usr_123');
  assert.equal(verified.email, 'doctor@clinic.org');
  assert.equal(verified.role, 'user');

  // Tampered payload or signature
  const [payloadPart, sigPart] = token.split('.');
  assert.equal(verifySessionToken(`${payloadPart}x.${sigPart}`, secret), null);
  assert.equal(verifySessionToken(token, 'wrong_secret'), null);

  // Expired token
  const expired = createSessionToken(
    { uid: 'usr_123', email: 'doctor@clinic.org', role: 'user' },
    secret,
    -1000
  );
  assert.equal(verifySessionToken(expired, secret), null);
});

test('validateSafeRemoteUrl blocks SSRF targets and allows public HTTPS URLs', () => {
  assert.ok(validateSafeRemoteUrl('https://cdn.example.com/video.mp4'));
  assert.equal(validateSafeRemoteUrl('http://cdn.example.com/video.mp4'), null);
  assert.equal(validateSafeRemoteUrl('https://localhost:3000/secret'), null);
  assert.equal(validateSafeRemoteUrl('https://127.0.0.1/admin'), null);
  assert.equal(validateSafeRemoteUrl('https://169.254.169.254/latest/meta-data/'), null);
  assert.equal(validateSafeRemoteUrl('https://10.0.0.5/internal'), null);
  assert.equal(validateSafeRemoteUrl('https://192.168.1.1/router'), null);
  assert.equal(validateSafeRemoteUrl('https://[::1]/admin'), null);
  assert.equal(validateSafeRemoteUrl('https://[::ffff:127.0.0.1]/admin'), null);
  assert.equal(validateSafeRemoteUrl('https://user:pass@cdn.example.com/v.mp4'), null);
});

test('escapeHtml, escapeCsvCell, and escapeRegex sanitize untrusted inputs', () => {
  assert.equal(
    escapeHtml('<img src=x onerror="alert(1)">'),
    '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'
  );
  assert.equal(escapeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(escapeCsvCell('+1+1'), `"'+1+1"`);
  assert.equal(escapeCsvCell('normal "name"'), '"normal ""name"""');
  assert.equal(escapeRegex('a+b*(c)?'), 'a\\+b\\*\\(c\\)\\?');
});

test('buildDeterministicStructuredNote classifies clinical encounter without inventing missing sections', () => {
  const input =
    '45M acute onset chest pain 2 days, worse on exertion. BP 150/95, HR 92, ECG normal. Plan: started aspirin 75mg, review in 1 week.';
  const note = buildDeterministicStructuredNote(input, ['subjective', 'objective', 'assessment', 'plan']);
  assert.match(note.subjective, /45M acute onset chest pain/i);
  assert.match(note.objective, /BP 150\/95/i);
  assert.equal(note.assessment, NOT_SPECIFIED_PHRASE);
  assert.match(note.plan, /aspirin 75mg/i);
});

test('extractAttachmentContent extracts text/plain and builds deterministic attachment summary', () => {
  const sampleText = 'Patient BP 138/84 mmHg. Follow up in 2 weeks. Start Metformin 500mg daily.';
  const dataUrl = `data:text/plain;base64,${Buffer.from(sampleText, 'utf8').toString('base64')}`;
  const parsed = extractAttachmentContent({
    fileName: 'lab-summary.txt',
    mimeType: 'text/plain',
    data: dataUrl,
  });
  assert.equal(parsed.kind, 'text');
  assert.equal(parsed.extractedText, sampleText);

  const summary = buildDeterministicAttachmentAnalysis('lab-summary.txt', parsed.extractedText, 'Summarize vitals');
  assert.match(summary, /Attachment Analysis: lab-summary\.txt/);
  assert.match(summary, /138\/84/);
  assert.match(summary, /Metformin 500mg/);
});

test('Server-side SEO injection sets unique canonical, title, OG image, JSON-LD, and crawler HTML per route', () => {
  const sampleHtml = `<!doctype html><html><head>
    <title>Default</title>
    <link rel="canonical" href="https://pulsenoteai.in/" />
    <meta name="robots" content="index, follow" />
    <meta name="description" content="Default desc" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="Default" />
    <meta property="og:description" content="Default desc" />
    <meta property="og:url" content="https://pulsenoteai.in/" />
    <meta property="og:image" content="https://pulsenoteai.in/og-image.jpg" />
    <meta name="twitter:title" content="Default" />
    <meta name="twitter:description" content="Default desc" />
    <meta name="twitter:image" content="https://pulsenoteai.in/og-image.jpg" />
    <script type="application/ld+json">{}</script>
  </head><body><div id="root"></div></body></html>`;

  const blogOut = injectSeoIntoHtml(sampleHtml, '/blog/soap-note-templates-primary-care', {
    googleSiteVerification: 'abc123verifytoken',
    gaMeasurementId: 'G-TEST123456',
  });
  assert.equal(blogOut.meta.statusCode, 200);
  assert.equal(blogOut.meta.noindex, false);
  assert.match(blogOut.html, /<link rel="canonical" href="https:\/\/pulsenoteai\.in\/blog\/soap-note-templates-primary-care" \/>/);
  assert.match(blogOut.html, /<title>SOAP Note Templates for Primary Care \| PulseNote AI<\/title>/);
  assert.match(blogOut.html, /<meta property="og:type" content="article" \/>/);
  assert.match(blogOut.html, /google-site-verification" content="abc123verifytoken"/);
  assert.match(blogOut.html, /googletagmanager\.com\/gtag\/js\?id=G-TEST123456/);
  assert.match(blogOut.html, /<h1>SOAP Note Templates for Primary Care<\/h1>/);

  const tplOut = injectSeoIntoHtml(sampleHtml, '/templates/soap-note');
  assert.equal(tplOut.meta.statusCode, 200);
  assert.match(tplOut.html, /<link rel="canonical" href="https:\/\/pulsenoteai\.in\/templates\/soap-note" \/>/);
  assert.match(tplOut.html, /<h1>Clinical SOAP Note Template<\/h1>/);

  const adminOut = injectSeoIntoHtml(sampleHtml, '/admin');
  assert.equal(adminOut.meta.statusCode, 200);
  assert.equal(adminOut.meta.noindex, true);
  assert.match(adminOut.html, /<meta name="robots" content="noindex, nofollow" \/>/);

  const missingOut = injectSeoIntoHtml(sampleHtml, '/does-not-exist-xyz');
  assert.equal(missingOut.meta.statusCode, 404);
  assert.equal(missingOut.meta.noindex, true);
});

test('Sitemap, robots.txt, RSS feed, and llms.txt expose all public routes and hide private/test routes', () => {
  const sitemap = buildSitemapXml('2026-12-12');
  assert.match(sitemap, /https:\/\/pulsenoteai\.in\/blog\/ai-medical-scribe-alternative-soap-notes/);
  assert.match(sitemap, /https:\/\/pulsenoteai\.in\/templates\/soap-note/);
  assert.doesNotMatch(sitemap, /\/admin/);

  const robots = buildRobotsTxt();
  assert.match(robots, /Disallow: \/api\//);
  assert.match(robots, /Disallow: \/test-gemini\.html/);
  assert.match(robots, /Sitemap: https:\/\/pulsenoteai\.in\/sitemap\.xml/);

  const rss = buildRssXml();
  assert.match(rss, /<rss version="2\.0"/);
  assert.match(rss, /ICD-10-CM Coding Guide for Primary Care SOAP Notes/);

  const llms = buildLlmsTxt();
  assert.match(llms, /# PulseNote AI/);
  assert.match(llms, /https:\/\/pulsenoteai\.in\/templates\/rfc/);
});

test('parseGoogleSiteVerification supports HTML file method, meta tag token, full meta snippet, and rejects unsafe values', () => {
  const fileMode = parseGoogleSiteVerification('google1234abcd5678ef90.html');
  assert.deepEqual(fileMode, {
    mode: 'file',
    fileName: 'google1234abcd5678ef90.html',
    body: 'google-site-verification: google1234abcd5678ef90.html',
  });

  const fileWithPrefix = parseGoogleSiteVerification('google-site-verification: google1234abcd5678ef90.html');
  assert.equal(fileWithPrefix?.mode, 'file');

  const bareHtmlId = parseGoogleSiteVerification('googlec482b90460bf7f94');
  assert.deepEqual(bareHtmlId, {
    mode: 'file',
    fileName: 'googlec482b90460bf7f94.html',
    body: 'google-site-verification: googlec482b90460bf7f94.html',
  });

  const metaToken = parseGoogleSiteVerification('AbCdEf1234567890_xyz');
  assert.deepEqual(metaToken, { mode: 'meta', token: 'AbCdEf1234567890_xyz' });

  const metaSnippet = parseGoogleSiteVerification(
    '<meta name="google-site-verification" content="TokenFromSnippet_98765" />'
  );
  assert.deepEqual(metaSnippet, { mode: 'meta', token: 'TokenFromSnippet_98765' });

  assert.equal(parseGoogleSiteVerification('../etc/passwd'), null);
  assert.equal(parseGoogleSiteVerification('<script>alert(1)</script>'), null);
  assert.equal(parseGoogleSiteVerification(''), null);
});
