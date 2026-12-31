import type { Env } from '../../worker/src/types';

export interface ToolMeta {
  id: string;
  cat: 'jobs' | 'students' | 'shopkeepers';
  en: { title: string; desc: string };
  hi: { title: string; desc: string };
}

export const TOOLS_META: ToolMeta[] = [
  // Job Seekers (10)
  {
    id: 'photo-resizer-200kb',
    cat: 'jobs',
    en: { title: 'Photo Resizer 200KB / 50KB', desc: 'Exact KB compression slider with Indian exam presets (20/50/100/200KB) for SSC, UPSC, Railway & PAN.' },
    hi: { title: 'फोटो रिसाइज़र 200KB / 50KB', desc: 'SSC, UPSC, रेलवे और PAN के लिए सटीक KB साइज में फोटो कंप्रेस करें।' },
  },
  {
    id: 'passport-photo-maker',
    cat: 'jobs',
    en: { title: 'Passport Photo Maker', desc: 'Auto 35×45mm crop into 4, 6 or 8 copies on a 4×6 printable sheet right in your browser.' },
    hi: { title: 'पासपोर्ट फोटो मेकर', desc: '35×45mm ऑटो क्रॉप के साथ 4×6 शीट पर 4, 6 या 8 फोटो बनाएं।' },
  },
  {
    id: 'signature-resizer',
    cat: 'jobs',
    en: { title: 'Signature Resizer (10–20KB)', desc: 'Dedicated 10KB–20KB signature compressor with exam ratio presets for SSC, Bank & Railway forms.' },
    hi: { title: 'हस्ताक्षर रिसाइज़र (10–20KB)', desc: 'SSC, बैंक और रेलवे के लिए 10KB–20KB हस्ताक्षर तुरंत तैयार करें।' },
  },
  {
    id: 'pdf-scanner',
    cat: 'jobs',
    en: { title: 'PDF Scanner', desc: 'Turn photos into crisp B&W or High-Contrast scanned PDF pages privately on your device.' },
    hi: { title: 'PDF स्कैनर (मैजिक फ़िल्टर)', desc: 'फोटो से B&W या हाई-कंट्रास्ट स्कैन करें और PDF डाउनलोड करें।' },
  },
  {
    id: 'pdf-merge',
    cat: 'jobs',
    en: { title: 'PDF Merge', desc: 'Combine multiple PDF files into one with easy reordering — 100% client-side, zero uploads.' },
    hi: { title: 'PDF मर्ज (जोड़ें)', desc: 'कई PDF फाइलों को क्रम में लगाकर एक PDF बनाएं।' },
  },
  {
    id: 'pdf-split',
    cat: 'jobs',
    en: { title: 'PDF Split', desc: 'Extract specific page ranges or split every page from a PDF locally in seconds.' },
    hi: { title: 'PDF स्प्लिट (पेज निकालें)', desc: 'PDF से चुने हुए पेज निकालें या सभी पेज अलग करें।' },
  },
  {
    id: 'pdf-compressor',
    cat: 'jobs',
    en: { title: 'PDF Compressor', desc: 'Reduce PDF file size locally to meet Indian government exam portal upload limits.' },
    hi: { title: 'PDF कंप्रेसर', desc: 'सरकारी पोर्टल लिमिट के लिए PDF का साइज कम करें।' },
  },
  {
    id: 'pdf-password',
    cat: 'jobs',
    en: { title: 'PDF Password Protect', desc: 'Add local password encryption to sensitive PDF documents without uploading them.' },
    hi: { title: 'PDF पासवर्ड लॉक', desc: 'अपने दस्तावेज़ PDF पर सुरक्षित पासवर्ड लॉक लगाएं।' },
  },
  {
    id: 'pdf-to-image',
    cat: 'jobs',
    en: { title: 'PDF to Image / Image to PDF', desc: 'Bidirectional batch converter between JPG/PNG images and PDF documents.' },
    hi: { title: 'PDF ↔ इमेज कन्वर्टर', desc: 'PDF से JPG/PNG निकालें या फोटो से PDF बनाएं।' },
  },
  {
    id: 'metadata-remover',
    cat: 'jobs',
    en: { title: 'Metadata Remover', desc: 'Strip EXIF, GPS location & camera tags from images privately before sharing or uploading.' },
    hi: { title: 'मेटाडेटा / EXIF रिमूवर', desc: 'फोटो से GPS लोकेशन और डिवाइस की जानकारी हटाएं।' },
  },

  // Students (10)
  {
    id: 'assignment-pdf-maker',
    cat: 'students',
    en: { title: 'Assignment PDF Maker', desc: 'Turn multi-page notebook photos into a formatted PDF with a clean A4 cover page.' },
    hi: { title: 'असाइनमेंट PDF मेकर', desc: 'A4 कवर पेज के साथ नोटबुक फोटो से मल्टी-पेज PDF बनाएं।' },
  },
  {
    id: 'notes-ocr',
    cat: 'students',
    en: { title: 'Notes to Text (OCR HI + EN)', desc: 'Extract editable Hindi & English text from notes and photos using on-device OCR.' },
    hi: { title: 'नोट्स टू टेक्स्ट (OCR HI+EN)', desc: 'फोटो या नोट्स से संपादन योग्य हिंदी/अंग्रेज़ी टेक्स्ट निकालें।' },
  },
  {
    id: 'video-compressor',
    cat: 'students',
    en: { title: 'Video Compressor', desc: 'Client-side video compression for WhatsApp sharing and portal upload limits.' },
    hi: { title: 'वीडियो कंप्रेसर', desc: 'WhatsApp और पोर्टल के लिए वीडियो का साइज कम करें।' },
  },
  {
    id: 'audio-to-text',
    cat: 'students',
    en: { title: 'Audio to Text Dictation', desc: 'Live speech-to-text dictation in Hindi & English directly in your browser.' },
    hi: { title: 'ऑडियो / वॉइस टू टेक्स्ट', desc: 'बोलकर हिंदी और अंग्रेज़ी में तुरंत नोट्स टाइप करें।' },
  },
  {
    id: 'resume-maker',
    cat: 'students',
    en: { title: 'Resume Maker (5 Templates)', desc: '3-step builder for clean, ATS-friendly PDF resumes with 5 built-in templates.' },
    hi: { title: 'रिज्यूमे मेकर (5 टेम्पलेट्स)', desc: '3 स्टेप में ATS-फ्रेंडली प्रोफेशनल PDF रिज्यूमे बनाएं।' },
  },
  {
    id: 'background-remover',
    cat: 'students',
    en: { title: 'Background Remover', desc: 'Remove image backgrounds with transparent, white, or passport blue options.' },
    hi: { title: 'बैकग्राउंड रिमूवर', desc: 'एक टैप में ट्रांसपेरेंट, सफेद या नीला बैकग्राउंड सेट करें।' },
  },
  {
    id: 'hindi-ocr',
    cat: 'students',
    en: { title: 'Image to Text (Hindi OCR)', desc: 'Dedicated Devanagari Hindi & English text extraction with copy and .txt export.' },
    hi: { title: 'इमेज टू टेक्स्ट (हिंदी OCR)', desc: 'देवनागरी हिंदी फोटो से टेक्स्ट कॉपी और .txt में सेव करें।' },
  },
  {
    id: 'pdf-watermark',
    cat: 'students',
    en: { title: 'PDF Watermark Adder', desc: 'Stamp custom text watermarks across every page of your PDF locally.' },
    hi: { title: 'PDF वॉटरमार्क एडर', desc: 'PDF के हर पेज पर कस्टम नाम या गोपनीय वॉटरमार्क लगाएं।' },
  },
  {
    id: 'file-converter',
    cat: 'students',
    en: { title: 'File Converter', desc: 'Instant JPG, PNG, WEBP & PDF format conversion with zero server uploads.' },
    hi: { title: 'फाइल कन्वर्टर (JPG/PNG/WEBP/PDF)', desc: 'किसी भी इमेज को तुरंत JPG, PNG, WEBP या PDF में बदलें।' },
  },
  {
    id: 'qr-scanner',
    cat: 'students',
    en: { title: 'QR Scanner', desc: 'Fast camera & image QR code reader right in your browser.' },
    hi: { title: 'QR / बारकोड स्कैनर', desc: 'इमेज या कैमरे से किसी भी QR कोड को तुरंत स्कैन करें।' },
  },

  // Shopkeepers (10)
  {
    id: 'upi-qr-maker',
    cat: 'shopkeepers',
    en: { title: 'UPI QR Maker', desc: 'Printable Scan & Pay UPI standee plus URL, Text & Wi-Fi QR code generator.' },
    hi: { title: 'UPI QR मेकर (Scan & Pay)', desc: 'दुकान के लिए प्रिंटेबल UPI QR कार्ड, URL, टेक्स्ट और Wi-Fi।' },
  },
  {
    id: 'invoice-maker',
    cat: 'shopkeepers',
    en: { title: 'GST Invoice Maker', desc: 'Itemized 0%, 5%, 12%, 18% GST tax invoice generator with PDF export & Print.' },
    hi: { title: 'GST इनवॉइस मेकर', desc: '0%, 5%, 12%, 18% GST के साथ तुरंत PDF बिल और प्रिंट निकालें।' },
  },
  {
    id: 'cash-bill-maker',
    cat: 'shopkeepers',
    en: { title: 'Cash Bill / Receipt Maker', desc: 'Simple non-GST cash receipt & HRA rent receipt generator with instant PDF.' },
    hi: { title: 'कैश बिल / रेंट रसीद मेकर', desc: 'सादा कच्चा/पक्का बिल और किराया रसीद (Rent Receipt) बनाएं।' },
  },
  {
    id: 'poster-maker',
    cat: 'shopkeepers',
    en: { title: 'Poster Maker (20 Templates)', desc: '1080×1080 HD sale, festival, coaching & shop offer posters with 20 templates.' },
    hi: { title: 'पोस्टर मेकर (20 टेम्पलेट्स)', desc: 'सेल, त्योहार और कोचिंग के लिए 1080×1080 HD पोस्टर।' },
  },
  {
    id: 'visiting-card-maker',
    cat: 'shopkeepers',
    en: { title: 'Visiting Card Maker (10 Templates)', desc: 'Ready-to-print digital & physical business card maker with 10 templates.' },
    hi: { title: 'विजिटिंग कार्ड मेकर (10 टेम्पलेट्स)', desc: 'डिजिटल और प्रिंट के लिए प्रोफेशनल बिजनेस कार्ड बनाएं।' },
  },
  {
    id: 'visiting-card-scanner',
    cat: 'shopkeepers',
    en: { title: 'Visiting Card Scanner', desc: 'Extract Name, Phone & Email from business cards via OCR and save as .vcf vCard.' },
    hi: { title: 'विजिटिंग कार्ड स्कैनर', desc: 'कार्ड की फोटो से नाम, नंबर निकालकर vCard (.vcf) सेव करें।' },
  },
  {
    id: 'price-list-maker',
    cat: 'shopkeepers',
    en: { title: 'Price List Maker', desc: 'Clean shop menu & rate card builder exportable as WhatsApp-ready PNG or PDF.' },
    hi: { title: 'प्राइस लिस्ट / मेनू मेकर', desc: 'दुकान का रेट कार्ड बनाएं और WhatsApp-रेडी PNG/PDF निकालें।' },
  },
  {
    id: 'barcode-generator',
    cat: 'shopkeepers',
    en: { title: 'Barcode Generator', desc: 'Code128 & EAN-13 product barcode and printable label sheet generator.' },
    hi: { title: 'बारकोड जनरेटर', desc: 'प्रोडक्ट्स के लिए Code128 / EAN-13 बारकोड शीट डाउनलोड करें।' },
  },
  {
    id: 'logo-bg-remover',
    cat: 'shopkeepers',
    en: { title: 'Logo Background Remover', desc: 'Clean transparent PNG cutout for shop logos, stamps & signatures.' },
    hi: { title: 'लोगो बैकग्राउंड रिमूवर', desc: 'दुकान के लोगो का सफेद बैकग्राउंड हटाकर ट्रांसपेरेंट PNG बनाएं।' },
  },
  {
    id: 'whatsapp-dp-resizer',
    cat: 'shopkeepers',
    en: { title: 'WhatsApp DP / Status Resizer', desc: 'Exact DP 1:1, Status 9:16 & Post 4:5 resizer and compressor for WhatsApp.' },
    hi: { title: 'WhatsApp DP / स्टेटस रिसाइज़र', desc: 'DP (1:1) और स्टेटस (9:16) के लिए परफेक्ट साइज और कंप्रेस।' },
  },
];

