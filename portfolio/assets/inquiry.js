'use strict';

const projects = new Map([
  ['poppo', 'Poppo 果味汽水'],
  ['candle-atelier', '燭形'],
  ['yuguang-coffee', '雨光咖啡'],
  ['auvren', '靜嶼 AUVREN'],
  ['foldline-studio', '摺線印務室'],
  ['shoe-care', '慢走洗鞋室'],
  ['chestnut', '栗樹下指甲工作室'],
  ['bakery', '窗台小麥麵包舖'],
  ['banana-exhibit', '香蕉，第一號'],
  ['boba', '霧島手搖'],
  ['booking', '巷口剪髮室・線上預約'],
  ['cafe', '坡上珈琲室'],
  ['florist', '野薄荷花室'],
  ['hair', '巷口剪髮室'],
  ['handknit-shop', '起針以後'],
  ['handknit-shop/bag', '起針以後・散步提袋'],
  ['handknit-shop/coaster', '起針以後・茶點杯墊'],
  ['handknit-shop/hat', '起針以後・小雨圓帽'],
  ['lash', '晨霧美睫'],
  ['nail', '杏釉指彩'],
  ['pet', '麻糬泡泡寵物美容'],
  ['pilates', '青坡皮拉提斯'],
  ['refraction-studio', '折光標本室'],
  ['resale', '舊標櫃'],
  ['spa', '沐禾芳療室'],
  ['yujin', '餘燼'],
  ['foldlight-studio', '折光製作所'],
]);
const covers = new Map([
  ['poppo', 'images/poppo-cover.webp'],
  ['candle-atelier', 'images/candle-atelier-cover.jpg'],
  ['yuguang-coffee', '../yuguang-coffee/hero.jpg'],
  ['auvren', 'images/auvren-cover.jpg'],
  ['foldline-studio', 'images/foldline-cover.jpg'],
  ['shoe-care', 'images/shoe-care-cover.jpg'],
  ['refraction-studio', 'images/refraction-cover.jpg'],
  ['yujin', 'images/yujin-cover.webp'],
  ['foldlight-studio', 'images/foldlight-cover.webp'],
]);
const sources = new Map([
  ['home', ['首頁', './']],
  ['works', ['作品集', 'works.html']],
  ['pricing', ['方案與價格', 'pricing.html']],
  ['services', ['服務資訊', 'services.html']],
  ['service-records', ['服務紀錄', 'service-records.html']],
  ['about', ['工作室', 'about.html']],
]);

// Only internal routes are accepted. Draft content never becomes part of a link.
const routes = new Map();
for (const [source, [label, href]] of sources) {
  routes.set(source, { label, href });
}
for (const [key, name] of projects) {
  let href = '../' + key + '/';
  if (key === 'chestnut') href = '../';
  if (key.startsWith('handknit-shop/')) href = '../' + key + '.html';
  const project = { name, cover: covers.get(key) };
  routes.set('demo/' + key, { ...project, label: '示範網站', href });
  if (covers.has(key)) {
    routes.set('works/' + key, { ...routes.get('works'), ...project });
    routes.set('home/' + key, { ...routes.get('home'), ...project, href: './#work' });
  }
}

const byId = id => document.getElementById(id);
const message = byId('draft');
const intro = byId('context').textContent;
const goals = document.querySelectorAll('input[name="goal"]');
const extra = byId('extra');
const clear = byId('clear');
const statusText = byId('status');
let opening = '';

function updateDraft() {
  const goal = document.querySelector('input[name="goal"]:checked');
  const firstLine = opening + (goal?.value || '請問適合哪種方案？');
  message.textContent = [firstLine, extra.value.trim()].filter(Boolean).join('\n');
  clear.disabled = !goal;
  statusText.textContent = '';
}

function showSource() {
  const key = location.hash.slice(1);
  const source = routes.get(key);
  if (location.search || (key && !source)) {
    history.replaceState(null, '', location.pathname + (source ? '#' + key : ''));
  }
  byId('back').textContent = '← 回' + (source?.label || '作品集');
  byId('back').href = source?.href || 'works.html';
  byId('cover').src = source?.cover || 'images/studio-door.jpg';
  byId('context').textContent = source?.name
    ? '《' + source.name + '》是小門牌的示範作品。選一句開場，或直接寫下你想做的網站。'
    : intro;
  opening = source?.name
    ? '我看了《' + source.name + '》，想請小門牌做類似的網站。'
    : '你好，我想請小門牌幫忙做網站。';
  updateDraft();
}

goals.forEach(goal => goal.addEventListener('change', updateDraft));
clear.addEventListener('click', () => {
  goals.forEach(goal => { goal.checked = false; });
  updateDraft();
  goals[0].focus();
});
extra.addEventListener('input', updateDraft);
byId('copy').addEventListener('click', async () => {
  const draft = message.textContent;
  try {
    await navigator.clipboard.writeText(draft);
    if (message.textContent === draft) statusText.textContent = '已複製，請在 LINE 貼上草稿。';
  } catch {
    message.focus();
    const range = document.createRange();
    range.selectNodeContents(message);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    statusText.textContent = '請長按草稿，或按 Ctrl / ⌘ + C 手動複製。';
  }
});
window.addEventListener('hashchange', showSource);
window.addEventListener('pageshow', showSource);
showSource();
byId('editor').hidden = false;
byId('copy').hidden = false;
