/* LifePulse Atlas for phones and browsers. Screens, daily streak, quote of the day and sounds.
 * Works with TalkBack (Android) and VoiceOver (iPhone): real buttons, headings and labels,
 * every result is announced, and focus moves into and out of pop-ups.
 * GNU AGPL v3 or later.
 */
"use strict";

const WORLD = window.WORLD_DATA;
const SAVE_KEY = "lifepulse-save-v1";
const META_KEY = "lifepulse-meta-v1"; // settings and streak; kept when you start a new life
const NATIVE = window.AppNative || null; // set by the Android and iPhone apps

const $ = (id) => document.getElementById(id);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
// Leading emoji are hidden from screen readers, so TalkBack says "Jobs", not "briefcase, Jobs".
function setLabel(elm, text) {
  const m = text.match(/^(\S+)\s+([\s\S]*)$/);
  elm.textContent = "";
  if (m && !/[A-Za-z0-9$]/.test(m[1])) {
    const icon = el("span", "icon", m[1]);
    icon.setAttribute("aria-hidden", "true");
    elm.append(icon, " " + m[2]);
  } else elm.textContent = text;
}
function button(text, onClick) {
  const b = el("button");
  b.type = "button";
  setLabel(b, text);
  b.addEventListener("click", onClick);
  return b;
}

// ------------------------------------------------------------------ saving
let life = new Life(WORLD);
let meta = loadMeta();

function loadMeta() {
  const m = { speech: null, sounds: true, large_text: false, contrast: false, rate: 1,
    streak: 0, best_streak: 0, last_visit: null, daily_sound_day: null };
  try { Object.assign(m, JSON.parse(localStorage.getItem(META_KEY)) || {}); } catch (e) { /* defaults */ }
  return m;
}
function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) { /* ignore */ } }
function save() {
  if (!life.life_started) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(life)); } catch (e) { say("Warning: your life could not be saved on this device."); }
}
function loadLife() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return false;
  try {
    const l = new Life(WORLD);
    l.load(JSON.parse(raw));
    if (!l.life_started) return false;
    life = l;
    return true;
  } catch (e) {
    localStorage.setItem(SAVE_KEY + "-unreadable", raw);
    localStorage.removeItem(SAVE_KEY);
    return false;
  }
}

