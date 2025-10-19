// ====== BenefitQuest Core ======
const roomEl = document.getElementById('room');
const roomTitleEl = document.getElementById('roomTitle');
const nav = document.getElementById('nav');
const badgeCountEl = document.getElementById('badgeCount');
const xpEl = document.getElementById('xp');
const lvlEl = document.getElementById('lvl');
const resetBtn = document.getElementById('reset');
const cfgInput = document.getElementById('cfgFile');
const planSelect = document.getElementById('planSelect');
const summary = document.getElementById('summaryContent');
const cityProg = document.getElementById('cityProgress');
const printSummary = document.getElementById('printSummary');

// Hide the right-side Personal Benefit Summary panel (we render it inside Finance now)
const summaryAside = document.querySelector('aside.summary.card');
if (summaryAside) summaryAside.style.display = 'none';

// entry sound (optional asset in your folder)
function playChime() {
  const chime = new Audio('./chime-enter-8bit.wav');
  chime.volume = 0.6;
  chime.play().catch(()=>{});
}

// ====== Default Company Data ======
let COMPANY = {
  company: { name: "Demo Corp", contact: "benefits@demo.example" },
  plans: [
    { code:"HPLUS", name:"Health+ PPO", tier:"Gold", premium_month:280, deductible:1000, oop_max:4000, copay_gp:25, hsa_eligible:false },
    { code:"SMARTSAVE", name:"SmartSave HSA", tier:"Silver", premium_month:190, deductible:1800, oop_max:6000, copay_gp:35, hsa_eligible:true },
    { code:"BALANCE", name:"Balanced Care", tier:"Silver", premium_month:220, deductible:1500, oop_max:5500, copay_gp:30, hsa_eligible:false }
  ],
  // Health defaults (may be overridden by uploaded JSON)
  health: {
    categories: [
      { key: "primary",    label: "Primary Care" },
      { key: "women",      label: "Women’s Health (OB/GYN)" },
      { key: "dental",     label: "Dental" },
      { key: "vision",     label: "Vision" },
      { key: "mental",     label: "Mental Health" },
      { key: "urgent",     label: "Urgent Care" },
      { key: "er",         label: "Emergency Care / ER" },
      { key: "preventive", label: "Preventive Care & Screenings" }
    ],
    medical_defaults: { in_coinsurance_pct: 20, out_coinsurance_pct: 50 },
    dental_plan: { deductible: 50, annual_max: 1500, coins: { preventive: 0, basic: 20, major: 50 } },
    vision_plan: { exam_copay: 10, materials_allowance: 150 }
  },
  finance: { k401_match_percent:100, k401_match_cap:5, hsa_employer_contrib:300 },
  wellness: { credits_amount:300, programs:["Gym stipend","Mindfulness app","Annual checkup"]},
  timeoff: { pto_days:20, holidays:10, parental_leave_weeks:12 },
  travel: {
    tiers: [
      { key: 'mini',     name: 'Mini Break',        days: 3,  company_pct: 0.00, cap: 200 },
      { key: 'standard', name: 'Standard Vacation', days: 7,  company_pct: 0.30, cap: 500 },
      { key: 'annual',   name: 'Annual Retreat',    days: 14, company_pct: 0.40, cap: 1200 },
      { key: 'sabbat',   name: 'Sabbatical',        days: 30, company_pct: 0.00, cap: 0, base_pay_week: true }
    ],
    insurance_rate: 0.02,
    meal_stipend_per_day: 40,
    uber_cover_pct: 50,
    uber_monthly_cap: 200
  }
};

// ====== Game Progress ======
const PROGRESS_KEY = 'benefitquest_v3_progress';
let state = loadState();
function loadState(){ try{ return JSON.parse(localStorage.getItem(PROGRESS_KEY))||{badges:[], xp:0}; }catch{ return {badges:[], xp:0}; } }
function saveState(){ localStorage.setItem(PROGRESS_KEY, JSON.stringify(state)); }
function levelFromXP(xp){ return Math.max(1, Math.floor(xp/150)+1); }
function updateStats(){
  badgeCountEl.textContent = state.badges.length;
  xpEl.textContent = state.xp;
  lvlEl.textContent = levelFromXP(state.xp);
  cityProg.style.width = Math.round(state.badges.length/4*100)+'%';
}
function grant(badge, xp=50){
  if(!state.badges.includes(badge)){ state.badges.push(badge); state.xp += xp; }
  else { state.xp += Math.floor(xp/5); }
  saveState(); updateStats();
}
updateStats();

resetBtn.addEventListener('click', ()=>{
  if (confirm("Reset your progress?")) {
    state = {badges:[], xp:0};
    saveState(); updateStats();
    roomTitleEl.textContent = "Progress reset. Choose a district →";
    roomEl.innerHTML = "";
  }
});

// ====== Load Company JSON ======
cfgInput.addEventListener('change', async (e)=>{
  const f = e.target.files?.[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    COMPANY = {...COMPANY, ...data};
    buildPlanSelect();
    alert(`Loaded policy: ${COMPANY.company?.name || 'Custom'}`);
  } catch(err){ alert('Invalid JSON'); }
});

// ====== Plan Selection ======
let currentPlan = COMPANY.plans[0];
function buildPlanSelect(){
  planSelect.innerHTML = '';
  (COMPANY.plans||[]).forEach((p,i)=>{
    const o = document.createElement('option');
    o.value = p.code; o.textContent = `${p.name} (${p.tier})`;
    if (i===0) currentPlan = p;
    planSelect.appendChild(o);
  });
  planSelect.value = currentPlan.code;
  refreshSummary();
}
planSelect.addEventListener('change', ()=>{
  const code = planSelect.value;
  currentPlan = (COMPANY.plans||[]).find(p=>p.code===code) || currentPlan;
  refreshSummary();
});

// ====== Summary (rendered inside Finance too) ======
function refreshSummary(){
  const p = currentPlan;
  if (!summary) return;
  summary.innerHTML = `
    <div class="kv">
      <div>Company</div><div>${COMPANY.company?.name || '—'}</div>
      <div>Contact</div><div>${COMPANY.company?.contact || '—'}</div>
      <div>Selected Plan</div><div>${p.name} (${p.tier})</div>
      <div>Premium / month</div><div>$${p.premium_month}</div>
      <div>Deductible</div><div>$${p.deductible}</div>
      <div>GP Copay</div><div>$${p.copay_gp}</div>
      <div>OOP Max</div><div>$${p.oop_max}</div>
      <div>HSA Eligible</div><div>${p.hsa_eligible ? 'Yes' : 'No'}</div>
      <div>PTO Bank</div><div>${COMPANY.timeoff?.pto_days ?? 0} days</div>
      <div>401(k) Match</div><div>${COMPANY.finance?.k401_match_percent ?? 0}% up to ${COMPANY.finance?.k401_match_cap ?? 0}%</div>
      <div>Wellness Credits</div><div>$${COMPANY.wellness?.credits_amount ?? 0}</div>
    </div>
  `;
}
function getSummaryHTML() {
  const p = currentPlan;
  return `
    <h3>📊 Personal Benefit Summary</h3>
    <div class="kv">
      <div>Company</div><div>${COMPANY.company?.name || '—'}</div>
      <div>Contact</div><div>${COMPANY.company?.contact || '—'}</div>
      <div>Selected Plan</div><div>${p.name} (${p.tier})</div>
      <div>Premium / month</div><div>$${p.premium_month}</div>
      <div>Deductible</div><div>$${p.deductible}</div>
      <div>GP Copay</div><div>$${p.copay_gp}</div>
      <div>OOP Max</div><div>$${p.oop_max}</div>
      <div>HSA Eligible</div><div>${p.hsa_eligible ? 'Yes' : 'No'}</div>
      <div>PTO Bank</div><div>${COMPANY.timeoff?.pto_days ?? 0} days</div>
      <div>401(k) Match</div><div>${COMPANY.finance?.k401_match_percent ?? 0}% up to ${COMPANY.finance?.k401_match_cap ?? 0}%</div>
      <div>Wellness Credits</div><div>$${COMPANY.wellness?.credits_amount ?? 0}</div>
    </div>
    <div class="actions" style="margin-top:.75rem;">
      <button id="financePrintSummary" class="btn">Print / Save PDF</button>
    </div>
  `;
}
buildPlanSelect();

