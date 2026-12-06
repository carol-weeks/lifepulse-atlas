/* LifePulse Atlas game rules for phones: a JavaScript copy of core/state.py.
 * Field names match the desktop save file. Every action returns [ok, message].
 * GNU AGPL v3 or later.
 */
"use strict";

const SAVE_VERSION = 1;
const LAST_HOUR = 26; // 2:00 AM; after that you must sleep
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
const r2 = (x) => Math.round(Number(x) * 100) / 100;

class Life {
  constructor(world) {
    this.world_data = world;
    this.player_name = "Alex";
    this.life_stage = "Adult";
    this.age = 21;
    this.day = 1;
    this.hour = 8;
    this.city_name = "Dothan, AL, USA";
    this.city_info = world.preset_cities[this.city_name];
    this.currency = this.city_info.currency;
    this.energy = 100;
    this.mental_health = 85;
    this.education_level = "High School / Trade";
    this.school_progress = 0;
    this.personal_cash = 1800.0;
    this.joint_household_cash = 0.0;
    this.credit_score = 640;
    this.bank_name = "Regions Bank";
    this.housing = "1-Bedroom Apartment";
    this.monthly_rent = 850.0;
    this.carrier = "Verizon Wireless";
    this.phone_plan = "Unlimited Plus";
    this.phone_bill = 80.0;
    this.phone_active = true;
    this.messages = [];
    this.has_permit = false;
    this.has_license = false;
    this.vehicle = null;
    this.monthly_insurance = 0.0;
    this.current_job = null;
    this.shifts_worked = 0;
    this.partner_name = null;
    this.relationship_status = "Single";
    this.relationship_score = 0;
    this.living_together = false;
    this.shared_finances = false;
    this.partner_job = "Graphic Designer";
    this.partner_daily_income = 145.0;
    this.is_pregnant = false;
    this.pregnancy_mode = null;
    this.pregnancy_progress = 0;
    this.pregnancy_target = 0;
    this.children = [];
    this.today_earned = 0.0;
    this.today_spent = 0.0;
    this.tomorrow_focus = "Balanced Day";
    this.event_log = [];
    this._late_warned = false;
    this.life_started = false;
  }

  // ------------------------------------------------------------ saving
  toJSON() {
    const out = {};
    for (const [k, v] of Object.entries(this)) if (k !== "world_data") out[k] = v;
    out.save_version = SAVE_VERSION;
    return out;
  }

  load(data) {
    if (!data || typeof data !== "object" || !("player_name" in data) || !("city_info" in data)) {
      throw new Error("not a LifePulse Atlas save");
    }
    for (const [k, v] of Object.entries(data)) if (k in this && k !== "world_data") this[k] = v;
    if (!("life_started" in data)) this.life_started = this.event_log.length > 0 || this.day > 1;
    if (this.world_data.preset_cities[this.city_name]) this.city_info = this.world_data.preset_cities[this.city_name];
    this.currency = this.city_info.currency || "$";
  }

  log(text) {
    this.event_log.unshift(`[Day ${this.day}, ${this.formatHour()}] ${text}`);
    if (this.event_log.length > 40) this.event_log.pop();
  }

  money(x) { return `${this.currency}${Number(x).toFixed(2)}`; }

  formatHour() {
    const h = this.hour % 24;
    const suffix = h < 12 ? "AM" : "PM";
    const disp = h % 12 === 0 ? 12 : h % 12;
    return `${disp}:00 ${suffix}`;
  }