// ------------------------------------------------------------------ daily streak and quote
function todayStr(offset = 0) {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function quoteOfTheDay() {
  const d = new Date();
  const n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  const [t, who] = window.DAILY_QUOTES[n % window.DAILY_QUOTES.length];
  return `“${t}”` + (who ? ` — ${who}` : "");
}
function streakBonus() { return 10 * Math.min(meta.streak, 7); }
function checkStreak() {
  const today = todayStr();
  if (meta.last_visit === today) return null;
  const last = meta.last_visit;
  meta.streak = last === todayStr(-1) ? meta.streak + 1 : 1;
  meta.best_streak = Math.max(meta.best_streak, meta.streak);
  meta.last_visit = today;
  saveMeta();
  const start = last && meta.streak === 1 ? "Your streak started over. " : "";
  let bonus = "";
  if (life.life_started) {
    life.earnMoney(streakBonus(), "Daily streak bonus");
    save();
    bonus = ` You get a ${life.money(streakBonus())} bonus.`;
  }
  return `${start}Daily streak: ${plural(meta.streak, "day")} in a row!${bonus} Come back tomorrow to keep it going.`;
}
function streakText() { return `🔥 Daily streak: ${plural(meta.streak, "day")} · Best: ${meta.best_streak}`; }

// ------------------------------------------------------------------ speech and announcements
const Speech = {
  available() { return !!NATIVE || "speechSynthesis" in window; },
  say(text) {
    const rate = Number(meta.rate) || 1;
    if (NATIVE) { try { NATIVE.speak(text, rate); } catch (e) { /* ignore */ } return; }
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = rate;
    speechSynthesis.speak(u);
  },
  stop() {
    if (NATIVE) { try { NATIVE.stop(); } catch (e) { /* ignore */ } return; }
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  },
};
function nativeScreenReader() {
  try { return !!(NATIVE && NATIVE.isScreenReaderOn()); } catch (e) { return false; }
}

let announceTimer = null;
function say(text, sound) {
  if (sound) Sounds.play(sound);
  $("status").textContent = text;
  const live = $("dlg").open ? $("dlg-live") : $("status");
  if (live.id === "dlg-live") live.textContent = text;
  const voiceOn = !!meta.speech;
  // With TalkBack or VoiceOver on in the phone apps, the app announces; the page stays quiet.
  const nativeSR = nativeScreenReader();
  for (const id of ["status", "dlg-live"]) $(id).setAttribute("aria-live", nativeSR ? "off" : "polite");
  if (nativeSR && !voiceOn) {
    try { NATIVE.announce(text); } catch (e) { /* ignore */ }
  } else {
    clearTimeout(announceTimer);
    live.textContent = "";
    announceTimer = setTimeout(() => { live.textContent = text; }, 80);
  }
  if (voiceOn) Speech.say(text);
}

// Show the result of a game action: [ok, message].
function result(res, goodSound = "good") {
  refresh();
  save();
  say(res[1], res[0] ? goodSound : "bad");
}

// ------------------------------------------------------------------ pop-ups
const dlg = $("dlg");
let dlgCancel = null;

function openDialog(title, onCancel) {
  dlgCancel = onCancel || null;
  $("dlg-title").textContent = title;
  $("dlg-body").innerHTML = "";
  $("dlg-live").textContent = "";
  $("dlg-close").hidden = false;
  if (!dlg.open) dlg.showModal();
  Sounds.play("open");
  return $("dlg-body");
}
function closeDialog() { dlgCancel = null; if (dlg.open) dlg.close(); }
function cancelDialog() { const cb = dlgCancel; closeDialog(); if (cb) cb(); }
dlg.addEventListener("cancel", (e) => { e.preventDefault(); cancelDialog(); });
$("dlg-close").addEventListener("click", cancelDialog);
function focusLater(elm) { setTimeout(() => { if (elm && dlg.open) elm.focus(); }, 60); }

function choose(title, prompt, options) {
  return new Promise((resolve) => {
    const body = openDialog(title, () => resolve(null));
    body.append(el("p", "question", prompt));
    const list = el("div", "choices");
    options.forEach((o, i) => list.append(button(`${i + 1}. ${o}`, () => { closeDialog(); resolve(i); })));
    body.append(list);
    focusLater(list.firstChild);
    say(prompt);
  });
}

function alertBox(title, text) {
  const body = openDialog(title);
  body.append(el("p", "", text));
  focusLater($("dlg-close"));
  say(text);
}

function radioGroup(legend, name, options, checked = 0) {
  const fs = el("fieldset");
  fs.append(el("legend", "", legend));
  options.forEach((o, i) => {
    const row = el("div", "radio");
    const input = el("input");
    input.type = "radio"; input.name = name; input.id = `${name}-${i}`; input.value = String(i);
    if (i === checked) input.checked = true;
    const lab = el("label", "", o); lab.htmlFor = input.id;
    row.append(input, lab);
    fs.append(row);
  });
  return fs;
}
const radioValue = (form, name) => Number((form.querySelector(`input[name="${name}"]:checked`) || { value: 0 }).value);

function selectField(labelText, id, options) {
  const wrap = el("div", "field");
  const lab = el("label", "", labelText); lab.htmlFor = id;
  const sel = el("select"); sel.id = id;
  options.forEach((o) => { const opt = el("option", "", o); opt.value = o; sel.append(opt); });
  wrap.append(lab, sel);
  return wrap;
}

// ------------------------------------------------------------------ sections
function showTab(name, focusHeading = true) {
  document.querySelectorAll("main > section").forEach((s) => { s.hidden = s.id !== name; });
  document.querySelectorAll("#tabs button").forEach((b) => {
    if (b.dataset.tab === name) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  if (focusHeading) {
    window.scrollTo(0, 0);
    const h = document.querySelector(`#${name} h2`);
    if (h) h.focus();
  }
}
function currentTab() {
  const s = document.querySelector("main > section:not([hidden])");
  return s ? s.id : "home";
}

// ------------------------------------------------------------------ screen
function fundsText() {
  const s = life;
  return s.shared_finances
    ? `Joint household account ${s.money(s.joint_household_cash)} (personal ${s.money(s.personal_cash)})`
    : `Cash ${s.money(s.personal_cash)}`;
}

function statusText() {
  const s = life;
  if (!s.life_started) return "No life started yet. Use Start a new life on the Home page.";
  const job = s.current_job ? `${s.current_job.title} at ${s.currency}${s.current_job.hourly_pay} an hour` : "Unemployed";
  const lic = s.has_license ? "Full driver's license" : s.has_permit ? "Learner's permit" : "No driver's license";
  return `${s.player_name}, ${s.life_stage}, age ${s.age}. Day ${s.day}, ${s.formatHour()}, in ${s.city_name}. ` +
    `${fundsText()}. Energy ${s.energy} percent. Mental health ${s.mental_health} percent. Job: ${job}. ` +
    `Education: ${s.education_level}, school progress ${s.school_progress} percent. ${lic}. ` +
    `Vehicle: ${s.vehicle || "none"}. Phone: ${s.carrier}, ${s.phone_active ? "active" : "suspended"}. ` +
    `Bank: ${s.bank_name}, credit score ${s.credit_score}. Tomorrow's focus: ${s.tomorrow_focus}.`;
}

function refresh() {
  const s = life;
  const c = s.currency;
  $("bar-line").textContent = s.life_started
    ? `${s.player_name} · ${s.life_stage}, age ${s.age} · Day ${s.day}, ${s.formatHour()} · ${fundsText()} · Energy ${s.energy}% · Mood ${s.mental_health}%`
    : "No life started yet";

  const dl = $("summary");
  dl.innerHTML = "";
  const rows = s.life_started ? [
    ["Name", `${s.player_name} (${s.life_stage}, age ${s.age})`],
    ["Day", `Day ${s.day}, ${s.formatHour()}`],
    ["City", s.city_name],
    ["Money", fundsText()],
    ["Energy", `${s.energy}%`],
    ["Mental health", `${s.mental_health}%`],
    ["Housing", `${s.housing} (${s.money(s.monthly_rent)} a month)`],
    ["Education", `${s.education_level} (progress ${s.school_progress}%)`],
    ["Job", s.current_job ? `${s.current_job.title} (${c}${s.current_job.hourly_pay} an hour)` : "Unemployed. Visit Jobs."],
    ["Driving", s.has_license ? "Full driver's license" : s.has_permit ? "Learner's permit" : "None"],
    ["Vehicle", s.vehicle || "None (walking and local transit)"],
    ["Phone", `${s.carrier}, ${s.phone_plan} (${s.phone_active ? "active" : "SUSPENDED"})`],
    ["Bank", `${s.bank_name}, credit score ${s.credit_score}`],
    ["Tomorrow's focus", s.tomorrow_focus],
  ] : [["Life", "Not started yet. Press Start a new life."]];
  for (const [k, v] of rows) { dl.append(el("dt", "", k), el("dd", "", v)); }

  $("streak").textContent = streakText();
  $("quote").textContent = quoteOfTheDay();

  // Jobs
  $("job-now").textContent = s.current_job ? `Your job: ${s.current_job.title}. Shifts worked: ${s.shifts_worked}.` : "You don't have a job yet.";
  const jl = $("job-list"); jl.innerHTML = "";
  WORLD.jobs.forEach((j) => {
    const mine = s.current_job && s.current_job.id === j.id;
    const b = button(`${mine ? "✅ Your job: " : "Take job: "}${j.title}. ${j.employer_type}. ${c}${j.hourly_pay} an hour, ` +
      `${j.shift_hours}-hour shifts. Minimum age ${j.min_age}. ${j.requires_license ? "Needs a driver's license." : "No license needed."} ` +
      `Education: ${j.education_required}.`, () => act(() => life.selectJob(j), "cash"));
    if (mine) b.setAttribute("aria-current", "true");
    jl.append(b);
  });

  // City
  const ci = s.city_info;
  $("city-info").textContent = `You live in ${s.city_name}. Transit: ${ci.transit_quality}. Driving age: ${ci.driving_age}. ` +
    `Mall: ${ci.mall}. Car dealership: ${ci.dealership}. Schools and colleges: ${ci.schools.join(", ")}.`;
  const cl = $("carrier-list"); cl.innerHTML = "";
  ci.carriers.forEach((cr, i) => cl.append(button(
    `${cr.name === s.carrier ? "✅ Current: " : "Switch to "}${cr.name}, ${cr.plan}, ${c}${cr.monthly_cost} a month, signal ${cr.signal} of 5`,
    () => act(() => life.switchCarrier(i), "message"))));
  const bl = $("bank-list"); bl.innerHTML = "";
  ci.banks.forEach((bk, i) => bl.append(button(
    `${bk.name === s.bank_name ? "✅ Current: " : "Open an account at "}${bk.name}. Needs credit score ${bk.min_credit}. Loan rate ${bk.apr}%.`,
    () => act(() => life.switchBank(i), "cash"))));
  setLabel($("mall-btn"), `🛍️ Visit ${ci.mall}: shop and lift your mood (${c}60, 2 hours)`);
  const ml = $("move-list"); ml.innerHTML = "";
  Object.keys(WORLD.preset_cities).filter((n) => n !== s.city_name).forEach((n) =>
    ml.append(button(`✈️ Move to ${n}`, () => act(() => life.relocate(n), "levelup"))));

  // DMV
  $("dmv-status").textContent = `Permit: ${s.has_permit ? "yes" : "no"}. Full license: ${s.has_license ? "yes" : "no"}. ` +
    `Vehicle: ${s.vehicle || "none"}. Minimum driving age here: ${ci.driving_age}.`;
  $("dealer-name").textContent = `${ci.dealership}`;
  const cars = $("car-list"); cars.innerHTML = "";
  WORLD.vehicles.forEach((v) => cars.append(button(
    `🚙 Buy ${v.name}: ${c}${v.price}, insurance ${c}${v.monthly_insurance} a month`,
    () => act(() => life.buyVehicle(v), "cash"))));

  // Family
  const fam = $("family-status"); fam.innerHTML = "";
  const lines = [];
  if (s.relationship_status === "Married") {
    lines.push(`Married to ${s.partner_name}. Bond ${s.relationship_score} out of 100.`);
    lines.push(`Living together in ${s.housing}.`);
    lines.push(`Shared money: your spouse (${s.partner_job}) adds ${s.money(s.partner_daily_income)} a day to the joint account.`);
    lines.push(s.is_pregnant
      ? `Expecting a baby (${s.pregnancy_mode === "9_days" ? "9-day" : "9-month"} pregnancy): day ${s.pregnancy_progress} of ${s.pregnancy_target}.`
      : "Not expecting a baby right now.");
    lines.push(s.children.length
      ? "Children: " + s.children.map((k) => `${k.name} (${k.stage}, ${k.age_days} days old, care ${k.care_score}%)`).join("; ") + "."
      : "No children yet.");
  } else if (s.partner_name) {
    lines.push(`Dating ${s.partner_name}. Bond ${s.relationship_score} out of 100.`);
    lines.push("Reach a bond of 70 and age 18 to get married, move in together, share money and start a family.");
  } else {
    lines.push("Single. Meet someone to start dating!");
  }
  lines.forEach((t) => fam.append(el("p", "", t)));

  // Texts
  const to = $("text-to");
  const keep = to.value;
  to.innerHTML = "";
  const contacts = (s.partner_name ? [s.partner_name] : []).concat(["Mom", "Best Friend"]);
  contacts.forEach((n) => { const o = el("option", "", n); o.value = n; to.append(o); });
  if (contacts.includes(keep)) to.value = keep;
  const tl = $("text-list"); tl.innerHTML = "";
  s.messages.slice().reverse().forEach(([from, body]) => {
    const li = el("li");
    const who = el("span", from.startsWith("You") ? "me" : "", `${from}: `);
    li.append(who, body);
    tl.append(li);
  });
  if (!s.messages.length) tl.append(el("li", "", "No messages yet."));

  // Log
  const ll = $("log-list"); ll.innerHTML = "";
  s.event_log.forEach((t) => ll.append(el("li", "", t)));
  if (!s.event_log.length) ll.append(el("li", "", "Nothing has happened yet."));
}

// ------------------------------------------------------------------ actions
function needLife() {
  if (life.life_started) return true;
  say("Start a life first. Press Start a new life on the Home page.", "bad");
  showTab("home");
  return false;
}
function act(fn, goodSound) {
  if (!needLife()) return;
  result(fn(), goodSound);
}

const A = {};
A.status = () => say(statusText());
A.daily = () => say(`${streakText()}. Quote of the day: ${quoteOfTheDay()} Today's sound is ${Sounds.dailyName()}.`);
A.dailySound = () => {
  if (!meta.sounds) { say("Sound effects are off. Turn them on in Settings."); return; }
  Sounds.playDaily();
  say(`Today's sound is ${Sounds.dailyName()}.`);
};
A.work = () => act(() => life.workShift(), "cash");
A.study = () => {
  if (!needLife()) return;
  const res = life.studySchool();
  result(res, res[2] ? "levelup" : "good");
};
A.mall = () => act(() => life.visitMall(), "cash");
A.date = () => act(() => life.meetAndDate(), "good");
A.marry = () => act(() => life.marry(), "levelup");
A.baby9d = () => act(() => life.startPregnancy("9_days"), "good");
A.baby9m = () => act(() => life.startPregnancy("9_months"), "good");
A.parent = () => act(() => life.careForChildren(), "good");

A.help = () => alertBox("How to play LifePulse Atlas",
  "Live a whole life, one day at a time. On Home, work shifts, study, and end each day with the nightly questions. " +
  "Jobs lets you choose a career. City has your phone carrier, bank, the mall, and moving anywhere in the world. " +
  "DMV and Cars has the permit test, road test and car dealership. Family is for dating, marriage, and raising children. " +
  "Texts lets you message your family and partner. Life Log lists everything that happened. " +
  "Open the app every day to grow your daily streak and earn a cash bonus, and hear the quote and sound of the day. " +
  "Your life saves automatically.");

async function dmvTest(kind) {
  if (!needLife()) return;
  const s = life;
  let questions;
  if (kind === "permit") {
    if (s.age < s.city_info.driving_age) { say(`The minimum driving age in ${s.city_name} is ${s.city_info.driving_age}.`, "bad"); return; }
    const [ok, msg] = s.spendMoney(25, "DMV Written Permit Test fee");
    if (!ok) { result([ok, msg]); return; }
    questions = WORLD.dmv_questions.map((q) => [q.question, q.options, q.answer_index]);
  } else {
    if (!s.has_permit) { say("Pass the written permit test first!", "bad"); return; }
    const [ok, msg] = s.spendMoney(40, "DMV Road Test fee");
    if (!ok) { result([ok, msg]); return; }
    questions = WORLD.road_test_scenarios.map((q) => [q.prompt, q.options, q.answer_index]);
  }
  refresh(); save();
  let score = 0;
  const title = kind === "permit" ? "DMV written test" : "DMV road test";
  for (let i = 0; i < questions.length; i++) {
    const [q, opts, ans] = questions[i];
    const pick = await choose(`${title}: question ${i + 1} of ${questions.length}`, q, opts);
    if (pick === null) {
      say(`You left the ${kind === "permit" ? "written" : "road"} test. The fee is not refunded. You can try again any time.`, "bad");
      return;
    }
    if (pick === ans) score++;
  }
  let res;
  if (kind === "permit") {
    if (score * 3 >= questions.length * 2) {
      s.has_permit = true;
      res = [true, `Passed the DMV written test (${score} of ${questions.length})! You earned your learner's permit.`];
    } else res = [false, `Scored ${score} of ${questions.length} on the written test. Study the road rules and try again!`];
  } else if (score === questions.length) {
    s.has_license = true;
    res = [true, "Passed the DMV road test! You now have your full driver's license!"];
  } else res = [false, "Road test not passed. Practice safe merging and crosswalk stops, then try again."];
  s.log(res[1]);
  result(res, "levelup");
}
A.permitTest = () => dmvTest("permit");
A.roadTest = () => dmvTest("road");

function endOfDayDialog() {
  if (!needLife()) return;
  const s = life;
  const body = openDialog(`End of day ${s.day}: nightly questions`, () => say("You stayed up a little longer."));
  body.append(el("p", "", `Daily wrap-up for ${s.player_name} in ${s.city_name}. Earned today ${s.money(s.today_earned)}. ` +
    `Spent today ${s.money(s.today_spent)}. Total money ${s.money(s.totalFunds())}.`));
  const form = el("form");
  const moods = ["Great & Energized", "Steady & Normal", "Stressed / Overwhelmed"];
  form.append(radioGroup("1. How did today feel overall?", "mood", ["Great and energized (mental health goes up)", "Steady and normal", "Stressed or overwhelmed"], 1));
  const contacts = (s.partner_name ? [s.partner_name] : []).concat(["Mom", "Best Friend", "Nobody"]);
  form.append(selectField("2. Who gets a goodnight text?", "eod-contact", contacts));
  const focuses = ["Balanced Day", "Work & Career", "School & Study", "Family & Parenting", "Rest & Self-Care"];
  form.append(radioGroup("3. What is your main focus tomorrow?", "focus",
    ["Balanced day", "Work and career (15% more shift pay)", "School and study (study boost)", "Family and parenting", "Rest and self-care"], 0));
  const go = el("button", "", "Finish the day and sleep");
  go.type = "submit";
  form.append(go);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const mood = moods[radioValue(form, "mood")];
    const contact = form.querySelector("#eod-contact").value;
    const focus = focuses[radioValue(form, "focus")];
    closeDialog();
    Sounds.play("sleep");
    const [summary, born] = life.completeEndOfDay(mood, contact, focus);
    refresh(); save();
    setTimeout(() => say(summary, born ? "levelup" : "alarm"), 1100);
  });
  body.append(form);
  focusLater(form.querySelector("input:checked"));
  say("End of day. Answer three questions, then press Finish the day and sleep.");
}
A.endDay = endOfDayDialog;

function newLifeDialog(first = false) {
  const body = openDialog(first ? "Welcome! Start your life" : "Start a new life",
    first ? () => say("Press Start a new life on the Home page whenever you're ready.") : () => say("Kept your current life."));
  if (!first && life.life_started) {
    body.append(el("p", "", `Your current life as ${life.player_name} (day ${life.day}) will be replaced and cannot be resumed.`));
  }
  const form = el("form");
  const nameWrap = el("div", "field");
  const nameLab = el("label", "", "Your name"); nameLab.htmlFor = "nl-name";
  const name = el("input"); name.id = "nl-name"; name.value = "Alex"; name.autocomplete = "off"; name.maxLength = 30;
  nameWrap.append(nameLab, name);
  form.append(nameWrap);
  const stages = ["Child", "Teen", "Adult"];
  form.append(radioGroup("Starting life stage", "stage", [
    "Child, age 10: school, allowance, childhood",
    "Teen, age 16: high school, starter jobs, driver's permit",
    "Adult, age 21: apartment, careers, marriage and family"], 2));
  const presets = Object.keys(WORLD.preset_cities);
  form.append(selectField("Where in the world do you want to live?", "nl-city", presets.concat(["Somewhere else (type it below)"])));
  const otherWrap = el("div", "field");
  const otherLab = el("label", "", "Other city and country (if you chose Somewhere else)"); otherLab.htmlFor = "nl-other";
  const other = el("input"); other.id = "nl-other"; other.autocomplete = "off"; other.placeholder = "For example: Paris, France";
  otherWrap.append(otherLab, other);
  form.append(otherWrap);
  const go = el("button", "", "Start my life"); go.type = "submit";
  form.append(go);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const sel = form.querySelector("#nl-city").value;
    const city = presets.includes(sel) ? sel : other.value.trim();
    if (!city) { say("Type the city you want to live in, or choose one from the list."); other.focus(); return; }
    const stage = stages[radioValue(form, "stage")];
    closeDialog();
    life = new Life(WORLD);
    life.configureNewLife(name.value, stage, city);
    refresh(); save();
    showTab("home");
    say(`Started a new life as ${life.player_name}, ${stage}, age ${life.age}, living in ${life.city_name}. Your life saves automatically.`, "levelup");
  });
  body.append(form);
  focusLater(name);
  say(first ? "Welcome to LifePulse Atlas. Type your name, choose your life stage and where you want to live, then press Start my life."
    : "Start a new life. Type your name, choose your life stage and city, then press Start my life. Or press Close to keep your current life.");
}
A.newLife = () => newLifeDialog(false);

