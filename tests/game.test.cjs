// Exercise the shipped scripts with a small DOM and a deterministic clock.
// A real browser is still needed to review graphics and sound.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function element() {
  const events = {};
  return {
    style: {}, hidden: true,
    replaceChildren(child) { this.child = child; },
    setAttribute(k, v) { this[k] = v; },
    addEventListener(k, fn) { events[k] = fn; },
    emit(k, event) { events[k](event); },
    setPointerCapture() {},
    matches() { return false; },
    closest() { return null; }
  };
}

const gradient = () => ({addColorStop() {}});
function surface() {
  const context = new Proxy({
    createLinearGradient: gradient,
    createRadialGradient: gradient
  }, {get: (target, prop) => target[prop] ?? (() => {})});
  return {...element(), getContext: () => context};
}

async function launch(width, height, storage = {}) {
  const dom = {};
  const main = {...element(), clientWidth: width, clientHeight: height};
  const document = {...element(), hidden: false,
    querySelector: () => main,
    createElement: surface,
    getElementById: id => dom[id] ??= surface()
  };
  let frame, time = 0;
  const window = {...element(), devicePixelRatio: 1.5};
  const sandbox = vm.createContext({
    document, window, performance: {now: () => time},
    Image: class {naturalWidth = 920; async decode() {}},
    localStorage: {getItem: k => storage[k], setItem: (k, v) => { storage[k] = v; }},
    matchMedia: query => ({matches: query.includes('coarse')}),
    requestAnimationFrame: fn => { frame = fn; }
  });
  for (const file of ['knit.js','game.js']) {
    const src = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    vm.runInContext(src, sandbox, {filename: file});
  }
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(typeof frame, 'function');
  const step = (n = 1) => {
    for (let i = 0; i < n; i++) {
      time += 1000 / 60;
      frame(time);
    }
  };
  const key = code => ({code, target: main, preventDefault() {}});
  return {dom, window, document, main, step, key};
}

for (const [width, height] of [[360,735],[430,880],[844,390],[768,1024],[1440,850]]) {
  test('Управление, пауза и смена ориентации ' + width + ' × ' + height, async () => {
    const storage = {};
    const {dom, window, document, main, step, key} = await launch(width, height, storage);
    assert.equal(dom.loading.hidden, true);
    assert.equal(dom.play['aria-label'], 'Играть');
    dom.r.onclick();
    assert.equal(dom.live.textContent, 'Как играть');
    dom.r.onclick();
    dom.l.onclick();
    assert.equal(storage['nyi.sound'], '0');
    dom.play.onclick();
    step(5);
    const touch = {target: main, pointerType: 'touch', isPrimary: true, pointerId: 2, clientX: width / 2};
    main.emit('pointerdown', touch);
    for (let i = 0; i < 40; i++) {
      touch.clientX += width / 100;
      main.emit('pointermove', touch);
      step();
    }
    main.emit('pointerup', touch);
    window.emit('blur');
    assert.equal(dom.live.textContent, 'Пауза');
    window.emit('keydown', key('Space'));
    step();
    assert.equal(dom.live.textContent, 'Игра идёт');
    window.emit('keydown', key('ArrowLeft'));
    step(16);
    window.emit('keyup', key('ArrowLeft'));
    window.emit('keydown', key('Escape'));
    assert.equal(dom.live.textContent, 'Пауза');
    dom.play.onclick();
    main.clientWidth = height;
    main.clientHeight = width;
    window.emit('resize');
    step(40);
    assert.ok(Number(storage['nyi.score']) > 0);
    document.hidden = true;
    document.emit('visibilitychange');
    assert.equal(dom.live.textContent, 'Пауза');
    document.hidden = false;
    dom.back.onclick();
    assert.equal(dom.live.textContent, 'New Year Invaders');
    const second = await launch(width, height, storage);
    assert.equal(second.dom.l['aria-pressed'], 'false');
    assert.equal(second.dom.tip.textContent, 'Рекорд · ' + storage['nyi.score']);
  });
}
