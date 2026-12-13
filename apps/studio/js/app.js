import { blankMap, deleteMap, ensureSeed, listMaps, saveMap } from './store.js';
import { exportHtml, renderSvg } from './render.js';

const state = {
  screen: 'maps',
  maps: [],
  current: null,
  editingNode: null,
  drag: null,
};

const screens = {
  maps: document.getElementById('screen-maps'),
  editor: document.getElementById('screen-editor'),
  install: document.getElementById('screen-install'),
  privacy: document.getElementById('screen-privacy'),
};

function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 1600);
}

function show(name) {
  state.screen = name;
  for (const [key, el] of Object.entries(screens)) {
    el.classList.toggle('active', key === name);
  }
  for (const button of document.querySelectorAll('.tabs button')) {
    button.setAttribute('aria-current', button.dataset.screen === name ? 'page' : 'false');
  }
}

function download(filename, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function refreshList() {
  const list = document.getElementById('map-list');
  list.replaceChildren();
  for (const map of state.maps) {
    const button = document.createElement('button');
    button.className = 'card';
    button.innerHTML = `<h2></h2><p></p>`;
    button.querySelector('h2').textContent = map.title;
    button.querySelector('p').textContent = `${map.nodes.length} parts · ${map.edges.length} links`;
    button.addEventListener('click', () => openMap(map.id));
    list.append(button);
  }
}

async function reload() {
  await ensureSeed();
  state.maps = await listMaps();
  refreshList();
}

async function openMap(id) {
  state.current = state.maps.find((map) => map.id === id) || null;
  if (!state.current) return;
  document.getElementById('map-title').value = state.current.title;
  paint();
  show('editor');
}

function paint() {
  const host = document.getElementById('canvas');
  host.innerHTML = renderSvg(state.current);
  host.querySelectorAll('.node').forEach((node) => {
    node.addEventListener('pointerdown', onPointerDown);
    node.addEventListener('click', () => editNode(node.dataset.id));
  });
}

function onPointerDown(event) {
  const id = event.currentTarget.dataset.id;
  const node = state.current.nodes.find((item) => item.id === id);
  state.drag = {
    id,
    pointer: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    origX: node.x,
    origY: node.y,
  };
  event.currentTarget.setPointerCapture(event.pointerId);
}

function onPointerMove(event) {
  if (!state.drag || event.pointerId !== state.drag.pointer) return;
  const node = state.current.nodes.find((item) => item.id === state.drag.id);
  const svg = document.querySelector('#canvas svg');
  const scale = svg.viewBox.baseVal.width / svg.getBoundingClientRect().width;
  node.x = Math.max(8, state.drag.origX + (event.clientX - state.drag.startX) * scale);
  node.y = Math.max(8, state.drag.origY + (event.clientY - state.drag.startY) * scale);
  paint();
}

function onPointerUp(event) {
  if (!state.drag || event.pointerId !== state.drag.pointer) return;
  state.drag = null;
  persist();
}

function editNode(id) {
  state.editingNode = state.current.nodes.find((node) => node.id === id);
  const sheet = document.getElementById('sheet');
  document.getElementById('node-label').value = state.editingNode.label;
  document.getElementById('node-sublabel').value = state.editingNode.sublabel || '';
  document.getElementById('node-type').value = state.editingNode.type;
  sheet.classList.add('open');
}

async function persist() {
  if (!state.current) return;
  state.current.title = document.getElementById('map-title').value.trim() || 'Untitled map';
  await saveMap(state.current);
  state.maps = await listMaps();
}

function newNode() {
  const id = `n${Date.now()}`;
  const last = state.current.nodes.at(-1);
  let x = (last?.x || 16) + 196;
  let y = last?.y || 110;
  if (x > 520) {
    x = 16;
    y += 96;
  }
  state.current.nodes.push({
    id,
    type: 'backend',
    label: 'New part',
    sublabel: 'tap to rename',
    x,
    y,
  });
  paint();
  persist();
  editNode(id);
}

document.getElementById('map-title').addEventListener('change', persist);
document.getElementById('add-node').addEventListener('click', newNode);
document.getElementById('save-node').addEventListener('click', () => {
  if (!state.editingNode) return;
  state.editingNode.label = document.getElementById('node-label').value.trim() || 'Untitled';
  state.editingNode.sublabel = document.getElementById('node-sublabel').value.trim();
  state.editingNode.type = document.getElementById('node-type').value;
  document.getElementById('sheet').classList.remove('open');
  paint();
  persist();
});
document.getElementById('delete-node').addEventListener('click', () => {
  if (!state.editingNode || state.current.nodes.length < 2) return;
  const id = state.editingNode.id;
  state.current.nodes = state.current.nodes.filter((node) => node.id !== id);
  state.current.edges = state.current.edges.filter((edge) => edge.from !== id && edge.to !== id);
  document.getElementById('sheet').classList.remove('open');
  paint();
  persist();
});
document.getElementById('export-json').addEventListener('click', () => {
  download(`${state.current.title}.json`, JSON.stringify(state.current, null, 2), 'application/json');
  toast('Saved a local JSON file');
});
document.getElementById('export-html').addEventListener('click', () => {
  download(`${state.current.title}.html`, exportHtml(state.current), 'text/html');
  toast('Saved a local HTML file');
});
document.getElementById('delete-map').addEventListener('click', async () => {
  await deleteMap(state.current.id);
  document.getElementById('sheet').classList.remove('open');
  show('maps');
  await reload();
});
document.getElementById('new-map').addEventListener('click', async () => {
  const map = await saveMap(blankMap());
  state.maps = await listMaps();
  openMap(map.id);
});
document.getElementById('import-file').addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (!parsed.nodes || !parsed.edges) throw new Error('Not a Pocket Maps file');
  parsed.id = `map-${Date.now()}`;
  await saveMap(parsed);
  await reload();
  openMap(parsed.id);
});

for (const button of document.querySelectorAll('.tabs button')) {
  button.addEventListener('click', () => {
    if (button.dataset.screen === 'editor' && !state.current && state.maps[0]) {
      openMap(state.maps[0].id);
      return;
    }
    show(button.dataset.screen);
  });
}

document.addEventListener('pointermove', onPointerMove);
document.addEventListener('pointerup', onPointerUp);
document.addEventListener('pointercancel', onPointerUp);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}

reload();
