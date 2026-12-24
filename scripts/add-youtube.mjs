#!/usr/bin/env node
/**
 * YouTube link -> one entry in videos.json.
 *
 *   npm run add-video -- "URL" --title="또유의 첫 오월드 동물원 구경" --desc="오월드에 처음 가서 동물들을 보고 왔어요."
 *
 * Fills in by itself: original title, date (from the title), length.
 * --title is the YouTube title tidied up; --desc is one or two sentences inferred from that title.
 * The script cannot write them, so whoever runs it must pass both. Without --desc it warns.
 * Writing rules for --title and --desc: README.md, "제목과 설명 쓰는 법".
 */
import { readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const VIDEOS_PATH = join(dirname(fileURLToPath(import.meta.url)), "..", "videos.json");

const HELP = `
npm run add-video -- "<유튜브 링크>" [옵션]

  --title="..."      유튜브 제목을 다듬은 제목 (없으면 날짜만 뺌)
  --desc="..."       제목을 보고 쓴 내용 한두 문장
  --date=YYYY-MM-DD  찍은 날 (없으면 유튜브 제목의 날짜 -> 올린 날)
  --wedding          '웨딩' 메뉴에만 보이게
  --update           이미 있는 영상 고치기 (새로 적은 것만 바뀜)
`;

/** Words that say nothing about the video. Only warns; the person decides. */
const EMPTY_WORDS = /기록|순간|추억|풍경|분위기|담은|담아|소중한|특별한|행복한|함께한|!|❤|…/g;

function videoIdOf(input) {
  const s = String(input || "").trim();
  const m = /(?:youtu\.be\/|\/shorts\/|\/embed\/|\/live\/|[?&]v=)([\w-]{11})/.exec(s);
  return m ? m[1] : /^[\w-]{11}$/.test(s) ? s : null;
}

const pad = (n) => String(n).padStart(2, "0");
function iso(y, m, d) {
  const t = new Date(Date.UTC(+y, m - 1, +d));
  const ok = t.getUTCFullYear() === +y && t.getUTCMonth() === m - 1 && t.getUTCDate() === +d;
  return ok ? `${y}-${pad(m)}-${pad(d)}` : null;
}

/**
 * Splits "2026.03.12~03.13 청주 호캉스" into its date, date range and the rest.
 * Also reads 2026. 3. 12. / 2026-03-12 / 2026년 3월 12일 / 20260312 / 20260312~0313.
 */
export function splitTitle(raw) {
  const s = String(raw || "").normalize("NFC").trim();
  const full =
    /^(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})(?!\d)\s*[.일]?(?:\s*[~～]\s*(?:(\d{4})\s*[.\-/년]\s*)?(\d{1,2})\s*[.\-/월]\s*(\d{1,2})(?!\d)\s*[.일]?)?/.exec(s) ||
    /^(\d{4})(\d{2})(\d{2})(?!\d)(?:\s*[~～]\s*(\d{4})?(\d{2})(\d{2})(?!\d))?/.exec(s);
  const date = full && iso(full[1], full[2], full[3]);
  if (!date) return { date: null, dateDisplay: "", title: s };
  let dateDisplay = date.replaceAll("-", ".");
  const end = full[5] && iso(full[4] || full[1], full[5], full[6]);
  if (end) dateDisplay += ` ~ ${full[4] ? end.replaceAll("-", ".") : end.slice(5).replace("-", ".")}`;
  return { date, dateDisplay, title: s.slice(full[0].length).trim() || s };
}

async function fetchTitle(id) {
  const u = new URL("https://www.youtube.com/oembed");
  u.searchParams.set("url", `https://www.youtube.com/watch?v=${id}`);
  u.searchParams.set("format", "json");
  const r = await fetch(u);
  if (!r.ok) throw new Error(`유튜브에서 제목을 못 가져왔어요 (${r.status}). 비공개나 삭제된 영상인지 확인해 주세요.`);
  return r.json();
}

