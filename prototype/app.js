// タスク管理アプリ プロトタイプ
// DB（SQLite）の代わりに localStorage を使う。データの形はER図の lists / cards に合わせている。

const STORAGE_KEY = 'task-prototype-v1';

const LISTS = [
  { id: 1, name: 'ToDo', position: 0 },
  { id: 2, name: '作業中', position: 1 },
  { id: 3, name: '完了', position: 2 },
];

const PRIORITY_CLASS = { 高: 'p-high', 中: 'p-mid', 低: 'p-low' };

function now() {
  return new Date().toISOString();
}

// ワイヤーフレームと同じダミーデータ
function seedCards() {
  const t = now();
  return [
    { id: 1, list_id: 1, title: 'レポートを書く', description: '', priority: '高', due_date: '2026-12-25', position: 0, created_at: t, updated_at: t },
    { id: 2, list_id: 1, title: '参考書を買う', description: '', priority: '低', due_date: '', position: 1, created_at: t, updated_at: t },
    { id: 3, list_id: 2, title: '要件定義をまとめる', description: '', priority: '高', due_date: '2026-12-20', position: 0, created_at: t, updated_at: t },
    { id: 4, list_id: 3, title: '題材を決める', description: '', priority: '中', due_date: '', position: 0, created_at: t, updated_at: t },
  ];
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(data)) return data;
  } catch (e) { /* 壊れていたら初期データに戻す */ }
  return seedCards();
}

let cards = load();
let editingId = null; // null なら追加、数値なら編集
let keyword = '';

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
}

function cardsInList(listId) {
  return cards.filter((c) => c.list_id === listId).sort((a, b) => a.position - b.position);
}

function matches(card) {
  if (!keyword) return true;
  const k = keyword.toLowerCase();
  return card.title.toLowerCase().includes(k) || card.description.toLowerCase().includes(k);
}

function formatDue(due) {
  if (!due) return '';
  const [, m, d] = due.split('-');
  return `期限：${Number(m)}/${Number(d)}`;
}

// ---------- S-1 ボード画面の描画 ----------
// 入力された文字は textContent で表示し、HTMLとして解釈させない（N-5）

const board = document.getElementById('board');

function render() {
  board.replaceChildren();
  for (const list of LISTS) {
    const section = document.createElement('section');
    section.className = 'list';

    const visible = cardsInList(list.id).filter(matches);

    const h2 = document.createElement('h2');
    h2.textContent = `【${list.name}】`;
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = `${visible.length}件`;
    h2.append(count);

    const container = document.createElement('div');
    container.className = 'cards';
    container.dataset.listId = list.id;
    setupDropZone(container);

    for (const card of visible) container.append(createCardElement(card));
    if (visible.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = keyword ? '一致するカードはありません' : 'カードはありません';
      container.append(empty);
    }

    section.append(h2, container);
    board.append(section);
  }
}

function createCardElement(card) {
  const el = document.createElement('div');
  el.className = `card ${PRIORITY_CLASS[card.priority]}`;
  el.draggable = true;
  el.dataset.id = card.id;

  const title = document.createElement('div');
  title.className = 'card-title';
  title.textContent = card.title;

  const meta = document.createElement('div');
  meta.className = 'card-meta';
  const pr = document.createElement('span');
  pr.className = `priority ${PRIORITY_CLASS[card.priority]}`;
  pr.textContent = `優先度：${card.priority}`;
  meta.append(pr);
  if (card.due_date) {
    const due = document.createElement('span');
    due.className = 'due';
    due.textContent = formatDue(card.due_date);
    meta.append(due);
  }

  el.append(title, meta);
  el.addEventListener('click', () => openCardDialog(card.id));
  el.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('text/plain', String(card.id));
    e.dataTransfer.effectAllowed = 'move';
    el.classList.add('dragging');
  });
  el.addEventListener('dragend', () => el.classList.remove('dragging'));
  return el;
}

// ---------- ドラッグ&ドロップ（移動 F-5・並び替え F-6） ----------

