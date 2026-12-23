/* Dhatri Neerja: interactive portfolio dashboard
   Content lives in index.html (text) and in the data lists below (skills, research steps, projects, experience).
   To show a real screen recording for a project, put the .mp4 in assets/videos/ and set its `video` field.
   Optional photos: assets/photo.jpg (profile picture) and assets/hero.jpg (big centre background). */
{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
let introDone = !document.documentElement.classList.contains('is-intro');
const current = () => (location.hash.slice(1) || 'overview');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- toast + copy ---------- */
const toast = document.createElement('div'); toast.className = 'toast'; toast.setAttribute('role', 'status'); document.body.appendChild(toast);
let tt; const say = m => { toast.textContent = m; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 1800); };
document.addEventListener('click', e => {
  const c = e.target.closest('[data-copy]'); if (!c) return;
  navigator.clipboard.writeText(c.dataset.copy).then(() => say('Email copied'), () => say(c.dataset.copy));
});

/* ---------- data ---------- */
const SKILLS = [
  ['Languages', ['Python', 'Java']],
  ['Tools & frameworks', ['Streamlit', 'LangChain', 'LangGraph', 'REST APIs', 'Git']],
  ['ML / AI', ['Scikit-learn', 'TensorFlow', 'NLP', 'LLMs', 'RAG', 'Prompt Engineering', 'Model Context Protocol (MCP)', 'SFT', 'DPO', 'Reinforcement Learning (PPO, GRPO, REINFORCE)']],
  ['Data analysis', ['Pandas', 'NumPy', 'EDA', 'Seaborn', 'Matplotlib']],
  ['Cloud & MLOps', ['AWS (Cloud Foundations)', 'DevOps and CI/CD concepts', 'ML in Production']]
];
// where each skill shows up (project keys, 'research', 'cert')
const USED = {
  'Python': ['research', 'agent', 'netflix', 'asthma', 'ufc'], 'Java': [],
  'Streamlit': ['netflix', 'asthma'], 'LangChain': ['agent'], 'LangGraph': ['agent'], 'REST APIs': ['agent'], 'Git': ['agent', 'netflix', 'asthma', 'ufc'],
  'Scikit-learn': ['asthma', 'netflix'], 'NLP': ['netflix', 'agent'], 'LLMs': ['research', 'agent'], 'Prompt Engineering': ['agent'],
  'Model Context Protocol (MCP)': ['research'], 'SFT': ['research'], 'DPO': ['research'], 'Reinforcement Learning (PPO, GRPO, REINFORCE)': ['research'],
  'Pandas': ['ufc', 'asthma', 'netflix'], 'NumPy': ['ufc', 'asthma'], 'EDA': ['ufc', 'asthma'], 'Seaborn': ['ufc'], 'Matplotlib': ['ufc'],
  'AWS (Cloud Foundations)': ['cert'], 'DevOps and CI/CD concepts': ['cert'], 'ML in Production': ['cert']
};