/** Length and upload day come from the watch page. Both are optional extras. */
async function fetchExtras(id) {
  try {
    const r = await fetch(`https://www.youtube.com/watch?v=${id}`, { signal: AbortSignal.timeout(15000) });
    const html = await r.text();
    return {
      duration: Number(/"lengthSeconds":"(\d+)"/.exec(html)?.[1]) || 0,
      uploaded: /"(?:uploadDate|publishDate)":"(\d{4}-\d{2}-\d{2})/.exec(html)?.[1] || null,
    };
  } catch {
    return { duration: 0, uploaded: null };
  }
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function option(argv, name) {
  const a = argv.find((x) => x.startsWith(`--${name}=`));
  return a === undefined ? null : a.slice(name.length + 3).normalize("NFC").trim();
}

async function main() {
  const argv = process.argv.slice(2);
  if (!argv.length || argv.includes("--help") || argv.includes("-h")) {
    console.log(HELP);
    process.exit(argv.length ? 0 : 1);
  }
  const known = /^--(title=|desc=|date=|wedding$|update$)/;
  const bad = argv.find((a) => a.startsWith("--") && !known.test(a));
  if (bad) throw new Error(`모르는 옵션이에요: ${bad}\n${HELP}`);

  const id = videoIdOf(argv.find((a) => !a.startsWith("--")));
  if (!id) throw new Error("유튜브 링크를 찾지 못했어요.");

  const dateArg = option(argv, "date");
  if (dateArg !== null && !(/^\d{4}-\d{2}-\d{2}$/.test(dateArg) && iso(...dateArg.split("-")))) {
    throw new Error(`날짜는 2026-11-28 처럼 써 주세요: ${dateArg}`);
  }

  const data = JSON.parse(readFileSync(VIDEOS_PATH, "utf8"));
  if (!Array.isArray(data.videos)) throw new Error("videos.json 에 videos 목록이 없어요.");
  const at = data.videos.findIndex((v) => v.videoId === id);
  const update = argv.includes("--update");
  if (at >= 0 && !update) throw new Error(`이미 있는 영상이에요: ${id}\n고치려면 끝에 --update 를 붙여 주세요.`);
  const old = at >= 0 ? data.videos[at] : null;

  const [meta, extras] = await Promise.all([fetchTitle(id), fetchExtras(id)]);
  const parsed = splitTitle(meta.title);
  const date = dateArg || old?.date || parsed.date || extras.uploaded || today();
  const fromTitle = !dateArg && parsed.date && String(date).startsWith(parsed.date);

  const v = {
    id: old?.id || `yt-${id}`,
    videoId: id,
    title: parsed.title || old?.title || "",
    displayTitle: option(argv, "title") || old?.displayTitle || parsed.title,
    description: option(argv, "desc") ?? old?.description ?? "",
    date,
    note: old?.note || (meta.author_name ? `채널: ${meta.author_name}` : ""),
    dateDisplay: dateArg
      ? dateArg.replaceAll("-", ".")
      : old?.dateDisplay || (fromTitle ? parsed.dateDisplay : date.replaceAll("-", ".")),
  };
  if (extras.duration || old?.duration) v.duration = extras.duration || old.duration;
  if (argv.includes("--wedding")) Object.assign(v, { category: "결혼식", onlyWedding: true });
  else {
    if (old?.category) v.category = old.category;
    if (old?.onlyWedding !== undefined) v.onlyWedding = old.onlyWedding;
  }

  if (old) data.videos[at] = v;
  else data.videos.unshift(v);
  writeFileSync(VIDEOS_PATH, JSON.stringify(data, null, 2) + "\n", "utf8");

  console.log(`${old ? "고침" : "추가"}: ${v.displayTitle}`);
  console.log(`  설명: ${v.description || "(없음)"}`);
  console.log(`  날짜: ${v.dateDisplay}   길이: ${v.duration ? `${Math.floor(v.duration / 60)}분 ${v.duration % 60}초` : "모름"}`);
  const warn = [];
  if (!option(argv, "title") && !old) warn.push(`유튜브 제목을 그대로 썼어요. 어색하면 --update --title="..." 로 다듬어 주세요.`);
  if (!v.description) warn.push(`내용이 비어 있어요. 제목을 보고 --update --desc="..." 로 한두 문장 적어 주세요.`);
  if (!dateArg && !old && !parsed.date) warn.push(`유튜브 제목에 날짜가 없어서 ${date} 로 넣었어요. 찍은 날이 다르면 --update --date= 로 고쳐 주세요.`);
  const hits = [...new Set(`${v.displayTitle} ${v.description}`.match(EMPTY_WORDS) || [])];
  if (hits.length) warn.push(`안 쓰기로 한 표현이 있어요: ${hits.join(", ")}`);
  warn.forEach((w) => console.warn(`  ! ${w}`));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
