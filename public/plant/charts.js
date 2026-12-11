(function () {
  "use strict";
  const { e } = window.ChengchuanRuntime;
  function Rl(t, n) {
    let r = n ? e.daily : e.hourly,
      i = n ? 0 : 600,
      a = n ? 3e4 : 1200,
      o = n ? e.days : r.map((e, t) => String(t).padStart(2, `0`) + `:00`),
      s = null,
      c = document.createElementNS(`http://www.w3.org/2000/svg`, `svg`);
    (c.setAttribute(`role`, `img`),
      c.setAttribute(`aria-label`, n ? `七日发电量柱状图` : `当日有功功率趋势图`));
    let l = document.createElement(`div`);
    ((l.className = `chart-tip`),
      (l.hidden = !0),
      t.append(c, l),
      (t.tabIndex = 0),
      t.setAttribute(`aria-label`, (n ? `七日发电量` : `当日有功功率`) + `，方向键查看数据`));
    function u() {
      let e = t.clientWidth,
        u = t.clientHeight;
      if (e < 10 || u < 10) return;
      c.setAttribute(`viewBox`, `0 0 ` + e + ` ` + u);
      let d = n ? 42 : 35,
        f = n ? 7 : 17,
        p = e - d - f,
        m = u - 15 - 23,
        h = (e) => d + p * (n ? (e + 0.5) / r.length : e / (r.length - 1)),
        g = (e) => 15 + m * (1 - (e - i) / (a - i)),
        _ = n ? [0, 1e4, 2e4, 3e4] : [600, 800, 1e3, 1200],
        v = s ?? r.length - 1,
        y = `<defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#5edde0" stop-opacity=".30"/><stop offset="1" stop-color="#36baa5" stop-opacity=".015"/></linearGradient><linearGradient id="bars" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#7ba6d9"/><stop offset="1" stop-color="#435e88"/></linearGradient><linearGradient id="lastbar" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#91ebcf"/><stop offset="1" stop-color="#53998d"/></linearGradient></defs>`;
      for (let e of _)
        y +=
          `<path d="M` +
          d +
          ` ` +
          g(e) +
          `h` +
          p +
          `" stroke="#354354" stroke-dasharray="2 4"/><text x="` +
          (d - 7) +
          `" y="` +
          (g(e) + 3) +
          `" text-anchor="end">` +
          e.toLocaleString(`en-US`) +
          `</text>`;
      for (let e = 0; e < r.length; e++)
        (n || e % 3 == 0) &&
          (y += `<text x="` + h(e) + `" y="` + (u - 4) + `" text-anchor="middle">` + o[e] + `</text>`);
      if (n) {
        let e = Math.min(25, (p / r.length) * 0.5);
        r.forEach(
          (t, n) =>
            (y +=
              `<rect x="` +
              (h(n) - e / 2) +
              `" y="` +
              g(t) +
              `" width="` +
              e +
              `" height="` +
              (g(0) - g(t)) +
              `" fill="url(#` +
              (n === v ? `lastbar` : `bars`) +
              `)"/><path d="M` +
              (h(n) - e / 2) +
              ` ` +
              g(t) +
              `h` +
              e +
              `" stroke="` +
              (n === v ? `#b4f6de` : `#a3bfdd`) +
              `"/>`),
        );
      } else {
        let e = r.map((e, t) => (t ? `L` : `M`) + h(t).toFixed(2) + `,` + g(e).toFixed(2)).join(` `);
        ((y +=
          `<path d="` +
          e +
          ` L` +
          h(r.length - 1) +
          ` ` +
          g(i) +
          ` L` +
          h(0) +
          ` ` +
          g(i) +
          ` Z" fill="url(#area)"/><path d="` +
          e +
          `" fill="none" stroke="#78e6c7" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6"/>`),
          (y +=
            `<path d="M` +
            h(v) +
            ` ` +
            g(r[v]) +
            `V` +
            g(i) +
            `" stroke="#82e7c8" opacity=".45" stroke-dasharray="3 4"/><circle cx="` +
            h(v) +
            `" cy="` +
            g(r[v]) +
            `" r="6.3" fill="#85e3c2" opacity=".15"/><circle cx="` +
            h(v) +
            `" cy="` +
            g(r[v]) +
            `" r="3" fill="#c1ffdf" stroke="#7dddbd"/>`));
      }
      ((c.innerHTML = y),
        (l.hidden = s === null),
        s !== null &&
          ((l.textContent = o[v] + `  ·  ` + r[v].toLocaleString(`en-US`) + (n ? ` MWh` : ` MW`)),
          (l.style.left = Math.max(0, Math.min(e - l.offsetWidth, h(v) - l.offsetWidth / 2)) + `px`),
          (l.style.top = Math.max(0, g(r[v]) - 31) + `px`)));
    }
    function d(e) {
      let i = t.clientWidth,
        a = n ? 42 : 35,
        o = n ? 7 : 17,
        c = (e.clientX - t.getBoundingClientRect().left - a) / (i - a - o);
      ((s = Math.max(
        0,
        Math.min(r.length - 1, n ? Math.floor(c * r.length) : Math.round(c * (r.length - 1))),
      )),
        u());
    }
    ((t.onpointermove = d),
      (t.onclick = d),
      (t.onpointerleave = () => {
        ((s = null), u());
      }),
      (t.onkeydown = (e) => {
        [`ArrowRight`, `ArrowLeft`, `Home`, `End`].includes(e.key) &&
          (e.preventDefault(),
          (s =
            e.key === `Home`
              ? 0
              : e.key === `End`
                ? r.length - 1
                : Math.min(r.length - 1, Math.max(0, (s ?? 0) + (e.key === `ArrowRight` ? 1 : -1)))),
          u());
      }),
      (t.onfocus = () => {
        ((s ??= r.length - 1), u());
      }),
      (t.onblur = () => {
        ((s = null), u());
      }),
      new ResizeObserver(u).observe(t));
  }
  Object.assign(window.ChengchuanRuntime, { Rl });
})();
