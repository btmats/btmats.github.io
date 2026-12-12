/* ============================================================
   btmats · 2026 圣诞限定皮肤全站交互脚本
   包含：昼夜圆形扩散、精准铜线彩灯、飘雪画布、圣诞互动装饰、
         雪人火漆信封（正反双程丝滑 + 纸张音效）、文章目录/进度条、
         全站同心涟漪 + 方案 C 双音效、代码块复制
   ============================================================ */

/* ── 公共工具：Toast + 粒子喷射 + Web Audio 共享上下文 ──── */
(function () {
  var toastEl = document.getElementById('xmasToast');
  var toastTimer = 0;
  var sharedCtx = null;

  window.__xmasToast = function (msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('is-show'); }, 3200);
  };

  window.__xmasAudio = function () {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!sharedCtx) { try { sharedCtx = new AC(); } catch (e) { return null; } }
    if (sharedCtx.state === 'suspended') { try { sharedCtx.resume(); } catch (e) {} }
    return sharedCtx;
  };

  window.__xmasBell = function (freq, dur, vol) {
    var ctx = window.__xmasAudio();
    if (!ctx) return;
    var t = ctx.currentTime;
    var o1 = ctx.createOscillator();
    var o2 = ctx.createOscillator();
    var g = ctx.createGain();
    o1.type = 'sine';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(freq, t);
    o2.frequency.setValueAtTime(freq * 2.01, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol || 0.085, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.42));
    o1.connect(g); o2.connect(g); g.connect(ctx.destination);
    o1.start(t); o2.start(t);
    o1.stop(t + (dur || 0.42) + 0.02); o2.stop(t + (dur || 0.42) + 0.02);
  };

  window.__xmasBurst = function (x, y, symbols, count) {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !x) return;
    for (var i = 0; i < count; i++) {
      var el = document.createElement('span');
      el.className = 'fx-particle';
      el.textContent = symbols[i % symbols.length];
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      var a = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.6;
      var dist = 30 + Math.random() * 40;
      el.style.setProperty('--dx', (Math.cos(a) * dist).toFixed(1) + 'px');
      el.style.setProperty('--dy', (Math.sin(a) * dist - 16).toFixed(1) + 'px');
      el.style.setProperty('--rot', Math.round((Math.random() - 0.5) * 140) + 'deg');
      document.body.appendChild(el);
      window.setTimeout((function (n) { return function () { n.remove(); }; })(el), 860);
    }
  };
})();

/* ── 1 深浅色切换（平安夜松林暗色 ↔ 暖冬奶油亮色，百分比圆形扩散） ── */
(function () {
  var root = document.documentElement;
  var KEY = 'btmats-xmas-theme';
  var META = { light: '#FAF4E8', dark: '#0D1813' };
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function sync(theme) {
    var isDark = theme === 'dark';
    root.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', META[theme]);

    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (btn) {
      btn.setAttribute('aria-label', isDark ? '切换到暖冬亮色' : '切换到平安夜色');
      btn.setAttribute('title', isDark ? '切换到暖冬亮色' : '切换到平安夜色');
      if (btn.classList.contains('xmas-btn')) {
        btn.textContent = isDark ? '☀ 暖冬亮色' : '☾ 平安夜色';
      }
    });
  }

  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  sync(root.getAttribute('data-theme') || (saved === 'light' ? 'light' : 'dark'));

  document.addEventListener('click', function (event) {
    var btn = event.target.closest ? event.target.closest('[data-theme-toggle]') : null;
    if (!btn) return;
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, next); } catch (e) {}

    if (!reduced && typeof document.startViewTransition === 'function') {
      var rect = btn.getBoundingClientRect();
      var vw = window.innerWidth || document.documentElement.clientWidth || 1;
      var vh = window.innerHeight || document.documentElement.clientHeight || 1;
      var x = rect.left + rect.width / 2;
      var y = rect.top + rect.height / 2;
      var xPct = (x / vw * 100).toFixed(3) + '%';
      var yPct = (y / vh * 100).toFixed(3) + '%';
      var maxR = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));
      var rPct = Math.ceil((maxR / (Math.hypot(vw, vh) / Math.SQRT2)) * 100) + '%';
      var tr = document.startViewTransition(function () { sync(next); });
      tr.ready.then(function () {
        root.animate(
          { clipPath: ['circle(0% at ' + xPct + ' ' + yPct + ')', 'circle(' + rPct + ' at ' + xPct + ' ' + yPct + ')'] },
          { duration: 520, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(function () {});
    } else {
      root.classList.add('is-theme-switching');
      sync(next);
      window.setTimeout(function () { root.classList.remove('is-theme-switching'); }, 360);
    }
  });
})();