const P = [
  { k: 'slm', t: 'Small Language Models for Agentic MCP Tool Use', short: 'SLM tool-use research', badge: 'Under review', research: true, tags: ['SFT', 'DPO', 'PPO', 'MCP'], video: '',
    b: ['Contributing author on a REPL-based agent harness that lets small language models use MCP tools without loading every tool schema into context.',
        'Fine-tuned Qwen2.5-Coder-3B with SFT on 8,584 verified trajectories, then preference and RL training (DPO, PPO).',
        'Raised tool-selection accuracy from 51% to 88% and end-to-end accuracy from 30% to 66%; cut timeouts from 22% to 0.09%.',
        'The 3B PPO adapter scored 74.3% macro F1 on MCPToolBench++ (1,509 tasks), ahead of MCP Bridge (Qwen3-8B, 2.7× larger) at 73%. Under review at Empirical Software Engineering (Springer) and Journal of Computer.'] },
  { k: 'agent', hi: [['Flow', 'LangGraph state, deterministic steps'], ['Output', 'Prompt templates + structured parsing'], ['Tools', 'External APIs for live information'], ['Memory', 'Context kept across multi-turn queries']], t: 'LLM Agent with LangChain & LangGraph', short: 'LLM agent', repo: 'https://github.com/dhatrineerja/LLM_basic', tags: ['LangGraph', 'LangChain', 'LLMs'], video: '',
    b: ['Designed a multistep reasoning agent leveraging LangGraph state management for controlled, deterministic execution flow.',
        'Engineered prompt templates and structured output parsing to ensure consistent, reliable responses.',
        'Integrated external APIs to enable dynamic information retrieval and tool-augmented reasoning.',
        'Implemented conversational memory handling to maintain context across multi-turn user queries.'] },
  { k: 'netflix', hi: [['Method', 'TF-IDF + cosine similarity'], ['Data', 'Movie descriptions and genres, NLP-cleaned'], ['Tuning', 'Similarity thresholds for better ranking'], ['Delivered', 'Streamlit app with real-time recommendations']], t: 'Netflix Recommendation System (NLP)', short: 'Netflix recommender', repo: 'https://github.com/dhatrineerja/netflix-nlp', tags: ['NLP', 'TF-IDF', 'Streamlit'], video: '',
    b: ['Cleaned and preprocessed movie metadata (descriptions, genres) using NLP techniques to prepare unstructured text for modelling.',
        'Built a content-based recommendation engine using TF-IDF vectorisation and cosine similarity.',
        'Tuned similarity thresholds to improve recommendation relevance and ranking quality.',
        'Deployed an interactive Streamlit application enabling real-time, user-driven recommendations.'] },
  { k: 'asthma', hi: [['Models', 'Logistic Regression vs Random Forest'], ['Evaluated by', 'AUC · F1 · precision · recall'], ['Data prep', 'Feature selection, statistical imputation'], ['Delivered', 'Streamlit app for real-time prediction']], t: 'Asthma Prediction ML Pipeline', short: 'Asthma prediction', repo: 'https://github.com/dhatrineerja/asthma-prediction', tags: ['Scikit-learn', 'Classification', 'Streamlit'], video: '',
    b: ['Performed feature selection and handled missing data through statistical imputation techniques.',
        'Trained and benchmarked multiple classification models (Logistic Regression, Random Forest) to find the best-performing approach.',
        'Evaluated model performance using AUC, F1-score, precision and recall to ensure robust predictions.',
        'Built a Streamlit interface for real-time prediction and result visualisation.'] },
  { k: 'ufc', hi: [['Data', 'Fighters, matches and performance stats'], ['Analysis', 'EDA of trends and fighter comparisons'], ['Visuals', 'Win/loss ratios, striking statistics'], ['Tools', 'Python · Matplotlib · Seaborn']], t: 'UFC Data Analytics Dashboard', short: 'UFC analytics', repo: 'https://github.com/dhatrineerja/ufc', tags: ['EDA', 'Matplotlib', 'Seaborn'], video: '',
    b: ['Aggregated and cleaned multi-source datasets covering fighters, matches and performance statistics.',
        'Conducted exploratory data analysis to surface performance trends and fighter comparisons.',
        'Built visual dashboards (win/loss ratios, striking statistics) using Python (Matplotlib, Seaborn).'] }
];

const RSTEPS = [
  ['Problem', `<h3>Problem</h3><p>Loading dozens of MCP tool schemas overflows the limited context of small language models (Qwen2.5-Coder-3B, 32K window), giving only <strong>51%</strong> tool-selection accuracy, <strong>30%</strong> end-to-end accuracy and a <strong>22%</strong> timeout rate.</p>`],
  ['Approach', `<h3>Approach</h3><p>A standalone REPL-based agent harness, inspired by the RLM framework, where the model discovers tools step by step instead of reading every schema up front.</p>
     <div class="steps"><div><b>1 · Search</b>Semantic search narrows the candidate tools</div><div><b>2 · List</b>Near-zero-cost listing of tool names</div><div><b>3 · Fetch</b>Full schema only for the tool it will call</div></div>`],
  ['Training pipeline', `<h3>Training pipeline</h3>
     <div class="steps"><div><b>SFT</b>8,584 verified REPL trajectories</div><div><b>DPO</b>Rewritten reasoning traces</div><div><b>GRPO</b>Custom multi-turn, live REPL execution in rollouts (TRL’s GRPOTrainer parses only JSON)</div><div><b>REINFORCE</b>Learned value baseline</div><div><b>PPO</b>Token-level training with early stopping</div></div>`],
  ['Results', `<h3>Results after SFT</h3><div class="cmp">
     <div><span>Tool-selection accuracy</span><div class="tr"><i data-w="51"></i><i class="f" data-w="88"></i><small>51% → 88%</small></div></div>
     <div><span>End-to-end accuracy</span><div class="tr"><i data-w="30"></i><i class="f" data-w="66"></i><small>30% → 66%</small></div></div>
     <div><span>Timeout rate (lower is better)</span><div class="tr"><i data-w="22"></i><i class="f" data-w=".6"></i><small>22% → 0.09%</small></div></div></div>
     <p class="key"><i></i>Baseline <i class="f"></i>After SFT</p>`],
  ['Benchmark', `<h3>MCPToolBench++ (1,509 external tasks)</h3><p>The 3B PPO adapter reached <strong>74.3% macro F1</strong>, outperforming MCP Bridge (Qwen3-8B, 2.7× larger) at 73%.</p>
     <div class="cmp" style="margin-top:14px"><div><span>3B PPO adapter (this work)</span><div class="tr"><i class="f" data-w="74.3"></i><small>74.3%</small></div></div>
     <div><span>MCP Bridge · Qwen3-8B</span><div class="tr"><i data-w="73"></i><small>73%</small></div></div></div>`]
];

