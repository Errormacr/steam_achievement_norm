const { app, BrowserWindow } = require('electron');
const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');
const { mkdtemp } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

const steamId = '123';
const requested = [];
const games = Array.from({ length: 9 }, (_, index) => {
  const appid = index + 1;
  return { appid, game: { gamename: 'Fixture ' + appid }, achievementPreview: [],
    percent: 25, allAchCount: 8, unlockedCount: 2, playtime: 1, lastLaunchTime: null };
});

const api = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');
  requested.push({ pathname, searchParams });
  let result = [];
  if (pathname.endsWith('/data')) {
    result = { user: { nickname: 'Fixture', percent: 25, lastAvgPercentChange: 0, gameDatas: games.slice(0, 6) },
      achCount: 12, gameCount: 9 };
  } else if (pathname.endsWith('/nearly-completed')) {
    result = games.slice(6).map(({ appid }) => ({ appid, remaining: 1 }));
  } else if (pathname.endsWith('/goals')) {
    result = [{ appid: 1, gameName: 'Fixture 1', achievementName: '', status: 'active', note: '', guideUrl: '' }];
  } else if (pathname.endsWith('/game-card-summaries')) {
    const ids = searchParams.get('appids').split(',').map(Number);
    result = games.filter(game => ids.includes(game.appid));
  } else if (pathname.endsWith('/achievements')) {
    result = { rows: [], count: 12, pages: 1 };
  } else if (pathname.includes('/achievements-rare-count/')) {
    result = { '0-1': 2, '1-5': 1, '5-10': 2, '15-20': 1 };
  } else if (pathname.includes('/avg-percent-by-time/')) {
    result = { percents: {}, undatedCount: 0, currentPercent: 0 };
  }
  res.writeHead(200, { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' });
  res.end(JSON.stringify(result));
});

async function main() {
  const profile = await mkdtemp(join(tmpdir(), 'steam-dedup-'));
  app.setPath('userData', profile);
  let vite;
  let win;
  try {
    await app.whenReady();
    api.listen(0, '127.0.0.1');
    await once(api, 'listening');
    const origin = 'http://127.0.0.1:' + api.address().port;
    process.env.VITE_API_URL = origin + '/api';
    process.env.VITE_WS_URL = origin;
    const { createServer } = await import('vite');
    vite = await createServer({ server: { host: '127.0.0.1', port: 0 } });
    await vite.listen();
    win = new BrowserWindow({ show: false });
    const run = script => win.webContents.executeJavaScript(script);
    const base = vite.resolvedUrls.local[0];
    await win.loadURL(base);
    await run(`localStorage.setItem('steamId', '${steamId}'); sessionStorage.setItem('updated:${steamId}', 'true');`);

    async function check(route, ready, verify) {
      requested.length = 0;
      await win.loadURL(new URL(route, base).href);
      for (let attempt = 0; attempt < 100; attempt++) {
        if (await run(ready)) {
          verify();
          console.log('Passed:', route);
          return;
        }
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      throw new Error('Renderer did not reach expected state: ' + route + '\n' +
        await run('document.body.innerText.slice(0, 1000)'));
    }

    await check('/Achievements/0/100/undefined/main/undefined',
      "document.querySelector('.achievement-summary')?.textContent.startsWith('12 ')", () => {
        const calls = requested.filter(call => call.pathname.endsWith('/achievements'));
        assert.equal(calls.length, 1);
        assert.notEqual(calls[0].searchParams.get('pageSize'), '0');
      });
    await check('/', "document.querySelectorAll('.game-card').length === 10", () => {
      const calls = requested.filter(call => call.pathname.endsWith('/game-card-summaries'));
      assert.equal(calls.length, 1);
      assert.equal(calls[0].searchParams.get('appids'), '1,2,3,4,5,6,7,8,9');
      assert.equal(requested.filter(call => /\/game\/\d+\/data$/.test(call.pathname)).length, 0);
    });
    await check('/Stats/undefined', "document.querySelectorAll('.stats-chart-links').length >= 2", () => {
      assert.equal(requested.filter(call => call.pathname.includes('/achievements-rare-count/')).length, 1);
    });
  } finally {
    win?.destroy();
    await vite?.close();
    api.close();
  }
}

app.on('window-all-closed', () => {});
main().then(() => app.exit(0)).catch(error => { console.error(error); app.exit(1); });
