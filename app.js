const $ = (sel, root = document) => root.querySelector(sel);
const THEME_KEY = "familySiteTheme";
const DAY = 86400000;

const state = { site: {}, videos: [], year: null, wedding: false, query: "", open: null };

function pageScroller() {
  const p = $("[data-page]");
  return p && getComputedStyle(p).overflowY === "auto" ? p : null;
}
const getScrollTop = () => pageScroller()?.scrollTop ?? scrollY;
function scrollPageTo(top, behavior) {
  const p = pageScroller();
  if (p) p.scrollTo({ top, behavior });
  else scrollTo({ top, behavior });
}
function scrollShelfToTop() {
  const p = pageScroller();
  const base = p ? p.getBoundingClientRect().top : 0;
  const y = $(".shelf").getBoundingClientRect().top - base + getScrollTop();
  if (getScrollTop() > y) scrollPageTo(y);
}

/* ---------- small helpers ---------- */

/** All text goes in through textContent, so titles can hold any character. */
function el(tag, cls, ...kids) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  n.append(...kids.filter((k) => k != null && k !== ""));
  return n;
}

/** Calendar parts of an ISO date. Avoids Date parsing, which would shift by time zone. */
function ymd(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
}
const dayNo = (p) => Date.UTC(p.y, p.m - 1, p.d) / DAY;

function todayParts() {
  const n = new Date();
  return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() };
}

const nameOf = (v) => v.displayTitle || v.title || "제목 없는 영상";
const searching = () => norm(state.query) !== "";
const isWedding = (v) => v.category === "결혼식" || v.category === "wedding";
const norm = (s) => String(s || "").normalize("NFC").trim().toLocaleLowerCase("ko-KR");

function dateText(v) {
  const p = ymd(v.date);
  if (!p) return v.dateDisplay || "";
  const start = `${p.y}년 ${p.m}월 ${p.d}일`;
  const end = /~\s*(?:(\d{4})\.)?(\d{1,2})\.(\d{1,2})\s*$/.exec(v.dateDisplay || "");
  if (!end) return start;
  const mo = +end[2];
  const year = end[1] && +end[1] !== p.y ? `${end[1]}년 ` : "";
  return `${start} ~ ${year}${year || mo !== p.m ? `${mo}월 ` : ""}${+end[3]}일`;
}

