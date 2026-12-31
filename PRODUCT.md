# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Primary**: Indian job seekers preparing and submitting government/competitive exam forms (SSC, UPSC, Railway, Banking, PAN, Aadhaar) — often on mid-range or low-RAM Android phones, needing exact KB photo/signature resizes, passport sheets, and PDF tools in under 30 seconds.
- **Secondary**: Students (assignments, OCR notes in Hindi/English, dictation, resumes, background removal, file conversions, QR scanning) and local shopkeepers (UPI QR standees, GST invoices, cash/rent receipts, sale/festival posters, visiting cards, price lists, barcodes).

## Product Purpose
FormWaala gives Indian users 30 everyday form, document, PDF, and small-business utilities in one zero-login, bilingual (`en` default / `hi`) web app. Success means a visitor lands, picks a tool, completes their file in 3 simple steps (Upload → Configure/Preview → Download), and saves directly on-device without creating an account or uploading private documents.

## Positioning
100% client-side, zero-login processing in Hindi and English with Indian exam/form presets (e.g., 20/50/100/200KB photo limits, 10–20KB signatures, 35×45mm passport sheets, HRA rent receipts, GST slabs, UPI Scan & Pay standees) — files never leave the user's device.

## Operating Context
- High-urgency form-filling sessions on mobile data or slow networks where portal deadlines drive repeat usage.
- Static client-side web delivery (`https://formwaala.pages.dev/`) using deferred/lazy-loaded browser engines (`jspdf`, `qrcodejs`, `pdf-lib`, `pdf.js`, `tesseract.js`, `jsQR`, `JsBarcode`).
- Local browser persistence only (`localStorage`) for language, theme, recent exports history (last 20), plan state, tool switches, and feedback.
- Monetization model: Free tier with banner/interstitial ads and contextual affiliate slots + ₹29 / 7-day Exam Pass + ₹299/yr Annual Pro + rewarded ad HD/no-watermark unlock.

## Capabilities and Constraints
- 30 tools grouped evenly across 3 categories: Job Seekers (10), Students (10), Shopkeepers (10), each structured as a universal 3-step workspace with live preview, How-To guide, and 4 FAQs.
- Template packs built in: 20 poster templates (1080×1080), 10 visiting card templates, and 5 ATS-friendly resume templates.
- Client-only constraints: no server-side uploads, no user accounts, no auto-debit subscriptions; admin panel, push notifications, and plan activation currently run in local demo mode.
- Known repository gaps: `assets/styles.css` and `manifest.json` are referenced in `index.html` but missing from the workspace; copy in `index.html` / `assets/` still uses `FormWala` and `formwala.in` in places instead of `FormWaala` / `formwaala.pages.dev`.

## Brand Commitments
- **Canonical name**: FormWaala (binding — replaces `FormWala` in existing code/copy).
- **Canonical domain**: `https://formwaala.pages.dev/` (binding — replaces `formwala.in`).
- **Tagline**: 30 Tools • 1 Platform • 30 Seconds (Hindi default: `30 टूल्स • 1 प्लेटफॉर्म • 30 सेकंड`).
- **Languages**: Bilingual English (`en`, default) and Hindi (`hi`) with one-tap switching.
- **Default Theme**: Clean Light (`#F8FAFC` canvas, `#FFFFFF` cards, `#1D4ED8` civic blue accent) for maximum daylight readability.
- **Voice**: Direct, reassuring, practical, privacy-first; simple Indian-context phrasing in both Hindi and English.

## Evidence on Hand
- Functional source files: [index.html](file:///C:/Users/DELL/OneDrive/Documents/FormWaala%20WebApp/index.html), [assets/data.js](file:///C:/Users/DELL/OneDrive/Documents/FormWaala%20WebApp/assets/data.js), [assets/app.js](file:///C:/Users/DELL/OneDrive/Documents/FormWaala%20WebApp/assets/app.js), [assets/tools.js](file:///C:/Users/DELL/OneDrive/Documents/FormWaala%20WebApp/assets/tools.js).
- Demo analytics numbers in Admin modal (`48,920` total users, `6,412` DAU, `₹1,42,800` monthly rev) and sample feedback items are placeholders — do not treat or cite them as verified real metrics.
- No verified customer testimonials, press mentions, or icon/logo image assets exist in the repository yet.

## Product Principles
1. **Job Seekers first, fast to done**: Keep exam photo, signature, passport, and PDF workflows front-and-center and completable in 30 seconds.
2. **Privacy by architecture**: Process files 100% locally in the browser; never imply or require server uploads or login.
3. **Bilingual parity**: Treat Hindi and English as equal first-class experiences across navigation, tool controls, and errors.
4. **Resilient on constrained devices**: Minimize initial payload, lazy-load heavy engines on demand, and handle offline/slow CDN failures gracefully.
5. **Honest monetization**: Keep core tools usable for free while clearly separating ad-free Pro/Pass benefits, rewarded HD unlocks, and demo placeholders.

## Accessibility & Inclusion
- Must support Hindi (Devanagari) and English reading cleanly on mobile and desktop viewports.
- Core form-filling tasks require accessible labels, keyboard navigation, readable contrast in light and dark themes, and mobile-friendly touch targets (per findings in the saved audit).