export const TOOLS_META_MAP = new Map<string, ToolMeta>(TOOLS_META.map(t => [t.id, t]));

const CAT_LABEL = {
  jobs: { en: 'Job Seekers', hi: 'नौकरी' },
  students: { en: 'Students', hi: 'छात्र' },
  shopkeepers: { en: 'Shopkeepers', hi: 'दुकानदार' },
};

function escAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildToolJsonLd(tool: ToolMeta, lang: 'en' | 'hi', siteUrl: string): string {
  const isHi = lang === 'hi';
  const copy = tool[lang];
  const url = isHi ? `${siteUrl}/hi/${tool.id}/` : `${siteUrl}/${tool.id}/`;
  const homeUrl = `${siteUrl}/`;
  const catUrl = `${siteUrl}/?cat=${tool.cat}`;

  const faqs = isHi
    ? [
        { q: `क्या ${tool.hi.title} बिल्कुल सुरक्षित है?`, a: 'हाँ। यह टूल 100% आपके ब्राउज़र में चलता है और कोई भी फाइल सर्वर पर अपलोड नहीं होती।' },
        { q: 'क्या इसके लिए लॉगिन या साइन-अप जरूरी है?', a: 'नहीं। आप बिना अकाउंट बनाए तुरंत इस्तेमाल और डाउनलोड कर सकते हैं।' },
        { q: 'क्या यह मोबाइल फोन पर काम करता है?', a: 'हाँ, FormWaala सभी Android फोन, टैबलेट और डेस्कटॉप ब्राउज़र के लिए बनाया गया है।' },
        { q: 'क्या मैं हिंदी और अंग्रेज़ी दोनों में उपयोग कर सकता हूँ?', a: 'हाँ, ऊपर दिए गए भाषा बटन से एक टैप में हिंदी और अंग्रेज़ी बदलें।' },
      ]
    : [
        { q: `Is ${tool.en.title} private and safe?`, a: 'Yes. Processing happens 100% inside your browser; your files are never uploaded to any server.' },
        { q: 'Do I need to create an account?', a: 'No login or signup is required. Open the tool and download instantly.' },
        { q: 'Does it work on mobile phones?', a: 'Yes. FormWaala is designed for fast 3-step use on Android phones, tablets, and desktops.' },
        { q: 'Can I switch between Hindi and English?', a: 'Yes, use the top language toggle to switch between English and Hindi anytime.' },
      ];

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: `${copy.title} — FormWaala`,
        url,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Web, Android',
        inLanguage: isHi ? 'hi-IN' : 'en-IN',
        description: copy.desc,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'FormWaala', item: homeUrl },
          { '@type': 'ListItem', position: 2, name: CAT_LABEL[tool.cat][lang], item: catUrl },
          { '@type': 'ListItem', position: 3, name: copy.title, item: url },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map(f => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
    ],
  };

  return JSON.stringify(graph).replace(/</g, '\\u003c');
}

