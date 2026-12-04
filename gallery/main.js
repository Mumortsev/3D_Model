import catalog from './catalog.json';
import './style.css';

const assets = import.meta.glob('../exports/*.{glb,png}', { eager: true, query: '?url', import: 'default' });
const asset = (id, ext) => assets[`../exports/${id}.${ext}`];
const byId = id => document.getElementById(id);
const poster = byId('poster');
const host = byId('canvas-host');
const status = byId('status');
const buttons = document.querySelectorAll('[data-action]');
const cards = new Map();
let selected;
let viewer;
let selection = 0;

function enableControls(enabled) {
  for (const button of buttons) button.disabled = !enabled;
}

async function select(item) {
  if (selected === item) return;
  selected = item;
  const current = ++selection;
  for (const [id, card] of cards) card.setAttribute('aria-pressed', String(id === item.id));

  byId('model-name').textContent = item.name;
  byId('technique').textContent = item.technique;
  byId('description').textContent = item.description;
  byId('level').textContent = `${item.level} / 5`;
  byId('size').textContent = `${item.size} мм`;
  for (const ext of ['glb', 'png']) {
    const link = byId(`download-${ext}`);
    link.href = asset(item.id, ext);
    link.download = `${item.id}.${ext}`;
  }
  poster.src = asset(item.id, 'png');
  poster.alt = `Превью — ${item.name}`;
  poster.hidden = false;
  host.style.visibility = 'hidden';
  enableControls(false);
  status.textContent = 'Загрузка 3D…';

  try {
    if (!viewer) {
      const { createViewer } = await import('./viewer.js');
      if (current !== selection) return;
      viewer = createViewer(host);
    }
    await viewer.load(asset(item.id, 'glb'));
    if (current !== selection) return;
    poster.hidden = true;
    host.style.visibility = '';
    status.textContent = '';
    enableControls(true);
  } catch {
    if (current === selection) status.textContent = '3D-просмотр недоступен. Доступны превью и скачивание.';
  }
}

for (const item of catalog) {
  const card = document.createElement('button');
  card.className = 'card';
  card.type = 'button';
  const thumbnail = new Image();
  thumbnail.src = asset(item.id, 'png');
  thumbnail.alt = '';
  thumbnail.loading = 'lazy';
  const label = document.createElement('span');
  label.textContent = item.name;
  card.append(thumbnail, label);
  card.addEventListener('click', () => select(item));
  cards.set(item.id, card);
  byId('catalog').append(card);
}
for (const button of buttons) {
  button.addEventListener('click', () => viewer.act(button.dataset.action));
}
select(catalog.at(-1));
