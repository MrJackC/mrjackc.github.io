(function () {
  "use strict";
  const { Fl, Ir, J, La, Qa, Sr, Ur, Ya, Yi, Zi, _n, _o, cn, da, gn, jl, n, na, r, t, ta, ti, wi } =
    window.ChengchuanRuntime;
  var Il = (e, t, n) => new J(e, t, n);
  function Ll(e, i, a) {
    let o = new jl({ antialias: !0, alpha: !1, powerPreference: `high-performance` });
    (o.setPixelRatio(Math.min(devicePixelRatio, 1.6)),
      (o.shadowMap.enabled = !0),
      (o.shadowMap.type = 1),
      (o.shadowMap.autoUpdate = !1),
      (o.shadowMap.needsUpdate = !0),
      e.prepend(o.domElement),
      o.domElement.setAttribute(`aria-label`, `可选择设备的电厂三维全景`));
    let s = new _n(),
      c = new Ya(27, 1, 0.3, 1200);
    ((s.fog = new gn(`#74839c`, 145, 410)), s.add(new La(`#abc0ea`, `#655d6b`, 1.25)));
    let l = new Qa(`#ffd0a8`, 3.1);
    (l.position.set(-99, 44, 24),
      (l.castShadow = !0),
      Object.assign(l.shadow.camera, { left: -95, right: 95, top: 75, bottom: -75, far: 260 }),
      l.shadow.mapSize.set(2048, 2048),
      (l.shadow.normalBias = 0.07),
      (l.shadow.bias = -35e-5),
      s.add(l));
    let u = new Qa(`#96bafa`, 0.58);
    (u.position.set(15, 36, 82), s.add(u));
    let d = new ti(
      new na(800, 40, 24),
      new da({
        side: 1,
        depthWrite: !1,
        vertexShader: `varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 wp;
 float hash(vec2 p){return fract(sin(dot(p,vec2(91.31,73.72)))*21434.52);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(wp);float y=d.y;float west=clamp((-d.x-.10)*1.65,0.,1.);
 vec3 col=mix(vec3(.35,.46,.63),vec3(.97,.66,.50),west*exp(-abs(y-.025)*5.));
 col=mix(col,vec3(.11,.23,.40),smoothstep(-.012,.155,y));float n=noise(d.xz*10.+d.y*30.)*.44+noise(vec2(d.x*13.,d.y*104.))*.34+noise(vec2(d.x*30.,d.y*206.))*.22;
 n+=.075*(noise(vec2(d.x*75.,d.y*395.))-.5);col+=vec3(.125,.105,.11)*(n-.45)*2.+vec3(.10,.055,.02)*smoothstep(.53,.73,n)*exp(-abs(y-.04)*9.);gl_FragColor=vec4(col,1.);}`,
      }),
    );
    s.add(d);
    let { targets: f, smokeSources: p, texture: m, rand: h, lights: g } = Fl(s),
      _ = [];
    for (let e = 0; e < 4; e++)
      _.push(
        m(128, 128, (e, t, n) => {
          let r = [];
          for (let e = 0; e < 65; e++) {
            let e = h() * Math.PI * 2,
              t = Math.sqrt(h()) * 35;
            r.push([64 + Math.cos(e) * t, 64 + Math.sin(e) * t, 9 + h() * 17]);
          }
          r.sort((e, t) => t[1] - e[1]);
          for (let [t, n, i] of r) {
            let r = e.createRadialGradient(t - i * 0.25, n - i * 0.22, 0, t, n, i);
            (r.addColorStop(0, `rgba(238,227,218,.69)`),
              r.addColorStop(0.48, `rgba(214,210,209,.56)`),
              r.addColorStop(0.76, `rgba(169,175,186,.36)`),
              r.addColorStop(1, `rgba(143,154,174,0)`),
              (e.fillStyle = r),
              e.fillRect(t - i, n - i, i * 2, i * 2));
          }
        }),
      );
    let v = [];
    for (let e of p)
      for (let t = 0; t < 15; t++) {
        let n = new Ir(
          new Sr({
            map: _[t % 4],
            color: `#ddd5d1`,
            transparent: !0,
            depthWrite: !1,
            opacity: 0.5,
            rotation: h() * 6,
          }),
        );
        (s.add(n), v.push({ s: n, src: e, phase: t / 15, a: h() * 6.28 }));
      }
    let y = [],
      b = (e, t) => y.push([e, t]);
    for (let e of [-12, 12])
      (b(`power`, [
        [e + 4, 14, -4.6],
        [e + 4, 14, -3.6],
        [e + 4, 7.6, -3.6],
        [e + 4, 7.6, -0.3],
        [e + 6.95, 7.6, -0.3],
        [e + 6.95, 5, -0.3],
        [e + 6.95, 5, 8.35],
        [e + 6.95, 3.4, 8.35],
        [e + 5.95, 3.4, 8.35],
        [e + 5.95, 3.4, 17.6],
        [e + 5.95, 2, 17.6],
        [e + 5.95, 2, 20.4],
      ]),
        b(`fuel`, [
          [-39, 4.5, 6],
          [-32, 5.9, 2],
          [-32, 5.9, -1],
          [e + 8, 5.9, -1],
          [e + 8, 5, -1],
        ]),
        b(`fuel`, [
          [e + 8, 3, -2.9],
          [e + 8, 3, -7],
          [e + 5.2, 3, -7],
        ]),
        b(`steam`, [
          [e - 6.8, 4, 7.3],
          [e - 8, 4, 7.3],
          [e - 8, 3.35, 7.3],
        ]),
        b(`steam`, [
          [e - 8, 2.5, 3.25],
          [e - 9.9, 2.5, 3.25],
          [e - 9.9, 2.5, -5],
          [e - 9.1, 2.5, -5],
        ]),
        b(`steam`, [
          [e - 7, 2.5, -6.3],
          [e - 7, 2.5, -10],
          [e - 5.3, 2.5, -10],
        ]),
        b(`cooling`, [
          [-27, 2.3, 17.5],
          [-27, 2.3, 19.6],
          [e - 10.7, 2.3, 19.6],
          [e - 10.7, 2.3, 7.7],
          [e - 9.5, 2.3, 7.7],
        ]),
        b(`cooling`, [
          [e - 9.5, 1.8, 5],
          [e - 11.5, 1.8, 5],
          [e - 11.5, 1.8, -2.8],
          [-31, 1.8, -2.8],
          [-31, 1.8, -12],
          [-32.7, 1.8, -12],
        ]),
        b(`flue`, [
          [e, 12, -15.2],
          [e, 12, -17.3],
          [e, 10, -17.3],
          [e, 10, -18.1],
        ]),
        b(`flue`, [
          [e, 10, -24],
          [e, 10, -25.4],
          [e, 7.4, -25.4],
          [e, 7.4, -26.2],
        ]),
        b(`flue`, [
          [e, 7, -31.8],
          [e, 7, -33.4],
        ]),
        b(`flue`, [
          [e, 8, -40.5],
          [e, 8, -44],
          [e + 3.7, 8, -44],
        ]),
        b(`flue`, [
          [35, 2.7, -8.3],
          [35, 2.7, -42],
          [e - 4.4, 2.7, -42],
          [e - 4.4, 2.7, -37],
          [e - 3.4, 2.7, -37],
        ]));
    (b(`power`, [
      [-6.05, 2, 20.4],
      [32, 2, 20.4],
      [32, 2, 16.6],
      [36, 2, 16.6],
      [36, 6.8, 16.6],
      [54.5, 6.8, 16.6],
      [54.5, 6.8, 14.4],
    ]),
      b(`power`, [
        [54.5, 6.8, 14.4],
        [58, 6.8, 14.4],
        [60.6, 10.5, 12],
      ]),
      b(`cooling`, [
        [-36, 2.1, -7.6],
        [-34, 2.1, -6],
        [-34, 2.1, 13.5],
        [-27, 2.1, 13.5],
        [-27, 2.1, 14.5],
      ]));
    let x = y.map(([e, t]) => {
        let r = t.map((e) => Il(...e)),
          i = new Zi();
        for (let e = 1; e < r.length; e++) i.add(new Yi(r[e - 1], r[e]));
        let a = new cn(),
          o = n[e].color,
          c = i.getCurveLengths(),
          l = i.getLength(),
          u = e === `power` && t[0][1] === 2;
        for (let [e, t, n] of [
          [0.48, o, 0.14],
          [0.16, o, 0.98],
        ])
          for (let i = 1; i < r.length; i++) {
            let o = r[i - 1],
              s = r[i],
              d = s.clone().sub(o),
              f = new ti(
                new wi(e, e, d.length(), 8),
                new Ur({ color: t, transparent: n < 1, opacity: n, depthWrite: n === 0.98 }),
              );
            (f.position.copy(o).lerp(s, 0.5),
              f.quaternion.setFromUnitVectors(Il(0, 1, 0), d.normalize()),
              (f.userData.igniteAt = (u ? 0.46 : 0) + (i === 1 ? 0 : c[i - 2] / l) * (u ? 0.41 : 0.46)),
              a.add(f));
          }
        let d = [],
          f = Math.max(1, Math.floor(i.getLength() / 9));
        for (let e = 0; e < f; e++) {
          let e = new ti(new na(0.235, 8, 6), new Ur({ color: `#f0fff7` }));
          (a.add(e), d.push(e));
        }
        return (s.add(a), { m: e, g: a, curve: i, pulses: d, length: i.getLength() });
      }),
      S = new cn(),
      C = new ti(
        new ta(1, 1.07, 64),
        new Ur({ color: 16777215, transparent: !0, opacity: 0.95, side: 2, depthTest: !1, depthWrite: !1 }),
      );
    ((C.rotation.x = -Math.PI / 2), (C.renderOrder = 5), S.add(C), s.add(S), (S.visible = !1));
    let w = e.querySelector(`.labels`),
      T = null,
      E = `power`,
      D = a,
      O = 0,
      k = 0,
      A = 0,
      j = +!!a,
      M = 1,
      N = 1,
      P = Il(0, 0, 0),
      F = Il(0, 0, 0),
      ee = Il(65, 22, 147),
      I = new _o(),
      L = 1,
      te = 1,
      ne = [],
      re = [],
      ie = ee.clone(),
      ae = ee.clone(),
      R = {
        power: [65, 22, 147],
        fuel: [54, 67, 137],
        steam: [78, 100, 100],
        cooling: [60, 70, 134],
        flue: [118, 75, -81],
      },
      z = [
        [`tower`, `冷却塔`, `共用`],
        [`boiler1`, `1 号机组`, ``],
        [`boiler2`, `2 号机组`, ``],
        [`sub`, `升压站`, `共用`],
      ],
      oe = {
        fuel: [`coal`, `belt`, `mill2`, `boiler2`],
        steam: [`turbine1`, `cond1`, `feed1`, `boiler1`],
        cooling: [`tower`, `pump`, `cond2`],
        flue: [`boiler2`, `denox2`, `dust2`, `sulfur2`, `stack2`, `slurry`],
      };
    function se(e, n, a = ``, o = ``) {
      let s = document.createElement(`button`);
      ((s.className = `maplabel ` + o),
        (s.dataset.device = e),
        s.setAttribute(`aria-label`, r[e].name + ` ` + r[e].owner),
        (s.innerHTML =
          o === `alarm-pin` || o === `info-pin`
            ? o === `alarm-pin`
              ? `<span>!</span>`
              : `<span>i</span>`
            : `<i></i>` + n + (a ? `<small>` + a + `</small>` : ``)),
        o === `selected-label` &&
          t.some((t) => t.id === e) &&
          s.classList.add(t.find((t) => t.id === e).level === `预警` ? `warn` : `info`),
        (s.onclick = () => i(e)),
        w.append(s),
        ne.push({ id: e, el: s, type: o }));
    }
    function ce() {
      if ((w.replaceChildren(), (ne = []), T)) {
        let e = r[T];
        se(T, e.name, e.owner, `selected-label`);
      } else {
        if (E === `power`) for (let e of z) se(...e);
        else for (let e of oe[E]) se(e, r[e].name, r[e].owner === `共用` ? `共用` : ``);
        for (let e of t)
          ne.some((t) => t.id === e.id) || se(e.id, ``, ``, e.level === `预警` ? `alarm-pin` : `info-pin`);
      }
    }
    let le = new J();
    function ue() {
      let e = [];
      for (let t of ne) {
        let n = r[t.id],
          i = t.el,
          a = t.type === `selected-label` ? 2.1 : t.type.endsWith(`pin`) ? 1 : 1.8;
        le.set(n.x, n.h + a, n.z).project(c);
        let o = ((le.x + 1) * M) / 2,
          s = ((1 - le.y) * N) / 2;
        ((i.style.left = o + `px`), (i.style.top = s + `px`));
        let l = 0;
        if (!t.type.endsWith(`pin`)) {
          let t = i.offsetWidth;
          for (let n of e) Math.abs(o - n.x) < (t + n.w) / 2 + 4 && Math.abs(s - n.y) < 31 && (l = 32);
          e.push({ x: o, y: s - l, w: t });
        }
        (i.style.setProperty(`--lift`, l + `px`),
          (i.style.visibility = o < 4 || o > M - 4 || s < N * 0.018 || s > N - 38 ? `hidden` : `visible`));
      }
    }
    function de() {
      return M < 700 ? Il(-6, 14, 0) : Il(-15, 13.8, 0);
    }
    function fe() {
      if ((ae.set(...R[E]), T && (ae.y = Math.max(ae.y, 65)), T)) {
        let e = r[T];
        (F.set(e.x - 1, e.h * 0.55 + 2, e.z), (te = M < 700 ? 1.65 : 1.85));
      } else
        (F.copy(de()),
          (te = 1),
          E !== `power` &&
            ((F.y = 6),
            (F.z = E === `flue` ? -9 : 1),
            (F.x = E === `flue` ? 19 : E === `cooling` ? -27 : -19)));
    }
    function pe() {
      ((M = e.clientWidth), (N = e.clientHeight), o.setSize(M, N, !1), (c.aspect = M / N));
      let t = Math.max(57, (M < 700 ? 143 : 189) / c.aspect);
      ((c.fov = (2 * Math.atan(t / (2 * ee.length())) * 180) / Math.PI), fe(), T || P.copy(F), ve());
    }
    function me(e) {
      for (let e of re) (e.material.dispose(), (e.material = e.userData.baseMaterial));
      if (((re = []), (T = e), (j = 0), fe(), (S.visible = !!e), e)) {
        let n = r[e],
          i = t.find((t) => t.id === e);
        C.material.color.set(i ? (i.level === `预警` ? `#ffc26f` : `#91c8ff`) : `#76eed3`);
        for (let t of f)
          t.userData.id === e &&
            ((t.userData.baseMaterial = t.material),
            (t.material = t.material.clone()),
            t.material.emissive
              ? (t.material.emissive.copy(C.material.color), (t.material.emissiveIntensity = 0.36))
              : t.material.color.lerp(C.material.color, 0.38),
            re.push(t));
        (S.position.set(n.x, 0.5, n.z),
          S.scale.setScalar(
            [`tower`, `sub`].includes(e) ? 10 : e.startsWith(`boiler`) || e.startsWith(`turbine`) ? 7 : 3.9,
          ));
      }
      (ce(), ve());
    }
    function he(e) {
      (E !== e && (j = 0), (E = e), fe());
      for (let t of x) t.g.visible = t.m === e;
      (ce(), ve());
    }
    function ge(e) {
      ((D = e), (j = 0), (k = 0), ve());
    }
    function _e(e) {
      O = 0;
      let t = k ? Math.min((e - k) / 1e3, 0.25) : 0.016;
      ((k = e), D && ((A += t), (j = Math.max(0, j - t * 0.64))));
      let n = D ? 1 - Math.exp(-t * 6) : 1;
      (P.lerp(F, n),
        (L += (te - L) * n),
        ie.lerp(ae, n),
        c.position.copy(P).add(ie),
        (c.position.x += j * j * 12),
        (c.position.y += j * 4),
        c.lookAt(P),
        (c.zoom = L * (1 - j * 0.09)),
        c.updateProjectionMatrix(),
        c.updateMatrixWorld());
      for (let { s: e, src: t, phase: n, a: r } of v) {
        let [i, a, o, s, c] = t,
          l = (n + A * 0.043 * c) % 1;
        e.position.set(
          i - l * l * (s * 4.2 + 7) + Math.sin(r + l * 4) * s * 0.26,
          a + l * (s * 2 + 7),
          o + Math.cos(r) * s * 0.3,
        );
        let u = s * (1.65 + l * 2.8) + l * 3;
        (e.scale.set(u * 1.25, u, 1),
          (e.material.opacity =
            (0.51 + 0.39 * Math.sin(l * Math.PI)) * (1 - l) ** 0.8 * Math.min(1, (l + 0.04) * 8)));
      }
      for (let e of x)
        e.g.visible &&
          e.pulses.forEach((t, n) =>
            t.position.copy(e.curve.getPoint(((A * 4.5) / e.length + n / e.pulses.length) % 1)),
          );
      g.material.opacity = 0.18 + 0.82 * Math.min(1, (1 - j) * 2.8);
      for (let e of x)
        if (e.g.visible) for (let t of e.g.children) t.visible = !j || 1 - j >= (t.userData.igniteAt ?? 0.36);
      (o.render(s, c), ue(), D && !document.hidden && ve());
    }
    function ve() {
      O ||= requestAnimationFrame(_e);
    }
    function ye(t) {
      let n = e.getBoundingClientRect();
      return (
        I.setFromCamera({ x: ((t.clientX - n.left) / M) * 2 - 1, y: 1 - ((t.clientY - n.top) / N) * 2 }, c),
        I.intersectObjects(f, !1)[0]?.object.userData.id
      );
    }
    let be = e.querySelector(`.hover-tip`);
    return (
      (o.domElement.onpointermove = (e) => {
        let t = ye(e);
        ((o.domElement.style.cursor = t ? `pointer` : `default`),
          (be.hidden = !t),
          t &&
            ((be.textContent = r[t].owner + ` · ` + r[t].name),
            (be.style.left = Math.min(M - 164, e.offsetX + 15) + `px`),
            (be.style.top = e.offsetY + 15 + `px`)));
      }),
      (o.domElement.onpointerleave = () => {
        be.hidden = !0;
      }),
      (o.domElement.onclick = (e) => {
        let t = ye(e);
        t && ((be.hidden = !0), i(t));
      }),
      document.addEventListener(`visibilitychange`, () => {
        ((k = 0), document.hidden || ve());
      }),
      new ResizeObserver(pe).observe(e),
      pe(),
      P.copy(F),
      he(`power`),
      { setSelection: me, setFilter: he, setMotion: ge }
    );
  }
  Object.assign(window.ChengchuanRuntime, { Ll });
})();
