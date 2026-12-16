#!/usr/bin/env node
/* ==========================================================================
   CIE AS Physics (9702) Interactive Studio — Zero-Dependency Full QA Gate
   Run: node scripts/qa.mjs
   ========================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME_BIN = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function walkFiles(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name.startsWith('.')) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(full, exts));
    else if (exts.some(e => ent.name.endsWith(e))) out.push(full);
  }
  return out;
}

function runStaticChecks() {
  const infoPlist = path.join(ROOT, 'Open_Physics_Studio.app/Contents/Info.plist');
  assert(fs.existsSync(infoPlist), `Missing ${path.relative(ROOT, infoPlist)}`);
  execFileSync('plutil', ['-lint', infoPlist], { stdio: 'pipe' });

  const bashTargets = [
    path.join(ROOT, 'Open_Physics_Studio.app/Contents/MacOS/Open_Physics_Studio'),
    path.join(ROOT, 'Open_Physics_Studio.command')
  ];
  for (const f of bashTargets) {
    assert(fs.existsSync(f), `Missing ${path.relative(ROOT, f)}`);
    execFileSync('bash', ['-n', f], { stdio: 'pipe' });
  }

  const jsFiles = [
    ...walkFiles(path.join(ROOT, 'src'), ['.js']),
    path.join(ROOT, 'scripts/qa.mjs')
  ];
  for (const f of jsFiles) {
    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
  }

  // Ensure zero per-frame shadowBlur in live Canvas renderers (waves + electricity + particles + mechanics)
  for (const dir of ['src/labs/waves', 'src/labs/electricity', 'src/labs/particles', 'src/labs/mechanics']) {
    for (const f of walkFiles(path.join(ROOT, dir), ['.js'])) {
      const txt = fs.readFileSync(f, 'utf8');
      assert(!/\bshadowBlur\b/.test(txt), `Found prohibited shadowBlur in ${path.relative(ROOT, f)}`);
    }
  }
  {
    const mechKit = path.join(ROOT, 'src/render/mechanics-kit.js');
    assert(!/\bshadowBlur\b/.test(fs.readFileSync(mechKit, 'utf8')), 'Found prohibited shadowBlur in src/render/mechanics-kit.js');
  }

  // Static ES module import/export audit
  const exportMap = new Map();
  for (const f of walkFiles(path.join(ROOT, 'src'), ['.js'])) {
    const code = fs.readFileSync(f, 'utf8');
    const exports = new Set();
    for (const m of code.matchAll(/export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)/g)) {
      exports.add(m[1]);
    }
    for (const m of code.matchAll(/export\s*\{([^}]+)\}/g)) {
      m[1].split(',').forEach(part => {
        const clean = part.trim().split(/\s+as\s+/).pop().trim();
        if (clean) exports.add(clean);
      });
    }
    exportMap.set(f, exports);
  }

  let importCount = 0;
  for (const f of walkFiles(path.join(ROOT, 'src'), ['.js'])) {
    const code = fs.readFileSync(f, 'utf8');
    for (const m of code.matchAll(/import\s+([\s\S]*?)\s+from\s+['"](\.[^'"]+)['"]\s*;/g)) {
      importCount++;
      const target = path.resolve(path.dirname(f), m[2]);
      assert(fs.existsSync(target), `Missing module ${m[2]} imported by ${path.relative(ROOT, f)}`);
      const named = m[1].match(/\{([\s\S]*?)\}/);
      if (named) {
        const avail = exportMap.get(target) || new Set();
        named[1].split(',').forEach(raw => {
          const name = raw.trim().split(/\s+as\s+/)[0].trim();
          if (name) {
            assert(avail.has(name), `Missing export '${name}' in ${path.relative(ROOT, target)} (imported by ${path.relative(ROOT, f)})`);
          }
        });
      }
    }
  }
  return { jsFiles: jsFiles.length, importCount };
}

function startStaticServer() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, ''));
      if (!filePath.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, 'index.html');
      if (!fs.existsSync(filePath)) { res.writeHead(404); res.end('Not Found'); return; }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function waitForJSON(url, timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
    } catch {}
    await new Promise(r => setTimeout(r, 120));
  }
  throw new Error(`Timed out waiting for CDP endpoint ${url}`);
}

function connectCDP(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let seq = 0;
    const pending = new Map();
    const handlers = new Map();

    ws.addEventListener('open', () => {
      resolve({
        send(method, params = {}) {
          const id = ++seq;
          ws.send(JSON.stringify({ id, method, params }));
          return new Promise((res, rej) => pending.set(id, { res, rej, method }));
        },
        on(method, fn) {
          if (!handlers.has(method)) handlers.set(method, []);
          handlers.get(method).push(fn);
        },
        close() {
          try { ws.close(); } catch {}
        }
      });
    });

    ws.addEventListener('message', ev => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) {
        const p = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) p.rej(new Error(`${p.method}: ${msg.error.message}`));
        else p.res(msg.result);
      } else if (msg.method && handlers.has(msg.method)) {
        for (const fn of handlers.get(msg.method)) fn(msg.params);
      }
    });

    ws.addEventListener('error', reject);
  });
}

async function runBrowserQA(port) {
  assert(fs.existsSync(CHROME_BIN), `Chrome not found at ${CHROME_BIN}`);
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cie9702-qa-'));
  const chrome = spawn(CHROME_BIN, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    '--window-size=1366,880',
    `--user-data-dir=${profileDir}`,
    'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  let cdpPort = null;
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Chrome DevTools startup timeout')), 10000);
    chrome.stderr.on('data', chunk => {
      const m = String(chunk).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (m) {
        cdpPort = Number(m[1]);
        clearTimeout(timer);
        resolve();
      }
    });
    chrome.on('exit', code => reject(new Error(`Chrome exited prematurely (${code})`)));
  });

  const targets = await waitForJSON(`http://127.0.0.1:${cdpPort}/json/list`);
  const pageTarget = targets.find(t => t.type === 'page') || targets[0];
  const cdp = await connectCDP(pageTarget.webSocketDebuggerUrl);

  const errors = [];
  const failedHttp = [];
  cdp.on('Runtime.exceptionThrown', p => errors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'Runtime exception'));
  cdp.on('Console.messageAdded', p => {
    if (p.message?.level === 'error') errors.push(p.message.text);
  });
  cdp.on('Network.responseReceived', p => {
    if (p.response?.status >= 400 && !p.response.url.includes('favicon.ico')) {
      failedHttp.push(`${p.response.status} ${p.response.url}`);
    }
  });

  const evalJS = async expr => {
    const r = await cdp.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) {
      throw new Error(`Eval error: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
    }
    return r.result?.value;
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  try {
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Console.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1366, height: 880, deviceScaleFactor: 2, mobile: false
    });

    const waitForApp = async () => {
      for (let i = 0; i < 60; i++) {
        if (errors.length) throw new Error(`Runtime errors during boot: ${errors.join(' | ')}`);
        if (await evalJS('Boolean(document.querySelector("#tabBar .tab") && document.querySelector(".module.active .dyn-pill"))')) {
          await sleep(120);
          return;
        }
        await sleep(80);
      }
      throw new Error('Timed out waiting for Studio app boot');
    };

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html` });
    await waitForApp();

    // 1. Desktop initial gate
    const desk0 = await evalJS(`(() => ({
      docH: document.documentElement.scrollHeight,
      winH: window.innerHeight,
      kpCount: document.querySelectorAll('.kp-box').length,
      dynBf: getComputedStyle(document.querySelector('#dp1')).backdropFilter || 'none',
      activeMod: document.querySelector('.module.active')?.id,
      tabCount: document.querySelectorAll('#tabBar .tab').length,
      presetCount: document.querySelectorAll('.preset-btn').length,
      m1FirstPreset: document.querySelector('#m1 .preset-btn .p-title')?.textContent?.trim()
    }))()`);
    assert(desk0.docH === 880 && desk0.winH === 880, `Desktop height mismatch: ${JSON.stringify(desk0)}`);
    assert(desk0.kpCount === 0, `Unexpected .kp-box count: ${desk0.kpCount}`);
    assert(desk0.dynBf === 'none', `dyn-pill backdropFilter must be none, got ${desk0.dynBf}`);
    assert(desk0.tabCount === 7 && desk0.presetCount === 28 && desk0.m1FirstPreset === 'Antiphase 180°', `Unexpected tabs/presets: ${JSON.stringify(desk0)}`);

    // 2. Opt 1 (4-way Slider <-> Equation link), Opt 2 (Ghost), Opt 3 (Space/R)
    const linkTest = await evalJS(`(() => {
      const inp = document.getElementById('s1a');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!document.querySelector('.eq-var[data-scrub="s1a"].is-slider-linked');
      const hudLit = !!document.getElementById('r1i')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const eqOff = !document.querySelector('.eq-var.is-slider-linked');
      return { eqLit, hudLit, eqOff };
    })()`);
    assert(linkTest.eqLit && linkTest.hudLit && linkTest.eqOff, `Slider link check failed: ${JSON.stringify(linkTest)}`);

    const ghostAndKeys = await evalJS(`(() => {
      const g1 = document.getElementById('b1g');
      g1.click();
      const on1 = g1.classList.contains('is-ghost-on') && g1.getAttribute('aria-pressed') === 'true';
      g1.click();
      const off1 = !g1.classList.contains('is-ghost-on');
      const g3 = document.getElementById('b3g');
      g3.click();
      const on3 = g3.classList.contains('is-ghost-on');
      g3.click();
      const g6 = document.getElementById('b6g');
      g6.click();
      const on6 = g6.classList.contains('is-ghost-on');
      g6.click();

      const beforePause = document.getElementById('b1p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterPause = document.getElementById('b1p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      return { on1, off1, on3, on6, toggledSpace: beforePause !== afterPause };
    })()`);
    assert(ghostAndKeys.on1 && ghostAndKeys.off1 && ghostAndKeys.on3 && ghostAndKeys.on6 && ghostAndKeys.toggledSpace, `Ghost/Shortcut check failed: ${JSON.stringify(ghostAndKeys)}`);

    // 3. Walk all 7 Waves tabs, sub-views, modes, and 28 presets
    const wavesWalk = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      let visitedMods = 0, clickedModes = 0, clickedViews = 0, clickedPresets = 0;
      const maxDocH = [];
      const tabs = Array.from(document.querySelectorAll('#tabBar .tab'));
      for (const tab of tabs) {
        tab.click();
        await wait(60);
        const mod = document.getElementById(tab.dataset.m);
        if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'tab did not activate ' + tab.dataset.m };
        visitedMods++;
        maxDocH.push(document.documentElement.scrollHeight);
        for (const mbtn of mod.querySelectorAll('.seg button')) { mbtn.click(); clickedModes++; await wait(20); }
        for (const vbtn of mod.querySelectorAll('.view-seg button')) { vbtn.click(); clickedViews++; await wait(20); }
        for (const pbtn of mod.querySelectorAll('.preset-btn')) { pbtn.click(); clickedPresets++; await wait(18); }
      }
      return { ok: true, visitedMods, clickedModes, clickedViews, clickedPresets, worstH: Math.max(...maxDocH) };
    })()`);
    assert(wavesWalk.ok && wavesWalk.visitedMods === 7 && wavesWalk.clickedPresets === 28 && wavesWalk.worstH === 880,
      `Waves sweep failed: ${JSON.stringify(wavesWalk)}`);

    // 4. Switch language ZH <-> EN, Theme Dark <-> Light, Units Popover & Deep Links
    const unitCheck = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      document.getElementById('langZh').click(); await wait(40);
      const zhTitle = document.title;
      document.getElementById('langEn').click(); await wait(40);
      document.getElementById('themeBtn').click(); await wait(40);
      const isDark = document.documentElement.dataset.theme === 'dark';
      document.getElementById('themeBtn').click(); await wait(40);

      document.getElementById('brandTrigger').click(); await wait(50);
      const unitCount = document.querySelectorAll('#unitPopover .unit-item').length;
      document.querySelector('#unitPopover .unit-item[data-unit="electricity"]')?.click(); await wait(80);
      const elecHash = window.location.hash;
      const elecMods = document.querySelectorAll('#tabBar .tab').length;
      document.getElementById('brandTrigger').click(); await wait(40);
      document.querySelector('#unitPopover .unit-item[data-unit="particles"]')?.click(); await wait(80);
      const partHash = window.location.hash;
      return { zhTitle, isDark, unitCount, elecHash, elecMods, partHash };
    })()`);
    assert(unitCheck.unitCount === 4 && unitCheck.isDark && unitCheck.elecMods >= 4 && unitCheck.elecHash.startsWith('#electricity/') && unitCheck.partHash.startsWith('#particles/'),
      `Unit / Theme / Lang check failed: ${JSON.stringify(unitCheck)}`);

    // Deep-link verification: #electricity/9.1 (live lab) -> #electricity/10.3 (blueprint) -> #waves/8.3
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#electricity/9.1` });
    await waitForApp();
    const elec91 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const mod = document.getElementById('e1');
      if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'e1 not active' };
      const docH = document.documentElement.scrollHeight;
      const kpCount = document.querySelectorAll('.kp-box').length;
      const dynBf = getComputedStyle(document.getElementById('dp_e1')).backdropFilter || 'none';
      const inp = document.getElementById('se1i');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!mod.querySelector('.eq-var[data-scrub="se1i"].is-slider-linked');
      const hudLit = !!document.getElementById('re1v')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const gBtn = document.getElementById('be1g');
      gBtn.click();
      const ghostOn = gBtn.classList.contains('is-ghost-on');
      gBtn.click();
      const beforeSp = document.getElementById('be1p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterSp = document.getElementById('be1p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      let modes = 0, views = 0, presets = 0, maxH = docH;
      for (const m of mod.querySelectorAll('#e1Modes button')) { m.click(); modes++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const v of mod.querySelectorAll('#vE1Modes button')) { v.click(); views++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const p of mod.querySelectorAll('#pre_e1 .preset-btn')) { p.click(); presets++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      return { ok: true, docH, maxH, kpCount, dynBf, eqLit, hudLit, ghostOn, spaceToggled: beforeSp !== afterSp, modes, views, presets };
    })()`);
    assert(
      elec91.ok && elec91.docH === 880 && elec91.maxH === 880 && elec91.kpCount === 0 &&
      elec91.dynBf === 'none' && elec91.eqLit && elec91.hudLit && elec91.ghostOn &&
      elec91.spaceToggled && elec91.modes === 2 && elec91.views === 3 && elec91.presets === 4,
      `Electricity 9.1 QA failed: ${JSON.stringify(elec91)}`
    );

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#electricity/9.2` });
    await waitForApp();
    const elec92 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const mod = document.getElementById('e2');
      if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'e2 not active' };
      const docH = document.documentElement.scrollHeight;
      const kpCount = document.querySelectorAll('.kp-box').length;
      const dynBf = getComputedStyle(document.getElementById('dp_e2')).backdropFilter || 'none';
      const inp = document.getElementById('se2v');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!mod.querySelector('.eq-var[data-scrub="se2v"].is-slider-linked');
      const hudLit = !!document.getElementById('re2p')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const gBtn = document.getElementById('be2g');
      gBtn.click();
      const ghostOn = gBtn.classList.contains('is-ghost-on');
      gBtn.click();
      const beforeSp = document.getElementById('be2p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterSp = document.getElementById('be2p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      let modes = 0, views = 0, presets = 0, maxH = docH;
      for (const m of mod.querySelectorAll('#e2Modes button')) { m.click(); modes++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const v of mod.querySelectorAll('#vE2Modes button')) { v.click(); views++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const p of mod.querySelectorAll('#pre_e2 .preset-btn')) { p.click(); presets++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      return { ok: true, docH, maxH, kpCount, dynBf, eqLit, hudLit, ghostOn, spaceToggled: beforeSp !== afterSp, modes, views, presets };
    })()`);
    assert(
      elec92.ok && elec92.docH === 880 && elec92.maxH === 880 && elec92.kpCount === 0 &&
      elec92.dynBf === 'none' && elec92.eqLit && elec92.hudLit && elec92.ghostOn &&
      elec92.spaceToggled && elec92.modes === 2 && elec92.views === 3 && elec92.presets === 4,
      `Electricity 9.2 QA failed: ${JSON.stringify(elec92)}`
    );

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#electricity/9.3` });
    await waitForApp();
    const elec93 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const mod = document.getElementById('e3');
      if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'e3 not active' };
      const docH = document.documentElement.scrollHeight;
      const kpCount = document.querySelectorAll('.kp-box').length;
      const dynBf = getComputedStyle(document.getElementById('dp_e3')).backdropFilter || 'none';
      const inp = document.getElementById('se3v');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!mod.querySelector('.eq-var[data-scrub="se3v"].is-slider-linked');
      const hudLit = !!document.getElementById('re3r')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const gBtn = document.getElementById('be3g');
      gBtn.click();
      const ghostOn = gBtn.classList.contains('is-ghost-on');
      gBtn.click();
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      let modes = 0, views = 0, presets = 0, maxH = docH;
      for (const m of mod.querySelectorAll('#e3Modes button')) { m.click(); modes++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const v of mod.querySelectorAll('#vE3Modes button')) { v.click(); views++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const p of mod.querySelectorAll('#pre_e3 .preset-btn')) { p.click(); presets++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      return { ok: true, docH, maxH, kpCount, dynBf, eqLit, hudLit, ghostOn, modes, views, presets };
    })()`);
    assert(
      elec93.ok && elec93.docH === 880 && elec93.maxH === 880 && elec93.kpCount === 0 &&
      elec93.dynBf === 'none' && elec93.eqLit && elec93.hudLit && elec93.ghostOn &&
      elec93.modes === 3 && elec93.views === 3 && elec93.presets === 4,
      `Electricity 9.3 QA failed: ${JSON.stringify(elec93)}`
    );

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#electricity/10.1` });
    await waitForApp();
    const elec101 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const mod = document.getElementById('e4');
      if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'e4 not active' };
      const docH = document.documentElement.scrollHeight;
      const kpCount = document.querySelectorAll('.kp-box').length;
      const dynBf = getComputedStyle(document.getElementById('dp_e4')).backdropFilter || 'none';
      const inp = document.getElementById('se4E');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!mod.querySelector('.eq-var[data-scrub="se4E"].is-slider-linked');
      const hudLit = !!document.getElementById('re4v')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const gBtn = document.getElementById('be4g');
      gBtn.click();
      const ghostOn = gBtn.classList.contains('is-ghost-on');
      gBtn.click();
      const beforeSp = document.getElementById('be4p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterSp = document.getElementById('be4p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      let modes = 0, views = 0, presets = 0, maxH = docH;
      for (const m of mod.querySelectorAll('#e4Modes button')) { m.click(); modes++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const v of mod.querySelectorAll('#vE4Modes button')) { v.click(); views++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const p of mod.querySelectorAll('#pre_e4 .preset-btn')) { p.click(); presets++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      return { ok: true, docH, maxH, kpCount, dynBf, eqLit, hudLit, ghostOn, spaceToggled: beforeSp !== afterSp, modes, views, presets };
    })()`);
    assert(
      elec101.ok && elec101.docH === 880 && elec101.maxH === 880 && elec101.kpCount === 0 &&
      elec101.dynBf === 'none' && elec101.eqLit && elec101.hudLit && elec101.ghostOn &&
      elec101.spaceToggled && elec101.modes === 2 && elec101.views === 3 && elec101.presets === 4,
      `Electricity 10.1 QA failed: ${JSON.stringify(elec101)}`
    );

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#electricity/10.2` });
    await waitForApp();
    const elec102 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const mod = document.getElementById('e5');
      if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'e5 not active' };
      const docH = document.documentElement.scrollHeight;
      const kpCount = document.querySelectorAll('.kp-box').length;
      const dynBf = getComputedStyle(document.getElementById('dp_e5')).backdropFilter || 'none';
      const inp = document.getElementById('se5e1');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!mod.querySelector('.eq-var[data-scrub="se5e1"].is-slider-linked');
      const hudLit = !!document.getElementById('re5i1')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const gBtn = document.getElementById('be5g');
      gBtn.click();
      const ghostOn = gBtn.classList.contains('is-ghost-on');
      gBtn.click();
      const beforeSp = document.getElementById('be5p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterSp = document.getElementById('be5p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      let modes = 0, views = 0, presets = 0, maxH = docH;
      for (const m of mod.querySelectorAll('#e5Modes button')) { m.click(); modes++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const v of mod.querySelectorAll('#vE5Modes button')) { v.click(); views++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const p of mod.querySelectorAll('#pre_e5 .preset-btn')) { p.click(); presets++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      return { ok: true, docH, maxH, kpCount, dynBf, eqLit, hudLit, ghostOn, spaceToggled: beforeSp !== afterSp, modes, views, presets };
    })()`);
    assert(
      elec102.ok && elec102.docH === 880 && elec102.maxH === 880 && elec102.kpCount === 0 &&
      elec102.dynBf === 'none' && elec102.eqLit && elec102.hudLit && elec102.ghostOn &&
      elec102.spaceToggled && elec102.modes === 2 && elec102.views === 3 && elec102.presets === 4,
      `Electricity 10.2 QA failed: ${JSON.stringify(elec102)}`
    );

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#electricity/10.3` });
    await waitForApp();
    const elec103 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const mod = document.getElementById('e6');
      if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'e6 not active' };
      const docH = document.documentElement.scrollHeight;
      const kpCount = document.querySelectorAll('.kp-box').length;
      const dynBf = getComputedStyle(document.getElementById('dp_e6')).backdropFilter || 'none';
      const inp = document.getElementById('se6vin');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!mod.querySelector('.eq-var[data-scrub="se6vin"].is-slider-linked');
      const hudLit = !!document.getElementById('re6vout')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const gBtn = document.getElementById('be6g');
      gBtn.click();
      const ghostOn = gBtn.classList.contains('is-ghost-on');
      gBtn.click();
      const beforeSp = document.getElementById('be6p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterSp = document.getElementById('be6p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      let modes = 0, views = 0, presets = 0, maxH = docH;
      for (const m of mod.querySelectorAll('#e6Modes button')) { m.click(); modes++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const v of mod.querySelectorAll('#vE6Modes button')) { v.click(); views++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const p of mod.querySelectorAll('#pre_e6 .preset-btn')) { p.click(); presets++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      return { ok: true, docH, maxH, kpCount, dynBf, eqLit, hudLit, ghostOn, spaceToggled: beforeSp !== afterSp, modes, views, presets };
    })()`);
    assert(
      elec103.ok && elec103.docH === 880 && elec103.maxH === 880 && elec103.kpCount === 0 &&
      elec103.dynBf === 'none' && elec103.eqLit && elec103.hudLit && elec103.ghostOn &&
      elec103.spaceToggled && elec103.modes === 2 && elec103.views === 3 && elec103.presets === 4,
      `Electricity 10.3 QA failed: ${JSON.stringify(elec103)}`
    );

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#particles/11.1` });
    await waitForApp();
    const part111 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const mod = document.getElementById('p1');
      if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'p1 not active' };
      const docH = document.documentElement.scrollHeight;
      const kpCount = document.querySelectorAll('.kp-box').length;
      const dynBf = getComputedStyle(document.getElementById('dp_p1')).backdropFilter || 'none';
      const inp = document.getElementById('sp1e');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!mod.querySelector('.eq-var[data-scrub="sp1e"].is-slider-linked');
      const hudLit = !!document.getElementById('rp1ang')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const gBtn = document.getElementById('bp1g');
      gBtn.click();
      const ghostOn = gBtn.classList.contains('is-ghost-on');
      gBtn.click();
      const beforeSp = document.getElementById('bp1p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterSp = document.getElementById('bp1p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      let modes = 0, views = 0, presets = 0, maxH = docH;
      for (const m of mod.querySelectorAll('#p1Modes button')) { m.click(); modes++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const v of mod.querySelectorAll('#vP1Modes button')) { v.click(); views++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const p of mod.querySelectorAll('#pre_p1 .preset-btn')) { p.click(); presets++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      return { ok: true, docH, maxH, kpCount, dynBf, eqLit, hudLit, ghostOn, spaceToggled: beforeSp !== afterSp, modes, views, presets };
    })()`);
    assert(
      part111.ok && part111.docH === 880 && part111.maxH === 880 && part111.kpCount === 0 &&
      part111.dynBf === 'none' && part111.eqLit && part111.hudLit && part111.ghostOn &&
      part111.spaceToggled && part111.modes === 3 && part111.views === 3 && part111.presets === 4,
      `Particles 11.1 QA failed: ${JSON.stringify(part111)}`
    );

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#particles/11.2` });
    await waitForApp();
    const part112 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const mod = document.getElementById('p2');
      if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'p2 not active' };
      const docH = document.documentElement.scrollHeight;
      const kpCount = document.querySelectorAll('.kp-box').length;
      const dynBf = getComputedStyle(document.getElementById('dp_p2')).backdropFilter || 'none';
      const inp = document.getElementById('sp2q1');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!mod.querySelector('.eq-var[data-scrub="sp2q1"].is-slider-linked');
      const hudLit = !!document.getElementById('rp2q')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const gBtn = document.getElementById('bp2g');
      gBtn.click();
      const ghostOn = gBtn.classList.contains('is-ghost-on');
      gBtn.click();
      const beforeSp = document.getElementById('bp2p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterSp = document.getElementById('bp2p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      let modes = 0, views = 0, presets = 0, maxH = docH;
      for (const m of mod.querySelectorAll('#p2Modes button')) { m.click(); modes++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const v of mod.querySelectorAll('#vP2Modes button')) { v.click(); views++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const p of mod.querySelectorAll('#pre_p2 .preset-btn')) { p.click(); presets++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      return { ok: true, docH, maxH, kpCount, dynBf, eqLit, hudLit, ghostOn, spaceToggled: beforeSp !== afterSp, modes, views, presets };
    })()`);
    assert(
      part112.ok && part112.docH === 880 && part112.maxH === 880 && part112.kpCount === 0 &&
      part112.dynBf === 'none' && part112.eqLit && part112.hudLit && part112.ghostOn &&
      part112.spaceToggled && part112.modes === 2 && part112.views === 3 && part112.presets === 4,
      `Particles 11.2 QA failed: ${JSON.stringify(part112)}`
    );

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#mechanics/2.1` });
    await waitForApp();
    const mech21 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const mod = document.getElementById('k1');
      if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'k1 not active' };
      const docH = document.documentElement.scrollHeight;
      const kpCount = document.querySelectorAll('.kp-box').length;
      const dynBf = getComputedStyle(document.getElementById('dp_k1')).backdropFilter || 'none';
      const inp = document.getElementById('sk1u');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!mod.querySelector('.eq-var[data-scrub="sk1u"].is-slider-linked');
      const hudLit = !!document.getElementById('rk1s')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const gBtn = document.getElementById('bk1g');
      gBtn.click();
      const ghostOn = gBtn.classList.contains('is-ghost-on');
      gBtn.click();
      const beforeSp = document.getElementById('bk1p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterSp = document.getElementById('bk1p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      let modes = 0, views = 0, presets = 0, maxH = docH;
      for (const m of mod.querySelectorAll('#k1Modes button')) { m.click(); modes++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const v of mod.querySelectorAll('#vK1Modes button')) { v.click(); views++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const p of mod.querySelectorAll('#pre_k1 .preset-btn')) { p.click(); presets++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      return { ok: true, docH, maxH, kpCount, dynBf, eqLit, hudLit, ghostOn, spaceToggled: beforeSp !== afterSp, modes, views, presets };
    })()`);
    assert(
      mech21.ok && mech21.docH === 880 && mech21.maxH === 880 && mech21.kpCount === 0 &&
      mech21.dynBf === 'none' && mech21.eqLit && mech21.hudLit && mech21.ghostOn &&
      mech21.spaceToggled && mech21.modes === 2 && mech21.views === 3 && mech21.presets === 4,
      `Mechanics 2.1 QA failed: ${JSON.stringify(mech21)}`
    );

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#mechanics/3.1` });
    await waitForApp();
    const mech31 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const mod = document.getElementById('k2');
      if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'k2 not active' };
      const docH = document.documentElement.scrollHeight;
      const kpCount = document.querySelectorAll('.kp-box').length;
      const dynBf = getComputedStyle(document.getElementById('dp_k2')).backdropFilter || 'none';
      const inp = document.getElementById('sk2m1');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!mod.querySelector('.eq-var[data-scrub="sk2m1"].is-slider-linked');
      const hudLit = !!document.getElementById('rk2p')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const gBtn = document.getElementById('bk2g');
      gBtn.click();
      const ghostOn = gBtn.classList.contains('is-ghost-on');
      gBtn.click();
      const beforeSp = document.getElementById('bk2p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterSp = document.getElementById('bk2p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      let modes = 0, views = 0, presets = 0, maxH = docH;
      for (const m of mod.querySelectorAll('#k2Modes button')) { m.click(); modes++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const v of mod.querySelectorAll('#vK2Modes button')) { v.click(); views++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const p of mod.querySelectorAll('#pre_k2 .preset-btn')) { p.click(); presets++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      return { ok: true, docH, maxH, kpCount, dynBf, eqLit, hudLit, ghostOn, spaceToggled: beforeSp !== afterSp, modes, views, presets };
    })()`);
    assert(
      mech31.ok && mech31.docH === 880 && mech31.maxH === 880 && mech31.kpCount === 0 &&
      mech31.dynBf === 'none' && mech31.eqLit && mech31.hudLit && mech31.ghostOn &&
      mech31.spaceToggled && mech31.modes === 3 && mech31.views === 3 && mech31.presets === 4,
      `Mechanics 3.1 QA failed: ${JSON.stringify(mech31)}`
    );

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#mechanics/4.1` });
    await waitForApp();
    const mech41 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const mod = document.getElementById('k3');
      if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'k3 not active' };
      const docH = document.documentElement.scrollHeight;
      const kpCount = document.querySelectorAll('.kp-box').length;
      const dynBf = getComputedStyle(document.getElementById('dp_k3')).backdropFilter || 'none';
      const inp = document.getElementById('sk3f1');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!mod.querySelector('.eq-var[data-scrub="sk3f1"].is-slider-linked');
      const hudLit = !!document.getElementById('rk3m1')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const gBtn = document.getElementById('bk3g');
      gBtn.click();
      const ghostOn = gBtn.classList.contains('is-ghost-on');
      gBtn.click();
      const beforeSp = document.getElementById('bk3p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterSp = document.getElementById('bk3p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      let modes = 0, views = 0, presets = 0, maxH = docH;
      for (const m of mod.querySelectorAll('#k3Modes button')) { m.click(); modes++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const v of mod.querySelectorAll('#vK3Modes button')) { v.click(); views++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const p of mod.querySelectorAll('#pre_k3 .preset-btn')) { p.click(); presets++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      return { ok: true, docH, maxH, kpCount, dynBf, eqLit, hudLit, ghostOn, spaceToggled: beforeSp !== afterSp, modes, views, presets };
    })()`);
    assert(
      mech41.ok && mech41.docH === 880 && mech41.maxH === 880 && mech41.kpCount === 0 &&
      mech41.dynBf === 'none' && mech41.eqLit && mech41.hudLit && mech41.ghostOn &&
      mech41.spaceToggled && mech41.modes === 2 && mech41.views === 3 && mech41.presets === 4,
      `Mechanics 4.1 QA failed: ${JSON.stringify(mech41)}`
    );

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#mechanics/4.3` });
    await waitForApp();
    const mech43 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const mod = document.getElementById('k4');
      if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'k4 not active' };
      const docH = document.documentElement.scrollHeight;
      const kpCount = document.querySelectorAll('.kp-box').length;
      const dynBf = getComputedStyle(document.getElementById('dp_k4')).backdropFilter || 'none';
      const inp = document.getElementById('sk4rho');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!mod.querySelector('.eq-var[data-scrub="sk4rho"].is-slider-linked');
      const hudLit = !!document.getElementById('rk4p')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const gBtn = document.getElementById('bk4g');
      gBtn.click();
      const ghostOn = gBtn.classList.contains('is-ghost-on');
      gBtn.click();
      const beforeSp = document.getElementById('bk4p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterSp = document.getElementById('bk4p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      let modes = 0, views = 0, presets = 0, maxH = docH;
      for (const m of mod.querySelectorAll('#k4Modes button')) { m.click(); modes++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const v of mod.querySelectorAll('#vK4Modes button')) { v.click(); views++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const p of mod.querySelectorAll('#pre_k4 .preset-btn')) { p.click(); presets++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      return { ok: true, docH, maxH, kpCount, dynBf, eqLit, hudLit, ghostOn, spaceToggled: beforeSp !== afterSp, modes, views, presets };
    })()`);
    assert(
      mech43.ok && mech43.docH === 880 && mech43.maxH === 880 && mech43.kpCount === 0 &&
      mech43.dynBf === 'none' && mech43.eqLit && mech43.hudLit && mech43.ghostOn &&
      mech43.spaceToggled && mech43.modes === 2 && mech43.views === 3 && mech43.presets === 4,
      `Mechanics 4.3 QA failed: ${JSON.stringify(mech43)}`
    );

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#mechanics/5.1` });
    await waitForApp();
    const mech51 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const mod = document.getElementById('k5');
      if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'k5 not active' };
      const docH = document.documentElement.scrollHeight;
      const kpCount = document.querySelectorAll('.kp-box').length;
      const dynBf = getComputedStyle(document.getElementById('dp_k5')).backdropFilter || 'none';
      const inp = document.getElementById('sk5f');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!mod.querySelector('.eq-var[data-scrub="sk5f"].is-slider-linked');
      const hudLit = !!document.getElementById('rk5w')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const gBtn = document.getElementById('bk5g');
      gBtn.click();
      const ghostOn = gBtn.classList.contains('is-ghost-on');
      gBtn.click();
      const beforeSp = document.getElementById('bk5p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterSp = document.getElementById('bk5p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      let modes = 0, views = 0, presets = 0, maxH = docH;
      for (const m of mod.querySelectorAll('#k5Modes button')) { m.click(); modes++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const v of mod.querySelectorAll('#vK5Modes button')) { v.click(); views++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const p of mod.querySelectorAll('#pre_k5 .preset-btn')) { p.click(); presets++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      return { ok: true, docH, maxH, kpCount, dynBf, eqLit, hudLit, ghostOn, spaceToggled: beforeSp !== afterSp, modes, views, presets };
    })()`);
    assert(
      mech51.ok && mech51.docH === 880 && mech51.maxH === 880 && mech51.kpCount === 0 &&
      mech51.dynBf === 'none' && mech51.eqLit && mech51.hudLit && mech51.ghostOn &&
      mech51.spaceToggled && mech51.modes === 2 && mech51.views === 3 && mech51.presets === 4,
      `Mechanics 5.1 QA failed: ${JSON.stringify(mech51)}`
    );

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#mechanics/6.1` });
    await waitForApp();
    const mech61 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const mod = document.getElementById('k6');
      if (!mod || !mod.classList.contains('active')) return { ok: false, reason: 'k6 not active' };
      const docH = document.documentElement.scrollHeight;
      const kpCount = document.querySelectorAll('.kp-box').length;
      const dynBf = getComputedStyle(document.getElementById('dp_k6')).backdropFilter || 'none';
      const inp = document.getElementById('sk6f');
      inp.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      const eqLit = !!mod.querySelector('.eq-var[data-scrub="sk6f"].is-slider-linked');
      const hudLit = !!document.getElementById('rk6x')?.closest('.hud-item')?.classList.contains('is-linked');
      inp.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      const gBtn = document.getElementById('bk6g');
      gBtn.click();
      const ghostOn = gBtn.classList.contains('is-ghost-on');
      gBtn.click();
      const beforeSp = document.getElementById('bk6p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterSp = document.getElementById('bk6p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      let modes = 0, views = 0, presets = 0, maxH = docH;
      for (const m of mod.querySelectorAll('#k6Modes button')) { m.click(); modes++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const v of mod.querySelectorAll('#vK6Modes button')) { v.click(); views++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      for (const p of mod.querySelectorAll('#pre_k6 .preset-btn')) { p.click(); presets++; await wait(20); maxH = Math.max(maxH, document.documentElement.scrollHeight); }
      return { ok: true, docH, maxH, kpCount, dynBf, eqLit, hudLit, ghostOn, spaceToggled: beforeSp !== afterSp, modes, views, presets };
    })()`);
    assert(
      mech61.ok && mech61.docH === 880 && mech61.maxH === 880 && mech61.kpCount === 0 &&
      mech61.dynBf === 'none' && mech61.eqLit && mech61.hudLit && mech61.ghostOn &&
      mech61.spaceToggled && mech61.modes === 3 && mech61.views === 3 && mech61.presets === 4,
      `Mechanics 6.1 QA failed: ${JSON.stringify(mech61)}`
    );

    const elecDeep = await evalJS(`({
      hash: window.location.hash,
      isBpBody: document.body.classList.contains('is-blueprint-unit'),
      activeTabCode: document.querySelector('#tabBar .tab.active .code')?.textContent?.trim(),
      activeMod: document.querySelector('.module.active')?.id
    })`);
    assert(elecDeep.hash === '#mechanics/6.1' && !elecDeep.isBpBody && elecDeep.activeTabCode === '6.1' && elecDeep.activeMod === 'k6',
      `Deep link #mechanics/6.1 failed: ${JSON.stringify(elecDeep)}`);

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#waves/8.3` });
    await waitForApp();
    const deepHash = await evalJS(`({ hash: window.location.hash, activeMod: document.querySelector('.module.active')?.id, g6: !!document.getElementById('b6g') })`);
    assert(deepHash.activeMod === 'm6' && deepHash.g6, `Deep link #waves/8.3 failed: ${JSON.stringify(deepHash)}`);

    const jumpAndViewUi = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const tabBar = document.getElementById('tabBar');
      const noTabOverflow = tabBar ? tabBar.scrollWidth <= tabBar.clientWidth + 1 : false;
      const wPrevBtn = document.getElementById('unitJumpPrev');
      const wavesHasMechBtn = !!wPrevBtn && wPrevBtn.classList.contains('is-mech');
      const wBtn = document.getElementById('unitJumpBtn');
      const wavesHasElecBtn = !!wBtn && wBtn.classList.contains('is-elec');
      wPrevBtn?.click();
      await wait(80);
      const toMechHash = window.location.hash;
      const mBtn = document.getElementById('unitJumpBtn');
      const mechHasWavesBtn = !!mBtn && mBtn.classList.contains('is-waves');
      const noMechTabOverflow = tabBar ? tabBar.scrollWidth <= tabBar.clientWidth + 1 : false;
      const mDocH = document.documentElement.scrollHeight;
      mBtn?.click();
      await wait(80);
      document.querySelector('#tabBar .tab[data-m="m3"]')?.click();
      await wait(60);
      const m3ViewBtn = document.querySelector('#m3 .view-seg button');
      const m3Counter = m3ViewBtn ? getComputedStyle(m3ViewBtn, '::after').content : '';
      const m3Thumb = document.querySelector('#m3 .view-seg .seg-thumb');
      const m3ThumbBf = m3Thumb ? (getComputedStyle(m3Thumb).backdropFilter || 'none') : '';
      const m3ThumbAfterDisp = m3Thumb ? getComputedStyle(m3Thumb, '::after').display : '';
      document.getElementById('unitJumpBtn')?.click();
      await wait(80);
      const toElecHash = window.location.hash;
      const eBtn = document.getElementById('unitJumpBtn');
      const eNextBtn = document.getElementById('unitJumpNext');
      const elecHasWavesBtn = !!eBtn && eBtn.classList.contains('is-waves');
      const elecHasPartBtn = !!eNextBtn && eNextBtn.classList.contains('is-part');
      const noElecTabOverflow = tabBar ? tabBar.scrollWidth <= tabBar.clientWidth + 1 : false;
      const eDocH = document.documentElement.scrollHeight;
      document.querySelector('#tabBar .tab[data-m="e6"]')?.click();
      await wait(60);
      const e6ViewBtn = document.querySelector('#e6 .view-seg button');
      const e6Counter = e6ViewBtn ? getComputedStyle(e6ViewBtn, '::after').content : '';
      eNextBtn?.click();
      await wait(80);
      const toPartHash = window.location.hash;
      const pBackBtn = document.getElementById('unitJumpBtn');
      const partHasElecBtn = !!pBackBtn && pBackBtn.classList.contains('is-elec');
      const pDocH = document.documentElement.scrollHeight;
      pBackBtn?.click();
      await wait(80);
      document.getElementById('unitJumpBtn')?.click();
      await wait(80);
      const backWavesHash = window.location.hash;
      const wDocH = document.documentElement.scrollHeight;
      return {
        noTabOverflow, wavesHasMechBtn, toMechHash, mechHasWavesBtn, noMechTabOverflow, mDocH,
        wavesHasElecBtn, toElecHash, elecHasWavesBtn, elecHasPartBtn,
        noElecTabOverflow, eDocH, toPartHash, partHasElecBtn, pDocH, backWavesHash, wDocH,
        m3Counter, m3ThumbBf, m3ThumbAfterDisp, e6Counter
      };
    })()`);
    assert(
      jumpAndViewUi.noTabOverflow && jumpAndViewUi.wavesHasMechBtn &&
      jumpAndViewUi.toMechHash.startsWith('#mechanics/') && jumpAndViewUi.mechHasWavesBtn &&
      jumpAndViewUi.noMechTabOverflow && jumpAndViewUi.mDocH === 880 &&
      jumpAndViewUi.wavesHasElecBtn &&
      jumpAndViewUi.toElecHash.startsWith('#electricity/') && jumpAndViewUi.elecHasWavesBtn &&
      jumpAndViewUi.elecHasPartBtn && jumpAndViewUi.noElecTabOverflow &&
      jumpAndViewUi.eDocH === 880 && jumpAndViewUi.toPartHash.startsWith('#particles/') &&
      jumpAndViewUi.partHasElecBtn && jumpAndViewUi.pDocH === 880 &&
      jumpAndViewUi.backWavesHash.startsWith('#waves/') && jumpAndViewUi.wDocH === 880 &&
      jumpAndViewUi.m3Counter && jumpAndViewUi.m3Counter !== 'none' &&
      jumpAndViewUi.m3ThumbBf === 'none' && jumpAndViewUi.m3ThumbAfterDisp === 'none' &&
      jumpAndViewUi.e6Counter && jumpAndViewUi.e6Counter !== 'none',
      `Jump pill / View dock UI check failed: ${JSON.stringify(jumpAndViewUi)}`
    );

    // 5. Mobile 390x844 verification & Sheet Detent Button CSS check
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#waves/8.3` });
    await waitForApp();
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390, height: 844, deviceScaleFactor: 3, mobile: true, hasTouch: true
    });
    await sleep(250);
    const mob = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const hasJumpBtn = !!document.getElementById('unitJumpBtn');
      const btn = document.querySelector('#m6 .sheet-detent-btn');
      const cs = btn ? getComputedStyle(btn) : null;
      const pill = document.querySelector('#m6 .sheet-pill');
      const legacyToggle = document.querySelectorAll('.sheet-toggle').length;
      const hintTxt = document.querySelector('#m6 .sheet-hint')?.textContent || '';
      const beforePeek = document.querySelector('#m6 .inspector')?.classList.contains('is-peek');
      btn?.click();
      await wait(320);
      const afterPeek = document.querySelector('#m6 .inspector')?.classList.contains('is-peek');
      const peekPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(60);
      const belowEl = document.querySelector('#m6 .mobile-below-stage');
      const insEl = document.querySelector('#m6 .inspector');
      const peekCleared = belowEl && insEl
        ? belowEl.getBoundingClientRect().bottom <= insEl.getBoundingClientRect().top + 2
        : false;

      btn?.click();
      await wait(60);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(320);
      const stillOpen = !insEl?.classList.contains('is-peek');
      const openPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      const openCleared = belowEl && insEl
        ? belowEl.getBoundingClientRect().bottom <= insEl.getBoundingClientRect().top + 2
        : false;

      window.scrollTo({ top: 0, behavior: 'instant' });
      await wait(60);
      return {
        overflow,
        hasJumpBtn,
        hasBtn: !!btn,
        hasPill: !!pill,
        legacyToggle,
        radiusPx: cs ? parseFloat(cs.borderRadius) : 0,
        hintNonEmpty: hintTxt.trim().length > 0,
        toggledPeek: beforePeek === false && afterPeek === true,
        peekPad,
        peekCleared,
        stillOpen,
        openPad,
        insH: insEl?.offsetHeight || 0,
        openCleared
      };
    })()`);
    assert(
      mob.overflow === 0 && mob.hasJumpBtn && mob.hasBtn && mob.hasPill && mob.legacyToggle === 0 &&
      mob.radiusPx >= 16 && mob.hintNonEmpty && mob.toggledPeek &&
      mob.peekPad === 70 && mob.peekCleared &&
      mob.stillOpen && mob.openPad >= mob.insH && mob.openCleared,
      `Mobile drawer check failed: ${JSON.stringify(mob)}`
    );

    // Also verify 390x844 mobile layout on #electricity/9.1
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#electricity/9.1` });
    await waitForApp();
    const mobE1 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const hasBtn = !!document.querySelector('#e1 .sheet-detent-btn');
      const pad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      const ins = document.querySelector('#e1 .inspector');
      const below = document.querySelector('#e1 .mobile-below-stage');
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(340);
      const peekCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return { overflow, hasBtn, pad, insH: ins?.offsetHeight || 0, peekCleared };
    })()`);
    assert(mobE1.overflow === 0 && mobE1.hasBtn && mobE1.pad >= mobE1.insH && mobE1.peekCleared,
      `Mobile #electricity/9.1 check failed: ${JSON.stringify(mobE1)}`);

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#electricity/9.2` });
    await waitForApp();
    const mobE2 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const btn = document.querySelector('#e2 .sheet-detent-btn');
      const ins = document.querySelector('#e2 .inspector');
      const below = document.querySelector('#e2 .mobile-below-stage');
      if (ins?.classList.contains('is-peek')) {
        btn?.click();
        await wait(320);
      }
      const openPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(120);
      const openCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      btn?.click();
      await wait(340);
      const peekPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(60);
      const peekCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return { overflow, hasBtn: !!btn, openPad, openCleared, peekPad, insH: ins?.offsetHeight || 0, peekCleared };
    })()`);
    assert(mobE2.overflow === 0 && mobE2.hasBtn && mobE2.openPad >= mobE2.insH && mobE2.openCleared && mobE2.peekPad === 70 && mobE2.peekCleared,
      `Mobile #electricity/9.2 check failed: ${JSON.stringify(mobE2)}`);

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#electricity/9.3` });
    await waitForApp();
    const mobE3 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const btn = document.querySelector('#e3 .sheet-detent-btn');
      const ins = document.querySelector('#e3 .inspector');
      const below = document.querySelector('#e3 .mobile-below-stage');
      if (ins?.classList.contains('is-peek')) {
        btn?.click();
        await wait(320);
      }
      const openPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(120);
      const openCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      btn?.click();
      await wait(340);
      const peekPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(60);
      const peekCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return { overflow, hasBtn: !!btn, openPad, openCleared, peekPad, insH: ins?.offsetHeight || 0, peekCleared };
    })()`);
    assert(mobE3.overflow === 0 && mobE3.hasBtn && mobE3.openPad >= mobE3.insH && mobE3.openCleared && mobE3.peekPad === 70 && mobE3.peekCleared,
      `Mobile #electricity/9.3 check failed: ${JSON.stringify(mobE3)}`);

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#electricity/10.1` });
    await waitForApp();
    const mobE4 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const btn = document.querySelector('#e4 .sheet-detent-btn');
      const ins = document.querySelector('#e4 .inspector');
      const below = document.querySelector('#e4 .mobile-below-stage');
      if (ins?.classList.contains('is-peek')) {
        btn?.click();
        await wait(320);
      }
      const openPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(120);
      const openCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      btn?.click();
      await wait(340);
      const peekPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(60);
      const peekCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return { overflow, hasBtn: !!btn, openPad, openCleared, peekPad, insH: ins?.offsetHeight || 0, peekCleared };
    })()`);
    assert(mobE4.overflow === 0 && mobE4.hasBtn && mobE4.openPad >= mobE4.insH && mobE4.openCleared && mobE4.peekPad === 70 && mobE4.peekCleared,
      `Mobile #electricity/10.1 check failed: ${JSON.stringify(mobE4)}`);

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#electricity/10.2` });
    await waitForApp();
    const mobE5 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const btn = document.querySelector('#e5 .sheet-detent-btn');
      const ins = document.querySelector('#e5 .inspector');
      const below = document.querySelector('#e5 .mobile-below-stage');
      if (ins?.classList.contains('is-peek')) {
        btn?.click();
        await wait(320);
      }
      const openPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(120);
      const openCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      btn?.click();
      await wait(340);
      const peekPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(60);
      const peekCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return { overflow, hasBtn: !!btn, openPad, openCleared, peekPad, insH: ins?.offsetHeight || 0, peekCleared };
    })()`);
    assert(mobE5.overflow === 0 && mobE5.hasBtn && mobE5.openPad >= mobE5.insH && mobE5.openCleared && mobE5.peekPad === 70 && mobE5.peekCleared,
      `Mobile #electricity/10.2 check failed: ${JSON.stringify(mobE5)}`);

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#electricity/10.3` });
    await waitForApp();
    const mobE6 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const btn = document.querySelector('#e6 .sheet-detent-btn');
      const ins = document.querySelector('#e6 .inspector');
      const below = document.querySelector('#e6 .mobile-below-stage');
      if (ins?.classList.contains('is-peek')) {
        btn?.click();
        await wait(320);
      }
      const openPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(120);
      const openCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      btn?.click();
      await wait(340);
      const peekPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(60);
      const peekCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return { overflow, hasBtn: !!btn, openPad, openCleared, peekPad, insH: ins?.offsetHeight || 0, peekCleared };
    })()`);
    assert(mobE6.overflow === 0 && mobE6.hasBtn && mobE6.openPad >= mobE6.insH && mobE6.openCleared && mobE6.peekPad === 70 && mobE6.peekCleared,
      `Mobile #electricity/10.3 check failed: ${JSON.stringify(mobE6)}`);

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#particles/11.1` });
    await waitForApp();
    const mobP1 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const btn = document.querySelector('#p1 .sheet-detent-btn');
      const ins = document.querySelector('#p1 .inspector');
      const below = document.querySelector('#p1 .mobile-below-stage');
      if (ins?.classList.contains('is-peek')) {
        btn?.click();
        await wait(320);
      }
      const openPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(120);
      const openCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      btn?.click();
      await wait(340);
      const peekPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(60);
      const peekCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return { overflow, hasBtn: !!btn, openPad, openCleared, peekPad, insH: ins?.offsetHeight || 0, peekCleared };
    })()`);
    assert(mobP1.overflow === 0 && mobP1.hasBtn && mobP1.openPad >= mobP1.insH && mobP1.openCleared && mobP1.peekPad === 70 && mobP1.peekCleared,
      `Mobile #particles/11.1 check failed: ${JSON.stringify(mobP1)}`);

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#particles/11.2` });
    await waitForApp();
    const mobP2 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const btn = document.querySelector('#p2 .sheet-detent-btn');
      const ins = document.querySelector('#p2 .inspector');
      const below = document.querySelector('#p2 .mobile-below-stage');
      if (ins?.classList.contains('is-peek')) {
        btn?.click();
        await wait(320);
      }
      const openPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(120);
      const openCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      btn?.click();
      await wait(340);
      const peekPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(60);
      const peekCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return { overflow, hasBtn: !!btn, openPad, openCleared, peekPad, insH: ins?.offsetHeight || 0, peekCleared };
    })()`);
    assert(mobP2.overflow === 0 && mobP2.hasBtn && mobP2.openPad >= mobP2.insH && mobP2.openCleared && mobP2.peekPad === 70 && mobP2.peekCleared,
      `Mobile #particles/11.2 check failed: ${JSON.stringify(mobP2)}`);

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#mechanics/2.1` });
    await waitForApp();
    const mobK1 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const btn = document.querySelector('#k1 .sheet-detent-btn');
      const ins = document.querySelector('#k1 .inspector');
      const below = document.querySelector('#k1 .mobile-below-stage');
      if (ins?.classList.contains('is-peek')) {
        btn?.click();
        await wait(320);
      }
      const openPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(120);
      const openCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      btn?.click();
      await wait(340);
      const peekPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(60);
      const peekCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return { overflow, hasBtn: !!btn, openPad, openCleared, peekPad, insH: ins?.offsetHeight || 0, peekCleared };
    })()`);
    assert(mobK1.overflow === 0 && mobK1.hasBtn && mobK1.openPad >= mobK1.insH && mobK1.openCleared && mobK1.peekPad === 70 && mobK1.peekCleared,
      `Mobile #mechanics/2.1 check failed: ${JSON.stringify(mobK1)}`);

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#mechanics/3.1` });
    await waitForApp();
    const mobK2 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const btn = document.querySelector('#k2 .sheet-detent-btn');
      const ins = document.querySelector('#k2 .inspector');
      const below = document.querySelector('#k2 .mobile-below-stage');
      if (ins?.classList.contains('is-peek')) {
        btn?.click();
        await wait(320);
      }
      const openPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(120);
      const openCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      btn?.click();
      await wait(340);
      const peekPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(60);
      const peekCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return { overflow, hasBtn: !!btn, openPad, openCleared, peekPad, insH: ins?.offsetHeight || 0, peekCleared };
    })()`);
    assert(mobK2.overflow === 0 && mobK2.hasBtn && mobK2.openPad >= mobK2.insH && mobK2.openCleared && mobK2.peekPad === 70 && mobK2.peekCleared,
      `Mobile #mechanics/3.1 check failed: ${JSON.stringify(mobK2)}`);

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#mechanics/4.1` });
    await waitForApp();
    const mobK3 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const btn = document.querySelector('#k3 .sheet-detent-btn');
      const ins = document.querySelector('#k3 .inspector');
      const below = document.querySelector('#k3 .mobile-below-stage');
      if (ins?.classList.contains('is-peek')) {
        btn?.click();
        await wait(320);
      }
      const openPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(120);
      const openCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      btn?.click();
      await wait(340);
      const peekPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(60);
      const peekCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return { overflow, hasBtn: !!btn, openPad, openCleared, peekPad, insH: ins?.offsetHeight || 0, peekCleared };
    })()`);
    assert(mobK3.overflow === 0 && mobK3.hasBtn && mobK3.openPad >= mobK3.insH && mobK3.openCleared && mobK3.peekPad === 70 && mobK3.peekCleared,
      `Mobile #mechanics/4.1 check failed: ${JSON.stringify(mobK3)}`);

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#mechanics/4.3` });
    await waitForApp();
    const mobK4 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const btn = document.querySelector('#k4 .sheet-detent-btn');
      const ins = document.querySelector('#k4 .inspector');
      const below = document.querySelector('#k4 .mobile-below-stage');
      if (ins?.classList.contains('is-peek')) {
        btn?.click();
        await wait(320);
      }
      const openPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(120);
      const openCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      btn?.click();
      await wait(340);
      const peekPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(60);
      const peekCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return { overflow, hasBtn: !!btn, openPad, openCleared, peekPad, insH: ins?.offsetHeight || 0, peekCleared };
    })()`);
    assert(mobK4.overflow === 0 && mobK4.hasBtn && mobK4.openPad >= mobK4.insH && mobK4.openCleared && mobK4.peekPad === 70 && mobK4.peekCleared,
      `Mobile #mechanics/4.3 check failed: ${JSON.stringify(mobK4)}`);

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#mechanics/5.1` });
    await waitForApp();
    const mobK5 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const btn = document.querySelector('#k5 .sheet-detent-btn');
      const ins = document.querySelector('#k5 .inspector');
      const below = document.querySelector('#k5 .mobile-below-stage');
      if (ins?.classList.contains('is-peek')) {
        btn?.click();
        await wait(320);
      }
      const openPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(120);
      const openCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      btn?.click();
      await wait(340);
      const peekPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(60);
      const peekCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return { overflow, hasBtn: !!btn, openPad, openCleared, peekPad, insH: ins?.offsetHeight || 0, peekCleared };
    })()`);
    assert(mobK5.overflow === 0 && mobK5.hasBtn && mobK5.openPad >= mobK5.insH && mobK5.openCleared && mobK5.peekPad === 70 && mobK5.peekCleared,
      `Mobile #mechanics/5.1 check failed: ${JSON.stringify(mobK5)}`);

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#mechanics/6.1` });
    await waitForApp();
    const mobK6 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(120);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const btn = document.querySelector('#k6 .sheet-detent-btn');
      const ins = document.querySelector('#k6 .inspector');
      const below = document.querySelector('#k6 .mobile-below-stage');
      if (ins?.classList.contains('is-peek')) {
        btn?.click();
        await wait(320);
      }
      const openPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(120);
      const openCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      btn?.click();
      await wait(340);
      const peekPad = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--mob-sheet-pad'), 10);
      window.scrollTo({ top: 99999, behavior: 'instant' });
      await wait(60);
      const peekCleared = below && ins ? below.getBoundingClientRect().bottom <= ins.getBoundingClientRect().top + 2 : false;
      window.scrollTo({ top: 0, behavior: 'instant' });
      return { overflow, hasBtn: !!btn, openPad, openCleared, peekPad, insH: ins?.offsetHeight || 0, peekCleared };
    })()`);
    assert(mobK6.overflow === 0 && mobK6.hasBtn && mobK6.openPad >= mobK6.insH && mobK6.openCleared && mobK6.peekPad === 70 && mobK6.peekCleared,
      `Mobile #mechanics/6.1 check failed: ${JSON.stringify(mobK6)}`);

    assert(errors.length === 0, `Browser errors detected: ${errors.join(' | ')}`);
    assert(failedHttp.length === 0, `HTTP >=400 errors: ${failedHttp.join(' | ')}`);

    return { desk0, linkTest, ghostAndKeys, wavesWalk, unitCheck, elec91, elec92, elec93, elec101, elec102, elec103, part111, part112, mech21, mech31, mech41, mech43, mech51, mech61, elecDeep, deepHash, jumpAndViewUi, mob, mobE1, mobE2, mobE3, mobE4, mobE5, mobE6, mobP1, mobP2, mobK1, mobK2, mobK3, mobK4, mobK5, mobK6 };
  } finally {
    cdp.close();
    const exited = new Promise(r => chrome.once('exit', r));
    chrome.kill('SIGKILL');
    await Promise.race([exited, sleep(1500)]);
    try { fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 80 }); } catch {}
  }
}

async function main() {
  const staticRes = runStaticChecks();
  const { server, port } = await startStaticServer();
  try {
    const browserRes = await runBrowserQA(port);
    console.log(JSON.stringify({ ok: true, staticRes, browserRes }, null, 2));
  } finally {
    server.close();
  }
}

main().catch(err => {
  console.error('QA FAILED:', err);
  process.exit(1);
});