  configureNewLife(name, stage, cityName) {
    this.life_started = true;
    this.player_name = (name || "").trim() || "Alex";
    this.life_stage = stage;
    this.setCity(cityName);
    if (stage === "Child") {
      Object.assign(this, { age: 10, personal_cash: 45.0, education_level: "Elementary School",
        housing: "Parents' Family Home", monthly_rent: 0.0, credit_score: 600 });
    } else if (stage === "Teen") {
      Object.assign(this, { age: 16, personal_cash: 250.0, education_level: "High School",
        housing: "Parents' Family Home (Teen Room)", monthly_rent: 0.0, credit_score: 620 });
    } else {
      Object.assign(this, { age: 21, personal_cash: 2200.0, education_level: "High School / Trade",
        housing: "Studio Apartment", monthly_rent: r2(850.0 * this.city_info.cost_of_living), credit_score: 650 });
    }
    Object.assign(this, {
      joint_household_cash: 0.0, relationship_status: "Single", partner_name: null, relationship_score: 0,
      living_together: false, shared_finances: false, children: [], is_pregnant: false, pregnancy_mode: null,
      pregnancy_progress: 0, pregnancy_target: 0, current_job: null, shifts_worked: 0, has_permit: false,
      has_license: false, vehicle: null, monthly_insurance: 0.0, school_progress: 0, phone_active: true,
      tomorrow_focus: "Balanced Day", _late_warned: false, day: 1, hour: 8, energy: 100, mental_health: 90,
      today_earned: 0.0, today_spent: 0.0, event_log: [],
    });
    this.messages = [["LifePulse Atlas", `Welcome to ${this.city_name}! Connected via ${this.carrier}.`]];
    this.log(`Started new life as a ${stage} (Age ${this.age}) in ${this.city_name}.`);
  }

  setCity(cityName) {
    cityName = (cityName || "").trim() || "Dothan, AL, USA";
    this.city_name = cityName;
    if (this.world_data.preset_cities[cityName]) {
      this.city_info = this.world_data.preset_cities[cityName];
    } else {
      const short = cityName.split(",")[0];
      this.city_info = {
        currency: "$", driving_age: 16, cost_of_living: 1.0, transit_quality: "Local Bus & Roadways",
        carriers: [
          { name: "T-Mobile", plan: "Go5G Local", monthly_cost: 65, signal: 5 },
          { name: "Verizon Wireless", plan: "Unlimited Local", monthly_cost: 75, signal: 5 },
          { name: "AT&T", plan: "Unlimited Value", monthly_cost: 65, signal: 4 },
        ],
        banks: [
          { name: `${short} Community Bank`, min_credit: 550, apr: 5.5 },
          { name: "National Metro Credit Union", min_credit: 580, apr: 4.8 },
        ],
        mall: `${short} Town Center Mall`,
        dealership: `${short} Auto Plaza`,
        schools: [`${short} High School`, `${short} Community College`, `University of ${short}`],
      };
    }
    this.currency = this.city_info.currency;
    const c = this.city_info.carriers[0];
    this.carrier = c.name;
    this.phone_plan = c.plan;
    this.phone_bill = Number(c.monthly_cost);
    this.bank_name = this.city_info.banks[0].name;
    if (this.life_stage === "Adult") {
      const base = this.living_together ? 1250.0 : 850.0;
      this.monthly_rent = r2(base * this.city_info.cost_of_living);
    }
  }

  totalFunds() {
    return this.shared_finances ? this.personal_cash + this.joint_household_cash : this.personal_cash;
  }

  spendMoney(amount, reason) {
    amount = r2(amount);
    if (this.totalFunds() < amount) return [false, `Insufficient funds for ${reason} (${this.money(amount)} needed).`];
    if (this.shared_finances && this.joint_household_cash >= amount) {
      this.joint_household_cash = r2(this.joint_household_cash - amount);
    } else if (this.shared_finances) {
      const rem = amount - this.joint_household_cash;
      this.joint_household_cash = 0.0;
      this.personal_cash = r2(this.personal_cash - rem);
    } else {
      this.personal_cash = r2(this.personal_cash - amount);
    }
    this.today_spent = r2(this.today_spent + amount);
    this.log(`Spent ${this.money(amount)} on ${reason}.`);
    return [true, `Paid ${this.money(amount)} for ${reason}.`];
  }

  earnMoney(amount, source, toJoint = false) {
    amount = r2(amount);
    if (this.shared_finances || toJoint) this.joint_household_cash = r2(this.joint_household_cash + amount);
    else this.personal_cash = r2(this.personal_cash + amount);
    this.today_earned = r2(this.today_earned + amount);
    this.log(`Earned ${this.money(amount)} from ${source}.`);
  }

  tooLate(hours) {
    if (this.hour + hours > LAST_HOUR) {
      return "It's too late for that now. End the day from the Home section to answer the nightly questions and sleep.";
    }
    return null;
  }

