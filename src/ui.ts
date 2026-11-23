export const page = String.raw`<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#28594b">
  <title>こつこつ — タスク管理</title>
  <style>
    :root{font-family:Inter,-apple-system,BlinkMacSystemFont,"Noto Sans JP","Hiragino Kaku Gothic ProN",Meiryo,sans-serif;color:#283c35;background:#f7f8f5;font-synthesis:none;--green:#28594b;--muted:#7c8881;--line:#e6eae4}
    *{box-sizing:border-box}body{margin:0}button,input{font:inherit}button{cursor:pointer}button:disabled{cursor:wait;opacity:.55}button,input{outline-offset:4px}button:focus-visible,input:focus-visible{outline:2px solid #438b70}button{color:inherit}svg{width:20px;height:20px;flex-shrink:0;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}a{color:inherit}
    .layout{min-height:100dvh;display:grid;grid-template-columns:236px 1fr}.sidebar{background:#fff;border-right:1px solid var(--line);padding:36px 22px;display:flex;flex-direction:column;gap:40px}.brand{display:flex;gap:11px;align-items:center;padding:0 10px;font-size:23px;font-weight:750;letter-spacing:.04em}.brand-icon{background:var(--green);color:white;border-radius:12px;display:grid;place-items:center;width:36px;height:36px}.brand-icon svg{width:23px;height:23px}.workspace{font-size:11px;color:#8d9891;letter-spacing:.13em;padding:0 14px;margin:0 0 17px}.nav{display:flex;flex-direction:column;gap:6px}.nav button{display:flex;align-items:center;gap:12px;border:0;background:none;border-radius:9px;padding:13px 14px;text-align:left;font-size:13px}.nav button:hover{background:#f4f6f2}.nav button[aria-pressed=true]{background:#eaf1eb;color:var(--green);font-weight:650}.count{margin-left:auto;font-size:11px;background:#f0f3ee;padding:3px 7px;border-radius:6px;min-width:24px;text-align:center}.nav button[aria-pressed=true] .count{background:#dce8dd}.sidebar-note{margin-top:auto;border-top:1px solid var(--line);padding:20px 12px 0;color:#8b958d;font-size:11px;line-height:1.9}.sidebar-note strong{display:block;font-weight:500;color:#596b60}
    .content{min-width:0}.topbar{height:88px;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;padding:0 48px;background:#ffffff7a}.breadcrumb{font-size:12px;color:var(--muted);display:flex;gap:12px;align-items:center}.breadcrumb strong{color:#43564b;font-weight:500}.today{font-size:12px;color:#6d7c70}.main{max-width:1100px;margin:0 auto;padding:52px 48px 40px}.eyebrow{font-size:10px;letter-spacing:.19em;color:#6f8a78;font-weight:650;margin:0 0 12px}.heading{display:flex;justify-content:space-between;align-items:center;gap:20px}.heading h1{font-size:30px;letter-spacing:.02em;font-weight:650;margin:0 0 12px}.subtitle{font-size:13px;color:#7b887e;line-height:1.9;margin:0}.refresh{display:flex;align-items:center;gap:8px;background:white;border:1px solid #dde4db;border-radius:8px;padding:10px 13px;font-size:11px;white-space:nowrap}.refresh:hover{background:#eff3ec}.refresh svg{width:15px;height:15px}
    .overview{display:grid;grid-template-columns:1fr 1fr 1.2fr;gap:14px;margin:30px 0}.stat{background:#fff;border:1px solid var(--line);border-radius:12px;padding:22px}.stat-label{display:flex;align-items:center;gap:9px;color:#7b887d;font-size:11px;margin:0 0 17px}.stat-label svg{width:16px;height:16px}.stat-value{display:flex;align-items:baseline;gap:8px;font-size:30px;font-weight:600;letter-spacing:-.04em;line-height:1}.stat-value span{font-size:11px;font-weight:400;color:#8e998f;letter-spacing:0}.progress-card{background:#edf2e9;border-color:#e3eadf}.progress-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}.progress-header .stat-label{margin:0;color:#58715c}.percentage{font-size:20px;color:#41634b;font-weight:600}.progress-track{height:6px;background:#dce5d6;border-radius:6px;overflow:hidden}.progress-fill{width:0;height:100%;background:#63865c;border-radius:6px;transition:width .25s}.progress-caption{font-size:10px;margin:13px 0 0;color:#7d8b76}
    .task-panel{background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden}.panel-heading{padding:25px 26px 18px;display:flex;justify-content:space-between;align-items:center;gap:16px}.panel-heading h2{margin:0;font-size:15px;font-weight:650;display:flex;align-items:center;gap:10px}.panel-heading h2 span{font-weight:400;color:#99a195;font-size:11px}.search{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:7px;padding:8px 10px;max-width:200px}.search svg{width:14px;height:14px;color:#909a90}.search input{border:0;min-width:0;width:100%;font-size:11px;background:none;color:#3c4f42}.search input:focus{outline:none}.search:focus-within{outline:2px solid #438b70;outline-offset:2px}.search input::placeholder{color:#a0a99c}.add-form{display:flex;margin:0 26px 21px;border:1px solid #dfe5db;border-radius:9px;padding:7px 7px 7px 15px;gap:12px;align-items:center;background:#fbfcf9}.add-form>svg{color:#8d9a88;width:17px;height:17px}.add-form input{flex:1;min-width:0;border:0;background:none;font-size:12px;padding:8px 0;color:#334b3d;outline-offset:1px}.add-form input::placeholder{color:#9ca594}.add-form button{border:0;background:var(--green);color:white;border-radius:6px;font-size:11px;padding:10px 18px;white-space:nowrap}.add-form button:hover{background:#1c463a}.list-meta{display:flex;align-items:center;justify-content:space-between;background:#fafbf8;border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:12px 26px;font-size:10px;color:#909b8b;letter-spacing:.02em}.task-list{list-style:none;margin:0;padding:0}.task{display:flex;align-items:center;gap:14px;padding:20px 26px;border-bottom:1px solid #eff1eb;transition:background .15s}.task:last-child{border-bottom:0}.task:hover{background:#fbfcf9}.task input[type=checkbox]{appearance:none;cursor:pointer;width:20px;height:20px;border:1.5px solid #cbd5c6;border-radius:6px;flex-shrink:0;margin:0;display:grid;place-items:center;background:#fff}.task input:checked{background:#648764;border-color:#648764}.task input:checked:after{content:"";width:8px;height:4px;border-left:2px solid white;border-bottom:2px solid white;transform:translateY(-1px) rotate(-45deg)}.task-text{min-width:0;flex:1}.task-title{font-size:13px;line-height:1.7;margin:0;overflow-wrap:anywhere}.task.completed .task-title{text-decoration:line-through;color:#9aa393}.task-date{font-size:10px;color:#a2aa9b;margin-top:5px}.badge{background:#f0f4eb;border:1px solid #e6ebdf;color:#7e8b6a;border-radius:5px;padding:4px 8px;font-size:9px;white-space:nowrap}.task.completed .badge{background:#edf4ed;border-color:#dfebdf;color:#648364}.delete{display:grid;place-items:center;border:0;background:none;border-radius:6px;color:#a4ac9e;padding:7px}.delete svg{width:15px;height:15px}.delete:hover{background:#fff0ed;color:#b3584b}.empty{padding:58px 20px 62px;text-align:center}.empty-icon{margin:0 auto 18px;border:1px solid #e6ecdf;background:#f5f8f0;display:grid;place-items:center;width:52px;height:52px;border-radius:16px;color:#93a383}.empty h3{font-size:14px;font-weight:500;margin:0 0 10px}.empty p{font-size:11px;line-height:1.9;color:#93a08b;margin:0}.panel-footer{border-top:1px solid var(--line);padding:15px 26px;font-size:10px;color:#95a08e;display:flex;align-items:center;justify-content:space-between}.connection{display:flex;align-items:center;gap:6px}.dot{width:5px;height:5px;border-radius:50%;background:#85a375}.below{font-size:10px;color:#9da794;text-align:center;margin:25px 0 0;letter-spacing:.04em}.error{background:#fff1ec;color:#a3452e;border:1px solid #f1d5c9;border-radius:8px;font-size:12px;padding:12px 16px;margin:0 0 16px;line-height:1.8}.announcement{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}[hidden]{display:none!important}
    @media(min-width:1500px){.main{padding-top:65px}.sidebar{padding-top:40px}}
    @media(max-width:1000px){.layout{grid-template-columns:205px 1fr}.topbar{padding:0 28px}.main{padding:36px 28px}.sidebar{padding-left:14px;padding-right:14px}.stat{padding:18px}.overview{gap:10px}}
    @media(max-width:720px){.layout{display:block}.sidebar{padding:18px 20px 0;border-right:0;border-bottom:1px solid var(--line);gap:18px}.brand{font-size:20px;padding:0}.brand-icon{width:31px;height:31px;border-radius:9px}.workspace,.sidebar-note,.topbar{display:none}.nav{flex-direction:row;gap:5px;padding-bottom:13px}.nav button{flex:1;justify-content:center;padding:10px 7px;font-size:11px;gap:6px}.nav button>svg{display:none}.nav .count{margin:0;padding:2px 5px;min-width:18px;font-size:10px}.main{padding:30px 18px}.heading h1{font-size:25px}.subtitle{font-size:11px}.refresh{padding:9px;font-size:0;gap:0}.refresh svg{width:17px;height:17px}.overview{grid-template-columns:1fr 1fr;margin:24px 0;gap:10px}.stat{padding:18px}.stat-value{font-size:27px}.progress-card{grid-column:1/-1;padding:16px 18px}.progress-header{margin-bottom:10px}.percentage{font-size:17px}.progress-caption{margin-top:10px}.panel-heading{padding:20px 16px 16px;gap:10px}.panel-heading h2{font-size:13px;white-space:nowrap}.search{max-width:150px;width:45%;padding:8px}.add-form{margin:0 16px 18px;padding-left:10px;gap:7px}.add-form button{padding:10px 13px}.add-form input{font-size:11px}.list-meta{padding:12px 18px}.task{padding:18px 16px;gap:10px}.task-title{font-size:12px}.badge{display:none}.panel-footer{padding:15px 18px}.empty{padding:44px 20px}.below{font-size:9px}}
    .nav button{white-space:nowrap}
    @media(max-width:720px){.desktop-label{display:none}}
    @media(prefers-reduced-motion:reduce){*{transition:none!important}}
  </style>
</head>
<body>
<div class="layout">
  <aside class="sidebar">
    <div class="brand"><span class="brand-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12 4 4 8-9"/><path d="m6 6 2 2M16 17l2 2"/></svg></span>こつこつ</div>
    <div><p class="workspace">MY WORKSPACE</p>
      <nav class="nav" aria-label="タスクの絞り込み">
        <button type="button" data-filter="all" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1.3"/><rect x="14" y="4" width="6" height="6" rx="1.3"/><rect x="4" y="14" width="6" height="6" rx="1.3"/><rect x="14" y="14" width="6" height="6" rx="1.3"/></svg><span>すべて<span class="desktop-label">のタスク</span></span><span class="count" id="nav-all">—</span></button>
        <button type="button" data-filter="active" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg>未完了<span class="count" id="nav-active">—</span></button>
        <button type="button" data-filter="completed" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="m8 12 3 3 5-6"/></svg>完了済み<span class="count" id="nav-completed">—</span></button>
      </nav>
    </div>
    <div class="sidebar-note"><strong>小さな一歩を、毎日の習慣に。</strong>ひとつずつ、自分のペースで。</div>
  </aside>
  <div class="content">
    <header class="topbar"><div class="breadcrumb">ワークスペース<span>/</span><strong>マイタスク</strong></div><time class="today" id="today"></time></header>
    <main class="main">
      <p class="eyebrow">MAKE ROOM FOR WHAT MATTERS</p>
      <div class="heading"><div><h1>今日も、ひとつずつ。</h1><p class="subtitle">頭の中の「やること」をここに。<br>小さな達成を、積み重ねていきましょう。</p></div><button class="refresh" id="refresh" type="button" aria-label="タスクを再読み込み"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 7a7 7 0 0 1 11.5-1L20 9M4 15l2.4 3A7 7 0 0 0 18 17"/></svg>再読み込み</button></div>
      <section class="overview" aria-label="タスクの状況">
        <div class="stat"><p class="stat-label"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg>これからのタスク</p><div class="stat-value"><output id="stat-active">—</output><span>件</span></div></div>
        <div class="stat"><p class="stat-label"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="m8 12 3 3 5-6"/></svg>完了したタスク</p><div class="stat-value"><output id="stat-completed">—</output><span>件</span></div></div>
        <div class="stat progress-card"><div class="progress-header"><p class="stat-label">全体の達成率</p><output class="percentage" id="percentage">—</output></div><div class="progress-track" role="progressbar" aria-label="タスクの達成率" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="progress"><div class="progress-fill" id="progress-fill"></div></div><p class="progress-caption" id="progress-caption">あなたのペースで進めましょう。</p></div>
      </section>
      <div class="error" id="error" role="alert" hidden></div>
      <section class="task-panel" aria-labelledby="list-title" id="task-panel" aria-busy="true">
        <div class="panel-heading"><h2 id="list-title">すべてのタスク <span id="visible-count"></span></h2><label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg><input id="search" type="search" placeholder="タスクを検索" aria-label="タスクを検索" autocomplete="off"></label></div>
        <form class="add-form" id="add-form"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><input id="new-title" name="title" placeholder="新しいタスクを入力してください" aria-label="新しいタスク" maxlength="200" required autocomplete="off"><button id="add-button" type="submit">追加する</button></form>
        <div class="list-meta"><span>タスク</span><span>新しい順</span></div>
        <ul class="task-list" id="task-list" aria-label="タスク一覧"></ul>
        <div class="empty" id="empty"><div class="empty-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v4H9zM9 12h6M9 16h4"/></svg></div><h3 id="empty-title">タスクを読み込んでいます</h3><p id="empty-description">少々お待ちください。</p></div>
        <footer class="panel-footer"><span id="list-summary">読み込み中…</span><span class="connection"><span class="dot" id="connection-dot"></span><span id="connection-label">接続中</span></span></footer>
      </section>
      <p class="below">ひとつ終わるたびに、少し身軽に。</p>
      <p class="announcement" id="announcement" role="status" aria-live="polite"></p>
      <noscript><p class="error">この画面を利用するには JavaScript を有効にしてください。</p></noscript>
    </main>
  </div>
</div>
<script>
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const base = location.pathname.replace(/\/+$/, '');
  let todos = [], filter = 'all', loading = true, busy = false, connected = false;
  const labels = { all: 'すべてのタスク', active: '未完了のタスク', completed: '完了したタスク' };
  const trash = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';
  $('today').textContent = new Intl.DateTimeFormat('ja-JP', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' }).format(new Date());
  $('today').dateTime = new Date().toISOString().slice(0, 10);
  function notify(message) { $('announcement').textContent = message; }
  function error(message) { $('error').textContent = message; $('error').hidden = !message; }
  async function api(path, method = 'GET', body) {
    const response = await fetch(base + path, {
      method, headers: { 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(45000)
    });
    if (!response.ok) throw new Error('API request failed: ' + response.status);
    return response.status === 204 ? null : response.json();
  }
  function render() {
    const completed = todos.filter((todo) => todo.completed).length;
    const active = todos.length - completed;
    const percentage = todos.length ? Math.round(completed / todos.length * 100) : 0;
    $('stat-active').textContent = active;
    $('stat-completed').textContent = completed;
    $('nav-all').textContent = todos.length;
    $('nav-active').textContent = active;
    $('nav-completed').textContent = completed;
    $('percentage').textContent = percentage + '%';
    $('progress').setAttribute('aria-valuenow', percentage);
    $('progress-fill').style.width = percentage + '%';
    $('progress-caption').textContent = todos.length && !active ? 'すべて完了！おつかれさまでした。' : todos.length ? todos.length + ' 件のうち ' + completed + ' 件を完了しました。' : '最初のタスクから、はじめましょう。';
    const query = $('search').value.trim().toLocaleLowerCase();
    const visible = todos.filter((todo) => (filter === 'all' || (filter === 'completed' ? todo.completed : !todo.completed)) && todo.title.toLocaleLowerCase().includes(query));
    $('list-title').firstChild.textContent = labels[filter] + ' ';
    $('visible-count').textContent = visible.length + ' 件';
    document.querySelectorAll('[data-filter]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
    const list = $('task-list');
    list.replaceChildren();
    for (const todo of visible) {
      const item = document.createElement('li');
      item.className = 'task' + (todo.completed ? ' completed' : '');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox'; checkbox.checked = todo.completed; checkbox.disabled = busy || loading;
      checkbox.setAttribute('aria-label', todo.title + (todo.completed ? ' を未完了にする' : ' を完了にする'));
      checkbox.addEventListener('change', () => mutate(async () => {
        const updated = await api('/todos/' + encodeURIComponent(todo.id), 'PATCH', { completed: !todo.completed });
        todos = todos.map((row) => row.id === updated.id ? updated : row);
        notify(updated.completed ? 'タスクを完了しました' : 'タスクを未完了に戻しました');
      }));
      const text = document.createElement('div'); text.className = 'task-text';
      const title = document.createElement('p'); title.className = 'task-title'; title.textContent = todo.title;
      const date = document.createElement('div'); date.className = 'task-date';
      date.textContent = new Intl.DateTimeFormat('ja-JP', { month: 'long', day: 'numeric' }).format(new Date(todo.createdAt)) + ' に追加';
      text.append(title, date);
      const badge = document.createElement('span'); badge.className = 'badge'; badge.textContent = todo.completed ? '完了' : '未完了';
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'delete'; remove.disabled = busy || loading; remove.innerHTML = trash;
      remove.setAttribute('aria-label', todo.title + ' を削除'); remove.title = 'タスクを削除';
      remove.addEventListener('click', () => mutate(async () => {
        await api('/todos/' + encodeURIComponent(todo.id), 'DELETE');
        todos = todos.filter((row) => row.id !== todo.id);
        notify('タスクを削除しました');
      }));
      item.append(checkbox, text, badge, remove); list.append(item);
    }
    $('empty').hidden = visible.length > 0;
    $('empty-title').textContent = loading ? 'タスクを読み込んでいます' : !connected ? 'タスクを取得できませんでした' : query ? '一致するタスクがありません' : filter === 'completed' ? '完了したタスクはまだありません' : filter === 'active' && todos.length ? 'すべてのタスクが完了しました' : 'まだタスクがありません';
    $('empty-description').textContent = loading ? '少々お待ちください。' : !connected ? '「再読み込み」からもう一度お試しください。' : query ? '別のキーワードで検索してみてください。' : filter === 'completed' ? 'タスクを完了すると、ここに表示されます。' : filter === 'active' && todos.length ? 'ひと息ついて、次の一歩へ。' : '上の入力欄から、最初のひとつを追加しましょう。';
    $('list-summary').textContent = loading ? '読み込み中…' : visible.length + ' 件を表示 / 全 ' + todos.length + ' 件';
    $('connection-label').textContent = loading ? '接続中' : connected ? '同期済み' : '未接続';
    $('connection-dot').style.background = connected ? '#85a375' : '#bdad8a';
    $('task-panel').setAttribute('aria-busy', String(busy || loading));
    $('add-button').disabled = busy || loading || !connected;
    $('add-button').textContent = busy ? '保存中…' : '追加する';
    $('new-title').disabled = busy || loading || !connected;
    $('refresh').disabled = busy || loading;
  }
  async function load() {
    if (busy) return;
    loading = true; error(''); render();
    try { const data = await api('/todos'); todos = data.items; connected = true; notify('タスクを読み込みました'); }
    catch { connected = false; error('タスクを読み込めませんでした。接続を確認して「再読み込み」を押してください。'); }
    finally { loading = false; render(); }
  }
  async function mutate(action) {
    if (busy || loading) return;
    busy = true; error(''); render();
    try { await action(); }
    catch { error('変更を保存できませんでした。再読み込みで最新の状態を確認してから、もう一度お試しください。'); }
    finally { busy = false; render(); }
  }
  $('add-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const title = $('new-title').value.trim();
    if (!title) { $('new-title').setCustomValidity('タスク名を入力してください。'); $('new-title').reportValidity(); return; }
    await mutate(async () => {
      const todo = await api('/todos', 'POST', { title });
      todos.unshift(todo); $('new-title').value = ''; notify('タスクを追加しました');
    });
    $('new-title').focus();
  });
  $('new-title').addEventListener('input', () => $('new-title').setCustomValidity(''));
  $('search').addEventListener('input', render);
  $('refresh').addEventListener('click', load);
  document.querySelectorAll('[data-filter]').forEach((button) => button.addEventListener('click', () => { filter = button.dataset.filter; render(); }));
  load();
})();
</script>
</body>
</html>`;
