import { myProfile, myApplication, saveApplication, setEmailOptin, PLATFORMS, TIERS, tierOf } from "./api.js?v=s2";
import { $, $$, esc, mountHeader, toast, badgeHTML } from "./ui.js?v=s2";

const NICHES = ["Lifestyle", "Productivity", "Tech", "Student life", "Work & career", "Comedy", "Family & parenting", "Food", "Travel", "Beauty & fashion", "Fitness", "Gaming", "Finance", "Education", "Other"];
const LANGS = ["English", "Tagalog", "Taglish", "Bisaya", "Spanish", "Other"];
const RATES = ["Under ₱1,000", "₱1,000–₱2,500", "₱2,500–₱5,000", "₱5,000–₱10,000", "₱10,000–₱20,000", "₱20,000+", "Not sure yet"];
const VIEWS = ["Under 1K", "1K–5K", "5K–20K", "20K–50K", "50K–100K", "100K+"];
const PH = { tiktok: "tiktok.com/@yourname", instagram: "instagram.com/yourname", facebook: "facebook.com/yourpage", youtube: "youtube.com/@yourchannel", threads: "threads.net/@yourname", x: "x.com/yourname" };
// what a real profile link looks like on each app: the right site, and a username in the path
const PROFILE = {
  tiktok: { host: /(^|\.)tiktok\.com$/, path: /^\/@[\w.]{2,24}\/?$/, base: "https://www.tiktok.com/@", ex: "tiktok.com/@yourname" },
  instagram: { host: /(^|\.)instagram\.com$/, path: /^\/(?!p\/|reel\/|reels\/|stories\/|explore\/)[\w.]{1,30}\/?$/, base: "https://www.instagram.com/", ex: "instagram.com/yourname" },
  facebook: { host: /(^|\.)(facebook|fb)\.com$/, path: /^\/((?!share\/|watch|groups\/|events\/|photo)[\w.\-]{3,80}\/?|profile\.php)$/, base: "https://www.facebook.com/", ex: "facebook.com/yourpage" },
  youtube: { host: /(^|\.)youtube\.com$/, path: /^\/(@[\w.\-]{3,30}|channel\/[\w\-]{10,}|c\/[\w.\-]+|user\/[\w.\-]+)\/?$/, base: "https://www.youtube.com/@", ex: "youtube.com/@yourchannel" },
  threads: { host: /(^|\.)threads\.(net|com)$/, path: /^\/@[\w.]{1,30}\/?$/, base: "https://www.threads.net/@", ex: "threads.net/@yourname" },
  x: { host: /(^|\.)(x|twitter)\.com$/, path: /^\/(?!i\/|home|search|hashtag\/)\w{1,15}\/?$/, base: "https://x.com/", ex: "x.com/yourname" },
};
// accepts a full link, a link without https://, or just @username; returns a clean https link or null
function profileLink(k, raw) {
  let v = String(raw || "").trim(); if (!v) return "";
  const P = PROFILE[k];
  if (/^@?[\w.]{1,30}$/.test(v) && !/\.(com|net)$/i.test(v)) v = P.base + v.replace(/^@/, "");
  if (!/^https?:\/\//i.test(v)) v = "https://" + v.replace(/^\/+/, "");
  let u; try { u = new URL(v); } catch (e) { return null; }
  if (!P.host.test(u.hostname.replace(/^(www|m|mobile|web)\./, ""))) return null;
  if (k === "facebook" && u.pathname === "/profile.php") return /^\d{5,}$/.test(u.searchParams.get("id") || "") ? "https://www.facebook.com/profile.php?id=" + u.searchParams.get("id") : null;
  if (!P.path.test(u.pathname)) return null;
  return "https://" + u.hostname.replace(/^(m|mobile|web)\./, "www.") + u.pathname.replace(/\/$/, "");
}
// every country, by name, with the Philippines and nearby countries first
// apps creators can list on the application (no Facebook)
const APPS = PLATFORMS.filter(([k]) => k !== "facebook");
const ISO = "AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG KP MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW".split(" ");
const TOP = ["PH", "SG", "MY", "ID", "TH", "VN", "AE", "SA", "US", "CA", "GB", "AU", "JP", "KR", "HK"];
const COUNTRIES = (() => {
  let dn; try { dn = new Intl.DisplayNames(["en"], { type: "region" }); } catch (e) { dn = { of: (c) => c }; }
  const name = (c) => dn.of(c) || c;
  return { top: TOP.map(name), rest: ISO.filter((c) => !TOP.includes(c)).map(name).sort((x, y) => x.localeCompare(y)) };
})();


async function main() {
  const user = await mountHeader();
  const root = $("#apply");
  const STEPS = [["About you", "Your name and where you're based"], ["Your accounts", "Links to the profiles you post on"], ["Your content", "Your niche, languages and best videos"], ["Rates & finish", "Your usual rate and a few checks"]];
  const stepList = `<ol class="step-list" aria-label="Application steps">${STEPS.map(([t, d], i) => `<li data-si="${i}" ${i === 0 ? 'aria-current="step"' : ""}><span class="sl-num" aria-hidden="true">${i + 1}</span><span><b>${t}</b><small>${d}</small></span></li>`).join("")}</ol>`;
  const intro = `<div class="apply-hero">
      <span class="tier-tag">Nano · Micro · Macro creators</span>
      <h1>Grove Creator Application</h1>
      <p class="lede">Apply once to join the Grove creator pool. When a brand comes to us with a paid, upfront offer, we reach out to the creators who fit it first.</p>
      <p class="apply-time"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg> About 3 minutes · 4 short steps · Free</p>
    </div>`;
  if (!user) {
    root.innerHTML = `<div class="apply-page"><aside class="apply-side">${intro}${stepList}</aside><div class="apply-main"><div class="apply-panel apply-gate"><h2>First, sign in</h2><p class="muted">Create a free account or sign in, so we can reach you when a brand has an offer for you.</p><button class="btn" type="button" data-signin data-next="/apply">Sign in to apply</button></div></div></div>`;
    return;
  }
  const [profile, app] = await Promise.all([myProfile(), myApplication().catch(() => null)]);
  const a = app || {};
  const acc = a.accounts || {};
  // prefill accounts from the profile's social handles
  PLATFORMS.forEach(([k]) => { if (!acc[k] && profile?.[k]) acc[k] = /^https?:/.test(profile[k]) ? profile[k] : PH[k].replace(/yourname|yourpage|yourchannel/, String(profile[k]).replace(/^@/, "")); });
  const status = app ? `<div class="apply-status card"><div><b>You're in the pool.</b> ${a.verified_at ? badgeHTML(tierOf(a.verified_followers), true) : ""}</div><p class="muted small">Sent ${esc(new Date(a.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }))}. ${a.verified_at ? "We've checked your accounts." : "We'll check your accounts and add your creator badge."} Update anything below and save.</p></div>` : "";
  const chk = (name, list, sel = []) => list.map((v) => `<label class="pill-check"><input type="checkbox" name="${name}" value="${esc(v)}" ${sel.includes(v) ? "checked" : ""}><span>${esc(v)}</span></label>`).join("");

  const acctField = ([k, l]) => `<div class="field acct"><label for="ap-${k}">${l}</label><div class="acct-box"><img class="plat-ic" src="assets/img/social/${k}.svg" alt="" width="18" height="18"><input id="ap-${k}" name="acc_${k}" type="text" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${PH[k]}" value="${esc((acc[k] || "").replace(/^https:\/\/(www\.)?/, ""))}"></div></div>`;
  root.innerHTML = `<div class="apply-page"><aside class="apply-side">${intro}${stepList}</aside><div class="apply-main">${status}
  <form id="apply-form" class="apply-panel apply-form" novalidate>
    <div class="steps-head">
      <div class="steps-top"><span class="faint small" id="st-count">Step 1 of 4</span></div>
      <div class="steps-bar" aria-hidden="true"><i id="st-bar" style="width:25%"></i></div>
      <h2 id="st-name">${STEPS[0][0]}</h2><p class="muted small" id="st-desc">${STEPS[0][1]}</p>
    </div>

    <section class="step" data-step="0">
      <div class="field"><label for="ap-name">Full name</label><input id="ap-name" name="full_name" required maxlength="80" value="${esc(a.full_name || profile?.display_name || "")}" autocomplete="name"></div>
      <div class="field"><label for="ap-loc">Country you're based in</label><select id="ap-loc" name="location" required autocomplete="country-name"><option value="">Choose your country</option><optgroup label="Common">${COUNTRIES.top.map((v) => `<option ${a.location === v ? "selected" : ""}>${esc(v)}</option>`).join("")}</optgroup><optgroup label="All countries">${COUNTRIES.rest.map((v) => `<option ${a.location === v ? "selected" : ""}>${esc(v)}</option>`).join("")}</optgroup></select></div>
      <div class="field"><label for="ap-phone">Mobile or WhatsApp <span class="faint small">(optional)</span></label><input id="ap-phone" name="phone" maxlength="30" inputmode="tel" autocomplete="tel" value="${esc(a.phone || "")}" placeholder="+63 9xx xxx xxxx"><span class="hint">For quick offers. We'll also email the address you signed up with.</span></div>
    </section>

    <section class="step" data-step="1" hidden>
      <p class="step-note">You can skip the https://. Leave apps you don't use blank.</p>
      <div class="apply-accts">${APPS.map(acctField).join("")}</div>
      <div class="row2 step-gap">
        <div class="field"><label for="ap-main">Main platform</label><select id="ap-main" name="main_platform" required><option value="">Choose one</option>${APPS.map(([k, l]) => `<option value="${k}" ${a.main_platform === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="field"><label for="ap-views">Average views per video, last 30 days</label><select id="ap-views" name="avg_views" required><option value="">Choose one</option>${VIEWS.map((v) => `<option ${a.avg_views === v ? "selected" : ""}>${v}</option>`).join("")}</select></div>
      </div>
    </section>

    <section class="step" data-step="2" hidden>
      <fieldset class="field"><legend>Your niche <span class="faint small">(up to 3)</span></legend><div class="pill-checks" data-max="3">${chk("niches", NICHES, (a.niches || []).map((n) => (/^Other: /.test(n) ? "Other" : n)))}</div><input id="ap-other" name="niche_other" maxlength="40" placeholder="Type your niche" value="${esc(((a.niches || []).find((n) => /^Other: /.test(n)) || "").slice(7))}" style="margin-top:10px" ${(a.niches || []).some((n) => /^Other: /.test(n)) ? "" : "hidden"} aria-label="Your other niche"></fieldset>
      <fieldset class="field"><legend>Languages you create in</legend><div class="pill-checks">${chk("languages", LANGS, a.languages || [])}</div></fieldset>
      <div class="field"><label for="ap-s1">Links to 2 of your best videos</label>
        ${[0, 1].map((i) => `<input id="ap-s${i + 1}" name="sample" type="url" inputmode="url" placeholder="https://" value="${esc((a.samples || [])[i] || "")}" ${i ? 'style="margin-top:8px"' : ""} aria-label="Video link ${i + 1}">`).join("")}
        <input id="ap-s3" name="sample" type="url" inputmode="url" placeholder="One more (optional)" value="${esc((a.samples || [])[2] || "")}" style="margin-top:8px" aria-label="Video link 3, optional"></div>
    </section>

    <section class="step" data-step="3" hidden>
      <div class="row2">
        <div class="field"><label for="ap-rate">Your usual rate per short video</label><select id="ap-rate" name="rate"><option value="">Choose a range</option>${RATES.map((v) => `<option ${a.rate === v ? "selected" : ""}>${v}</option>`).join("")}</select><span class="hint">Just an estimate. It's not a quote.</span></div>
        <div class="field"><label for="ap-ads">Can brands run your videos as paid ads?</label><select id="ap-ads" name="paid_ads">${["", "Yes", "Depends on terms", "No"].map((v) => `<option value="${v}" ${a.paid_ads === v ? "selected" : ""}>${v || "Choose one"}</option>`).join("")}</select></div>
      </div>
      <div class="apply-extra"><h3 class="apply-sub">More about you <span class="faint small">(optional)</span></h3>
        <div class="field" style="margin-top:12px"><label for="ap-deals">Brands you've worked with</label><input id="ap-deals" name="brand_deals" maxlength="300" value="${esc(a.brand_deals || "")}" placeholder="Leave blank if none yet"></div>
        <div class="field"><label for="ap-pitch">Tell brands about your content</label><textarea id="ap-pitch" name="pitch" maxlength="600" rows="3" placeholder="Who watches you, what your videos are like">${esc(a.pitch || "")}</textarea></div>
      </div>
      <div class="apply-agree">
        <label class="check"><input type="checkbox" name="agree_real" ${app ? "checked" : ""}> <span>These are my real accounts. Accounts with bought or fake followers are removed.</span></label>
        <label class="check"><input type="checkbox" name="agree_terms" ${app ? "checked" : ""}> <span>I agree to the <a href="/terms" target="_blank">Terms</a> and <a href="/privacy" target="_blank">Privacy Policy</a>, and I'll label paid posts with #ad or the paid-partnership tag.</span></label>
        <label class="check"><input type="checkbox" name="email_optin" ${profile?.email_optin ? "checked" : ""}> <span>Email me when new campaigns and paid offers open. <span class="faint">Optional. You can turn it off any time on My campaigns.</span></span></label>
      </div>
    </section>

    <p class="msg err" id="ap-err" role="alert" hidden></p>
    <div class="steps-nav">
      <button class="btn btn-ghost" type="button" id="st-back" hidden>Back</button>
      <button class="btn" type="button" id="st-next">Next</button>
      <button class="btn" type="submit" id="ap-submit" hidden>${app ? "Save changes" : "Send application"}</button>
    </div>
  </form></div></div>`;

  const f = $("#apply-form");

  $$(".pill-checks[data-max]").forEach((g) => g.addEventListener("change", () => {
    const on = $$("input:checked", g), max = Number(g.dataset.max);
    $$("input", g).forEach((i) => (i.disabled = !i.checked && on.length >= max));
  }));
  $$(".pill-checks[data-max]").forEach((g) => g.dispatchEvent(new Event("change")));
  const oth = $('[value="Other"][name="niches"]'); oth.addEventListener("change", () => { $("#ap-other").hidden = !oth.checked; if (oth.checked) $("#ap-other").focus(); });

  const err = $("#ap-err"), fail = (m, el) => { err.textContent = m; err.hidden = false; if (el) el.focus(); return false; };
  const accounts = {};
  const checks = [
    () => {
      if ($("#ap-name").value.trim().length < 2) return fail("Enter your full name.", $("#ap-name"));
      if (!$("#ap-loc").value) return fail("Choose your country.", $("#ap-loc"));
      return true;
    },
    () => {
      for (const k of Object.keys(accounts)) delete accounts[k];
      for (const [k, l] of APPS) {
        const v = $("#ap-" + k).value.trim(); if (!v) continue;
        const clean = profileLink(k, v);
        if (!clean) return fail(`Check your ${l} link. It should be your profile, like ${PROFILE[k].ex}`, $("#ap-" + k));
        accounts[k] = clean; $("#ap-" + k).value = clean.replace(/^https:\/\/(www\.)?/, "");
      }
      const main = $("#ap-main").value;
      if (!Object.keys(accounts).length) return fail("Add at least one account link.", $("#ap-tiktok"));
      if (!main) return fail("Choose your main platform.", $("#ap-main"));
      if (!accounts[main]) return fail("Add the link to your main platform account too.", $("#ap-" + main));


      if (!$("#ap-views").value) return fail("Choose your average views.", $("#ap-views"));
      return true;
    },
    () => {
      if (!$$('[name="niches"]:checked').length) return fail("Pick at least one niche.");
      if ($('[value="Other"][name="niches"]').checked && !$("#ap-other").value.trim()) return fail("Type your niche, or untick Other.", $("#ap-other"));
      if (!$$('[name="languages"]:checked').length) return fail("Pick at least one language.");
      const s = $$('[name="sample"]').map((i) => i.value.trim()).filter(Boolean);
      if (s.length < 2) return fail("Add links to at least 2 of your videos.", $("#ap-s1"));
      if (s.some((x) => !/^https:\/\/\S+\.\S+/.test(x))) return fail("Check your video links. Each one should start with https://", $("#ap-s1"));
      return true;
    },
    () => {
      if (!f.agree_real.checked || !f.agree_terms.checked) return fail("Tick both boxes to send your application.");
      return true;
    },
  ];
  let cur = 0;
  const go = (n) => {
    cur = n; err.hidden = true;
    $$(".step", f).forEach((s) => (s.hidden = Number(s.dataset.step) !== n));
    $("#st-name").textContent = STEPS[n][0]; $("#st-desc").textContent = STEPS[n][1]; $("#st-count").textContent = `Step ${n + 1} of ${STEPS.length}`;
    $$(".step-list li").forEach((li) => { const i = Number(li.dataset.si); li.classList.toggle("done", i < n); if (i === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
    $("#st-bar").style.width = ((n + 1) / STEPS.length) * 100 + "%";
    $("#st-back").hidden = n === 0; $("#st-next").hidden = n === STEPS.length - 1; $("#ap-submit").hidden = n !== STEPS.length - 1;
    f.scrollIntoView({ behavior: "smooth", block: "start" });
    const first = $(`.step[data-step="${n}"] input:not([type=checkbox]), .step[data-step="${n}"] select`, f); if (first && !first.value) first.focus({ preventScroll: true });
  };
  $("#st-next").onclick = () => { if (checks[cur]()) go(cur + 1); };
  $("#st-back").onclick = () => go(cur - 1);
  f.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.tagName === "INPUT" && cur < STEPS.length - 1) { e.preventDefault(); $("#st-next").click(); } });


  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (cur !== STEPS.length - 1) return;
    for (let i = 0; i < checks.length; i++) if (!checks[i]()) { if (i !== cur) { go(i); checks[i](); } return; }
    const fd = new FormData(f);
    const samples = fd.getAll("sample").map((x) => String(x).trim()).filter(Boolean);
    const btn = $("#ap-submit"); btn.disabled = true; btn.textContent = "Saving…";
    try {
      await saveApplication({ full_name: String(fd.get("full_name")).trim(), phone: String(fd.get("phone") || "").trim(), location: String(fd.get("location")).trim(), main_platform: fd.get("main_platform"), accounts: { ...accounts }, followers: 0, // not asked anymore; the team checks it from the links
        avg_views: fd.get("avg_views"), niches: fd.getAll("niches").map((n) => (n === "Other" ? "Other: " + String(fd.get("niche_other") || "").trim() : n)), languages: fd.getAll("languages"), samples, brand_deals: String(fd.get("brand_deals") || "").trim(), rate: fd.get("rate") || "", paid_ads: fd.get("paid_ads") || "", pitch: String(fd.get("pitch") || "").trim() });
      if (!!fd.get("email_optin") !== !!profile?.email_optin) await setEmailOptin(!!fd.get("email_optin")).catch(() => {});
      toast(app ? "Your application is updated." : "Application sent. You're in the Grove creator pool!");
      setTimeout(() => location.reload(), 900);
    } catch (x) { btn.disabled = false; btn.textContent = app ? "Save changes" : "Send application"; fail("Couldn't save your application. " + x.message); }
  });
}
main();
