'use strict';

const main = document.querySelector('#main');
const sidebar = document.querySelector('#sidebar');
const topbar = document.querySelector('#topbar');
const overlay = document.querySelector('#overlay');
const storageKey = 'focus-island.records.v1';
const navItems = [
  ['home', '训练总览', 'LayoutGrid'],
  ['train', '认知训练', 'Gamepad2'],
  ['exam', '考试节奏', 'Timer'],
  ['records', '练习记录', 'ChartNoAxesColumn'],
];

let page = 'home';
let setupType = 'search';
let setupBack = 'train';
let chosenLevel = 0;
let chosenTopic = 'math';
let filterType = 'all';
let session = null;
let result = null;
let tickId = null;
let modalClose = null;
let leaveTo = null;
let storageWarning = false;
let unsaved = [];
let records = readRecords();

function esc(value) {
  const htmlChars = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, character => htmlChars[character]);
}

function icon(name, size = 19) {
  const children = icons[name].map(([tag, attributes]) => {
    const attrs = Object.entries(attributes).map(([key, value]) => `${key}="${esc(value)}"`).join(' ');
    return `<${tag} ${attrs}></${tag}>`;
  }).join('');
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${children}</svg>`;
}

function tile(name, size = 23) {
  return `<span class="icon-tile${size > 26 ? ' large' : ''}">${icon(name, size)}</span>`;
}

function button(label, action, options = {}) {
  const { name, trailing, classes = 'secondary', value, disabled, aria, autofocus } = options;
  return `<button type="button" class="btn ${classes}" data-action="${action}"${value === undefined ? '' : ` data-value="${value}"`}${disabled ? ' disabled' : ''}${aria ? ` aria-label="${aria}"` : ''}${autofocus ? ' autofocus' : ''}>${name ? icon(name, 17) : ''}${label}${trailing ? icon(trailing, 16) : ''}</button>`;
}

function renderFrame() {
  const exercisePage = ['setup', 'run', 'result'].includes(page) ? setupType === 'exam' ? 'exam' : 'train' : page;
  const title = { setup: '练习准备', run: '正在练习', result: '练习完成' }[page] || navItems.find(item => item[0] === page)[1];
  sidebar.innerHTML = `
    <button type="button" class="logo" data-action="nav" data-value="home" aria-label="专注小岛首页">
      <span class="logo-emblem">${icon('Sparkles', 23)}</span>
      <span><span class="logo-name">专注小岛</span><span class="logo-caption">儿童认知练习</span></span>
    </button>
    <nav class="side-nav">${navItems.map(([key, label, symbol]) => `
      <button type="button" class="nav-button" data-action="nav" data-value="${key}"${key === exercisePage ? ' aria-current="page"' : ''}>${icon(symbol, 18)}<span>${label}</span></button>`).join('')}
    </nav>
    <div class="sidebar-bottom"><p class="local-note">${icon('LockKeyhole', 14)}记录仅保存在当前浏览器</p></div>`;
  topbar.innerHTML = `
    <h1 class="page-title">${title}</h1>
    ${button('家长指南', 'guide', { name: 'CircleHelp', classes: 'secondary small' })}`;
}

function trainingCards() {
  return `<div class="card-grid">${trainingTypes.map(type => {
    const item = exercises[type];
    return `<button type="button" class="exercise-card tone-${item.tone}" data-action="setup" data-value="${type}">
      <span class="card-top">${tile(item.icon)}<span class="time-label">${icon('Clock3', 12)}${item.time}</span></span>
      <span class="card-title">${item.title}</span>
      <span class="card-desc">${item.desc}</span>
      <span class="card-link"><span class="link-label">开始练习</span>${icon('ArrowRight', 16)}</span>
    </button>`;
  }).join('')}</div>`;
}

function examFeature() {
  return `<section class="exam-feature tone-yellow" aria-labelledby="exam-feature-title">
    ${tile('Hourglass', 28)}
    <div class="exam-feature-copy">
      <h2 id="exam-feature-title">考试节奏</h2>
      <p>先做会的题，卡住先标记，再回头检查。</p>
    </div>
    ${button('开始演练', 'nav', { value: 'exam', trailing: 'ArrowRight' })}
  </section>`;
}

function homeView() {
  const latest = records[0];
  return `
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-art" aria-hidden="true"></div>
      <div class="hero-copy">
        <span class="hero-kicker">${icon('Sparkles', 14)}适合 8 岁左右</span>
        <h2 id="hero-title">每天一点点，<br>练习专注力</h2>
        <p>用几分钟练习持续专注、工作记忆和反应控制。</p>
        ${button('开始训练', 'setup', { classes: 'primary', value: 'search', name: 'Play', trailing: 'ArrowRight' })}
      </div>
    </section>
    <section class="dashboard-section" aria-labelledby="train-heading">
      <div class="section-heading"><h2 id="train-heading">认知训练</h2><p>选择一项开始</p></div>
      ${trainingCards()}
    </section>
    ${examFeature()}
    ${latest ? `<div class="resume-card"><span>最近练习 <strong>${recordName(latest)}</strong> · ${recordScore(latest)}</span>${button('查看记录', 'nav', { value: 'records', trailing: 'ArrowRight', classes: 'text small' })}</div>` : ''}`;
}

function trainingView() {
  return `<div class="subpage wide">
    <section class="panel page-intro">
      <div class="intro-heading">${tile('Gamepad2', 28)}<div><h2>今天练什么？</h2><p>选一项，从入门开始。熟悉规则后再加一点难度。</p></div></div>
    </section>
    ${trainingCards()}
    ${examFeature()}
  </div>`;
}

function levelNote(type, config) {
  switch (type) {
    case 'search': return `${config.rounds} 组 · 每组 ${config.cells} 个图形`;
    case 'memory': return `${config.lengths.length} 组 · 最多 ${config.lengths.at(-1)} 位数字`;
    case 'control': return `${config.rounds} 盏灯 · 每盏 ${config.ms / 1000} 秒`;
    case 'exam': return `${config.rounds} 道题`;
  }
}

function setupView(type) {
  const exercise = exercises[type];
  const isExam = type === 'exam';
  const levels = exercise.levels.map((config, index) => `
    <button type="button" class="setup-option" data-action="level" data-value="${index}" aria-pressed="${index === chosenLevel}">
      <strong>${isExam ? `${config.ms / 60000} 分钟` : levelNames[index]}</strong><span>${levelNote(type, config)}</span>
    </button>`).join('');
  return `<div class="subpage">
    ${isExam ? '' : `<div class="back-link">${button('返回', 'nav', { value: setupBack, name: 'ArrowLeft', classes: 'text small' })}</div>`}
    <section class="panel page-intro tone-${exercise.tone}">
      <div class="intro-heading">${tile(exercise.icon, 28)}<div><h2>${isExam ? '考试节奏演练' : exercise.game}</h2><p>${isExam ? '练习限时内的答题安排' : exercise.title}</p></div></div>
      <p class="intro-copy">${exercise.rules}</p>
    </section>
    <section class="panel setup-panel">
      ${isExam ? `<div class="setup-group"><h3 id="topic-label">选题型</h3><div class="option-grid two" role="group" aria-labelledby="topic-label">${Object.entries(topics).map(([key, topic]) => `
        <button type="button" class="setup-option" data-action="topic" data-value="${key}" aria-pressed="${chosenTopic === key}"><strong>${topic.title}</strong><span>${topic.note}</span></button>
      `).join('')}</div></div>` : ''}
      <div class="setup-group"><h3 id="level-label">${isExam ? '选时长' : '选难度'}</h3><div class="option-grid" role="group" aria-labelledby="level-label">${levels}</div></div>
      <div class="setup-actions">
        ${button(isExam ? '开始演练' : '准备好了，开始', 'start', { name: 'Play', classes: 'primary' })}
        ${isExam ? button('先看不计时示范', 'exam-demo', { name: 'Eye' }) : ''}
        <p>${isExam ? '开始后会倒计时，可以暂停。' : '做一轮就可以休息。'}</p>
      </div>
    </section>
    <p class="transfer-note">${icon('Lightbulb', 17)}<span><strong>在家接着练</strong> ${exercise.transfer}</span></p>
  </div>`;
}

function timeString(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function progressMarkup(label) {
  const remaining = remainingTime();
  return `<progress class="progress-track" id="session-progress" value="${remaining}" max="${session.phaseDuration}" aria-label="${label}"></progress>`;
}

function playerFrame(body, subtitle, { time = false, center = true } = {}) {
  const exercise = exercises[session.type];
  return `<div class="subpage${session.type === 'exam' ? ' wide' : ''}">
    <section class="panel session-shell tone-${exercise.tone}">
      <div class="session-toolbar">
        <div class="session-title">${tile(exercise.icon, 21)}<div><h2>${exercise.game}</h2><small>${subtitle}</small></div></div>
        <div class="session-meta">
          ${time ? `<span class="time-label">${icon('Clock3', 15)}<span id="time-left" aria-label="剩余时间">${timeString(remainingTime())}</span></span>` : ''}
          ${button('暂停', 'pause', { classes: 'secondary small', name: 'Pause' })}
        </div>
      </div>
      <div class="session-body${center ? ' center' : ''}">${body}</div>
    </section>
  </div>`;
}

function searchView() {
  const items = session.items[session.index];
  const waiting = session.phase === 'search-next';
  return playerFrame(`
    <h3>找出所有星星</h3>
    <p class="session-instruction">从第一排开始，一排一排找。</p>
    ${progressMarkup('本组剩余时间')}
    <div class="shape-grid${items.length === 20 ? ' five' : ''}">${items.map((shape, index) => {
      const pressed = session.tapped.has(index);
      return `<button type="button" class="shape-button${pressed ? shape === 'Star' ? ' is-hit' : ' is-miss' : ''}" data-action="shape" data-value="${index}" data-shape="${shape}" aria-label="第 ${index + 1} 格：${shapes[shape]}${pressed ? '（已选）' : ''}"${pressed || waiting ? ' disabled' : ''}>${icon(pressed && shape === 'Star' ? 'Check' : shape, 30)}</button>`;
    }).join('')}</div>
    <div class="session-foot" role="status">${waiting ? '这一组完成，准备下一组。' : `这一组找到 ${session.boardHits} / ${session.config.targets} 颗星星`}</div>`,
  `第 ${session.index + 1} / ${session.items.length} 组 · ${levelNames[session.level]}`, { time: !waiting });
}

function memoryView() {
  const goal = session.items[session.index];
  const show = session.phase === 'memorize';
  const feedback = session.phase === 'memory-feedback';
  const digits = show ? goal : Array.from({ length: goal.length }, (_, index) => session.recalled[index] ?? '·');
  let controls = '';
  if (show) {
    controls = progressMarkup('观察数字的剩余时间');
  } else if (feedback) {
    controls = `<p class="feedback" role="status">${session.lastMemoryCorrect ? '顺序全记对了！' : `刚才的顺序是 ${goal.join('、')}。`}</p>
    <div class="session-foot">${button(session.index + 1 === session.items.length ? '查看结果' : '下一组', 'memory-next', { classes: 'primary', trailing: 'ArrowRight' })}</div>`;
  } else {
    controls = `<div class="keypad">${Array.from({ length: 9 }, (_, index) => button(index + 1, 'digit', { value: index + 1, disabled: session.recalled.length === goal.length })).join('')}</div>
    <div class="session-foot">
      ${button('删一位', 'erase-digit', { disabled: !session.recalled.length })}
      ${button('确认顺序', 'check-digits', { classes: 'primary', disabled: session.recalled.length !== goal.length })}
    </div>`;
  }
  return playerFrame(`
    <h3>${show ? '记住这些数字' : feedback ? '这一组完成' : '按顺序点出数字'}</h3>
    <p class="session-instruction">${show ? '从左往右看，一会儿数字会藏起来。' : feedback ? '准备好后再继续。' : '点下面的数字，也可以用键盘 1–9。'}</p>
    <div class="digits" aria-label="${show ? '要记住的数字' : '已输入的数字'}">${digits.map(digit => `<span class="digit${digit === '·' ? ' blank' : ''}">${digit}</span>`).join('')}</div>
    ${controls}`, `第 ${session.index + 1} / ${session.items.length} 组 · ${levelNames[session.level]}`);
}

function controlView() {
  const between = session.phase === 'control-next';
  const go = session.items[session.index];
  const status = between ? '看下一盏' : go ? '绿灯 · 点一下' : '红灯 · 等一等';
  return playerFrame(`
    <h3>绿灯点一下，红灯等一等</h3>
    <p class="session-instruction">点「反应」或按空格。</p>
    ${progressMarkup('当前提示的剩余时间')}
    <div class="control-stimulus ${between ? 'blank' : go ? 'go' : 'stop'}" role="status">${icon(between ? 'Circle' : go ? 'Play' : 'Hand', 45)}${status}</div>
    ${button(session.responded ? '已收到' : '反应', 'respond', { classes: 'primary', name: 'Hand', disabled: between || session.responded })}
  `, `第 ${session.index + 1} / ${session.items.length} 盏 · ${levelNames[session.level]}`);
}

function examView() {
  const index = session.index;
  const item = session.items[index];
  const answered = session.answers[index];
  const count = session.items.length;
  const flag = session.flags.has(index);
  let hint = '';
  if (session.demo) {
    if (session.demoReturned) {
      hint = '回到标记题了。可以再试一次、取消标记，然后交卷。';
    } else if (session.flags.size) {
      hint = flag ? '先用答题卡换到另一题，做完再点小旗回来。' : '先看看现在这道题，做完以后，点击答题卡里带小旗的题号。';
    } else if (answered !== undefined && index < count - 1) {
      hint = '选好了。点「下一题」，看看有没有想留到最后的题。';
    } else if (Object.keys(session.answers).length) {
      hint = '挑一题留到最后，点「标记稍后」继续。';
    } else {
      hint = '挑一道会做的题，先选答案。你也可以用答题卡换题。';
    }
  }
  return playerFrame(`
    ${hint ? `<p class="demo-hint" role="status">${icon('Lightbulb', 17)}<span>${hint}</span></p>` : ''}
    <div class="exam-layout">
      <section aria-labelledby="question-heading">
        <p class="session-instruction" id="question-heading">第 ${index + 1} / ${count} 题${flag ? ' · 已标记' : ''}</p>
        <p class="exam-question${session.topic === 'math' ? ' math' : ''}">${esc(item.stem)}</p>
        <div class="answer-grid" role="group" aria-label="选答案">${item.choices.map((answer, choice) => `
          <button type="button" class="btn secondary answer" data-action="answer" data-value="${choice}" aria-pressed="${answered === choice}"><span class="choice-key">${choice + 1}</span>${esc(answer)}</button>
        `).join('')}</div>
        <div class="exam-nav">
          ${button('上一题', 'question', { name: 'ChevronLeft', value: index - 1, disabled: index === 0, classes: 'secondary small' })}
          ${button(flag ? '取消标记' : '标记稍后', 'flag', { name: 'Flag', classes: 'subtle small' })}
          ${index < count - 1 ? button('下一题', 'question', { trailing: 'ChevronRight', value: index + 1, classes: 'primary small' }) : ''}
        </div>
      </section>
      <aside class="question-map" aria-label="答题卡">
        <h3>答题卡 <small>· ${Object.keys(session.answers).length} / ${count}</small></h3>
        <div class="map-grid">${session.items.map((_, number) => {
          const marked = session.flags.has(number);
          const done = session.answers[number] !== undefined;
          const status = marked ? '已标记' : done ? '已答' : '未答';
          return `<button type="button" class="map-cell${marked ? ' flagged' : done ? ' done' : ''}" data-action="question" data-value="${number}" aria-label="第 ${number + 1} 题，${status}"${number === index ? ' aria-current="step"' : ''}>${number + 1}${marked ? icon('Flag', 9) : done ? icon('Check', 9) : ''}</button>`;
        }).join('')}</div>
        <div class="map-legend"><span>${icon('Check', 13)}已答</span><span>${icon('Flag', 13)}已标记</span></div>
        ${button('交卷', 'submit-exam', { classes: 'primary small', name: 'Check' })}
      </aside>
    </div>`, `${topics[session.topic].title} · ${session.demo ? '不计时示范' : `${session.config.ms / 60000} 分钟`}`, { time: !session.demo, center: false });
}

function liveView() {
  if (session.phase === 'ready') {
    return playerFrame(`
      <div class="control-stimulus"><span>${icon('Sparkles', 34)}</span>准备开始</div>
      ${progressMarkup('开始前的剩余时间')}
    `, exercises[session.type].title);
  }
  switch (session.type) {
    case 'search': return searchView();
    case 'memory': return memoryView();
    case 'control': return controlView();
    case 'exam': return examView();
  }
}

function recordName(record) {
  return record.type === 'exam' ? `考试节奏 · ${topics[record.topic].title}` : exercises[record.type].game;
}

function recordSettings(record) {
  return record.type === 'exam' ? `${exercises.exam.levels[record.level].ms / 60000} 分钟` : levelNames[record.level];
}

function recordScore(record) {
  const labels = { search: '找到星星', memory: '顺序全对', control: '反应正确', exam: '限时答对' };
  return `${labels[record.type]} ${record.score} / ${record.total}`;
}

function resultView() {
  const { record, previous, review, reason, demo } = result;
  const stats = {
    search: [[`${record.score} / ${record.total}`, '找到星星'], [record.mistakes, '误点次数'], [timeString(record.duration), '用时']],
    memory: [[`${record.score} / ${record.total}`, '顺序全对'], [record.maxLength || '—', '记对的最长数字串'], [timeString(record.duration), '用时']],
    control: [[`${record.score} / ${record.total}`, '反应正确'], [record.missed, '绿灯漏点'], [record.mistakes, '红灯误点']],
    exam: [[`${record.score} / ${record.total}`, demo ? '答对题数' : '限时答对'], [`${record.attempted} / ${record.total}`, '已答题数'], [record.accuracy === null ? '—' : `${record.accuracy}%`, '已答题正确率']],
  }[record.type];
  return `<div class="subpage"><section class="panel">
    <div class="result-head tone-${exercises[record.type].tone}">${tile('Trophy', 28)}<h2>${demo ? '示范完成' : reason === 'time' ? '时间到，已交卷' : '完成一轮练习'}</h2><p>${recordName(record)} · ${demo ? '不计时示范' : recordSettings(record)}</p></div>
    <div class="stat-grid">${stats.map(([amount, label]) => `<div class="stat-tile"><strong>${amount}</strong><span>${label}</span></div>`).join('')}</div>
    ${demo ? '<p class="result-info">练习记录从计时演练开始保存。下一轮可以从 2 分钟开始。</p>' : record.type === 'exam' ? `<p class="result-info">用时 ${timeString(record.duration)} · 未答 ${record.total - record.attempted} 题 · 交卷时仍有 ${record.flagged} 个标记</p>` : ''}
    ${record.type === 'search' ? `<p class="result-info">前半段找到 ${record.firstHits} / ${record.firstTotal} 颗，后半段找到 ${record.lastHits} / ${record.lastTotal} 颗。</p>` : ''}
    ${previous ? `<p class="result-info">上次同一设置 · ${recordScore(previous)}</p>` : ''}
    ${storageWarning ? '<p class="result-info warning">当前浏览器无法写入记录。请前往「练习记录」导出 CSV。</p>' : ''}
    <div class="result-actions">
      ${demo ? button('进入计时设置', 'replay', { classes: 'primary', trailing: 'ArrowRight' }) :
        button('查看记录', 'nav', { value: 'records', name: 'ChartNoAxesColumn' }) +
        button('再练一轮', 'replay', { classes: 'primary', name: 'RotateCcw' })}
    </div>
    ${review.length ? `<details class="review"><summary>复盘未答和答错的题（${review.length}）</summary><ul>${review.map(item => `
      <li>第 ${item.index + 1} 题 · ${esc(item.stem)}<small>${item.answer === undefined ? '未答' : `你的答案：${esc(item.choices[item.answer])}`} · 正确答案：${esc(item.choices[item.correct])}</small></li>`).join('')}</ul></details>` : ''}
  </section></div>`;
}

const dateFormat = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

function recordsView() {
  const visibleRecords = filterType === 'all' ? records : records.filter(record => record.type === filterType);
  return `<div class="subpage">
    <div class="record-title"><div><h2>我的练习记录</h2><p>已完成 ${records.length} 轮。比较时，尽量看同一项目和同一设置。</p></div>
      ${button('导出 CSV', 'export', { name: 'Download', disabled: !records.length })}</div>
    ${storageWarning ? '<p class="result-info warning">当前浏览器无法保存到本机，请在关闭页面前导出记录。</p>' : ''}
    <section class="panel record-panel">
      <div class="record-tools"><label>筛选项目<select id="record-filter">
        <option value="all">全部项目</option>
        ${Object.entries(exercises).map(([key, exercise]) => `<option value="${key}"${key === filterType ? ' selected' : ''}>${exercise.title}</option>`).join('')}
      </select></label>${records.length ? button('清空本机记录', 'clear-records', { classes: 'text small' }) : ''}</div>
      ${visibleRecords.length ? `<ul class="record-rows">${visibleRecords.map(record => `<li>
        <div><h3>${recordName(record)}</h3><p>${recordSettings(record)} · 用时 ${timeString(record.duration)}</p></div>
        <p class="row-metric">${recordScore(record)}${record.type === 'exam' ? ` · 已答 ${record.attempted}` : ''}</p>
        <time datetime="${new Date(record.date).toISOString()}">${dateFormat.format(new Date(record.date))}</time>
      </li>`).join('')}</ul>` : `<div class="empty">${tile('NotebookPen')}<h3>${records.length ? '这个项目还没有记录' : '还没有练习记录'}</h3><p>完成一轮后，结果会出现在这里。</p></div>`}
    </section>
  </div>`;
}

function renderMain(preserveFocus = false) {
  const previous = document.activeElement;
  const focusKey = preserveFocus && main.contains(previous) && previous.dataset.action
    ? [previous.dataset.action, previous.dataset.value] : null;
  switch (page) {
    case 'home': main.innerHTML = homeView(); break;
    case 'train': main.innerHTML = trainingView(); break;
    case 'exam': main.innerHTML = setupView('exam'); break;
    case 'setup': main.innerHTML = setupView(setupType); break;
    case 'run': main.innerHTML = liveView(); break;
    case 'result': main.innerHTML = resultView(); break;
    case 'records': main.innerHTML = recordsView(); break;
  }
  if (focusKey) {
    const destination = [...main.querySelectorAll('[data-action]:not(:disabled)')].find(element => (
      element.dataset.action === focusKey[0] && element.dataset.value === focusKey[1]
    ));
    destination?.focus({ preventScroll: true });
  }
}

function showPage(destination) {
  page = destination;
  if (page === 'exam') setupType = 'exam';
  if (page === 'records' || page === 'home') mergeRecords();
  renderFrame();
  renderMain();
  main.focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
}

function readRecords() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (!Array.isArray(data)) return [];
    return data.filter(record => {
      if (!record || !Object.hasOwn(exercises, record.type) || typeof record.id !== 'string') return false;
      if (!Number.isInteger(record.level) || !exercises[record.type].levels[record.level]) return false;
      if (record.type === 'exam' && !Object.hasOwn(topics, record.topic)) return false;
      return Number.isFinite(record.date) && Number.isFinite(new Date(record.date).getTime())
        && [record.score, record.total, record.duration].every(value => Number.isFinite(value) && value >= 0)
        && (record.type !== 'exam' || Number.isFinite(record.attempted));
    });
  } catch {
    storageWarning = true;
    return [];
  }
}

function mergeRecords() {
  const combined = [...readRecords(), ...unsaved];
  records = Array.from(new Map(combined.map(record => [record.id, record])).values());
  records.sort((a, b) => b.date - a.date);
}

function saveRecord(record) {
  unsaved.push(record);
  mergeRecords();
  try {
    localStorage.setItem(storageKey, JSON.stringify(records));
    unsaved = [];
    storageWarning = false;
  } catch {
    storageWarning = true;
  }
}

function exportRecords() {
  if (!records.length) return;
  const columns = ['时间', '项目', '设置', '用时（秒）', '正确数量', '总数', '误点次数', '漏点次数', '最长正确数字串',
    '前半段找到', '前半段目标', '后半段找到', '后半段目标', '已答题数', '已答题正确率', '交卷标记数'];
  const rows = records.map(record => {
    const isExam = record.type === 'exam';
    return [
      new Date(record.date).toLocaleString('zh-CN', { hour12: false }),
      recordName(record), recordSettings(record), Math.round(record.duration / 1000),
      record.score, record.total,
      record.type === 'search' || record.type === 'control' ? record.mistakes : '',
      record.type === 'control' ? record.missed : '',
      record.type === 'memory' ? record.maxLength : '',
      record.firstHits ?? '', record.firstTotal ?? '', record.lastHits ?? '', record.lastTotal ?? '',
      isExam ? record.attempted : '', isExam && record.accuracy !== null ? `${record.accuracy}%` : '', isExam ? record.flagged : '',
    ];
  });
  const csv = [columns, ...rows].map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = '专注小岛-练习记录.csv';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function showDialog(title, body, footer, onClose = null) {
  if (overlay.open) return;
  modalClose = onClose;
  overlay.innerHTML = `<div class="dialog-header"><h2 id="dialog-title">${title}</h2>
    ${button('', 'close-dialog', { name: 'X', classes: 'text icon', aria: '关闭' })}</div>
    <div class="dialog-copy">${body}</div><div class="dialog-actions">${footer}</div>`;
  overlay.showModal();
}

function dismissDialog(resume = true) {
  const onClose = modalClose;
  modalClose = null;
  if (overlay.open) overlay.close();
  if (resume) onClose?.();
}

overlay.addEventListener('cancel', event => {
  event.preventDefault();
  dismissDialog();
});

function openGuide() {
  freezeSession();
  const offlineLink = document.documentElement.dataset.portable
    ? ''
    : `<a class="btn secondary" href="./focus-island-offline.html" download="专注小岛.html">${icon('Download', 17)}下载离线版</a>`;
  showDialog('家长指南', `
    <ol class="guide-steps">
      <li><strong>先示范，再自己做。</strong>准备一小段作业，一次给一条简短指令，例如「先做这三道题」。请孩子说说要做什么，再让她开始。</li>
      <li><strong>只提醒下一步。</strong>做到一半停下来时，可以说「看看刚才做到哪一步」。完成后马上说清楚她做对了什么，例如「你把卡住的题标了出来，后来又回来看了」。需要时，做完一小段就起来活动一下。</li>
      <li><strong>把策略用到试卷上。</strong>先用不计时示范学会「先做会的、卡住标记、最后回看」。再选同类纸笔题，记录用时、独立答对几道、需要提醒几次，以及有没有主动回看。</li>
    </ol>
    <details class="guide-details">
      <summary>纸笔练习和记录示例</summary>
      <p>从旧试卷挑 3 道已经学过的同类题，让孩子独立做一遍。下一次换 3 道难度相近的题，沿用同样的提示方式。</p>
      <p class="guide-example">日期＿＿　题型＿＿　用时＿＿<br>独立答对＿＿ / 3　提醒＿＿次　主动回看＿＿</p>
    </details>
    <details class="guide-details">
      <summary>公开参考资料</summary>
      <ul>
        <li>把任务拆成小步、减少干扰、及时反馈。<br><a href="https://www.gosh.nhs.uk/conditions-and-treatments/general-medical-conditions/attention-deficit-hyperactivity-disorder-adhd/" target="_blank" rel="noopener noreferrer">英国大奥蒙德街儿童医院</a></li>
        <li>一次给一条简短、清晰的指令。<br><a href="https://www.nhs.uk/conditions/adhd-children-teenagers/" target="_blank" rel="noopener noreferrer">英国 NHS 家庭建议</a></li>
        <li>确认孩子理解任务、安排短休息、练习时间安排。<br><a href="https://www.cdc.gov/adhd/treatment/classroom.html" target="_blank" rel="noopener noreferrer">美国 CDC 课堂支持</a></li>
        <li>用规则游戏练习记忆和注意，逐步增加难度。<br><a href="https://developingchild.harvard.edu/wp-content/uploads/2024/10/Executive-Function-Activities-for-7-to-12-year-olds.pdf" target="_blank" rel="noopener noreferrer">哈佛大学儿童发展中心 7–12 岁活动手册</a></li>
      </ul>
    </details>
    <p class="guide-limits">这些是根据公开资料改编的家庭练习。医院的 CCRT 项目与训练安排由就诊医生说明。本站记录保存在当前浏览器，可导出 CSV。</p>
  `, `${offlineLink}${button('知道了', 'close-dialog', { classes: 'primary', autofocus: true })}`, resumeSession);
}

function openPause(destination = null, hidden = false) {
  if (!session || overlay.open) return;
  leaveTo = destination;
  freezeSession();
  showDialog(destination ? '离开本轮练习？' : '练习暂停了',
    `<p>${destination ? '离开后，本轮进度会结束。完成的练习才会存入记录。' : hidden ? '页面切到后台时已暂停。准备好就继续。' : '可以休息一下，准备好再继续。'}</p>`,
    button(destination ? '离开本轮' : '退出本轮', 'quit') + button('继续练习', 'close-dialog', { classes: 'primary', autofocus: true }),
    resumeSession);
}

function stopClock() {
  window.clearTimeout(tickId);
  tickId = null;
}

function remainingTime() {
  if (!session) return 0;
  return Math.min(session.phaseDuration ?? 0, Math.max(0, session.deadline === null ? session.remaining ?? 0 : session.deadline - performance.now()));
}

function elapsedTime() {
  return session.activeMs + (session.activeFrom === null ? 0 : performance.now() - session.activeFrom);
}

function freezeSession() {
  if (!session || session.paused) return;
  session.remaining = remainingTime();
  session.deadline = null;
  session.activeMs = elapsedTime();
  session.activeFrom = null;
  session.paused = true;
  stopClock();
}

function resumeSession() {
  if (!session || !session.paused) return;
  session.paused = false;
  if (session.phaseDuration !== null) session.deadline = performance.now() + session.remaining;
  if (session.phase !== 'ready') session.activeFrom = performance.now();
  updateClock();
}

function updateClock() {
  stopClock();
  if (!session || session.paused || session.deadline === null) return;
  const remaining = remainingTime();
  const time = document.querySelector('#time-left');
  const progress = document.querySelector('#session-progress');
  if (time && time.textContent !== timeString(remaining)) time.textContent = timeString(remaining);
  if (progress) progress.value = remaining;
  if (remaining <= 0) {
    advancePhase();
  } else {
    tickId = window.setTimeout(updateClock, Math.min(100, remaining));
  }
}

function setPhase(phase, ms = null) {
  session.phase = phase;
  session.phaseDuration = ms;
  session.remaining = ms;
  session.deadline = ms === null ? null : performance.now() + ms;
  renderMain(true);
  updateClock();
}

function startSession(demo = false) {
  const type = setupType;
  const level = chosenLevel;
  session = {
    type, level, topic: chosenTopic, config: exercises[type].levels[level],
    items: demo ? makeExamDemo(chosenTopic) : makeItems(type, level, chosenTopic), index: 0,
    demo, demoReturned: false,
    score: 0, mistakes: 0, missed: 0, maxLength: 0, boardResults: [],
    answers: Object.create(null), flags: new Set(),
    paused: false, activeFrom: null, activeMs: 0,
    phase: 'ready', phaseDuration: 1250, deadline: performance.now() + 1250,
  };
  showPage('run');
  if (demo) advancePhase();
  else updateClock();
}

function startItem() {
  const { type, items, index, config } = session;
  switch (type) {
    case 'search':
      session.tapped = new Set();
      session.boardHits = 0;
      setPhase('search', config.ms);
      break;
    case 'memory':
      session.recalled = [];
      setPhase('memorize', 1100 * items[index].length + 1000);
      break;
    case 'control':
      session.responded = false;
      setPhase('control', config.ms);
      break;
    case 'exam':
      setPhase('exam', session.demo ? null : config.ms);
      break;
  }
}

function nextItem() {
  if (session.index + 1 === session.items.length) {
    finishSession();
  } else {
    session.index += 1;
    startItem();
  }
}

function advancePhase() {
  switch (session.phase) {
    case 'ready':
      session.activeFrom = performance.now();
      startItem();
      break;
    case 'search':
      session.boardResults.push(session.boardHits);
      setPhase('search-next', 550);
      break;
    case 'search-next':
    case 'control-next':
      nextItem();
      break;
    case 'memorize':
      setPhase('recall');
      break;
    case 'control': {
      const go = session.items[session.index];
      if (go === session.responded) session.score += 1;
      if (go && !session.responded) session.missed += 1;
      if (!go && session.responded) session.mistakes += 1;
      setPhase('control-next', 280);
      break;
    }
    case 'exam':
      finishSession('time');
      break;
  }
}

function activePhase(phase) {
  if (!session || session.paused || session.phase !== phase) return false;
  if (session.deadline !== null && remainingTime() <= 0) {
    updateClock();
    return false;
  }
  return true;
}

function selectShape(index) {
  if (!activePhase('search') || session.tapped.has(index)) return;
  session.tapped.add(index);
  if (session.items[session.index][index] === 'Star') {
    session.boardHits += 1;
    session.score += 1;
  } else {
    session.mistakes += 1;
  }
  if (session.boardHits === session.config.targets) {
    advancePhase();
  } else {
    renderMain(true);
  }
}

function changeDigits(digit) {
  if (!activePhase('recall')) return;
  if (digit === null) {
    session.recalled.pop();
  } else if (session.recalled.length < session.items[session.index].length) {
    session.recalled.push(digit);
  }
  renderMain(true);
}

function checkDigits() {
  if (!activePhase('recall')) return;
  const goal = session.items[session.index];
  if (session.recalled.length !== goal.length) return;
  const correct = goal.every((digit, index) => digit === session.recalled[index]);
  if (correct) {
    session.score += 1;
    session.maxLength = Math.max(session.maxLength, goal.length);
  }
  session.lastMemoryCorrect = correct;
  setPhase('memory-feedback');
  main.querySelector('[data-action="memory-next"]').focus({ preventScroll: true });
}

function pressResponse() {
  if (!activePhase('control') || session.responded) return;
  session.responded = true;
  renderMain(true);
}

function answerQuestion(choice) {
  if (!activePhase('exam')) return;
  session.answers[session.index] = choice;
  renderMain(true);
}

function flagQuestion() {
  if (!activePhase('exam')) return;
  const { index, flags, items } = session;
  if (flags.has(index)) {
    flags.delete(index);
  } else {
    flags.add(index);
    if (index < items.length - 1) session.index += 1;
  }
  renderMain(true);
}

function submitExam() {
  if (!activePhase('exam')) return;
  const blank = session.items.length - Object.keys(session.answers).length;
  if (!blank) {
    finishSession();
    return;
  }
  freezeSession();
  showDialog('现在交卷吗？', `<p>还有 ${blank} 道题没答。可以返回继续作答，也可以现在交卷。</p>`,
    button('继续答题', 'close-dialog', { autofocus: true }) + button('确认交卷', 'confirm-submit', { classes: 'primary' }),
    resumeSession);
}

function finishSession(reason = 'finished') {
  stopClock();
  const { type, level, topic, score, items, config, demo } = session;
  const record = {
    id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
    date: Date.now(), type, level, topic,
    duration: Math.round(reason === 'time' ? config.ms : Math.min(elapsedTime(), type === 'exam' ? config.ms : Infinity)),
    score, total: items.length,
  };
  let review = [];
  if (type === 'exam') {
    const stats = examStats(items, session.answers, session.flags);
    Object.assign(record, { score: stats.correct, attempted: stats.attempted, accuracy: stats.accuracy, flagged: stats.flagged });
    review = stats.review;
  }
  if (type === 'search') {
    const half = Math.floor(items.length / 2);
    const hits = group => group.reduce((sum, count) => sum + count, 0);
    Object.assign(record, {
      total: items.length * config.targets,
      mistakes: session.mistakes,
      firstHits: hits(session.boardResults.slice(0, half)),
      lastHits: hits(session.boardResults.slice(-half)),
      firstTotal: half * config.targets,
      lastTotal: half * config.targets,
    });
  }
  if (type === 'memory') record.maxLength = session.maxLength;
  if (type === 'control') Object.assign(record, { missed: session.missed, mistakes: session.mistakes });

  let previous;
  if (!demo) {
    mergeRecords();
    previous = records.find(item => item.type === type && item.level === level && (type !== 'exam' || item.topic === topic));
    saveRecord(record);
  }
  result = { record, previous, review, reason, demo };
  session = null;
  showPage('result');
}

function navigate(destination) {
  if (session) {
    openPause(destination);
    return;
  }
  if (destination === 'exam' && page !== 'exam') chosenLevel = 0;
  showPage(destination);
}

function openSetup(type) {
  setupBack = page === 'home' ? 'home' : 'train';
  setupType = type;
  chosenLevel = 0;
  showPage('setup');
}

function replay() {
  setupType = result.record.type;
  chosenLevel = result.record.level;
  chosenTopic = result.record.topic;
  showPage(setupType === 'exam' ? 'exam' : 'setup');
}

function clearRecordsDialog() {
  showDialog('清空本机记录？',
    '<p>这会删除当前浏览器里的全部练习记录。需要保留一份的话，可以先导出 CSV。</p>',
    button('取消', 'close-dialog', { autofocus: true }) + button('清空记录', 'confirm-clear', { classes: 'primary' }));
}

function clearRecords() {
  dismissDialog(false);
  unsaved = [];
  try {
    localStorage.removeItem(storageKey);
    records = [];
    storageWarning = false;
  } catch {
    storageWarning = true;
  }
  showPage('records');
}

document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-action]');
  if (!trigger || trigger.disabled) return;
  const { action, value } = trigger.dataset;
  switch (action) {
    case 'nav': navigate(value); break;
    case 'setup': openSetup(value); break;
    case 'level': chosenLevel = Number(value); renderMain(true); break;
    case 'topic': chosenTopic = value; renderMain(true); break;
    case 'start': startSession(); break;
    case 'exam-demo': startSession(true); break;
    case 'guide': openGuide(); break;
    case 'pause': openPause(); break;
    case 'close-dialog': dismissDialog(); break;
    case 'quit': {
      const type = session.type;
      dismissDialog(false);
      stopClock();
      session = null;
      if (leaveTo && leaveTo === 'exam') chosenLevel = 0;
      showPage(leaveTo || (type === 'exam' ? 'exam' : 'setup'));
      break;
    }
    case 'shape': selectShape(Number(value)); break;
    case 'digit': changeDigits(Number(value)); break;
    case 'erase-digit': changeDigits(null); break;
    case 'check-digits': checkDigits(); break;
    case 'memory-next': if (activePhase('memory-feedback')) nextItem(); break;
    case 'respond': pressResponse(); break;
    case 'answer': answerQuestion(Number(value)); break;
    case 'flag': flagQuestion(); break;
    case 'question':
      if (activePhase('exam')) {
        session.index = Number(value);
        if (session.demo && trigger.classList.contains('map-cell') && session.flags.has(session.index)) {
          session.demoReturned = true;
        }
        renderMain(true);
      }
      break;
    case 'submit-exam': submitExam(); break;
    case 'confirm-submit': dismissDialog(false); finishSession(); break;
    case 'replay': replay(); break;
    case 'export': exportRecords(); break;
    case 'clear-records': clearRecordsDialog(); break;
    case 'confirm-clear': clearRecords(); break;
  }
});

document.addEventListener('change', event => {
  if (event.target.id !== 'record-filter') return;
  filterType = event.target.value;
  renderMain();
  document.querySelector('#record-filter').focus({ preventScroll: true });
});

document.addEventListener('keydown', event => {
  if (!session || session.paused || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  if (session.phase === 'control' && event.code === 'Space'
      && (!event.target.closest('button') || event.target.dataset.action === 'respond')) {
    event.preventDefault();
    pressResponse();
  } else if (session.phase === 'recall' && /^[1-9]$/.test(event.key)) {
    event.preventDefault();
    changeDigits(Number(event.key));
  } else if (session.phase === 'recall' && event.key === 'Backspace') {
    event.preventDefault();
    changeDigits(null);
  } else if (session.phase === 'exam' && /^[1-4]$/.test(event.key)) {
    event.preventDefault();
    answerQuestion(Number(event.key) - 1);
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && session && !session.paused) openPause(null, true);
});

window.addEventListener('storage', event => {
  if (event.key !== storageKey && event.key !== null) return;
  if ((page === 'home' || page === 'records') && !overlay.open) {
    mergeRecords();
    renderMain();
  }
});

showPage('home');