/* ── 2 顶部精准贴线铜丝彩灯（响应式：桌面 11 颗 / 手机 7 颗） ── */
(function () {
  var host = document.getElementById('fairyStrand');
  if (!host) return;
  var palette = [
    { id: 'gold',  hex: '#F6CF65', glow: '#FFE28A' },
    { id: 'red',   hex: '#E04349', glow: '#FF7075' },
    { id: 'green', hex: '#45B87E', glow: '#75E3AA' },
    { id: 'warm',  hex: '#FFF0C2', glow: '#FFF6D8' }
  ];
  var jingleNotes = [659.25, 659.25, 659.25, 659.25, 659.25, 659.25, 659.25, 783.99, 523.25, 587.33, 659.25];
  var lastW = 0;

  function build() {
    var hostW = Math.max(320, Math.round(host.clientWidth || window.innerWidth));
    if (Math.abs(hostW - lastW) < 24) return;
    lastW = hostW;

    var isMobile = hostW < 640;
    var H = isMobile ? 50 : 58;
    var swags = isMobile ? 2 : 3;
    var count = isMobile ? 7 : 11;
    var swagW = hostW / swags;
    var sag = isMobile ? 16 : 20;

    function wireY(x) {
      var u = (x % swagW) / swagW;
      return 4 + 4 * sag * u * (1 - u);
    }

    var pts = [];
    var samples = Math.max(60, Math.round(hostW / 12));
    for (var s = 0; s <= samples; s++) {
      var sx = (s / samples) * hostW;
      pts.push((s === 0 ? 'M' : 'L') + sx.toFixed(1) + ',' + wireY(sx).toFixed(2));
    }

    var defs = palette.map(function (p) {
      return '<radialGradient id="halo-' + p.id + '" cx="50%" cy="50%" r="50%">' +
        '<stop offset="0%" stop-color="' + p.glow + '" stop-opacity="0.72"/>' +
        '<stop offset="45%" stop-color="' + p.hex + '" stop-opacity="0.22"/>' +
        '<stop offset="100%" stop-color="' + p.hex + '" stop-opacity="0"/>' +
      '</radialGradient>';
    }).join('');

    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + hostW + ' ' + H);
    svg.setAttribute('width', hostW);
    svg.setAttribute('height', H);
    svg.innerHTML =
      '<defs>' + defs + '</defs>' +
      '<path d="' + pts.join(' ') + '" fill="none" stroke="#B68B40" stroke-width="1.6" stroke-linecap="round" opacity="0.82"/>';

    var margin = isMobile ? 28 : 44;
    var span = hostW - margin * 2;

    for (var i = 0; i < count; i++) {
      var bx = margin + (count === 1 ? span / 2 : (i / (count - 1)) * span);
      var by = wireY(bx);
      var pal = palette[i % palette.length];
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'fairy-bulb');
      g.setAttribute('data-xmas-sound', '1');
      g.style.transformOrigin = bx.toFixed(1) + 'px ' + by.toFixed(1) + 'px';
      g.style.setProperty('--d', (i * 0.28) + 's');
      g.innerHTML =
        '<circle cx="' + bx.toFixed(1) + '" cy="' + (by + 13).toFixed(1) + '" r="24" fill="transparent"/>' +
        '<g class="fairy-bulb__inner" style="transform-origin:' + bx.toFixed(1) + 'px ' + by.toFixed(1) + 'px">' +
          '<circle class="bulb-halo" cx="' + bx.toFixed(1) + '" cy="' + (by + 14).toFixed(1) + '" r="18" fill="url(#halo-' + pal.id + ')"/>' +
          '<rect x="' + (bx - 2.6).toFixed(1) + '" y="' + (by - 1).toFixed(1) + '" width="5.2" height="5.5" rx="1.2" fill="#8C6D32"/>' +
          '<ellipse class="bulb-glass" cx="' + bx.toFixed(1) + '" cy="' + (by + 12.5).toFixed(1) + '" rx="5.2" ry="7.6" fill="' + pal.hex + '"/>' +
          '<ellipse class="bulb-glass" cx="' + (bx - 1.6).toFixed(1) + '" cy="' + (by + 10.2).toFixed(1) + '" rx="1.4" ry="2.4" fill="#FFFDF6" opacity="0.72"/>' +
        '</g>';

      (function (node, idx) {
        node.addEventListener('pointerdown', function (ev) {
          ev.stopPropagation();
          node.classList.toggle('is-off');
          node.classList.remove('is-swing');
          void node.offsetWidth;
          node.classList.add('is-swing');
          window.__xmasBell(jingleNotes[idx % jingleNotes.length], 0.44, 0.09);
          window.__xmasBurst(ev.clientX, ev.clientY, ['✦', '·'], 4);
        });
      })(g, i);

      svg.appendChild(g);
    }

    host.innerHTML = '';
    host.appendChild(svg);
  }

  build();
  window.addEventListener('resize', build);
})();