function setupDropZone(container) {
  container.addEventListener('dragover', (e) => {
    e.preventDefault();
    container.classList.add('drag-over');
    const dragging = document.querySelector('.card.dragging');
    if (!dragging) return;
    const after = getCardAfter(container, e.clientY);
    if (after) container.insertBefore(dragging, after);
    else container.append(dragging);
  });
  container.addEventListener('dragleave', (e) => {
    if (!container.contains(e.relatedTarget)) container.classList.remove('drag-over');
  });
  container.addEventListener('drop', (e) => {
    e.preventDefault();
    container.classList.remove('drag-over');
    const id = Number(e.dataTransfer.getData('text/plain'));
    applyDrop(id, Number(container.dataset.listId), container);
  });
}

// マウス位置より下にある最初のカードを返す
function getCardAfter(container, y) {
  const others = [...container.querySelectorAll('.card:not(.dragging)')];
  return others.find((el) => {
    const box = el.getBoundingClientRect();
    return y < box.top + box.height / 2;
  });
}

function applyDrop(id, listId, container) {
  const card = cards.find((c) => c.id === id);
  if (!card) return;
  card.list_id = listId;
  card.updated_at = now();

  // 画面に見えている順番を基準にし、検索で隠れているカードはその後ろに続ける
  const shownIds = [...container.querySelectorAll('.card')].map((el) => Number(el.dataset.id));
  const hidden = cardsInList(listId).filter((c) => !shownIds.includes(c.id));
  const ordered = [...shownIds.map((sid) => cards.find((c) => c.id === sid)), ...hidden];
  ordered.forEach((c, i) => { c.position = i; });

  // 移動元のリストの順番を詰める
  for (const list of LISTS) {
    if (list.id !== listId) cardsInList(list.id).forEach((c, i) => { c.position = i; });
  }
  save();
  render();
}

// ---------- S-2 カード入力画面 ----------

const cardDialog = document.getElementById('card-dialog');
const cardForm = document.getElementById('card-form');
const deleteButton = document.getElementById('delete-button');

function openCardDialog(id = null) {
  editingId = id;
  cardForm.reset();
  const card = cards.find((c) => c.id === id);
  document.getElementById('card-dialog-title').textContent = card ? 'カードの編集' : 'カードの追加';
  deleteButton.hidden = !card; // 「削除」は編集のときだけ表示
  if (card) {
    cardForm.title.value = card.title;
    cardForm.description.value = card.description;
    cardForm.priority.value = card.priority;
    cardForm.due_date.value = card.due_date;
  }
  cardDialog.showModal();
  cardForm.title.focus();
}

cardForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = cardForm.title.value.trim();
  if (!title) {
    cardForm.title.value = '';
    cardForm.title.reportValidity();
    return;
  }
  const values = {
    title,
    description: cardForm.description.value,
    priority: cardForm.priority.value,
    due_date: cardForm.due_date.value,
  };
  const t = now();
  if (editingId === null) {
    // 追加したカードは「ToDo」の末尾に入れる
    const nextId = cards.reduce((max, c) => Math.max(max, c.id), 0) + 1;
    cards.push({ id: nextId, list_id: 1, ...values, position: cardsInList(1).length, created_at: t, updated_at: t });
  } else {
    Object.assign(cards.find((c) => c.id === editingId), values, { updated_at: t });
  }
  save();
  cardDialog.close();
  render();
});

document.getElementById('add-button').addEventListener('click', () => openCardDialog());
document.getElementById('cancel-button').addEventListener('click', () => cardDialog.close());

// ---------- S-3 削除確認画面 ----------

const confirmDialog = document.getElementById('confirm-dialog');

deleteButton.addEventListener('click', () => {
  const card = cards.find((c) => c.id === editingId);
  document.getElementById('confirm-message').textContent = `「${card.title}」を削除しますか？`;
  cardDialog.close();
  confirmDialog.showModal();
});

// 「やめる」はS-2（編集）に戻る
document.getElementById('confirm-no').addEventListener('click', () => {
  confirmDialog.close();
  cardDialog.showModal();
});

// Escキーで閉じたときも「やめる」と同じ扱いにする
confirmDialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  document.getElementById('confirm-no').click();
});

document.getElementById('confirm-yes').addEventListener('click', () => {
  const card = cards.find((c) => c.id === editingId);
  cards = cards.filter((c) => c.id !== editingId);
  cardsInList(card.list_id).forEach((c, i) => { c.position = i; });
  save();
  confirmDialog.close();
  render();
});

// ---------- 検索（F-7） ----------

document.getElementById('search').addEventListener('input', (e) => {
  keyword = e.target.value.trim();
  render();
});

render();