// ====== Helpers ======
function dollars(n){ return '$' + (Math.round(n)).toLocaleString(); }
function num(v){ return Math.max(0, Number(v)||0); }

// ====== Rooms ======
const ROOMS = {
  health: { title:"🏥 Health Hub", badge:"Healthy Choices", render: healthHub },
  finance:{ title:"💰 Finance Fortress", badge:"Future Millionaire", render: financeFortress },
  wellness:{ title:"🌿 Wellness Garden", badge:"Mindful Master", render: wellnessGarden },
  travel:{ title:"✈️ Travel & Vacation Portal", badge:"Adventure Planner", render: travelVacation }
};

// ====== Door Behavior ======
nav.querySelectorAll('button').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    if (btn.classList.contains('opening') || btn.classList.contains('active')) return;
    nav.querySelectorAll('button').forEach(b=>b.classList.remove('active','opening'));
    btn.classList.add('opening');
    playChime();
    setTimeout(()=>{
      btn.classList.remove('opening');
      btn.classList.add('active');
      const key = btn.dataset.room;
      const room = ROOMS[key];
      if (!room) { console.error('Unknown room key:', key); return; }
      roomTitleEl.textContent = room.title + ' — Plan-aware';
      room.render(roomEl, room.badge);
    },420);
  });
});