/* ── 3 飘雪画布（微雪 / 大雪 / 关雪，记住选择） ─────────── */
(function () {
  var canvas = document.getElementById('snowCanvas');
  if (!canvas) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var ctx = canvas.getContext('2d');
  var snowBtn = document.getElementById('snowBtn');
  var root = document.documentElement;
  var KEY = 'btmats-xmas-snow';
  var mode = 1;
  try {
    var saved = localStorage.getItem(KEY);
    if (saved === '0' || saved === '1' || saved === '2') mode = Number(saved);
  } catch (e) {}

  var sw = 0, sh = 0, flakes = [];

  function syncBtn() {
    if (snowBtn) snowBtn.textContent = mode === 0 ? '❄ 关雪' : (mode === 1 ? '❄ 微雪' : '❄ 大雪');
  }

  function resize() {
    sw = canvas.width = window.innerWidth;
    sh = canvas.height = window.innerHeight;
  }

  function rebuild() {
    flakes = [];
    var isMob = sw < 640;
    var n = mode === 0 ? 0 : (mode === 1 ? (isMob ? 26 : 46) : (isMob ? 70 : 120));
    for (var i = 0; i < n; i++) {
      flakes.push({
        x: Math.random() * sw,
        y: Math.random() * sh,
        r: 1.3 + Math.random() * 2.2,
        vy: 0.42 + Math.random() * 1.0,
        vx: (Math.random() - 0.5) * 0.45,
        phase: Math.random() * Math.PI * 2,
        a: 0.28 + Math.random() * 0.50
      });
    }
  }

  resize();
  syncBtn();
  rebuild();
  window.addEventListener('resize', function () { resize(); rebuild(); });

  if (snowBtn) {
    snowBtn.addEventListener('click', function () {
      mode = (mode + 1) % 3;
      try { localStorage.setItem(KEY, String(mode)); } catch (e) {}
      syncBtn();
      rebuild();
    });
  }

  function loop() {
    ctx.clearRect(0, 0, sw, sh);
    if (flakes.length) {
      var dark = root.getAttribute('data-theme') === 'dark';
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.phase += 0.015;
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.phase) * 0.32;
        if (f.y > sh + 6) { f.y = -6; f.x = Math.random() * sw; }
        if (f.x > sw + 6) f.x = -6;
        if (f.x < -6) f.x = sw + 6;
        ctx.fillStyle = dark
          ? 'rgba(255, 248, 232, ' + f.a.toFixed(2) + ')'
          : 'rgba(136, 168, 192, ' + (f.a * 0.42).toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    window.requestAnimationFrame(loop);
  }
  window.requestAnimationFrame(loop);
})();

