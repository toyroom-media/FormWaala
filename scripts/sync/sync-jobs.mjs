import {
  DATA_FILES,
  JOB_SOURCES,
  PIPELINE_LIMITS,
  SKIP_TITLE_PATTERN,
  TAG_RULES,
  QUALIFICATION_RULES,
  PRESET_AUTO_MAP,
  DEFAULT_PRESET_MATCH,
} from './config.mjs';
import {
  fetchWithRetry,
  parseRssItems,
  stripHtml,
  slugify,
  parseDateToIso,
  computeJobStatus,
  pickOfficialUrl,
  readJsonSafe,
  writeJsonAtomic,
  validateJob,
  todayIso,
} from './utils.mjs';

function classifyTag(text) {
  for (const rule of TAG_RULES) {
    if (rule.pattern.test(text)) return rule.tag;
  }
  return 'Latest';
}

function classifyQualification(text) {
  for (const rule of QUALIFICATION_RULES) {
    if (rule.pattern.test(text)) return rule.qual;
  }
  return 'Graduate';
}

function mapPresetAndExam(text) {
  for (const rule of PRESET_AUTO_MAP) {
    if (rule.pattern.test(text)) return rule;
  }
  return DEFAULT_PRESET_MATCH;
}

function extractVacancies(text) {
  const m = String(text ?? '').match(/\b(\d[\d,]{0,6})\s*(?:posts?|vacanc(?:y|ies)|seats?)\b/i);
  if (m) return m[1].replace(/,+$/, '');
  const m2 = String(text ?? '').match(/[-–]\s*(\d[\d,]{1,6})\s*$/);
  if (m2) return m2[1].replace(/,+$/, '');
  return 'Check notice';
}

function extractLastDate(candidate) {
  if (candidate.lastDate) return parseDateToIso(candidate.lastDate);
  const sources = [candidate.title || '', candidate.contentText || ''];
  for (const src of sources) {
    const labeled = src.match(
      /\b(?:last\s*date|closing\s*date|apply\s*(?:before|by|till))\s*[:\-–]?\s*(\d{1,2}[\/.-]\d{1,2}[\/.-]20\d{2}|\d{1,2}\s+[A-Za-z]{3,9}[.,]?\s+20\d{2}|20\d{2}-\d{2}-\d{2})/i
    );
    if (labeled) {
      const iso = parseDateToIso(labeled[1]);
      if (iso) return iso;
    }
  }
  return parseDateToIso(candidate.title || '') || null;
}

function extractBoard(title, fallbackBoard) {
  const clean = String(title ?? '').trim();
  const dashSplit = clean.split(/\s+[-–:|]\s+/);
  if (dashSplit.length >= 2 && dashSplit[0].length >= 2 && dashSplit[0].length <= 28) {
    return dashSplit[0].replace(/\b(recruitment|notification|jobs?|20\d{2})\b/gi, '').trim() || fallbackBoard;
  }
  const firstWords = clean.split(/\s+/).slice(0, 2).join(' ');
  return firstWords.length >= 2 && firstWords.length <= 24 ? firstWords : fallbackBoard;
}

function parseIndGovtJobsTable(html) {
  const rows = [];
  const rowRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let m;
  while ((m = rowRe.exec(String(html ?? ''))) !== null) {
    const tr = m[1];
    const cells = [];
    const tdRe = /<td\b[^>]*>([\s\S]*?)<\/td>/gi;
    let c;
    while ((c = tdRe.exec(tr)) !== null) {
      cells.push(c[1]);
    }
    if (cells.length < 3) continue;

    const firstCellHtml = cells[0];
    const title = stripHtml(firstCellHtml);
    const hrefMatch = firstCellHtml.match(/href\s*=\s*["'](https?:\/\/[^"']+)["']/i);
    const board = stripHtml(cells[1]);
    const lastDateRaw = stripHtml(cells[cells.length - 1]);
    const isoDate = parseDateToIso(lastDateRaw);

    if (!title || title.length < PIPELINE_LIMITS.minValidTitleLength || !isoDate) continue;
    rows.push({
      title,
      link: hrefMatch ? hrefMatch[1] : 'https://www.indgovtjobs.in/2015/10/Government-Jobs.html',
      board: board && board.length <= 32 ? board : '',
      lastDate: isoDate,
      contentText: `${title}. Board: ${board || 'Check official notice'}. Last date: ${isoDate}.`,
      officialLinks: [],
    });
  }
  return rows;
}

