import { colors } from './store.js';

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function nodeBox(node) {
  return { x: node.x, y: node.y, w: 176, h: 72 };
}

function viewBoxFor(map) {
  const boxes = map.nodes.map(nodeBox);
  const maxX = Math.max(360, ...boxes.map((box) => box.x + box.w + 16));
  const maxY = Math.max(200, ...boxes.map((box) => box.y + box.h + 16));
  return `0 0 ${Math.ceil(maxX)} ${Math.ceil(maxY)}`;
}

function center(box) {
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
}

export function renderSvg(map, { interactive = true } = {}) {
  const boxes = Object.fromEntries(map.nodes.map((node) => [node.id, nodeBox(node)]));
  const edges = map.edges.map((edge) => {
    const from = center(boxes[edge.from]);
    const to = center(boxes[edge.to]);
    const cls = edge.variant === 'emphasis' ? 'edge emphasis' : edge.variant === 'dashed' ? 'edge dashed' : 'edge';
    return `<path class="${cls}" d="M ${from.x} ${from.y} L ${to.x} ${to.y}"></path>
      <text x="${(from.x + to.x) / 2}" y="${(from.y + to.y) / 2 - 8}" fill="#94a3b8" font-size="10" text-anchor="middle">${escapeXml(edge.label || '')}</text>`;
  }).join('');
  const nodes = map.nodes.map((node) => {
    const box = boxes[node.id];
    const stroke = colors[node.type] || colors.external;
    return `<g class="node" data-id="${escapeXml(node.id)}" transform="translate(${box.x} ${box.y})">
      <rect width="${box.w}" height="${box.h}" rx="10" fill="#0f172a" stroke="${stroke}"></rect>
      <text x="14" y="28" font-size="13">${escapeXml(node.label)}</text>
      <text x="14" y="50" fill="#94a3b8" font-size="11">${escapeXml(node.sublabel || node.type)}</text>
    </g>`;
  }).join('');
  return `<svg class="map" viewBox="${viewBoxFor(map)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(map.title)}">
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b"></path>
      </marker>
    </defs>
    ${edges}${nodes}
  </svg>`;
}

export function exportHtml(map) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <title>${escapeXml(map.title)}</title>
  <style>
    body { margin: 0; background: #020617; color: #f8fafc; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    main { padding: 1.25rem; }
    h1 { font-size: 1.1rem; }
    p { color: #94a3b8; font-size: 0.8rem; }
  </style>
</head>
<body>
  <main>
    <p>Stored on this device only. This file has no network calls.</p>
    <h1>${escapeXml(map.title)}</h1>
    ${renderSvg(map, { interactive: false })}
  </main>
</body>
</html>`;
}
