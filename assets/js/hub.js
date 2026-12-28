import { listQuests, listBrands, myJoins, questStatus, rewardsSummary } from "./api.js?v=s2";
import { $, $$, esc, money, num, brandDot, ticketHTML, mountHeader, openSignIn, PROJECT_THUMBS, tickCountdowns } from "./ui.js?v=s2";

let QUESTS = [], JOINED = new Set(), FILTER = "all", BRAND = "";

async function main() {
  renderMosaic();
  const user = await mountHeader("quests");
  try {
    const [quests, brands, joins] = await Promise.all([listQuests(), listBrands(), myJoins()]);
    QUESTS = quests; JOINED = new Set(joins.map((j) => j.quest_id));
    renderFacts(); renderChips(brands); render(); tickCountdowns();
  } catch (err) {
    console.error(err);
    $("#quest-grid").innerHTML = '<div class="empty">Campaigns couldn\'t load. Check your connection and refresh the page.</div>';
  }
  $$(".seg button").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.f === "joined" && !user) { openSignIn("/#quests"); return; }
    FILTER = b.dataset.f; $$(".seg button").forEach((x) => x.setAttribute("aria-pressed", x === b)); render();
  }));
}

function renderFacts() {
  const live = QUESTS.filter((q) => questStatus(q) === "live");
  const { cash, items } = live.reduce((a, q) => { const s = rewardsSummary(q.rewards); a.cash += s.cash; a.items.push(...s.items); return a; }, { cash: 0, items: [] });
  const creators = live.reduce((a, q) => a + (q.stats?.creators || 0), 0);
  $("#hero-facts").innerHTML = live.length
    ? `<span><b>${money(cash)}</b> in live cash rewards</span>${items.length ? `<span><b>${num(items.length)}</b> gadget prize${items.length === 1 ? "" : "s"}</span>` : ""}<span><b>${num(live.length)}</b> live campaign${live.length === 1 ? "" : "s"}</span>`
    : "New campaigns are on the way.";
}
function renderMosaic() {
  // three rows of product thumbnails, each row repeated so the slide loops without a gap
  const rows = [0, 3, 6, 1].map((off) => { const r = PROJECT_THUMBS.slice(off).concat(PROJECT_THUMBS.slice(0, off)); return r.concat(r, r); });
  $("#mosaic").innerHTML = rows.map((r) => `<div class="mosaic-row">${r.concat(r).map((s) => `<img src="assets/img/projects/${s}.webp" alt="" width="190" height="190" decoding="async">`).join("")}</div>`).join("");
}
function renderChips(brands) {
  const used = brands.filter((b) => QUESTS.some((q) => q.brand_id === b.id));
  $("#brand-chips").innerHTML = `<button class="chip" type="button" data-b="" aria-pressed="true">All brands</button>` +
    used.map((b) => `<button class="chip" type="button" data-b="${esc(b.id)}" aria-pressed="false" style="--brand:${esc(b.color)}">${brandDot(b).replace('class="brand-dot"', `class="brand-dot" style="background:${esc(b.color)}"`)}${esc(b.name)}</button>`).join("");
  $$("#brand-chips .chip").forEach((c) => c.addEventListener("click", () => { BRAND = c.dataset.b; $$("#brand-chips .chip").forEach((x) => x.setAttribute("aria-pressed", x === c)); render(); }));
}
// electric edge: an SVG filter makes the running light crackle like a spark
const VOLT_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><filter id="grove-volt" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.06 0.14" numOctaves="2" seed="2" result="n"><animate attributeName="seed" values="1;2;3;4;5;6;7;8" dur="0.48s" repeatCount="indefinite" calcMode="discrete"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
const APPLY_CARD = VOLT_DEFS + `<a class="ticket ticket-apply" href="/apply" style="--brand:#86C633"><span class="volt" aria-hidden="true"></span>
    <div class="ticket-cover">
      <img src="assets/img/apply-cover.svg" alt="Grove creator pool" loading="lazy">
      <span class="ticket-brand"><span class="brand-dot" style="background:#1a2a0c;padding:3px"><img src="assets/img/logo.svg" alt=""></span>Grove</span>
      <span class="status-tag live"><i class="dot"></i>Open now</span>
      <div class="ticket-prize"><span class="stub-label">For</span><span class="stub-value">Paid brand offers</span></div>
    </div>
    <div class="ticket-main">
      <span class="tier-tag">Nano · Micro · Macro creators</span>
      <h3>Grove Creator Application</h3>
      <p class="ticket-sum">Apply once to join our creator pool. When a brand has a paid, upfront offer, we reach out to the creators who fit.</p>
      <div class="ticket-meta"><span>Always open</span><span class="you">Apply</span></div>
    </div>
  </a>`;
const ORDER = { live: 0, soon: 1, ended: 2 };
function render() {
  const list = QUESTS
    .filter((q) => !BRAND || q.brand_id === BRAND)
    .filter((q) => FILTER === "joined" ? JOINED.has(q.id) : FILTER === "all" || questStatus(q) === FILTER)
    .sort((a, b) => FILTER === "all" ? (ORDER[questStatus(a)] - ORDER[questStatus(b)]) || (a.end_at > b.end_at ? 1 : -1) : FILTER === "ended" ? (b.end_at > a.end_at ? 1 : -1) : FILTER === "soon" ? (a.start_at > b.start_at ? 1 : -1) : (a.end_at > b.end_at ? 1 : -1));
  const empty = {
    all: "New campaigns are on the way.",
    live: "No live campaigns here right now. Check Upcoming for what's next.",
    soon: "Nothing scheduled yet. New campaigns show up here before they open.",
    ended: "No ended campaigns yet.",
    joined: "You haven't joined a campaign yet. Pick one from Live to get started.",
  }[FILTER];
  // the creator-pool application sits first wherever open things are listed
  const pool = ["all", "live"].includes(FILTER) && !BRAND ? APPLY_CARD : "";
  $("#quest-grid").innerHTML = list.length || pool ? pool + list.map((q) => ticketHTML(q, { status: questStatus(q), joined: JOINED.has(q.id) })).join("")
    : `<div class="empty">${esc(empty)}${FILTER === "joined" ? '<br><button class="btn btn-sm" type="button" data-show-live>See live campaigns</button>' : ""}</div>`;
  const b = $("[data-show-live]"); if (b) b.addEventListener("click", () => $('.seg button[data-f="live"]').click());
}
main();
