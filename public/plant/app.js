(function () {
  "use strict";
  const { Ll, Rl, e, n, r, t } = window.ChengchuanRuntime;
  var zl = {
      clock: `<circle cx="12" cy="12" r="8.5"/><path d="M12 6.5v5.7l3.6 2.2"/>`,
      screen: `<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>`,
      index: `<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>`,
      arrow: `<path d="m9 6 6 6-6 6"/>`,
      down: `<path d="m6 9 6 6 6-6"/>`,
      close: `<path d="m6 6 12 12M18 6 6 18"/>`,
      bolt: `<path d="m13 2-8 12h6l-1 8 9-13h-6z"/>`,
      trend: `<path d="M3 4v16h18M5 15l5-5 4 3 6-8"/>`,
      bar: `<path d="M3 20h18M6 17v-7h2v7m4 0V4h2v13m4 0v-9h2v9"/>`,
      bell: `<path d="M4 17h16l-2-3V9a6 6 0 0 0-12 0v5zM10 20h4"/>`,
      alert: `<path d="m12 3 10 17H2zM12 9v4m0 2v1"/>`,
      info: `<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>`,
      wind: `<path d="M2 8h12c5 0 5-6 1-6M2 12h17c5 0 4 7 0 6M2 16h7c4 0 4 5 1 5"/>`,
      turbine: `<path d="M2 16h20M4 16V9l3-2v9m0-7 8-4v11m0-9 4 2v7M2 19h20M10 9v4m2-5v5M19 14h3"/>`,
      link: `<path d="M3 17h5V7h8v10h5"/><circle cx="3" cy="17" r="1"/><circle cx="21" cy="17" r="1"/>`,
      focus: `<path d="M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5"/><circle cx="12" cy="12" r="3"/>`,
      grid: `<path d="M3 18v-6l5 3v-6l6 4V6h3l2 12zM3 21h18"/>`,
    },
    Bl = (e, t = 16) =>
      `<svg width="` +
      t +
      `" height="` +
      t +
      `" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
      zl[e] +
      `</svg>`,
    Vl = (e) => e.toLocaleString(`en-US`),
    Hl = matchMedia(`(prefers-reduced-motion: reduce)`),
    Ul = !Hl.matches && localStorage.getItem(`cc-motion`) !== `off`,
    Wl = null;
  (document.documentElement.classList.toggle(`entrance`, Ul),
    (document.querySelector(`#app`).innerHTML = `
<header><div class="brand"><img src="${"./assets/mark-BVf4M9hb.svg"}" alt=""><div><h1>${e.name}</h1><div class="brand-en">CHENGCHUAN POWER STATION</div></div></div>
 <div class="header-right"><span class="demo"><b></b>演示数据</span><div class="date">${Bl(`clock`)}<span>${e.date}</span><strong>${e.time}</strong></div><div class="controls"><button id="motion" role="switch">动态效果 <i></i></button><button id="full" title="进入全屏" aria-label="进入全屏">${Bl(`screen`, 18)}</button></div></div>
</header>
<main>
 <section class="hero" aria-label="全厂运行全景"><div class="scene"><div class="labels"></div><div class="hover-tip" hidden></div></div>
 <div class="shade"></div>
 <div class="readout"><div class="section-eyebrow"><i></i>全厂运行总览</div><div class="power-label">全厂有功功率</div>
 <div class="power"><strong>${Vl(e.power)}</strong><em>MW</em></div>
 <div class="load-line"><span>负荷率</span><b>${e.load}<small>%</small></b></div><div class="load-meter"><i style="width:${e.load}%"></i></div>
 <div class="stat-line"><span>当日累计发电量</span><b>${Vl(e.energy)} <small>MWh</small></b></div>
 <div class="stat-line"><span>当日供电煤耗</span><b>${e.coal} <small>g/kWh</small></b></div></div>
 <div class="index-wrap"><button id="indexbtn" aria-expanded="false">${Bl(`index`)}设备索引${Bl(`down`, 13)}</button><div class="index-menu" hidden></div></div>
 <div class="compass"><b>N</b><svg viewBox="0 0 42 42" width="39" height="39"><circle cx="21" cy="21" r="18" fill="none" stroke="currentColor" opacity=".36"/><path d="m27 6-2 20-9-5z" fill="#d8e5ee"/><path d="m15 36 10-10-9-5z" fill="#637588"/></svg></div>
 <div class="routebar"><span class="route-title">${Bl(`link`)}工艺线路</span><div class="filters">${Object.entries(
   n,
 )
   .map(
     ([e, t]) =>
       `<button data-medium="` + e + `" style="--mc:` + t.color + `"><i></i>` + t.name + `</button>`,
   )
   .join(``)}</div></div>
 <div class="route-caption"></div><aside class="details" aria-label="设备详情" hidden></aside></section>
 <section class="strip" aria-label="机组与环保监测">
 ${e.units.map((t) => `<button class="unit" data-unit="${t.id}"><span class="unit-icon">${Bl(`turbine`, 29)}</span><div><div class="unit-title">${t.id} 号机组 <span class="status ${t.id === 2 ? `warn` : ``}">${t.id === 1 ? `<i></i>` : Bl(`alert`, 12)}${t.status}</span></div><div class="unit-reading">${t.power} <small>MW</small><i></i><span>额定 ${e.unitCapacity} MW</span></div></div></button>`).join(``)}
 <div class="environment"><div class="env-head">${Bl(`wind`, 18)}<span>环保监测</span></div><div class="env-values">${e.emissions.map(([e, t]) => `<div><label>${e}</label><strong>${t}</strong><small>mg/m³</small></div>`).join(``)}</div></div></section>
 <div class="analysis">
 <section class="card trend"><div class="card-head"><h2>${Bl(`trend`, 18)}有功功率趋势</h2><span>当日 <b> / </b> MW</span></div><div class="graph" id="hourly"></div></section>
 <section class="card"><div class="card-head"><h2>${Bl(`bar`, 18)}七日发电量</h2><span>MWh</span></div><div class="graph" id="daily"></div></section>
 <section class="card alarms"><div class="card-head"><h2>${Bl(`bell`, 18)}当前告警</h2><div class="counts"><span>${t.filter((e) => e.level === `预警`).length} 预警</span><span>${t.filter((e) => e.level === `提示`).length} 提示</span></div></div><div class="alarm-list">${t.map((e) => `<button class="alarm-row ${e.level === `提示` ? `info` : ``}" data-alarm="${e.id}"><span class="severity">${Bl(e.level === `预警` ? `alert` : `info`, 13)}${e.level}</span><div class="alarm-copy"><strong>${e.name}</strong><span>${e.description} · ${e.value}</span></div><time>${e.time}</time>${Bl(`arrow`, 13)}</button>`).join(``)}</div></section>
 </div></main>
 <footer><span><b class="signal"><i></i><i></i><i></i></b>运行数据已载入<a class="back-blog" href="../">← 返回博客</a></span><span>装机容量 <b>${e.units.length} × ${e.unitCapacity} MW</b><i></i>总装机 <b>${Vl(e.capacity)} MW</b></span></footer>`));
  var Gl = (e) => document.querySelector(e),
    Kl = (e) => [...document.querySelectorAll(e)];
  (Rl(Gl(`#hourly`), !1), Rl(Gl(`#daily`), !0));
  var ql;
  try {
    ql = Ll(Gl(`.scene`), Zl, Ul);
  } catch (error) {
    console.warn('Power-station scene unavailable:', error);
    const notice = document.createElement('p');
    notice.className = 'scene-unavailable';
    notice.setAttribute('role', 'status');
    notice.textContent = '三维场景暂不可用，请使用支持 WebGL 2 的浏览器。仍可查看图表和设备数据。';
    Gl('.scene').append(notice);
    ql = { setSelection() {}, setFilter() {}, setMotion() {} };
  }
  function Jl() {
    (document.documentElement.classList.toggle(`still`, !Ul),
      Gl(`#motion`).setAttribute(`aria-checked`, Ul),
      ql.setMotion(Ul));
  }
  function Yl(e) {
    ((Gl(`.index-menu`).hidden = !e), Gl(`#indexbtn`).setAttribute(`aria-expanded`, e));
  }
  Gl(`.index-menu`).innerHTML = [`共用`, `1 号机组`, `2 号机组`]
    .map(
      (e) =>
        `<h3>` +
        e +
        `</h3><div>` +
        Object.values(r)
          .filter((t) => t.owner === e)
          .map((e) => `<button data-index="` + e.id + `">` + e.name + `</button>`)
          .join(``) +
        `</div>`,
    )
    .join(``);
  function Xl(e) {
    (ql.setFilter(e),
      Kl(`[data-medium]`).forEach((t) => t.setAttribute(`aria-pressed`, t.dataset.medium === e)),
      (Gl(`.route-caption`).textContent = n[e].route));
  }
  function Zl(e) {
    ((Wl = e), Yl(!1));
    let n = r[e],
      i = Gl(`.details`);
    if ((Gl(`.hero`).classList.toggle(`focused`, !!e), e)) {
      let r = t.find((t) => t.id === e);
      (Xl({ 燃料: `fuel`, 发电: `power`, 汽水: `steam`, 冷却: `cooling`, 烟气: `flue` }[n.system]),
        (i.innerHTML = `<div class="detail-top">${Bl(`focus`)}设备定位<button class="close" aria-label="关闭详情">${Bl(`close`, 17)}</button></div>
 <h2>${n.name}</h2><div class="detail-meta">${n.owner} <i> / </i> ${n.system}系统</div><div class="d-status ${r ? (r.level === `预警` ? `warn` : `info`) : ``}">${r ? Bl(r.level === `预警` ? `alert` : `info`, 14) : `<b>●</b>`}${r ? r.level : `运行正常`}</div>
 <div class="params">${Object.entries(n.parameters)
   .map(([e, t]) => `<div><span>` + e + `</span><strong>` + t + `</strong></div>`)
   .join(``)}</div>
 <div class="related"><label>相关告警</label>${r ? `<div><time>` + r.time + `</time> ` + r.description + ` · ` + r.value + `</div>` : `<div>无当前告警</div>`}</div>`),
        (i.hidden = !1),
        (Gl(`.close`).onclick = () => Zl(null)));
    } else ((i.hidden = !0), Xl(`power`));
    (ql.setSelection(e),
      Kl(`[data-alarm]`).forEach((t) => t.setAttribute(`aria-pressed`, t.dataset.alarm === e)),
      Kl(`[data-index]`).forEach((t) => t.setAttribute(`aria-pressed`, t.dataset.index === e)));
  }
  (Kl(`[data-medium]`).forEach(
    (e) =>
      (e.onclick = () => {
        (Wl && Zl(null), Xl(e.dataset.medium));
      }),
  ),
    Kl(`[data-index]`).forEach((e) => (e.onclick = () => Zl(e.dataset.index))),
    Kl(`[data-alarm]`).forEach((e) => (e.onclick = () => Zl(e.dataset.alarm))),
    Kl(`[data-unit]`).forEach((e) => (e.onclick = () => Zl(`gen` + e.dataset.unit))),
    (Gl(`#indexbtn`).onclick = () => Yl(Gl(`.index-menu`).hidden)),
    document.addEventListener(`click`, (e) => {
      e.target.closest(`.index-wrap`) || Yl(!1);
    }),
    document.addEventListener(`keydown`, (e) => {
      e.key === `Escape` && (Gl(`.index-menu`).hidden ? Wl && Zl(null) : (Yl(!1), Gl(`#indexbtn`).focus()));
    }),
    (Gl(`#motion`).onclick = () => {
      ((Ul = !Ul), localStorage.setItem(`cc-motion`, Ul ? `on` : `off`), Jl());
    }),
    (Hl.onchange = () => {
      ((Ul = !Hl.matches && localStorage.getItem(`cc-motion`) !== `off`), Jl());
    }),
    (Gl(`#full`).onclick = async () => {
      document.fullscreenElement
        ? await document.exitFullscreen()
        : await document.documentElement.requestFullscreen();
    }),
    (document.onfullscreenchange = () => {
      let e = document.fullscreenElement ? `退出全屏` : `进入全屏`;
      ((Gl(`#full`).title = e), Gl(`#full`).setAttribute(`aria-label`, e));
    }),
    Gl(`#motion`).setAttribute(`aria-checked`, Ul),
    document.documentElement.classList.toggle(`still`, !Ul),
    Xl(`power`));
})();
