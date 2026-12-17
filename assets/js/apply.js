import { myProfile, myApplication, saveApplication, PLATFORMS, TIERS, tierOf } from "./api.js?v=s2";
import { $, $$, esc, mountHeader, toast, badgeHTML } from "./ui.js?v=s2";

const NICHES = ["Lifestyle", "Productivity", "Tech", "Student life", "Work & career", "Comedy", "Family & parenting", "Food", "Travel", "Beauty & fashion", "Fitness", "Gaming", "Finance", "Education"];
const LANGS = ["English", "Tagalog", "Taglish", "Bisaya", "Spanish", "Other"];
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
      <ul class="apply-points"><li>Free to apply, any size from 1K followers</li><li>You get a creator badge based on your followers</li><li>You can update your details any time</li></ul>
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
  root.innerHTML = `<div class="apply-page">${intro}${status}
  <form id="apply-form" class="card apply-form" novalidate>
    <h2>About you</h2>
    <div class="row2">
      <div class="field"><label for="ap-name">Full name *</label><input id="ap-name" name="full_name" required maxlength="80" value="${esc(a.full_name || profile?.display_name || "")}" autocomplete="name"></div>
      <div class="field"><label for="ap-email">Email</label><input id="ap-email" value="${esc(profile?.email || "")}" disabled><span class="hint">From your account. We'll email offers here.</span></div>
    </div>
    <div class="row2">
      <div class="field"><label for="ap-phone">Mobile or WhatsApp number</label><input id="ap-phone" name="phone" maxlength="30" inputmode="tel" autocomplete="tel" value="${esc(a.phone || "")}" placeholder="+63 9xx xxx xxxx"></div>
      <div class="field"><label for="ap-loc">Where you're based *</label><input id="ap-loc" name="location" required maxlength="80" value="${esc(a.location || "")}" placeholder="City, country"></div>
    </div>

    <h2>Your accounts</h2>
    <p class="hint">Add the link to every account you post on. We open these to check your followers.</p>
    <div class="apply-accts">${PLATFORMS.map(([k, l]) => `<div class="field acct"><label for="ap-${k}"><img class="plat-ic" src="assets/img/social/${k}.svg" alt="" width="18" height="18"> ${l}</label><input id="ap-${k}" name="acc_${k}" type="url" inputmode="url" placeholder="${PH[k]}" value="${esc(acc[k] || "")}"></div>`).join("")}</div>
    <div class="row2">
      <div class="field"><label for="ap-main">Main platform *</label><select id="ap-main" name="main_platform" required><option value="">Choose one</option>${PLATFORMS.map(([k, l]) => `<option value="${k}" ${a.main_platform === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      <div class="field"><label for="ap-fol">Followers on your main platform *</label><input id="ap-fol" name="followers" type="number" min="0" step="1" inputmode="numeric" required value="${esc(a.followers ?? "")}" placeholder="12500"><span class="hint" id="ap-tier" aria-live="polite">${esc(tierLine(tierOf(a.followers)))}</span></div>
    </div>
    <div class="field"><label for="ap-views">Average views per video, last 30 days *</label><select id="ap-views" name="avg_views" required><option value="">Choose one</option>${VIEWS.map((v) => `<option ${a.avg_views === v ? "selected" : ""}>${v}</option>`).join("")}</select></div>

    <h2>Your content</h2>
    <fieldset class="field"><legend>Your niche * <span class="faint small">(up to 3)</span></legend><div class="pill-checks" data-max="3">${chk("niches", NICHES, a.niches || [])}</div></fieldset>
    <fieldset class="field"><legend>Languages you create in *</legend><div class="pill-checks">${chk("languages", LANGS, a.languages || [])}</div></fieldset>
    <div class="field"><label for="ap-s1">Links to 2–3 of your best videos *</label>
      ${[0, 1, 2].map((i) => `<input id="ap-s${i + 1}" name="sample" type="url" inputmode="url" placeholder="https://" value="${esc((a.samples || [])[i] || "")}" ${i ? 'style="margin-top:8px"' : ""} aria-label="Video link ${i + 1}">`).join("")}</div>
    <div class="field"><label for="ap-deals">Brands you've worked with</label><input id="ap-deals" name="brand_deals" maxlength="300" value="${esc(a.brand_deals || "")}" placeholder="Leave blank if none yet"></div>

    <h2>Working with brands</h2>
    <div class="row2">
      <div class="field"><label for="ap-rate">Your usual rate per short video</label><input id="ap-rate" name="rate" maxlength="120" value="${esc(a.rate || "")}" placeholder="e.g. ₱2,000–₱3,500"><span class="hint">Optional. A range is fine.</span></div>
      <div class="field"><label for="ap-ads">Can brands run your videos as paid ads?</label><select id="ap-ads" name="paid_ads">${["", "Yes", "Depends on terms", "No"].map((v) => `<option value="${v}" ${a.paid_ads === v ? "selected" : ""}>${v || "Choose one"}</option>`).join("")}</select></div>
    </div>
    <div class="field"><label for="ap-pitch">Tell brands about your content</label><textarea id="ap-pitch" name="pitch" maxlength="600" rows="3" placeholder="Who watches you, what your videos are like, what you'd love to make">${esc(a.pitch || "")}</textarea></div>

    <div class="apply-agree">
      <label class="check"><input type="checkbox" name="agree_real" ${app ? "checked" : ""}> <span>My follower count is real. I understand accounts with bought or fake followers are removed. *</span></label>
      <label class="check"><input type="checkbox" name="agree_terms" ${app ? "checked" : ""}> <span>I agree to the <a href="terms.html" target="_blank">Terms</a> and <a href="privacy.html" target="_blank">Privacy Policy</a>, and I'll label paid posts with #ad or the paid-partnership tag. *</span></label>
    </div>
    <p class="msg err" id="ap-err" role="alert" hidden></p>
    <button class="btn" type="submit" id="ap-submit">${app ? "Save changes" : "Send application"}</button>
  </form></div>`;

  const f = $("#apply-form");
  $("#ap-fol").addEventListener("input", (e) => { $("#ap-tier").textContent = tierLine(tierOf(e.target.value)) || (e.target.value ? "Grove's pool starts at 1K followers." : ""); });
  $$(".pill-checks[data-max]").forEach((g) => g.addEventListener("change", () => {
    const on = $$("input:checked", g), max = Number(g.dataset.max);
    $$("input", g).forEach((i) => (i.disabled = !i.checked && on.length >= max));
  }));
  $$(".pill-checks[data-max]").forEach((g) => g.dispatchEvent(new Event("change")));

  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("#ap-err"), fail = (m, el) => { err.textContent = m; err.hidden = false; if (el) el.focus(); };
    err.hidden = true;
    const fd = new FormData(f);
    const accounts = {};
    for (const [k, l] of PLATFORMS) {
      const v = String(fd.get("acc_" + k) || "").trim(); if (!v) continue;
      let u; try { u = new URL(v); } catch (x) { return fail(`Check your ${l} link. Paste the full link, starting with https://`, $("#ap-" + k)); }
      if (u.protocol !== "https:" || !HOSTS[k].test(u.hostname.replace(/^(www|m|vt|vm)\./, ""))) return fail(`That doesn't look like a ${l} link.`, $("#ap-" + k));
      accounts[k] = u.href;
    }
    const main_platform = fd.get("main_platform"), followers = Math.round(Number(fd.get("followers")));
    const samples = fd.getAll("sample").map((s) => String(s).trim()).filter(Boolean);
    const niches = fd.getAll("niches"), languages = fd.getAll("languages");
    if (String(fd.get("full_name")).trim().length < 2) return fail("Enter your full name.", $("#ap-name"));
    if (!String(fd.get("location")).trim()) return fail("Tell us where you're based.", $("#ap-loc"));
    if (!Object.keys(accounts).length) return fail("Add at least one account link.", $("#ap-tiktok"));
    if (!main_platform) return fail("Choose your main platform.", $("#ap-main"));
    if (!accounts[main_platform]) return fail("Add the link to your main platform account too.", $("#ap-" + main_platform));
    if (!(followers >= 0) || !fd.get("followers")) return fail("Enter your follower count on your main platform.", $("#ap-fol"));
    if (followers < 1000) return fail("The Grove pool starts at 1,000 followers. You can still join live campaigns, and apply here once you reach 1K.", $("#ap-fol"));
    if (!fd.get("avg_views")) return fail("Choose your average views.", $("#ap-views"));
    if (!niches.length) return fail("Pick at least one niche.");
    if (!languages.length) return fail("Pick at least one language.");
    if (samples.length < 2) return fail("Add links to at least 2 of your videos.", $("#ap-s1"));
    if (samples.some((s) => !/^https:\/\/\S+\.\S+/.test(s))) return fail("Check your video links. Each one should start with https://", $("#ap-s1"));
    if (!fd.get("agree_real") || !fd.get("agree_terms")) return fail("Tick both boxes to send your application.");
    const btn = $("#ap-submit"); btn.disabled = true; btn.textContent = "Saving…";
    try {
      await saveApplication({ full_name: String(fd.get("full_name")).trim(), phone: String(fd.get("phone") || "").trim(), location: String(fd.get("location")).trim(), main_platform, accounts, followers,
        avg_views: fd.get("avg_views"), niches, languages, samples, brand_deals: String(fd.get("brand_deals") || "").trim(), rate: String(fd.get("rate") || "").trim(), paid_ads: fd.get("paid_ads") || "", pitch: String(fd.get("pitch") || "").trim() });
      toast(app ? "Your application is updated." : "Application sent. You're in the Grove creator pool!");
      setTimeout(() => location.reload(), 900);
    } catch (x) { btn.disabled = false; btn.textContent = app ? "Save changes" : "Send application"; fail("Couldn't save your application. " + x.message); }
  });
}
main();
