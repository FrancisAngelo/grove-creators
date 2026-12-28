import { myProfile, myApplication, saveApplication, setEmailOptin, PLATFORMS, TIERS, tierOf } from "./api.js?v=s2";
import { $, $$, esc, mountHeader, toast, badgeHTML } from "./ui.js?v=s2";

const NICHES = ["Lifestyle", "Productivity", "Tech", "Student life", "Work & career", "Comedy", "Family & parenting", "Food", "Travel", "Beauty & fashion", "Fitness", "Gaming", "Finance", "Education"];
const LANGS = ["English", "Tagalog", "Taglish", "Bisaya", "Spanish", "Other"];
const RATES = ["Under ₱1,000", "₱1,000–₱2,500", "₱2,500–₱5,000", "₱5,000–₱10,000", "₱10,000–₱20,000", "₱20,000+", "Not sure yet"];
const VIEWS = ["Under 1K", "1K–5K", "5K–20K", "20K–50K", "50K–100K", "100K+"];
const PH = { tiktok: "https://www.tiktok.com/@yourname", instagram: "https://www.instagram.com/yourname", facebook: "https://www.facebook.com/yourpage", youtube: "https://www.youtube.com/@yourchannel", threads: "https://www.threads.net/@yourname", x: "https://x.com/yourname" };
const HOSTS = { tiktok: /tiktok\.com$/, instagram: /instagram\.com$/, facebook: /(facebook|fb)\.com$/, youtube: /(youtube\.com|youtu\.be)$/, threads: /threads\.(net|com)$/, x: /(x|twitter)\.com$/ };
const tierLine = (t) => t ? `${TIERS[t]} · ${t === "nano" ? "1K–10K" : t === "micro" ? "10K–100K" : "100K+"} followers` : "";