  advanceTime(hours, energyCost = 5) {
    this.hour += hours;
    this.energy = Math.max(0, Math.min(100, this.energy - energyCost));
    if (this.hour >= 22 && !this._late_warned) {
      this._late_warned = true;
      this.log("It is late evening. Open the End-of-Day Questionnaire to wrap up and sleep.");
    }
  }

  selectJob(job) {
    if (this.age < job.min_age) return [false, `You must be at least age ${job.min_age} for ${job.title}.`];
    if (job.requires_license && !this.has_license) return [false, `${job.title} requires a valid Driver's License from the DMV.`];
    const rank = { "None": 0, "Elementary School": 0, "High School": 1, "High School / Trade": 2, "College Degree": 3 };
    if ((rank[this.education_level] || 0) < (rank[job.education_required] || 0)) {
      return [false, `Requires education level: ${job.education_required}.`];
    }
    this.current_job = job;
    this.log(`Hired as ${job.title} (${this.currency}${job.hourly_pay}/hr).`);
    return [true, `You are now employed as ${job.title}!`];
  }

  workShift() {
    if (!this.current_job) return [false, "Choose a job in the Jobs section first."];
    const hours = this.current_job.shift_hours;
    const late = this.tooLate(hours);
    if (late) return [false, late];
    if (this.energy < hours * 5) return [false, "Too exhausted to work a full shift. Rest or complete your End-of-Day sleep."];
    let pay = this.current_job.hourly_pay * hours;
    if (this.tomorrow_focus === "Work & Career") pay = r2(pay * 1.15);
    this.earnMoney(pay, `${this.current_job.title} shift`);
    this.shifts_worked += 1;
    this.advanceTime(hours, hours * 5);
    return [true, `Worked ${hours} hours as ${this.current_job.title} and earned ${this.money(pay)}.`];
  }

  studySchool() {
    const late = this.tooLate(3);
    if (late) return [false, late];
    if (this.energy < 15) return [false, "Not enough energy to study right now."];
    this.school_progress += this.tomorrow_focus === "School & Study" ? 25 : 18;
    this.advanceTime(3, 15);
    let msg = `Studied at ${this.city_info.schools[0]}. Progress: ${this.school_progress}%.`;
    let graduated = false;
    if (this.school_progress >= 100) {
      this.school_progress = 0;
      if (["Elementary School", "None"].includes(this.education_level)) this.education_level = "High School";
      else if (this.education_level === "High School") this.education_level = "High School / Trade";
      else if (this.education_level === "High School / Trade") this.education_level = "College Degree";
      msg = `Graduated! New education level: ${this.education_level}.`;
      graduated = true;
    }
    this.log(msg);
    return [true, msg, graduated];
  }

  sendText(recipient, text) {
    if (!this.phone_active) return [false, "Phone service suspended! Pay your carrier bill in the City section."];
    recipient = (recipient || "").trim();
    if (!recipient) return [false, "Choose or type who the text is to."];
    text = (text || "").trim();
    if (!text) return [false, "Message cannot be empty."];
    this.messages.push([`You -> ${recipient}`, text]);
    let reply = "Thanks for texting! Sounds good to me.";
    if (this.partner_name && recipient === this.partner_name) {
      this.relationship_score = Math.min(100, this.relationship_score + 4);
      reply = `Love hearing from you, ${this.player_name}! Can't wait to spend time together tonight.`;
    }
    this.messages.push([recipient, reply]);
    this.advanceTime(1, 2);
    this.log(`Texted ${recipient}: '${text}'`);
    return [true, `Sent text to ${recipient}. ${recipient} replied: ${reply}`];
  }

  meetAndDate() {
    if (this.age < 16) return [false, "Focus on school and friends until you're older!"];
    const late = this.tooLate(2);
    if (late) return [false, late];
    if (!this.partner_name) {
      this.partner_name = pickOne(["Jordan", "Taylor", "Morgan", "Casey", "Riley", "Avery"]);
      this.relationship_status = "Dating";
      this.relationship_score = 45;
      this.messages.push([this.partner_name, `Hey ${this.player_name}! Had an awesome time meeting you in ${this.city_name}.`]);
      this.advanceTime(2, 10);
      this.log(`Started dating ${this.partner_name}!`);
      return [true, `You met ${this.partner_name} and started dating!`];
    }
    this.relationship_score = Math.min(100, this.relationship_score + 15);
    this.mental_health = Math.min(100, this.mental_health + 6);
    this.advanceTime(2, 10);
    this.log(`Went on a date with ${this.partner_name} (Relationship: ${this.relationship_score}/100).`);
    return [true, `Date night with ${this.partner_name}! Bond is now ${this.relationship_score} out of 100.`];
  }

