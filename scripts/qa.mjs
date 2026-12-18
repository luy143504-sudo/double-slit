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
      const noGhostBtns = document.querySelectorAll('[aria-label="Pin reference trace"]').length === 0 &&
        !document.getElementById('b1g') && !document.getElementById('b3g') && !document.getElementById('b6g');

      const beforePause = document.getElementById('b1p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      const afterPause = document.getElementById('b1p').getAttribute('aria-label');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', code: 'KeyR', bubbles: true }));
      return { noGhostBtns, toggledSpace: beforePause !== afterPause };
    })()`);
    assert(ghostAndKeys.noGhostBtns && ghostAndKeys.toggledSpace, `No-Ghost/Shortcut check failed: ${JSON.stringify(ghostAndKeys)}`);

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

    // 3b. Topic 8.1 Fixed-λ Resonance Tube desktop verification
    const res81 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      document.querySelector('#tabBar .tab[data-m="m4"]')?.click();
      await wait(60);
      const v4Count = document.querySelectorAll('#v4Modes button').length;
      document.querySelector('#v4Modes button[data-view="res"]')?.click();
      await wait(60);
      const resCtrlVis = !document.getElementById('s4lres')?.closest('.ctrl')?.classList.contains('hidden');
      const harmCtrlHidden = !!document.getElementById('s4n')?.closest('.ctrl')?.classList.contains('hidden');
      const sl = document.getElementById('s4lres');
      sl.value = '30';
      sl.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(60);
      const stateTxt = document.getElementById('r4nd')?.textContent?.trim() || '';
      const docH = document.documentElement.scrollHeight;
      return { v4Count, resCtrlVis, harmCtrlHidden, stateTxt, docH };
    })()`);
    assert(
      res81.v4Count === 4 && res81.resCtrlVis && res81.harmCtrlHidden &&
      res81.stateTxt.includes('3λ/4') && res81.docH === 880,
      `Waves 8.1 Fixed-λ Resonance Tube failed: ${JSON.stringify(res81)}`
    );

    // 3c. Topic 8.3 Double-Slit + Single-Slit Diffraction & Gap b + Exact mm Scale & Zoom check
    const ds83 = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      document.querySelector('#tabBar .tab[data-m="m6"]')?.click();
      await wait(60);
      document.querySelector('#m6Modes button[data-mode="double"]')?.click();
      document.querySelector('#v6Modes button[data-view="bench"]')?.click();
      await wait(60);
      const setRange = (id, val) => {
        const el = document.getElementById(id);
        if (el) { el.value = String(val); el.dispatchEvent(new Event('input', { bubbles: true })); }
      };
      setRange('s6l', 550);
      setRange('s6a', 1.0);
      setRange('s6D', 2.0);
      await wait(80);
      const m6Count = document.querySelectorAll('#m6Modes button').length;
      const bVis = !document.getElementById('s6b')?.closest('.ctrl')?.classList.contains('hidden');
      const s6a = document.getElementById('s6a');
      const s6b = document.getElementById('s6b');
      const aRangeOk = s6a?.min === '0.2' && s6a?.max === '2' && s6a?.step === '0.05' && s6b?.min === '0.04' && s6b?.max === '0.3';
      const v6aKey = document.getElementById('v6a')?._odKey || '';
      const aDecimalsOk = v6aKey === '1.00|mm';

      // Click zoom '+' on canvas -> ±15 mm, then reset with #b6r -> ±30 mm
      const c6 = document.getElementById('c6');
      const r6 = c6.getBoundingClientRect();
      c6.dispatchEvent(new PointerEvent('pointerdown', { clientX: r6.left + r6.width - 24, clientY: r6.top + 66, button: 0, bubbles: true }));
      c6.dispatchEvent(new PointerEvent('pointerup', { clientX: r6.left + r6.width - 24, clientY: r6.top + 66, button: 0, bubbles: true }));
      await wait(60);
      const zoomPillTxt = document.getElementById('dp6')?.textContent?.trim() || '';
      document.getElementById('b6r')?.click();
      await wait(60);
      const drBeforeMove = document.getElementById('r6dr')?._odKey || '';

      // Move probe to 1 fringe width x above center (l=550nm, a=1.00mm, D=2.0m => x=1.10mm on ±30mm screen)
      const r6p = c6.getBoundingClientRect();
      const topY = 86, botY = r6p.height - 26, sy = (topY + botY) / 2, halfH = (botY - topY) / 2;
      const yAt1x = sy - (1.10 / 30) * halfH;
      c6.dispatchEvent(new PointerEvent('pointermove', { clientX: r6p.left + r6p.width * 0.5, clientY: r6p.top + yAt1x, bubbles: true }));
      await wait(40);
      const drKeyAfterMove = document.getElementById('r6dr')?._odKey || '';
      const drAt1x = parseFloat(drKeyAfterMove.split('|')[0]);
      const stAt1x = document.getElementById('r6st')?.textContent?.trim() || '';
      const dp6AfterProbe = document.getElementById('dp6')?.textContent?.trim() || '';
      const xKey = document.getElementById('r6x')?._odKey || '';
      const lKey = document.getElementById('v6l')?._odKey || '';
      const dKey = document.getElementById('v6D')?._odKey || '';
      document.getElementById('b6r')?.click();
      await wait(40);

      document.querySelector('#m6Modes button[data-mode="single"]')?.click();
      await wait(60);
      const aHidden = !!document.getElementById('s6a')?.closest('.ctrl')?.classList.contains('hidden');
      const eqTxt = document.getElementById('f6math')?.textContent?.trim() || '';
      const docH = document.documentElement.scrollHeight;
      document.querySelector('#m6Modes button[data-mode="double"]')?.click();
      await wait(40);
      return { m6Count, bVis, aRangeOk, aDecimalsOk, zoomPillTxt, drAt1x, stAt1x, noOdoLeak: !dp6AfterProbe.includes('0123456789'), aHidden, eqHasCentral: eqTxt.includes('2×') || eqTxt.includes('2λ'), docH };
    })()`);
    assert(
      ds83.m6Count === 2 && ds83.bVis && ds83.aRangeOk && ds83.aDecimalsOk &&
      ds83.zoomPillTxt.includes('±15 mm') && Math.abs(ds83.drAt1x - 1.0) < 0.06 && ds83.stAt1x === 'Constructive' && ds83.noOdoLeak &&
      ds83.aHidden && ds83.eqHasCentral && ds83.docH === 880,
      `Waves 8.3 Slit width b & Single-Slit check failed: ${JSON.stringify(ds83)}`
    );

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
      const ghostOn = !document.getElementById('be1g');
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
      const ghostOn = !document.getElementById('be2g');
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
      const ghostOn = !document.getElementById('be3g');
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
      const ghostOn = !document.getElementById('be4g');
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
      const ghostOn = !document.getElementById('be5g');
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
      const ghostOn = !document.getElementById('be6g');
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
      const ghostOn = !document.getElementById('bp1g');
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
      const ghostOn = !document.getElementById('bp2g');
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
      const ghostOn = !document.getElementById('bk1g');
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
      const ghostOn = !document.getElementById('bk2g');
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
      const ghostOn = !document.getElementById('bk3g');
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
      const ghostOn = !document.getElementById('bk4g');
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
      const ghostOn = !document.getElementById('bk5g');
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
      const ghostOn = !document.getElementById('bk6g');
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
    const deepHash = await evalJS(`({ hash: window.location.hash, activeMod: document.querySelector('.module.active')?.id, noG6: !document.getElementById('b6g') })`);
    assert(deepHash.activeMod === 'm6' && deepHash.noG6, `Deep link #waves/8.3 failed: ${JSON.stringify(deepHash)}`);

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

    // 4b. Desktop 5 Master Studio Skins & Cursor/Gyro Light Field Verification
    const skinCheck = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      document.getElementById('brandTrigger')?.click();
      await wait(80);
      const swatchCount = document.querySelectorAll('#unitPopover .skin-swatch').length;
      const results = {};
      for (const sid of ['braun', 'phosphor', 'blueprint', 'dark', 'light']) {
        document.querySelector('#unitPopover .skin-swatch[data-skin-id="' + sid + '"]')?.click();
        await wait(60);
        results[sid] = {
          skin: document.documentElement.dataset.skin,
          theme: document.documentElement.dataset.theme,
          docH: document.documentElement.scrollHeight
        };
      }
      document.getElementById('brandTrigger')?.click();
      await wait(60);
      window.dispatchEvent(new PointerEvent('pointermove', { clientX: 1200, clientY: 120, pointerType: 'mouse' }));
      await wait(120);
      const lightAng = document.documentElement.style.getPropertyValue('--light-ang');
      const gx = document.documentElement.style.getPropertyValue('--gx');
      // Physics Dynamic Island verification (solid backdropFilter:none + semantic badge)
      document.querySelector('#m1 .preset-btn')?.click();
      await wait(120);
      const dp1 = document.getElementById('dp1');
      const dp1Tone = dp1?.dataset.tone || '';
      const dp1Badge = dp1?.querySelector('.dyn-badge.is-show')?.textContent?.trim() || '';
      const dp1Bf = dp1 ? (getComputedStyle(dp1).backdropFilter || 'none') : '';
      return { swatchCount, results, lightAng, gx, dp1Tone, dp1Badge, dp1Bf };
    })()`);
    assert(
      skinCheck.swatchCount === 5 &&
      skinCheck.results.braun?.skin === 'braun' && skinCheck.results.braun?.theme === 'light' && skinCheck.results.braun?.docH === 880 &&
      skinCheck.results.phosphor?.skin === 'phosphor' && skinCheck.results.phosphor?.theme === 'dark' && skinCheck.results.phosphor?.docH === 880 &&
      skinCheck.results.blueprint?.skin === 'blueprint' && skinCheck.results.blueprint?.theme === 'dark' && skinCheck.results.blueprint?.docH === 880 &&
      skinCheck.results.dark?.skin === 'dark' && skinCheck.results.dark?.theme === 'dark' &&
      skinCheck.results.light?.skin === 'light' && skinCheck.results.light?.theme === 'light' &&
      Boolean(skinCheck.lightAng) && Boolean(skinCheck.gx) &&
      (skinCheck.dp1Tone === 'resonance' || skinCheck.dp1Tone === 'preset') && Boolean(skinCheck.dp1Badge) && skinCheck.dp1Bf === 'none',
      `Studio Skins / Light Field / Dynamic Island check failed: ${JSON.stringify(skinCheck)}`
    );

    // 4c. Tablet (758x770) Adaptive Tab-Bar Overflow Centering vs Non-Overflowing Untouched Check
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 758, height: 770, deviceScaleFactor: 2, mobile: false
    });
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#waves/8.1` });
    await waitForApp();
    const tabletTab = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(160);
      const bar = document.getElementById('tabBar');
      const act = bar?.querySelector('.tab.active');
      const br = bar?.getBoundingClientRect();
      const ar = act?.getBoundingClientRect();
      const centerDelta = (br && ar) ? Math.abs((ar.left + ar.width / 2) - (br.left + br.width / 2)) : 999;
      const wavesOverflowing = Boolean(bar?.classList.contains('is-overflowing'));
      const wavesFadeBoth = Boolean(bar?.classList.contains('has-fade-left') && bar?.classList.contains('has-fade-right'));

      // Switch to 8.2 Diffraction (interior tab) -> should smoothly re-center 8.2
      bar?.querySelector('.tab[data-m="m5"]')?.click();
      await wait(420);
      const act5 = bar?.querySelector('.tab.active');
      const br5 = bar?.getBoundingClientRect();
      const ar5 = act5?.getBoundingClientRect();
      const centerDelta5 = (br5 && ar5) ? Math.abs((ar5.left + ar5.width / 2) - (br5.left + br5.width / 2)) : 999;
      const visible5 = Boolean(ar5 && br5 && ar5.left >= br5.left - 2 && ar5.right <= br5.right + 2);

      // Navigate to Particles (only 2 tabs -> NO overflow -> untouched!)
      window.location.hash = '#particles/11.1';
      await wait(240);
      const partOverflowing = Boolean(bar?.classList.contains('is-overflowing'));
      const partScrollLeft = bar?.scrollLeft || 0;
      return { wavesOverflowing, wavesFadeBoth, centerDelta: Math.round(centerDelta), centerDelta5: Math.round(centerDelta5), visible5, partOverflowing, partScrollLeft };
    })()`);
    assert(
      tabletTab.wavesOverflowing && tabletTab.wavesFadeBoth && tabletTab.centerDelta <= 8 &&
      tabletTab.visible5 && tabletTab.centerDelta5 <= 12 && !tabletTab.partOverflowing && tabletTab.partScrollLeft === 0,
      `Tablet adaptive tab-bar centering check failed: ${JSON.stringify(tabletTab)}`
    );

    // 5. Mobile App-Shell Multi-Device Verification (390x844, 320x568, 360x640, 430x932, 844x390)
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#waves/8.3` });
    await waitForApp();
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390, height: 844, deviceScaleFactor: 3, mobile: true, hasTouch: true
    });
    await sleep(220);

    const mob = await evalJS(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      window.dispatchEvent(new Event('resize'));
      await wait(140);
      const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const vOverflow = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const barH = Math.round(document.getElementById('mobBar')?.getBoundingClientRect().height || 0);
      const ins = document.querySelector('#m6 .inspector');
      const dockTabs = ins?.querySelector('.mob-dock-tabs');
      const dockThumb = dockTabs?.querySelector('.seg-thumb');
      const dockThumbBf = dockThumb ? (getComputedStyle(dockThumb).backdropFilter || 'none') : '';
      const dynBf = getComputedStyle(document.querySelector('#m6 .dyn-pill')).backdropFilter || 'none';
      const viewSeg = document.querySelector('#m6 .view-seg');
      const viewNoClip = viewSeg ? viewSeg.scrollWidth <= viewSeg.clientWidth + 1 : false;
      const miniEqNonEmpty = (ins?.querySelector('.mob-mini-eq-math')?.textContent?.trim().length || 0) > 0;
      const normalCanvasH = Math.round(document.querySelector('#m6 .canvas-wrap')?.getBoundingClientRect().height || 0);

      // Switch 3-tab dock: Controls -> Formula -> Presets -> Controls
      dockTabs?.querySelector('button[data-mob-tab="eq"]')?.click();
      await wait(80);
      const eqVisible = getComputedStyle(ins.querySelector('.eq-section')).display !== 'none';
      const ctrlHiddenOnEq = getComputedStyle(ins.querySelector('.controls')).display === 'none';

      dockTabs?.querySelector('button[data-mob-tab="presets"]')?.click();
      await wait(80);
      const preVisible = getComputedStyle(ins.querySelector('.preset-box')).display !== 'none';
      const eqHiddenOnPre = getComputedStyle(ins.querySelector('.eq-section')).display === 'none';

      dockTabs?.querySelector('button[data-mob-tab="controls"]')?.click();
      await wait(80);

      // Drag directly across .mob-dock-tabs (Controls -> Formula)
      const btnCtrl = dockTabs?.querySelector('button[data-mob-tab="controls"]');
      const btnEq = dockTabs?.querySelector('button[data-mob-tab="eq"]');
      let dockTabDragToEq = false;
      if (btnCtrl && btnEq) {
        const r1 = btnCtrl.getBoundingClientRect();
        const r2 = btnEq.getBoundingClientRect();
        btnCtrl.dispatchEvent(new PointerEvent('pointerdown', { clientX: r1.left + r1.width / 2, clientY: r1.top + r1.height / 2, button: 0, bubbles: true }));
        dockTabs.dispatchEvent(new PointerEvent('pointermove', { clientX: r2.left + r2.width / 2, clientY: r2.top + r2.height / 2, button: 0, bubbles: true }));
        dockTabs.dispatchEvent(new PointerEvent('pointerup', { clientX: r2.left + r2.width / 2, clientY: r2.top + r2.height / 2, button: 0, bubbles: true }));
        await wait(90);
        dockTabDragToEq = ins?.dataset.mobTab === 'eq';
        dockTabs.querySelector('button[data-mob-tab="controls"]')?.click();
        await wait(80);
      }

      // Canvas Focus Mode expand & auto-exit via dock tab
      document.querySelector('#m6 .mob-focus-btn')?.click();
      await wait(140);
      const focusOn = document.body.classList.contains('is-mob-focus');
      const focusCanvasH = Math.round(document.querySelector('#m6 .canvas-wrap')?.getBoundingClientRect().height || 0);
      dockTabs?.querySelector('button[data-mob-tab="controls"]')?.click();
      await wait(120);
      const focusOff = !document.body.classList.contains('is-mob-focus');

      // Mobile Gestures: Double-tap canvas toggles Focus Mode; horizontal swipe on dock switches tabs
      const cw = document.querySelector('#m6 .canvas-wrap');
      cw?.dispatchEvent(new PointerEvent('pointerdown', { clientX: 180, clientY: 180, button: 0, bubbles: true }));
      cw?.dispatchEvent(new PointerEvent('pointerup', { clientX: 180, clientY: 180, button: 0, bubbles: true }));
      await wait(70);
      cw?.dispatchEvent(new PointerEvent('pointerdown', { clientX: 182, clientY: 181, button: 0, bubbles: true }));
      cw?.dispatchEvent(new PointerEvent('pointerup', { clientX: 182, clientY: 181, button: 0, bubbles: true }));
      await wait(100);
      const dblTapFocusOn = document.body.classList.contains('is-mob-focus');
      cw?.dispatchEvent(new PointerEvent('pointerdown', { clientX: 180, clientY: 180, button: 0, bubbles: true }));
      cw?.dispatchEvent(new PointerEvent('pointerup', { clientX: 180, clientY: 180, button: 0, bubbles: true }));
      await wait(70);
      cw?.dispatchEvent(new PointerEvent('pointerdown', { clientX: 180, clientY: 180, button: 0, bubbles: true }));
      cw?.dispatchEvent(new PointerEvent('pointerup', { clientX: 180, clientY: 180, button: 0, bubbles: true }));
      await wait(100);
      const dblTapFocusOff = !document.body.classList.contains('is-mob-focus');

      const dockBody = ins?.querySelector('.mob-dock-body');
      dockBody?.dispatchEvent(new PointerEvent('pointerdown', { clientX: 280, clientY: 640, button: 0, bubbles: true }));
      dockBody?.dispatchEvent(new PointerEvent('pointerup', { clientX: 170, clientY: 644, button: 0, bubbles: true }));
      await wait(80);
      const swipeToEq = ins?.dataset.mobTab === 'eq';
      dockTabs?.querySelector('button[data-mob-tab="controls"]')?.click();
      await wait(80);

      // Lab Picker Sheet open -> switch to Mechanics 5.1
      document.getElementById('mobLabTrigger')?.click();
      await wait(120);
      const pickerOpen = document.getElementById('mobLabPicker')?.classList.contains('is-open');
      document.querySelector('#mobLabPicker .mob-pk-unit[data-pk-unit="mechanics"]')?.click();
      await wait(60);
      document.querySelector('#mobLabPicker .mob-pk-lab[data-pk-mod="k5"]')?.click();
      await wait(180);
      const pickedHash = window.location.hash;
      const pickerClosed = !document.getElementById('mobLabPicker')?.classList.contains('is-open');

      // Mobile Settings Popover 5-Skin Swatch test
      document.getElementById('mobMoreBtn')?.click();
      await wait(80);
      const mobSkinCount = document.querySelectorAll('#mobSettingsPop .mob-skin-btn').length;
      document.querySelector('#mobSettingsPop .mob-skin-btn[data-mob-skin="blueprint"]')?.click();
      await wait(60);
      const mobSkinBlue = document.documentElement.dataset.skin;
      const mobSkinOverflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      document.querySelector('#mobSettingsPop .mob-skin-btn[data-mob-skin="light"]')?.click();
      await wait(60);
      document.getElementById('mobMoreBtn')?.click();
      await wait(60);

      return {
        overflow, vOverflow, barH, dockThumbBf, dynBf, viewNoClip, miniEqNonEmpty,
        normalCanvasH, eqVisible, ctrlHiddenOnEq, preVisible, eqHiddenOnPre,
        focusOn, focusCanvasH, focusOff, dblTapFocusOn, dblTapFocusOff, swipeToEq, dockTabDragToEq,
        pickerOpen, pickedHash, pickerClosed,
        mobSkinCount, mobSkinBlue, mobSkinOverflow
      };
    })()`);
    assert(
      mob.overflow === 0 && mob.vOverflow <= 2 && mob.barH > 0 && mob.barH <= 46 &&
      mob.dockThumbBf === 'none' && mob.dynBf === 'none' && mob.viewNoClip && mob.miniEqNonEmpty &&
      mob.normalCanvasH >= 240 && mob.eqVisible && mob.ctrlHiddenOnEq && mob.preVisible && mob.eqHiddenOnPre &&
      mob.focusOn && mob.focusCanvasH > mob.normalCanvasH + 60 && mob.focusOff &&
      mob.dblTapFocusOn && mob.dblTapFocusOff && mob.swipeToEq && mob.dockTabDragToEq &&
      mob.pickerOpen && mob.pickedHash === '#mechanics/5.1' && mob.pickerClosed &&
      mob.mobSkinCount === 5 && mob.mobSkinBlue === 'blueprint' && mob.mobSkinOverflow === 0,
      `Mobile App-Shell check failed: ${JSON.stringify(mob)}`
    );

    const checkMobLab = async (hash, modId) => {
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html${hash}` });
      await waitForApp();
      const res = await evalJS(`(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms));
        window.dispatchEvent(new Event('resize'));
        await wait(110);
        const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
        const vOverflow = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const mod = document.getElementById(${JSON.stringify(modId)});
        const canvasH = Math.round(mod?.querySelector('.canvas-wrap')?.getBoundingClientRect().height || 0);
        const stageRight = Math.round(mod?.querySelector('.stage-chamber')?.getBoundingClientRect().right || 0);
        const insH = Math.round(mod?.querySelector('.inspector')?.getBoundingClientRect().height || 0);
        const hasTabs = !!mod?.querySelector('.mob-dock-tabs');
        const hasMiniEq = (mod?.querySelector('.mob-mini-eq-math')?.textContent?.trim().length || 0) > 0;
        const viewSeg = mod?.querySelector('.view-bar:not(.hidden) .view-seg');
        const viewNoClip = viewSeg ? viewSeg.scrollWidth <= viewSeg.clientWidth + 1 : true;
        return { overflow, vOverflow, canvasH, stageRight, winW: window.innerWidth, insH, hasTabs, hasMiniEq, viewNoClip };
      })()`);
      assert(
        res.overflow === 0 && res.vOverflow <= 2 && res.stageRight <= res.winW + 1 &&
        res.canvasH >= 156 && res.insH >= 140 && res.hasTabs && res.hasMiniEq && res.viewNoClip,
        `Mobile ${hash} check failed: ${JSON.stringify(res)}`
      );
      return res;
    };

    const mobM3 = await checkMobLab('#waves/7.5', 'm3');
    const mobM4 = await checkMobLab('#waves/8.1', 'm4');
    const mobM6 = await checkMobLab('#waves/8.3', 'm6');
    const mobE1 = await checkMobLab('#electricity/9.1', 'e1');
    const mobE2 = await checkMobLab('#electricity/9.2', 'e2');
    const mobE3 = await checkMobLab('#electricity/9.3', 'e3');
    const mobE4 = await checkMobLab('#electricity/10.1', 'e4');
    const mobE5 = await checkMobLab('#electricity/10.2', 'e5');
    const mobE6 = await checkMobLab('#electricity/10.3', 'e6');
    const mobP1 = await checkMobLab('#particles/11.1', 'p1');
    const mobP2 = await checkMobLab('#particles/11.2', 'p2');
    const mobK1 = await checkMobLab('#mechanics/2.1', 'k1');
    const mobK2 = await checkMobLab('#mechanics/3.1', 'k2');
    const mobK3 = await checkMobLab('#mechanics/4.1', 'k3');
    const mobK4 = await checkMobLab('#mechanics/4.3', 'k4');
    const mobK5 = await checkMobLab('#mechanics/5.1', 'k5');
    const mobK6 = await checkMobLab('#mechanics/6.1', 'k6');

    // Multi-size phone compatibility matrix: 320x568 (SE1), 360x640 (Compact Android), 430x932 (Pro Max)
    const mobSizes = {};
    for (const [label, vw, vh] of [['se320', 320, 568], ['and360', 360, 640], ['max430', 430, 932]]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vw, height: vh, deviceScaleFactor: 2, mobile: true, hasTouch: true
      });
      await sleep(160);
      const sz = await evalJS(`(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms));
        window.dispatchEvent(new Event('resize'));
        await wait(120);
        const overflow = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
        const vOverflow = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        const canvasH = Math.round(document.querySelector('#k6 .canvas-wrap')?.getBoundingClientRect().height || 0);
        const insH = Math.round(document.querySelector('#k6 .inspector')?.getBoundingClientRect().height || 0);
        const viewSeg = document.querySelector('#k6 .view-seg');
        const viewNoClip = viewSeg ? viewSeg.scrollWidth <= viewSeg.clientWidth + 1 : true;
        return { vw: window.innerWidth, vh: window.innerHeight, overflow, vOverflow, canvasH, insH, viewNoClip };
      })()`);
      assert(
        sz.overflow === 0 && sz.vOverflow <= 2 && sz.canvasH >= 156 && sz.insH >= 120 && sz.viewNoClip,
        `Mobile size ${label} (${vw}x${vh}) failed: ${JSON.stringify(sz)}`
      );
      if (label === 'se320') {
        await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#waves/8.1` });
        await waitForApp();
        const m4se = await evalJS(`(() => {
          const vs = document.querySelector('#m4 .view-seg');
          return { noClip: vs ? vs.scrollWidth <= vs.clientWidth + 1 : true, sw: vs?.scrollWidth || 0, cw: vs?.clientWidth || 0 };
        })()`);
        assert(m4se.noClip, `Mobile 320px #m4 view-seg clipped: ${JSON.stringify(m4se)}`);
        sz.m4ViewNoClip = m4se.noClip;
        await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html#mechanics/6.1` });
        await waitForApp();
      }
      mobSizes[label] = sz;
    }

    assert(errors.length === 0, `Browser errors detected: ${errors.join(' | ')}`);
    assert(failedHttp.length === 0, `HTTP >=400 errors: ${failedHttp.join(' | ')}`);

    return { desk0, linkTest, ghostAndKeys, wavesWalk, res81, ds83, unitCheck, elec91, elec92, elec93, elec101, elec102, elec103, part111, part112, mech21, mech31, mech41, mech43, mech51, mech61, elecDeep, deepHash, jumpAndViewUi, skinCheck, tabletTab, mob, mobM3, mobM4, mobM6, mobE1, mobE2, mobE3, mobE4, mobE5, mobE6, mobP1, mobP2, mobK1, mobK2, mobK3, mobK4, mobK5, mobK6, mobSizes };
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
