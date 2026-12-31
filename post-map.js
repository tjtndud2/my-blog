// 홈 '배움 지도': 글 한 편이 점 하나, 같은 주제의 글은 주제 이름 둘레에 모인다.
// 주제끼리는 (1) 한쪽 태그에 다른 쪽 주제 이름이 있거나 (2) 같은 태그가 두 개 이상일 때 선으로 잇는다.
//
// createPostMap(canvas, posts, { onSelect })
//   posts: [{ topic, title, date, href, tags, project }]  날짜 오래된 순
//   onSelect(selection): 누른 글이나 주제 (없으면 null)
(function () {
  const COLOR = { bg: '#17191c', text: '#ffffff', post: '#c9cdd3', project: '#facc15', hot: '#8ab4ff', line: '#5f6670' };
  const PLAY_MS = 9000, POP_MS = 450;
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9가-힣]/g, '');

  function buildHubs(posts) {
    const hubs = new Map();
    posts.forEach((p, i) => {
      if (!hubs.has(p.topic)) hubs.set(p.topic, { name: p.topic, project: p.project, posts: [], tags: new Set(), links: new Set() });
      const h = hubs.get(p.topic);
      h.posts.push({ ...p, i });
      p.tags.forEach(t => h.tags.add(norm(t)));
    });
    const list = [...hubs.values()], edges = [];
    list.forEach((a, i) => list.slice(i + 1).forEach(b => {
      const named = a.tags.has(norm(b.name)) || b.tags.has(norm(a.name));
      if (!named && [...a.tags].filter(t => b.tags.has(t)).length < 2) return;
      edges.push([a, b]); a.links.add(b); b.links.add(a);
    }));
    return { list, edges };
  }

  // 두 주제를 잇는 곡선의 제어점
  const bend = (a, b) => [(a.x + b.x) / 2 + (b.y - a.y) * .12, (a.y + b.y) / 2 - (b.x - a.x) * .12];

  // 주제 위치: 칸을 나눠 배운 순서대로 놓은 뒤(넓으면 왼쪽→오른쪽, 좁으면 위→아래),
  // 이어진 주제는 가깝고 선이 다른 주제를 지나지 않도록 자리를 서로 바꿔 본다.
  // 정해진 순서로만 섞으므로 늘 같은 모양이 나온다.
  function layout(list, edges, W, H) {
    const wide = W >= 560, cols = wide ? Math.max(3, Math.floor(W / 135)) : 3, rows = Math.ceil(list.length / cols);
    const cw = W / cols, rh = H / (rows + .4), slots = [];
    for (let k = 0; k < cols * rows; k++) {
      const c = wide ? Math.floor(k / rows) : k % cols, r = wide ? k % rows : Math.floor(k / cols);
      slots.push({ x: (c + .5) * cw, y: (r + .5 + (c % 2 ? .4 : 0)) * rh, step: wide ? c : r });
    }
    const home = list.map((h, i) => slots[i].step);
    const place = (at) => at.forEach((h, k) => { if (h) { h.x = Math.max(h.hw, Math.min(W - h.hw, slots[k].x)); h.y = slots[k].y; h.step = slots[k].step; } });
    const cost = () => {
      let c = 0;
      list.forEach((h, i) => { c += Math.abs(h.step - home[i]) * 45; });
      edges.forEach(([a, b]) => {
        c += Math.hypot(a.x - b.x, a.y - b.y);
        const [mx, my] = bend(a, b);
        list.forEach(h => {
          if (h === a || h === b) return;
          for (let s = 1; s < 12; s++) {
            const t = s / 12, u = 1 - t;
            const x = u * u * a.x + 2 * u * t * mx + t * t * b.x, y = u * u * a.y + 2 * u * t * my + t * t * b.y;
            if (((x - h.x) / (h.rx + 8)) ** 2 + ((y - h.y) / (h.ry + 8)) ** 2 < 1) { c += 400; break; }
          }
        });
      });
      return c;
    };
    let best = null, bestCost = Infinity, seed = 7;
    const rand = (n) => (seed = (seed * 16807) % 2147483647) % n;
    for (let run = 0; run < 6; run++) {
      const at = slots.map((_, k) => list[k] || null);
      const swap = (i, j) => { const h = at[i]; at[i] = at[j]; at[j] = h; };
      for (let k = 0; k < run * 4; k++) swap(rand(at.length), rand(at.length));
      place(at);
      let now = cost(), better = true;
      while (better) {
        better = false;
        for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
          if (!at[i] && !at[j]) continue;
          swap(i, j); place(at);
          const c = cost();
          if (c < now - .01) { now = c; better = true; } else swap(i, j);
        }
      }
      if (now < bestCost) { bestCost = now; best = [...at]; }
    }
    place(best);
  }

  window.createPostMap = function (canvas, posts, { onSelect }) {
    const ctx = canvas.getContext('2d');
    const { list, edges } = buildHubs(posts);
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const family = getComputedStyle(document.body).fontFamily;
    const born = posts.map(() => -1e9);            // 점이 나타난 시각 (톡 튀어나오는 효과용)
    let W = 0, H = 0, size = 13, shown = posts.length, playFrom = null;
    let hover = null, selected = null, raf = 0, visible = false, autoPlayed = false;

    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || (w === W && h === H)) return;
      W = w; H = h; size = W < 560 ? 11 : 14;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `700 ${size}px ${family}`;
      const small = W < 560;
      list.forEach(b => {
        b.tw = ctx.measureText(b.name).width;
        b.rx = b.tw / 2 + (small ? 9 : 16); b.ry = small ? 15 : 24;
        b.hw = b.rx + 8;
      });
      layout(list, edges, W, H);
      list.forEach(b => b.posts.forEach((p, k) => {
        const a = -Math.PI / 2 + (k + (b.posts.length === 1 ? 0 : .5)) * 2 * Math.PI / b.posts.length;
        p.x = b.x + Math.cos(a) * b.rx; p.y = b.y + Math.sin(a) * b.ry; p.r = small ? 3.2 : 4.5;
      }));
      draw(performance.now());
    }

    const hubShown = (h) => h.posts[0].i < shown;
    // 고른 것(없으면 가리킨 것)의 주제와 이어진 주제만 밝게 둔다
    const focusHub = () => { const f = hover || selected; return f && f.hub; };

    function draw(now) {
      ctx.clearRect(0, 0, W, H);
      const f = focusHub(), active = hover || selected;
      const near = (h) => !f || h === f || f.links.has(h);
      ctx.lineWidth = 1.2;
      edges.forEach(([a, b]) => {
        if (!hubShown(a) || !hubShown(b)) return;
        const on = f && (a === f || b === f);
        ctx.strokeStyle = on ? COLOR.hot : COLOR.line;
        ctx.globalAlpha = on ? .9 : f ? .2 : .7;
        const [mx, my] = bend(a, b);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke();
      });
      list.forEach(h => {
        if (!hubShown(h)) return;
        // 이름 뒤로 지나가는 선을 가린다
        ctx.globalAlpha = 1; ctx.fillStyle = COLOR.bg;
        ctx.beginPath(); ctx.ellipse(h.x, h.y, h.rx, h.ry, 0, 0, 7); ctx.fill();
        ctx.globalAlpha = near(h) ? 1 : .3;
        ctx.font = `700 ${size}px ${family}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = h === f ? COLOR.hot : COLOR.text;
        ctx.fillText(h.name, h.x, h.y);
        h.posts.forEach(p => {
          if (p.i >= shown) return;
          const age = Math.min(1, (now - born[p.i]) / POP_MS);
          const pop = age < 1 ? 1 + Math.sin(age * Math.PI) * 1.4 : 1;
          const on = active && active.post === p;
          ctx.fillStyle = on || age < 1 ? COLOR.hot : h.project ? COLOR.project : COLOR.post;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * pop * (on ? 1.6 : 1), 0, 7); ctx.fill();
        });
      });
      ctx.globalAlpha = 1;
      if (hover && hover.post) tooltip(hover.post);
    }

    function tooltip(p) {
      ctx.font = `600 13px ${family}`;
      let t = p.title;
      const max = Math.min(W - 40, 340);
      while (ctx.measureText(t).width > max) t = t.slice(0, -2).trimEnd() + '…';
      const w = ctx.measureText(t).width + 20, x = Math.max(6, Math.min(W - w - 6, p.x - w / 2)), y = p.y > 46 ? p.y - 42 : p.y + 12;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(x, y, w, 30, 8); ctx.fill();
      ctx.fillStyle = COLOR.bg; ctx.textAlign = 'left'; ctx.fillText(t, x + 10, y + 15.5);
    }

    function show(n) {
      const now = performance.now();
      for (let i = shown; i < n; i++) born[i] = now;
      shown = n;
      if (selected && (selected.post ? selected.post.i >= n : !hubShown(selected.hub))) select(null);
    }

    function frame(now) {
      raf = 0;
      if (playFrom !== null && visible) {
        const n = Math.min(posts.length, Math.floor((now - playFrom) / PLAY_MS * posts.length) + 1);
        if (n >= posts.length) playFrom = null;
        if (n !== shown || playFrom === null) show(n);
      }
      draw(now);
      if (playFrom !== null || born.some(b => now - b < POP_MS)) wake();
    }
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };

    function pick(e) {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
      let best = null, bd = 13;
      list.forEach(h => h.posts.forEach(p => { const d = Math.hypot(p.x - x, p.y - y); if (p.i < shown && d < bd) { bd = d; best = { hub: h, post: p }; } }));
      if (best) return best;
      const h = list.find(b => hubShown(b) && Math.abs(b.x - x) < b.tw / 2 + 4 && Math.abs(b.y - y) < size);
      return h ? { hub: h, post: null } : null;
    }
    const same = (a, b) => a === b || (a && b && a.hub === b.hub && a.post === b.post);
    function select(s) {
      selected = s;
      onSelect(s && { topic: s.hub.name, count: s.hub.posts.length, post: s.post, links: [...s.hub.links].map(h => h.name) });
      wake();
    }
    const onMove = (e) => { if (e.pointerType === 'touch') return; const s = pick(e); canvas.style.cursor = s ? 'pointer' : 'default'; if (!same(s, hover)) { hover = s; wake(); } };
    const onLeave = () => { if (hover) { hover = null; wake(); } };
    const onClick = (e) => { const s = pick(e); select(same(s, selected) ? null : s); };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('click', onClick);

    const play = () => { shown = 0; playFrom = performance.now(); wake(); };
    const finish = () => { playFrom = null; show(posts.length); wake(); };
    const ro = new ResizeObserver(resize);
    // 화면에 처음 들어왔을 때 한 번 자동 재생. 화면 밖으로 나가면 다 그린 상태로 둔다
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible && !autoPlayed && !still.matches) { autoPlayed = true; play(); }
      else if (!visible && playFrom !== null) finish();
    }, { threshold: .35 });
    // 글꼴이 준비된 뒤에 이름 너비를 재야 겹치지 않는다
    document.fonts.load(`700 14px ${family}`, list.map(h => h.name).join('')).catch(() => {}).then(() => { ro.observe(canvas); io.observe(canvas); });
    return { destroy() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); } };
  };
})();
