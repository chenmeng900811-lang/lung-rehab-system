const store = {
  get() { return JSON.parse(localStorage.getItem('lungRehabV2') || '{}'); },
  set(data) { localStorage.setItem('lungRehabV2', JSON.stringify({ ...store.get(), ...data })); },
  reset() { localStorage.removeItem('lungRehabV2'); }
};

let page = 'home';
let currentArticle = null;
let currentModule = null;
let articleSource = 'education';
let currentTaskId = null;

function todayKey() { return new Date().toISOString().slice(0, 10); }
function completedSet() {
  const d = store.get();
  return new Set((d.completed || {})[todayKey()] || []);
}
function tasks() {
  const d = store.get();
  const stage = d.stage || 'S1';
  const level = d.level || 'basic';
  return TASK_RULES[stage](level);
}

function shell(content, active = 'home') {
  document.getElementById('app').innerHTML = `
    <div class="phone">${content}</div>
    <div class="nav">
      <button class="${active === 'home' ? 'active' : ''}" onclick="page='home';app()">今日康复</button>
      <button class="${active === 'education' ? 'active' : ''}" onclick="page='education';app()">健康教育</button>
      <button class="${active === 'mine' ? 'active' : ''}" onclick="page='mine';app()">我的康复</button>
    </div>`;
}

function app() {
  const data = store.get();
  if (!data.bound) return renderBind();
  if (!data.level && page !== 'education') return renderLevel();
  if (page === 'home') return renderHome();
  if (page === 'education') return renderEducation();
  if (page === 'educationModule') return renderEducationModule(currentModule);
  if (page === 'mine') return renderMine();
  if (page === 'stage') return renderStage();
  if (page === 'article') return renderArticle(currentArticle);
}

function renderBind() {
  document.getElementById('app').innerHTML = `
    <div class="phone">
      <h1>肺叶切除术康复助手</h1>
      <p class="muted">请在护士协助下完成首次绑定。绑定后再次扫码可自动进入个人康复页面。</p>
      <div class="card">
        <h2>入院绑定</h2>
        <input id="name" class="input" placeholder="患者姓名（可选）">
        <input id="patientId" class="input" placeholder="住院号">
        <input id="phone" class="input" placeholder="患者或主要照护者手机号">
        <button class="btn" onclick="bind()">完成绑定</button>
      </div>
    </div>`;
}

function bind() {
  const patientId = document.getElementById('patientId').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const name = document.getElementById('name').value.trim() || '患者';
  if (!patientId || !phone) { alert('请填写住院号和手机号'); return; }
  store.set({ bound: true, name, patientId, phone, stage: 'S1', completed: {} });
  page = 'home'; app();
}

function renderLevel() {
  shell(`
    <h1>请选择肺康复等级</h1>
    <div class="notice">请根据责任护士告知的结果选择，不建议患者自行判断。选择后系统将自动生成每日康复任务。</div>
    <div class="card">
      ${Object.entries(LEVELS).map(([k, v]) => `
        <label class="radio">
          <input type="radio" name="level" value="${k}">
          <b>${v.name}</b><br>
          <span class="small">${v.nurse}｜${v.desc}</span>
        </label>`).join('')}
      <button class="btn" onclick="saveLevel()">确认保存</button>
    </div>`, 'mine');
}

function saveLevel() {
  const val = document.querySelector('input[name="level"]:checked')?.value;
  if (!val) { alert('请选择等级'); return; }
  if (confirm(`请确认这与护士告知一致：${LEVELS[val].name}`)) {
    store.set({ level: val }); page = 'home'; app();
  }
}

function openArticle(id, source = page, taskId = null) {
  currentArticle = id;
  articleSource = source;
  currentTaskId = taskId;
  page = 'article';
  app();
}

function returnFromArticle() {
  if (articleSource === 'home') { page = 'home'; return app(); }
  if (articleSource === 'mine') { page = 'mine'; return app(); }
  if (articleSource === 'educationModule' && currentModule) { page = 'educationModule'; return app(); }
  page = 'education'; app();
}

function completeArticleAndReturn() {
  if (articleSource === 'home' && currentTaskId) {
    setTaskStatus(currentTaskId, 'done');
    page = 'home';
    return app();
  }
  returnFromArticle();
}
function setTaskStatus(id, status) {
  const d = store.get();
  const key = todayKey();
  const set = completedSet();
  if (status === 'done') set.add(id); else set.delete(id);
  const completed = { ...(d.completed || {}), [key]: [...set] };
  store.set({ completed }); app();
}