// ====== Health Hub ======
function healthHub(container, badge){
  const p = currentPlan;

  const categories = Array.isArray(COMPANY.health?.categories) && COMPANY.health.categories.length
    ? COMPANY.health.categories
    : [
        { key: "primary",    label: "Primary Care" },
        { key: "women",      label: "Women’s Health (OB/GYN)" },
        { key: "dental",     label: "Dental" },
        { key: "vision",     label: "Vision" },
        { key: "mental",     label: "Mental Health" },
        { key: "urgent",     label: "Urgent Care" },
        { key: "er",         label: "Emergency Care / ER" },
        { key: "preventive", label: "Preventive Care & Screenings" }
      ];

  const medDefaults = {
    inCoins:  Number(COMPANY.health?.medical_defaults?.in_coinsurance_pct ?? 20),
    oonCoins: Number(COMPANY.health?.medical_defaults?.out_coinsurance_pct ?? 50),
  };
  const dentalPlan = {
    ded:      Number(COMPANY.health?.dental_plan?.deductible ?? 50),
    annual:   Number(COMPANY.health?.dental_plan?.annual_max ?? 1500),
    coins:    {
      preventive: Number(COMPANY.health?.dental_plan?.coins?.preventive ?? 0),
      basic:      Number(COMPANY.health?.dental_plan?.coins?.basic ?? 20),
      major:      Number(COMPANY.health?.dental_plan?.coins?.major ?? 50)
    }
  };
  const visionPlan = {
    examCopay: Number(COMPANY.health?.vision_plan?.exam_copay ?? 10),
    materials: Number(COMPANY.health?.vision_plan?.materials_allowance ?? 150)
  };

  const categoryEvents = {
    primary: [
      { val: "pcp_check|medical|copay",   label: "Primary checkup (copay)", allowed: 120 },
      { val: "pcp_follow|medical|copay",  label: "Follow-up visit (copay)", allowed: 120 },
      { val: "labs|medical|ded",          label: "Labs / Bloodwork",        allowed: 200 },
      { val: "xray|medical|ded",          label: "X-ray / Imaging",         allowed: 400 },
    ],
    women: [
      { val: "well_woman|preventive|prev", label: "Annual well-woman exam (preventive)", allowed: 180 },
      { val: "ob_visit|medical|ded",       label: "Pregnancy OB visit",                    allowed: 250 },
      { val: "ultrasound|medical|ded",     label: "OB Ultrasound",                         allowed: 450 },
      { val: "delivery|medical|ded",       label: "Hospital delivery",                     allowed: 12000 },
    ],
    dental: [
      { val: "dent_clean|dental_preventive|n/a", label: "Preventive cleaning/exam", allowed: 140 },
      { val: "dent_fill|dental_basic|n/a",       label: "Basic filling",            allowed: 250 },
      { val: "dent_root|dental_major|n/a",       label: "Root canal",               allowed: 900 },
      { val: "dent_crown|dental_major|n/a",      label: "Crown",                    allowed: 1200 },
    ],
    vision: [
      { val: "vis_exam|vision_exam|n/a",         label: "Eye exam",     allowed: 110 },
      { val: "vis_glasses|vision_materials|n/a", label: "Glasses",      allowed: 220 },
      { val: "vis_contacts|vision_materials|n/a",label: "Contacts",     allowed: 260 },
    ],
    mental: [
      { val: "therapy|medical|ded",     label: "Therapy session",       allowed: 160 },
      { val: "psychiatry|medical|ded",  label: "Psychiatry visit",      allowed: 220 },
      { val: "iop_day|medical|ded",     label: "Intensive outpatient",  allowed: 600 },
    ],
    urgent: [
      { val: "urgent_visit|medical|copay", label: "Urgent care visit (copay)", allowed: 200 },
      { val: "urgent_xray|medical|ded",    label: "On-site X-ray",             allowed: 350 },
    ],
    er: [
      { val: "er_visit|medical|ded",   label: "ER visit",     allowed: 2000 },
      { val: "er_imaging|medical|ded", label: "ER imaging",   allowed: 900 },
    ],
    preventive: [
      { val: "annual_physical|preventive|prev", label: "Annual physical (preventive)", allowed: 200 },
      { val: "vaccine|preventive|prev",         label: "Vaccination (preventive)",     allowed: 60 },
      { val: "screen_colon|preventive|prev",    label: "Screening colonoscopy",        allowed: 1500 },
      { val: "screen_mammo|preventive|prev",    label: "Screening mammogram",          allowed: 300 },
    ],
  };

  container.innerHTML = `
    <div class="banner">Pick care categories, then estimate your costs based on your plan.</div>
    <div class="grid-2">
      <div id="leftCol"></div>
      <div id="rightCol"></div>
    </div>
  `;

  // LEFT: categories
  const left = container.querySelector('#leftCol');
  left.innerHTML = `
    <h3>Care Categories</h3>
    <input id="catFilter" class="pill" placeholder="Filter categories..." style="width:100%;margin:.4rem 0;">
    <ul id="catList" style="margin-top:.25rem;"></ul>
    <p id="catTip" class="muted" style="margin:.5rem 0 1rem;">Pick at least 3 categories for a well-rounded plan.</p>
  `;
  const CATS_LS_KEY = 'benefitquest_v3_healthhub_categories';
  const catList = left.querySelector('#catList');
  const catFilter = left.querySelector('#catFilter');
  const catTip = left.querySelector('#catTip');
  let savedCats = (() => { try { return JSON.parse(localStorage.getItem(CATS_LS_KEY)) || []; } catch { return []; } })();
  let activeCategory = savedCats[0] || categories[0]?.key || 'primary';

  function renderCategories(filter=''){
    catList.innerHTML = '';
    categories
      .filter(c => c.label.toLowerCase().includes(filter.toLowerCase()))
      .forEach(c => {
        const li = document.createElement('li');
        const checked = savedCats.includes(c.key) ? 'checked' : '';
        li.innerHTML = `<label><input type="checkbox" value="${c.key}" ${checked}> ${c.label}</label>`;
        catList.appendChild(li);
      });
  }
  function saveCatsAndTip(){
    savedCats = [...catList.querySelectorAll('input:checked')].map(i=>i.value);
    try { localStorage.setItem(CATS_LS_KEY, JSON.stringify(savedCats)); } catch {}
    if (savedCats.length >= 3){
      catTip.innerHTML = `<span class="badge">✅ Well-rounded care set — Earned ${badge}</span>`;
      grant(badge, 60);
    } else if (savedCats.length === 2){
      catTip.textContent = "Nice! Add one more category to round out your care.";
    } else if (savedCats.length === 1){
      catTip.textContent = "Good start — consider Dental/Vision or Women’s Health too.";
    } else {
      catTip.textContent = "Pick at least 3 categories for a well-rounded plan.";
    }
    if (!savedCats.includes(activeCategory) && savedCats.length){
      activeCategory = savedCats[0];
      refreshEventsFor(activeCategory, false);
    }
  }
  renderCategories(''); saveCatsAndTip();
  catList.addEventListener('change', saveCatsAndTip);
  catFilter.addEventListener('input', e => renderCategories(e.target.value));

  // RIGHT: estimator
  const right = container.querySelector('#rightCol');
  right.innerHTML = `
    <h3>Cost Estimator</h3>
    <div class="kv" style="margin:.5rem 0;">
      <div>Category</div>
      <div><select id="catSel"></select></div>

      <div>Event</div>
      <div><select id="eventSel"></select></div>

      <div>Network</div>
      <div>
        <select id="netSel">
          <option value="in">In-Network</option>
          <option value="out">Out-of-Network</option>
        </select>
      </div>

      <div>Allowed amount ($)</div>
      <div><input id="allowedAmt" type="number" min="0" class="pill" style="width:100%"></div>

      <div>Deductible remaining ($)</div>
      <div><input id="dedRemain" type="number" min="0" class="pill" style="width:100%"></div>

      <div>Coinsurance after deductible (%)</div>
      <div><input id="coinsPct" type="number" min="0" max="100" class="pill" style="width:100%"></div>

      <div class="dentOnly">Dental deductible remaining ($)</div>
      <div class="dentOnly"><input id="dentDedRemain" type="number" min="0" class="pill" style="width:100%"></div>

      <div class="dentOnly">Dental annual max remaining ($)</div>
      <div class="dentOnly"><input id="dentAnnualRemain" type="number" min="0" class="pill" style="width:100%"></div>

      <div class="visOnly">Vision exam copay (plan)</div>
      <div class="visOnly">$<span id="visExamCopay"></span></div>

      <div class="visOnly">Materials allowance (plan)</div>
      <div class="visOnly">$<span id="visAllowance"></span></div>
    </div>

    <button id="calcBtn" class="btn">Estimate</button>

    <table class="table" style="margin-top:.6rem;">
      <tbody>
        <tr><td>You pay (this event)</td><td id="youPay">$0</td></tr>
        <tr><td>Insurer pays (this event)</td><td id="insPay">$0</td></tr>
        <tr><td id="remainLabel">Deductible remaining after</td><td id="remainVal">$0</td></tr>
      </tbody>
    </table>

    <p id="hsaHint" class="muted"></p>
  `;

  const catSel = right.querySelector('#catSel');
  const eventSel = right.querySelector('#eventSel');
  const netSel = right.querySelector('#netSel');
  const allowedAmt = right.querySelector('#allowedAmt');
  const dedRemain = right.querySelector('#dedRemain');
  const coinsPct = right.querySelector('#coinsPct');
  const dentDedRemain = right.querySelector('#dentDedRemain');
  const dentAnnualRemain = right.querySelector('#dentAnnualRemain');
  const visExamCopay = right.querySelector('#visExamCopay');
  const visAllowance = right.querySelector('#visAllowance');
  const youPay = right.querySelector('#youPay');
  const insPay = right.querySelector('#insPay');
  const remainLabel = right.querySelector('#remainLabel');
  const remainVal = right.querySelector('#remainVal');
  const hsaHint = right.querySelector('#hsaHint');

  function showDent(on){ right.querySelectorAll('.dentOnly').forEach(el => el.style.display = on ? '' : 'none'); }
  function showVis(on){ right.querySelectorAll('.visOnly').forEach(el => el.style.display = on ? '' : 'none'); }

  function populateCategorySelect(){
    const checkedFirst = [
      ...categories.filter(c => savedCats.includes(c.key)),
      ...categories.filter(c => !savedCats.includes(c.key))
    ];
    catSel.innerHTML = '';
    checkedFirst.forEach(c=>{
      const opt = document.createElement('option');
      opt.value = c.key; opt.textContent = c.label;
      catSel.appendChild(opt);
    });
    catSel.value = activeCategory;
  }

  // persistence
  const MED_LS_KEY  = 'benefitquest_v3_healthhub_med';
  const DENT_LS_KEY = 'benefitquest_v3_healthhub_dent';
  const VIS_LS_KEY  = 'benefitquest_v3_healthhub_vis';
  let medSnap = (()=>{ try{ return JSON.parse(localStorage.getItem(MED_LS_KEY))||{}; }catch{ return {}; }})();
  let dentSnap = (()=>{ try{ return JSON.parse(localStorage.getItem(DENT_LS_KEY))||{}; }catch{ return {}; }})();
  let visSnap = (()=>{ try{ return JSON.parse(localStorage.getItem(VIS_LS_KEY))||{}; }catch{ return {}; }})();

  function persist(){
    const cat = catSel.value;
    if (cat === 'dental'){
      dentSnap = {
        allowed: num(allowedAmt.value),
        dentDedRemain: num(dentDedRemain.value),
        dentAnnualRemain: num(dentAnnualRemain.value),
      };
      try{ localStorage.setItem(DENT_LS_KEY, JSON.stringify(dentSnap)); }catch{}
    } else if (cat === 'vision'){
      visSnap = { allowed: num(allowedAmt.value) };
      try{ localStorage.setItem(VIS_LS_KEY, JSON.stringify(visSnap)); }catch{}
    } else {
      medSnap = {
        allowed: num(allowedAmt.value),
        ded: num(dedRemain.value),
        coins: num(coinsPct.value),
        net: netSel.value,
        event: eventSel.value
      };
      try{ localStorage.setItem(MED_LS_KEY, JSON.stringify(medSnap)); }catch{}
    }
  }

  function refreshEventsFor(catKey, preserveInputs){
    const list = categoryEvents[catKey] || [];
    eventSel.innerHTML = '';
    list.forEach(e=>{
      const opt = document.createElement('option');
      opt.value = e.val;
      opt.textContent = e.label;
      opt.dataset.allowed = e.allowed;
      eventSel.appendChild(opt);
    });

    const isDental = (catKey === 'dental');
    const isVision = (catKey === 'vision');
    showDent(isDental); showVis(isVision);

    if (isDental){
      remainLabel.textContent = "Dental annual max remaining after";
      visExamCopay.textContent = '';
      visAllowance.textContent = '';
      dentDedRemain.value    = preserveInputs ? (dentSnap.dentDedRemain ?? dentalPlan.ded) : dentalPlan.ded;
      dentAnnualRemain.value = preserveInputs ? (dentSnap.dentAnnualRemain ?? dentalPlan.annual) : dentalPlan.annual;
      netSel.disabled = true;
    } else if (isVision){
      remainLabel.textContent = "—";
      visExamCopay.textContent = String(visionPlan.examCopay);
      visAllowance.textContent = String(visionPlan.materials);
      netSel.disabled = true;
    } else {
      remainLabel.textContent = "Deductible remaining after";
      netSel.disabled = false;
    }

    const first = list[0];
    if (!preserveInputs || !medSnap.event){
      if (first) eventSel.value = first.val;
    } else {
      if (!Array.from(eventSel.options).some(o=>o.value===medSnap.event) && first) {
        eventSel.value = first.val;
      } else {
        eventSel.value = medSnap.event;
      }
    }

    const chosen = list.find(e=>e.val===eventSel.value) || first;
    const defaultAllowed = chosen?.allowed ?? 150;

    if (isDental){
      allowedAmt.value = preserveInputs ? (dentSnap.allowed ?? defaultAllowed) : defaultAllowed;
      dedRemain.value = 0;
      coinsPct.value = dentalPlan.coins.basic;
    } else if (isVision){
      allowedAmt.value = preserveInputs ? (visSnap.allowed ?? defaultAllowed) : defaultAllowed;
      dedRemain.value = 0;
      coinsPct.value = 0;
    } else {
      allowedAmt.value = preserveInputs ? (medSnap.allowed ?? defaultAllowed) : defaultAllowed;
      dedRemain.value  = preserveInputs ? (medSnap.ded ?? p.deductible) : p.deductible;
      const isIn = (preserveInputs ? (medSnap.net ?? 'in') : 'in') === 'in';
      netSel.value = isIn ? 'in' : 'out';
      coinsPct.value = preserveInputs
        ? (medSnap.coins ?? (isIn ? medDefaults.inCoins : medDefaults.oonCoins))
        : (isIn ? medDefaults.inCoins : medDefaults.oonCoins);
    }

    persist();
  }

  function updateActiveFromLeft(){
    const firstChecked = [...catList.querySelectorAll('input:checked')].map(i=>i.value)[0];
    if (firstChecked){
      activeCategory = firstChecked;
      catSel.value = activeCategory;
      refreshEventsFor(activeCategory, false);
    }
  }

  populateCategorySelect();
  refreshEventsFor(activeCategory, true);
  catSel.addEventListener('change', ()=>{ activeCategory = catSel.value; refreshEventsFor(activeCategory, false); });
  catList.addEventListener('change', updateActiveFromLeft);
  netSel.addEventListener('change', ()=>{
    if (catSel.value === 'dental' || catSel.value === 'vision') return;
    const isIn = netSel.value === 'in';
    if (!medSnap.coins){ coinsPct.value = isIn ? medDefaults.inCoins : medDefaults.oonCoins; }
    persist();
  });
  eventSel.addEventListener('change', ()=>{
    const list = categoryEvents[catSel.value] || [];
    const chosen = list.find(e=>e.val===eventSel.value);
    if (chosen && !Number(allowedAmt.value)) allowedAmt.value = chosen.allowed ?? 150;
    persist();
  });
  [allowedAmt, dedRemain, coinsPct, dentDedRemain, dentAnnualRemain].forEach(inp=>{
    if (!inp) return;
    inp.addEventListener('input', persist);
    inp.addEventListener('change', persist);
  });

  right.querySelector('#calcBtn').addEventListener('click', estimate);
  estimate();

  function estimate(){
    const [code, kind, subtype] = String(eventSel.value).split('|');
    const allowed = num(allowedAmt.value);
    let you = 0, plan = 0;

    if (kind === 'medical'){
      const isIn = netSel.value === 'in';
      const coins = Math.max(0, Math.min(100, Number(coinsPct.value)||0)) / 100;
      let ded = num(dedRemain.value);

      if (subtype === 'copay' && isIn){
        you += p.copay_gp;
        plan += Math.max(0, allowed - p.copay_gp);
      } else {
        const toDeductible = Math.min(allowed, ded);
        you += toDeductible; ded -= toDeductible;
        const remain = allowed - toDeductible;
        const effCoins = isIn ? coins : Math.max(coins, (Number(COMPANY.health?.medical_defaults?.out_coinsurance_pct ?? 50)/100));
        const yourShare = remain * effCoins;
        const planShare = remain - yourShare;
        you += yourShare; plan += planShare;
      }
      if (you > p.oop_max) you = p.oop_max;
      remainLabel.textContent = "Deductible remaining after";
      const newDed = Math.max(0, num(dedRemain.value) - Math.min(allowed, num(dedRemain.value)));
      remainVal.textContent = dollars(newDed);
      hsaHint.textContent = p.hsa_eligible
        ? "HSA-eligible plan: you can use HSA funds to cover your portion tax-free."
        : "This plan is not HSA-eligible.";

    } else if (kind === 'preventive'){
      const isIn = netSel.value === 'in';
      if (isIn){
        plan += allowed; you += 0;
      } else {
        let ded = num(dedRemain.value);
        const toDeductible = Math.min(allowed, ded);
        you += toDeductible; ded -= toDeductible;
        const remain = allowed - toDeductible;
        const yourShare = remain * (Number(COMPANY.health?.medical_defaults?.out_coinsurance_pct ?? 50)/100);
        you += yourShare; plan += remain - yourShare;
      }
      remainLabel.textContent = "—"; remainVal.textContent = "$0";
      hsaHint.textContent = "Preventive (in-network) is typically covered at 100% by the plan.";

    } else if (kind.startsWith('dental')){
      const classKey = kind.split('_')[1]; // preventive/basic/major
      let dDedRem = num(dentDedRemain.value || dentalPlan.ded);
      let annualRem = num(dentAnnualRemain.value || dentalPlan.annual);
      const classCoins = dentalPlan.coins[classKey] ?? 0;

      let billable = allowed;
      if (classKey !== 'preventive' && dDedRem > 0){
        const toDentDed = Math.min(billable, dDedRem);
        you += toDentDed; billable -= toDentDed; dDedRem -= toDentDed;
      }
      const yourShare = billable * (classCoins/100);
      const planShare = billable - yourShare;

      const planPaid = Math.min(planShare, annualRem);
      const overflow = planShare - planPaid;
      plan += planPaid;
      you  += yourShare + overflow;

      dentDedRemain.value = dDedRem;
      dentAnnualRemain.value = Math.max(0, annualRem - planPaid);

      remainLabel.textContent = "Dental annual max remaining after";
      remainVal.textContent = dollars(Math.max(0, annualRem - planPaid));
      hsaHint.textContent = "Dental benefits: plan pays up to annual max; your share depends on service class.";

    } else if (kind.startsWith('vision')){
      if (kind === 'vision_exam'){
        you += visionPlan.examCopay;
        plan += Math.max(0, allowed - visionPlan.examCopay);
        hsaHint.textContent = "Vision exam: you pay the exam copay; plan covers the rest.";
      } else {
        const planCover = Math.min(allowed, visionPlan.materials);
        plan += planCover;
        you += Math.max(0, allowed - planCover);
        hsaHint.textContent = "Vision materials: plan applies the materials allowance toward your cost.";
      }
      remainLabel.textContent = "—"; remainVal.textContent = "$0";
    }

    youPay.textContent = dollars(you);
    insPay.textContent = dollars(plan);
    persist();
  }
}

