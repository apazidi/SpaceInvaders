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
    // Expose the simulation only inside this isolated test context.
    const hook = 'globalThis.testGame = {get world(){return world},get mode(){return mode},update,beginLevel,hit,hurt,attack};';
    vm.runInContext(file === 'game.js' ? src.replace('function boot(){', hook + 'function boot(){') : src, sandbox, {filename: file});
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
  return {dom, window, document, main, step, key, game: sandbox.testGame};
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
    step(75);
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

function clearPack(game) {
  const w = game.world;
  for (const e of w.enemies) {
    while (e.hp > 0) game.hit(e);
  }
  game.update(1/120);
  assert.ok(w.breakTime > 0);
  assert.equal(w.foes.length + w.shots.length, 0);
  assert.equal(w.warning, null);
  for (let i = 0; w.breakTime > 0 && i < 210; i++) game.update(1/120);
  assert.equal(w.breakTime <= 0, true);
}

test('Восемь уровней, тринадцать волн и победа только после королевы', async () => {
  const {dom, game, step} = await launch(390, 844);
  dom.play.onclick();
  const packs = [1,1,2,1,2,2,3,1];
  for (let i = 0; i < packs.length; i++) {
    const w = game.world;
    w.lives = 2;
    for (let j = 0; j < packs[i]; j++) {
      assert.equal(game.mode, 'play');
      assert.equal(w.wave, i + 1);
      assert.equal(w.pack, j);
      assert.equal(w.lives, 2, 'За промежуточную волну жизнь не добавляется');
      assert.ok(w.enemies.length);
      step(2);
      if (w.wave === 4 || w.wave === 8) {
        assert.equal(w.shape, w.wave === 4 ? 'snowman' : 'queen');
        const boss = w.enemies[0];
        game.hit(boss);
        assert.equal(boss.hp, w.level.hp - 1);
        assert.ok(!boss.dead);
      }
      clearPack(game);
    }
    assert.equal(w.lives, i === 7 ? 2 : 3);
  }
  assert.equal(game.mode, 'won');
  assert.equal(dom.live.textContent, 'Свитер спасён');
  dom.play.onclick();
  assert.equal(game.world.wave, 1);
  assert.equal(game.world.score, 0);
});

test('Шарф поглощает одно попадание, повтор сбрасывает очки текущего уровня', async () => {
  const {dom, game, step} = await launch(1280, 800);
  dom.play.onclick();
  clearPack(game);
  clearPack(game);
  const w = game.world;
  const checkpoint = w.score;
  const armored = w.enemies.find(e => e.hp === 2);
  game.hit(armored);
  assert.ok(!armored.dead);
  game.hit(armored);
  assert.equal(armored.dead, true);
  clearPack(game);
  assert.ok(w.score > checkpoint);
  assert.equal(w.pack, 1);
  w.lives = 1;
  game.hurt();
  step(55);
  assert.equal(game.mode, 'lost');
  assert.equal(dom.play['aria-label'], 'Повторить');
  assert.match(dom.hint.textContent, /Уровень 3 из 8/);
  dom.play.onclick();
  const retry = game.world;
  assert.equal(retry.wave, 3);
  assert.equal(retry.pack, 0);
  assert.equal(retry.score, checkpoint);
  assert.equal(retry.lives, 3);
  assert.equal(retry.boost + retry.shots.length + retry.foes.length, 0);
  dom.r.onclick();
  dom.back.onclick();
  dom.play.onclick();
  assert.equal(game.world.wave, 1);
  assert.equal(game.world.score, 0);
});

test('Снежные залпы обоих боссов оставляют проход и замирают на паузе', async () => {
  const {dom, game, step} = await launch(390, 844);
  dom.play.onclick();
  for (const level of [4,8]) {
    game.beginLevel(level);
    const w = game.world;
    for (let i = 0; i < 4 && !w.warning; i++) game.attack();
    const {lanes, delay} = w.warning;
    assert.equal(lanes.length, level === 4 ? 5 : 6);
    const open = [40,120,200,280,360,440,520,600].filter(x => !lanes.includes(x));
    assert.ok(open.at(-1) - open[0] === (open.length - 1) * 80);
    dom.r.onclick();
    step(65);
    assert.equal(w.warning.delay, delay);
    dom.play.onclick();
    step(46);
    assert.ok(!w.foes.some(f => f.flake));
    step(12);
    assert.equal(w.warning, null);
    assert.equal(w.foes.filter(f => f.flake).length, lanes.length);
  }
});