function lengthText(sec) {
  if (!(sec > 0)) return "";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = String(Math.floor(sec % 60)).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

/** Full months between birth and the filming day; null before birth or with no birthday set. */
function monthsOld(p) {
  const b = ymd(state.site.birthday);
  if (!b || !p || dayNo(p) < dayNo(b)) return null;
  return (p.y - b.y) * 12 + (p.m - b.m) - (p.d < b.d ? 1 : 0);
}

/** The mark printed on the tape measure beside a group of videos. */
function markFor(v) {
  const p = ymd(v.date);
  if (!p) return { key: "none", big: "?", small: "", label: "날짜 모름" };
  const story = state.wedding && !searching();
  const n = story ? null : monthsOld(p);
  // From the third birthday on, one mark per year of age: nobody says "120 months".
  if (n >= 36) {
    const age = Math.floor(n / 12);
    return { key: `y${age}`, big: String(age), small: "살", label: `또유 ${age}살` };
  }
  if (n != null) {
    return { key: `m${n}`, big: String(n), small: "개월", label: `또유 ${n}개월`, red: n === 12 };
  }
  const b = ymd(state.site.birthday);
  const before = b ? dayNo(b) - dayNo(p) : -1;
  if (!story && before > 0 && before <= 280) {
    return { key: "belly", big: "뱃속", small: "", label: "또유가 뱃속에 있을 때", word: true };
  }
  return { key: `${p.y}-${p.m}`, big: `${p.m}월`, small: `${p.y}년`, label: `${p.y}년 ${p.m}월`, word: true };
}

/* ---------- one video ---------- */

function thumb(v, sizes) {
  const base = `https://i.ytimg.com/vi/${encodeURIComponent(v.videoId)}`;
  const img = el("img");
  img.alt = "";
  img.decoding = "async";
  img.width = 1280;
  img.height = 720;
  const fallback = () => {
    if (img.dataset.fallback) return;
    img.dataset.fallback = "1";
    img.removeAttribute("srcset");
    img.src = `${base}/hqdefault.jpg`;
  };
  img.addEventListener("error", fallback);
  // YouTube answers a missing size with a 120px grey picture instead of an error.
  img.addEventListener("load", () => { if (img.naturalWidth <= 120) fallback(); });
  img.sizes = sizes;
  img.srcset = `${base}/mqdefault.jpg 320w, ${base}/maxresdefault.jpg 1280w`;
  img.src = `${base}/maxresdefault.jpg`;
  return img;
}

function player(v) {
  const f = el("iframe");
  const q = new URLSearchParams({ autoplay: "1", rel: "0", playsinline: "1" });
  f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.videoId)}?${q}`;
  f.title = nameOf(v);
  f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  f.referrerPolicy = "strict-origin-when-cross-origin";
  f.allowFullscreen = true;
  return f;
}

function card(v, eager) {
  const box = el("article", "video");
  box.dataset.id = v.videoId;

  const pic = thumb(v, "(min-width: 1080px) 620px, (min-width: 761px) 50vw, calc(100vw - 52px)");
  if (!eager) pic.loading = "lazy";

  const time = lengthText(v.duration);
  const btn = el("button", "video__pic", pic, el("span", "video__play"), time && el("span", "video__time", time));
  btn.type = "button";
  btn.setAttribute("aria-label", `${nameOf(v)} 재생`);
  btn.addEventListener("click", () => play(box, v));

  const when = el("time", "", dateText(v));
  when.dateTime = String(v.date || "").slice(0, 10);

  box.append(
    el("div", "video__screen", btn),
    el(
      "div",
      "video__text",
      el("h3", "", nameOf(v)),
      el("p", "video__date", when),
      v.description ? el("p", "video__desc", v.description) : null
    )
  );
  return box;
}

function stop() {
  const { open } = state;
  if (!open) return;
  state.open = null;
  open.box.classList.remove("is-open");
  $(".video__screen", open.box).replaceChildren(open.btn);
  $(".video__tools", open.box)?.remove();
  layout(open.box.parentElement);
}

function play(box, v) {
  stop();
  const screen = $(".video__screen", box);
  state.open = { box, btn: $(".video__pic", box) };
  box.classList.add("is-open");
  const frame = player(v);
  screen.replaceChildren(frame);

  const url = `${location.origin}${location.pathname}#v=${v.videoId}`;
  const copy = el("button", "", "링크 복사");
  copy.type = "button";
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(url);
      copy.textContent = "복사했어요";
    } catch {
      window.prompt("이 주소를 복사하세요", url);
    }
    setTimeout(() => (copy.textContent = "링크 복사"), 2000);
  });
  const yt = el("a", "", "유튜브로 보기");
  yt.href = `https://youtu.be/${v.videoId}`;
  yt.target = "_blank";
  yt.rel = "noopener";
  const close = el("button", "", "닫기");
  close.type = "button";
  close.addEventListener("click", () => {
    const { btn } = state.open || {};
    stop();
    btn?.focus({ preventScroll: true });
  });
  $(".video__text", box).append(el("div", "video__tools", copy, yt, close));

  layout(box.parentElement);
  frame.focus({ preventScroll: true });
  const r = screen.getBoundingClientRect();
  const bar = $("[data-bar]").offsetHeight;
  const p = pageScroller();
  const base = p ? p.getBoundingClientRect().top : 0;
  const viewH = p ? p.clientHeight : innerHeight;
  if (r.top - base < bar || r.bottom - base > viewH) {
    scrollPageTo(r.top - base + getScrollTop() - bar - (innerWidth > 760 ? 16 : 0), calm() ? "auto" : "smooth");
  }
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Two columns with no gaps: a video that has no partner takes the full width,
 * and so does the one that is playing.
 */
function layout(list) {
  if (!list?.classList.contains("group__list")) return;
  let run = [];
  const flush = () => {
    run.forEach((n, i) => n.classList.toggle("is-wide", run.length % 2 === 1 && i === 0));
    run = [];
  };
  for (const n of list.children) {
    if (n.classList.contains("is-open")) {
      n.classList.remove("is-wide");
      flush();
    } else run.push(n);
  }
  flush();
}

/* ---------- the page ---------- */

function visible() {
  const q = norm(state.query);
  const list = state.videos.filter((v) => {
    // A search looks through everything, whatever tab was open.
    if (q) return norm([v.displayTitle, v.title, v.description, dateText(v)].join(" ")).includes(q);
    if (state.wedding ? !isWedding(v) : v.onlyWedding) return false;
    return state.wedding || state.year == null || ymd(v.date)?.y === state.year;
  });
  // The wedding reads as a story, first scene first. Everything else is newest first.
  const dir = state.wedding && !q ? 1 : -1;
  return list.sort((a, b) => dir * String(a.date).localeCompare(String(b.date)));
}

