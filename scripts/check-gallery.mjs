import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const catalog = JSON.parse(await readFile(new URL('../gallery/catalog.json', import.meta.url)));
const dist = resolve('dist');
const prefix = '/3D_Model/';
const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.glb': 'model/gltf-binary', '.png': 'image/png',
};
const server = createServer(async (request, response) => {
  const relative = request.url?.startsWith(prefix) ? request.url.slice(prefix.length) : '';
  const path = resolve(dist, relative || 'index.html');
  if (!request.url?.startsWith(prefix) || !path.startsWith(dist + sep)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const bytes = await readFile(path);
    response.writeHead(200, { 'Content-Type': types[extname(path)] }).end(bytes);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', error => errors.push(error.message));
  const url = `http://127.0.0.1:${server.address().port}${prefix}`;
  await page.goto(url);
  const rotate = page.getByRole('button', { name: 'Повернуть вправо' });
  await page.waitForFunction(() => !document.querySelector('[data-action=right]').disabled);
  const canvas = page.locator('canvas');
  for (const action of [rotate, page.getByRole('button', { name: 'Приблизить' })]) {
    const before = await canvas.screenshot();
    await action.click();
    assert.ok(!(await canvas.screenshot()).equals(before), 'Camera control should change the view');
  }

  const cards = page.locator('.card');
  assert.equal(await cards.count(), catalog.length);
  for (const item of catalog) {
    // A fresh context prevents Chromium's automatic download quota from
    // carrying over from the previous model.
    const modelPage = await browser.newPage();
    modelPage.on('pageerror', error => errors.push(error.message));
    try {
      await modelPage.goto(url);
      const card = modelPage.getByRole('button', { name: item.name, exact: true });
      await card.click();
      await modelPage.waitForFunction(() => !document.querySelector('[data-action=right]').disabled);
      assert.equal(await card.getAttribute('aria-pressed'), 'true');
      for (const ext of ['glb', 'png']) {
        const link = modelPage.locator(`#download-${ext}`);
        const event = modelPage.waitForEvent('download');
        await link.click();
        const download = await event;
        assert.equal(download.suggestedFilename(), await link.getAttribute('download'));
        const bytes = await readFile(await download.path());
        if (ext === 'glb') {
          assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
          assert.equal(bytes.readUInt32LE(4), 2);
          assert.equal(bytes.readUInt32LE(8), bytes.length);
        } else {
          assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
          assert.equal(bytes.readUInt32BE(16), 768);
          assert.equal(bytes.readUInt32BE(20), 768);
        }
      }
    } finally {
      await modelPage.close();
    }
  }

  await page.setViewportSize({ width: 375, height: 780 });
  await page.reload();
  await page.waitForFunction(() => !document.querySelector('[data-action=right]').disabled);
  assert.ok(await canvas.isVisible());
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
  assert.deepEqual(errors, []);
  console.log(`Gallery: project subpath, ${catalog.length} WebGL models, rotation, zoom, downloads, mobile layout OK`);
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