function renderHome() {
  const d = store.get();
  const ts = tasks();
  const done = completedSet();
  const pct = Math.round(done.size / ts.length * 100) || 0;
  shell(`
    <h1>今日康复</h1>
    <div class="card">
      <h2>康复状态卡</h2>
      <div class="status-grid">
        <div class="status"><div class="small">当前阶段</div><b>${STAGES[d.stage].display}</b></div>
        <div class="status"><div class="small">训练等级</div><b>${LEVELS[d.level].name}</b></div>
      </div>
      <p class="small">下一关键节点：${STAGES[d.stage].next}</p>
      <p class="small">今日完成 ${done.size}/${ts.length}</p>
      <div class="progress"><div class="bar" style="width:${pct}%"></div></div>
    </div>

    <div class="card">
      <h2>今天需要完成</h2>
      ${ts.map(x => `
        <div class="task ${done.has(x.id) ? 'done' : ''}">
          <div onclick="openArticle('${x.contentId}', 'home', '${x.id}')">
            <div class="task-title">${done.has(x.id) ? '✅' : '□'} ${x.title}</div>
            <div class="small">点击查看${x.type === 'train' ? '训练方法' : '学习内容'}</div>
          </div>
          <button class="btn secondary" onclick="setTaskStatus('${x.id}','${done.has(x.id) ? 'todo' : 'done'}')">${done.has(x.id) ? '取消' : '完成'}</button>
        </div>`).join('')}
    </div>

    <div class="card">
      <h3>我的住院阶段</h3>
      <p class="small">请根据医护人员告知或当前实际情况选择阶段。阶段变化后，今日任务会自动更新。</p>
      <button class="btn secondary" style="width:100%" onclick="page='stage';app()">选择/更新当前阶段</button>
    </div>`, 'home');
}


function renderStage() {
  const d = store.get();
  shell(`
    <h1>选择当前阶段</h1>
    <div class="notice">请根据医护人员告知或您的当前住院进程选择。选择后，系统会按“阶段 + 肺康复等级”自动生成今日任务。</div>
    <div class="card">
      ${Object.entries(STAGES).map(([k, v]) => `
        <label class="radio">
          <input type="radio" name="stage" value="${k}" ${d.stage === k ? 'checked' : ''}>
          <b>${v.display}</b><br>
          <span class="small">${v.name}｜下一关键节点：${v.next}</span>
        </label>`).join('')}
      <button class="btn" onclick="saveStage()">确认保存阶段</button>
    </div>
    <button class="btn ghost" onclick="page='home';app()">返回今日康复</button>`, 'mine');
}

function saveStage() {
  const val = document.querySelector('input[name="stage"]:checked')?.value;
  if (!val) { alert('请选择当前阶段'); return; }
  if (confirm(`请确认当前阶段为：${STAGES[val].name}`)) {
    store.set({ stage: val });
    page = 'home';
    app();
  }
}

function moduleSummary() {
  const groups = {};
  Object.entries(KNOWLEDGE).forEach(([id, item]) => {
    const module = item.module || item.level1 || '其他';
    groups[module] = groups[module] || { count: 0, categories: new Set() };
    groups[module].count += 1;
    if (item.category || item.level2) groups[module].categories.add(item.category || item.level2);
  });
  return Object.entries(groups).map(([module, info]) => ({
    module,
    count: info.count,
    categoryCount: info.categories.size
  })).sort((a, b) => a.module.localeCompare(b.module, 'zh-CN'));
}

function openModule(module) {
  currentModule = module;
  page = 'educationModule';
  app();
}

function renderEducation() {
  const modules = moduleSummary();
  shell(`
    <h1>健康教育</h1>
    <p class="muted">先显示9个大模块，点击后再查看该模块下的具体宣教条目。</p>
    ${modules.map(m => `
      <div class="module-card" onclick="openModule('${m.module.replace(/'/g, "\'")}')">
        <div>
          <h2>${m.module}</h2>
          <div class="small">${m.categoryCount} 个二级主题｜${m.count} 个宣教条目</div>
        </div>
        <span class="arrow">›</span>
      </div>`).join('')}`, 'education');
}