$("text-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!needLife()) return;
  const res = life.sendText($("text-to").value, $("text-body").value);
  if (res[0]) $("text-body").value = "";
  result(res, "message");
  $("text-body").focus();
});
$("move-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!needLife()) return;
  const res = life.relocate($("move-city").value);
  if (res[0]) $("move-city").value = "";
  result(res, "levelup");
});

// ------------------------------------------------------------------ settings
function applySettings() {
  document.documentElement.classList.toggle("large", !!meta.large_text);
  document.documentElement.classList.toggle("contrast", !!meta.contrast);
  $("opt-speech").checked = !!meta.speech;
  $("opt-sounds").checked = !!meta.sounds;
  $("opt-large").checked = !!meta.large_text;
  $("opt-contrast").checked = !!meta.contrast;
  $("opt-rate").value = meta.rate || 1;
  $("rate-out").textContent = `${Number(meta.rate || 1).toFixed(1)} times normal speed`;
  $("opt-rate").setAttribute("aria-valuetext", $("rate-out").textContent);
  Sounds.setEnabled(!!meta.sounds);
}
function setupSettings() {
  const bind = (id, key, label) => $(id).addEventListener("change", (e) => {
    meta[key] = e.target.checked;
    saveMeta(); applySettings();
    say(`${label} ${meta[key] ? "on" : "off"}.`, "tap");
  });
  bind("opt-speech", "speech", "LifePulse voice");
  bind("opt-sounds", "sounds", "Sound effects");
  bind("opt-large", "large_text", "Large text");
  bind("opt-contrast", "contrast", "High contrast");
  $("opt-rate").addEventListener("change", (e) => {
    meta.rate = Number(e.target.value);
    saveMeta(); applySettings();
    if (meta.speech) Speech.say("This is how fast I talk.");
  });
  if (!Speech.available()) {
    $("opt-speech").disabled = true;
    $("speech-hint").textContent = "This device has no built-in voice. TalkBack and VoiceOver still read everything.";
  }
}