function renderList() {
  stop();
  const all = visible();
  const root = $("[data-list]");
  root.replaceChildren();
  let mark = null;
  let list = null;
  for (const [i, v] of all.entries()) {
    const m = markFor(v);
    if (!mark || m.key !== mark.key) {
      mark = m;
      list = el("div", "group__list");
      const h = el("h2", m.word ? "mark mark--word" : m.red ? "mark mark--red" : "mark");
      h.setAttribute("aria-label", m.label);
      h.append(el("b", "", m.big), m.small ? el("span", "", m.small) : "");
      root.append(el("section", "group", el("div", "group__mark", h), list));
    }
    list.append(card(v, i < 2));
  }
  root.querySelectorAll(".group__list").forEach(layout);

  // Read out by screen readers only; the page shows no count.
  $("[data-count]").textContent = norm(state.query) ? `${all.length}편 찾음` : "";
  const empty = $("[data-empty]");
  empty.hidden = all.length > 0;
  empty.textContent = norm(state.query)
    ? `‘${state.query.trim()}’ 영상은 없어요. 더 짧게 써 보세요.`
    : "아직 올린 영상이 없어요.";
}

/**
 * Years that get their own tab. Older ones share the "이전" tab, so the menu never has more
 * than six buttons. A single older year keeps its own tab: it takes the same room as "이전".
 */
const RECENT_YEARS = 3;

function renderTabs() {
  const years = [...new Set(state.videos.filter((v) => !v.onlyWedding).map((v) => ymd(v.date)?.y))]
    .filter(Boolean)
    .sort((a, b) => b - a);
  const choose = (year, wedding = false) => {
    Object.assign(state, { year, wedding });
    showFind(false);
    renderTabs();
    renderList();
    $('.menu [aria-pressed="true"]')?.focus({ preventScroll: true });
    scrollShelfToTop();
  };
  const tab = (label, on, pick) => {
    const b = el("button", "", label);
    b.type = "button";
    b.setAttribute("aria-pressed", String(on));
    b.addEventListener("click", pick);
    return b;
  };
  const yearTab = (y) => tab(String(y), !searching() && !state.wedding && state.year === y, () => choose(y));

  const own = years.length > RECENT_YEARS + 1 ? RECENT_YEARS : years.length;
  const older = years.slice(own);
  const panel = $("[data-older]");
  let more = null;
  if (older.length) {
    const picked = !searching() && !state.wedding && older.includes(state.year);
    // Shows the chosen old year in place of the word, so it is clear what is on screen.
    more = tab(picked ? String(state.year) : "이전", picked, () => toggleOlder());
    more.className = "menu__more";
    more.dataset.more = "";
    more.setAttribute("aria-expanded", "false");
    more.setAttribute("aria-controls", panel.id);
    if (picked) more.setAttribute("aria-label", `이전 연도, ${state.year} 보는 중`);
  }
  panel.hidden = true;
  panel.replaceChildren(
    ...older.map((y) => {
      const b = el("button", "", String(y));
      b.type = "button";
      if (!state.wedding && state.year === y) b.setAttribute("aria-current", "true");
      b.addEventListener("click", () => choose(y));
      return b;
    })
  );
  $("[data-filters]").replaceChildren(
    tab("전체", !searching() && state.year == null && !state.wedding, () => choose(null)),
    ...years.slice(0, own).map(yearTab),
    ...(more ? [more] : []),
    tab("웨딩", !searching() && state.wedding, () => choose(null, true))
  );
  moveCursor();
}

/** Slides the marker along the ruler to the chosen tab. */
function moveCursor() {
  const on = $('[data-filters] [aria-pressed="true"]');
  const cur = $("[data-cursor]");
  cur.classList.toggle("is-off", !on);
  if (!on) return;
  cur.style.width = `${on.offsetWidth}px`;
  cur.style.transform = `translateX(${on.offsetLeft}px)`;
}

/** Narrow screens: the search box takes over the menu row. Closing always clears the search. */
function showFind(open) {
  const bar = $("[data-bar]");
  const input = $("[data-search]");
  bar.classList.toggle("is-finding", open);
  $("[data-find-open]").setAttribute("aria-expanded", String(open));
  if (open) {
    toggleOlder(false);
    input.focus({ preventScroll: true });
  } else {
    state.query = "";
    input.value = "";
  }
}