function renderEducationModule(module) {
  if (!module) { page = 'education'; return app(); }
  const categoryGroups = {};
  Object.entries(KNOWLEDGE).forEach(([id, item]) => {
    const itemModule = item.module || item.level1 || '其他';
    if (itemModule !== module) return;
    const category = item.category || item.level2 || '未分类';
    categoryGroups[category] = categoryGroups[category] || [];
    categoryGroups[category].push([id, item]);
  });
  shell(`
    <button class="btn ghost" onclick="page='education';app()">← 返回9个大模块</button>
    <h1>${module}</h1>
    <p class="muted">点击具体条目查看正文内容。</p>
    ${Object.entries(categoryGroups).map(([category, items]) => `
      <div class="card">
        <h2>${category}</h2>
        ${items.sort((a,b)=>a[0].localeCompare(b[0])).map(([id, a]) => `
          <div class="task" onclick="openArticle('${id}', 'educationModule')">
            <div>
              <div class="task-title">${id} ${a.title}</div>
              <div class="small">点击查看</div>
            </div>
            <span>›</span>
          </div>`).join('')}
      </div>`).join('')}`, 'education');
}

function renderMine() {
  const d = store.get();
  const ts = tasks();
  const done = completedSet();
  shell(`
    <h1>我的康复</h1>
    <div class="card">
      <h2>个人康复档案</h2>
      <p>👤 ${d.name}</p>
      <p>🏥 住院号：${d.patientId}</p>
      <p>📍 当前阶段：<b>${STAGES[d.stage].name}</b></p>
      <p>🫁 肺康复等级：<b>${LEVELS[d.level]?.name || '未选择'}</b></p>
      <p>📅 今日完成：<b>${done.size}/${ts.length}</b></p>
    </div>
    <div class="card">
      <h2>阶段管理</h2>
      <p>当前阶段会影响首页“今日康复任务”。</p>
      <button class="btn secondary" style="width:100%" onclick="page='stage';app()">选择/更新当前阶段</button>
    </div>
    <div class="card">
      <h2>等级说明</h2>
      <p>${LEVELS[d.level]?.desc || ''}</p>
      <div class="notice">如需修改训练等级，请先联系责任护士确认后再修改。</div>
      <button class="btn secondary" style="width:100%;margin-top:12px" onclick="renderLevel()">修改康复等级</button>
    </div>
    <button class="btn ghost" onclick="if(confirm('确定清空演示数据？')){store.reset();location.reload()}">清空演示数据</button>`, 'mine');
}

function renderArticle(id) {
  const a = KNOWLEDGE[id] || { module: '内容待补充', category: '', title: '内容待补充', text: '该内容将在后续完善。' };
  const activeTab = articleSource === 'home' ? 'home' : (articleSource === 'mine' ? 'mine' : 'education');
  const backText = articleSource === 'home' ? '返回今日康复' : (articleSource === 'mine' ? '返回我的康复' : '返回健康教育');
  const done = completedSet();
  const alreadyDone = currentTaskId && done.has(currentTaskId);
  shell(`
    <button class="btn ghost" onclick="returnFromArticle()">← ${backText}</button>
    <div class="breadcrumb">${a.module || ''}${a.category ? ' ＞ ' + a.category : ''}</div>
    <div class="card">
      <span class="tag">${a.module || '健康教育'}</span>
      <h1>${a.title}</h1>
      <p class="small">内容编号：${id}</p>
      <div class="article">${a.text || a.content || '该内容将在后续完善。'}</div>
      ${renderMediaSlots(a)}
    </div>
    ${articleSource === 'home' ? `
      <button class="btn" onclick="completeArticleAndReturn()">${alreadyDone ? '已完成，返回今日康复' : '我已完成学习/训练'}</button>
      <button class="btn ghost" onclick="returnFromArticle()">暂不完成，返回今日康复</button>
    ` : `
      <button class="btn" onclick="returnFromArticle()">我已了解</button>
    `}
    `, activeTab);
}

function renderMediaSlots(a) {
  const parts = [];
  if (a.images && a.images.length) {
    parts.push(`<div class="media-box"><b>图片资料</b>${a.images.map(src => `<img src="${src}" alt="${a.title}" class="media-img">`).join('')}</div>`);
  }
  if (a.video) {
    parts.push(`<div class="media-box"><b>视频资料</b><video src="${a.video}" controls style="width:100%;margin-top:8px;border-radius:12px"></video></div>`);
  }
  if (a.audio) {
    parts.push(`<div class="media-box"><b>音频资料</b><audio src="${a.audio}" controls style="width:100%;margin-top:8px"></audio></div>`);
  }
  if (a.animation) {
    parts.push(`<div class="media-box"><b>动画资料</b><div class="small">${a.animation}</div></div>`);
  }
  return parts.join('');
}

app();