const ROLES = [
  ['2026', 'AI/ML Head', 'DJS Compute', ['Lead the AI/ML vertical, mentoring and guiding a team of 13 mentees through structured learning and hands-on project work.',
    'Plan and conduct bootcamps and workshops covering core ML, NLP and LLM-based application development.',
    'Guide mentees in building collaborative, end-to-end AI/ML projects, from problem scoping and data preparation to model evaluation and deployment.',
    'Foster a peer-learning environment through code reviews, project check-ins and technical knowledge sharing.']],
  ['2025', 'Data Analytics & ML Mentee', 'DJS Compute', ['Collaborated cross-functionally on ML and data-driven projects supporting key technical initiatives.',
    'Contributed to model building and data analysis workflows alongside senior mentors.']],
  ['2025', 'Marketing Associate', 'DJS S4DS', ['Supported outreach campaigns and event promotions to drive community engagement.',
    'Coordinated with cross-functional teams to enhance visibility and audience reach.']]
];

/* illustrative previews (no invented numbers) */
const d = s => `style="animation-delay:${s}s"`;
const SCENE = {
  slm: `<div class="pv-scene b1"><div class="atm"></div><div class="flow">
    <div class="rowf"><span class="node up" ${d(0)}><i></i>Task</span><span class="arrow"></span><span class="node k up" ${d(.3)}>REPL agent harness</span><span class="arrow"></span><span class="node up" ${d(.6)}><i></i>MCP tools, found on demand</span></div>
    <div class="rowf"><span class="node up" ${d(.9)}><i></i>Qwen2.5-Coder-3B</span><span class="arrow"></span><span class="node up" ${d(1.1)}>SFT</span><span class="arrow"></span><span class="node up" ${d(1.3)}>DPO</span><span class="arrow"></span><span class="node up" ${d(1.5)}>PPO</span></div></div></div>`,
  agent: `<div class="pv-scene b1"><div class="atm"></div><div class="flow">
    <div class="rowf"><span class="node up" ${d(0)}><i></i>User query</span><span class="arrow"></span><span class="node up" ${d(.3)}><i></i>LangGraph state</span><span class="arrow"></span><span class="node up" ${d(.6)}><i></i>Tool call · API</span></div>
    <div class="rowf"><span class="node up" ${d(.9)}><i></i>Conversation memory</span><span class="arrow"></span><span class="node k up" ${d(1.2)}>Structured output</span></div></div>
    <div class="card-g bubble up" ${d(1.6)}><small>Agent</small>Here’s the answer, built from the API results and what you asked earlier.</div></div>`,
  netflix: `<div class="pv-scene b2"><div class="atm"></div>
    <div class="card-g up" style="left:7%;top:10%;width:52%"><small>Because you watched Inception</small>
    ${[['Interstellar', 92, '#AF6E96'], ['Arrival', 84, '#BFB2C3'], ['Tenet', 77, '#E1C2D5'], ['The Martian', 69, '#D49EC0']].map(([n, w, c], i) => `<div class="rec up" ${d(.3 + i * .2)}><span class="tt" style="background:${c}"></span>${n}<span class="sim"><i style="width:${w}%"></i></span></div>`).join('')}</div>
    <div class="card-g up" style="animation-delay:${1.2}s;right:7%;top:16%;width:30%"><small>Method</small><b>TF-IDF + cosine</b><div class="tags-g"><span>NLP</span><span>Streamlit</span></div></div></div>`,
  asthma: `<div class="pv-scene b3"><div class="atm"></div>
    <div class="card-g up" style="left:7%;top:10%;width:50%"><small>Model benchmark</small>
    <div class="mbars"><div><i class="gr" style="animation-delay:${.3}s;height:62%;background:#E1C2D5"></i>Logistic Regression</div><div><i class="gr" style="animation-delay:${.5}s;height:86%;background:#AF6E96"></i>Random Forest</div></div>
    <div class="tags-g"><span>AUC</span><span>F1</span><span>Precision</span><span>Recall</span></div></div>
    <div class="card-g up" style="animation-delay:${1}s;right:7%;top:16%;width:30%"><small>Live prediction</small><b>Streamlit app</b><div class="tags-g"><span>Imputation</span><span>Features</span></div></div></div>`,
  ufc: `<div class="pv-scene b4"><div class="atm"></div>
    <div class="card-g up" style="left:7%;top:12%;width:34%;text-align:center"><small>Win / loss ratio</small>
    <svg class="donut" viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="15.9" fill="none" stroke="#EDE2E9" stroke-width="6"/><circle cx="21" cy="21" r="15.9" fill="none" stroke="#AF6E96" stroke-width="6" stroke-dasharray="64 36" stroke-dashoffset="25"/></svg></div>
    <div class="card-g up" style="animation-delay:${.5}s;right:7%;top:12%;width:46%"><small>Striking statistics</small>
    <div class="mbars">${[55, 80, 42, 68, 90].map((h, i) => `<div><i class="gr" style="animation-delay:${.7 + i * .15}s;height:${h}%;background:${i === 4 ? '#AF6E96' : '#BFB2C3'}"></i></div>`).join('')}</div></div></div>`
};