/* ── 4 圣诞全套可点击互动装饰（帽、花环、八音盒、日历、树、袜、拉炮、热饮） ── */
(function () {
  /* 4.1 圣诞帽 */
  var santaHatBtn = document.getElementById('santaHatBtn');
  if (santaHatBtn) {
    santaHatBtn.setAttribute('data-xmas-sound', '1');
    santaHatBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      santaHatBtn.classList.remove('is-hop');
      void santaHatBtn.offsetWidth;
      santaHatBtn.classList.add('is-hop');
      window.__xmasBell(987.77, 0.35, 0.08);
      window.__xmasBurst(ev.clientX, ev.clientY, ['❄', '✦', '❄'], 6);
      window.__xmasToast('🎅 圣诞帽已戴稳！祝你岁末平安喜乐');
    });
  }

  /* 4.2 冬青圣诞花环 */
  var wreathBtn = document.getElementById('wreathBtn');
  if (wreathBtn) {
    wreathBtn.setAttribute('data-xmas-sound', '1');
    var tips = [
      '冬青圣诞花环：常青枝叶象征「无始无终的祝福」✦',
      '槲寄生（Mistletoe）挂在门框下，寓意爱与和平 ✦',
      '19 世纪狄更斯《圣诞颂歌》奠定了现代圣诞的温暖内核 ✦'
    ];
    var ti = 0;
    wreathBtn.addEventListener('click', function (ev) {
      wreathBtn.classList.remove('is-swing');
      void wreathBtn.offsetWidth;
      wreathBtn.classList.add('is-swing');
      window.__xmasBell(783.99, 0.4, 0.08);
      window.__xmasBurst(ev.clientX, ev.clientY, ['🌿', '✦', '🔴'], 5);
      window.__xmasToast(tips[ti++ % tips.length]);
    });
  }

  /* 4.3 八音盒圣诞颂歌 */
  var musicBtn = document.getElementById('musicBtn');
  if (musicBtn) {
    var playing = false, mTimer = 0, nIdx = 0;
    var melody = [
      [659.25, 260], [659.25, 260], [659.25, 520],
      [659.25, 260], [659.25, 260], [659.25, 520],
      [659.25, 260], [783.99, 260], [523.25, 360], [587.33, 180], [659.25, 760],
      [698.46, 260], [698.46, 260], [698.46, 360], [698.46, 180],
      [698.46, 260], [659.25, 260], [659.25, 260], [659.25, 260],
      [659.25, 260], [587.33, 260], [587.33, 260], [659.25, 260], [587.33, 520], [783.99, 520]
    ];
    function step() {
      if (!playing) return;
      var p = melody[nIdx++ % melody.length];
      window.__xmasBell(p[0], 0.55, 0.06);
      mTimer = window.setTimeout(step, p[1]);
    }
    musicBtn.setAttribute('data-xmas-sound', '1');
    musicBtn.addEventListener('click', function () {
      playing = !playing;
      musicBtn.classList.toggle('is-on', playing);
      musicBtn.textContent = playing ? '♫ 播放中' : '♫ 八音盒';
      window.clearTimeout(mTimer);
      if (playing) {
        nIdx = 0;
        step();
        window.__xmasToast('♫ 圣诞八音盒已开启：《Jingle Bells》');
      }
    });
  }

  /* 4.4 圣诞倒计时 */
  var cd = document.getElementById('countdownBadge');
  if (cd) {
    var now = new Date();
    var target = new Date(now.getFullYear(), 11, 25);
    if (now > target) target = new Date(now.getFullYear() + 1, 11, 25);
    var days = Math.ceil((target - now) / 86400000);
    cd.textContent = days === 0 ? '🎄 今天就是圣诞节！Merry Christmas' : '距离圣诞节还有 ' + days + ' 天';
  }

  /* 4.5 降临节日历 6 格 3D 小门 */
  var adventGrid = document.getElementById('adventGrid');
  var adventCountEl = document.getElementById('adventCount');
  if (adventGrid) {
    var adventData = [
      { day: '20', icon: '🍷', title: '热红酒', msg: '12月20日：肉桂、八角、丁香与橙片慢煮一锅暖冬热红酒。' },
      { day: '21', icon: '🍪', title: '姜饼人', msg: '12月21日：烤一盘香脆姜饼人，再配一根红白拐杖糖！' },
      { day: '22', icon: '🍎', title: '平安果', msg: '12月22日：用玻璃纸包一颗红苹果，祝你平平安安。' },
      { day: '23', icon: '📮', title: '北极圈', msg: '12月23日：芬兰罗瓦涅米圣诞老人邮局寄来一枚北极圈邮戳！' },
      { day: '24', icon: '🕯️', title: '平安夜', msg: '12月24日 平安夜：听一曲《Silent Night》，挂好床头长筒袜。' },
      { day: '25', icon: '🎁', title: '圣诞日', msg: '12月25日 圣诞快乐！愿你在寒冷漫长的冬季里始终拥有暖光。' }
    ];
    var opened = 0;
    adventData.forEach(function (item, idx) {
      var cell = document.createElement('div');
      cell.className = 'advent-cell';
      cell.setAttribute('role', 'button');
      cell.setAttribute('tabindex', '0');
      cell.setAttribute('data-xmas-sound', '1');
      cell.innerHTML =
        '<div class="advent-inside">' + item.icon + '<span>' + item.title + '</span></div>' +
        '<div class="advent-door"><b>' + item.day + '</b><small>DEC</small></div>';
      function toggle(ev) {
        var was = cell.classList.contains('is-open');
        cell.classList.toggle('is-open');
        if (!was) {
          opened++;
          window.__xmasBell(523.25 + idx * 65, 0.45, 0.085);
          if (ev && ev.clientX) window.__xmasBurst(ev.clientX, ev.clientY, [item.icon, '✦', '✨'], 6);
          window.__xmasToast(item.msg);
        } else {
          opened--;
        }
        if (adventCountEl) adventCountEl.textContent = '已开启 ' + opened + ' / ' + adventData.length;
      }
      cell.addEventListener('click', toggle);
      cell.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(ev); }
      });
      adventGrid.appendChild(cell);
    });
  }

  /* 4.6 迷你诺贝尔松圣诞树 + 圣尼古拉斯圣诞袜 */
  var treeStar = document.getElementById('treeStar');
  var treeLights = document.getElementById('treeLights');
  var treeBody = document.getElementById('treeBody');
  var ornLayer = document.getElementById('ornamentLayer');
  var ornCountEl = document.getElementById('ornCount');
  if (treeStar && treeLights && treeBody && ornLayer) {
    treeStar.setAttribute('data-xmas-sound', '1');
    treeBody.setAttribute('data-xmas-sound', '1');
    var spots = [
      { x: 90, y: 60, c: '#E53935' }, { x: 74, y: 92, c: '#F4CE6A' },
      { x: 108, y: 94, c: '#FFF5E1' }, { x: 58, y: 126, c: '#E53935' },
      { x: 90, y: 118, c: '#F4CE6A' }, { x: 122, y: 130, c: '#E53935' },
      { x: 68, y: 158, c: '#FFF5E1' }, { x: 112, y: 156, c: '#F4CE6A' }
    ];
    var oIdx = 0;

    function toggleStar(ev) {
      if (ev) ev.stopPropagation();
      var lit = treeStar.classList.toggle('is-lit');
      treeLights.classList.toggle('is-off', !lit);
      window.__xmasBell(lit ? 1046.5 : 523.25, 0.5, 0.09);
      if (ev && ev.clientX) window.__xmasBurst(ev.clientX, ev.clientY, ['✦', '★', '✨'], 7);
      window.__xmasToast(lit ? '★ 伯利恒之星已点亮，诺贝尔松暖光开启！' : '☆ 树灯已轻掩，进入安静夜读模式');
    }
    treeStar.addEventListener('click', toggleStar);
    treeStar.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggleStar(ev); }
    });

    treeBody.addEventListener('click', function (ev) {
      if (oIdx >= spots.length) {
        ornLayer.innerHTML = '';
        oIdx = 0;
        if (ornCountEl) ornCountEl.textContent = '0 / 8';
        window.__xmasBell(587.33, 0.3, 0.07);
        window.__xmasToast('🎄 装饰球已清空，可以重新装饰你的圣诞树！');
        return;
      }
      var sp = spots[oIdx++];
      var c = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      c.setAttribute('class', 'tree-ornament');
      c.innerHTML =
        '<circle cx="' + sp.x + '" cy="' + sp.y + '" r="6" fill="' + sp.c + '" stroke="#FFF3D6" stroke-width="1"/>' +
        '<circle cx="' + (sp.x - 1.8) + '" cy="' + (sp.y - 1.8) + '" r="1.6" fill="#FFF" opacity="0.7"/>';
      ornLayer.appendChild(c);
      if (ornCountEl) ornCountEl.textContent = oIdx + ' / ' + spots.length;
      window.__xmasBell(587.33 + oIdx * 55, 0.35, 0.08);
      window.__xmasBurst(ev.clientX, ev.clientY, ['✦', '🎄'], 4);
      if (oIdx === spots.length) window.__xmasToast('🎄 诺贝尔松圣诞树已装扮完成！再点一次可重新装扮');
    });
  }

  var stockingBtn = document.getElementById('stockingBtn');
  var coinCountEl = document.getElementById('coinCount');
  if (stockingBtn) {
    stockingBtn.setAttribute('data-xmas-sound', '1');
    var coins = 0;
    stockingBtn.addEventListener('click', function (ev) {
      stockingBtn.classList.remove('is-shake');
      void stockingBtn.offsetWidth;
      stockingBtn.classList.add('is-shake');
      coins += 3;
      if (coinCountEl) coinCountEl.textContent = String(coins);
      window.__xmasBell(1318.5, 0.22, 0.08);
      window.setTimeout(function () { window.__xmasBell(1760, 0.28, 0.07); }, 65);
      window.__xmasBurst(ev.clientX, ev.clientY, ['🪙', '✦', '🪙'], 6);
      window.__xmasToast('🧦 叮当！圣尼古拉斯往壁炉长筒袜里投下了 3 枚金币（共 ' + coins + ' 枚）');
    });
  }

  /* 4.7 英式圣诞拉炮 */
  var crackerBtn = document.getElementById('crackerBtn');
  var crackerNote = document.getElementById('crackerNote');
  if (crackerBtn) {
    crackerBtn.setAttribute('data-xmas-sound', '1');
    var jokes = [
      '👑 掉出纸皇冠！冷笑话：为什么圣诞树不擅长编织？因为它总是掉针（松针）！',
      '👑 掉出纸皇冠！冷笑话：雪人最爱吃什么早餐？当然是「雪花片」（Frosted Flakes）！',
      '👑 掉出纸皇冠！冷笑话：程序员的圣诞树有什么特点？它永远是一棵平衡二叉树！',
      '👑 掉出纸皇冠！冷笑话：圣诞老人最怕什么？「幽闭烟囱恐惧症」（Claustrophobia）！',
      '👑 掉出纸皇冠！冷笑话：为什么驯鹿鲁道夫的成绩单总拿红勾？因为它的红鼻子太显眼了！'
    ];
    var jIdx = 0;
    crackerBtn.addEventListener('click', function (ev) {
      if (crackerBtn.classList.contains('is-popped')) {
        crackerBtn.classList.remove('is-popped');
        if (crackerNote) crackerNote.textContent = '已装填好一根新的圣诞拉炮，再点一下拉开！';
        return;
      }
      crackerBtn.classList.add('is-popped');
      var ctx = window.__xmasAudio();
      if (ctx) {
        var t = ctx.currentTime;
        var len = Math.floor(ctx.sampleRate * 0.14);
        var buf = ctx.createBuffer(1, len, ctx.sampleRate);
        var d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.02));
        var src = ctx.createBufferSource();
        src.buffer = buf;
        var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800;
        var g = ctx.createGain(); g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        src.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start(t);
      }
      window.__xmasBell(880, 0.28, 0.06);
      window.__xmasBurst(ev.clientX, ev.clientY, ['👑', '✦', '🎉', '❄', '★'], 10);
      if (crackerNote) crackerNote.textContent = jokes[jIdx++ % jokes.length];
      window.__xmasToast('啪！圣诞拉炮已拉响 👑');
    });
  }

  /* 4.8 冬日热饮 & 平安果 */
  var drinkBtn = document.getElementById('drinkBtn');
  if (drinkBtn) {
    drinkBtn.setAttribute('data-xmas-sound', '1');
    var drinks = [
      { name: '热红酒', sub: '肉桂 · 八角 · 橙片', msg: '🍷 热红酒（Glühwein）：肉桂与橙片在红酒里缓缓升温，微醺驱寒。' },
      { name: '肉桂热可可', sub: '搭配烤棉花糖', msg: '☕ 肉桂热可可：漂浮着两颗微焦烤棉花糖，冬日幸福感拉满。' },
      { name: '传统蛋奶酒', sub: 'Eggnog · 肉豆蔻', msg: '🥛 圣诞蛋奶酒（Eggnog）：绵密奶香撒上一点现磨肉豆蔻。' }
    ];
    var dIdx = 0;
    drinkBtn.addEventListener('click', function (ev) {
      dIdx = (dIdx + 1) % drinks.length;
      var d = drinks[dIdx];
      var dn = document.getElementById('drinkName');
      var ds = document.getElementById('drinkSub');
      if (dn) dn.textContent = d.name;
      if (ds) ds.textContent = d.sub;
      window.__xmasBell(698.46, 0.32, 0.075);
      window.__xmasBurst(ev.clientX, ev.clientY, ['✨', '☕', '✦'], 5);
      window.__xmasToast(d.msg);
    });
  }

  var appleBtn = document.getElementById('appleBtn');
  if (appleBtn) {
    appleBtn.setAttribute('data-xmas-sound', '1');
    appleBtn.addEventListener('click', function (ev) {
      window.__xmasBell(880, 0.38, 0.08);
      window.__xmasBurst(ev.clientX, ev.clientY, ['🍎', '✦', '❤️'], 6);
      window.__xmasToast('🍎 平安夜赠你一颗红苹果：愿你岁末平安喜乐，代码永无 Bug！');
    });
  }
})();