// ====== Finance Fortress (includes Summary) ======
function financeFortress(container, badge){
  const p = currentPlan;

  const matchPct = Number(COMPANY.finance?.k401_match_percent ?? 100);
  const matchCapPctOfSalary = Number(COMPANY.finance?.k401_match_cap ?? 5);
  const employerHsaAnnual = Number(COMPANY.finance?.hsa_employer_contrib ?? 300);

  const IRS_401K_EMP_LIMIT = 23000; // demo soft cap

  container.innerHTML = `
    <div class="banner">Grow long-term wealth, use pre-tax benefits, and see paycheck impact — plan-aware.</div>

    <div class="grid-2">
      <div>
        <h3>Retirement & Pre-Tax Benefits</h3>
        <div class="kv" style="margin-bottom:.5rem;">
          <div>Annual Salary ($)</div>
          <div><input id="fin_salary" type="number" class="pill" style="width:100%" value="80000"></div>

          <div>Traditional 401(k) %</div>
          <div><input id="fin_401k" type="number" class="pill" style="width:100%" value="6"></div>

          <div>Roth 401(k) % (optional)</div>
          <div><input id="fin_roth" type="number" class="pill" style="width:100%" value="0"></div>

          <div>Health FSA (annual $)</div>
          <div><input id="fin_fsa" type="number" class="pill" style="width:100%" value="0"></div>

          <div>HSA (annual $) ${p.hsa_eligible ? '' : '<small class="muted">(plan not HSA-eligible)</small>'}</div>
          <div><input id="fin_hsa" type="number" class="pill" style="width:100%" value="${p.hsa_eligible ? 1200 : 0}" ${p.hsa_eligible ? '' : 'disabled'}></div>

          <div>Employer HSA (annual)</div>
          <div><input id="fin_hsa_er" type="number" class="pill" style="width:100%" value="${p.hsa_eligible ? employerHsaAnnual : 0}" ${p.hsa_eligible ? '' : 'disabled'}></div>

          <div>Marginal tax rate (%)</div>
          <div><input id="fin_tax" type="number" class="pill" style="width:100%" value="24"></div>

          <div>State tax rate (%)</div>
          <div><input id="fin_state" type="number" class="pill" style="width:100%" value="5"></div>
        </div>

        <button id="fin_calc" class="btn" style="margin-bottom:.6rem;">Calculate</button>

        <h4>401(k) Breakdown</h4>
        <table class="table"><tbody>
          <tr><td>Your Traditional 401(k)</td><td id="fin_y_trad">$0</td></tr>
          <tr><td>Your Roth 401(k)</td><td id="fin_y_roth">$0</td></tr>
          <tr><td>Company Match</td><td id="fin_match">$0</td></tr>
          <tr><td class="muted">Match policy</td><td class="muted">${matchPct}% match up to ${matchCapPctOfSalary}% of salary</td></tr>
        </tbody></table>

        <h4 style="margin-top:.6rem;">Pre-Tax Health</h4>
        <table class="table"><tbody>
          <tr><td>HSA (you)</td><td id="fin_hsa_you">$0</td></tr>
          <tr><td>HSA (employer)</td><td id="fin_hsa_employer">$0</td></tr>
          <tr><td>FSA (you)</td><td id="fin_fsa_you">$0</td></tr>
        </tbody></table>

        <h4 style="margin-top:.6rem;">Paycheck Impact (Est.)</h4>
        <table class="table"><tbody>
          <tr><td>Pre-tax reductions (Trad 401k + HSA + FSA)</td><td id="fin_pretax">$0</td></tr>
          <tr><td>Estimated tax savings</td><td id="fin_taxsave">$0</td></tr>
          <tr><td>Net out-of-pocket (Roth + HSA you + FSA)</td><td id="fin_oop">$0</td></tr>
          <tr><td><b>Net annual take-home change</b></td><td id="fin_takehome"><b>$0</b></td></tr>
        </tbody></table>

        <p id="fin_notes" class="muted"></p>
      </div>

      <aside class="card" style="padding:1rem;">
        ${getSummaryHTML()}
      </aside>
    </div>
  `;

  grant(badge, 80);

  const $ = (sel)=>container.querySelector(sel);
  const salary = $('#fin_salary');
  const pctTrad = $('#fin_401k');
  const pctRoth = $('#fin_roth');
  const fsa = $('#fin_fsa');
  const hsa = $('#fin_hsa');
  const hsaEr = $('#fin_hsa_er');
  const tax = $('#fin_tax');
  const state = $('#fin_state');

  const yTrad = $('#fin_y_trad');
  const yRoth = $('#fin_y_roth');
  const match = $('#fin_match');

  const hsaYou = $('#fin_hsa_you');
  const hsaEmployer = $('#fin_hsa_employer');
  const fsaYou = $('#fin_fsa_you');

  const preTax = $('#fin_pretax');
  const taxSave = $('#fin_taxsave');
  const oop = $('#fin_oop');
  const takehome = $('#fin_takehome');
  const notes = $('#fin_notes');

  $('#fin_calc').addEventListener('click', run);
  run();

  function clamp(n){ return Math.max(0, Number(n)||0); }
  function dollars(n){ return '$' + (Math.round(n)).toLocaleString(); }

  function run(){
    const sal = clamp(salary.value);
    const tradPct = clamp(pctTrad.value);
    const rothPct = clamp(pctRoth.value);
    const fsaAmt = clamp(fsa.value);
    const hsaAmt = currentPlan.hsa_eligible ? clamp(hsa.value) : 0;
    const hsaErAmt = currentPlan.hsa_eligible ? clamp(hsaEr.value) : 0;
    const taxPct = clamp(tax.value) / 100;
    const stPct = clamp(state.value) / 100;

    const yourTrad = sal * (tradPct/100);
    const yourRoth = sal * (rothPct/100);

    const totalPctForMatch = Math.min(tradPct + rothPct, matchCapPctOfSalary);
    const matchAmt = sal * (totalPctForMatch/100) * (matchPct/100);

    const cappedYourTrad = Math.min(yourTrad, IRS_401K_EMP_LIMIT);

    const pretaxReductions = cappedYourTrad + hsaAmt + fsaAmt;

    const estTaxSavings = pretaxReductions * (taxPct + stPct);

    const outOfPocket = yourRoth + hsaAmt + fsaAmt;

    const netTakeHome = estTaxSavings - outOfPocket;

    yTrad.textContent = dollars(cappedYourTrad);
    yRoth.textContent = dollars(yourRoth);
    match.textContent = dollars(matchAmt);

    hsaYou.textContent = dollars(hsaAmt);
    hsaEmployer.textContent = dollars(hsaErAmt);
    fsaYou.textContent = dollars(fsaAmt);

    preTax.textContent = dollars(pretaxReductions);
    taxSave.textContent = dollars(estTaxSavings);
    oop.textContent = dollars(outOfPocket);
    takehome.textContent = dollars(netTakeHome);

    const notesOut = [];
    if (!currentPlan.hsa_eligible && hsaAmt > 0) {
      notesOut.push("Plan is not HSA-eligible; HSA entry was ignored.");
    }
    if (yourTrad > 23000) {
      notesOut.push(`Traditional 401(k) employee deferral capped at ~$${(23000).toLocaleString()} (demo).`);
    }
    if (currentPlan.hsa_eligible) {
      notesOut.push(`HSA demo caps: ~$${(4150).toLocaleString()} (self) / ~$${(8300).toLocaleString()} (family).`);
    }
    notes.textContent = notesOut.join(' ');
  }

  const financePrintBtn = container.querySelector('#financePrintSummary');
  if (financePrintBtn) financePrintBtn.addEventListener('click', ()=> window.print());
}

