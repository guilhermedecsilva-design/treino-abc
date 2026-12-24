/* Treino ABC: lógica do app. Tudo fica no armazenamento deste navegador; nada é enviado a servidores. */
{
  document.documentElement.classList.remove('nojs');
  var BOOT = JSON.parse(document.getElementById('dados-app').textContent);
  var AD = BOOT.anim, CFG = BOOT.cfg, NOMES = CFG.NOMES, ETAPAS = CFG.ETAPAS, EXN = CFG.EXN, EXI = CFG.EXI;
  var ORDEM = ['A', 'B', 'C'], KEY = 'treino_abc_v1';

  /* ---------- armazenamento local ---------- */
  var ST = { v: 1, reg: {}, fila: {}, perfil: {}, notas: {}, backup: null };
  var salvoOk = true;
  try {
    var o = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (o && typeof o === 'object') {
      ST.reg = o.reg || {}; ST.fila = o.fila || {}; ST.perfil = o.perfil || {}; ST.notas = o.notas || {}; ST.backup = o.backup || null;
    }
  } catch (e) { salvoOk = false; }
  function salvar() {
    try { localStorage.setItem(KEY, JSON.stringify(ST)); salvoOk = true; }
    catch (e) { salvoOk = false; status('Não foi possível salvar neste navegador. Exporte um backup e verifique o espaço do aparelho.'); }
  }
  function status(t) { document.getElementById('lg-status').textContent = t; }
  function pedirPersistencia() {
    if (!(navigator.storage && navigator.storage.persist)) return;
    navigator.storage.persisted().then(function (p) { return p || navigator.storage.persist(); }).then(atualizarPersist, function () {});
  }
  function atualizarPersist(p) {
    var el = document.getElementById('st-pers');
    if (!el) return;
    el.textContent = p ? 'O navegador marcou estes dados como persistentes: ele não os apaga sozinho para liberar espaço.'
      : 'O navegador ainda não marcou estes dados como persistentes. Instalar o app na tela inicial costuma resolver; enquanto isso, mantenha o backup em dia.';
  }

  /* ---------- datas ---------- */
  function pad(n) { return ('0' + n).slice(-2); }
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function ddmm(s) { var p = s.split('-'); return p[2] + '/' + p[1]; }
  function dias(a, b) { var x = a.split('-'), y = b.split('-'); return Math.round((Date.UTC(+y[0], +y[1] - 1, +y[2]) - Date.UTC(+x[0], +x[1] - 1, +x[2])) / 86400000); }
  function semana() { return ST.fila.inicio ? Math.floor(dias(ST.fila.inicio, hoje()) / 7) + 1 : null; }

  /* ---------- fila, ciclo e abas ---------- */
  function proximo() { return ST.fila.ultimo ? ORDEM[(ORDEM.indexOf(ST.fila.ultimo) + 1) % 3] : 'A'; }
  function mostrar(id) {
    document.querySelectorAll('.tab').forEach(function (t) { var on = t.getAttribute('data-p') === id; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
    document.querySelectorAll('.panel').forEach(function (p) { p.classList.toggle('on', p.id === 'p' + id); });
    if (id === 'E') desenharEvolucao();
  }
  function atualizar() {
    var n = proximo();
    document.getElementById('letra').textContent = n;
    document.getElementById('pn').textContent = 'Treino ' + n + ' · ' + NOMES[n];
    document.getElementById('ult').textContent = ST.fila.ultimo ? ('Último concluído: ' + ST.fila.ultimo + ' em ' + ddmm(ST.fila.data)) : 'Nenhum treino registrado ainda: comece pelo A.';
    document.getElementById('feito').textContent = 'Concluí o treino ' + n;
    var w = semana(), el = document.getElementById('etapa'), e = null, b = document.createElement('b'), sp = document.createElement('span');
    el.textContent = '';
    if (w === null) { b.textContent = 'Ciclo de 12 semanas: começa no primeiro treino concluído. Etapa inicial: ' + ETAPAS[0][2] + '. '; sp.textContent = ETAPAS[0][3]; }
    else {
      ETAPAS.forEach(function (x) { if (w >= x[0] && w <= x[1]) e = x; });
      if (e) { b.textContent = 'Semana ' + w + ' de 12 · ' + e[2] + '. '; sp.textContent = e[3]; }
      else { b.textContent = 'Semana ' + w + ': '; sp.textContent = 'ciclo de 12 semanas concluído. Hora de reavaliar e montar a próxima série.'; }
    }
    el.appendChild(b); el.appendChild(sp);
    statusBackup();
  }
  function temRegistros() { return Object.keys(ST.reg).some(function (k) { return (ST.reg[k].hist || []).length; }); }
  function statusBackup() {
    var t;
    if (!temRegistros()) t = salvoOk ? 'Registros guardados só neste celular.' : 'Não foi possível acessar o armazenamento deste navegador.';
    else if (!ST.backup) t = 'Registros guardados só neste celular. Nenhum backup feito ainda: exporte um na aba Dados.';
    else {
      var d = dias(ST.backup, hoje());
      t = 'Último backup em ' + ddmm(ST.backup) + (d > 30 ? ': já passou de 30 dias, exporte um novo na aba Dados.' : '.');
    }
    status(t);
    var bk = document.getElementById('bk-st'); if (bk) bk.textContent = ST.backup ? 'Último backup exportado em ' + ddmm(ST.backup) + '.' : 'Nenhum backup exportado ainda.';
  }
  function marcar(t) {
    if (!ST.fila.inicio) ST.fila.inicio = hoje();
    ST.fila.ultimo = t; ST.fila.data = hoje(); ST.fila.ts = Date.now();
    salvar(); pedirPersistencia(); atualizar(); mostrar(proximo());
  }
  document.getElementById('feito').addEventListener('click', function () { marcar(proximo()); window.scrollTo(0, 0); });
  document.querySelectorAll('.mini[data-t]').forEach(function (m) { m.addEventListener('click', function () { marcar(m.getAttribute('data-t')); }); });
  document.getElementById('reini').addEventListener('click', function () { ST.fila.inicio = hoje(); ST.fila.ts = Date.now(); salvar(); atualizar(); });
  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () { mostrar(t.getAttribute('data-p')); });
    t.addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      var l = [].slice.call(document.querySelectorAll('.tab')), i = l.indexOf(t);
      var nx = l[(i + (ev.key === 'ArrowRight' ? 1 : l.length - 1)) % l.length]; nx.focus(); mostrar(nx.getAttribute('data-p'));
    });
  });

  /* ---------- anotações por treino ---------- */
  document.querySelectorAll('.nota-t').forEach(function (ta) {
    var w = ta.getAttribute('data-w'), tm = null;
    ta.value = ST.notas[w] || '';
    ta.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { ST.notas[w] = ta.value.slice(0, 2000); salvar(); }, 400); });
  });

  /* ---------- registro de cargas ---------- */
  var logs = [].slice.call(document.querySelectorAll('.log'));
  function kgtx(v) { return String(v).replace('.', ',') + ' kg'; }
  function dica(el, e) {
    var lo = +el.dataset.lo, hi = +el.dataset.hi, k = el.dataset.kind, n = +el.dataset.n;
    var topo = e.r.length >= n && e.r.every(function (x) { return x >= hi; }), baixo = e.r.some(function (x) { return x < lo; });
    if (topo) return k === 'assist' ? 'Topo da faixa em todas as séries: no próximo treino, tire um pino de assistência.'
      : k === 'tempo' ? 'Topo da faixa: no próximo treino, some 5 a 10 segundos ou apoie uma anilha nas costas.'
      : 'Topo da faixa em todas as séries: no próximo treino, suba a carga no menor incremento.';
    if (baixo) return k === 'assist' ? 'Abaixo da faixa: mantenha a assistência até completar o mínimo em todas as séries.' : 'Abaixo da faixa: mantenha a carga até completar o mínimo em todas as séries.';
    return 'Dentro da faixa: tente uma repetição a mais no próximo treino.';
  }
  function desenharLog(el) {
    var ex = el.dataset.ex, r = ST.reg[ex], inp = el.querySelector('.lg-c'), sug = +el.dataset.sug;
    var v = r && r.carga != null ? r.carga : sug;
    if (document.activeElement !== inp && inp.value !== String(v)) inp.value = v;
    var h = r && r.hist ? r.hist : [], last = h.length ? h[h.length - 1] : null;
    el.querySelector('.lg-last').textContent = last ? ('Último: ' + ddmm(last.d) + ' · ' + kgtx(last.c) + ' · ' + last.r.join(', ') + '. ' + dica(el, last)) : 'Nenhum registro ainda.';
    var ol = el.querySelector('.lg-hist'); ol.textContent = '';
    h.slice(-10).reverse().forEach(function (e) { var li = document.createElement('li'); li.textContent = ddmm(e.d) + ' · ' + kgtx(e.c) + ' · ' + e.r.join(', '); ol.appendChild(li); });
    el.querySelector('.lg-hd').hidden = !h.length;
  }
  function juntar(a, b) {
    if (!a) return { ex: b.ex, carga: b.carga, ts: b.ts || 0, hist: (b.hist || []).slice(-200) };
    if (!b) return a;
    var m = {};
    (a.hist || []).forEach(function (e) { m[e.d] = e; });
    (b.hist || []).forEach(function (e) { if (!m[e.d] || (e.ts || 0) >= (m[e.d].ts || 0)) m[e.d] = e; });
    var hist = Object.keys(m).sort().map(function (k) { return m[k]; }).slice(-200);
    var novo = (b.ts || 0) >= (a.ts || 0) ? b : a;
    return { ex: a.ex || b.ex, carga: novo.carga != null ? novo.carga : a.carga, ts: Math.max(a.ts || 0, b.ts || 0), hist: hist };
  }
  logs.forEach(function (el) {
    var ex = el.dataset.ex;
    el.querySelector('.lg-b').addEventListener('click', function () {
      var lt = el.querySelector('.lg-last'), c = parseFloat(String(el.querySelector('.lg-c').value).replace(',', '.'));
      if (isNaN(c) || c < 0 || c > 1000) { lt.textContent = 'Informe a carga em kg (use 0 se for só o peso do corpo).'; return; }
      var reps = [];
      el.querySelectorAll('.lg-r').forEach(function (i) { var v = parseInt(i.value, 10); if (!isNaN(v) && v > 0 && v <= 1000) reps.push(v); });
      if (!reps.length) { lt.textContent = 'Preencha as repetições de pelo menos uma série.'; return; }
      var d = hoje(), now = Date.now(), r = ST.reg[ex] || { ex: ex, hist: [] };
      r.hist = (r.hist || []).filter(function (e) { return e.d !== d; });
      r.hist.push({ d: d, c: c, r: reps, ts: now }); r.hist = r.hist.slice(-200); r.carga = c; r.ts = now; r.ex = ex;
      ST.reg[ex] = r; salvar(); pedirPersistencia();
      el.querySelectorAll('.lg-r').forEach(function (i) { i.value = ''; });
      desenharLog(el); statusBackup();
    });
  });

  /* ---------- evolução ---------- */
  var EV = { ex: null, m: 'carga' };
  var svgNS = 'http://www.w3.org/2000/svg';
  function sel(tag, at) { var e = document.createElementNS(svgNS, tag); for (var k in at) e.setAttribute(k, at[k]); return e; }
  function serie(ex, m) {
    var h = (ST.reg[ex] && ST.reg[ex].hist) || [];
    return h.map(function (e) { return { d: e.d, y: m === 'carga' ? e.c : e.r.reduce(function (s, x) { return s + x; }, 0), e: e }; });
  }
  function ticks(a, b) {
    if (a === b) { a = a - 1; b = b + 1; }
    var span = b - a, st = Math.pow(10, Math.floor(Math.log10(span / 3)));
    [1, 2, 2.5, 5, 10].some(function (k) { if (span / (st * k) <= 4) { st = st * k; return true; } return false; });
    var t = [], v = Math.floor(a / st) * st;
    while (v <= b + 1e-9) { t.push(+v.toFixed(2)); v += st; }
    if (t[t.length - 1] < b) t.push(+(t[t.length - 1] + st).toFixed(2));
    return t;
  }
  function desenharEvolucao() {
    var selx = document.getElementById('ev-ex');
    var comDados = Object.keys(EXI).filter(function (k) { return ST.reg[k] && (ST.reg[k].hist || []).length; });
    var antigos = Object.keys(ST.reg).filter(function (k) { return !EXI[k] && (ST.reg[k].hist || []).length; });
    var todos = Object.keys(EXI).concat(antigos);
    if (!selx.options.length || selx.options.length !== todos.length) {
      selx.textContent = '';
      todos.forEach(function (k) { var op = document.createElement('option'); op.value = k; op.textContent = (EXN[k] || k) + (EXI[k] ? ' (' + EXI[k].w + ')' : ' (saiu da série)'); selx.appendChild(op); });
    }
    if (!EV.ex) EV.ex = comDados[0] || todos[0];
    selx.value = EV.ex;
    grafico();
    var ul = document.getElementById('ev-list'); ul.textContent = '';
    comDados.concat(antigos).forEach(function (k) {
      var s = serie(k, 'carga'), li = document.createElement('li'), n = document.createElement('span'), d = document.createElement('span');
      li.tabIndex = 0; n.className = 'n'; d.className = 'd';
      n.textContent = EXN[k] || k;
      var f = s[0].y, l = s[s.length - 1].y, dif = l - f;
      d.textContent = s.length + (s.length > 1 ? ' registros · ' : ' registro · ') + kgtx(f) + (s.length > 1 ? ' para ' + kgtx(l) + ' (' + (dif >= 0 ? '+' : '−') + String(Math.abs(+dif.toFixed(1))).replace('.', ',') + ' kg)' : '');
      var sp = sel('svg', { viewBox: '0 0 90 34', 'aria-hidden': 'true' });
      if (s.length > 1) {
        var mn = Math.min.apply(null, s.map(function (p) { return p.y; })), mx = Math.max.apply(null, s.map(function (p) { return p.y; }));
        var pts = s.map(function (p, i) { return (4 + i * 82 / (s.length - 1)).toFixed(1) + ',' + (mx === mn ? 17 : 30 - (p.y - mn) / (mx - mn) * 26).toFixed(1); }).join(' ');
        sp.appendChild(sel('polyline', { points: pts, fill: 'none', stroke: '#1782A1', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      }
      li.appendChild(n); li.appendChild(d); li.appendChild(sp);
      var ir = function () { EV.ex = k; selx.value = k; grafico(); document.getElementById('ev-svg').scrollIntoView({ block: 'center' }); };
      li.addEventListener('click', ir); li.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ir(); } });
      ul.appendChild(li);
    });
    if (!comDados.length && !antigos.length) { var li0 = document.createElement('li'); li0.textContent = 'Ainda não há registros.'; ul.appendChild(li0); }
  }
  function grafico() {
    var svg = document.getElementById('ev-svg'), tip = document.getElementById('ev-tip'), nota = document.getElementById('ev-nota');
    svg.textContent = ''; tip.hidden = true;
    var W = svg.clientWidth || 320, H = 240, ml = 44, mr = 56, mt = 28, mb = 28;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var s = serie(EV.ex, EV.m), k = EXI[EV.ex] ? EXI[EV.ex].k : 'kg';
    nota.textContent = k === 'assist' && EV.m === 'carga' ? 'Na barra assistida, a carga é a assistência: quanto menor, mais força.'
      : EV.m === 'reps' ? 'Soma das repetições (ou segundos) de todas as séries do dia.' : '';
    var tb = document.querySelector('#ev-tab tbody'); tb.textContent = '';
    s.slice().reverse().forEach(function (p) {
      var tr = document.createElement('tr');
      [ddmm(p.d), kgtx(p.e.c), p.e.r.join(', ')].forEach(function (x) { var td = document.createElement('td'); td.textContent = x; tr.appendChild(td); });
      tb.appendChild(tr);
    });
    if (!s.length) {
      var t0 = sel('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', fill: '#6E7174', 'font-size': 14 }); t0.textContent = 'Registre este exercício para ver a evolução.'; svg.appendChild(t0); return;
    }
    var ys = s.map(function (p) { return p.y; }), tk = ticks(Math.min.apply(null, ys), Math.max.apply(null, ys)), y0 = tk[0], y1 = tk[tk.length - 1];
    var d0 = s[0].d, span = Math.max(7, dias(d0, s[s.length - 1].d));
    var X = function (d) { return ml + dias(d0, d) / span * (W - ml - mr); }, Y = function (v) { return mt + (1 - (v - y0) / (y1 - y0)) * (H - mt - mb); };
    tk.forEach(function (v) {
      svg.appendChild(sel('line', { x1: ml, x2: W - mr, y1: Y(v), y2: Y(v), stroke: '#E3E4E5', 'stroke-width': 1 }));
      var t = sel('text', { x: ml - 6, y: Y(v) + 4, 'text-anchor': 'end', fill: '#6E7174', 'font-size': 12 }); t.textContent = String(v).replace('.', ','); svg.appendChild(t);
    });
    var lx = [s[0].d]; if (s.length > 1) lx.push(s[s.length - 1].d);
    lx.forEach(function (d, i) { var t = sel('text', { x: X(d), y: H - 8, 'text-anchor': i ? 'end' : 'start', fill: '#6E7174', 'font-size': 12 }); t.textContent = ddmm(d); svg.appendChild(t); });
    var un = sel('text', { x: 4, y: 12, fill: '#6E7174', 'font-size': 12 }); un.textContent = EV.m === 'carga' ? 'kg' : 'total'; svg.appendChild(un);
    if (s.length > 1) svg.appendChild(sel('polyline', { points: s.map(function (p) { return X(p.d).toFixed(1) + ',' + Y(p.y).toFixed(1); }).join(' '), fill: 'none', stroke: '#1782A1', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    s.forEach(function (p, i) {
      var cx = X(p.d), cy = Y(p.y);
      svg.appendChild(sel('circle', { cx: cx, cy: cy, r: 4.5, fill: '#1782A1', stroke: '#fff', 'stroke-width': 2 }));
      var hit = sel('circle', { cx: cx, cy: cy, r: 16, fill: 'transparent', tabindex: 0, role: 'button', 'aria-label': ddmm(p.d) + ', ' + kgtx(p.e.c) + ', repetições ' + p.e.r.join(', ') });
      var mostrarTip = function () {
        tip.textContent = ddmm(p.d) + ' · ' + kgtx(p.e.c) + ' · ' + p.e.r.join(', ');
        tip.hidden = false;
        var bw = tip.offsetWidth, left = Math.max(0, Math.min(W - bw, cx - bw / 2));
        tip.style.left = left + 'px'; tip.style.top = Math.max(0, cy - 44) + 'px';
      };
      hit.addEventListener('pointerenter', mostrarTip); hit.addEventListener('click', mostrarTip); hit.addEventListener('focus', mostrarTip);
      hit.addEventListener('pointerleave', function () { tip.hidden = true; }); hit.addEventListener('blur', function () { tip.hidden = true; });
      svg.appendChild(hit);
      if (i === s.length - 1) { var t = sel('text', { x: cx + 8, y: cy + 4, fill: '#2B2E31', 'font-size': 13, 'font-weight': 600 }); t.textContent = EV.m === 'carga' ? kgtx(p.y) : String(p.y); svg.appendChild(t); }
    });
  }
  document.getElementById('ev-ex').addEventListener('change', function () { EV.ex = this.value; grafico(); });
  document.querySelectorAll('.seg-b').forEach(function (b) {
    b.addEventListener('click', function () {
      EV.m = b.getAttribute('data-m');
      document.querySelectorAll('.seg-b').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      grafico();
    });
  });
  new ResizeObserver(function () { if (document.getElementById('pE').classList.contains('on')) grafico(); }).observe(document.getElementById('ev-svg'));

  /* ---------- seus dados ---------- */
  function atualizarPerfil() {
    var id = +ST.perfil.idade, pe = +ST.perfil.peso, out = [], fc = null, pr = null;
    if (id >= 14 && id <= 99) { var fm = 208 - 0.7 * id; fc = Math.round(0.6 * fm) + ' a ' + Math.round(0.7 * fm) + ' batimentos por minuto'; out.push('Faixa do cardio moderado: ' + fc + ' (60 a 70% da frequência máxima estimada, de ' + Math.round(fm) + ').'); }
    if (pe >= 30 && pe <= 300) { pr = Math.round(1.6 * pe) + ' a ' + Math.round(2.2 * pe) + ' g por dia'; out.push('Proteína: ' + pr + '.'); }
    document.getElementById('pf-out').textContent = out.join(' ') || 'Preencha para ver as faixas.';
    document.querySelectorAll('.fc-faixa').forEach(function (e) { e.textContent = fc ? 'Sua faixa: ' + fc + '.' : 'Informe sua idade na aba Dados para ver a sua faixa de batimentos.'; });
    document.querySelectorAll('.prot-faixa').forEach(function (e) { e.textContent = pr ? 'Para você: ' + pr + '.' : 'Informe seu peso na aba Dados para ver em gramas.'; });
  }
  ['idade', 'peso'].forEach(function (k) {
    var inp = document.getElementById('pf-' + k);
    if (ST.perfil[k] != null) inp.value = ST.perfil[k];
    inp.addEventListener('change', function () { var v = parseFloat(String(inp.value).replace(',', '.')); if (isNaN(v)) delete ST.perfil[k]; else ST.perfil[k] = v; salvar(); atualizarPerfil(); });
  });

  /* ---------- backup ---------- */
  var DIA = /^\d{4}-\d{2}-\d{2}$/, IDOK = /^[a-z0-9_]{1,40}$/;
  function limparRegistro(id, x) {
    if (!IDOK.test(id) || !x || typeof x !== 'object' || !Array.isArray(x.hist)) return null;
    var hist = x.hist.filter(function (e) {
      return e && DIA.test(e.d) && typeof e.c === 'number' && isFinite(e.c) && e.c >= 0 && e.c <= 1000 &&
        Array.isArray(e.r) && e.r.length && e.r.length <= 12 && e.r.every(function (v) { return Number.isInteger(v) && v > 0 && v <= 1000; });
    }).map(function (e) { return { d: e.d, c: e.c, r: e.r.slice(), ts: typeof e.ts === 'number' ? e.ts : 0 }; });
    if (!hist.length) return null;
    var c = typeof x.carga === 'number' && isFinite(x.carga) ? x.carga : hist[hist.length - 1].c;
    return { ex: id, carga: c, ts: typeof x.ts === 'number' ? x.ts : 0, hist: hist };
  }
  function redesenhar() { logs.forEach(desenharLog); atualizar(); if (document.getElementById('pE').classList.contains('on')) desenharEvolucao(); }
  document.getElementById('bk-exp').addEventListener('click', function () {
    var dado = { app: 'treino-abc', v: 1, exportado: new Date().toISOString(), reg: ST.reg, fila: ST.fila, perfil: ST.perfil, notas: ST.notas };
    var blob = new Blob([JSON.stringify(dado, null, 1)], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'treino-abc-backup-' + hoje() + '.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    ST.backup = hoje(); salvar(); statusBackup();
    document.getElementById('bk-msg').textContent = 'Arquivo gerado. Guarde-o fora do celular, por exemplo no seu e-mail ou numa nuvem pessoal.';
  });
  document.getElementById('bk-imp').addEventListener('change', function () {
    var f = this.files && this.files[0], msg = document.getElementById('bk-msg'), inp = this;
    if (!f) return;
    if (f.size > 2000000) { msg.textContent = 'Arquivo grande demais para ser um backup deste app.'; inp.value = ''; return; }
    var rd = new FileReader();
    rd.onload = function () {
      var o = null; try { o = JSON.parse(rd.result); } catch (e) {}
      if (!o || o.app !== 'treino-abc' || typeof o.reg !== 'object') { msg.textContent = 'Este arquivo não é um backup do Treino ABC.'; inp.value = ''; return; }
      var n = 0;
      Object.keys(o.reg).forEach(function (k) { var x = limparRegistro(k, o.reg[k]); if (x) { ST.reg[k] = juntar(ST.reg[k], x); n += x.hist.length; } });
      if (o.fila && typeof o.fila === 'object' && (o.fila.ts || 0) > (ST.fila.ts || 0) && ORDEM.indexOf(o.fila.ultimo) >= 0 && DIA.test(o.fila.data || '') && DIA.test(o.fila.inicio || '')) {
        ST.fila = { ultimo: o.fila.ultimo, data: o.fila.data, inicio: o.fila.inicio, ts: o.fila.ts };
      }
      if (o.perfil && typeof o.perfil === 'object') ['idade', 'peso'].forEach(function (k) { if (ST.perfil[k] == null && typeof o.perfil[k] === 'number') ST.perfil[k] = o.perfil[k]; });
      if (o.notas && typeof o.notas === 'object') ORDEM.forEach(function (w) { if (!ST.notas[w] && typeof o.notas[w] === 'string') ST.notas[w] = o.notas[w].slice(0, 2000); });
      salvar(); redesenhar(); atualizarPerfil();
      document.querySelectorAll('.nota-t').forEach(function (ta) { ta.value = ST.notas[ta.getAttribute('data-w')] || ''; });
      msg.textContent = 'Backup importado: ' + n + (n === 1 ? ' registro juntado' : ' registros juntados') + ' aos deste celular.'; inp.value = '';
    };
    rd.readAsText(f);
  });
  function semAcento(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
  document.getElementById('im-btn').addEventListener('click', function () {
    var txt = document.getElementById('im-txt').value, msg = document.getElementById('im-msg'), mapa = {}, n = 0, ign = 0, ano = new Date().getFullYear();
    Object.keys(EXN).forEach(function (k) { mapa[semAcento(EXN[k])] = k; });
    txt.split(/\r?\n/).forEach(function (l) {
      var p = l.split(';'); if (p.length < 4 || /^exerc/i.test(semAcento(p[0]))) return;
      var id = mapa[semAcento(p[0])], dm = p[1].trim().split('/');
      var c = parseFloat(p[2].replace(',', '.')), r = p[3].trim().split(/\s+/).map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x > 0 && x <= 1000; });
      if (!id || dm.length < 2 || isNaN(c) || c < 0 || c > 1000 || !r.length) { ign++; return; }
      var d = ano + '-' + pad(+dm[1]) + '-' + pad(+dm[0]); if (d > hoje()) d = (ano - 1) + '-' + pad(+dm[1]) + '-' + pad(+dm[0]);
      if (!DIA.test(d)) { ign++; return; }
      ST.reg[id] = juntar(ST.reg[id], { ex: id, carga: c, ts: 0, hist: [{ d: d, c: c, r: r, ts: 0 }] }); n++;
    });
    salvar(); redesenhar();
    msg.textContent = n ? ('Histórico importado: ' + n + (n === 1 ? ' registro' : ' registros') + (ign ? '; ' + ign + (ign === 1 ? ' linha não reconhecida ficou de fora.' : ' linhas não reconhecidas ficaram de fora.') : '.')) : 'Nenhum registro reconhecido. Cole o texto copiado na página antiga, com as linhas separadas por ponto e vírgula.';
  });
  var armado = false, ap = document.getElementById('apagar');
  ap.addEventListener('click', function () {
    var msg = document.getElementById('ap-msg');
    if (!armado) { armado = true; ap.classList.add('armado'); ap.textContent = 'Toque de novo para apagar tudo'; msg.textContent = 'Isso apaga registros, fila, anotações e seus dados deste celular. Exporte um backup antes.'; setTimeout(function () { armado = false; ap.classList.remove('armado'); ap.textContent = 'Apagar todos os dados deste celular'; }, 6000); return; }
    try { localStorage.removeItem(KEY); } catch (e) {}
    ST = { v: 1, reg: {}, fila: {}, perfil: {}, notas: {}, backup: null };
    armado = false; ap.classList.remove('armado'); ap.textContent = 'Apagar todos os dados deste celular';
    document.querySelectorAll('.nota-t').forEach(function (ta) { ta.value = ''; });
    ['idade', 'peso'].forEach(function (k) { document.getElementById('pf-' + k).value = ''; });
    redesenhar(); atualizarPerfil(); msg.textContent = 'Dados apagados deste celular.';
  });

  /* ---------- animações 3D ---------- */
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function ease(x) { return 0.5 - 0.5 * Math.cos(Math.PI * x); }
  function fase(t, tm) {
    var c = tm[0] + tm[1] + tm[2] + tm[3]; t = t % c;
    if (t < tm[0]) return [0, 0]; t -= tm[0]; if (t < tm[1]) return [1, ease(t / tm[1])]; t -= tm[1];
    if (t < tm[2]) return [2, 1]; t -= tm[2]; return [3, 1 - ease(t / tm[3])];
  }
  function rot(tm) { var s = function (x) { return String(Math.round(x * 2) / 2).replace('.', ','); }; return ['pausa alongado', 'força · ' + s(tm[1]) + ' s', 'segura', 'volta · ' + Math.round(tm[3]) + ' s']; }
  var cenas = [], escala = 2, lentos = 0;
  function iniciar3D() {
    var fases = [].slice.call(document.querySelectorAll('.fase'));
    if (typeof V3D === 'undefined' || typeof EX3D === 'undefined' || typeof CORPO === 'undefined') { fases.forEach(function (f) { f.textContent = 'animação indisponível; recarregue a página'; }); return; }
    V3D.aoCarregar = function () { cenas.forEach(function (c) { c.sujo = true; }); };
    document.querySelectorAll('canvas.v3').forEach(function (cv) {
      var nome = cv.getAttribute('data-ex'), d = AD[nome], cam = EX3D[nome] && EX3D[nome].cam; if (!d || !cam) return;
      var fig = cv.closest('.fig'), v = new V3D(cv, nome);
      var c = { cv: cv, v: v, d: d, t: d.tm ? d.tm[0] + d.tm[1] + d.tm[2] : 0, play: !!d.tm && !RM, vis: false, sujo: true, ph: -1, feito: 0,
        fase: fig.querySelector('.fase'), btn: fig.querySelector('.pp'), rot: d.tm ? rot(d.tm) : null };
      function marcarBtn() { if (!c.btn) return; c.btn.classList.toggle('paused', !c.play); c.btn.setAttribute('aria-label', c.play ? 'Pausar animação' : 'Iniciar animação'); }
      function alternar() { if (!d.tm) return; c.play = !c.play; marcarBtn(); }
      if (c.btn) { c.btn.addEventListener('click', alternar); if (!d.tm) c.btn.hidden = true; }
      marcarBtn();
      fig.querySelectorAll('.vw').forEach(function (b) {
        b.addEventListener('click', function () {
          var k = b.getAttribute('data-v');
          if (k === 'lado') v.setCam(0, 6); else if (k === 'frente') v.setCam(-90, 8); else if (k === 'costas') v.setCam(90, 8); else v.setCam(cam[0], cam[1]);
          c.sujo = true;
        });
      });
      var arr = null;
      cv.addEventListener('pointerdown', function (e) { arr = { x: e.clientX, y: e.clientY, yaw: v.yaw, pitch: v.pitch, mov: false, tipo: e.pointerType }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
      cv.addEventListener('pointermove', function (e) {
        if (!arr) return;
        var dx = e.clientX - arr.x, dy = e.clientY - arr.y;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) arr.mov = true;
        v.yaw = arr.yaw + dx * 0.012;
        if (arr.tipo === 'mouse') v.pitch = Math.max(-0.1, Math.min(1.25, arr.pitch + dy * 0.008));
        c.sujo = true;
      });
      cv.addEventListener('pointerup', function () { if (arr && !arr.mov) alternar(); arr = null; });
      cv.addEventListener('pointercancel', function () { arr = null; });
      if (d.tm) c.fase.textContent = '';
      cenas.push(c);
    });
    var ro = new ResizeObserver(function () { cenas.forEach(medir); });
    cenas.forEach(function (c) { ro.observe(c.cv); });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { cenas.forEach(function (c) { if (c.cv === en.target) { c.vis = en.isIntersecting; if (c.vis) { medir(c); c.sujo = true; } } }); }); });
      cenas.forEach(function (c) { io.observe(c.cv); });
    } else cenas.forEach(function (c) { c.vis = true; });
    requestAnimationFrame(quadro);
  }
  function medir(c) {
    var w = c.cv.clientWidth; if (!w) return;
    var W = Math.round(w * Math.min(escala, window.devicePixelRatio || 1));
    if (c.cv.width !== W || c.cv.height !== W) { c.cv.width = W; c.cv.height = W; c.sujo = true; }
  }
  /* desenha só o que está na tela, a no máximo 30 quadros por segundo para poupar bateria */
  var ult = null;
  function quadro(ts) {
    var real = ult === null ? 0 : ts - ult, dt = Math.min(0.1, real / 1000); ult = ts;
    /* aparelho lento: reduz a resolução em vez de travar */
    if (real > 70 && real < 1000) { if (++lentos > 25 && escala > 1) { escala = escala > 1.5 ? 1.4 : 1; lentos = 0; cenas.forEach(medir); } } else if (lentos > 0) lentos -= 0.5;
    for (var i = 0; i < cenas.length; i++) {
      var c = cenas[i];
      if (!c.vis) continue;
      if (c.play) c.t += dt;
      if (!c.sujo && (!c.play || ts - c.feito < 30)) continue;
      var f = c.d.tm ? fase(c.t, c.d.tm) : [0, 1];
      try { c.v.set(f[1]); c.v.draw(); } catch (e) { c.vis = false; c.fase.textContent = 'animação indisponível neste aparelho'; continue; }
      c.sujo = false; c.feito = ts;
      if (c.rot && f[0] !== c.ph) { c.ph = f[0]; c.fase.textContent = c.rot[f[0]]; }
    }
    requestAnimationFrame(quadro);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar3D); else iniciar3D();

  /* ---------- instalação e funcionamento offline ---------- */
  var adiado = null, bi = document.getElementById('instalar');
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); adiado = e; bi.style.display = 'inline-flex'; });
  bi.addEventListener('click', function () { if (!adiado) return; adiado.prompt(); adiado.userChoice.then(function () { adiado = null; bi.style.display = 'none'; pedirPersistencia(); }); });
  window.addEventListener('appinstalled', function () { bi.style.display = 'none'; pedirPersistencia(); });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(atualizarPersist, function () {});

  logs.forEach(desenharLog);
  atualizar(); atualizarPerfil(); mostrar(proximo());
}