/* ── 5 滚动显现 + 阅读进度条 + 回到顶部 + 目录游标 ────────── */
(function () {
  if ('IntersectionObserver' in window && document.documentElement.classList.contains('js-reveal')) {
    var listTargets = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (listTargets.length) {
      var listObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          var siblings = el.parentNode ? el.parentNode.children : [];
          var index = Array.prototype.indexOf.call(siblings, el);
          var step = index > 0 ? Math.min(index, 8) : 0;
          el.style.setProperty('--reveal-delay', (step * 65) + 'ms');
          el.classList.add('is-in');
          listObs.unobserve(el);
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
      listTargets.forEach(function (el) { listObs.observe(el); });
    }

    var proseTargets = Array.prototype.slice.call(
      document.querySelectorAll('.prose h2, .prose blockquote, .prose .note, .prose .redact-block, .article__end')
    );
    if (proseTargets.length) {
      var fold = window.innerHeight * 0.92;
      var below = [];
      proseTargets.forEach(function (el) {
        if (el.getBoundingClientRect().top > fold) {
          if (!el.classList.contains('article__end')) el.setAttribute('data-prose-reveal', '');
          below.push(el);
        } else {
          el.classList.add('is-in');
        }
      });
      if (below.length) {
        var proseObs = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-in');
            proseObs.unobserve(entry.target);
          });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
        below.forEach(function (el) { proseObs.observe(el); });
      }
    }
  }

  var bar = document.querySelector('.progress__bar');
  var toTop = document.querySelector('[data-to-top]');
  var toc = document.querySelector('.toc');
  var tocIndicator = document.querySelector('.toc__indicator');
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('[data-toc-link]'));
  var headings = tocLinks.map(function (a) { return document.getElementById(a.getAttribute('data-toc-link')); }).filter(Boolean);
  if (!bar && !toTop && !headings.length) return;

  var ticking = false;
  function update() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset || 0;
    if (bar) {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0).toFixed(4) + ')';
    }
    if (toTop) {
      if (y > 360) toTop.classList.add('is-visible');
      else toTop.classList.remove('is-visible');
    }
    if (headings.length) {
      var activeId = headings[0].id;
      for (var i = 0; i < headings.length; i++) {
        if (headings[i].getBoundingClientRect().top <= 145) activeId = headings[i].id;
        else break;
      }
      var activeLink = null;
      tocLinks.forEach(function (a) {
        if (a.getAttribute('data-toc-link') === activeId) { a.classList.add('is-active'); activeLink = a; }
        else a.classList.remove('is-active');
      });
      if (activeLink && toc && tocIndicator) {
        var top = activeLink.getBoundingClientRect().top - toc.getBoundingClientRect().top + toc.scrollTop;
        tocIndicator.style.transform = 'translateY(' + Math.round(top) + 'px)';
        tocIndicator.style.height = Math.round(activeLink.getBoundingClientRect().height) + 'px';
        tocIndicator.classList.add('is-ready');
      }
    }
  }
  function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
})();