  marry() {
    if (this.age < 18) return [false, "You must be at least 18 to get married."];
    if (!this.partner_name) return [false, "You need to date someone first before getting married."];
    if (this.relationship_status === "Married") return [false, `You are already married to ${this.partner_name}!`];
    if (this.relationship_score < 70) {
      return [false, `Build your bond with ${this.partner_name} to at least 70 out of 100 first (currently ${this.relationship_score}).`];
    }
    this.relationship_status = "Married";
    this.living_together = true;
    this.shared_finances = true;
    this.housing = `Shared 2-Bedroom Home in ${this.city_name}`;
    this.monthly_rent = r2(1250.0 * this.city_info.cost_of_living);
    this.joint_household_cash = r2(this.joint_household_cash + this.personal_cash + 2500.0);
    this.personal_cash = 0.0;
    this.messages.push([this.partner_name, "I'm so happy we're married, moved into our home together, and combined our finances!"]);
    this.log(`Married ${this.partner_name}! Moved in together & merged finances into Joint Household Account.`);
    return [true, `Congratulations! Married ${this.partner_name}, moved into ${this.housing}, and merged finances!`];
  }

  startPregnancy(mode) {
    if (this.relationship_status !== "Married") return [false, "Get married and set up your shared household first!"];
    if (this.is_pregnant) return [false, "You are already expecting a baby!"];
    this.is_pregnant = true;
    this.pregnancy_mode = mode;
    this.pregnancy_progress = 0;
    this.pregnancy_target = mode === "9_days" ? 9 : 270;
    const label = mode === "9_days" ? "9 Days (Fast-Track)" : "9 Months (Realistic - 270 Days)";
    this.log(`Expecting a baby with ${this.partner_name}! Selected pacing: ${label}.`);
    this.messages.push([this.partner_name, `We're having a baby! (${label}) Let's prepare the nursery together.`]);
    return [true, `Expecting a baby! Pregnancy timer set to ${label}.`];
  }

  careForChildren() {
    if (!this.children.length) return [false, "You don't have children yet."];
    const late = this.tooLate(2);
    if (late) return [false, late];
    if (this.energy < 12) return [false, "Too tired right now. Get some rest first."];
    for (const c of this.children) c.care_score = Math.min(100, c.care_score + 15);
    this.relationship_score = Math.min(100, this.relationship_score + 5);
    this.mental_health = Math.min(100, this.mental_health + 8);
    this.advanceTime(2, 12);
    const names = this.children.map((c) => c.name).join(", ");
    this.log(`Co-parented with ${this.partner_name}: fed, read to, and played with ${names}.`);
    return [true, `You and ${this.partner_name} spent quality parenting time with ${names}!`];
  }

  visitMall() {
    const late = this.tooLate(2);
    if (late) return [false, late];
    const res = this.spendMoney(60, `shopping at ${this.city_info.mall}`);
    if (res[0]) {
      this.mental_health = Math.min(100, this.mental_health + 10);
      this.advanceTime(2, 8);
      res[1] += " Mental health went up.";
    }
    return res;
  }

  switchCarrier(i) {
    const c = this.city_info.carriers[i];
    this.carrier = c.name;
    this.phone_plan = c.plan;
    this.phone_bill = Number(c.monthly_cost);
    this.phone_active = true;
    this.log(`Switched cell phone service to ${c.name} (${c.plan}).`);
    return [true, `Switched carrier to ${c.name} (${this.currency}${c.monthly_cost} a month).`];
  }

  switchBank(i) {
    const b = this.city_info.banks[i];
    if (this.credit_score < b.min_credit) return [false, `${b.name} requires a credit score of ${b.min_credit}.`];
    this.bank_name = b.name;
    this.log(`Opened checking & household account at ${b.name}.`);
    return [true, `Now banking with ${b.name}.`];
  }