/* ---------- views + tabs + player ---------- */
const views = $$('.view');
const ids = views.map(v => v.id.slice(2));
const IC = {
  home: '<path d="M12 3c2 3 2 6 0 9-2-3-2-6 0-9zM12 12c3-2 6-2 9 0-3 2-6 2-9 0zM12 12c-3-2-6-2-9 0 3 2 6 2 9 0zM12 12c2 3 2 6 0 9-2-3-2-6 0-9z"/>',
  contents: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  overview: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  skills: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
  research: '<path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7 15h10"/>',
  projects: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8M12 18v3"/>',
  experience: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>',
  certifications: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 21l5-3 5 3-1.5-7"/>',
  education: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3.5 2.5 8.5 2.5 12 0v-5"/>',
  contact: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'
};
$('#tabs').innerHTML = views.map(v => { const id = v.id.slice(2), n = v.dataset.title.replace(' &amp; publications', '').replace(' & publications', '');
  return `<button type="button" role="tab" data-go="${id}" aria-controls="${v.id}" aria-label="${n}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[id]}</svg><span class="tt">${n}</span></button>`; }).join('');
const tabs = $$('#tabs button');
$('#toc').innerHTML = views.slice(2).map((v, i) => `<li><button type="button" data-go="${v.id.slice(2)}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${v.dataset.title}</span><span class="s">${v.dataset.sub}</span><span class="a" aria-hidden="true">→</span></button></li>`).join('');

// the 3D lotus on the cover (js/lotus.js) blooms each time the cover is shown
function bloom() { if (window.Flower3D) window.Flower3D.bloom(); }
let cur = 0;

