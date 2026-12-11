(function () {
  "use strict";
  const { $i, $n, Ci, J, Le, Ml, Qi, Ur, Z, a, di, dr, dt, ea, gi, pa, q, r, ti, wi, yi } =
    window.ChengchuanRuntime;
  var Pl = (e, t, n) => new J(e, t, n);
  function Fl(e) {
    let t = 7919;
    function n() {
      return ((t = (Math.imul(1664525, t) + 1013904223) >>> 0), t / 4294967296);
    }
    let i = new Map(),
      o = new Map(),
      s = [],
      c = [],
      l = {},
      u = [],
      d = ``;
    function f(e, t, n) {
      let r = document.createElement(`canvas`);
      ((r.width = e), (r.height = t), n(r.getContext(`2d`), e, t));
      let i = new yi(r);
      return ((i.colorSpace = Le), (i.anisotropy = 4), i);
    }
    for (let e of [`clad`, `roof`, `concrete`, `windows`])
      l[e] = f(512, 256, (t, r, i) => {
        ((t.fillStyle = { clad: `#a2a9b5`, roof: `#8d99ac`, concrete: `#c8c4bc`, windows: `#929dad` }[e]),
          t.fillRect(0, 0, r, i));
        for (let e = 0; e < 1e4; e++)
          ((t.fillStyle = n() > 0.5 ? `rgba(255,255,255,.09)` : `rgba(15,25,48,.08)`),
            t.fillRect(n() * r, n() * i, n() * 3 + 1, n() * 3 + 1));
        for (let n = 0; n < r; n += e === `concrete` ? 18 : 5)
          ((t.fillStyle = e === `concrete` ? `rgba(35,38,46,.12)` : `rgba(18,28,42,.38)`),
            t.fillRect(n, 0, 1, i),
            (t.fillStyle = `rgba(255,255,255,.18)`),
            t.fillRect(n + 1, 0, 1, i));
        for (let n = 0; n < i; n += e === `roof` ? 128 : 32)
          ((t.fillStyle = `rgba(14,20,29,.29)`), t.fillRect(0, n, r, 1));
        if (e === `windows`)
          for (let e = 0; e < 4; e++)
            for (let r = 0; r < 15; r++) {
              let i = r * 34 + 4,
                a = e * 64 + 18;
              ((t.fillStyle = `#273744`),
                t.fillRect(i - 2, a - 2, 30, 25),
                (t.fillStyle =
                  n() > 0.38 ? [`#ffc181`, `#e8a771`, `#e2c4a6`][Math.floor(n() * 3)] : `#445768`),
                t.fillRect(i, a, 25, 19),
                (t.fillStyle = `#506071`),
                t.fillRect(i + 11, a, 2, 20),
                t.fillRect(i, a + 8, 26, 2));
            }
      });
    function p(e, t = ``, n = !1) {
      let r = e + `|` + t + `|` + n;
      return (
        i.has(r) ||
          i.set(
            r,
            n
              ? new Ur({ color: e, map: l[t] || null, side: 2 })
              : new pa({ color: e, map: l[t] || null, roughness: 0.78, metalness: 0.12, side: 2 }),
          ),
        i.get(r)
      );
    }
    function m(e) {
      e.onBeforeCompile = (e) => {
        ((e.vertexShader =
          `varying vec3 yardP;
` +
          e.vertexShader.replace(
            `#include <begin_vertex>`,
            `#include <begin_vertex>
 yardP=(modelMatrix*vec4(position,1.)).xyz;`,
          )),
          (e.fragmentShader =
            `varying vec3 yardP;
` +
            e.fragmentShader.replace(
              `#include <opaque_fragment>`,
              `vec3 p=yardP;vec3 u=vec3(mod(p.x+24.,24.)-12.,p.y,p.z);
      float tower=exp(-abs(length(p.xz-vec2(-42.,-15.))-9.8)*1.6)*exp(-abs(p.y-2.)*.55);
      float gallery=exp(-abs(abs(u.z+10.)-5.2)*2.1)*exp(-abs(mod(p.y+1.,4.)-2.)*2.3)*exp(-max(0.,abs(u.x)-5.)*1.5);
      float window=exp(-abs(p.z-8.1)*1.5)*exp(-abs(p.y-4.6)*1.4)*exp(-max(0.,abs(u.x)-5.)*1.5);
      float street=exp(-length(vec3(mod(p.x+81.,8.)-4.,p.y*.75,p.z-21.))*.75);
      outgoingLight+=vec3(1.,.35,.074)*(tower*.62+gallery*.55*step(abs(p.x),19.)*step(p.y,20.)+window*.36*step(abs(p.x),19.)+street*.55);
      #include <opaque_fragment>`,
            )));
      };
    }
    function h(e, t, n, r, i, a) {
      (a && e.applyQuaternion(a), e.translate(t, n, r), e.index && (e = e.toNonIndexed()));
      let s = d + `|` + i.uuid;
      (o.has(s) || o.set(s, { owner: d, m: i, geo: [] }), o.get(s).geo.push(e));
    }
    function g(e, t, n, r, i, a, o, s = ``, c = !1) {
      h(new Ci(r, i, a), e, t, n, p(o, s, c));
    }
    function _(e, t, n, r, i, a, o, s = ``, c = 20, l = !1) {
      h(new wi(r, i, a, c, 1), e, t, n, p(o, s, l));
    }
    function v(e, t, n, r, i = !1, a = 6) {
      let o = Pl(...e),
        s = Pl(...t),
        c = s.clone().sub(o),
        l = o.add(s).multiplyScalar(0.5);
      c.length() < 0.001 ||
        h(
          new wi(n, n, c.length(), a, 1),
          l.x,
          l.y,
          l.z,
          p(r, ``, i),
          new dt().setFromUnitVectors(Pl(0, 1, 0), c.normalize()),
        );
    }
    function y(e, t, n, r = !1) {
      for (let i = 1; i < e.length; i++) v(e[i - 1], e[i], t, n, r, 10);
    }
    function b(e, t, n, r = 1) {
      s.push([e, t, n, r]);
    }
    let x = `#657288`,
      S = `#7c889c`,
      C = `#37465c`,
      w = `#bbc0c7`,
      T = `#ffbc73`;
    function E(e, t, n, r, i) {
      for (let a = 0; a < 2; a++) {
        let o = t + 0.45 + a * 0.48;
        y(
          [
            [e - r / 2, o, n - i / 2],
            [e + r / 2, o, n - i / 2],
            [e + r / 2, o, n + i / 2],
            [e - r / 2, o, n + i / 2],
            [e - r / 2, o, n - i / 2],
          ],
          0.042,
          w,
        );
      }
      for (let a = -r / 2; a <= r / 2 + 0.1; a += r / Math.ceil(r / 3))
        for (let r of [-i / 2, i / 2]) v([e + a, t, n + r], [e + a, t + 0.96, n + r], 0.045, w);
    }
    function D(e, t, n, r, i) {
      (g(e, t, n, r, 0.28, i, x), E(e, t + 0.14, n, r, i));
    }
    function O(e, t, r, i, a, o) {
      (g(e, i / 2, t, r, i, a, `#a2adb9`, `clad`),
        g(e, i + 0.22, t, r + 0.45, 0.44, a + 0.45, `#8996a7`, `roof`),
        g(e, i + 0.72, t, r * 0.73, 1, a * 0.59, S, `clad`),
        g(e, i + 1.28, t, r * 0.75, 0.18, a * 0.63, w, `roof`));
      for (let n = -1; n <= 1; n++)
        (_(e + n * r * 0.24, i + 1.64, t, 0.7, 0.77, 0.7, x),
          _(e + n * r * 0.24, i + 2.03, t, 0.83, 0.83, 0.12, w));
      for (let o of [-1, 1]) {
        for (let s = 0; s < Math.floor(r / 1.15); s++) {
          let c = e - r / 2 + 0.65 + s * 1.15;
          (g(c, i * 0.72, t + o * (a / 2 + 0.04), 0.78, 1.17, 0.11, n() > 0.24 ? T : `#42546c`, ``, !0),
            g(c, i * 0.72, t + o * (a / 2 + 0.11), 0.045, 1.17, 0.06, x));
        }
        for (let n = 0; n <= r; n += 2.5)
          g(e - r / 2 + n, i * 0.48, t + o * (a / 2 + 0.14), 0.16, i * 0.96, 0.28, w);
        for (let s = 0; s < a / 1.4 - 1; s++)
          g(
            e + o * (r / 2 + 0.05),
            i * 0.72,
            t - a / 2 + 1 + s * 1.4,
            0.12,
            1.12,
            0.86,
            n() > 0.25 ? T : `#596477`,
            ``,
            !0,
          );
      }
      for (let n = 0; n < r / 4; n++) {
        let o = e - r / 2 + 2 + n * 4;
        (g(o, i * 0.32, t + a / 2 + 0.06, 1.7, 1.75, 0.12, `#46576a`, `clad`),
          b(o, i * 0.48, t + a / 2 + 0.17, 0.85));
      }
      if (o) {
        let n = `sign` + o;
        ((l[n] = f(256, 100, (e) => {
          ((e.fillStyle = `#314459`),
            e.fillRect(0, 0, 256, 100),
            (e.fillStyle = `#cfdbdf`),
            (e.font = `bold 76px Arial`),
            (e.textAlign = `center`),
            e.fillText(`0` + o, 128, 78));
        })),
          h(new ea(3.2, 1.45), e, i * 0.39, t + a / 2 + 0.19, p(`#ffffff`, n, !0)));
      }
    }
    function k(e, t, n, r, i) {
      let [a, o] = e,
        [s, c] = t,
        l = Math.hypot(s - a, c - o),
        u = ((-(c - o) / l) * r) / 2,
        d = (((s - a) / l) * r) / 2;
      for (let e of [-1, 1]) {
        let t = (t, n) => [a + (s - a) * t + u * e, n, o + (c - o) * t + d * e];
        (v(t(0, n), t(1, n), 0.15, S), v(t(0, n + i), t(1, n + i), 0.12, w));
        let r = Math.ceil(l / 2.5);
        for (let e = 0; e < r; e++)
          (v(t(e / r, n + (e % 2) * i), t((e + 1) / r, n + ((e + 1) % 2) * i), 0.09, S),
            e % 3 == 0 && v(t(e / r, 0), t(e / r, n), 0.19, x));
      }
      v([a, n + 0.55, o], [s, n + 0.55, c], r * 0.28, `#5b6b7a`, !1, 4);
    }
    function A(e, t, n, r, i) {
      (_(e, r * 0.49, t, n, n, r * 0.98, i, `clad`, 28),
        _(e, r + 0.28, t, n * 0.24, n + 0.1, 0.68, w, `roof`, 28));
      for (let i of [0.8, r * 0.5, r - 0.25]) _(e, i, t, n + 0.07, n + 0.07, 0.15, x, ``, 28);
      for (let i = 0.4; i < r; i += 0.42) g(e, i, t + n + 0.09, 0.51, 0.055, 0.16, w);
      for (let i of [-0.28, 0.28]) v([e + i, 0.1, t + n + 0.2], [e + i, r + 0.7, t + n + 0.2], 0.055, w);
      b(e + n * 0.84, r * 0.8, t + n * 0.55, 0.9);
    }
    function j(e, t, n, r) {
      (h(
        new $i(
          [
            [0.08, 0.83],
            [0.12, 0.98],
            [0.16, 0.95],
            [0.23, 0.85],
            [0.35, 0.73],
            [0.5, 0.65],
            [0.63, 0.605],
            [0.74, 0.59],
            [0.87, 0.605],
            [0.985, 0.65],
            [1, 0.65],
          ].map(([e, t]) => new q(r * t, n * e)),
          88,
        ),
        e,
        0,
        t,
        p(`#c6c3c2`, `concrete`),
      ),
        _(e, n * 0.985, t, r * 0.66, r * 0.66, 0.55, `#d4c8ba`, ``, 88),
        _(e, n + 0.014, t, r * 0.634, r * 0.634, 0.03, `#394552`, ``, 88),
        _(e, 0.55, t, r * 1.05, r * 1.07, 1.1, S, `concrete`, 64));
      for (let i = 0; i < 52; i++) {
        let a = (i * 2 * Math.PI) / 52;
        (v(
          [e + Math.cos(a) * r, 0.9, t + Math.sin(a) * r],
          [e + Math.cos(a + 0.062) * r * 0.97, n * 0.12, t + Math.sin(a + 0.062) * r * 0.97],
          0.15,
          w,
        ),
          i % 4 == 0 && b(e + Math.cos(a) * r * 1.02, 1.45, t + Math.sin(a) * r * 1.02, 1.45));
      }
      u.push([e, n, t, r * 0.7, 1]);
    }
    ((d = `tower`),
      j(-42, -15, 25.4, 10.3),
      j(-68, -31, 21, 8.5),
      (d = `coal`),
      h(
        new wi(6, 6, 18, 32, 1, !0, 0, Math.PI),
        -48,
        2.5,
        12,
        p(`#919eaf`, `roof`),
        new dt().setFromAxisAngle(Pl(0, 0, 1), Math.PI / 2),
      ),
      g(-48, 1.5, 12, 18, 3, 12, x, `clad`));
    for (let e = -57; e <= -39; e += 2) {
      let t = [];
      for (let n = 0; n <= 16; n++)
        t.push([e, 2.5 + 6 * Math.sin((Math.PI * n) / 16), 12 + 6 * Math.cos((Math.PI * n) / 16)]);
      y(t, 0.09, w);
    }
    ((d = `belt`),
      k([-48, 6], [-32, 2], 4.5, 1.7, 1.4),
      k([-32, 2], [-32, -1], 4.5, 1.7, 1.4),
      k([-32, -1], [20, -1], 4.5, 1.7, 1.4));
    for (let [e, t] of [
      [1, -12],
      [2, 12],
    ]) {
      ((d = `boiler` + e),
        g(t, 10, -10, 10, 13.5, 9, S, `clad`),
        O(t, -10, 10.8, 6.4, 9.6),
        g(t, 16.7, -10, 9.8, 4.8, 8.9, `#bbc2c9`, `windows`),
        g(t, 19.28, -10, 11, 0.48, 9.8, x, `roof`));
      for (let e = 0; e <= 3; e++) {
        let n = t - 5 + e * 3.33;
        for (let t of [-15, -5])
          if ((v([n, 0.1, t], [n, 19.8, t], 0.14, S), e < 3))
            for (let e = 1; e < 17; e += 4.2)
              (v([n, e, t], [n + 3.33, e + 4.1, t], 0.09, w), v([n + 3.33, e, t], [n, e + 4.1, t], 0.085, x));
      }
      for (let e of [7, 11, 15, 19.5]) {
        D(t, e, -10, 11.4, 10.4);
        for (let n of [-4, 4]) b(t + n, e + 0.3, -4.65, 1.2);
      }
      for (let e = 0; e < 4; e++)
        y(
          [
            [t - 3 + e * 1.8, 19.5, -11],
            [t - 3 + e * 1.8, 21, -11],
            [t - 3 + e * 1.8, 21, -15.5],
            [t - 3 + e * 1.8, 11, -15.5],
          ],
          0.42,
          w,
        );
      for (let e = 0; e < 3; e++)
        y(
          [
            [t - 4 + e * 0.63, 12, -4.8],
            [t - 4 + e * 0.63, 12, -1.8],
            [t - 4 + e * 0.63, 6, 0],
          ],
          0.23,
          `#c4b9ab`,
        );
      ((d = `turbine` + e),
        O(t, 4, 13.4, 7.3, 8, e),
        (d = `gen` + e),
        O(t, 14.4, 11.2, 4.3, 5.8),
        (d = `mill` + e),
        _(t + 8, 0.58, -1, 2, 2.2, 1.16, C, ``, 20),
        _(t + 8, 1.66, -1, 1.55, 1.95, 1.02, `#adb6c2`, `clad`, 20),
        _(t + 8, 2.85, -1, 1.7, 1.55, 1.4, `#909ba5`, `clad`, 20),
        _(t + 8, 3.91, -1, 0.94, 1.76, 0.79, w, ``, 20),
        _(t + 8, 4.68, -1, 0.82, 0.92, 0.9, S));
      for (let e = 0; e < 3; e++) {
        let n = e * 2.0944,
          r = Math.cos(n),
          i = Math.sin(n);
        v([t + 8 + r, 2.9, -1 + i], [t + 8 + 1.94 * r, 1.15, -1 + 1.94 * i], 0.29, `#9c7867`);
      }
      (g(t + 10.25, 0.44, -0.7, 2.8, 0.88, 1.9, x),
        v([t + 9.4, 1.34, -0.7], [t + 11.4, 1.34, -0.7], 0.66, `#8daba8`),
        b(t + 8.9, 3.58, 0.2, 0.9),
        (d = `feed` + e));
      for (let e of [-1.4, 1.4]) v([t - 9, 1.6, -5 + e], [t - 6.7, 1.6, -5 + e], 0.88, w);
      ((d = `cond` + e), g(t - 8, 1.55, 6, 2.85, 3.1, 5.3, S, `clad`));
      for (let e = 0; e < 4; e++) g(t - 8, 3.1, 4 + e * 1.1, 3, 0.2, 0.22, w);
      ((d = `denox` + e), g(t, 8.9, -21, 7, 6, 5.8, w, `clad`));
      for (let e of [-3, 3])
        for (let n of [-2.4, 2.4]) v([t + e, 0, -21 + n], [t + e, 12.8, -21 + n], 0.2, x);
      (D(t, 7, -21, 7.6, 6.5), (d = `dust` + e), g(t, 5.5, -29, 8, 6, 5.4, S, `clad`));
      for (let e = 0; e < 3; e++)
        (_(t - 2.7 + e * 2.7, 2, -29, 1.52, 0.45, 3.6, w, ``, 4),
          g(t - 2.7 + e * 2.7, 9, -29, 1.8, 1.1, 3.1, w));
      ((d = `sulfur` + e),
        A(t, -37, 3.4, 13, w),
        y(
          [
            [t, 10, -33.8],
            [t, 10, -31],
            [t, 7, -31],
          ],
          1.1,
          x,
        ),
        (d = `stack` + e));
      let n = r[d].h;
      for (let e = 0; e < 16; e++) {
        let r = (e) => 1.85 - 1.05 * e;
        _(
          t + 5,
          (n * (e + 0.5)) / 16,
          -44,
          r((e + 1) / 16),
          r(e / 16),
          n / 16,
          e >= 9 && e % 4 < 2 ? `#ba6d60` : `#d1c9bf`,
          `concrete`,
          32,
        );
      }
      for (let e of [0.32, 0.63, 0.91, 0.99])
        (_(t + 5, n * e, -44, 2.12 - 1.1 * e, 2.12 - 1.1 * e, 0.17, C, ``, 32),
          b(t + 5 + 0.88, n * e + 0.18, -43.5, 0.7));
      u.push([t + 5, n, -44, 1.15, 0.58]);
    }
    for (let [e, t] of [
      [1, -12],
      [2, 12],
    ]) {
      d = `boiler` + e;
      for (let e of [-15.4, -4.6])
        for (let n of [7.2, 11.2, 15.2, 19.7]) {
          for (let r = 0; r < 4; r++) {
            let i = t - 4.6 + r * 2.9;
            (g(i, n, e, 0.45, 0.11, 0.16, `#ffd397`, ``, !0), b(i, n, e, 0.8));
          }
          g(t, n - 0.4, e, 10.8, 0.18, 0.22, `#596271`);
        }
      for (let e = 0; e < 3; e++) {
        let n = t + 5.8 + e * 0.53;
        y(
          [
            [n, 1.1, -2.8],
            [n, 13.2, -2.8],
            [n, 13.2, -13.4],
            [n, 16.7, -13.4],
            [t + 4, 16.7, -13.4],
          ],
          0.18,
          `#b4a899`,
        );
        for (let e = 2; e < 13; e += 1.1) _(n, e, -2.8, 0.212, 0.212, 0.09, `#6a707b`, ``, 8);
      }
      (g(t - 4.6, 7.3, -12, 4.6, 9, 9.7, `#98a6b0`, `clad`),
        g(t - 4.6, 11.95, -12, 4.8, 0.3, 9.9, `#c2bdb6`, `roof`));
      for (let e = 0; e < 3; e++) _(t - 6.9, 4.8, -14.9 + e * 2.6, 1.48, 0.63, 3.6, `#a6a2a5`, ``, 12);
      for (let e = 0; e < 4; e++) {
        let n = 3 + e * 3.1;
        D(t + 5.8, n, -9.4, 2.7, 3.2);
        for (let e = 0; e < 12; e++) g(t + 5.8, n + 0.22 + e * 0.253, -11 + e * 0.245, 1.25, 0.16, 0.29, S);
      }
      d = `turbine` + e;
      for (let e = 0; e < 5; e++)
        (g(t - 5.4 + e * 2.7, 3.8, 8.1, 1.65, 0.68, 0.13, `#ffb875`, ``, !0),
          g(t - 5.4 + e * 2.7, 3.8, 8.22, 0.07, 0.68, 0.06, x));
      for (let e = 0; e < 2; e++) {
        let n = t + 7.8 + 0.72 * e;
        y(
          [
            [n, 1, 12.5],
            [n, 2.8, 12.5],
            [n, 2.8, 1],
            [n, 6.2, 1],
            [t + 6.8, 6.2, 1],
          ],
          0.28,
          w,
        );
      }
      d = `stack` + e;
      let n = r[d].h;
      for (let e = 2; e < n; e += 0.8) {
        let r = 1.85 - (1.05 * e) / n;
        v([t + 5 - 0.23, e, -44 + r + 0.1], [t + 5 + 0.23, e, -44 + r + 0.1], 0.045, x);
      }
      for (let e of [-0.25, 0.25]) v([t + 5 + e, 0, -42.08], [t + 5 + e, n, -43.12], 0.055, x);
      for (let e of [0.32, 0.63, 0.91]) {
        let r = 2.12 - 1.1 * e;
        for (let i = 0; i < 20; i++) {
          let a = (i * Math.PI) / 10,
            o = ((i + 1) * Math.PI) / 10,
            s = (i, a) => [t + 5 + r * Math.cos(i), n * e + a, -44 + r * Math.sin(i)];
          (v(s(a, 0.06), s(a, 0.69), 0.045, `#584f51`), v(s(a, 0.69), s(o, 0.69), 0.045, `#69595b`));
        }
      }
    }
    for (let [e, t] of [
      [1, -12],
      [2, 12],
    ]) {
      d = `turbine` + e;
      for (let e of [-1, 1]) {
        let n = new dt().setFromAxisAngle(Pl(1, 0, 0), e * 0.19);
        h(new Ci(13.4, 0.22, 3.3), t, 7.72, 4 + e * 2.35, p(`#8c9bad`, `roof`), n);
        for (let r = 0; r < 12; r++)
          h(new Ci(0.095, 0.13, 3.3), t - 6.4 + r * 1.14, 7.91, 4 + e * 2.35, p(`#acb4ba`), n);
      }
      d = `boiler` + e;
      for (let e = 0; e < 3; e++) {
        let n = t - 3.7 + e * 2.5;
        (y(
          [
            [n, 20.2, -10],
            [n, 22.1, -10],
            [n, 22.1, -14],
            [n, 18, -16],
          ],
          0.5,
          `#a9a6a1`,
        ),
          _(n, 20.6, -10, 0.57, 0.57, 0.14, x, ``, 12));
      }
      for (let e = 0; e < 4; e++) {
        let n = 7.2 + e * 4;
        v([t - 5.7, n, -4.4], [t - 5.7, n + 2, -8.3], 0.19, S);
        for (let e = 0; e < 12; e++) g(t - 5.7, n + 0.16 * e, -4.4 - 0.33 * e, 1, 0.1, 0.35, w);
      }
      ((d = `denox` + e),
        y(
          [
            [t - 2, 12, -21],
            [t - 2, 16, -21],
            [t - 2, 16, -16],
            [t - 2, 13, -16],
          ],
          0.82,
          S,
        ),
        (d = `sulfur` + e));
      for (let e = 0; e < 3; e++) D(t, 3 + e * 3.4, -37, 6.8, 6.7);
    }
    d = `pump`;
    for (let e = -1; e <= 1; e++)
      (g(-27 + e * 1.8, 0.42, 16, 1.6, 0.84, 3.3, x),
        v([-27 + e * 1.8, 1.5, 14.7], [-27 + e * 1.8, 1.5, 17.3], 0.72, `#6c9999`),
        y(
          [
            [-27 + e * 1.8, 1.4, 17.4],
            [-27 + e * 1.8, 2.7, 17.4],
            [-27 + e * 1.8, 2.7, 19],
          ],
          0.37,
          w,
        ));
    ((d = `slurry`), A(35, -5, 3.25, 6.8, `#c8bfb0`));
    function M(e, t, n) {
      let r = [
        [0, 2.55],
        [0.25, 1.65],
        [0.62, 0.7],
        [0.75, 1],
        [1, 0.22],
      ];
      for (let i = 0; i < r.length - 1; i++) {
        let [a, o] = r[i],
          [s, c] = r[i + 1];
        for (let r = 0; r < 4; r++) {
          let i = [-1, 1, 1, -1],
            l = [-1, -1, 1, 1],
            u = (r + 1) % 4,
            d = (r, u) => [e + i[r] * (o + (c - o) * u), n * (a + (s - a) * u), t + l[r] * (o + (c - o) * u)];
          v(d(r, 0), d(r, 1), 0.12, x);
          for (let e = 0; e < 3; e++)
            (v(d(r, e / 3), d(u, (e + 1) / 3), 0.065, S),
              v(d(u, e / 3), d(r, (e + 1) / 3), 0.065, S),
              v(d(r, e / 3), d(u, e / 3), 0.055, S));
        }
      }
      for (let r of [0.55, 0.72, 0.89]) {
        let i = 4.8 - (r - 0.55) * 4;
        for (let a of [-1, 1])
          (v([e, n * r, t], [e + i * a, n * r, t], 0.13, x),
            v([e, n * r + 2, t], [e + i * a, n * r, t], 0.1, S),
            _(e + i * a, n * r - 0.57, t, 0.2, 0.2, 1.1, `#8aa3aa`, ``, 8));
      }
    }
    ((d = `sub`), g(45, 0.23, 9, 19, 0.46, 16, `#8a94a0`, `concrete`));
    for (let e = 0; e < 3; e++) {
      let t = 39.5 + e * 5.6;
      g(t, 1.8, 9, 3.9, 3, 4.5, x, `clad`);
      for (let e = 0; e < 8; e++) g(t - 1.8 + e * 0.51, 1.8, 11.4, 0.18, 2.5, 1, w);
      for (let e of [-4, 3])
        for (let n = -1; n <= 1; n++) {
          _(t + n, 3.9, 9 + e, 0.18, 0.23, 3.3, `#8e9da0`);
          for (let r = 0; r < 8; r++) _(t + n, 3.2 + r * 0.27, 9 + e, 0.35, 0.36, 0.14, `#adac9e`, ``, 9);
        }
    }
    for (let e of [2.2, 15.7]) {
      k([36, e], [54, e], 6.6, 0.78, 0.82);
      for (let t = 0; t < 5; t++) v([36 + t * 4, 6.48, e], [36 + t * 4, 5.5, e], 0.09, x);
    }
    ((d = `grid`), M(65, 12, 21), M(86, -16, 20));
    for (let e = 0; e < 3; e++)
      for (let t of [-1, 1]) {
        let n = [];
        for (let r = 0; r <= 16; r++) {
          let i = r / 16;
          n.push([
            65 + 21 * i + t * (4.8 - e * 0.68),
            (0.55 + e * 0.17) * (21 - i) - 1.1 - 2.4 * Math.sin(i * Math.PI),
            12 - 28 * i,
          ]);
        }
        y(n, 0.045, `#566373`);
      }
    ((d = ``), g(3, -1.6, -13, 177, 3.15, 86, `#4d5b6b`, `concrete`));
    for (let e of [-48, -17.5, -0.3, 10.5, 21.9, 28]) {
      g(3, 0.024, e, 175, 0.045, 2.2, `#505562`);
      for (let t = -82; t < 89; t += 4.4) g(t, 0.055, e, 1.65, 0.025, 0.065, `#b9b5a5`);
    }
    for (let e of [-63, -32, -24, 0.1, 26, 56, 74]) g(e, 0.03, -13, 2.4, 0.06, 85, `#555b68`);
    for (let e = -82; e < 88; e += 3.5)
      (g(e, 0.52, 29.7, 0.16, 1, 0.16, w), e % 7 == 0 && b(e, 0.9, 29.7, 0.52));
    for (let e of [0.4, 0.92]) v([-84, e, 29.7], [91, e, 29.7], 0.05, w);
    for (let e = -77; e < 84; e += 8)
      for (let t of [-16.7, 21])
        (v([e, 0, t], [e, 3.2, t], 0.065, x),
          v([e, 3.2, t], [e + 0.65, 3.2, t], 0.065, x),
          b(e + 0.65, 3.14, t, 1));
    for (let e of [18.6, 19.24]) {
      v([-57, 1, e], [29, 1, e], 0.24, w);
      for (let t = -55; t < 30; t += 4.5) g(t, 0.4, e, 0.4, 0.8, 0.8, x);
    }
    g(0, -3.05, -160, 1e3, 2.5, 201, `#4e6275`, `concrete`);
    for (let e = 0; e < 85; e++) {
      let t = n() * 570 - 300,
        r = -100 - n() * 65,
        i = 2 + n() * 4;
      g(t, i / 2 - 2, r, 3 + n() * 8, i, 3 + n() * 7, `#556077`);
      for (let e = 0; e < 4; e++)
        g(
          t - 1.8 + e * 0.94,
          i * 0.52 - 2,
          r + 3.7,
          0.42,
          0.3,
          0.12,
          n() > 0.3 ? `#bca587` : `#65778a`,
          ``,
          !0,
        );
      e % 9 == 0 && _(t, i * 0.9, r, 0.27, 0.52, i * 2.6, `#6b7080`, ``, 8);
    }
    for (let e = 0; e < 810; e++) {
      let t = -140 + n() * 290,
        r = -65 - n() * (22 + 9 * Math.sin(t * 0.13)),
        i = 0.7 + n() * 1.7;
      h(new Qi(i, 1).scale(1, 1.26, 0.91), t, i * 0.95 - 1.1, r, p(e % 2 ? `#334b51` : `#41575d`));
    }
    for (let [t, n, r, i, a] of [
      [-332, 8, 19, `#96909d`, `#82899b`],
      [-247, 4, 15, `#818498`, `#717f94`],
      [-196, 0, 10, `#697c94`, `#576e83`],
    ]) {
      let o = [],
        s = [],
        c = new Z(i),
        l = new Z(a),
        u = new Z(),
        d = (e, i) => {
          let a =
              n +
              r *
                (0.46 +
                  0.27 * Math.sin(e * 0.026 + t * 0.02) +
                  0.21 * Math.cos(e * 0.054 - t * 0.04) +
                  0.085 * Math.sin(e * 0.105) +
                  0.06 * Math.cos(e * 0.244) +
                  0.03 * Math.sin(e * 0.61)),
            d =
              (1 - i) * a -
              4 * i +
              Math.sin(i * 3.14) * (2.2 * Math.cos(e * 0.17 + i * 6) + 1.5 * Math.sin(e * 0.09 + i * 3));
          (o.push(e, d, t + i * 45),
            u
              .copy(c)
              .lerp(l, 0.16 + 0.84 * i)
              .multiplyScalar(
                0.94 +
                  0.076 * Math.sin(e * 0.13 + i * 3.4) +
                  0.036 * Math.sin(e * 0.29 - i * 4) +
                  0.021 * Math.sin(e * 0.67 + i * 8.7),
              ),
            s.push(u.r, u.g, u.b));
        };
      for (let e = -600; e < 510; e += 3)
        for (let t = 0; t < 7; t++) {
          let n = t / 7,
            r = (t + 1) / 7;
          (d(e, n), d(e, r), d(e + 3, r), d(e, n), d(e + 3, r), d(e + 3, n));
        }
      let f = new dr();
      (f.setAttribute(`position`, new $n(o, 3)), f.setAttribute(`color`, new $n(s, 3)));
      let p = new ti(f, new Ur({ vertexColors: !0, side: 2, fog: !1 }));
      e.add(p);
    }
    ((l.water = f(512, 512, (e, t, r) => {
      ((e.fillStyle = `#607687`), e.fillRect(0, 0, t, r));
      for (let i = 0; i < 8500; i++)
        ((e.fillStyle = n() > 0.5 ? `rgba(184,201,215,.22)` : `rgba(40,54,76,.25)`),
          e.fillRect(n() * t, n() * r, 2 + n() * 18, 0.55 + n() * 1.2));
    })),
      (l.water.wrapS = l.water.wrapT = a),
      l.water.repeat.set(38, 45),
      g(0, -3.35, -10, 1200, 0.15, 800, `#98a5bd`, `water`));
    for (let e = 0; e < 440; e++) {
      let e = Math.floor(n() * 19) * 8 - 73,
        t = 30 + n() * 12;
      g(
        e + n() * 1.6,
        -3.25,
        t,
        0.1 + n() * 0.8,
        0.015,
        0.06 + n() * 0.18,
        n() > 0.6 ? `#ad8d78` : `#73828e`,
        ``,
        !0,
      );
    }
    for (let [e, t, n] of [
      [`sampling`, 11, 6],
      [`water`, 7, 13],
      [`limestone`, 15, 10],
      [`relay`, 13, 6],
      [`monitor`, 24, 5],
    ]) {
      d = e;
      let { x: i, z: a, h: o } = r[e];
      O(i, a, t, o, n, 0);
    }
    d = `belt`;
    for (let e of [-12, 12]) {
      for (let t of [-0.81, 0.81])
        (v([e + 6.5 + t, 5.8, -1], [e + t, 17, -10], 0.13, w),
          v([e + 6.5 + t, 7, -1], [e + t, 18.2, -10], 0.12, x));
      v([e + 6.5, 6.4, -1], [e, 17.6, -10], 0.75, S, !1, 4);
    }
    ((d = ``), k([-34, -17], [28, -17], 6.1, 1.45, 1.3));
    for (let e of [0, 0.65, 1.3])
      y(
        [
          [-29, 3.4, -19 + e],
          [28, 3.4, -19 + e],
          [28, 3.4, -46],
        ],
        0.23,
        `#aab3bb`,
      );
    for (let e = 0; e < 40; e++) {
      let t = -52 + n() * 112,
        r = 25 + n() * 2;
      e % 3 == 0 && (g(t, 0.42, r, 1.5, 0.7, 0.67, `#9ba8af`), g(t + 0.15, 0.86, r, 0.67, 0.31, 0.6, S));
    }
    for (let { owner: t, m: n, geo: r } of o.values()) {
      n.isMeshStandardMaterial && m(n);
      let i = new ti(Ml(r), n);
      ((i.userData.id = t), (i.castShadow = !0), (i.receiveShadow = !0), e.add(i), t && c.push(i));
      for (let e of r) e.dispose();
    }
    let N = f(64, 64, (e) => {
        let t = e.createRadialGradient(32, 32, 0, 32, 32, 32);
        (t.addColorStop(0, `#fff8de`),
          t.addColorStop(0.075, `#ffdda1`),
          t.addColorStop(0.18, `rgba(255,178,83,.75)`),
          t.addColorStop(0.48, `rgba(255,148,62,.15)`),
          t.addColorStop(1, `rgba(245,140,36,0)`),
          (e.fillStyle = t),
          e.fillRect(0, 0, 64, 64));
      }),
      P = new dr();
    P.setAttribute(
      `position`,
      new $n(
        s.flatMap((e) => e.slice(0, 3)),
        3,
      ),
    );
    let F = new gi(P, new di({ size: 8, map: N, transparent: !0, depthWrite: !1, blending: 2 }));
    return ((F.renderOrder = 3), e.add(F), { targets: c, smokeSources: u, texture: f, rand: n, lights: F });
  }
  Object.assign(window.ChengchuanRuntime, { Fl });
})();
