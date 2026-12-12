import { BLOG_POSTS, getBlogPostBySlug } from '../src/data/blogPosts.js';
import { escapeHtml } from './coreGuards.js';

export const SITE_ORIGIN = 'https://pulsenoteai.in';
export const SITE_NAME = 'PulseNote AI';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.jpg`;

export interface SeoTemplateSpec {
  slug: string;
  id: string;
  title: string;
  category: 'clinical' | 'enterprise';
  description: string;
  sections: string[];
  rawInput: string;
}

export const SEO_TEMPLATES: SeoTemplateSpec[] = [
  {
    slug: 'soap-note',
    id: 'soap',
    title: 'Clinical SOAP Note Template',
    category: 'clinical',
    description:
      'Generate structured outpatient SOAP notes (Subjective, Objective, Assessment, Plan) from raw clinical dictation with fact-checking against input.',
    sections: ['Subjective', 'Objective', 'Assessment', 'Plan'],
    rawInput:
      '45M, chest pain 2 days, worse on exertion. BP 150/95, HR 92. ECG normal. Started aspirin 75mg. Review in 1 week.',
  },
  {
    slug: 'discharge-summary',
    id: 'discharge_summary',
    title: 'Hospital Discharge Summary Template',
    category: 'clinical',
    description:
      'Create complete inpatient discharge summaries covering admission/discharge dates, hospital course, reconciled medications, and follow-up instructions.',
    sections: [
      'Patient Name / ID',
      'Admission Date',
      'Discharge Date',
      'Diagnosis',
      'Course in Hospital',
      'Discharge Medications',
      'Follow-up Plan',
    ],
    rawInput:
      'Adm 10 Oct, Disch 14 Oct. Acute appendicitis. Laparoscopic appendectomy without complications. Discharged on Amoxicillin 500mg. Follow up in 10 days.',
  },
  {
    slug: 'referral-letter',
    id: 'referral_letter',
    title: 'Clinical Referral Letter Template',
    category: 'clinical',
    description:
      'Format structured inter-specialty clinical referral letters with reason for referral, concise clinical summary, and requested specialist action.',
    sections: ['To', 'From', 'Date', 'Patient Name', 'Reason for Referral', 'Clinical Summary', 'Requested Action'],
    rawInput:
      'To Cardiology Dr. Smith from Dr. Patel on 12 Oct. Persistent palpitations and PVCs on Holter. Please evaluate for electrophysiology study.',
  },
  {
    slug: 'progress-note',
    id: 'progress_note',
    title: 'Inpatient & Outpatient Progress Note Template',
    category: 'clinical',
    description:
      'Standardize daily clinical progress notes with fixed Subjective Update, Objective Findings, Current Assessment, and Updated Plan sections.',
    sections: ['Patient Name / ID', 'Date', 'Subjective Update', 'Objective Findings', 'Current Assessment', 'Updated Plan'],
    rawInput:
      'Day 3 post-hip surgery. Pain controlled 3/10. Afebrile, BP 122/78. Wound clean. Continue physical therapy.',
  },
  {
    slug: 'rfc',
    id: 'rfc',
    title: 'Engineering RFC Template',
    category: 'enterprise',
    description:
      'Turn architecture notes into deterministic Engineering RFCs with Summary, Motivation, Proposal, Alternatives, Risks, Rollout, and Open Questions.',
    sections: ['Title', 'Summary', 'Motivation', 'Proposal', 'Alternatives', 'Risks', 'Rollout', 'Open Questions'],
    rawInput:
      'Move login to Google sign-in to cut password resets. Risk: users without Google. Rollout in 2 weeks.',
  },
  {
    slug: 'memo',
    id: 'memo',
    title: 'Executive Decision Memo Template',
    category: 'enterprise',
    description:
      'Format crisp internal corporate memos with To, From, Date, Subject, Purpose, Background, Recommendation, and Next Steps.',
    sections: ['To', 'From', 'Date', 'Subject', 'Purpose', 'Background', 'Recommendation', 'Next Steps'],
    rawInput: 'From Ops to all staff: office closed Friday for maintenance. Work from home.',
  },
  {
    slug: 'incident-report',
    id: 'incident_report',
    title: 'Enterprise Incident Report Template',
    category: 'enterprise',
    description:
      'Document post-incident reviews cleanly with Incident Description, Immediate Action Taken, Root Cause Analysis, and Corrective Actions.',
    sections: [
      'Date / Time',
      'Location & Personnel',
      'Incident Description',
      'Immediate Action Taken',
      'Root Cause Analysis',
      'Corrective Actions',
    ],
    rawInput:
      'Inc 14 Oct 03:00. DB server outage in EU region. Restarted cluster. Unindexed query flooded memory. Added database index and rate limiting.',
  },
  {
    slug: 'meeting-minutes',
    id: 'meeting_minutes',
    title: 'Executive Meeting Minutes Template',
    category: 'enterprise',
    description:
      'Extract structured meeting minutes with attendees, agenda items, key decisions, and assigned action items with owners.',
    sections: ['Date & Location', 'Attendees', 'Agenda Items', 'Key Decisions', 'Action Items & Owners'],
    rawInput:
      'Product sync Oct 14 via Zoom. Approved Q4 roadmap. Engineering to hire 2 senior frontend devs by Nov 1.',
  },
  {
    slug: 'sop',
    id: 'sop',
    title: 'Standard Operating Procedure (SOP) Template',
    category: 'enterprise',
    description:
      'Build repeatable Standard Operating Procedures covering Purpose, Scope, Responsibilities, Step-by-Step Procedure, and Quality Checks.',
    sections: ['Title', 'Purpose', 'Scope', 'Responsibilities', 'Step-by-Step Procedure', 'Quality Checks'],
    rawInput:
      'SOP for Daily EMR Backup. Ensure records backed up nightly at 23:00. Sysadmin responsible. Run backup script, verify checksum, log completion.',
  },
];

const HOME_FAQS = [
  {
    q: 'What makes PulseNote AI different from general chatbots for SOAP notes?',
    a: 'PulseNote AI enforces fixed clinical and enterprise schemas (same input, same output), checks generated numbers and medications against your raw transcript, and explicitly labels missing details as "Not specified in transcript" instead of inventing exam findings.',
  },
  {
    q: 'Is PulseNote AI free to start?',
    a: 'Yes. Free accounts include 5 structured notes per month across built-in clinical and enterprise templates, plus 5 extra free notes each when you share with a colleague. Pro and Clinic / Team plans unlock unlimited notes, unwatermarked PDF/Word exports, custom templates, and ICD-10-CM code suggestions.',
  },
  {
    q: 'Which document templates are included?',
    a: 'Built-in templates cover Clinical SOAP Notes, Hospital Discharge Summaries, Clinical Referral Letters, Progress Notes, Engineering RFCs, Executive Memos, Incident Reports, Meeting Minutes, and Standard Operating Procedures (SOPs).',
  },
  {
    q: 'Can I export notes to PDF and Microsoft Word?',
    a: 'Yes. Every structured document can be exported cleanly to PDF, Word (.docx), or Markdown for fast charting and team review.',
  },
];

export interface SeoPageMeta {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType: 'website' | 'article';
  ogImage: string;
  robots: string;
  noindex: boolean;
  statusCode: number;
  jsonLd: Record<string, unknown>;
  crawlerHtml: string;
}

export interface SeoEnvConfig {
  googleSiteVerification?: string;
  bingSiteVerification?: string;
  gaMeasurementId?: string;
  plausibleDomain?: string;
}

const NOINDEX_PATHS = new Set([
  '/app',
  '/chat',
  '/login',
  '/admin',
  '/team',
  '/documents',
  '/my-documents',
  '/revenue',
  '/testimonials',
]);

function normalizePath(reqPath: string): string {
  const withoutQuery = reqPath.split('?')[0] || '/';
  if (withoutQuery.length > 1) {
    return withoutQuery.replace(/\/+$/, '');
  }
  return '/';
}

function safeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

function buildNavHtml(): string {
  return `
    <header style="border-bottom:1px solid #2d2e30;padding:16px 24px;max-width:1100px;margin:0 auto;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap">
      <a href="/" style="color:#ffffff;font-weight:700;text-decoration:none;font-size:18px">PulseNote AI</a>
      <nav aria-label="Primary" style="display:flex;gap:16px;flex-wrap:wrap;font-size:14px">
        <a href="/templates" style="color:#c4c7c5;text-decoration:none">Templates</a>
        <a href="/blog" style="color:#c4c7c5;text-decoration:none">Blog</a>
        <a href="/pricing" style="color:#c4c7c5;text-decoration:none">Pricing</a>
        <a href="/partners" style="color:#c4c7c5;text-decoration:none">Partners</a>
        <a href="/app" style="color:#4e8cff;text-decoration:none;font-weight:600">Start Free</a>
      </nav>
    </header>`;
}

function buildFooterHtml(): string {
  return `
    <footer style="border-top:1px solid #2d2e30;padding:24px;max-width:1100px;margin:32px auto 0;font-size:13px;color:#9aa0a6">
      <p>PulseNote AI (${SITE_ORIGIN}) — Structured clinical and enterprise documentation. Contact: contact@pulsenoteai.in</p>
      <p style="margin-top:8px">
        <a href="/templates" style="color:#c4c7c5;margin-right:12px">Templates</a>
        <a href="/blog" style="color:#c4c7c5;margin-right:12px">Blog</a>
        <a href="/pricing" style="color:#c4c7c5;margin-right:12px">Pricing</a>
        <a href="/privacy" style="color:#c4c7c5;margin-right:12px">Privacy</a>
        <a href="/terms" style="color:#c4c7c5;margin-right:12px">Terms</a>
        <a href="/refund" style="color:#c4c7c5">Refund Policy</a>
      </p>
    </footer>`;
}

export function resolveSeoPage(rawPath: string): SeoPageMeta {
  const cleanPath = normalizePath(rawPath);

  // 1. Homepage
  if (cleanPath === '/') {
    const title = 'PulseNote AI — Clinical SOAP Notes & Enterprise Docs';
    const description =
      'Turn raw transcripts into structured SOAP notes, discharge summaries, referrals, memos, and RFCs in seconds with input fact-checking. Start free.';
    const templateLinks = SEO_TEMPLATES.map(
      (t) => `<li><a href="/templates/${escapeHtml(t.slug)}" style="color:#4e8cff">${escapeHtml(t.title)}</a> — ${escapeHtml(t.description)}</li>`
    ).join('');
    const blogLinks = BLOG_POSTS.map(
      (p) => `<li><a href="/blog/${escapeHtml(p.slug)}" style="color:#4e8cff">${escapeHtml(p.title)}</a> — ${escapeHtml(p.excerpt)}</li>`
    ).join('');
    const faqHtml = HOME_FAQS.map(
      (f) => `<article><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></article>`
    ).join('');

    return {
      title,
      description,
      canonicalUrl: `${SITE_ORIGIN}/`,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1',
      noindex: false,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            name: SITE_NAME,
            url: SITE_ORIGIN,
            logo: `${SITE_ORIGIN}/favicon.svg`,
            email: 'contact@pulsenoteai.in',
            founder: { '@type': 'Person', name: 'Jayesh Wagh', jobTitle: 'Founder & CEO' },
          },
          {
            '@type': 'WebSite',
            name: SITE_NAME,
            url: SITE_ORIGIN,
          },
          {
            '@type': 'SoftwareApplication',
            name: SITE_NAME,
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            url: SITE_ORIGIN,
            image: DEFAULT_OG_IMAGE,
            description,
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'INR',
            },
          },
          {
            '@type': 'FAQPage',
            mainEntity: HOME_FAQS.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
        ],
      },
      crawlerHtml: `${buildNavHtml()}
        <main style="max-width:1100px;margin:0 auto;padding:32px 24px;line-height:1.6">
          <h1>Structured clinical &amp; enterprise documents in seconds — same input, same output.</h1>
          <p>${escapeHtml(description)}</p>
          <p>Competitors charge $100–300/clinician/month. PulseNote AI starts free with deterministic clinical schemas, input fact-checking, ICD-10-CM code suggestions on Pro, and clean PDF/Word exports.</p>
          <section>
            <h2>Deterministic Clinical &amp; Enterprise Templates</h2>
            <ul>${templateLinks}</ul>
          </section>
          <section>
            <h2>Clinical &amp; Enterprise Documentation Guides</h2>
            <ul>${blogLinks}</ul>
          </section>
          <section>
            <h2>Frequently Asked Questions</h2>
            ${faqHtml}
          </section>
        </main>${buildFooterHtml()}`,
    };
  }

  // 2. Blog index
  if (cleanPath === '/blog') {
    const title = 'Clinical & Enterprise Documentation Blog | PulseNote AI';
    const description =
      'Practical guides on SOAP note templates, hospital discharge summaries, ICD-10-CM coding specificity, and deterministic documentation workflows.';
    const postList = BLOG_POSTS.map(
      (post) =>
        `<article style="margin-bottom:24px">
          <h2><a href="/blog/${escapeHtml(post.slug)}" style="color:#4e8cff">${escapeHtml(post.title)}</a></h2>
          <p>${escapeHtml(post.excerpt)}</p>
          <small>${escapeHtml(post.category)} • ${escapeHtml(post.publishedAt)} • ${escapeHtml(post.readTime)}</small>
        </article>`
    ).join('');

    return {
      title,
      description,
      canonicalUrl: `${SITE_ORIGIN}/blog`,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1',
      noindex: false,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: 'PulseNote AI Documentation Blog',
        description,
        url: `${SITE_ORIGIN}/blog`,
        blogPost: BLOG_POSTS.map((post) => ({
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.metaDescription,
          datePublished: post.publishedAt,
          url: `${SITE_ORIGIN}/blog/${post.slug}`,
        })),
      },
      crawlerHtml: `${buildNavHtml()}
        <main style="max-width:900px;margin:0 auto;padding:32px 24px;line-height:1.6">
          <h1>Clinical &amp; Enterprise Documentation Blog</h1>
          <p>${escapeHtml(description)}</p>
          ${postList}
        </main>${buildFooterHtml()}`,
    };
  }

  // 3. Individual Blog Article (/blog/:slug)
  if (cleanPath.startsWith('/blog/')) {
    const slug = cleanPath.slice('/blog/'.length);
    const post = getBlogPostBySlug(slug);
    if (post) {
      const canonicalUrl = `${SITE_ORIGIN}/blog/${post.slug}`;
      const sectionsHtml = post.sections
        .map((s) => {
          const paras = s.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
          const bullets = s.bullets?.length
            ? `<ul>${s.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
            : '';
          const callout = s.callout
            ? `<blockquote><strong>${escapeHtml(s.callout.label)}:</strong> ${escapeHtml(s.callout.text)}</blockquote>`
            : '';
          return `<section><h2>${escapeHtml(s.heading)}</h2>${paras}${bullets}${callout}</section>`;
        })
        .join('');

      return {
        title: `${post.title} | PulseNote AI`,
        description: post.metaDescription,
        canonicalUrl,
        ogType: 'article',
        ogImage: DEFAULT_OG_IMAGE,
        robots: 'index, follow, max-image-preview:large, max-snippet:-1',
        noindex: false,
        statusCode: 200,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              headline: post.title,
              description: post.metaDescription,
              image: DEFAULT_OG_IMAGE,
              datePublished: post.publishedAt,
              dateModified: post.publishedAt,
              author: { '@type': 'Organization', name: post.author },
              publisher: {
                '@type': 'Organization',
                name: SITE_NAME,
                url: SITE_ORIGIN,
                logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/favicon.svg` },
              },
              mainEntityOfPage: canonicalUrl,
              keywords: post.keywords.join(', '),
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
                { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_ORIGIN}/blog` },
                { '@type': 'ListItem', position: 3, name: post.title, item: canonicalUrl },
              ],
            },
          ],
        },
        crawlerHtml: `${buildNavHtml()}
          <main style="max-width:860px;margin:0 auto;padding:32px 24px;line-height:1.7">
            <p><a href="/blog" style="color:#4e8cff">&larr; All Documentation Guides</a></p>
            <h1>${escapeHtml(post.title)}</h1>
            <p>${escapeHtml(post.excerpt)}</p>
            ${sectionsHtml}
          </main>${buildFooterHtml()}`,
      };
    }
  }

  // 4. Template Gallery Index & Individual Template Landing Pages
  if (cleanPath === '/templates') {
    const title = 'Clinical & Enterprise Document Templates | PulseNote AI';
    const description =
      'Browse deterministic SOAP note, discharge summary, referral letter, progress note, engineering RFC, executive memo, and SOP templates.';
    const itemsHtml = SEO_TEMPLATES.map(
      (t) =>
        `<article style="margin-bottom:20px">
          <h2><a href="/templates/${escapeHtml(t.slug)}" style="color:#4e8cff">${escapeHtml(t.title)}</a></h2>
          <p>${escapeHtml(t.description)}</p>
          <p><strong>Fixed Sections:</strong> ${escapeHtml(t.sections.join(', '))}</p>
        </article>`
    ).join('');

    return {
      title,
      description,
      canonicalUrl: `${SITE_ORIGIN}/templates`,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1',
      noindex: false,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: title,
        description,
        url: `${SITE_ORIGIN}/templates`,
      },
      crawlerHtml: `${buildNavHtml()}
        <main style="max-width:960px;margin:0 auto;padding:32px 24px;line-height:1.6">
          <h1>Deterministic Clinical &amp; Enterprise Document Templates</h1>
          <p>${escapeHtml(description)}</p>
          ${itemsHtml}
        </main>${buildFooterHtml()}`,
    };
  }

  if (cleanPath.startsWith('/templates/')) {
    const slug = cleanPath.slice('/templates/'.length);
    const tpl = SEO_TEMPLATES.find((t) => t.slug === slug);
    if (tpl) {
      const canonicalUrl = `${SITE_ORIGIN}/templates/${tpl.slug}`;
      return {
        title: `${tpl.title} — Free AI Generator | PulseNote AI`,
        description: tpl.description,
        canonicalUrl,
        ogType: 'website',
        ogImage: DEFAULT_OG_IMAGE,
        robots: 'index, follow, max-image-preview:large, max-snippet:-1',
        noindex: false,
        statusCode: 200,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebPage',
              name: tpl.title,
              description: tpl.description,
              url: canonicalUrl,
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
                { '@type': 'ListItem', position: 2, name: 'Templates', item: `${SITE_ORIGIN}/templates` },
                { '@type': 'ListItem', position: 3, name: tpl.title, item: canonicalUrl },
              ],
            },
          ],
        },
        crawlerHtml: `${buildNavHtml()}
          <main style="max-width:860px;margin:0 auto;padding:32px 24px;line-height:1.6">
            <p><a href="/templates" style="color:#4e8cff">&larr; All Templates</a></p>
            <h1>${escapeHtml(tpl.title)}</h1>
            <p>${escapeHtml(tpl.description)}</p>
            <h2>Fixed Section Order</h2>
            <ol>${tpl.sections.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
            <h2>Sample Raw Input</h2>
            <p>${escapeHtml(tpl.rawInput)}</p>
            <p><a href="/app" style="color:#4e8cff;font-weight:700">Try ${escapeHtml(tpl.title)} Free &rarr;</a></p>
          </main>${buildFooterHtml()}`,
      };
    }
  }

  // 5. Public static marketing & legal pages
  const STATIC_PUBLIC: Record<string, { title: string; description: string; heading: string }> = {
    '/pricing': {
      title: 'Pricing — Free, Pro & Clinic Plans | PulseNote AI',
      description:
        'Competitors charge $100–300/clinician/month. PulseNote AI starts free with 5 notes/month, Pro unlimited notes & ICD-10 suggestions, and Clinic team plans.',
      heading: 'Transparent Clinical & Enterprise Documentation Pricing',
    },
    '/partners': {
      title: 'Clinic & Enterprise Partners | PulseNote AI',
      description:
        'Partner with PulseNote AI to bring deterministic SOAP notes, custom EHR schemas, and team documentation workflows to clinics and organizations.',
      heading: 'PulseNote AI Partner Program',
    },
    '/privacy': {
      title: 'Privacy Policy | PulseNote AI',
      description:
        'Learn how PulseNote AI handles account records, Firebase security rules, Razorpay payments, and de-identified clinical drafting guidance.',
      heading: 'Privacy Policy',
    },
    '/terms': {
      title: 'Terms of Service | PulseNote AI',
      description:
        'Read PulseNote AI terms of service covering deterministic documentation assistance, mandatory clinician review, and subscription plans.',
      heading: 'Terms of Service',
    },
    '/refund': {
      title: 'Cancellation & Refund Policy | PulseNote AI',
      description:
        'Review PulseNote AI subscription cancellation, Razorpay billing, and refund policy details.',
      heading: 'Cancellation & Refund Policy',
    },
  };

  if (STATIC_PUBLIC[cleanPath]) {
    const info = STATIC_PUBLIC[cleanPath];
    const canonicalUrl = `${SITE_ORIGIN}${cleanPath}`;
    return {
      title: info.title,
      description: info.description,
      canonicalUrl,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1',
      noindex: false,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: info.title,
        description: info.description,
        url: canonicalUrl,
      },
      crawlerHtml: `${buildNavHtml()}
        <main style="max-width:860px;margin:0 auto;padding:32px 24px;line-height:1.6">
          <h1>${escapeHtml(info.heading)}</h1>
          <p>${escapeHtml(info.description)}</p>
        </main>${buildFooterHtml()}`,
    };
  }

  // 6. Authenticated / utility app routes (200 OK, noindex to focus crawl budget on landing/blog/templates)
  if (NOINDEX_PATHS.has(cleanPath)) {
    return {
      title: 'Workspace | PulseNote AI',
      description: 'PulseNote AI clinical and enterprise documentation workspace.',
      canonicalUrl: `${SITE_ORIGIN}${cleanPath}`,
      ogType: 'website',
      ogImage: DEFAULT_OG_IMAGE,
      robots: 'noindex, nofollow',
      noindex: true,
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: SITE_NAME,
        url: SITE_ORIGIN,
      },
      crawlerHtml: '',
    };
  }

  // 7. True 404 Not Found
  return {
    title: 'Page Not Found | PulseNote AI',
    description: 'The requested page could not be found on PulseNote AI.',
    canonicalUrl: `${SITE_ORIGIN}${cleanPath}`,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    robots: 'noindex, nofollow',
    noindex: true,
    statusCode: 404,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Page Not Found',
      url: `${SITE_ORIGIN}${cleanPath}`,
    },
    crawlerHtml: `${buildNavHtml()}
      <main style="max-width:760px;margin:0 auto;padding:48px 24px">
        <h1>404 — Page Not Found</h1>
        <p>Visit <a href="/" style="color:#4e8cff">PulseNote AI Home</a>, <a href="/templates" style="color:#4e8cff">Templates</a>, or <a href="/blog" style="color:#4e8cff">Blog</a>.</p>
      </main>${buildFooterHtml()}`,
  };
}

