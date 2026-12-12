/* Motion graphics engine.
 * Every graphic is deterministic: build() creates DOM once and returns update(t),
 * which draws the frame for time t (seconds). That makes scrubbing, looping and
 * frame-by-frame export (MG.renderAt) trivial.
 *
 * MG.add({
 *   id: 'd01-hero-stat', cat: 'Data', title: 'Hero stat', desc: '…', dur: 4,
 *   props: { title: 'Enquiries', value: 172 },   // optional: the text/data a template shows
 *   build(root, h, P) { …create elements inside root…; return t => { …set styles… } }
 * })
 *
 * `props` holds the demo content. MG.mount(def, host, props) merges the caller's props over
 * it and passes the result to build() as P, so the gallery shows the demo and the video
 * editor (/edit) fills in the script's own words. Text props are plain text: build() escapes
 * them with h.esc() wherever it writes innerHTML.
 */
(function () {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = {
    lin: t => t,
    out: t => 1 - Math.pow(1 - t, 3),
    in: t => t * t * t,
    inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    back: t => { const c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    elastic: t => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1),
  };

  const h = {
    clamp, ease,
    /** progress 0..1 of a tween that starts at `start` and lasts `dur`, eased */
    p(t, start, dur, e = 'out') { return ease[e](clamp((t - start) / dur)); },
    lerp: (a, b, k) => a + (b - a) * k,
    /** create an element: h.el(parent, 'div', 'cls', 'inner html', {style}) */
    el(parent, tag = 'div', cls = '', html = '', style = null) {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (html) n.innerHTML = html;
      if (style) Object.assign(n.style, style);
      if (parent) parent.appendChild(n);
      return n;
    },
    /** create an SVG element: h.svg(parent, 'path', {d:'…'}) ; h.svg(null,'svg',{viewBox}) */
    svg(parent, tag, attrs = {}) {
      const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(n);
      return n;
    },
    /** fade + slide in: k is 0..1 progress */
    rise(el, k, dy = 24, dx = 0) {
      el.style.opacity = k;
      el.style.transform = `translate(${(1 - k) * dx}px, ${(1 - k) * dy}px)`;
    },
    pop(el, k) {
      el.style.opacity = clamp(k * 2);
      el.style.transform = `scale(${0.6 + 0.4 * k})`;
    },
    num(n, dec = 0) {
      return Number(n).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    },
    /** standard header (title + subtitle). Returns update(t) that animates it in during 0..0.6s */
    head(root, title, sub = '') {
      const wrap = h.el(root, 'div', 'mg-head');
      const a = h.el(wrap, 'h1', 'mg-title', title);
      const b = sub ? h.el(wrap, 'p', 'mg-sub', sub) : null;
      return t => {
        h.rise(a, h.p(t, 0, 0.5), 30);
        if (b) h.rise(b, h.p(t, 0.15, 0.5), 20);
      };
    },
    /** stroke-draw an svg path: call once to prepare, then h.draw(path, k) */
    prepDraw(path) {
      // pathLength=1 keeps dash maths in normalised units, independent of viewBox scaling
      path.removeAttribute('vector-effect');
      path.setAttribute('pathLength', 1);
      path.style.strokeDasharray = '1 1'; path.style.strokeDashoffset = 1; path._L = 1;
      return 1;
    },
    draw(path, k) { path.style.strokeDashoffset = (path._L || 1) * (1 - k); },
    /** true when the stage is 9:16 (layout may branch on it; stages rebuild when it changes) */
    vertical: () => document.documentElement.classList.contains('vertical'),
    /** escape plain text for innerHTML */
    esc: s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    /** type text progressively: returns substring for progress k */
    type(text, k) { return text.slice(0, Math.round(text.length * clamp(k))); },
  };

  const registry = [];
  const MG = {
    h, registry,
    add(def) {
      if (!def || !def.id || !def.build) return console.warn('MG.add: bad def', def);
      if (registry.some(d => d.id === def.id)) return console.warn('MG.add: duplicate id', def.id);
      def.dur = def.dur || 4;
      registry.push(def);
    },
    get(id) { return registry.find(d => d.id === id); },
    /** Build a stage DOM for a graphic. `props` override def.props. Returns { stage, update }. */
    mount(def, host, props) {
      const stage = h.el(host, 'div', 'mg-stage');
      h.el(stage, 'div', 'mg-bg');
      const card = h.el(stage, 'div', 'mg-card');
      const body = h.el(card, 'div', 'mg-body');
      const face = h.el(stage, 'div', 'mg-face', '<span>face cam</span>');
      let update = () => {};
      const P = Object.assign({}, def.props || {}, props || {});
      try { update = def.build(body, h, P) || (() => {}); }
      catch (e) { console.error('build failed', def.id, e); body.innerHTML = `<p class="mg-err">${def.id}: ${e.message}</p>`; }
      const safe = t => { try { update(t); } catch (e) { if (!def._warned) { console.error('update failed', def.id, e); def._warned = true; } } };
      return { stage, card, body, face, update: safe };
    },
  };
  window.MG = MG;
})();