function show(id, opts = {}) {
  const i = Math.max(0, ids.indexOf(id)); cur = i;
  views.forEach((v, j) => v.classList.toggle('on', j === i));
  document.body.classList.toggle('on-cover', id === 'home' || i === 0);
  tabs.forEach((t, j) => t.setAttribute('aria-selected', j === i));
  const v = views[i];
  $('#pk').innerHTML = `${i + 1} / ${views.length} · ${v.dataset.title}`;
  $('#pt').innerHTML = views[(i + 1) % views.length].dataset.title.replace(' &amp; publications', '').replace(' & publications', '');
  $('#views').scrollTop = 0;
  if (opts.hash !== false && location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  if (id === 'overview' && introDone) countUp();
  if (id === 'home' && introDone) bloom();
  if (id === 'research') setStep(opts.step ?? rstep);
  if (opts.focus && innerWidth <= 1180) $('#stage').scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
}
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (!g) return;
  e.preventDefault();
  if (!g.closest('.player')) stopAuto();
  show(g.dataset.go, { step: g.dataset.step != null ? +g.dataset.step : undefined, focus: !g.closest('#tabs') });
});
$('#prev').addEventListener('click', () => { stopAuto(); show(ids[(cur - 1 + ids.length) % ids.length]); });
$('#next').addEventListener('click', () => { stopAuto(); show(ids[(cur + 1) % ids.length]); });
$('#pnext').addEventListener('click', () => { stopAuto(); show(ids[(cur + 1) % ids.length]); });
// ← / → switch sections (not while typing)
addEventListener('keydown', e => {
  if (!introDone || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (e.key === 'ArrowRight') { stopAuto(); show(ids[(cur + 1) % ids.length]); }
  else if (e.key === 'ArrowLeft') { stopAuto(); show(ids[(cur - 1 + ids.length) % ids.length]); }
});
// backdrop light follows the pointer a little
if (matchMedia('(pointer:fine)').matches && !reduce.matches) {
  const st = $('#stage');
  st.addEventListener('pointermove', e => { const r = st.getBoundingClientRect(); st.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3)); st.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3)); });
  st.addEventListener('pointerleave', () => { st.style.setProperty('--mx', 0); st.style.setProperty('--my', 0); });
}
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (ids.includes(h)) show(h, { hash: false }); });

/* guided tour: cycles through sections */
const STEP_MS = 7000; let auto = false, t0 = 0;
const play = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>`;
const pause = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>`;
function stopAuto() { if (!auto) return; auto = false; $('#auto').innerHTML = play; $('#auto').setAttribute('aria-label', 'Play tour of all sections'); $('#pbar').style.width = '0'; }
$('#auto').addEventListener('click', () => {
  if (auto) { stopAuto(); return; }
  auto = true; t0 = performance.now(); $('#auto').innerHTML = pause; $('#auto').setAttribute('aria-label', 'Pause tour');
  requestAnimationFrame(tick);
});
function tick(now) {
  if (!auto) return;
  const k = (now - t0) / STEP_MS;
  if (k >= 1) { t0 = now; show(ids[(cur + 1) % ids.length]); }
  $('#pbar').style.width = (Math.min(k, 1) * 100) + '%';
  requestAnimationFrame(tick);
}

/* ---------- overview counters ---------- */
function countUp() {
  $$('#v-overview [data-count]').forEach(el => {
    const to = +el.dataset.count, dec = +(el.dataset.dec || 0);
    if (reduce.matches) { el.textContent = to.toFixed(dec); return; }
    const s = performance.now();
    const f = now => { const k = Math.min(1, (now - s) / 900), e = 1 - (1 - k) ** 3; el.textContent = (to * e).toFixed(dec); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
}

/* ---------- skills ---------- */
const label = k => k === 'research' ? 'Research paper' : k === 'cert' ? 'Certifications' : P.find(p => p.k === k).short;
const target = k => k === 'research' ? 'data-go="research"' : k === 'cert' ? 'data-go="certifications"' : `data-project="${k}"`;
let skc = 0;
$('#skcat').innerHTML = SKILLS.map(([cat], i) => `<button type="button" role="tab" data-i="${i}">${cat}</button>`).join('');
function setCat(i, skill) {
  skc = i;
  $$('#skcat button').forEach((b, j) => b.setAttribute('aria-selected', j === i));
  $('#skchips').innerHTML = SKILLS[i][1].map(s => `<button type="button" class="chip" aria-pressed="false">${s}</button>`).join('');
  pick(skill || SKILLS[i][1][0]);
}
function pick(skill) {
  $$('.chip').forEach(c => c.setAttribute('aria-pressed', c.textContent === skill));
  const u = USED[skill] || [];
  $('#usedin').innerHTML = `<strong>${skill}</strong><span class="ui-l">${u.length ? 'used in' : 'listed on my resume'}</span>` + u.map(k => `<button type="button" ${target(k)}>${label(k)} ↗</button>`).join('');
}
$('#skcat').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setCat(+b.dataset.i); });
$('#skchips').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) pick(c.textContent); });
setCat(0);