export type ParsedGoogleVerification =
  | { mode: 'file'; fileName: string; body: string }
  | { mode: 'meta'; token: string }
  | null;

/**
 * Parses GOOGLE_SITE_VERIFICATION supporting either Google Search Console method:
 * 1. HTML file method: "google1234abcd5678ef90.html" (or "google-site-verification: google....html")
 * 2. HTML meta tag method: raw token OR full <meta name="google-site-verification" content="..." /> snippet
 */
export function parseGoogleSiteVerification(rawValue?: string | null): ParsedGoogleVerification {
  const trimmed = String(rawValue || '').trim();
  if (!trimmed) return null;

  // Check for HTML file verification format (bare filename, leading slash, full file content, or bare google<16-hex> ID)
  const fileMatch = trimmed.match(/^(?:google-site-verification:\s*)?\/?(google[a-zA-Z0-9_-]{8,64}\.html)$/i);
  if (fileMatch) {
    const fileName = fileMatch[1];
    return {
      mode: 'file',
      fileName,
      body: `google-site-verification: ${fileName}`,
    };
  }

  const bareGoogleHtmlId = trimmed.match(/^(google[a-f0-9]{16})$/i);
  if (bareGoogleHtmlId) {
    const fileName = `${bareGoogleHtmlId[1]}.html`;
    return {
      mode: 'file',
      fileName,
      body: `google-site-verification: ${fileName}`,
    };
  }

  // Check if user pasted the entire <meta name="google-site-verification" content="..." /> tag
  const metaTagMatch = trimmed.match(/content\s*=\s*["']([a-zA-Z0-9._-]{8,128})["']/i);
  if (metaTagMatch) {
    return { mode: 'meta', token: metaTagMatch[1] };
  }

  // Raw meta verification token
  if (/^[a-zA-Z0-9._-]{8,128}$/.test(trimmed)) {
    return { mode: 'meta', token: trimmed };
  }

  return null;
}

function buildOptionalVerificationAndAnalyticsTags(env: SeoEnvConfig): string {
  const tags: string[] = [];

  const parsedGsc = parseGoogleSiteVerification(env.googleSiteVerification);
  if (parsedGsc?.mode === 'meta') {
    tags.push(`<meta name="google-site-verification" content="${escapeHtml(parsedGsc.token)}" />`);
  }

  const bing = (env.bingSiteVerification || '').trim();
  if (bing && /^[a-zA-Z0-9._-]{8,128}$/.test(bing)) {
    tags.push(`<meta name="msvalidate.01" content="${escapeHtml(bing)}" />`);
  }

  const gaId = (env.gaMeasurementId || '').trim();
  if (gaId && /^G-[A-Z0-9]{4,20}$/.test(gaId)) {
    tags.push(
      `<script async src="https://www.googletagmanager.com/gtag/js?id=${gaId}"></script>` +
        `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}',{anonymize_ip:true});</script>`
    );
  }

  const plausible = (env.plausibleDomain || '').trim();
  if (plausible && /^[a-zA-Z0-9.-]{3,128}$/.test(plausible)) {
    tags.push(`<script defer data-domain="${escapeHtml(plausible)}" src="https://plausible.io/js/script.js"></script>`);
  }

  return tags.join('\n    ');
}

/**
 * Rewrites index.html with exact per-route metadata, canonical URL, JSON-LD,
 * optional Search Console / GA4 tags, and crawler-readable semantic HTML inside #root.
 */
export function injectSeoIntoHtml(baseHtml: string, rawPath: string, env: SeoEnvConfig = {}): {
  html: string;
  meta: SeoPageMeta;
} {
  const meta = resolveSeoPage(rawPath);
  const safeTitle = escapeHtml(meta.title);
  const safeDesc = escapeHtml(meta.description);
  const safeCanonical = escapeHtml(meta.canonicalUrl);
  const safeOgImage = escapeHtml(meta.ogImage);
  const safeRobots = escapeHtml(meta.robots);

  let html = baseHtml;

  // Replace existing head tags cleanly
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${safeRobots}" />`
  );
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${meta.ogType}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${safeOgImage}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${safeOgImage}" />`
  );
  html = html.replace(
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json">${safeJsonLd(meta.jsonLd)}</script>`
  );

  const extraHeadTags = buildOptionalVerificationAndAnalyticsTags(env);
  if (extraHeadTags) {
    html = html.replace(/<\/head>/i, `    ${extraHeadTags}\n  </head>`);
  }

  // Inject semantic HTML snapshot inside <div id="root"> so non-JS crawlers index full page text & links.
  // React's createRoot(root).render(...) seamlessly replaces this content on mount.
  if (meta.crawlerHtml) {
    html = html.replace('<div id="root"></div>', `<div id="root">${meta.crawlerHtml}</div>`);
  }

  return { html, meta };
}