// ====== Wellness ======
function wellnessGarden(container,badge){
  container.innerHTML = `
    <div class="banner">Pop all bubbles to reveal your wellness perks!</div>
    <div id="bubbles" style="display:flex;gap:10px;flex-wrap:wrap;"></div>
    <ul id="perks"></ul>
  `;
  const perks = COMPANY.wellness?.programs || ["Gym membership","Meditation app","Health screening"];
  const bubbles = container.querySelector('#bubbles');
  const ul = container.querySelector('#perks');
  perks.forEach(p=>{
    const b = document.createElement('button');
    b.textContent = "💬";
    b.className = "btn";
    b.addEventListener('click',()=>{
      b.disabled = true;
      const li = document.createElement('li');
      li.textContent = p;
      ul.appendChild(li);
      if ([...ul.children].length === perks.length){
        grant(badge,60);
      }
    });
    bubbles.appendChild(b);
  });
}

// ====== Travel & Vacation ======
function travelVacation(container, badge){
  const travelCfg = COMPANY.travel || {};
  const tiers = travelCfg.tiers || [
    { key: 'mini',     name: 'Mini Break',        days: 3,  company_pct: 0.00, cap: 200 },
    { key: 'standard', name: 'Standard Vacation', days: 7,  company_pct: 0.30, cap: 500 },
    { key: 'annual',   name: 'Annual Retreat',    days: 14, company_pct: 0.40, cap: 1200 },
    { key: 'sabbat',   name: 'Sabbatical',        days: 30, company_pct: 0.00, cap: 0, base_pay_week: true }
  ];
  const ptoDaysBank = Number(COMPANY.timeoff?.pto_days ?? 20);

  const addOns = {
    insurance_rate: Number(travelCfg.insurance_rate ?? 0.02),
    meal_stipend_per_day: Number(travelCfg.meal_stipend_per_day ?? 40),
  };

  const commute = {
    cover_pct: Number(travelCfg.uber_cover_pct ?? 50),
    monthly_cap: Number(travelCfg.uber_monthly_cap ?? 200)
  };

  container.innerHTML = `
    <div class="banner">Pick a vacation tier, see company contributions, PTO impact, and monthly Uber credits.</div>

    <div class="grid-2">
      <div id="vacCol">
        <h3>Vacation Planner</h3>
        <div class="kv">
          <div>Vacation Tier</div>
          <div><select id="vacTier"></select></div>

          <div>Trip cost (all-in, $)</div>
          <div><input id="vacCost" type="number" class="pill" min="0" value="2500" style="width:100%"></div>

          <div>Use different duration?</div>
          <div>
            <label><input id="vacCustomDaysChk" type="checkbox"> Set custom days</label>
            <input id="vacCustomDays" type="number" class="pill" min="1" value="7" style="width:100%;margin-top:.25rem" disabled>
          </div>

          <div>Travel insurance (rate)</div>
          <div>
            <select id="vacInsRate">
              <option value="0">None</option>
              <option value="${addOns.insurance_rate}" selected>${Math.round(addOns.insurance_rate*100)}%</option>
              <option value="0.03">3%</option>
              <option value="0.05">5%</option>
            </select>
          </div>

          <div>Meal stipend (company)</div>
          <div>$<span id="vacMealRate">${addOns.meal_stipend_per_day}</span> /day</div>
        </div>

        <button id="vacCalc" class="btn" style="margin:.6rem 0;">Calculate</button>

        <table class="table">
          <tbody>
            <tr><td>Tier days</td><td id="vacTierDays">—</td></tr>
            <tr><td>PTO days available</td><td id="vacPtoAvail">—</td></tr>
            <tr><td>PTO days used</td><td id="vacPtoUsed">—</td></tr>
            <tr><td>PTO days remaining</td><td id="vacPtoRemain">—</td></tr>
            <tr><td>Company covers (travel)</td><td id="vacCompanyTravel">$0</td></tr>
            <tr><td>Company meal stipend</td><td id="vacMealCompany">$0</td></tr>
            <tr><td>Travel insurance (you)</td><td id="vacInsurYou">$0</td></tr>
            <tr><td><b>Total company contribution</b></td><td id="vacCompanyTotal"><b>$0</b></td></tr>
            <tr><td><b>You pay</b></td><td id="vacYouPay"><b>$0</b></td></tr>
          </tbody>
        </table>

        <p id="vacNote" class="muted"></p>
      </div>

      <div id="comCol">
        <h3>Commute (Uber/Lyft) Credits</h3>
        <div class="kv">
          <div>Avg fare per ride ($)</div>
          <div><input id="comFare" type="number" class="pill" min="0" value="18" style="width:100%"></div>

          <div>Rides per month</div>
          <div><input id="comRides" type="number" class="pill" min="0" value="16" style="width:100%"></div>

          <div>Company covers</div>
          <div><b>${commute.cover_pct}%</b> per ride, up to $${commute.monthly_cap}/mo</div>
        </div>

        <button id="comCalc" class="btn" style="margin:.6rem 0;">Estimate Credits</button>

        <table class="table">
          <tbody>
            <tr><td>Monthly ride spend</td><td id="comSpend">$0</td></tr>
            <tr><td>Company cover (raw %)</td><td id="comCoverRaw">$0</td></tr>
            <tr><td><b>Company credit (capped)</b></td><td id="comCoverCap"><b>$0</b></td></tr>
            <tr><td><b>You pay (after credit)</b></td><td id="comYouPay"><b>$0</b></td></tr>
          </tbody>
        </table>

        <p class="muted">Tip: Mark rides as carpool/EV to unlock eco-bonus (future upgrade).</p>
      </div>
    </div>
  `;

  let badgeGranted = false;

  const $ = (sel)=>container.querySelector(sel);

  const vacTier = $('#vacTier');
  const vacCost = $('#vacCost');
  const vacCustomDaysChk = $('#vacCustomDaysChk');
  const vacCustomDays = $('#vacCustomDays');
  const vacInsRate = $('#vacInsRate');

  const vacTierDays = $('#vacTierDays');
  const vacPtoAvail = $('#vacPtoAvail');
  const vacPtoUsed = $('#vacPtoUsed');
  const vacPtoRemain = $('#vacPtoRemain');
  const vacCompanyTravel = $('#vacCompanyTravel');
  const vacMealCompany = $('#vacMealCompany');
  const vacInsurYou = $('#vacInsurYou');
  const vacCompanyTotal = $('#vacCompanyTotal');
  const vacYouPay = $('#vacYouPay');
  const vacNote = $('#vacNote');

  const comFare = $('#comFare');
  const comRides = $('#comRides');
  const comSpend = $('#comSpend');
  const comCoverRaw = $('#comCoverRaw');
  const comCoverCap = $('#comCoverCap');
  const comYouPay = $('#comYouPay');

  tiers.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.key;
    opt.textContent = `${t.name} (${t.days} days)`;
    vacTier.appendChild(opt);
  });
  vacTier.value = tiers[1]?.key || tiers[0]?.key;

  vacCustomDaysChk.addEventListener('change', ()=>{
    vacCustomDays.disabled = !vacCustomDaysChk.checked;
    if (!vacCustomDaysChk.checked) {
      const t = getTier();
      vacCustomDays.value = t.days;
    }
  });

  $('#vacCalc').addEventListener('click', calculateVacation);
  $('#comCalc').addEventListener('click', calculateCommute);

  if (getTier()) vacCustomDays.value = getTier().days;
  calculateVacation();
  calculateCommute();

  function getTier(){
    return tiers.find(t => t.key === vacTier.value) || tiers[0];
  }
  function clamp(n){ return Math.max(0, Number(n)||0); }
  function fmt(n){ return '$' + (Math.round(n)).toLocaleString(); }

  function calculateVacation(){
    const tier = getTier();
    const cost = clamp(vacCost.value);
    const custom = vacCustomDaysChk.checked ? clamp(vacCustomDays.value) : tier.days;
    const daysUsed = Math.max(1, custom);

    const ptoAvail = ptoDaysBank;
    const ptoRemain = ptoAvail - daysUsed;

    const pct = Number(tier.company_pct || 0);
    const cap = Number(tier.cap || 0);
    const companyTravel = Math.min(cost * pct, cap);

    const mealCompany = Number(travelCfg.meal_stipend_per_day ?? 40) * daysUsed;

    const insRate = Number(vacInsRate.value || 0);
    const insuranceYou = cost * insRate;

    const companyTotal = companyTravel + mealCompany;
    const youPay = Math.max(0, cost + insuranceYou - companyTotal);

    vacTierDays.textContent = String(tier.days);
    vacPtoAvail.textContent = String(ptoAvail);
    vacPtoUsed.textContent = String(daysUsed);
    vacPtoRemain.textContent = String(ptoRemain);

    vacCompanyTravel.textContent = fmt(companyTravel);
    vacMealCompany.textContent = fmt(mealCompany);
    vacInsurYou.textContent = fmt(insuranceYou);
    vacCompanyTotal.textContent = fmt(companyTotal);
    vacYouPay.textContent = fmt(youPay);

    const notes = [];
    if (tier.base_pay_week) {
      notes.push("Sabbatical: policy includes 1 week of base pay (not shown as a cash credit).");
    }
    if (ptoRemain < 0) {
      notes.push("⚠️ You are short on PTO days. Consider a shorter term or unpaid time.");
    } else if (daysUsed >= 7 && youPay <= (cost * 0.7)) {
      if (!badgeGranted) {
        grant(badge, 80);
        badgeGranted = true;
      }
      notes.push("✅ Balanced vacation: good length and company contribution.");
    } else {
      notes.push("Tip: Aim for 7–14 days and use company contribution + meal stipend smartly.");
    }
    vacNote.textContent = notes.join(' ');
  }

  function calculateCommute(){
    const fare = clamp(comFare.value);
    const rides = clamp(comRides.value);
    const monthlySpend = fare * rides;

    const rawCover = monthlySpend * (Number(travelCfg.uber_cover_pct ?? 50)/100);
    const cappedCover = Math.min(rawCover, Number(travelCfg.uber_monthly_cap ?? 200));
    const you = Math.max(0, monthlySpend - cappedCover);

    comSpend.textContent = fmt(monthlySpend);
    comCoverRaw.textContent = fmt(rawCover);
    comCoverCap.textContent = fmt(cappedCover);
    comYouPay.textContent = fmt(you);
  }
}