/* ---------- summary read more ---------- */
$('#more').addEventListener('click', e => { const o = $('#sumtext').classList.toggle('open'); e.target.textContent = o ? 'Show less' : 'Read more'; e.target.setAttribute('aria-expanded', o); });

/* ---------- research steps ---------- */
let rstep = 0;
$('#rtabs').innerHTML = RSTEPS.map(([n], i) => `<button type="button" role="tab" data-i="${i}">${n}</button>`).join('');
function setStep(i) {
  rstep = i;
  $$('#rtabs button').forEach((b, j) => b.setAttribute('aria-selected', j === i));
  $('#rpanel').innerHTML = RSTEPS[i][1];
  requestAnimationFrame(() => requestAnimationFrame(() => $$('#rpanel .tr i').forEach(b => { b.style.width = b.dataset.w + '%'; })));
}
$('#rtabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setStep(+b.dataset.i); });

/* ---------- projects ---------- */
$('#plist').innerHTML = P.map((p, i) => `<button type="button" role="tab" class="pitem" data-i="${i}"><b>${p.badge ? `<em class="pbadge">${p.badge}</em>` : ''}${p.t}</b><span>${p.tags.join(' · ')}</span></button>`).join('');
function setProject(i) {
  const p = P[i]; gNow = 0; pcur = i;
  $$('.pitem').forEach((b, j) => b.setAttribute('aria-selected', j === i));
  const pd = $('#pdetail'); pd.style.animation = 'none'; void pd.offsetWidth; pd.style.animation = '';
  pd.innerHTML = `<div class="prev">${SCENE[p.k]}${p.video ? `<video src="${p.video}" autoplay muted loop playsinline></video>` : ''}</div>
    <div class="pbody"><div class="phead"><h3>${p.t}</h3><div class="pnav"><button type="button" class="pv" data-pstep="-1" aria-label="Previous project">‹</button><span>${i + 1} / ${P.length}</span><button type="button" class="pv" data-pstep="1" aria-label="Next project">›</button></div></div><div class="pres"><div class="prh">${p.research ? 'Results' : 'Highlights'}</div>${p.research ? slmResults() : hiResults(p)}</div><div class="prh">What I did</div><ul>${p.b.map(x => `<li>${x}</li>`).join('')}</ul>
    <div class="pfoot"><div class="ptags">${p.tags.map(t => `<span>${t}</span>`).join('')}</div>${p.research ? `<button class="btn d" type="button" data-go="research">Full research breakdown →</button>` : `<a class="btn d" href="${p.repo}" target="_blank" rel="noopener">View code on GitHub ↗</a>`}</div></div>`;
  if (p.research) setGM('tool');
}
$('#plist').addEventListener('click', e => { const b = e.target.closest('.pitem'); if (b) setProject(+b.dataset.i); });
let pcur = 0;
document.addEventListener('click', e => { const b = e.target.closest('[data-pstep]'); if (b) setProject((pcur + +b.dataset.pstep + P.length) % P.length); });
document.addEventListener('click', e => { const b = e.target.closest('[data-project]'); if (!b) return; stopAuto(); show('projects', { focus: true }); setProject(P.findIndex(p => p.k === b.dataset.project)); });

/* ---------- experience accordion ---------- */
$('#acc').innerHTML = ROLES.map(([y, r, o, b], i) => `<div class="card role${i === 0 ? ' open' : ''}">
  <button type="button" aria-expanded="${i === 0}" aria-controls="role${i}"><span class="yr">${y}</span><span class="rt"><b>${r}</b><span>${o}</span></span><span class="chev" aria-hidden="true">⌄</span></button>
  <ul id="role${i}">${b.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('');
$('#acc').addEventListener('click', e => {
  const b = e.target.closest('.role>button'); if (!b) return;
  const r = b.parentElement, open = !r.classList.contains('open');
  r.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
});

/* ---------- per-project results ---------- */
const GM = {
  tool: { n: 'Tool selection', label: 'Tool-selection accuracy', a: 51, b: 88 },
  e2e: { n: 'End-to-end', label: 'End-to-end accuracy', a: 30, b: 66 },
  timeout: { n: 'Timeouts', label: 'Timeout rate · lower is better', a: 22, b: .09 }
};
let tk = '';
for (let i = 0; i <= 40; i++) {
  const a = Math.PI * (1 - i / 40), r1 = i % 5 ? 108 : 103, r2 = 116;
  tk += `<line x1="${134 + r1 * Math.cos(a)}" y1="${140 - r1 * Math.sin(a)}" x2="${134 + r2 * Math.cos(a)}" y2="${140 - r2 * Math.sin(a)}" stroke="#B8A7B1" stroke-width="${i % 5 ? .8 : 1.4}"/>`;
}
const slmResults = () => `<div class="rescard">
  <div class="seg small" role="group" aria-label="Choose a result">${Object.entries(GM).map(([k, m]) => `<button type="button" aria-pressed="false" data-gm="${k}">${m.n}</button>`).join('')}</div>
  <div class="resgrid">
    <div class="gauge"><svg viewBox="0 0 268 150" aria-hidden="true"><g>${tk}</g><path class="garc" d="M34 140 A100 100 0 0 1 234 140" fill="none" stroke="#AF6E96" stroke-width="3" stroke-linecap="round" pathLength="100" stroke-dasharray="100" style="stroke-dashoffset:100"/></svg>
      <div class="gtxt"><b><span class="gv">0</span><small>%</small></b><span class="pill">after training</span><em class="gl"></em></div></div>
    <div class="rbars">
      <div><span>Baseline</span><b class="rba"></b><i><em class="rbai"></em></i></div>
      <div><span>After training</span><b class="rbb"></b><i><em class="rbbi"></em></i></div>
      <p class="rnote"><b>74.3%</b> macro F1 on MCPToolBench++ (3B PPO), ahead of MCP Bridge (Qwen3-8B, 2.7× larger) at 73%.</p>
    </div>
  </div></div>`;
let gNow = 0;
function setGM(k) {
  const m = GM[k], root = $('#pdetail .rescard'); if (!root) return;
  root.querySelectorAll('[data-gm]').forEach(b => b.setAttribute('aria-pressed', b.dataset.gm === k));
  root.querySelector('.gl').textContent = m.label;
  root.querySelector('.rba').textContent = m.a + '%'; root.querySelector('.rbb').textContent = m.b + '%';
  requestAnimationFrame(() => requestAnimationFrame(() => {
    root.querySelector('.garc').style.strokeDashoffset = 100 - Math.max(m.b, 1);
    root.querySelector('.rbai').style.width = m.a + '%'; root.querySelector('.rbbi').style.width = Math.max(m.b, 1) + '%';
  }));
  const from = gNow, to = m.b, dec = to < 1 ? 2 : 0, s = performance.now(), gv = root.querySelector('.gv');
  const f = now => { const q = reduce.matches ? 1 : Math.min(1, (now - s) / 900), e = 1 - (1 - q) ** 3; gv.textContent = (from + (to - from) * e).toFixed(dec); if (q < 1) requestAnimationFrame(f); else gNow = to; };
  requestAnimationFrame(f);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-gm]'); if (b) setGM(b.dataset.gm); });
const hiResults = p => `<div class="hilist">${p.hi.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>`;
setProject(0);

/* ---------- contact form: opens the visitor's email app ---------- */
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const n = $('#fname').value.trim(), m = $('#fmsg').value.trim();
  location.href = `mailto:dhatrineerja@gmail.com?subject=${encodeURIComponent('Portfolio enquiry from ' + n)}&body=${encodeURIComponent(m + '\n\n' + n)}`;
});

/* ---------- start (after the opening transition, if it plays) ---------- */
const start = location.hash.slice(1);
show(ids.includes(start) ? start : 'home', { hash: false });

const intro = $('#intro');
function endIntro() {
  if (introDone) return;
  introDone = true;
  clearTimeout(introT1); clearTimeout(introT2);
  document.documentElement.classList.remove('is-intro');
  intro.remove();
  if (current() === 'overview') countUp();
  if (ids[cur] === 'home') bloom();
}
let introT1, introT2;
if (introDone) intro.remove();
else {
  // charts and counters start as the panels arrive; overlay removed once everything has settled
  introT1 = setTimeout(() => { if (current() === 'overview') countUp(); if (ids[cur] === 'home') bloom(); }, 3800);
  introT2 = setTimeout(() => { introDone = true; document.documentElement.classList.remove('is-intro'); intro.remove(); }, 4700);
  intro.addEventListener('click', endIntro);
  addEventListener('keydown', endIntro, { once: true });
}
}