// ------------------------------------------------------------------ start
window.petPalsBack = window.appBack = () => {
  if (dlg.open) { cancelDialog(); return true; }
  if (currentTab() !== "home") { showTab("home"); return true; }
  return false;
};

document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-act]");
  if (b && A[b.dataset.act]) { A[b.dataset.act](); return; }
  const t = e.target.closest("button[data-tab]");
  if (t) { Sounds.play("tap"); showTab(t.dataset.tab); }
});

document.addEventListener("keydown", (e) => {
  if (dlg.open) return;
  if (e.altKey && /^[1-8]$/.test(e.key)) {
    e.preventDefault();
    showTab(["home", "jobs", "city", "dmv", "family", "texts", "log", "settings"][Number(e.key) - 1]);
  } else if (e.key === "F1") { e.preventDefault(); A.help(); }
  else if (e.key === "F2") { e.preventDefault(); say($("status").textContent); }
  else if (e.key === "F5") { e.preventDefault(); A.status(); }
  else if (e.key === "Escape") Speech.stop();
});

// Sound can only start after the first tap or key press. Then play today's sound once a day.
function firstTouch() {
  document.removeEventListener("pointerdown", firstTouch, true);
  document.removeEventListener("keydown", firstTouch, true);
  Sounds.unlock();
  if (meta.sounds && meta.daily_sound_day !== todayStr()) {
    meta.daily_sound_day = todayStr();
    saveMeta();
    setTimeout(() => Sounds.playDaily(), 400);
  }
}
document.addEventListener("pointerdown", firstTouch, true);
document.addEventListener("keydown", firstTouch, true);