export async function renderToolSsrResponse(
  context: EventContext<Env, string, unknown>,
  slug: string,
  lang: 'en' | 'hi'
): Promise<Response> {
  const tool = TOOLS_META_MAP.get(slug);
  if (!tool) return context.next();

  const { env, request } = context;
  const siteUrl = (env.SITE_URL || 'https://formwaala.pages.dev').replace(/\/+$/, '');
  const enUrl = `${siteUrl}/${tool.id}/`;
  const hiUrl = `${siteUrl}/hi/${tool.id}/`;
  const canonical = lang === 'hi' ? hiUrl : enUrl;
  const copy = tool[lang];
  const fullTitle =
    lang === 'hi'
      ? `${copy.title} — फ्री ऑनलाइन टूल (बिना लॉगिन) | FormWaala`
      : `${copy.title} — Free On-Device Tool | FormWaala`;

  const assetRes = env.ASSETS
    ? await env.ASSETS.fetch(new URL('/', request.url))
    : await fetch(new URL('/', request.url));

  if (!assetRes.ok) return context.next();

  const jsonLd = buildToolJsonLd(tool, lang, siteUrl);

  const transformed = new HTMLRewriter()
    .on('html', {
      element(el) {
        el.setAttribute('lang', lang);
      },
    })
    .on('title', {
      element(el) {
        el.setInnerContent(fullTitle);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute('content', copy.desc);
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute('href', canonical);
      },
    })
    .on('link[hreflang="en-IN"]', {
      element(el) {
        el.setAttribute('href', enUrl);
      },
    })
    .on('link[hreflang="hi-IN"]', {
      element(el) {
        el.setAttribute('href', hiUrl);
      },
    })
    .on('link[hreflang="x-default"]', {
      element(el) {
        el.setAttribute('href', enUrl);
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute('content', fullTitle);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute('content', copy.desc);
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute('content', canonical);
      },
    })
    .on('meta[property="og:locale"]', {
      element(el) {
        el.setAttribute('content', lang === 'hi' ? 'hi_IN' : 'en_IN');
      },
    })
    .on('meta[property="og:locale:alternate"]', {
      element(el) {
        el.setAttribute('content', lang === 'hi' ? 'en_IN' : 'hi_IN');
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute('content', fullTitle);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute('content', copy.desc);
      },
    })
    .on('script[type="application/ld+json"]', {
      element(el) {
        el.setInnerContent(jsonLd, { html: true });
      },
    })
    .on('body', {
      element(el) {
        el.setAttribute('data-initial-tool', tool.id);
        el.setAttribute('data-initial-lang', lang);
      },
    })
    .on('#view-home', {
      element(el) {
        const cls = el.getAttribute('class') || '';
        if (!cls.includes('hidden')) el.setAttribute('class', `hidden ${cls}`.trim());
      },
    })
    .on('#view-tool', {
      element(el) {
        const cls = (el.getAttribute('class') || '').replace(/\bhidden\b/g, '').replace(/\s+/g, ' ').trim();
        el.setAttribute('class', cls);
      },
    })
    .on('#active-tool-title', {
      element(el) {
        el.setInnerContent(copy.title);
      },
    })
    .on('#active-tool-desc', {
      element(el) {
        el.setInnerContent(copy.desc);
      },
    })
    .on('#active-tool-url', {
      element(el) {
        el.setInnerContent(`formwaala.pages.dev/${lang === 'hi' ? 'hi/' : ''}${escAttr(tool.id)}/`);
      },
    })
    .transform(assetRes);

  const headers = new Headers(transformed.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  headers.delete('Content-Length');

  return new Response(transformed.body, {
    status: 200,
    headers,
  });
}