function buildJobRecord(candidate, validPresetSlugs, validExamSlugs, today) {
  const combinedText = `${candidate.title} ${candidate.contentText || ''}`;
  const cleanTitle = candidate.title.replace(/\s+/g, ' ').trim().slice(0, 110);
  const tag = classifyTag(combinedText);
  const qualification = classifyQualification(combinedText);
  const mapped = mapPresetAndExam(combinedText);

  const preset_slug = validPresetSlugs.has(mapped.preset_slug) ? mapped.preset_slug : 'ssc-gd-photo';
  const exam_slug = validExamSlugs.has(mapped.exam_slug) ? mapped.exam_slug : 'state-police-psc';
  const board = candidate.board || extractBoard(cleanTitle, mapped.board);
  const vacancies = extractVacancies(`${cleanTitle} ${candidate.contentText || ''}`);
  const lastDateIso = extractLastDate(candidate);
  const status = lastDateIso ? computeJobStatus(lastDateIso, 'open') : 'open';
  const official_url = pickOfficialUrl(candidate.officialLinks, mapped.fallbackUrl);

  const slug = slugify(cleanTitle, 64);
  const summaryEn = (
    candidate.contentText && candidate.contentText.length > 40
      ? candidate.contentText.slice(0, 165).replace(/\s+\S*$/, '') + '…'
      : `${board} recruitment notification. Verify eligibility, key dates, and apply only on the official portal.`
  ).trim();

  const tagHi = tag === 'Result' ? 'परिणाम अपडेट' : tag === 'Admit Card' ? 'एडमिट कार्ड अपडेट' : 'भर्ती सूचना';
  const qualHi = qualification === '10th' ? '10वीं पास' : qualification === '12th' ? '12वीं पास' : 'स्नातक';

  return {
    slug,
    title_en: cleanTitle,
    title_hi: `${board} — ${tagHi} (${cleanTitle.slice(0, 48)})`,
    summary_en: summaryEn,
    summary_hi: `${board} से संबंधित नवीनतम ${tagHi}। पात्रता, अंतिम तिथि व आधिकारिक पोर्टल की पुष्टि करें और ऑन-डिवाइस टूल से फोटो तैयार करें।`,
    board,
    tag,
    qualification,
    vacancies,
    status,
    fee_en: 'Verify in official notification',
    fee_hi: 'आधिकारिक सूचना में पुष्टि करें',
    dates: {
      start: candidate.pubDate ? parseDateToIso(candidate.pubDate) || 'See official notice' : 'See official notice',
      last: lastDateIso || 'Check official portal',
      exam: 'To be announced',
    },
    eligibility_en: `${qualification} / as specified in the official ${board} notification.`,
    eligibility_hi: `${qualHi} या आधिकारिक ${board} अधिसूचना के अनुसार।`,
    official_url,
    preset_slug,
    exam_slug,
    last_verified: today,
  };
}

export async function syncJobs({ dryRun = false } = {}) {
  const today = todayIso();
  const report = {
    pipeline: 'jobs',
    status: 'ok',
    sources_checked: 0,
    sources_failed: 0,
    fetched: 0,
    added: 0,
    updated: 0,
    closed: 0,
    skipped_invalid: 0,
    errors: [],
  };

  const existingJobs = readJsonSafe(DATA_FILES.jobs, []);
  const presets = readJsonSafe(DATA_FILES.presets, []);
  const exams = readJsonSafe(DATA_FILES.exams, []);
  const validPresetSlugs = new Set(presets.map(p => p.slug));
  const validExamSlugs = new Set(exams.map(e => e.slug));

  const jobsBySlug = new Map(existingJobs.map(j => [j.slug, { ...j }]));

  // 1. Refresh status of existing jobs (mark past deadlines as closed, never delete them)
  for (const job of jobsBySlug.values()) {
    const nextStatus = computeJobStatus(job.dates?.last, job.status);
    if (nextStatus !== job.status) {
      job.status = nextStatus;
      job.last_verified = today;
      report.updated++;
      if (nextStatus === 'closed') report.closed++;
    }
  }

  // 2. Fetch enabled external sources independently
  const candidates = [];
  for (const source of JOB_SOURCES) {
    if (!source.enabled) continue;
    report.sources_checked++;
    try {
      const res = await fetchWithRetry(source.url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const body = await res.text();
      const parsed =
        source.type === 'rss' ? parseRssItems(body) : parseIndGovtJobsTable(body);
      report.fetched += parsed.length;
      for (const item of parsed) {
        candidates.push({ ...item, sourceId: source.id });
      }
    } catch (err) {
      report.sources_failed++;
      report.errors.push(`${source.id}: ${err.message}`);
    }
  }

  // 3. Validate, deduplicate, and merge up to PIPELINE_LIMITS.maxNewJobsPerRun new items
  const existingTitlesLower = new Set(
    Array.from(jobsBySlug.values()).map(j => j.title_en.toLowerCase())
  );

  for (const cand of candidates) {
    if (report.added >= PIPELINE_LIMITS.maxNewJobsPerRun) break;
    if (jobsBySlug.size >= PIPELINE_LIMITS.maxTotalJobs) break;
    if (!cand.title || cand.title.length < PIPELINE_LIMITS.minValidTitleLength) continue;
    if (SKIP_TITLE_PATTERN.test(cand.title)) continue;
    if (existingTitlesLower.has(cand.title.toLowerCase())) continue;

    // Skip items whose deadline already passed before ingestion
    const candLastDate = extractLastDate(cand);
    if (candLastDate && computeJobStatus(candLastDate, 'open') === 'closed') continue;

    const record = buildJobRecord(cand, validPresetSlugs, validExamSlugs, today);
    if (jobsBySlug.has(record.slug)) continue;

    const validationErrors = validateJob(record);
    if (validationErrors.length > 0) {
      report.skipped_invalid++;
      continue;
    }

    jobsBySlug.set(record.slug, record);
    existingTitlesLower.add(record.title_en.toLowerCase());
    report.added++;
  }

  const finalJobs = Array.from(jobsBySlug.values());

  // Final safety validation pass before writing
  const badRecords = finalJobs.filter(j => validateJob(j).length > 0);
  if (badRecords.length > 0) {
    throw new Error(`Schema validation failed for ${badRecords.length} job record(s); aborting write`);
  }

  if (report.sources_failed === report.sources_checked && report.sources_checked > 0) {
    report.status = 'degraded';
  } else if (report.sources_failed > 0) {
    report.status = 'partial';
  }

  if (!dryRun && (report.added > 0 || report.updated > 0)) {
    writeJsonAtomic(DATA_FILES.jobs, finalJobs);
  }

  report.total = finalJobs.length;
  return report;
}