// Guard old print button binding
if (typeof printSummary !== 'undefined' && printSummary) {
  printSummary.addEventListener('click', ()=> window.print());
}

/* =========================
   AI Benefits Advisor (no external API)
   ========================= */

// helpers
const $$ = (sel, root=document)=> root.querySelector(sel);
const $all = (sel, root=document)=> [...root.querySelectorAll(sel)];
const clampNum = v => Math.max(0, Number(v) || 0);
const aiModal = document.getElementById('aiModal');
const aiBody  = document.getElementById('aiBody');
const aiOpen  = document.getElementById('openAdvisor');
const aiClose = document.getElementById('aiClose');
const aiBack  = document.getElementById('aiBack');
const aiNext  = document.getElementById('aiNext');

let aiStep = 0;
let aiAnswers = {};

const steps = [
  {
    id: 'intro',
    render(){ return msgAI(
`Hi! I’ll ask a few quick questions to suggest the best plan for you.

You can answer roughly — the goal is a good fit, fast.`
    ); }
  },
  {
    id: 'demographics',
    render(){
      return form([
        row('Age', `<input id="q_age" type="number" min="18" value="${aiAnswers.age ?? 28}">`),
        row('Household size', `<input id="q_house" type="number" min="1" value="${aiAnswers.house ?? 1}">`),
        row('Annual income ($)', `<input id="q_income" type="number" min="0" step="1000" value="${aiAnswers.income ?? 80000}">`),
      ]);
    },
    collect(){
      aiAnswers.age = clampNum($('#q_age').value);
      aiAnswers.house = Math.max(1, clampNum($('#q_house').value));
      aiAnswers.income = clampNum($('#q_income').value);
    }
  },
  {
    id: 'usage',
    render(){
      return form([
        row('Doctor visits (year)', `<select id="q_visits">
            ${numOpts([0,1,2,3,4,5,6,8,10,12], aiAnswers.visits ?? 2)}
          </select>`),
        row('Rx meds per month', `<select id="q_rx">
            ${numOpts([0,1,2,3,4,5], aiAnswers.rx ?? 0)}
          </select>`),
        row('Expected procedure?', `<select id="q_procedure">
            ${opt('no','No', aiAnswers.procedure==='no' || !aiAnswers.procedure)}
            ${opt('minor','Minor (e.g., imaging)')}
            ${opt('major','Major (e.g., surgery)')}
          </select>`),
      ]);
    },
    collect(){
      aiAnswers.visits = clampNum($('#q_visits').value);
      aiAnswers.rx = clampNum($('#q_rx').value);
      aiAnswers.procedure = $('#q_procedure').value;
    }
  },
  {
    id: 'money',
    render(){
      return form([
        row('Risk tolerance', `<select id="q_risk">
            ${opt('low','Low', aiAnswers.risk==='low' || !aiAnswers.risk)}
            ${opt('med','Medium')}
            ${opt('high','High')}
          </select>`),
        row('Can afford full deductible?', `<select id="q_liq">
            ${opt('no','Not easily', aiAnswers.liq==='no' || !aiAnswers.liq)}
            ${opt('yes','Yes')}
          </select>`),
        row('Marginal tax rate', `<select id="q_tax">
            ${numOpts([0,10,12,22,24,32,35,37], aiAnswers.tax ?? 24)}%
          </select>`),
        row('Interested in HSA?', `<select id="q_hsa">
            ${opt('maybe','Maybe', aiAnswers.hsa==='maybe' || !aiAnswers.hsa)}
            ${opt('yes','Yes')}
            ${opt('no','No')}
          </select>`),
      ]);
    },
    collect(){
      aiAnswers.risk = $('#q_risk').value;
      aiAnswers.liq = $('#q_liq').value;
      aiAnswers.tax = clampNum($('#q_tax').value);
      aiAnswers.hsa = $('#q_hsa').value;
    }
  },
  {
    id: 'result',
    render(){
      const rec = scorePlans(aiAnswers, COMPANY.plans);
      const best = rec[0];
      const second = rec[1];

      const why = [
        best.flags.includes('low_premium') && 'lower monthly cost suits light/uncertain usage',
        best.flags.includes('low_deductible') && 'lower deductible fits low risk tolerance',
        best.flags.includes('hsa_fit') && 'HSA eligibility pairs well with your tax bracket',
        best.flags.includes('oop_protect') && 'strong out-of-pocket protection for higher usage',
      ].filter(Boolean).map(b=>`• ${b}`).join('\n');

      const html = `
        <div class="ai-reco">
          <h4>Recommended plan: <b>${best.name}</b> <small>(${best.tier})</small></h4>
          <div>Premium $${best.premium_month}/mo • Deductible $${best.deductible} • OOP max $${best.oop_max} • HSA ${best.hsa_eligible?'Yes':'No'}</div>
          ${why ? `<div class="why" style="white-space:pre-wrap;margin-top:8px">${why}</div>`:''}
          <div class="ai-cta">
            <button id="aiChooseBest" class="btn primary">Use this plan</button>
            ${second ? `<button id="aiChooseSecond" class="btn">See ${second.name}</button>`:''}
          </div>
        </div>
      `;

      const msg = msgAI(`Thanks! Based on your answers, here’s what I recommend:`);
      const block = document.createElement('div');
      block.innerHTML = html;

      const wrap = document.createElement('div');
      wrap.appendChild(msg);
      wrap.appendChild(block);

      queueMicrotask(()=>{
        const choose = (p) => {
          currentPlan = COMPANY.plans.find(pl => pl.code === p.code) || p;
          planSelect.value = currentPlan.code;
          refreshSummary();
          const btn = document.querySelector('[data-room="finance"]');
          if (btn) btn.click();
          aiModal.classList.add('hide');
        };
        document.getElementById('aiChooseBest')?.addEventListener('click', ()=> choose(best));
        document.getElementById('aiChooseSecond')?.addEventListener('click', ()=> choose(second || best));
      });

      return wrap;
    }
  },
];