async function main() {
  const user = await mountHeader();
  const root = $("#apply");
  const intro = `<div class="apply-hero">
      <span class="tier-tag">Nano · Micro · Macro creators</span>
      <h1>Grove Creator Application</h1>
      <p class="lede">Apply once to join the Grove creator pool. When a brand comes to us with a paid, upfront offer, we reach out to the creators who fit it first.</p>
      <p class="apply-time"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg> Takes about 3 minutes · 4 short steps · Free</p>
    </div>`;
  if (!user) {
    root.innerHTML = `<div class="apply-page">${intro}<div class="card" style="margin-top:24px"><p>Create a free account or sign in first, so we can reach you about offers.</p><button class="btn" type="button" data-signin data-next="apply.html" style="margin-top:14px">Sign in to apply</button></div></div>`;
    return;
  }
  const [profile, app] = await Promise.all([myProfile(), myApplication().catch(() => null)]);
  const a = app || {};
  const acc = a.accounts || {};
  // prefill accounts from the profile's social handles
  PLATFORMS.forEach(([k]) => { if (!acc[k] && profile?.[k]) acc[k] = /^https?:/.test(profile[k]) ? profile[k] : PH[k].replace(/yourname|yourpage|yourchannel/, String(profile[k]).replace(/^@/, "")); });
  const status = app ? `<div class="apply-status card"><div><b>You're in the pool.</b> ${badgeHTML(tierOf(a.verified_followers ?? a.followers), !!a.verified_at)}</div><p class="muted small">Sent ${esc(new Date(a.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }))}. ${a.verified_at ? "Your follower count has been checked." : "We'll check your follower count from the links you gave."} Update anything below and save.</p></div>` : "";
  const chk = (name, list, sel = []) => list.map((v) => `<label class="pill-check"><input type="checkbox" name="${name}" value="${esc(v)}" ${sel.includes(v) ? "checked" : ""}><span>${esc(v)}</span></label>`).join("");
  const MAINP = ["tiktok", "instagram", "facebook"], moreOpen = PLATFORMS.some(([k]) => !MAINP.includes(k) && acc[k]);
  const acctField = ([k, l]) => `<div class="field acct"><label for="ap-${k}"><img class="plat-ic" src="assets/img/social/${k}.svg" alt="" width="18" height="18"> ${l}</label><input id="ap-${k}" name="acc_${k}" type="url" inputmode="url" placeholder="${PH[k]}" value="${esc(acc[k] || "")}"></div>`;
  const STEPS = ["About you", "Your accounts", "Your content", "Rates & finish"];
  root.innerHTML = `<div class="apply-page">${intro}${status}
  <form id="apply-form" class="card apply-form" novalidate>
    <div class="steps-head">
      <div class="steps-top"><b id="st-name">${STEPS[0]}</b><span class="faint small" id="st-count">Step 1 of 4</span></div>
      <div class="steps-bar" aria-hidden="true"><i id="st-bar" style="width:25%"></i></div>
    </div>

    <section class="step" data-step="0">
      <div class="field"><label for="ap-name">Full name</label><input id="ap-name" name="full_name" required maxlength="80" value="${esc(a.full_name || profile?.display_name || "")}" autocomplete="name"></div>
      <div class="field"><label for="ap-loc">Where you're based</label><input id="ap-loc" name="location" required maxlength="80" value="${esc(a.location || "")}" placeholder="City, country" autocomplete="address-level2"></div>
      <div class="field"><label for="ap-phone">Mobile or WhatsApp <span class="faint small">(optional)</span></label><input id="ap-phone" name="phone" maxlength="30" inputmode="tel" autocomplete="tel" value="${esc(a.phone || "")}" placeholder="+63 9xx xxx xxxx"><span class="hint">We'll email offers to ${esc(profile?.email || "your account email")}. A number helps for quick offers.</span></div>
    </section>

    <section class="step" data-step="1" hidden>
      <p class="hint" style="margin-top:0">Paste the link to each account you post on. We use these to check your followers.</p>
      <div class="apply-accts">${PLATFORMS.filter(([k]) => MAINP.includes(k)).map(acctField).join("")}</div>
      <div id="more-accts" class="apply-accts" ${moreOpen ? "" : "hidden"}>${PLATFORMS.filter(([k]) => !MAINP.includes(k)).map(acctField).join("")}</div>
      ${moreOpen ? "" : '<button type="button" class="linkbtn small" id="more-btn">+ Add YouTube, Threads or X</button>'}
      <div class="row2" style="margin-top:14px">
        <div class="field"><label for="ap-main">Main platform</label><select id="ap-main" name="main_platform" required><option value="">Choose one</option>${PLATFORMS.map(([k, l]) => `<option value="${k}" ${a.main_platform === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="field"><label for="ap-fol">Followers there</label><input id="ap-fol" name="followers" type="number" min="0" step="1" inputmode="numeric" required value="${esc(a.followers ?? "")}" placeholder="12500"><span class="hint" id="ap-tier" aria-live="polite">${esc(tierLine(tierOf(a.followers)))}</span></div>
      </div>
      <div class="field"><label for="ap-views">Average views per video, last 30 days</label><select id="ap-views" name="avg_views" required><option value="">Choose one</option>${VIEWS.map((v) => `<option ${a.avg_views === v ? "selected" : ""}>${v}</option>`).join("")}</select></div>
    </section>

    <section class="step" data-step="2" hidden>
      <fieldset class="field"><legend>Your niche <span class="faint small">(up to 3)</span></legend><div class="pill-checks" data-max="3">${chk("niches", NICHES, a.niches || [])}</div></fieldset>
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
      <details class="apply-extra" ${a.brand_deals || a.pitch ? "open" : ""}><summary>Add more about you <span class="faint small">(optional)</span></summary>
        <div class="field" style="margin-top:12px"><label for="ap-deals">Brands you've worked with</label><input id="ap-deals" name="brand_deals" maxlength="300" value="${esc(a.brand_deals || "")}" placeholder="Leave blank if none yet"></div>
        <div class="field"><label for="ap-pitch">Tell brands about your content</label><textarea id="ap-pitch" name="pitch" maxlength="600" rows="3" placeholder="Who watches you, what your videos are like">${esc(a.pitch || "")}</textarea></div>
      </details>
      <div class="apply-agree">
        <label class="check"><input type="checkbox" name="agree_real" ${app ? "checked" : ""}> <span>My follower count is real. Accounts with bought or fake followers are removed.</span></label>
        <label class="check"><input type="checkbox" name="agree_terms" ${app ? "checked" : ""}> <span>I agree to the <a href="terms.html" target="_blank">Terms</a> and <a href="privacy.html" target="_blank">Privacy Policy</a>, and I'll label paid posts with #ad or the paid-partnership tag.</span></label>
        <label class="check"><input type="checkbox" name="email_optin" ${profile?.email_optin ? "checked" : ""}> <span>Email me when new campaigns and paid offers open. <span class="faint">Optional. You can turn it off any time on My campaigns.</span></span></label>
      </div>
    </section>

    <p class="msg err" id="ap-err" role="alert" hidden></p>
    <div class="steps-nav">
      <button class="btn btn-ghost" type="button" id="st-back" hidden>Back</button>
      <button class="btn" type="button" id="st-next">Next</button>
      <button class="btn" type="submit" id="ap-submit" hidden>${app ? "Save changes" : "Send application"}</button>
    </div>
  </form></div>`;

  const f = $("#apply-form");
  $("#ap-fol").addEventListener("input", (e) => { $("#ap-tier").textContent = tierLine(tierOf(e.target.value)) || (e.target.value ? "Grove's pool starts at 1K followers." : ""); });
  $$(".pill-checks[data-max]").forEach((g) => g.addEventListener("change", () => {
    const on = $$("input:checked", g), max = Number(g.dataset.max);
    $$("input", g).forEach((i) => (i.disabled = !i.checked && on.length >= max));
  }));
  $$(".pill-checks[data-max]").forEach((g) => g.dispatchEvent(new Event("change")));

  const err = $("#ap-err"), fail = (m, el) => { err.textContent = m; err.hidden = false; if (el) el.focus(); return false; };
  const accounts = {};
  const checks = [
    () => {
      if ($("#ap-name").value.trim().length < 2) return fail("Enter your full name.", $("#ap-name"));
      if (!$("#ap-loc").value.trim()) return fail("Tell us where you're based.", $("#ap-loc"));
      return true;
    },
    () => {
      for (const k of Object.keys(accounts)) delete accounts[k];
      for (const [k, l] of PLATFORMS) {
        const v = $("#ap-" + k).value.trim(); if (!v) continue;
        let u; try { u = new URL(v); } catch (x) { if (!$("#ap-" + k).offsetParent) $("#more-accts").hidden = false; return fail(`Check your ${l} link. Paste the full link, starting with https://`, $("#ap-" + k)); }
        if (u.protocol !== "https:" || !HOSTS[k].test(u.hostname.replace(/^(www|m|vt|vm)\./, ""))) return fail(`That doesn't look like a ${l} link.`, $("#ap-" + k));
        accounts[k] = u.href;
      }
      const main = $("#ap-main").value, fol = $("#ap-fol").value;
      if (!Object.keys(accounts).length) return fail("Add at least one account link.", $("#ap-tiktok"));
      if (!main) return fail("Choose your main platform.", $("#ap-main"));
      if (!accounts[main]) { $("#more-accts").hidden = false; return fail("Add the link to your main platform account too.", $("#ap-" + main)); }
      if (!fol || !(Number(fol) >= 0)) return fail("Enter your follower count on your main platform.", $("#ap-fol"));
      if (Number(fol) < 1000) return fail("The Grove pool starts at 1,000 followers. You can still join live campaigns, and apply here once you reach 1K.", $("#ap-fol"));
      if (!$("#ap-views").value) return fail("Choose your average views.", $("#ap-views"));
      return true;
    },
    () => {
      if (!$$('[name="niches"]:checked').length) return fail("Pick at least one niche.");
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
    $("#st-name").textContent = STEPS[n]; $("#st-count").textContent = `Step ${n + 1} of ${STEPS.length}`;
    $("#st-bar").style.width = ((n + 1) / STEPS.length) * 100 + "%";
    $("#st-back").hidden = n === 0; $("#st-next").hidden = n === STEPS.length - 1; $("#ap-submit").hidden = n !== STEPS.length - 1;
    f.scrollIntoView({ behavior: "smooth", block: "start" });
    const first = $(`.step[data-step="${n}"] input:not([type=checkbox]), .step[data-step="${n}"] select`, f); if (first && !first.value) first.focus({ preventScroll: true });
  };
  $("#st-next").onclick = () => { if (checks[cur]()) go(cur + 1); };
  $("#st-back").onclick = () => go(cur - 1);
  f.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.tagName === "INPUT" && cur < STEPS.length - 1) { e.preventDefault(); $("#st-next").click(); } });
  const mb = $("#more-btn"); if (mb) mb.onclick = () => { $("#more-accts").hidden = false; mb.remove(); $("#ap-youtube").focus(); };

  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (cur !== STEPS.length - 1) return;
    for (let i = 0; i < checks.length; i++) if (!checks[i]()) { if (i !== cur) { go(i); checks[i](); } return; }
    const fd = new FormData(f);
    const samples = fd.getAll("sample").map((x) => String(x).trim()).filter(Boolean);
    const btn = $("#ap-submit"); btn.disabled = true; btn.textContent = "Saving…";
    try {
      await saveApplication({ full_name: String(fd.get("full_name")).trim(), phone: String(fd.get("phone") || "").trim(), location: String(fd.get("location")).trim(), main_platform: fd.get("main_platform"), accounts: { ...accounts }, followers: Math.round(Number(fd.get("followers"))),
        avg_views: fd.get("avg_views"), niches: fd.getAll("niches"), languages: fd.getAll("languages"), samples, brand_deals: String(fd.get("brand_deals") || "").trim(), rate: fd.get("rate") || "", paid_ads: fd.get("paid_ads") || "", pitch: String(fd.get("pitch") || "").trim() });
      if (!!fd.get("email_optin") !== !!profile?.email_optin) await setEmailOptin(!!fd.get("email_optin")).catch(() => {});
      toast(app ? "Your application is updated." : "Application sent. You're in the Grove creator pool!");
      setTimeout(() => location.reload(), 900);
    } catch (x) { btn.disabled = false; btn.textContent = app ? "Save changes" : "Send application"; fail("Couldn't save your application. " + x.message); }
  });
}
main();