document.addEventListener("visibilitychange", () => {
  if (document.hidden) { save(); Speech.stop(); return; }
  const msg = checkStreak(); // the app may stay open past midnight
  if (msg) { refresh(); say(`${msg} New quote of the day: ${quoteOfTheDay()}`, "streak"); }
});

async function start() {
  document.querySelectorAll("button[data-act], button[data-tab]").forEach((b) => setLabel(b, b.textContent.trim()));
  const h1 = document.querySelector("h1");
  setLabel(h1, h1.textContent.trim());
  setupSettings();
  const resumed = loadLife();
  const streakMsg = checkStreak();
  if (meta.speech === null) {
    if (NATIVE) meta.speech = !nativeScreenReader();
    else if (Speech.available()) {
      const i = await choose("Welcome to LifePulse Atlas!",
        "Should LifePulse read results out loud with its own voice? Choose No if you use VoiceOver or TalkBack.",
        ["Yes, read results aloud", "No, I use a screen reader or want it quiet"]);
      meta.speech = i === 0;
    } else meta.speech = false;
    saveMeta();
  }
  applySettings();
  refresh();
  const quote = `Quote of the day: ${quoteOfTheDay()}`;
  if (streakMsg) setTimeout(() => Sounds.play("streak"), 300);
  if (resumed) {
    say(`Welcome back, ${life.player_name}! Day ${life.day}, ${life.formatHour()}, in ${life.city_name}. ${streakMsg || ""} ${quote}`);
  } else {
    say(`${streakMsg || ""} ${quote}`);
    setTimeout(() => newLifeDialog(true), 300);
  }
}

start();