/* ── 6 全站桌面端暖金柔光跟随 ────────────────────────────── */
(function () {
  var body = document.body;
  if (!body) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.matchMedia && !window.matchMedia('(pointer: fine)').matches) return;
  var raf = 0, mx = 0, my = 0;
  window.addEventListener('pointermove', function (ev) {
    mx = ev.clientX; my = ev.clientY;
    if (!body.classList.contains('has-pointer')) body.classList.add('has-pointer');
    if (raf) return;
    raf = window.requestAnimationFrame(function () {
      raf = 0;
      body.style.setProperty('--mx', mx + 'px');
      body.style.setProperty('--my', my + 'px');
    });
  }, { passive: true });
  document.addEventListener('pointerleave', function () { body.classList.remove('has-pointer'); });
})();

/* ── 7 圣诞信封封面页：惯性 3D 跟随 + 纸张音效 + 双向丝滑拆合 + 无缝进站 ── */
(function () {
  var shell = document.querySelector('.env-shell');
  var stage = document.getElementById('envStage');
  var scene = document.getElementById('envScene');
  var sealBtn = document.getElementById('envSealBtn');
  var enterBtn = document.getElementById('envEnterBtn');
  var replayBtn = document.getElementById('envReplayBtn');
  var fade = document.getElementById('envFade');
  if (!stage || !scene || !sealBtn) return;

  sealBtn.setAttribute('data-xmas-sound', '1');
  if (replayBtn) replayBtn.setAttribute('data-xmas-sound', '1');
  if (enterBtn) enterBtn.setAttribute('data-xmas-sound', '1');

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var opened = false, entering = false, timers = [], resetTilt = null;

  function makeNoise(ctx, sec) {
    var len = Math.floor(ctx.sampleRate * sec);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      last = (last + 0.08 * w) / 1.08;
      data[i] = w * 0.55 + last * 1.4;
    }
    return buf;
  }

  function playWaxPop() {
    var ctx = window.__xmasAudio();
    if (!ctx) return;
    var t = ctx.currentTime;
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(75, t + 0.055);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    osc.connect(g); g.connect(ctx.destination); osc.start(t); osc.stop(t + 0.065);
    window.__xmasBell(783.99, 0.36, 0.055);
  }

  function playPaperRustle(delaySec, duration, fStart, fPeak, fEnd, vol) {
    var ctx = window.__xmasAudio();
    if (!ctx) return;
    var t = ctx.currentTime + (delaySec || 0);
    var src = ctx.createBufferSource();
    src.buffer = makeNoise(ctx, duration + 0.05);
    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(fStart, t);
    bp.frequency.exponentialRampToValueAtTime(fPeak, t + duration * 0.45);
    bp.frequency.exponentialRampToValueAtTime(fEnd, t + duration);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + duration * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(bp); bp.connect(g); g.connect(ctx.destination);
    src.start(t); src.stop(t + duration + 0.02);
  }

  if (!reduced) {
    var target = { rx: 0, ry: 0, tx: 0, ty: 0, sx: 0, sy: 0 };
    var cur = { rx: 0, ry: 0, tx: 0, ty: 0, sx: 0, sy: 0 };
    var rafId = 0;
    function tick() {
      rafId = 0;
      var e = 0.11;
      cur.rx += (target.rx - cur.rx) * e; cur.ry += (target.ry - cur.ry) * e;
      cur.tx += (target.tx - cur.tx) * e; cur.ty += (target.ty - cur.ty) * e;
      cur.sx += (target.sx - cur.sx) * e; cur.sy += (target.sy - cur.sy) * e;
      scene.style.setProperty('--rx', cur.rx.toFixed(2) + 'deg');
      scene.style.setProperty('--ry', cur.ry.toFixed(2) + 'deg');
      scene.style.setProperty('--tx', cur.tx.toFixed(2) + 'px');
      scene.style.setProperty('--ty', cur.ty.toFixed(2) + 'px');
      scene.style.setProperty('--sx', cur.sx.toFixed(2) + 'px');
      scene.style.setProperty('--sy', cur.sy.toFixed(2) + 'px');
      if (Math.abs(target.rx - cur.rx) > 0.02 || Math.abs(target.ry - cur.ry) > 0.02 || Math.abs(target.tx - cur.tx) > 0.05) {
        rafId = window.requestAnimationFrame(tick);
      }
    }
    function kick() { if (!rafId) rafId = window.requestAnimationFrame(tick); }
    resetTilt = function () { target.rx = target.ry = target.tx = target.ty = target.sx = target.sy = 0; kick(); };
    window.addEventListener('pointermove', function (ev) {
      if (opened) return;
      var nx = (ev.clientX / (window.innerWidth || 1) - 0.5) * 2;
      var ny = (ev.clientY / (window.innerHeight || 1) - 0.5) * 2;
      target.rx = -ny * 7.5; target.ry = nx * 9.5;
      target.tx = nx * 12; target.ty = ny * 9;
      target.sx = -nx * 14; target.sy = -ny * 10;
      kick();
    }, { passive: true });
    document.addEventListener('pointerleave', resetTilt);
  }

  function later(fn, ms) { timers.push(window.setTimeout(fn, ms)); }
  function clearTimers() { while (timers.length) window.clearTimeout(timers.pop()); }

  window.addEventListener('pageshow', function (ev) {
    if (!ev.persisted) return;
    clearTimers(); opened = false; entering = false;
    stage.classList.remove('is-cracking', 'is-flap-open', 'is-flap-behind', 'is-letter-pull', 'is-letter-front', 'is-letter-lift');
    if (shell) shell.classList.remove('is-entering');
    if (fade) fade.classList.remove('is-active');
    if (replayBtn) replayBtn.classList.add('is-hidden');
  });

  sealBtn.addEventListener('click', function (ev) {
    if (reduced || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    ev.preventDefault();
    if (opened) return;
    opened = true;
    clearTimers();
    if (resetTilt) resetTilt();
    playWaxPop();
    playPaperRustle(0.16, 0.46, 850, 2300, 1100, 0.13);
    playPaperRustle(0.58, 0.42, 1300, 2700, 1500, 0.085);
    window.__xmasBurst(ev.clientX, ev.clientY, ['❄', '✦', '★'], 8);

    stage.classList.add('is-cracking');
    later(function () { stage.classList.add('is-flap-open'); }, 160);
    later(function () { stage.classList.add('is-flap-behind'); }, 470);
    later(function () { stage.classList.add('is-letter-pull'); }, 560);
    later(function () {
      stage.classList.add('is-letter-front');
      if (replayBtn) replayBtn.classList.remove('is-hidden');
    }, 1080);
  });

  if (replayBtn) {
    replayBtn.addEventListener('click', function () {
      if (entering) return;
      clearTimers(); opened = false;
      replayBtn.classList.add('is-hidden');
      playPaperRustle(0.02, 0.34, 1500, 2200, 1300, 0.075);
      playPaperRustle(0.48, 0.44, 2100, 1250, 780, 0.09);
      playPaperRustle(0.98, 0.42, 1650, 980, 620, 0.11);
      stage.classList.add('is-letter-lift');
      later(function () { stage.classList.remove('is-letter-front', 'is-letter-lift', 'is-letter-pull'); }, 480);
      later(function () { stage.classList.remove('is-flap-open'); }, 980);
      later(function () { stage.classList.remove('is-flap-behind'); }, 1290);
      later(function () { stage.classList.remove('is-cracking'); }, 1560);
    });
  }

  if (enterBtn) {
    enterBtn.addEventListener('click', function (ev) {
      if (reduced || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      ev.preventDefault();
      if (entering) return;
      entering = true;
      var dest = enterBtn.getAttribute('href') || '/blog/';
      playPaperRustle(0, 0.28, 1100, 2400, 1600, 0.10);
      try { sessionStorage.setItem('btmats-from-envelope', '1'); } catch (e) {}
      if (shell) shell.classList.add('is-entering');
      window.setTimeout(function () { if (fade) fade.classList.add('is-active'); }, 150);
      window.setTimeout(function () { window.location.href = dest; }, 580);
    });
  }
})();

/* ── 8 全站紧凑同心涟漪 + 方案 C 双音效（自动跳过自带圣诞铃音的机关） ── */
(function () {
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var INTERACTIVE_SEL = 'a, button, input, label, select, textarea, summary, [role="button"], [tabindex]:not([tabindex="-1"])';

  function playBlankTap() {
    var ctx = window.__xmasAudio();
    if (!ctx) return;
    var t = ctx.currentTime;
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(72, t + 0.048);
    g.gain.setValueAtTime(0.07, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.052);
    osc.connect(g); g.connect(ctx.destination); osc.start(t); osc.stop(t + 0.056);
  }

  function playWaterDrop() {
    var ctx = window.__xmasAudio();
    if (!ctx) return;
    var t = ctx.currentTime;
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.exponentialRampToValueAtTime(1120, t + 0.068);
    g.gain.setValueAtTime(0.085, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    osc.connect(g); g.connect(ctx.destination); osc.start(t); osc.stop(t + 0.09);
  }

  document.addEventListener('pointerdown', function (ev) {
    if (ev.button !== 0 || reduced) return;
    var hit = ev.target && ev.target.closest ? ev.target.closest(INTERACTIVE_SEL) : null;
    var interactive = Boolean(hit);
    var el = document.createElement('span');
    el.className = 'click-fx ' + (interactive ? 'click-fx--active' : 'click-fx--blank');
    el.style.left = ev.clientX + 'px';
    el.style.top = ev.clientY + 'px';
    el.innerHTML = interactive
      ? '<span class="click-fx__ring"></span><span class="click-fx__ring2"></span><span class="click-fx__ring3"></span>'
      : '<span class="click-fx__ring"></span><span class="click-fx__ring2"></span>';
    document.body.appendChild(el);
    window.setTimeout(function () { el.remove(); }, 600);

    if (ev.target && ev.target.closest && ev.target.closest('[data-xmas-sound]')) return;
    if (interactive) playWaterDrop();
    else playBlankTap();
  }, true);
})();

/* ── 9 代码块一键复制 ────────────────────────────────────── */
(function () {
  if (!navigator.clipboard || !navigator.clipboard.writeText) return;
  Array.prototype.slice.call(document.querySelectorAll('.prose figure.highlight, .prose > pre')).forEach(function (block) {
    var wrap = document.createElement('div');
    wrap.className = 'code-wrap';
    block.parentNode.insertBefore(wrap, block);
    wrap.appendChild(block);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-copy';
    btn.textContent = '复制';
    wrap.appendChild(btn);
    btn.addEventListener('click', function () {
      var codeEl = block.querySelector('.code pre') || block.querySelector('code') || block;
      navigator.clipboard.writeText(codeEl.innerText || codeEl.textContent || '').then(function () {
        btn.textContent = '已复制'; btn.classList.add('is-done');
        window.setTimeout(function () { btn.textContent = '复制'; btn.classList.remove('is-done'); }, 1600);
      }).catch(function () {});
    });
  });
})();
