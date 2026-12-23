import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_FILE = path.join(__dirname, '..', 'public', 'ccfddl-snapshot.json');

/** Convert ccfddl timezone strings ('AoE', 'UTC-12', 'UTC+8', 'UTC', etc.) + 'YYYY-MM-DD HH:mm:ss' to ISO UTC */
export function parseCcfddlDeadlineToIso(deadlineStr, tzStr) {
  if (!deadlineStr || deadlineStr === 'TBD') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})$/.exec(deadlineStr.trim());
  if (!m) return null;

  let offsetHours = -12; // default AoE
  const tz = (tzStr || 'AoE').trim().toUpperCase();
  const NAMED_TZ = {
    AOE: -12,
    UTC: 0,
    GMT: 0,
    PT: -8,
    PST: -8,
    PDT: -7,
    ET: -5,
    EST: -5,
    EDT: -4,
    CT: -6,
    CST: 8,
    CET: 1,
    CEST: 2,
    JST: 9,
  };
  if (tz in NAMED_TZ) {
    offsetHours = NAMED_TZ[tz];
  } else {
    const tzm = /^UTC([+-]\d{1,2})(?::?(\d{2}))?$/.exec(tz);
    if (tzm) {
      const sign = tzm[1].startsWith('-') ? -1 : 1;
      const hrs = Math.abs(parseInt(tzm[1], 10));
      const mins = tzm[2] ? parseInt(tzm[2], 10) / 60 : 0;
      offsetHours = sign * (hrs + mins);
    }
  }

  const utcMs =
    Date.UTC(
      Number(m[1]),
      Number(m[2]) - 1,
      Number(m[3]),
      Number(m[4]),
      Number(m[5]),
      Number(m[6]),
    ) -
    offsetHours * 3600 * 1000;

  return new Date(utcMs).toISOString();
}

/** Extract all `rows.push({...})` conference records from https://ccfddl.top/ HTML */
export function parseCcfddlHtml(html) {
  const records = [];
  const pushRegex = /rows\.push\(\{([\s\S]*?)\}\)/g;
  let match;

  const pickField = (body, key) => {
    const re = new RegExp(`['"]${key}['"]\\s*:\\s*(['"])([\\s\\S]*?)\\1`);
    const fm = re.exec(body);
    return fm ? fm[2].trim() : '';
  };

  while ((match = pushRegex.exec(html)) !== null) {
    const body = match[1];
    const shortName = pickField(body, 'shortName');
    if (!shortName) continue;

    const deadline = pickField(body, 'deadline');
    const timezone = pickField(body, 'timezone') || 'AoE';
    const deadlineIso = parseCcfddlDeadlineToIso(deadline, timezone);

    records.push({
      shortName,
      type: pickField(body, 'type'),
      ccfRank: pickField(body, 'ccfRank'),
      year: pickField(body, 'year'),
      deadline,
      timezone,
      deadlineIso,
      acceptRate: pickField(body, 'accept_rate'),
      date: pickField(body, 'date'),
      place: pickField(body, 'place'),
      link: pickField(body, 'link'),
    });
  }

  return records;
}

async function main() {
  console.log('Fetching live CCF conference deadlines from https://ccfddl.top/ ...');
  const res = await fetch('https://ccfddl.top/', {
    headers: { 'User-Agent': 'Accept-Temple-CCFDDL-Sync/1.0 (+https://ccfddl.top/)' },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from https://ccfddl.top/`);
  }
  const html = await res.text();
  const conferences = parseCcfddlHtml(html);
  if (conferences.length === 0) {
    throw new Error('Parsed 0 conferences from https://ccfddl.top/');
  }

  const payload = {
    source: 'https://ccfddl.top/',
    upstreamRepo: 'https://github.com/ccfddl/ccf-deadlines',
    syncedAt: new Date().toISOString(),
    count: conferences.length,
    conferences,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`Synced ${conferences.length} conferences to ${OUT_FILE}`);
  console.log(
    'Sample shortNames:',
    conferences
      .slice(0, 35)
      .map((c) => c.shortName)
      .join(', '),
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch((err) => {
    console.error('[sync-ccfddl] Warning:', err.message);
    process.exitCode = 1;
  });
}
