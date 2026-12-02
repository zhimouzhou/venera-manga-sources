const assert = require('node:assert/strict');
const { loadSource } = require('./test_image_downloads');

async function main() {
  const source = loadSource('manga_dex.js', {
    fetch: async () => ({ ok: true, json: async () => ({
      result: 'ok', baseUrl: 'https://assigned.mangadex.network/',
      chapter: { hash: 'hash', data: ['original.jpg'], dataSaver: ['small.jpg'] },
    }) }),
  });
  for (const [quality, expected] of [['Original', 'data/hash/original.jpg'], ['Compressed', 'data-saver/hash/small.jpg']]) {
    source.__settings.image_quality = quality;
    const result = await source.comic.loadEp('comic', 'chapter');
    assert.deepEqual(Array.from(result.images), ['https://assigned.mangadex.network/' + expected]);
    const config = source.comic.onImageLoad(result.images[0], 'comic', 'chapter');
    assert.equal(config.headers.Referer, 'https://mangadex.org/');
    assert.equal(config.headers.Origin, 'https://mangadex.org');
  }
  const invalid = loadSource('manga_dex.js', {
    fetch: async () => ({ ok: true, json: async () => ({ result: 'error' }) }),
  });
  await assert.rejects(invalid.comic.loadEp('comic', 'chapter'), /no image server/);

  const goda = loadSource('goda.js');
  assert.equal(goda.apiUrl, 'https://v2.apikk.top/api/v2');
  goda.__settings.api = 'api-get-v3.mgsearcher.com';
  goda.__settings.image = 't40-1-4.g-mh.online';
  assert.equal(goda.apiUrl, 'https://v2.apikk.top/api/v2');
  assert.equal(goda.imageUrl, 'https://c-nd3-1.6wm.top');
  goda.__settings.api = 'custom.example';
  assert.equal(goda.apiUrl, 'https://custom.example/api/v2');
  console.log('OK: MangaDex quality/server/headers/error handling; GoDa legacy and custom settings.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
