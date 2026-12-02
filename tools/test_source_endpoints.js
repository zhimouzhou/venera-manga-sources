// Reachability audit only: HTTP 200 does not prove search or reading works.
const fs = require('fs');
const path = require('path');
const { timeoutSignal } = require('./test_image_downloads');
const root = path.resolve(__dirname, '..');
const overrides = {
  copy_manga: 'https://api.copy2000.online', Komiic: 'https://komiic.com',
  baozi: 'https://cn.baozimh.com', manga_dex: 'https://api.mangadex.org/manga?limit=1',
  ikmmh: 'https://www.ikmmh.com', shonen_jump_plus: 'https://shonenjumpplus.com',
  comick: 'https://comick.art/home', ykmh: 'https://www.ykmh.net',
  zaimanhua: 'https://v4api.zaimanhua.com/app/v1/comic/update/list/0/1',
  ManHuaGui: 'https://www.manhuagui.com', manwaba: 'https://www.mhtmh.org',
  comic_walker: 'https://mobileapp.comic-walker.com', mh1234: 'https://b.amh1234.com',
  ccc: 'https://api.creative-comic.tw/book?page=1&rows_per_page=1&class=2',
  goda: 'https://godamh.com', manhuaren: 'https://www.manhuaren.com',
  jcomic: 'https://jcomic.net',
};
async function main() {
  const catalog = require('./source_list.json');
  const index = require('../index_full.json');
  const report = [];
  let cursor = 0;
  async function worker() {
    while (cursor < index.length) {
      const item = index[cursor++];
      if (['komga', 'lanraragi'].includes(item.key)) {
        report.push({ name: item.name, key: item.key, skipped: 'Requires a user-configured server' });
        continue;
      }
      const url = overrides[item.key] || catalog.find(x => x.key === item.key).url;
      try {
        const response = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0', Referer: new URL(url).origin + '/' },
          signal: timeoutSignal(15000),
        });
        const body = await response.text();
        report.push({ name: item.name, key: item.key, url, finalUrl: response.url,
          status: response.status, bytes: Buffer.byteLength(body),
          challenge: /just a moment|cf-chl-|captcha|人机验证/i.test(body),
          title: body.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() });
      } catch (error) {
        report.push({ name: item.name, key: item.key, url, error: error.message, cause: error.cause?.message });
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  report.sort((a, b) => index.findIndex(x => x.key === a.key) - index.findIndex(x => x.key === b.key));
  const result = { checkedAt: new Date().toISOString(), scope: 'Endpoint reachability, not end-to-end verification', report };
  fs.writeFileSync(path.join(root, 'endpoint_report.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