export function buildRobotsTxt(): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /admin',
    'Disallow: /revenue',
    'Disallow: /login',
    'Disallow: /app',
    'Disallow: /chat',
    'Disallow: /documents',
    'Disallow: /my-documents',
    'Disallow: /team',
    'Disallow: /test-gemini.html',
    'Disallow: /openrouter.html',
    'Disallow: /generate-video.html',
    '',
    `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildSitemapXml(todayIso?: string): string {
  const lastmod = todayIso || new Date().toISOString().split('T')[0];

  const entries: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> = [
    { loc: `${SITE_ORIGIN}/`, lastmod, changefreq: 'weekly', priority: '1.0' },
    { loc: `${SITE_ORIGIN}/templates`, lastmod, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_ORIGIN}/blog`, lastmod, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_ORIGIN}/pricing`, lastmod, changefreq: 'monthly', priority: '0.8' },
    { loc: `${SITE_ORIGIN}/partners`, lastmod, changefreq: 'monthly', priority: '0.6' },
    ...SEO_TEMPLATES.map((t) => ({
      loc: `${SITE_ORIGIN}/templates/${t.slug}`,
      lastmod,
      changefreq: 'monthly',
      priority: '0.85',
    })),
    ...BLOG_POSTS.map((p) => ({
      loc: `${SITE_ORIGIN}/blog/${p.slug}`,
      lastmod: p.publishedAt || lastmod,
      changefreq: 'monthly',
      priority: '0.85',
    })),
    { loc: `${SITE_ORIGIN}/privacy`, lastmod, changefreq: 'yearly', priority: '0.3' },
    { loc: `${SITE_ORIGIN}/terms`, lastmod, changefreq: 'yearly', priority: '0.3' },
    { loc: `${SITE_ORIGIN}/refund`, lastmod, changefreq: 'yearly', priority: '0.3' },
  ];

  const rows = entries
    .map(
      (e) =>
        `  <url>\n    <loc>${escapeHtml(e.loc)}</loc>\n    <lastmod>${escapeHtml(e.lastmod)}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`;
}

export function buildRssXml(): string {
  const items = BLOG_POSTS.map((post) => {
    const url = `${SITE_ORIGIN}/blog/${post.slug}`;
    const pubDate = new Date(`${post.publishedAt}T09:00:00Z`).toUTCString();
    return [
      '    <item>',
      `      <title>${escapeHtml(post.title)}</title>`,
      `      <link>${escapeHtml(url)}</link>`,
      `      <guid isPermaLink="true">${escapeHtml(url)}</guid>`,
      `      <pubDate>${escapeHtml(pubDate)}</pubDate>`,
      `      <description>${escapeHtml(post.metaDescription)}</description>`,
      '    </item>',
    ].join('\n');
  }).join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>PulseNote AI — Clinical &amp; Enterprise Documentation Blog</title>',
    `    <link>${SITE_ORIGIN}/blog</link>`,
    `    <atom:link href="${SITE_ORIGIN}/rss.xml" rel="self" type="application/rss+xml" />`,
    '    <description>Practical clinical SOAP note templates, discharge summary frameworks, ICD-10-CM specificity tips, and deterministic enterprise RFC guides.</description>',
    '    <language>en-us</language>',
    items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}

export function buildLlmsTxt(): string {
  const templateLines = SEO_TEMPLATES.map(
    (t) => `- [${t.title}](${SITE_ORIGIN}/templates/${t.slug}): ${t.description}`
  );
  const blogLines = BLOG_POSTS.map(
    (p) => `- [${p.title}](${SITE_ORIGIN}/blog/${p.slug}): ${p.excerpt}`
  );

  return [
    `# ${SITE_NAME}`,
    '',
    `> Deterministic clinical and enterprise documentation SaaS (${SITE_ORIGIN}). Transforms raw dictation and transcripts into fixed-schema SOAP notes, hospital discharge summaries, specialist referral letters, progress notes, executive memos, and engineering RFCs with input fact-checking.`,
    '',
    '## Key Capabilities',
    '- Fixed deterministic schemas (same input, same output) with explicit "Not specified in transcript" markers for omitted fields.',
    '- Input fact-checking that highlights dosages, vitals, or dates not found in the raw transcript.',
    '- Pro+ ICD-10-CM code suggestions after SOAP note generation.',
    '- Free tier: 5 structured notes per month (+5 extra notes each via colleague referral). Pro & Clinic/Team plans unlock unlimited notes, clean PDF/Word exports, and custom templates.',
    '',
    '## Templates',
    ...templateLines,
    '',
    '## Documentation Guides',
    ...blogLines,
    '',
    '## Core Pages',
    `- [Homepage](${SITE_ORIGIN}/)`,
    `- [Template Gallery](${SITE_ORIGIN}/templates)`,
    `- [Pricing](${SITE_ORIGIN}/pricing)`,
    `- [Blog](${SITE_ORIGIN}/blog)`,
    `- [Sitemap](${SITE_ORIGIN}/sitemap.xml)`,
    `- [RSS Feed](${SITE_ORIGIN}/rss.xml)`,
    '',
  ].join('\n');
}
