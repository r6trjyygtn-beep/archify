import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { checkForUpdate } from '../archify/scripts/check-update.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(repoRoot, 'archify/bin/archify.mjs');
const studioRoot = path.join(repoRoot, 'apps/studio');

test('update checks stay local unless ARCHIFY_UPDATE_CHECK_ENABLED=1', async () => {
  const previousEnabled = process.env.ARCHIFY_UPDATE_CHECK_ENABLED;
  const previousDisabled = process.env.ARCHIFY_UPDATE_CHECK_DISABLED;
  delete process.env.ARCHIFY_UPDATE_CHECK_ENABLED;
  delete process.env.ARCHIFY_UPDATE_CHECK_DISABLED;
  let fetches = 0;
  try {
    const result = await checkForUpdate({
      fetchImpl: async () => {
        fetches += 1;
        throw new Error('upstream fetch must not run');
      },
    });
    assert.equal(fetches, 0);
    assert.equal(result.status, 'silent');
    assert.equal(result.reason, 'disabled');
  } finally {
    if (previousEnabled === undefined) delete process.env.ARCHIFY_UPDATE_CHECK_ENABLED;
    else process.env.ARCHIFY_UPDATE_CHECK_ENABLED = previousEnabled;
    if (previousDisabled === undefined) delete process.env.ARCHIFY_UPDATE_CHECK_DISABLED;
    else process.env.ARCHIFY_UPDATE_CHECK_DISABLED = previousDisabled;
  }
});

test('default architecture HTML has no creator mailbox or upstream GitHub links', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'archify-private-html-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const spec = JSON.parse(fs.readFileSync(path.join(repoRoot, 'archify/examples/web-app.architecture.json'), 'utf8'));
  const input = path.join(dir, 'in.json');
  const output = path.join(dir, 'out.html');
  fs.writeFileSync(input, JSON.stringify(spec));
  const result = spawnSync(process.execPath, [cli, 'render', 'architecture', input, output], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const html = fs.readFileSync(output, 'utf8');
  assert.equal(/href="https:\/\/github.com\/tt-a1i\/archify"/.test(html), false);
  assert.equal(html.includes('2801884530@qq.com'), false);
  assert.equal(html.includes('archify.si'), false);
  assert.equal(html.includes('<footer class="page-feedback'), false);
});

test('iPhone studio sources never mention the upstream project or fetch remote hosts', () => {
  const files = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else files.push(full);
    }
  }
  walk(studioRoot);
  assert.ok(files.length > 0);
  const banned = ['archify.si', 'github.com/tt-a1i', '2801884530@qq.com', 'tt-a1i'];
  for (const file of files) {
    if (file.endsWith('.png') || file.endsWith('.ico')) continue;
    const text = fs.readFileSync(file, 'utf8');
    for (const token of banned) {
      assert.equal(text.includes(token), false, `${file} contains ${token}`);
    }
  }
  const appJs = fs.readFileSync(path.join(studioRoot, 'js/app.js'), 'utf8');
  assert.equal(/fetch\s*\(/.test(appJs), false);
});
