# GEO / AI Search Readiness Analysis — `formwaala.com`

**Date:** `2026-12-31`  
**Framing:** Per Google's AI Optimization Guide, optimizing for generative AI search is optimizing for the search experience (**SEO fundamentals**).  
**Heuristic Checklist Score:** **78 / 100** *(prioritization heuristic, NOT a predicted citation rate)*

---

## 1. Platform Breakdown *(No third-party AI visibility API configured — qualitative only)*
- **Google AI Overviews / AI Mode:** Not measured (no DataForSEO/SE Ranking API). Strong technical base (`923` SSR static pages, valid JSON-LD, `301` from `.pages.dev`), main gap is **off-site brand authority** & entity disambiguation vs `formwalaa.in`.
- **ChatGPT Search:** Not measured. `OAI-SearchBot` allowed via `robots.txt`; entity mentions on Wikipedia/Reddit/YouTube not yet established.
- **Perplexity:** Not measured. `PerplexityBot` allowed via `robots.txt`; needs community mentions (Reddit/YouTube) for stronger citation likelihood.
- **Microsoft Copilot / Bing:** **IndexNow live (`918` URLs submitted HTTP `200`)** + Bing Webmaster meta verification tag deployed.

---

## 2. AI Crawler Access Status (`robots.txt`: `User-agent: *`, `Allow: /`)
Reported **separately** by exact capability:

| Bot | Purpose / Capability | Status |
|---|---|---|
| `Googlebot` | Google Search, AI Overviews & AI Mode eligibility | ✅ Allowed |
| `OAI-SearchBot` | ChatGPT Search citability | ✅ Allowed |
| `Claude-SearchBot` | Claude search citability | ✅ Allowed |
| `PerplexityBot` | Perplexity AI search | ✅ Allowed |
| `Applebot` | Siri, Spotlight & Safari search | ✅ Allowed |
| `GPTBot` | OpenAI **model training only** | ✅ Allowed (no restriction) |
| `ClaudeBot` | Anthropic **model training only** | ✅ Allowed (no restriction) |
| `Google-Extended` | Gemini/Vertex **training & grounding only** (NOT Search/AIO) | ✅ Allowed (no restriction) |
| `CCBot` | Common Crawl **training data** | ✅ Allowed (no restriction) |
| `Applebot-Extended` | Apple Intelligence **training opt-out signal** | ✅ Allowed (no restriction) |

---

## 3. `/llms.txt` Status
- **Status:** ✅ Live (`HTTP 200`, `text/plain; charset=utf-8`, `2,422 bytes`).
- **Google Search note:** Assigned **zero ranking/citation weight** — Google states `llms.txt` is not needed for Google Search. Kept solely as clean discovery hygiene for non-Google tools.

---

## 4. Heuristic Category Breakdown
| Criterion | Weight | Rating | Evidence |
|---|---:|---|---|
| **Citability** | 25% | Good | Concise tables, direct specs (`KB`/px), FAQs, and official `.gov.in` links across `/blog/`, `/compare/`, and 45 enriched flagship pages. |
| **Structural Readability** | 20% | Strong | Clean `H1 → H2 → H3`, zero heading skips, responsive data tables, `<details>` FAQs, M3 visual cards. |
| **Multi-Modal / Interactive** | 15% | Strong | **30 working on-device interactive tools** alongside guides & specs. |
| **Authority & Brand Signals** | 20% | Weak (Biggest Gap) | No Wikipedia/YouTube/Reddit footprint yet; `Organization.sameAs` only lists GitHub; search results still blend `formwaala.com` with `formwalaa.in`. |
| **Technical Accessibility** | 20% | Excellent | 100% SSR static HTML (`923` pages), `923/923` valid JSON-LD, real `404.html`, `301` from `.pages.dev`, `bundle.min.css` (`59.3 KB`), `0` broken links. |

---

## 5. Top 5 Highest-Impact Actions
1. **Build real off-site brand mentions** (YouTube tutorials linking to FormWaala presets, helpful Reddit/Quora answers, Product Hunt/AlternativeTo listings) — separates `formwaala.com` from `formwalaa.in`.
2. **Expand `Organization.sameAs`** with verified official social/channel URLs once created.
3. **Verify `formwaala.com` in Google Search Console** and monitor the **Generative AI performance report** *(impressions-only view of AI Overviews + AI Mode)*.
4. **Keep high-traffic pages freshly verified** as exam notifications, subsidies, and dates change (updated dates already shown).
5. **Continue expanding unique structured tables** in `src/data/deep-details.json` for top state schemes & exams.
