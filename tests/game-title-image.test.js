import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

test('game title keeps the original canvas and alpha, with at most 30% of the PNG bytes', async () => {
  const root = new URL('../dist/', import.meta.url);
  const html = await readFile(new URL('game/index.html', root), 'utf8');
  const name = html.match(/class="game-startup"[^>]*><h1><img src="[^"]*game-art\/(game-title-([a-f0-9]{12})\.webp)"/);
  assert.ok(name, 'startup shell must load the new versioned title');
  const [png, webp] = await Promise.all(['game-title.png', name[1]].map(p => readFile(new URL('game-art/' + p, root))));
  assert.equal(createHash('sha256').update(webp).digest('hex').slice(0,12), name[2]);
  assert.equal(createHash('sha256').update(png).digest('hex'), 'b214cf45cf7e42ee5ffe26e88e55700c7cd68610ebba90ad7742a37977030cc3');
  assert.ok(webp.length <= png.length * .3);
  const [original, encoded] = await Promise.all([png, webp].map(bytes => sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})));
  for (const image of [original, encoded]) {
    assert.equal(image.info.width, 2172);
    assert.equal(image.info.height, 724);
    assert.equal(image.info.channels, 4);
  }
  let error = 0;
  for (let i=0; i<original.data.length; i+=4) {
    const opacity = original.data[i+3];
    assert.equal(encoded.data[i+3], opacity, 'title alpha plane changed');
    for (let color=0; color<3; color++) {
      error += Math.abs(original.data[i+color] - encoded.data[i+color]) * opacity / 255;
    }
  }
  assert.ok(error / (2172*724*3) < 1.7, 'visible color error must stay below 1.7 of 255');
  for (const source of ['src/app.js','src/game-chrome.js']) {
    const js = await readFile(new URL(source, root), 'utf8');
    assert.ok(js.includes('game-art/' + name[1]), source);
    assert.doesNotMatch(js, /game-art\/game-title\.png/);
  }
});