function toggleOlder(open) {
  const btn = $("[data-more]");
  const panel = $("[data-older]");
  if (!btn) return;
  const show = open ?? panel.hidden;
  panel.hidden = !show;
  btn.setAttribute("aria-expanded", String(show));
  if (!show) return;
  const left = btn.getBoundingClientRect().left - $("[data-bar]").getBoundingClientRect().left;
  panel.style.setProperty("--x", `${left}px`);
  panel.querySelector("button").focus({ preventScroll: true });
}

function renderTop() {
  const { site } = state;
  if (site.title) {
    document.title = site.title;
    $("[data-site-title]").textContent = site.title;
  }
  const b = ymd(site.birthday);
  const day = $("[data-day]");
  if (b) {
    const n = dayNo(todayParts()) - dayNo(b) + 1;
    day.hidden = n < 1;
    day.replaceChildren("오늘은 또유가 태어난 지 ", el("b", "", `${n}일째`));
  }
  // The tape case shows 또유's age today; the marks count down from it.
  const t = todayParts();
  if (monthsOld(t) != null) {
    const pad = (n) => String(n).padStart(2, "0");
    const now = markFor({ date: `${t.y}-${pad(t.m)}-${pad(t.d)}` });
    const box = $("[data-case]");
    box.hidden = false;
    box.setAttribute("role", "img");
    box.setAttribute("aria-label", `지금 ${now.label}`);
    box.replaceChildren(el("b", "", now.big), el("span", "", now.small));
  }
}

/** A shared link (#v=ID) opens the page at that video. */
function openFromHash() {
  const id = /^#v=([\w-]+)$/.exec(location.hash)?.[1];
  const v = id && state.videos.find((x) => x.videoId === id);
  if (!v) return;
  Object.assign(state, { year: null, wedding: v.onlyWedding === true });
  showFind(false);
  renderTabs();
  renderList();
  const box = [...document.querySelectorAll(".video")].find((n) => n.dataset.id === id);
  if (box) play(box, v);
}

function initTheme() {
  const btn = $("#theme-toggle");
  const root = document.documentElement;
  const apply = (t) => {
    root.setAttribute("data-theme", t);
    btn.setAttribute("aria-label", t === "dark" ? "밝은 화면으로 바꾸기" : "어두운 화면으로 바꾸기");
    $('meta[name="theme-color"]').content = t === "dark" ? "#1b1813" : "#ffcd38";
  };
  apply(root.getAttribute("data-theme"));
  btn.addEventListener("click", () => {
    const t = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    apply(t);
    try { localStorage.setItem(THEME_KEY, t); } catch {}
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", (e) => {
    try { if (localStorage.getItem(THEME_KEY)) return; } catch {}
    apply(e.matches ? "dark" : "light");
  });
}

async function load() {
  try {
    const res = await fetch("videos.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.site = data.site || {};
    state.videos = Array.isArray(data.videos) ? data.videos : [];
  } catch (err) {
    console.error(err);
    const empty = $("[data-empty]");
    empty.hidden = false;
    empty.textContent = "영상 목록을 불러오지 못했어요. 새로고침해 보세요.";
    return;
  }
  renderTop();
  renderTabs();
  renderList();
  // Text above the video can rewrap when the web font arrives, so wait for it before scrolling.
  await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]);
  openFromHash();
}

initTheme();
$("[data-search]").addEventListener("input", (e) => {
  state.query = e.target.value;
  renderTabs();
  renderList();
  scrollShelfToTop();
});
$("[data-find]").addEventListener("submit", (e) => {
  e.preventDefault();
  $("[data-search]").blur(); // puts the phone keyboard away
});
$("[data-find-open]").addEventListener("click", () => showFind(true));
$("[data-find-close]").addEventListener("click", closeFind);
$("[data-search]").addEventListener("keydown", (e) => { if (e.key === "Escape") closeFind(); });
function closeFind() {
  showFind(false);
  renderTabs();
  renderList();
  $("[data-find-open]").focus({ preventScroll: true });
}
// Tab widths change with the window and when the web font arrives.
new ResizeObserver(moveCursor).observe($("[data-filters]"));
document.fonts?.ready.then(moveCursor);
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-older], [data-more]")) toggleOlder(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || $("[data-older]").hidden) return;
  toggleOlder(false);
  $("[data-more]").focus({ preventScroll: true });
});
$("[data-top]").addEventListener("click", (e) => {
  e.preventDefault();
  scrollPageTo(0, calm() ? "auto" : "smooth");
});
addEventListener("hashchange", openFromHash);
load();
