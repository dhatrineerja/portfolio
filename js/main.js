/* Dhatri Neerja · portfolio
   The page scrolls over a moonlit river (js/garden.js). This file builds the content lists, tells the
   garden where the reader is (window.STORY), and runs the reveals, the research beats and the little
   interactions. Text content lives in index.html and in the lists below. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STORY = window.STORY || (window.STORY = { p: 0, want: .5, close: 1 });

  /* ---------------- content ---------------- */
  const SKILLS = [
    ['Languages', ['Python', 'Java']],
    ['Tools & frameworks', ['Streamlit', 'LangChain', 'LangGraph', 'REST APIs', 'Git']],
    ['ML / AI', ['Scikit-learn', 'TensorFlow', 'NLP', 'LLMs', 'RAG', 'Prompt Engineering', 'Model Context Protocol (MCP)', 'SFT', 'DPO', 'Reinforcement Learning (PPO, GRPO, REINFORCE)']],
    ['Data analysis', ['Pandas', 'NumPy', 'EDA', 'Seaborn', 'Matplotlib']],
    ['Cloud & MLOps', ['AWS (Cloud Foundations)', 'DevOps and CI/CD concepts', 'ML in Production']]
  ];
  const USED = {
    'Python': ['slm', 'agent', 'netflix', 'asthma', 'ufc'],
    'Streamlit': ['netflix', 'asthma'], 'LangChain': ['agent'], 'LangGraph': ['agent'], 'REST APIs': ['agent'], 'Git': ['agent', 'netflix', 'asthma', 'ufc'],
    'Scikit-learn': ['asthma', 'netflix'], 'NLP': ['netflix', 'agent'], 'LLMs': ['slm', 'agent'], 'Prompt Engineering': ['agent'],
    'Model Context Protocol (MCP)': ['slm'], 'SFT': ['slm'], 'DPO': ['slm'], 'Reinforcement Learning (PPO, GRPO, REINFORCE)': ['slm'],
    'Pandas': ['ufc', 'asthma', 'netflix'], 'NumPy': ['ufc', 'asthma'], 'EDA': ['ufc', 'asthma'], 'Seaborn': ['ufc'], 'Matplotlib': ['ufc'],
    'AWS (Cloud Foundations)': ['cert'], 'DevOps and CI/CD concepts': ['cert'], 'ML in Production': ['cert']
  };
  const NAMES = { slm: 'the SLM tool-use research', agent: 'the LLM agent', netflix: 'the Netflix recommender', asthma: 'the asthma prediction pipeline', ufc: 'the UFC analytics dashboard', cert: 'my certifications' };

  const WORK = [
    { k: 'slm', t: 'Small Language Models for Agentic MCP Tool Use', tags: 'Research · SFT · DPO · PPO · MCP',
      hi: [['Role', 'Contributing author'], ['Model', 'Qwen2.5-Coder-3B'], ['Tool selection', '51% → 88%'], ['Status', 'Under journal review']],
      b: ['A REPL-based agent harness that lets small language models use MCP tools without loading every tool schema into context.',
          'Fine-tuned with SFT on 8,584 verified trajectories, then preference and RL training (DPO, PPO).',
          'The 3B PPO adapter scored 74.3% macro F1 on MCPToolBench++ (1,509 tasks), ahead of MCP Bridge (Qwen3-8B, 2.7× larger) at 73%.'],
      link: ['#research', 'Read the story ↑'] },
    { k: 'agent', t: 'LLM Agent with LangChain & LangGraph', tags: 'LangGraph · LangChain · LLMs',
      hi: [['Flow', 'LangGraph state, deterministic steps'], ['Output', 'Prompt templates + structured parsing'], ['Tools', 'External APIs for live information'], ['Memory', 'Context kept across multi-turn queries']],
      b: ['Designed a multistep reasoning agent leveraging LangGraph state management for controlled, deterministic execution flow.',
          'Engineered prompt templates and structured output parsing to ensure consistent, reliable responses.',
          'Integrated external APIs to enable dynamic information retrieval and tool-augmented reasoning.',
          'Implemented conversational memory handling to maintain context across multi-turn user queries.'],
      link: ['https://github.com/dhatrineerja/LLM_basic', 'View on GitHub ↗'] },
    { k: 'netflix', t: 'Netflix Recommendation System (NLP)', tags: 'NLP · TF-IDF · Streamlit',
      hi: [['Method', 'TF-IDF + cosine similarity'], ['Data', 'Movie descriptions and genres, NLP-cleaned'], ['Tuning', 'Similarity thresholds for better ranking'], ['Delivered', 'Streamlit app, real-time recommendations']],
      b: ['Cleaned and preprocessed movie metadata (descriptions, genres) using NLP techniques to prepare unstructured text for modelling.',
          'Built a content-based recommendation engine using TF-IDF vectorisation and cosine similarity.',
          'Tuned similarity thresholds to improve recommendation relevance and ranking quality.',
          'Deployed an interactive Streamlit application enabling real-time, user-driven recommendations.'],
      link: ['https://github.com/dhatrineerja/netflix-nlp', 'View on GitHub ↗'] },
    { k: 'asthma', t: 'Asthma Prediction ML Pipeline', tags: 'Scikit-learn · Classification · Streamlit',
      hi: [['Models', 'Logistic Regression vs Random Forest'], ['Evaluated by', 'AUC · F1 · precision · recall'], ['Data prep', 'Feature selection, statistical imputation'], ['Delivered', 'Streamlit app for real-time prediction']],
      b: ['Performed feature selection and handled missing data through statistical imputation techniques.',
          'Trained and benchmarked multiple classification models (Logistic Regression, Random Forest) to find the best-performing approach.',
          'Evaluated model performance using AUC, F1-score, precision and recall to ensure robust predictions.',
          'Built a Streamlit interface for real-time prediction and result visualisation.'],
      link: ['https://github.com/dhatrineerja/asthma-prediction', 'View on GitHub ↗'] },
    { k: 'ufc', t: 'UFC Data Analytics Dashboard', tags: 'EDA · Matplotlib · Seaborn',
      hi: [['Data', 'Fighters, matches and performance stats'], ['Analysis', 'EDA of trends and fighter comparisons'], ['Visuals', 'Win/loss ratios, striking statistics'], ['Tools', 'Python · Matplotlib · Seaborn']],
      b: ['Aggregated and cleaned multi-source datasets covering fighters, matches and performance statistics.',
          'Conducted exploratory data analysis to surface performance trends and fighter comparisons.',
          'Built visual dashboards (win/loss ratios, striking statistics) using Python (Matplotlib, Seaborn).'],
      link: ['https://github.com/dhatrineerja/ufc', 'View on GitHub ↗'] }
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

  const STAGES = [['SFT', '8,584 verified REPL trajectories'], ['DPO', 'Rewritten reasoning traces'],
    ['GRPO', 'Custom multi-turn, live REPL execution in rollouts (TRL’s GRPOTrainer parses only JSON)'],
    ['REINFORCE', 'Learned value baseline'], ['PPO', 'Token-level training with early stopping']];

  const BEATS = [
    { k: 'The problem', h: 'Small models drown in <em>tool schemas.</em>',
      t: 'Loading dozens of MCP tool schemas up front overflows the 32K context of a small model like Qwen2.5-Coder-3B. It picks the right tool only about half the time.',
      v: () => `<div class="ctx"><div class="win">${Array.from({ length: 13 }, (_, i) => `<i class="${i > 8 ? 'over' : ''}" style="--i:${i}"></i>`).join('')}</div>
        <div class="trio">${[[51, 'tool selection'], [30, 'end-to-end'], [22, 'timeouts']].map(([n, l]) => `<div><b><span data-count="${n}">${n}</span>%</b><span>${l}</span></div>`).join('')}</div></div>` },
    { k: 'The idea', h: 'Let the model find tools <em>on demand.</em>',
      t: 'A standalone REPL-based agent harness, inspired by the RLM framework: the model discovers tools step by step instead of reading every schema up front.',
      v: () => `<div class="flow">${[['Search', 'Semantic search narrows the candidate tools'], ['List', 'Near-zero-cost listing of tool names'], ['Fetch', 'Full schema only for the tool it will call']].map(([n, d], i) => `<div style="--i:${i}"><b>${i + 1}</b><p><strong>${n}</strong><br><span>${d}</span></p></div>`).join('')}</div>
        <p class="flow-note">Only the schema it needs <b>enters the context.</b></p>` },
    { k: 'Training', h: 'Five stages of <em>training.</em>',
      t: 'Taught on verified trajectories first, then refined with preference and reinforcement learning.',
      v: () => `<div class="stages">${STAGES.map(([n, d], i) => `<div style="--i:${i}"><b>${n}</b><span>${d}</span></div>`).join('')}</div>` },
    { k: 'Results', h: 'From 51% to <em>88%.</em>',
      t: 'After supervised fine-tuning, tool selection, end-to-end accuracy and timeouts all improve.',
      v: () => `<div class="res"><div><p class="res-big"><span data-count="88" data-from="51">88</span><small>%</small></p><p>tool selection</p></div>
        <div class="bars">${[['Tool selection', 51, 88, '51% → 88%'], ['End-to-end', 30, 66, '30% → 66%'], ['Timeouts (lower is better)', 22, .6, '22% → 0.09%']].map(([n, a, b, l]) => `<div class="bar"><span>${n}<b>${l}</b></span><i style="--a:${a}%;--b:${b}%"></i></div>`).join('')}
        <p class="legend"><span><i></i>Baseline</span><span><i class="f"></i>After SFT</span></p></div></div>` },
    { k: 'Benchmark', h: 'A 3B model that <em>holds its own.</em>',
      t: 'On MCPToolBench++ (1,509 external tasks), the 3B PPO adapter reached 74.3% macro F1, ahead of MCP Bridge (Qwen3-8B, 2.7× larger) at 73%.',
      v: () => `<div class="race"><div class="bar me"><span>3B PPO adapter (this work)<b>74.3%</b></span><i></i></div>
        <div class="bar them"><span>MCP Bridge · Qwen3-8B<b>73%</b></span><i></i></div></div>
        <div class="sizes"><div class="s3"><i>3B</i>this work</div><div class="s8"><i>8B</i>MCP Bridge</div><p>2.7× smaller, and still ahead on macro F1.</p></div>` }
  ];

  /* ---------------- build ---------------- */
  const esc = s => s.replace(/&/g, '&amp;');
  $('#works').innerHTML = WORK.map((w, i) => `<li data-reveal style="--d:${i * .06}s" id="w-${w.k}">
      <button class="wk" type="button" aria-expanded="false"><span class="n">0${i + 1}</span><span><strong>${esc(w.t)}</strong><small>${esc(w.tags)}</small></span><span class="pl" aria-hidden="true"></span></button>
      <div class="wd"><div><div class="inner">
        <div class="hi">${w.hi.map(([a, b]) => `<div><small>${a}</small><span>${esc(b)}</span></div>`).join('')}</div>
        <ul>${w.b.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <a class="repo" href="${w.link[0]}"${w.link[0][0] === '#' ? '' : ' target="_blank" rel="noopener"'}>${w.link[1]}</a>
      </div></div></div></li>`).join('');
  $('#works').addEventListener('click', e => {
    const b = e.target.closest('.wk'); if (!b) return;
    const li = b.parentElement, open = !li.classList.contains('open');
    $$('#works > li.open').forEach(x => { x.classList.remove('open'); x.querySelector('.wk').setAttribute('aria-expanded', 'false'); });
    if (open) { li.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
  });
  $('#works > li').classList.add('open');
  $('#works .wk').setAttribute('aria-expanded', 'true');

  $('#roles').innerHTML = ROLES.map(([y, r, o, b], i) => `<li data-reveal style="--d:${i * .08}s"><span class="yr">${y}</span><h3>${esc(r)}</h3><p class="org">${o}</p><ul>${b.map(x => `<li>${esc(x)}</li>`).join('')}</ul></li>`).join('');

  $('#kit').innerHTML = SKILLS.map(([c, list], i) => `<div class="cat" data-reveal style="--d:${i * .06}s"><small>${esc(c)}</small><div class="chips">${list.map(s => `<button type="button" class="chip">${esc(s)}</button>`).join('')}</div></div>`).join('');
  const used = $('#used');
  const showUse = (chip) => {
    $$('.chip.on').forEach(c => c.classList.remove('on'));
    if (!chip) { used.textContent = ''; return; }
    chip.classList.add('on');
    const s = chip.textContent, u = USED[s] || [];
    used.innerHTML = u.length ? `<b>${esc(s)}</b> — used in ${u.map(k => NAMES[k]).join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : `<b>${esc(s)}</b> — part of my toolkit.`;
  };
  $('#kit').addEventListener('mouseover', e => { const c = e.target.closest('.chip'); if (c) showUse(c); });
  $('#kit').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) showUse(c); });

  // research beats
  const beatsEl = $('#beats');
  beatsEl.innerHTML = BEATS.map((b, i) => `<div class="beat" data-i="${i}"><p class="k">${String(i + 1).padStart(2, '0')} · ${b.k}</p><h3>${b.h}</h3><p class="t">${b.t}</p><div class="v"></div></div>`).join('');
  $('#ticks').innerHTML = BEATS.map(() => '<i></i>').join('');
  const beatEls = $$('.beat', beatsEl), ticks = $$('#ticks i');
  let beat = -1;
  function setBeat(i) {
    if (i === beat) return;
    const prev = beat; beat = i;
    beatEls.forEach((el, j) => {
      el.classList.toggle('on', j === i);
      el.classList.toggle('out', j < i);
      if (j === i) {
        el.querySelector('.v').innerHTML = BEATS[j].v();   // re-render so its animations play
        el.querySelectorAll('[data-count]').forEach(countUp);
      } else if (j === prev) setTimeout(() => { if (beat !== j) el.querySelector('.v').innerHTML = ''; }, 900);
    });
    $('#beatK').textContent = `${String(i + 1).padStart(2, '0')} / 05`;
  }
  setBeat(0);

  // chapters: rail + names
  const chapters = $$('.ch');
  const ROMAN = ['·', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  $('#rail').innerHTML = chapters.map((c, i) => `<a href="#${c.id}" data-i="${i}"><span>${c.dataset.name}</span>${ROMAN[i]}<i></i></a>`).join('');
  const railLinks = $$('#rail a'), menuLinks = $$('.menu a, #sheet nav a');

  /* ---------------- text: split headings into words ---------------- */
  function split(el) {
    let n = 0;
    const walk = (node) => {
      [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(w => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
            const o = document.createElement('span'); o.className = 'wd-s';
            const i = document.createElement('span'); i.style.setProperty('--i', n++); i.textContent = w;
            o.appendChild(i); frag.appendChild(o);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) walk(ch);
      });
    };
    walk(el);
  }
  $$('[data-split]').forEach(split);
  // the gradient on <em> must sit on each word, not on the wrapper
  $$('.big em, .huge em').forEach(em => { em.querySelectorAll('.wd-s > span').forEach(s => s.classList.add('gold')); });

  /* ---------------- count-ups ---------------- */
  function countUp(el) {
    const to = parseFloat(el.dataset.count), from = parseFloat(el.dataset.from || 0), dec = +(el.dataset.dec || 0);
    if (reduce) { el.textContent = to.toFixed(dec); return; }
    const t0 = performance.now(), dur = 1700;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      el.textContent = (from + (to - from) * e).toFixed(dec);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------------- reveals ---------------- */
  let revealOn = false;
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || !revealOn) return;
    const el = e.target;
    if (el.hasAttribute('data-split')) el.classList.add('split-in'); else el.classList.add('in');
    el.querySelectorAll('[data-count]').forEach(countUp);
    if (el.matches('[data-count]')) countUp(el);
    io.unobserve(el);
  }), { threshold: .18, rootMargin: '0px 0px -6% 0px' });
  function startReveals() {
    revealOn = true;
    $$('[data-reveal],[data-split]').forEach(el => { io.unobserve(el); io.observe(el); });
  }

  /* ---------------- the story: scroll → camera, lotus side, beats ---------------- */
  const research = $('#research');
  let ticking = false;
  // the story clock, 0 -> 5: each page holds the scene at its own data-t, and the clock runs only on the
  // full-screen travels between pages, from the page before to the page after.
  // 0-2 the seed grows up through the water, 2-3 the river, 3-4 over the waterfall, 4-5 the temple at dawn
  const anchors = $$('#story [data-t]');
  const pages = $$('.page'), pagebg = $('#pagebg');
  // the lines on the scenes: each fades in and out over its own stretch (data-in to data-out) of the travel
  const lines = $$('.tv-line').map(el => ({ el, home: el.parentNode, a: +el.dataset.in, b: +el.dataset.out, o: 0 }));
  function sayLine(travel, q) {
    for (const l of lines) {
      const k = (q - l.a) / (l.b - l.a);
      const o = l.home === travel && k > 0 && k < 1 ? Math.min(1, k / .2, (1 - k) / .2) : 0;
      if (o === l.o && !o) continue;
      l.o = o; l.el.style.opacity = o.toFixed(3); l.el.style.visibility = o ? 'visible' : 'hidden';
      l.el.style.transform = reduce ? 'none' : 'translateY(' + ((.5 - k) * 36).toFixed(1) + 'px)';
    }
  }
  const LIFE = [
    { from: 0, to: 2, name: 'Seed', href: '#top' },
    { from: 2, to: 3, name: 'River', href: '#research' },
    { from: 3, to: 4, name: 'Waterfall', href: '#path' },
    { from: 4, to: 5, name: 'Temple', href: '#recognition' }
  ];
  $('#life').innerHTML = LIFE.map(g => '<a href="' + g.href + '"><span>' + g.name + '</span><b><i></i></b></a>').join('');
  const stageLinks = $$('#life a'), stageFill = $$('#life a i');
  function onScroll() {
    ticking = false;
    const vh = innerHeight, max = document.documentElement.scrollHeight - vh;
    const y = scrollY;
    STORY.p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    document.body.classList.toggle('scrolled', y > vh * .3);
    document.body.classList.toggle('at-end', y > max - vh * .35);
    // which chapter holds the middle of the screen
    let cur = 0;
    chapters.forEach((c, i) => { const r = c.getBoundingClientRect(); if (r.top <= vh * .5) cur = i; });
    const id = chapters[cur].id;
    // between the pages the scene has the whole screen: keep the subject in the middle
    STORY.want = id === 'contact' && innerWidth > 1100 ? .73 : .5;
    let t = 0;
    for (let i = anchors.length - 1; i >= 0; i--) {
      const el = anchors[i], top = i === 0 ? 0 : el.offsetTop;
      if (y < top && i > 0) continue;
      const next = anchors[i + 1];
      if (el.classList.contains('travel')) {
        // the scene has the screen to itself from here until the next page starts to show
        const q = Math.min(1, Math.max(0, (y - top) / Math.max(1, Math.min(max, next.offsetTop) - vh - top)));
        const from = i === 1 ? +el.dataset.t : +anchors[i - 1].dataset.t;
        t = from + (+next.dataset.t - from) * q;
        sayLine(el, q);
      } else {
        // a page of text: the scene behind it holds still (only the opening screen starts the seed moving)
        t = i === 0 ? +next.dataset.t * Math.min(1, Math.max(0, y / Math.max(1, next.offsetTop))) : +el.dataset.t;
        sayLine(null, 0);
      }
      break;
    }
    STORY.t = t;
    // the pages: their text takes the whole screen over a dark backdrop, fading in and out at the edges
    let cover = 0;
    for (const pg of pages) {
      const r = pg.getBoundingClientRect();
      cover = Math.max(cover, Math.min(1, Math.max(0, Math.min((vh - r.top) / (vh * .55), r.bottom / (vh * .55)))));
    }
    STORY.dim = cover;
    pagebg.style.opacity = cover.toFixed(3);
    // the stages in the bar
    LIFE.forEach((g, i) => {
      const f = Math.min(1, Math.max(0, (t - g.from) / (g.to - g.from)));
      stageFill[i].style.transform = 'scaleX(' + f.toFixed(4) + ')';
      stageLinks[i].classList.toggle('on', t >= g.from && (t < g.to || i === LIFE.length - 1));
      stageLinks[i].classList.toggle('past', t >= g.to && i < LIFE.length - 1);
    });
    // research beats
    const rr = research.getBoundingClientRect();
    const q = Math.min(.9999, Math.max(0, -rr.top / (rr.height - vh)));
    setBeat(Math.floor(q * BEATS.length));
    ticks.forEach((t, i) => t.style.setProperty('--f', Math.min(1, Math.max(0, q * BEATS.length - i))));
    // rail + menu
    railLinks.forEach((a, i) => a.classList.toggle('on', i === cur));
    menuLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
  }
  // the menu on narrow screens
  const burger = $('#burger'), sheet = $('#sheet');
  const setSheet = (open) => {
    document.body.classList.toggle('sheet-open', open);
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu');
    sheet.setAttribute('aria-hidden', !open);
  };
  burger.addEventListener('click', () => setSheet(!document.body.classList.contains('sheet-open')));
  $$('#sheet a').forEach(a => a.addEventListener('click', () => setSheet(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setSheet(false); });

  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------------- loader ---------------- */
  const loader = $('#loader'), pctEl = $('#ldPct');
  let shown = 0, target = 8, finished = false;
  const lotusEl = $('#lotus');
  const bump = v => { target = Math.max(target, v); };
  document.fonts && document.fonts.ready.then(() => bump(30));
  addEventListener('gardenready', () => bump(100));   // the story opens under the water: the lotus can finish loading meanwhile
  const webgl = () => document.documentElement.classList.contains('webgl');
  (function tick() {
    if (finished) return;
    if (lotusEl.classList.contains('ready')) bump(100);
    if (document.documentElement.classList.contains('garden-ready') && performance.now() > 9000) bump(100);
    if (!webgl() && performance.now() > 1200) bump(100);
    if (performance.now() > 14000) bump(100);
    shown += (target - shown) * .08 + .15;
    shown = Math.min(shown, target);
    pctEl.textContent = Math.round(shown);
    loader.style.setProperty('--p', shown.toFixed(1));
    if (shown >= 99.5) return finish();
    requestAnimationFrame(tick);
  })();
  function finish() {
    finished = true;
    pctEl.textContent = '100';
    setTimeout(() => {
      loader.classList.add('done');
      document.body.classList.add('loaded');
      startReveals();
      dispatchEvent(new Event('storystart'));
    }, 350);
  }

  /* ---------------- cursor ---------------- */
  const cur = $('#cursor');
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; cur.classList.add('on'); }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('on'));
    document.addEventListener('pointerover', e => cur.classList.toggle('hov', !!e.target.closest('a,button,.chip,iframe')));
    (function follow() { cx += (x - cx) * .2; cy += (y - cy) * .2; cur.style.transform = `translate3d(${cx}px,${cy}px,0)`; requestAnimationFrame(follow); })();
  }

  /* ---------------- copy email ---------------- */
  const toast = $('#toast');
  const say = (m) => { toast.textContent = m; toast.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('on'), 2200); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const v = b.dataset.copy;
    (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(() => say('Email copied'), () => say(v));
  });
})();

/* ---------- scrolling: every section lands on its first line, in one movement.
   The wheel and the touchpad drive one spring (glide), so nothing else moves the page at the same time.
   Keys and the scrollbar scroll as usual; when they stop near a first line, the page finishes the move.
   Phones and tablets do not use this: there the browser's own snapping does it (scroll-snap in style.css) ---------- */
(() => {
  if (matchMedia('(pointer: coarse)').matches && window.CSS && CSS.supports('scroll-snap-stop', 'always')) return;
  const sections = [...document.querySelectorAll('#story > .page, #story > .finale')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const limit = () => document.documentElement.scrollHeight - innerHeight;
  const topOf = (s) => Math.min(limit(), s.offsetTop);
  const isLong = (s) => s.offsetHeight > innerHeight * 1.3;

  /* the glide */
  let pos = scrollY, goal = pos, speed = 0, gliding = false, then = 0, put = -1;
  let locked = false, landed = 0, lastWheel = 0, lastPush = 0, way = 0, quiet = 0;
  const lotus = document.querySelector('#lotus iframe');
  let lotusTimer = 0;
  const step = (now) => {
    if (!gliding) return;
    const dt = Math.min(.1, Math.max(0, now - then) / 1000), W = 10; then = now;
    // a critically damped spring: the speed never jumps, and it never swings past
    const d = pos - goal, c = speed + W * d, e = Math.exp(-W * dt);
    let to = goal + (d + c * dt) * e;
    speed = (speed - W * c * dt) * e;
    if ((d < 0 && to > goal) || (d > 0 && to < goal)) { to = goal; speed = 0; }
    pos = to;
    if (Math.abs(goal - pos) < .4 && Math.abs(speed) < 8) { pos = goal; speed = 0; gliding = false; if (locked && !landed) landed = now; }
    scrollTo({ top: pos, behavior: 'instant' });
    put = scrollY;
    if (gliding) requestAnimationFrame(step);
  };
  const glide = () => { if (!gliding) { gliding = true; then = performance.now(); requestAnimationFrame(step); } };
  const halt = () => { gliding = false; locked = false; landed = 0; speed = 0; pos = goal = scrollY; clearTimeout(quiet); };
  const settleOn = (top) => { goal = top; locked = true; landed = 0; };
  // the wheel has gone quiet: finish the move if a first line is close ahead
  const finish = () => {
    if (locked) return;
    const vh = innerHeight;
    for (const s of sections) {
      const gap = topOf(s) - goal;
      if ((way > 0 && gap > 0 && gap < vh * .75) || (way < 0 && gap < 0 && gap > -vh * (isLong(s) ? .35 : .75) && topOf(s) < from - 1)) {
        settleOn(topOf(s)); return glide();
      }
    }
  };
  let from = scrollY;     // where this push started
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.shiftKey || !e.deltaY || calm.matches || e.target.closest('dialog, .sheet') || document.body.classList.contains('sheet-open')) return;
    if (!e.cancelable) return;
    e.preventDefault();
    const vh = innerHeight, now = e.timeStamp, size = Math.abs(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? vh : 1));
    const dir = e.deltaY > 0 ? 1 : -1, rest = now - lastWheel;
    if (!gliding && Math.abs(scrollY - pos) > 1) { pos = goal = scrollY; speed = 0; locked = false; }
    const fresh = rest > 140 || dir !== way, harder = size > lastPush * 1.6 && size > 12;
    if (fresh) from = pos;
    if (locked) {
      // on the way to a first line, or just there: the rest of the same push is spent
      const done = landed && (fresh || (harder && now - landed > 120) || (size >= 60 && now - landed > 450));
      if (!done && dir === way) { lastWheel = now; lastPush = size; return; }
      locked = false; landed = 0; from = pos; if (dir !== way) goal = pos;
    } else if (dir !== way) goal = pos;
    way = dir; lastWheel = now; lastPush = size;
    let to = Math.min(limit(), Math.max(0, goal + dir * size));
    for (const s of dir > 0 ? sections : [...sections].reverse()) {
      const top = topOf(s);
      if (dir > 0 ? top > goal + 1 && top <= to + vh * .45 : top < goal - 1 && top >= to - (isLong(s) ? 0 : vh * .45)) { settleOn(top); to = top; break; }
    }
    goal = to; clearTimeout(quiet); quiet = setTimeout(finish, 130);
    // the lotus would catch the wheel as it passes under the pointer
    if (lotus) { lotus.style.pointerEvents = 'none'; clearTimeout(lotusTimer); lotusTimer = setTimeout(() => { lotus.style.pointerEvents = ''; }, 700); }
    glide();
  }, { passive: false });

  /* fingers, keys and the scrollbar */
  const ios = window.CSS && CSS.supports('-webkit-touch-callout', 'none');   // let its momentum finish first
  let last = scrollY, start = scrollY, turn = 0, timer = 0, held = false, jumping = 0, aim = null, since = 0;
  const next = (near, moving) => {
    const vh = innerHeight, y = scrollY;
    for (const s of sections) {
      const top = topOf(s), gap = top - y;
      if (turn > 0 && top > start + 1 && gap < vh * near && gap > -vh) return top;
      if (turn < 0 && top < start - 1 && gap < vh * .5 && gap > -vh * (isLong(s) ? (moving ? 0 : .35) : near)) return top;
    }
    return null;
  };
  const land = (to) => {
    aim = to; since = performance.now(); clearTimeout(timer);
    scrollTo({ top: to, behavior: calm.matches ? 'instant' : 'smooth' });
    timer = setTimeout(rest, 160);
  };
  const rest = () => {
    if (aim !== null) {
      if (Math.abs(scrollY - aim) > 1.5 && performance.now() - since < 1600) { timer = setTimeout(rest, 160); return; }
      aim = null; start = last = scrollY; turn = 0; return;
    }
    if (held || !turn || Date.now() < jumping) { if (!held) start = scrollY; return; }
    const to = next(.75, false);
    turn = 0;
    if (to !== null && Math.abs(to - scrollY) > 1) land(to); else start = scrollY;
  };
  const wait = () => { clearTimeout(timer); timer = setTimeout(rest, 120); };
  addEventListener('scroll', () => {
    const y = scrollY;
    if (gliding || Math.abs(y - put) < 1) {
      if (gliding && Math.abs(y - put) > 2 && put >= 0 && Math.abs(y - pos) > 2) { pos = y; }   // something else moved the page: carry on from there
      last = start = y; turn = 0; aim = null; clearTimeout(timer); return;
    }
    put = -1;
    if (y !== last) turn = y > last ? 1 : -1;
    last = y;
    if (aim === null && !held && !ios && Date.now() >= jumping) {
      const to = next(.45, true);
      if (to !== null && Math.abs(to - y) > 1) return land(to);
    }
    wait();
  }, { passive: true });
  // a jump (a link, Home, End) already knows where it is going: stay out of its way
  const jump = () => { halt(); put = -1; aim = null; clearTimeout(timer); jumping = Date.now() + 2500; turn = 0; };
  addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) jump(); }, true);
  addEventListener('keydown', e => {
    if (e.key === 'Home' || e.key === 'End') jump();
    else if (gliding && /^(Arrow|Page| )/.test(e.key)) { halt(); put = -1; }
  });
  addEventListener('resize', () => { if (!gliding && aim === null) start = last = scrollY; });
  // never fight a finger or a dragged scrollbar
  for (const e of ['touchstart', 'mousedown']) addEventListener(e, () => { halt(); put = -1; aim = null; start = last = scrollY; held = true; clearTimeout(timer); }, { passive: true });
  for (const e of ['touchend', 'touchcancel', 'mouseup']) addEventListener(e, () => { held = false; wait(); }, { passive: true });
  addEventListener('wheel', () => { held = false; }, { passive: true });   // letting go of a scrollbar sends no mouseup
})();

/* ---------- Samsung Internet: its dark mode repaints the page but does not tell the site, so on it the
   phone colours written for dark mode (the media rules in style.css) are always switched on ---------- */
(() => {
  if (!/SamsungBrowser/i.test(navigator.userAgent)) return;
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch (e) { continue; }   // the font stylesheet is another origin's
    for (const r of rules) {
      if (r.media && r.media.mediaText.includes('prefers-color-scheme')) r.media.mediaText = '(pointer: coarse), (max-width: 760px)';
    }
  }
})();

/* ---------- résumé: opens to read; the Download button inside is the only thing that saves it ---------- */
(() => {
  const view = document.getElementById('cvview');
  if (!view || !view.showModal) return;              // old browsers follow the link to the PDF instead
  addEventListener('click', e => {
    const open = e.target.closest('[data-cv]');
    if (open) {
      e.preventDefault();
      view.querySelectorAll('img[data-src]').forEach(im => { im.src = im.dataset.src; im.removeAttribute('data-src'); });
      view.showModal();
      view.querySelector('.cv-pages').scrollTop = 0;
    } else if (e.target === view || e.target.closest('.cv-x')) view.close();   // the x, or a tap outside
  });
})();

