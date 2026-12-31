import {
  DEFAULT_PHOTO_SPEC,
  DEFAULT_SIGN_SPEC,
  type ExtractedJob,
  type JobCategory,
  type RawFeedItem,
} from './types';

const VALID_CATEGORIES = new Set<JobCategory>([
  'central',
  'state',
  'banking',
  'railway',
  'defence',
  'teaching',
  'police',
]);

export function slugify(input: string): string {
  const s = input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return s || `govt-job-${Date.now()}`;
}

function isValidIsoDate(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim());
}

function sanitizeOfficialUrl(url: unknown): string | null {
  if (typeof url !== 'string' || !url.trim()) return null;
  try {
    const u = new URL(url.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function normalizeExtractedJob(raw: Record<string, unknown>, item: RawFeedItem): ExtractedJob {
  const catRaw = String(raw.category || 'central').toLowerCase() as JobCategory;
  const category: JobCategory = VALID_CATEGORIES.has(catRaw) ? catRaw : 'central';

  const photoRaw = (raw.photo_spec && typeof raw.photo_spec === 'object' ? raw.photo_spec : {}) as Record<string, unknown>;
  const signRaw = (raw.sign_spec && typeof raw.sign_spec === 'object' ? raw.sign_spec : {}) as Record<string, unknown>;

  const photoMaxKb = Number(photoRaw.max_kb);
  const signMaxKb = Number(signRaw.max_kb);

  const govApply =
    sanitizeOfficialUrl(raw.official_apply_url) ||
    item.officialLinks.find(u => !u.toLowerCase().endsWith('.pdf')) ||
    null;
  const govPdf =
    sanitizeOfficialUrl(raw.official_pdf_url) ||
    item.officialLinks.find(u => u.toLowerCase().endsWith('.pdf')) ||
    null;

  const titleEn = String(raw.title_en || item.title).trim().slice(0, 180);
  const titleHi = String(raw.title_hi || titleEn).trim().slice(0, 220);

  return {
    slug: slugify(String(raw.slug || titleEn)),
    title_en: titleEn,
    title_hi: titleHi,
    board: String(raw.board || 'Govt Recruitment Board').trim().slice(0, 80),
    state: String(raw.state || 'All India').trim().slice(0, 60),
    category,
    qualification: String(raw.qualification || 'Graduate').trim().slice(0, 60),
    vacancies: raw.vacancies != null && String(raw.vacancies).trim() ? String(raw.vacancies).trim().slice(0, 40) : null,
    application_fee_en: raw.application_fee_en ? String(raw.application_fee_en).trim().slice(0, 140) : null,
    application_fee_hi: raw.application_fee_hi ? String(raw.application_fee_hi).trim().slice(0, 180) : null,
    start_date: isValidIsoDate(raw.start_date) ? raw.start_date.trim() : null,
    last_date: isValidIsoDate(raw.last_date) ? raw.last_date.trim() : null,
    age_min: Number.isFinite(Number(raw.age_min)) && Number(raw.age_min) >= 14 ? Math.round(Number(raw.age_min)) : null,
    age_max: Number.isFinite(Number(raw.age_max)) && Number(raw.age_max) >= 18 ? Math.round(Number(raw.age_max)) : null,
    age_cutoff_date: isValidIsoDate(raw.age_cutoff_date) ? raw.age_cutoff_date.trim() : null,
    official_apply_url: govApply,
    official_pdf_url: govPdf,
    summary_en: String(raw.summary_en || `Latest ${titleEn} recruitment notification. Check eligibility, dates, and use built-in FormWaala photo and signature tools below.`).trim().slice(0, 600),
    summary_hi: String(raw.summary_hi || `${titleHi} भर्ती की नवीनतम जानकारी। पात्रता, अंतिम तिथि देखें और नीचे दिए गए FormWaala फोटो/सिग्नेचर टूल्स का उपयोग करें।`).trim().slice(0, 800),
    photo_spec: {
      max_kb: Number.isFinite(photoMaxKb) && photoMaxKb >= 10 && photoMaxKb <= 500 ? Math.round(photoMaxKb) : DEFAULT_PHOTO_SPEC.max_kb,
      width_cm: Number.isFinite(Number(photoRaw.width_cm)) ? Number(photoRaw.width_cm) : DEFAULT_PHOTO_SPEC.width_cm,
      height_cm: Number.isFinite(Number(photoRaw.height_cm)) ? Number(photoRaw.height_cm) : DEFAULT_PHOTO_SPEC.height_cm,
      notes_en: String(photoRaw.notes_en || DEFAULT_PHOTO_SPEC.notes_en).trim().slice(0, 200),
      notes_hi: String(photoRaw.notes_hi || DEFAULT_PHOTO_SPEC.notes_hi).trim().slice(0, 240),
    },
    sign_spec: {
      max_kb: Number.isFinite(signMaxKb) && signMaxKb >= 5 && signMaxKb <= 200 ? Math.round(signMaxKb) : DEFAULT_SIGN_SPEC.max_kb,
      notes_en: String(signRaw.notes_en || DEFAULT_SIGN_SPEC.notes_en).trim().slice(0, 200),
      notes_hi: String(signRaw.notes_hi || DEFAULT_SIGN_SPEC.notes_hi).trim().slice(0, 240),
    },
  };
}

const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    slug: { type: 'STRING' },
    title_en: { type: 'STRING' },
    title_hi: { type: 'STRING' },
    board: { type: 'STRING' },
    state: { type: 'STRING' },
    category: { type: 'STRING', enum: ['central', 'state', 'banking', 'railway', 'defence', 'teaching', 'police'] },
    qualification: { type: 'STRING' },
    vacancies: { type: 'STRING', nullable: true },
    application_fee_en: { type: 'STRING', nullable: true },
    application_fee_hi: { type: 'STRING', nullable: true },
    start_date: { type: 'STRING', nullable: true },
    last_date: { type: 'STRING', nullable: true },
    age_min: { type: 'INTEGER', nullable: true },
    age_max: { type: 'INTEGER', nullable: true },
    age_cutoff_date: { type: 'STRING', nullable: true },
    official_apply_url: { type: 'STRING', nullable: true },
    official_pdf_url: { type: 'STRING', nullable: true },
    summary_en: { type: 'STRING' },
    summary_hi: { type: 'STRING' },
    photo_spec: {
      type: 'OBJECT',
      properties: {
        max_kb: { type: 'INTEGER' },
        width_cm: { type: 'NUMBER', nullable: true },
        height_cm: { type: 'NUMBER', nullable: true },
        notes_en: { type: 'STRING' },
        notes_hi: { type: 'STRING' },
      },
      required: ['max_kb', 'notes_en', 'notes_hi'],
    },
    sign_spec: {
      type: 'OBJECT',
      properties: {
        max_kb: { type: 'INTEGER' },
        notes_en: { type: 'STRING' },
        notes_hi: { type: 'STRING' },
      },
      required: ['max_kb', 'notes_en', 'notes_hi'],
    },
  },
  required: ['slug', 'title_en', 'title_hi', 'board', 'state', 'category', 'qualification', 'summary_en', 'summary_hi', 'photo_spec', 'sign_spec'],
};

export async function extractJobWithGemini(item: RawFeedItem, apiKey: string): Promise<ExtractedJob> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`;

  const prompt = [
    'Convert this raw Indian government job RSS item into clean, original bilingual JSON (English + Hindi).',
    'Rules:',
    '- NEVER copy paragraphs verbatim; write original 2-3 sentence summaries in both summary_en and summary_hi.',
    '- Prioritize .gov.in or .nic.in links from the provided official links list for official_apply_url and official_pdf_url; otherwise null.',
    '- Use YYYY-MM-DD format for start_date, last_date, and age_cutoff_date (or null if absent).',
    '- Default photo_spec.max_kb to 50 and sign_spec.max_kb to 20 if not explicitly stated.',
    `Title: ${item.title}`,
    `Source URL: ${item.link}`,
    `Published: ${item.pubDate}`,
    `Official Links Found: ${item.officialLinks.join(', ') || 'None'}`,
    `Content:\n${item.contentText.slice(0, 4500)}`,
  ].join('\n');

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: GEMINI_RESPONSE_SCHEMA,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const jsonText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!jsonText) {
    throw new Error('Gemini returned empty response');
  }
  const parsed = JSON.parse(jsonText) as Record<string, unknown>;
  return normalizeExtractedJob(parsed, item);
}

/**
 * Deterministic fallback extractor for offline/no-key dry-run verification only.
 */
export function extractJobHeuristicFallback(item: RawFeedItem): ExtractedJob {
  const hay = `${item.title} ${item.contentText}`.toLowerCase();

  let category: JobCategory = 'central';
  if (/rail|rrb|rrc|ntpc|group d|loco pilot/.test(hay)) category = 'railway';
  else if (/bank|ibps|sbi|rbi|nabard|po |clerk/.test(hay)) category = 'banking';
  else if (/police|constable|si |sub inspector|crpf|bsf|cisf|itbp/.test(hay)) category = 'police';
  else if (/army|navy|air force|agniveer|nda|cds|defence|drdo/.test(hay)) category = 'defence';
  else if (/teacher|tet|ctet|kvs|nvs|pgt|tgt|prt|professor|faculty/.test(hay)) category = 'teaching';
  else if (/psc|state|uppsc|bpsc|rpsc|mppsc|wbpsc|tnpsc|kpsc/.test(hay)) category = 'state';

  let board = 'Govt Recruitment';
  const boardMatch = item.title.match(/\b(SSC|UPSC|RRB|RRC|IBPS|SBI|RBI|DRDO|ISRO|NTA|CTET|KVS|NVS|UPPSC|BPSC|RPSC|MPPSC|AIIMS|ESIC|LIC|FCI|SAIL|BHEL|NTPC|ONGC|IOCL|BSF|CRPF|CISF|ITBP|IAF)\b/i);
  if (boardMatch) board = boardMatch[1].toUpperCase();

  let qualification = 'Graduate';
  if (/10th|matric|sslc/.test(hay)) qualification = '10th';
  else if (/12th|hsc|intermediate|10\+2/.test(hay)) qualification = '12th';
  else if (/iti|diploma|polytechnic/.test(hay)) qualification = 'ITI/Diploma';

  const vacMatch = item.title.match(/(\d[\d,]*)\s*(?:posts?|vacanc(?:y|ies)|seats?)/i) || item.contentText.match(/(\d[\d,]*)\s*(?:posts?|vacanc(?:y|ies))/i);
  const vacancies = vacMatch ? vacMatch[1].replace(/,/g, '') : null;

  const photoKbMatch = item.contentText.match(/photo[^.\n]{0,40}?(\d{2,3})\s*kb/i);
  const signKbMatch = item.contentText.match(/sign(?:ature)?[^.\n]{0,40}?(\d{2,3})\s*kb/i);

  return normalizeExtractedJob(
    {
      slug: slugify(item.title),
      title_en: item.title,
      title_hi: `${item.title} — सरकारी भर्ती`,
      board,
      state: category === 'state' ? 'State Govt' : 'All India',
      category,
      qualification,
      vacancies,
      summary_en: `Recruitment update for ${item.title}. Review eligibility, key dates, and official links below, then resize your photo and signature instantly on-device.`,
      summary_hi: `${item.title} भर्ती अपडेट। पात्रता, अंतिम तिथि और आधिकारिक लिंक नीचे देखें, और अपने फोटो व हस्ताक्षर तुरंत इसी पेज पर तैयार करें।`,
      photo_spec: {
        max_kb: photoKbMatch ? Number(photoKbMatch[1]) : 50,
        width_cm: 3.5,
        height_cm: 4.5,
        notes_en: DEFAULT_PHOTO_SPEC.notes_en,
        notes_hi: DEFAULT_PHOTO_SPEC.notes_hi,
      },
      sign_spec: {
        max_kb: signKbMatch ? Number(signKbMatch[1]) : 20,
        notes_en: DEFAULT_SIGN_SPEC.notes_en,
        notes_hi: DEFAULT_SIGN_SPEC.notes_hi,
      },
    },
    item
  );
}