  relocate(city) {
    city = (city || "").trim();
    if (!city) return [false, "Enter a city name to move to."];
    const res = this.spendMoney(500, `relocating to ${city}`);
    if (!res[0]) return res;
    this.setCity(city);
    return [true, `Moved to ${this.city_name}! Local carriers, banks, and schools updated.`];
  }

  buyVehicle(v) {
    if (!this.has_license) return [false, "You need your Driver's License before buying a car at the dealership."];
    const res = this.spendMoney(v.price, `${v.name} at ${this.city_info.dealership}`);
    if (res[0]) {
      this.vehicle = v.name;
      this.monthly_insurance = Number(v.monthly_insurance);
    }
    return res;
  }

  completeEndOfDay(mood, contact, focus) {
    this.tomorrow_focus = focus;
    if (mood === "Great & Energized") this.mental_health = Math.min(100, this.mental_health + 10);
    else if (mood === "Stressed / Overwhelmed") this.mental_health = Math.max(10, this.mental_health - 5);
    if (contact && contact !== "Nobody") {
      this.messages.push([`You -> ${contact}`, "Goodnight! Talk to you tomorrow."]);
      if (this.partner_name && contact === this.partner_name) this.relationship_score = Math.min(100, this.relationship_score + 3);
    }
    this.day += 1;
    this.hour = 8;
    this.energy = 100;
    this._late_warned = false;
    if (focus === "Rest & Self-Care") this.mental_health = Math.min(100, this.mental_health + 12);

    if (this.relationship_status === "Married" && this.shared_finances) {
      let pay = this.partner_daily_income;
      if (focus === "Family & Parenting") pay = r2(pay * 1.05);
      this.joint_household_cash = r2(this.joint_household_cash + pay);
      this.log(`Spouse ${this.partner_name} deposited ${this.money(pay)} into Joint Household Account.`);
    }

    if (this.day % 30 === 0) {
      const bills = this.monthly_rent + this.phone_bill + this.monthly_insurance;
      if (bills > 0) {
        const [ok] = this.spendMoney(bills, "Monthly Rent, Phone Plan & Insurance");
        if (!ok) {
          this.phone_active = false;
          this.credit_score = Math.max(300, this.credit_score - 25);
          this.log("Missed monthly bills! Phone service suspended and credit score dropped.");
        } else {
          this.phone_active = true;
          this.credit_score = Math.min(850, this.credit_score + 5);
        }
      }
    }

    let birth = null;
    if (this.is_pregnant) {
      this.pregnancy_progress += 1;
      if (this.pregnancy_progress >= this.pregnancy_target) {
        this.is_pregnant = false;
        const baby = pickOne(["Emma", "Liam", "Noah", "Olivia", "Lucas", "Mia"]);
        this.children.push({ name: baby, age_days: 0, care_score: 85, stage: "Newborn" });
        birth = `BABY BORN! You and ${this.partner_name} welcomed baby ${baby} into your household!`;
        this.log(birth);
        this.messages.push([this.partner_name, `Welcome to the world, baby ${baby}! We are parents!`]);
      } else {
        this.log(`Pregnancy Progress: Day ${this.pregnancy_progress} of ${this.pregnancy_target}.`);
      }
    }

    for (const c of this.children) {
      c.age_days += 1;
      c.care_score = Math.max(20, c.care_score - 8);
      if (c.age_days >= 30) c.stage = "Toddler";
      if (c.age_days >= 120) c.stage = "School-Age Child";
    }

    if (this.day % 365 === 0) {
      this.age += 1;
      if (this.age >= 18 && this.life_stage !== "Adult") this.life_stage = "Adult";
      else if (this.age >= 13 && this.life_stage === "Child") this.life_stage = "Teen";
      this.log(`Happy Birthday! You are now ${this.age} years old (${this.life_stage}).`);
    }

    let summary = `Day ${this.day} started! Focus: ${focus}. Yesterday earned ${this.money(this.today_earned)}, spent ${this.money(this.today_spent)}.`;
    if (birth) summary = `${birth} ${summary}`;
    this.today_earned = 0.0;
    this.today_spent = 0.0;
    return [summary, !!birth];
  }
}

window.Life = Life;