// wire up modal
aiOpen?.addEventListener('click', ()=>{ openAI(); });
aiClose?.addEventListener('click', ()=> aiModal.classList.add('hide'));
aiBack?.addEventListener('click', prevStep);
aiNext?.addEventListener('click', nextStep);

function openAI(){
  aiModal.classList.remove('hide');
  aiStep = 0; aiAnswers = {};
  renderStep();
}
function renderStep(){
  aiBody.innerHTML = '';
  const s = steps[aiStep];
  const node = s.render();
  aiBody.appendChild(node);
  aiBack.disabled = aiStep === 0;
  aiNext.textContent = (aiStep === steps.length - 1) ? 'Close' : 'Next';
}
function nextStep(){
  const s = steps[aiStep];
  if (s.collect) s.collect();
  if (aiStep < steps.length - 1){
    aiStep++;
    renderStep();
  } else {
    aiModal.classList.add('hide');
  }
}
function prevStep(){
  if (aiStep > 0){
    aiStep--;
    renderStep();
  }
}

// tiny UI helpers
function msgAI(text){
  const row = document.createElement('div'); row.className = 'ai-msg ai';
  row.innerHTML = `<div class="bubble">${escapeHTML(text)}</div>`;
  return row;
}
function form(rows){
  const box = document.createElement('div');
  box.className = 'ai-msg ai';
  box.innerHTML = `<div class="bubble"><div class="ai-form">${rows.join('')}</div></div>`;
  return box;
}
function row(label, control){
  return `<div class="row"><div>${label}</div><div>${control}</div></div>`;
}
function opt(v, label, selected=false){
  return `<option value="${v}" ${selected?'selected':''}>${label}</option>`;
}
function numOpts(arr, selected){
  return arr.map(n=>`<option value="${n}" ${Number(selected)===Number(n)?'selected':''}>${n}</option>`).join('');
}
function escapeHTML(s){ return String(s).replace(/[&<>'"]/g,m=>({ '&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;' }[m])) }
function $(sel){ return document.querySelector(sel); }

// heuristic scoring
function scorePlans(answers, plans){
  const { age=28, house=1, income=80000, visits=2, rx=0, procedure='no', risk='med', liq='no', tax=24, hsa='maybe' } = answers;

  const heavyUsage = (visits >= 6) || (rx >= 3) || (procedure === 'major');
  const mediumUsage = (visits >= 3) || (rx >= 1) || (procedure === 'minor');

  const W = { premium:3, deductible:3, oop:2, copay:2, hsa:2 };

  const enriched = plans.map(p=>{
    let score = 0, flags=[];

    if (!heavyUsage) { score += W.premium * scaleInverse(p.premium_month, plans.map(x=>x.premium_month)); flags.push('low_premium'); }

    const caresAboutLowDed = (risk==='low' || liq==='no' || heavyUsage);
    if (caresAboutLowDed){ score += W.deductible * scaleInverse(p.deductible, plans.map(x=>x.deductible)); flags.push('low_deductible'); }

    if (house > 1 || heavyUsage){ score += W.oop * scaleInverse(p.oop_max, plans.map(x=>x.oop_max)); flags.push('oop_protect'); }

    if (mediumUsage || heavyUsage){ score += W.copay * scaleInverse(p.copay_gp, plans.map(x=>x.copay_gp)); }

    const likesHSA = (hsa!=='no') && (tax >= 22) && (income >= 60000);
    if (likesHSA && p.hsa_eligible){ score += W.hsa * 1.0; flags.push('hsa_fit'); }

    if ((risk==='low') && /Gold|Platinum|Plus/i.test(p.tier||'')) score += 0.5;

    return { ...p, _score: score, flags };
  });

  enriched.sort((a,b)=> b._score - a._score);
  return enriched;
}
function scaleInverse(val, arr){
  const min = Math.min(...arr), max = Math.max(...arr);
  if (max === min) return 0.5;
  return (max - val) / (max - min); // lower is better
}
