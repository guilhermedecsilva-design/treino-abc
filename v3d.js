/* Treino ABC: motor 3D próprio (WebGL2), sem bibliotecas e sem conexões externas.
   Corpo: malha MakeHuman (CC0), com relevo e mapa de músculos feitos para este app.
   Convenções: cm, Y para cima, a pessoa em pé olha para +Z e o lado esquerdo dela é +X. */
var V3D = (function () {
  /* ---------- vetores e matrizes (3x3 em colunas) ---------- */
  var M = {
    add: function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; },
    sub: function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; },
    mul: function (a, k) { return [a[0] * k, a[1] * k, a[2] * k]; },
    mad: function (a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; },
    dot: function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; },
    cross: function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; },
    len: function (a) { return Math.hypot(a[0], a[1], a[2]); },
    norm: function (a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    mix: function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; },
    orto: function (a, n) { return M.norm(M.mad(a, n, -M.dot(a, n))); },
    I: function () { return [1, 0, 0, 0, 1, 0, 0, 0, 1]; },
    mm: function (a, b) {
      var r = new Array(9);
      for (var c = 0; c < 3; c++) for (var l = 0; l < 3; l++) r[c * 3 + l] = a[l] * b[c * 3] + a[3 + l] * b[c * 3 + 1] + a[6 + l] * b[c * 3 + 2];
      return r;
    },
    mv: function (a, v) { return [a[0] * v[0] + a[3] * v[1] + a[6] * v[2], a[1] * v[0] + a[4] * v[1] + a[7] * v[2], a[2] * v[0] + a[5] * v[1] + a[8] * v[2]]; },
    t: function (a) { return [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]]; },
    eixo: function (u, an) {
      var c = Math.cos(an), s = Math.sin(an), k = 1 - c, x = u[0], y = u[1], z = u[2];
      return [c + x * x * k, y * x * k + z * s, z * x * k - y * s, x * y * k - z * s, c + y * y * k, z * y * k + x * s, x * z * k + y * s, y * z * k - x * s, c + z * z * k];
    },
    rx: function (g) { return M.eixo([1, 0, 0], g * Math.PI / 180); },
    ry: function (g) { return M.eixo([0, 1, 0], g * Math.PI / 180); },
    rz: function (g) { return M.eixo([0, 0, 1], g * Math.PI / 180); },
    base: function (a, b) { return [a[0], a[1], a[2], b[0], b[1], b[2]].concat(M.cross(a, b)); },
    /* rotação que leva a base ortonormal (a0,b0) para (a1,b1) */
    leva: function (a0, b0, a1, b1) { return M.mm(M.base(a1, b1), M.t(M.base(a0, b0))); },
    /* menor rotação de a para b */
    arco: function (a, b) {
      var c = M.cross(a, b), s = M.len(c), d = M.dot(a, b);
      if (s < 1e-6) return d > 0 ? M.I() : M.eixo(M.orto([0.3, 1, 0.2], a), Math.PI);
      return M.eixo(M.mul(c, 1 / s), Math.atan2(s, d));
    },
    /* parte de uma rotação: interpola pelo ângulo */
    parte: function (r, k) {
      var an = Math.acos(Math.max(-1, Math.min(1, (r[0] + r[4] + r[8] - 1) / 2)));
      if (an < 1e-5) return M.I();
      var s = 2 * Math.sin(an), u = Math.abs(s) < 1e-4 ? [0, 1, 0] : [(r[5] - r[7]) / s, (r[6] - r[2]) / s, (r[1] - r[3]) / s];
      return M.eixo(M.norm(u), an * k);
    },
    m4: function (r, p) { return [r[0], r[1], r[2], 0, r[3], r[4], r[5], 0, r[6], r[7], r[8], 0, p[0], p[1], p[2], 1]; },
    mm4: function (a, b) {
      var r = new Array(16);
      for (var c = 0; c < 4; c++) for (var l = 0; l < 4; l++) r[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3];
      return r;
    }
  };

  /* ---------- corpo: dados e esqueleto ---------- */
  var C = null;
  function b64(s) { var b = atob(s), n = b.length, u = new Uint8Array(n); for (var i = 0; i < n; i++) u[i] = b.charCodeAt(i); return u.buffer; }
  function carregarCorpo() {
    if (C) return C;
    var d = CORPO, i, H = d.ossos.h.map(function (v) { return v.slice(); }), T = d.ossos.t.map(function (v) { return v.slice(); });
    C = { d: d, id: {}, H: H, T: T, pai: d.ossos.p, n: H.length };
    d.ossos.n.forEach(function (n, k) { C.id[n] = k; });
    C.filhos = []; for (i = 0; i < C.n; i++) C.filhos.push([]);
    return C;
  }

  /* Resolve a pose. Devolve rotações R[i] (repouso -> pose) e posições Q[i] das articulações. */
  function resolver(p) {
    var c = carregarCorpo(), id = c.id, H = c.H, T = c.T, R = new Array(c.n), Q = new Array(c.n), k;
    if (p.repouso) { for (k = 0; k < c.n; k++) { R[k] = M.I(); Q[k] = H[k]; } return { R: R, Q: Q }; }
    var pel = p.pelve.r || M.I();
    function por(nome, rot) { var i = id[nome], q = c.pai[i]; R[i] = rot; Q[i] = q < 0 ? p.pelve.p : M.add(Q[q], M.mv(R[q], M.sub(H[i], H[q]))); return i; }
    por('root', pel);
    var fl = p.coluna || [0, 0], lomb = fl[0], tor = fl[1], ac = pel, partes = [['spine05', lomb * 0.5], ['spine04', lomb * 0.5], ['spine03', tor * 0.3], ['spine02', tor * 0.35], ['spine01', tor * 0.35]];
    partes.forEach(function (s) { ac = M.mm(ac, M.rx(s[1])); por(s[0], ac); });
    var pc = p.cabeca || 0, a2 = ac;
    ['neck01', 'neck02', 'neck03'].forEach(function (n) { a2 = M.mm(a2, M.rx(pc * 0.25)); por(n, a2); });
    a2 = M.mm(a2, M.rx(pc * 0.25)); por('head', a2);

    /* ---- braço esquerdo; o direito é o espelho ---- */
    var L = '.L', b = p.braco, torax = ac;
    if (b.preso) {
      var ib = id[b.preso === 'cabeca' ? 'head' : 'spine01'], rb = R[ib], nb = {}, q0 = Q[ib];
      for (k in b) nb[k] = b[k];
      ['pega', 'E'].forEach(function (n) { if (b[n]) nb[n] = M.add(q0, M.mv(rb, M.sub(b[n], H[ib]))); });
      ['eixo', 'cotovelo', 'mao', 'f'].forEach(function (n) { if (b[n]) nb[n] = M.mv(rb, b[n]); });
      b = nb;
    }
    var ombro = b.ombro || [0, 0]; /* [elevação, protração] em graus */
    var rcl = M.mm(M.mm(torax, M.ry(-ombro[1])), M.rz(ombro[0]));
    por('clavicle' + L, rcl); por('shoulder01' + L, rcl);
    var iU = id['upperarm01' + L], iF = id['lowerarm01' + L], iW = id['wrist' + L], S, sh = id['shoulder01' + L];
    S = M.add(Q[sh], M.mv(R[sh], M.sub(H[iU], H[sh])));
    var u0 = M.sub(H[iF], H[iU]), f0 = M.sub(H[iW], H[iF]), L1 = M.len(u0), L2 = M.len(f0); u0 = M.norm(u0); f0 = M.norm(f0);
    var n0 = M.norm(M.cross(u0, f0));
    /* mão em repouso: direção dos nós (d0), eixo mínimo->indicador (k0), palma (m0) */
    var d0 = M.norm(M.sub(H[id['finger3-1' + L]], H[iW])), k0 = M.orto(M.sub(H[id['finger2-1' + L]], H[id['finger5-1' + L]]), d0), m0 = M.cross(d0, k0);
    var G = b.pega, A = M.norm(b.eixo), W, E, u, f, Dm, Pm, it, cot = b.cotovelo, Rh = null;
    var recuo = b.recuo || [7.7, 2.9];
    function mao() { Dm = M.orto(b.mao || f, A); if (b.dobra) Dm = M.mv(M.eixo(A, b.dobra * Math.PI / 180), Dm); Pm = M.cross(Dm, A); }
    if (b.E) { /* cotovelo parado e antebraço girando */
      u = M.norm(M.sub(b.E, S)); E = M.mad(S, u, L1); f = M.norm(b.f); W = M.mad(E, f, L2); mao(); cot = b.cotovelo || M.mul(f, -1);
    } else for (f = M.norm(M.sub(G, S)), it = 0; it < 7; it++) {
      mao(); W = M.mad(M.mad(G, Dm, -recuo[0]), Pm, -recuo[1]);
      var sw = M.sub(W, S), dist = Math.min(M.len(sw), (L1 + L2) * 0.9985), e = M.norm(sw);
      W = M.mad(S, e, dist);
      var a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      var pv = M.orto(cot, e);
      E = M.add(M.mad(S, e, a), M.mul(pv, h));
      u = M.norm(M.sub(E, S)); f = M.norm(M.sub(W, E));
    }
    var nh = M.norm(M.cross(u, M.norm(M.sub(W, S)))); /* eixo da dobra */
    if (M.dot(nh, M.cross(M.norm(M.sub(E, S)), f)) < 0) nh = M.mul(nh, -1);
    /* cotovelo parado: a dobra segue sempre o mesmo sentido, mesmo com o braço quase reto */
    if (b.E) { nh = M.cross(u, f); nh = M.norm(M.mad(nh, b.preso ? M.mv(rb, [-1, 0, 0]) : [-1, 0, 0], 0.35)); }
    else if (Math.abs(M.dot(u, f)) > 0.9995) nh = M.norm(M.cross(M.orto(cot, u), u)), nh = M.mul(nh, 1);
    var Ru = M.leva(u0, M.orto(n0, u0), u, M.orto(nh, u)), Rf = M.leva(f0, M.orto(n0, f0), f, M.orto(nh, f));
    /* torção do braço distribuída: ombro acompanha pouco, cotovelo acompanha tudo */
    var arcoU = M.mm(M.arco(M.mv(rcl, u0), u), rcl), tw = torcao(arcoU, Ru, u);
    var R1 = M.mm(M.eixo(u, tw * 0.45), arcoU);
    por('upperarm01' + L, R1); por('upperarm02' + L, M.mm(M.eixo(u, tw * 0.9), arcoU));
    Q[id['lowerarm01' + L]] = E; R[id['lowerarm01' + L]] = Rf;
    Rh = M.leva(d0, k0, Dm, A);
    var t2 = torcao2(Rf, Rh, f);
    Q[id['lowerarm02' + L]] = M.add(E, M.mv(Rf, M.sub(H[id['lowerarm02' + L]], H[iF])));
    R[id['lowerarm01' + L]] = M.mm(M.eixo(f, t2 * 0.2), Rf);
    R[id['lowerarm02' + L]] = M.mm(M.eixo(f, t2 * 0.72), Rf);
    Q[iW] = W; R[iW] = Rh;
    /* dedos */
    var cur = b.dedos || [66, 92, 58], pol = b.polegar === undefined ? [[0.62, 0.52, 0.58], [0.80, 0.05, 0.60], [0.86, -0.45, 0.22]] : b.polegar;
    for (var fi = 2; fi <= 5; fi++) {
      var rr = Rh;
      for (var j = 1; j <= 3; j++) { rr = M.mm(M.eixo(M.mv(Rh, k0), -cur[j - 1] * (fi === 5 ? 1.06 : 1) * Math.PI / 180), rr); por('finger' + fi + '-' + j + L, rr); }
    }
    /* polegar: direções na base da mão (nós, lado do indicador, palma) */
    [1, 2, 3].forEach(function (j) {
      var n = 'finger1-' + j + L, i = id[n], r = M.mv(Rh, M.norm(M.sub(T[i], H[i]))), a = pol && pol[j - 1];
      por(n, a ? M.mm(M.arco(r, M.norm(M.add(M.add(M.mul(Dm, a[0]), M.mul(A, a[1])), M.mul(Pm, a[2])))), Rh) : Rh);
    });

    /* ---- perna esquerda ---- */
    var g = p.perna, iT = id['upperleg01' + L], iS = id['lowerleg01' + L], iA = id['foot' + L], iB = id['toe' + L];
    var HP = M.add(Q[0], M.mv(pel, M.sub(H[iT], H[0])));
    var t0 = M.sub(H[iS], H[iT]), s0 = M.sub(H[iA], H[iS]), K1 = M.len(t0), K2 = M.len(s0); t0 = M.norm(t0); s0 = M.norm(s0);
    var x0 = [1, 0, 0], An = g.tornozelo, KN;
    if (g.joelhoEm) { KN = M.mad(HP, M.norm(M.sub(g.joelhoEm, HP)), K1); An = M.mad(KN, M.norm(M.sub(g.tornozelo, KN)), K2); }
    else {
      var w2 = M.sub(An, HP), dk = Math.min(M.len(w2), (K1 + K2) * 0.9992), ek = M.norm(w2); An = M.mad(HP, ek, dk);
      var ak = (K1 * K1 - K2 * K2 + dk * dk) / (2 * dk), hk = Math.sqrt(Math.max(0, K1 * K1 - ak * ak));
      KN = M.add(M.mad(HP, ek, ak), M.mul(M.orto(g.joelho, ek), hk));
    }
    var tu = M.norm(M.sub(KN, HP)), su = M.norm(M.sub(An, KN)), nk;
    /* eixo do joelho: perpendicular ao plano coxa/joelho, para o lado esquerdo da pessoa */
    var frente = g.joelhoEm ? (g.joelho || M.orto(M.sub(tu, su), tu)) : g.joelho;
    nk = M.norm(M.cross(M.orto(frente, tu), M.mul(tu, 1))); nk = M.mul(nk, 1);
    if (M.dot(nk, M.mv(pel, x0)) < 0) nk = M.mul(nk, -1);
    var Rt = M.leva(t0, M.orto(x0, t0), tu, M.orto(nk, tu)), Rs = M.leva(s0, M.orto(x0, s0), su, M.orto(nk, su));
    var arcoT = M.mm(M.arco(M.mv(pel, t0), tu), pel), tt = torcao(arcoT, Rt, tu);
    por('upperleg01' + L, M.mm(M.eixo(tu, tt * 0.4), arcoT)); 
    Q[id['upperleg02' + L]] = M.add(HP, M.mv(Rt, M.sub(H[id['upperleg02' + L]], H[iT]))); R[id['upperleg02' + L]] = Rt;
    Q[iS] = KN; R[iS] = Rs; Q[id['lowerleg02' + L]] = M.add(KN, M.mv(Rs, M.sub(H[id['lowerleg02' + L]], H[iS]))); R[id['lowerleg02' + L]] = Rs;
    var pf = g.pe, pz, py;
    if (typeof pf === 'number') { py = M.mul(su, -1); pz = M.cross(su, nk); var rq = M.eixo(nk, pf * Math.PI / 180); pz = M.mv(rq, pz); py = M.mv(rq, py); } /* acompanha a perna; número = ponta do pé para baixo, em graus */
    else { pf = pf || [[0.1, 0, 1], [0, 1, 0]]; pz = M.norm(pf[0]); py = M.orto(pf[1], pz); }
    var Rp = M.leva(M.norm([0.08, 0, 1]), [0, 1, 0], pz, py);
    Q[iA] = An; R[iA] = Rp;
    por('toe' + L, g.dedos ? M.mm(M.eixo(M.mv(Rp, x0), -g.dedos * Math.PI / 180), Rp) : Rp);

    /* espelho */
    for (k = 0; k < c.n; k++) {
      var nm = c.d.ossos.n[k];
      if (nm.slice(-2) === '.R') {
        var o = id[nm.slice(0, -2) + '.L'], m = R[o], q = Q[o];
        R[k] = [m[0], -m[1], -m[2], -m[3], m[4], m[5], -m[6], m[7], m[8]]; Q[k] = [-q[0], q[1], q[2]];
      }
    }
    return { R: R, Q: Q, S: S, E: E, W: W, K: KN, A: An, HP: HP, D: Dm, P: Pm, X: A, G: M.mad(M.mad(W, Dm, recuo[0]), Pm, recuo[1]) };
  }
  /* ângulo em torno de u que leva a rotação A para B (ambas já alinham o osso com u) */
  function torcao(A, B, u) {
    var r = M.mm(B, M.t(A)), v = M.orto([0.31, 0.77, 0.55], u), w = M.mv(r, v);
    return Math.atan2(M.dot(M.cross(v, w), u), M.dot(v, w));
  }
  function torcao2(Rf, Rh, f) {
    var rel = M.mm(Rh, M.t(Rf)), g = M.mv(rel, f), ar = M.arco(f, g), r = M.mm(M.t(ar), rel), v = M.orto([0.31, 0.77, 0.55], f), w = M.mv(r, v);
    return Math.atan2(M.dot(M.cross(v, w), f), M.dot(v, w));
  }

  /* ---------- malhas dos aparelhos ---------- */
  function Malha() { this.v = []; this.i = []; }
  Malha.prototype.vert = function (p, n, m) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], m); return this.v.length / 7 - 1; };
  Malha.prototype.tri = function (a, b, c) { this.i.push(a, b, c); };
  /* caixa de cantos arredondados: centro, medidas, raio, rotação */
  Malha.prototype.caixa = function (c, s, m, r, R) {
    r = Math.min(r == null ? 0.6 : r, s[0] / 2 - 0.01, s[1] / 2 - 0.01, s[2] / 2 - 0.01); R = R || M.I();
    var h = [s[0] / 2 - r, s[1] / 2 - r, s[2] / 2 - r], n = 3, self = this, ax, sg;
    for (ax = 0; ax < 3; ax++) for (sg = -1; sg <= 1; sg += 2) {
      var g = [], a = (ax + 1) % 3, b = (ax + 2) % 3, q = 2 * n + 2, ii, jj;
      for (ii = 0; ii < q; ii++) for (jj = 0; jj < q; jj++) {
        var fa = ii <= n ? -1 : 1, fb = jj <= n ? -1 : 1, ta = (ii <= n ? n - ii : ii - n - 1) / n, tb = (jj <= n ? n - jj : jj - n - 1) / n;
        var d = [0, 0, 0]; d[ax] = sg; d[a] = fa * Math.tan(ta * Math.PI / 4); d[b] = fb * Math.tan(tb * Math.PI / 4); d = M.norm(d);
        var p = [0, 0, 0]; p[ax] = sg * h[ax] + d[ax] * r; p[a] = fa * h[a] + d[a] * r; p[b] = fb * h[b] + d[b] * r;
        g.push(self.vert(M.add(c, M.mv(R, p)), M.mv(R, d), m));
      }
      for (ii = 0; ii < q - 1; ii++) for (jj = 0; jj < q - 1; jj++) {
        var o = ii * q + jj;
        if (sg > 0) { this.tri(g[o], g[o + q], g[o + 1]); this.tri(g[o + 1], g[o + q], g[o + q + 1]); }
        else { this.tri(g[o], g[o + 1], g[o + q]); this.tri(g[o + 1], g[o + q + 1], g[o + q]); }
      }
    }
    return this;
  };
  /* sólido de revolução: perfil [[raio, altura], ...] em torno do eixo u, com origem c */
  Malha.prototype.torno = function (c, u, perfil, m, lados) {
    u = M.norm(u); lados = lados || 28;
    var a = M.orto(Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u), b = M.cross(u, a), k, j;
    for (k = 0; k < perfil.length - 1; k++) {
      var p0 = perfil[k], p1 = perfil[k + 1], dr = p1[0] - p0[0], dh = p1[1] - p0[1], l = Math.hypot(dr, dh);
      if (l < 1e-6) continue;
      var nr = dh / l, nh = -dr / l, base = this.v.length / 7, mm = p1[2] != null ? p1[2] : m;
      for (j = 0; j <= lados; j++) {
        var an = j / lados * 6.283185, cs = Math.cos(an), sn = Math.sin(an), rad = [a[0] * cs + b[0] * sn, a[1] * cs + b[1] * sn, a[2] * cs + b[2] * sn];
        var N = M.add(M.mul(rad, nr), M.mul(u, nh));
        this.vert(M.mad(M.mad(c, rad, p0[0]), u, p0[1]), N, mm); this.vert(M.mad(M.mad(c, rad, p1[0]), u, p1[1]), N, mm);
      }
      for (j = 0; j < lados; j++) { var o = base + j * 2; this.tri(o, o + 2, o + 1); this.tri(o + 1, o + 2, o + 3); }
    }
    return this;
  };
  Malha.prototype.cil = function (a, b, r, m, ch, lados) {
    var d = M.sub(b, a), h = M.len(d); ch = ch == null ? Math.min(r * 0.25, 0.4) : ch;
    return this.torno(a, d, [[0, 0], [r - ch, 0], [r, ch], [r, h - ch], [r - ch, h], [0, h]], m, lados);
  };
  Malha.prototype.esfera = function (c, r, m) { var pf = [], k; for (k = 0; k <= 10; k++) pf.push([r * Math.sin(k / 10 * Math.PI), -r * Math.cos(k / 10 * Math.PI)]); return this.torno(c, [0, 1, 0], pf, m, 20); };
  /* tubo quadrado (perfil de aparelho) entre dois pontos */
  Malha.prototype.viga = function (a, b, s, m, cima) {
    var d = M.sub(b, a), l = M.len(d), z = M.norm(d), y = M.orto(cima || (Math.abs(z[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]), z), x = M.cross(y, z);
    var w = typeof s === 'number' ? [s, s] : s;
    return this.caixa(M.mix(a, b, 0.5), [w[0], w[1], l], m, Math.min(w[0], w[1]) * 0.16, [x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2]]);
  };
  /* tubo redondo por uma sequência de pontos, com curvas suaves */
  Malha.prototype.tubo = function (pts, r, m, curva) {
    var P = [pts[0]], k, j, t; curva = curva || 0;
    for (k = 1; k < pts.length - 1; k++) {
      var a = M.sub(pts[k - 1], pts[k]), b = M.sub(pts[k + 1], pts[k]), c = Math.min(curva, M.len(a) * 0.45, M.len(b) * 0.45), A = M.mad(pts[k], M.norm(a), c), B = M.mad(pts[k], M.norm(b), c);
      if (c < 0.1) { P.push(pts[k]); continue; }
      for (j = 0; j <= 6; j++) { t = j / 6; P.push(M.mix(M.mix(A, pts[k], t), M.mix(pts[k], B, t), t)); }
    }
    P.push(pts[pts.length - 1]);
    var L = 14, prev = null, base = this.v.length / 7;
    for (k = 0; k < P.length; k++) {
      var d = M.norm(M.sub(P[Math.min(P.length - 1, k + 1)], P[Math.max(0, k - 1)]));
      prev = M.orto(prev || (Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]), d); var q = M.cross(d, prev);
      for (j = 0; j <= L; j++) { var an = j / L * 6.283185, n = M.add(M.mul(prev, Math.cos(an)), M.mul(q, Math.sin(an))); this.vert(M.mad(P[k], n, r), n, m); }
    }
    for (k = 0; k < P.length - 1; k++) for (j = 0; j < L; j++) { var o = base + k * (L + 1) + j; this.tri(o, o + 1, o + L + 1); this.tri(o + 1, o + L + 2, o + L + 1); }
    var d0 = M.norm(M.sub(P[0], P[1])), d1 = M.norm(M.sub(P[P.length - 1], P[P.length - 2]));
    this.torno(M.mad(P[0], d0, 0), d0, [[r, 0], [r * 0.7, r * 0.22], [0, r * 0.3]], m, 14); this.torno(P[P.length - 1], d1, [[r, 0], [r * 0.7, r * 0.22], [0, r * 0.3]], m, 14);
    return this;
  };

  /* ---------- WebGL ---------- */
  var gl = null, tela = null, G = null, falhou = false;
  var LUZ = `
    precision highp float; precision highp sampler2DShadow;
    uniform sampler2DShadow uSombra; uniform vec3 uOlho, uL; uniform vec3 uDir;
    layout(location=0) out vec4 oCor; layout(location=1) out vec4 oBrilho;
    float sombra(vec4 s, float nl){
      vec3 q = s.xyz / s.w * .5 + .5; if (q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.;
      float b = mix(.0030, .0009, clamp(nl,0.,1.)), r = 0., e = 1.15/1024.;
      for (int i=-1;i<=1;i++) for (int j=-1;j<=1;j++) r += texture(uSombra, vec3(q.xy + vec2(float(i),float(j))*e, q.z - b));
      return r/9.;
    }
    vec3 estudio(vec3 d, float g){
      float k = mix(90., 2.5, g), f = mix(3.2, .42, g);
      vec3 c = mix(vec3(.035,.038,.045), vec3(.30,.315,.34), smoothstep(-.35,1.,d.y));
      c += vec3(1.,.97,.93)*f*pow(max(dot(d,uL),0.),k);
      c += vec3(.62,.74,1.)*f*.8*pow(max(dot(d,normalize(uDir*.95+vec3(0.,.25,0.))),0.),k);
      c += vec3(.62,.74,1.)*f*.6*pow(max(dot(d,normalize(-uDir*.95+vec3(0.,.35,0.))),0.),k);
      return c;
    }
    vec3 luz(vec3 N, vec3 P, vec3 cor, float g, float met, float ao, float sm){
      vec3 V = normalize(uOlho-P), H = normalize(uL+V); float nl = dot(N,uL), nv = max(dot(N,V),.001), nh = max(dot(N,H),0.);
      float dif = max(nl,0.)*sm;
      float a = g*g, a2 = a*a, D = a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)), kk=(g+1.)*(g+1.)/8.;
      float vis = 1./((nv*(1.-kk)+kk)*(max(nl,0.)*(1.-kk)+kk)*4.);
      vec3 F0 = mix(vec3(.04), cor, met), F = F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.);
      vec3 r = cor*(1.-met)*(dif*vec3(1.42,1.37,1.30) + estudio(N,1.)*.88*ao);
      r += F*D*vis*max(nl,0.)*sm*2.6;
      vec3 Fr = F0+(max(vec3(1.-g),F0)-F0)*pow(1.-nv,5.);
      r += estudio(reflect(-V,N),g)*Fr*mix(1.,2.1,met)*ao;
      float fr = pow(1.-nv,2.6), lado = abs(dot(N,uDir));
      r += vec3(.62,.76,1.)*fr*(.25+.75*lado)*smoothstep(-.6,.5,N.y+.35)*.55*ao*(1.-met*.4);
      return r;
    }
    vec3 tom(vec3 x){ x*=1.02; x = (x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return pow(clamp(x,0.,1.), vec3(1./2.2)); }`;
  var VS_CORPO = `#version 300 es
    precision highp float; precision highp sampler2D;
    layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aT; layout(location=3) in vec4 aB; layout(location=4) in vec4 aW;
    uniform sampler2D uOssos; uniform mat4 uVP, uSVP; uniform float uEsc; uniform bool uSo;
    out vec3 vP; out vec3 vN; out vec2 vT; out vec4 vS; out vec3 vR0, vR1, vR2; out vec3 vRep;
    mat3x4 osso(float i){ int k=int(i+.5); return mat3x4(texelFetch(uOssos,ivec2(0,k),0),texelFetch(uOssos,ivec2(1,k),0),texelFetch(uOssos,ivec2(2,k),0)); }
    void main(){
      vec4 w = aW/ max(aW.x+aW.y+aW.z+aW.w,.001);
      mat3x4 m = osso(aB.x)*w.x + osso(aB.y)*w.y + osso(aB.z)*w.z + osso(aB.w)*w.w;
      vec4 p = vec4(aP*uEsc,1.); vRep = p.xyz;
      vP = vec3(dot(m[0],p),dot(m[1],p),dot(m[2],p));
      vR0=m[0].xyz; vR1=m[1].xyz; vR2=m[2].xyz; vN=aN; vT=aT; vS=uSVP*vec4(vP,1.);
      gl_Position = (uSo?uSVP:uVP)*vec4(vP,1.);
    }`;
  var FS_CORPO = `#version 300 es
    ` + LUZ + `
    precision highp sampler2D;
    in vec3 vP; in vec3 vN; in vec2 vT; in vec4 vS; in vec3 vR0, vR1, vR2; in vec3 vRep;
    uniform sampler2D uMapa, uRelevo; uniform float uGanho[32]; uniform float uPulso; uniform bool uSo;
    void main(){
      if (uSo) { oCor=vec4(1.); return; }
      ivec2 tm = textureSize(uMapa,0);
      vec4 mp = texture(uMapa, vT); int id = int(texelFetch(uMapa, ivec2(vT*vec2(tm)), 0).r*255./8.+.5);
      vec3 rl = texture(uRelevo, vT).rgb*255.-128.;
      vec3 n0 = normalize(vN), nr = normalize(n0 + rl/127.*1.25);
      float calcao = smoothstep(.47,.53,mp.b), borda = smoothstep(.38,.5,mp.b)*(1.-smoothstep(.5,.56,mp.b));
      nr = normalize(mix(nr, n0, calcao*.75));
      vec3 N = normalize(vec3(dot(vR0,nr),dot(vR1,nr),dot(vR2,nr)));
      float d = mp.g, sulco = smoothstep(0.,.30,d);
      float ao = mix(.80,1.,sulco); ao = mix(ao,1.,calcao);
      float g = uGanho[id];
      vec3 pele = vec3(.47,.478,.49)*mix(.86,1.,sulco);
      vec3 cor = mix(pele, vec3(.022,.023,.026), calcao);
      float m = g*smoothstep(.035,.15,d), linha = g*smoothstep(.045,.10,d)*(1.-smoothstep(.10,.21,d));
      float vis = mix(1.,.30,calcao);
      cor = mix(cor, mix(vec3(.92,.36,.10), vec3(.86,.17,.022), smoothstep(.3,1.,g)), pow(m,.62)*.92*vis);
      float nl = dot(N,uL), sm = sombra(vS,nl);
      vec3 r = luz(N, vP, cor, mix(.50,.82,calcao), 0., ao, sm);
      float f = max(dot(N,normalize(uOlho-vP)),0.);
      vec3 em = vec3(1.,.20,.02)*m*(.06+.24*uPulso)*mix(.55,1.,f) + vec3(1.,.50,.18)*linha*(.22+.55*uPulso);
      em *= vis; r += em;
      oCor = vec4(tom(r),1.); oBrilho = vec4(em*1.15,1.);
    }`;
  var VS_PECA = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in float aM;
    uniform mat4 uVP, uSVP, uMod; uniform bool uSo; out vec3 vP, vN; out vec4 vS; flat out int vM;
    void main(){ vec4 p=uMod*vec4(aP,1.); vP=p.xyz; vN=mat3(uMod)*aN; vS=uSVP*p; vM=int(aM+.5); gl_Position=(uSo?uSVP:uVP)*p; }`;
  var FS_PECA = `#version 300 es
    ` + LUZ + `
    in vec3 vP, vN; in vec4 vS; flat in int vM; uniform bool uSo;
    void main(){
      if (uSo) { oCor=vec4(1.); return; }
      vec3 c = vec3(.055,.058,.064); float g=.42, m=.55;               /* 0 estrutura */
      if (vM==1) { c=vec3(.030,.031,.034); g=.58; m=0.; }               /* 1 estofado */
      else if (vM==2) { c=vec3(.72,.73,.75); g=.22; m=1.; }             /* 2 cromado */
      else if (vM==3) { c=vec3(.028,.029,.031); g=.66; m=0.; }          /* 3 borracha */
      else if (vM==4) { c=vec3(.33,.345,.36); g=.40; m=.6; }            /* 4 cinza claro */
      else if (vM==5) { c=vec3(.13,.135,.145); g=.5; m=.3; }            /* 5 ferro */
      vec3 N=normalize(vN); if (dot(N,uOlho-vP)<0.) N=-N;
      vec3 r = luz(N,vP,c,g,m,1.,sombra(vS,dot(N,uL)));
      oCor=vec4(tom(r),1.); oBrilho=vec4(0.,0.,0.,1.);
    }`;
  var VS_CHAO = `#version 300 es
    precision highp float; layout(location=0) in vec2 aP; uniform mat4 uVP, uSVP; uniform vec4 uCentro; out vec3 vP; out vec4 vS;
    void main(){ vP=vec3(uCentro.x+aP.x*uCentro.w,0.,uCentro.z+aP.y*uCentro.w); vS=uSVP*vec4(vP,1.); gl_Position=uVP*vec4(vP,1.); }`;
  var FS_CHAO = `#version 300 es
    ` + LUZ + `
    in vec3 vP; in vec4 vS; uniform vec4 uCentro;
    void main(){
      float d=length(vP.xz-uCentro.xz)/uCentro.w, s=sombra(vS,1.), k=1.-smoothstep(.12,.92,d);
      vec3 V=normalize(uOlho-vP); float fr=pow(1.-max(V.y,0.),4.);
      vec3 c=vec3(.050,.053,.060)*(.30+1.05*s*(1.-.55*d))+vec3(.05,.058,.07)*fr*.6;
      oCor=vec4(tom(c),1.)*k; oBrilho=vec4(0.,0.,0.,k);
    }`;
  var VS_TELA = `#version 300 es
    out vec2 u; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); u=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
  var FS_FUNDO = `#version 300 es
    precision highp float; in vec2 u; layout(location=0) out vec4 oCor; layout(location=1) out vec4 oB;
    void main(){ float d=length((u-vec2(.5,.56))*vec2(1.,1.05)); vec3 c=mix(vec3(.205,.22,.24),vec3(.075,.08,.088),smoothstep(0.,.78,d)); oCor=vec4(c,1.); oB=vec4(0.,0.,0.,1.); }`;
  var FS_BORRA = `#version 300 es
    precision highp float; in vec2 u; uniform sampler2D uT; uniform vec2 uPasso; out vec4 o;
    void main(){ vec3 c=texture(uT,u).rgb*.204; c+=(texture(uT,u+uPasso*1.41).rgb+texture(uT,u-uPasso*1.41).rgb)*.304; c+=(texture(uT,u+uPasso*3.3).rgb+texture(uT,u-uPasso*3.3).rgb)*.094; o=vec4(c,1.); }`;
  var FS_FINAL = `#version 300 es
    precision highp float; in vec2 u; uniform sampler2D uC, uB1, uB2; out vec4 o;
    void main(){ vec3 c=texture(uC,u).rgb, b=texture(uB1,u).rgb*.55+texture(uB2,u).rgb*.75; c=1.-(1.-c)*(1.-clamp(b,0.,1.)*.62);
      float r=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); o=vec4(c+(r-.5)/255.,1.); }`;

  function prog(vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) {
      var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); }
    return { p: p, u: u };
  }
  function tex(w, h, fi, f, t, filtro, dados) {
    var x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, fi, w, h, 0, f, t, dados || null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x;
  }
  function iniciar() {
    if (gl || falhou) return !!gl;
    tela = document.createElement('canvas'); tela.width = tela.height = 16;
    var ctx = tela.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' });
    if (!ctx) { falhou = true; return false; }
    gl = ctx;
    tela.addEventListener('webglcontextlost', function (e) { e.preventDefault(); G = null; gl = null; });
    montar(); return true;
  }
  function montar() {
    var d = carregarCorpo().d; G = { w: 0, h: 0 };
    G.corpo = prog(VS_CORPO, FS_CORPO); G.peca = prog(VS_PECA, FS_PECA); G.chao = prog(VS_CHAO, FS_CHAO);
    G.fundo = prog(VS_TELA, FS_FUNDO); G.borra = prog(VS_TELA, FS_BORRA); G.final = prog(VS_TELA, FS_FINAL);
    G.vaz = gl.createVertexArray();
    /* corpo */
    G.vao = gl.createVertexArray(); gl.bindVertexArray(G.vao);
    var at = function (loc, dados, n, tipo, norm) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, tipo, norm, 0, 0); };
    at(0, new Int16Array(b64(d.pos)), 3, gl.SHORT, false); at(1, new Int8Array(b64(d.nor)), 4, gl.BYTE, true); at(2, new Uint16Array(b64(d.uv)), 2, gl.UNSIGNED_SHORT, true);
    at(3, new Uint8Array(b64(d.oss)), 4, gl.UNSIGNED_BYTE, false); at(4, new Uint8Array(b64(d.pes)), 4, gl.UNSIGNED_BYTE, true);
    var ix = new Uint16Array(b64(d.tri)); G.nt = ix.length; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    G.tOssos = tex(3, C.n, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST);
    G.chaoV = gl.createVertexArray(); gl.bindVertexArray(G.chaoV); at(0, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2, gl.FLOAT, false); gl.bindVertexArray(null);
    /* sombra */
    G.tSom = tex(1024, 1024, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    G.fSom = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, G.fSom); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, G.tSom, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    /* mapas do corpo */
    G.tMapa = tex(1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, new Uint8Array([0, 255, 0, 255])); G.tRel = tex(1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, new Uint8Array([128, 128, 128, 255]));
    G.prontas = 0;
    [['tMapa', d.mapa], ['tRel', d.relevo]].forEach(function (x) {
      var im = new Image();
      im.onload = function () {
        if (!gl) return;
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.bindTexture(gl.TEXTURE_2D, G[x[0]]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        G.prontas++; if (V3D.aoCarregar) V3D.aoCarregar();
      };
      im.src = x[1];
    });
  }
  function alvos(w, h) {
    if (G.w === w && G.h === h) return;
    G.w = w; G.h = h; tela.width = w; tela.height = h;
    (G.lixo || []).forEach(function (f) { f(); }); G.lixo = [];
    var ns = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    function rb(f) { var r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ns, f, w, h); G.lixo.push(function () { gl.deleteRenderbuffer(r); }); return r; }
    function fb() { var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); G.lixo.push(function () { gl.deleteFramebuffer(f); }); return f; }
    function tx(a, b) { var t = tex(a, b, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR); G.lixo.push(function () { gl.deleteTexture(t); }); return t; }
    G.fMS = fb(); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb(gl.RGBA8)); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.RENDERBUFFER, rb(gl.RGBA8));
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb(gl.DEPTH_COMPONENT24));
    function alvo(a, b) { var t = tx(a, b), f = fb(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t: t, f: f, w: a, h: b }; }
    G.aCor = alvo(w, h); G.aBr = alvo(w, h);
    var a = w >> 2 || 1, b = h >> 2 || 1, c = w >> 3 || 1, e = h >> 3 || 1;
    G.b1 = alvo(a, b); G.b1t = alvo(a, b); G.b2 = alvo(c, e); G.b2t = alvo(c, e);
  }
  function malhaGL(m) {
    var v = gl.createVertexArray(), f = new Float32Array(m.v); gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 28, 24);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.i), gl.STATIC_DRAW); gl.bindVertexArray(null);
    return { v: v, n: m.i.length, g: G };
  }
  function olhar(o, c) {
    var z = M.norm(M.sub(o, c)), x = M.norm(M.cross([0, 1, 0], z)), y = M.cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -M.dot(x, o), -M.dot(y, o), -M.dot(z, o), 1];
  }
  function persp(fov, asp, n, f) { var t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
  function ortog(r, n, f) { return [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, 2 / (n - f), 0, 0, 0, (f + n) / (n - f), 1]; }

  /* ---------- uma figura ---------- */
  function View(cv, nome) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.e = EX3D[nome]; this.p = 0; this.pulso = 0.5;
    var e = this.e; this.setCam(e.cam[0], e.cam[1]);
    this.grupos = null; this.mats = []; this.pose = null;
  }
  View.prototype.setCam = function (y, p) { this.yaw = y * Math.PI / 180; this.pitch = p * Math.PI / 180; };
  View.prototype.set = function (p) { this.p = p; this.pulso = 0.25 + 0.75 * p; };
  View.prototype.preparar = function () {
    /* aparelhos: grupo 'fixo' e grupos móveis */
    var e = this.e, gs = {}, self = this;
    this.malhas = {};
    e.aparelho(function (nome) { return gs[nome] || (gs[nome] = new Malha()); }, M);
    Object.keys(gs).forEach(function (k) { self.malhas[k] = gs[k]; });
    /* enquadramento */
    var mi = [1e9, 1e9, 1e9], ma = [-1e9, -1e9, -1e9], k;
    [0, 0.5, 1].forEach(function (p) {
      var q = resolver(e.pose(p, M));
      q.Q.forEach(function (a, i) { var t = M.add(a, M.mv(q.R[i], M.sub(C.T[i], C.H[i]))); [a, t].forEach(function (z) { for (k = 0; k < 3; k++) { mi[k] = Math.min(mi[k], z[k] - 6); ma[k] = Math.max(ma[k], z[k] + 6); } }); });
    });
    this.caixa = [mi, ma];
    var c = e.centro || M.mix(mi, ma, 0.5), r = e.raio || M.len(M.sub(ma, mi)) / 2 * 0.86;
    this.centro = c; this.raio = r;
  };
  View.prototype.draw = function () {
    var cv = this.cv, w = cv.width, h = cv.height; if (!w || !h) return;
    if (!iniciar()) { this.semGL(); return; }
    if (!this.malhas) this.preparar();
    if (!this.gl || this.gl.dono !== G) { var g = { dono: G, m: {} }; for (var n in this.malhas) g.m[n] = malhaGL(this.malhas[n]); this.gl = g; }
    var e = this.e, ps = e.pose(this.p, M), q = resolver(ps), mov = e.mover ? e.mover(this.p, q, ps, M) : {};
    this.pose = q; alvos(w, h);
    /* ossos */
    var T = new Float32Array(C.n * 12), i, o;
    for (i = 0; i < C.n; i++) {
      var r = q.R[i], t = M.sub(q.Q[i], M.mv(r, C.H[i])); o = i * 12;
      T[o] = r[0]; T[o + 1] = r[3]; T[o + 2] = r[6]; T[o + 3] = t[0]; T[o + 4] = r[1]; T[o + 5] = r[4]; T[o + 6] = r[7]; T[o + 7] = t[1]; T[o + 8] = r[2]; T[o + 9] = r[5]; T[o + 10] = r[8]; T[o + 11] = t[2];
    }
    gl.bindTexture(gl.TEXTURE_2D, G.tOssos); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 3, C.n, gl.RGBA, gl.FLOAT, T);
    /* câmera */
    var R = this.raio, c = this.centro, cp = Math.cos(this.pitch), D = [-Math.cos(this.yaw) * cp, Math.sin(this.pitch), -Math.sin(this.yaw) * cp];
    var fov = 26 * Math.PI / 180, asp = w / h, dist = R / Math.sin(fov / 2) / Math.min(1, asp * 1.0), olho = M.mad(c, D, dist);
    if (olho[1] < 6) olho[1] = 6;
    var VP = M.mm4(persp(fov, asp, dist * 0.2, dist * 4), olhar(olho, c)), dir = M.norm(M.cross([0, 1, 0], M.sub(olho, c)));
    var azl = this.yaw + (e.luz || 38) * Math.PI / 180, L = M.norm([-Math.cos(azl) * 0.66, 0.86, -Math.sin(azl) * 0.66]), rs = R * 1.75, SVP = M.mm4(ortog(rs, 10, rs * 4 + 10), olhar(M.mad(c, L, rs * 2), c));
    var ga = this.ganho || (this.ganho = ganhos(e.musculos));
    var self = this, un = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    function cena(so) {
      gl.useProgram(G.corpo.p); var u = G.corpo.u;
      gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uSVP, false, SVP); gl.uniform1i(u.uSo, so ? 1 : 0); gl.uniform1f(u.uEsc, C.d.esc);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.tOssos); gl.uniform1i(u.uOssos, 0);
      if (!so) comuns(u);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, G.tMapa); gl.uniform1i(u.uMapa, 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, G.tRel); gl.uniform1i(u.uRelevo, 3);
      gl.uniform1i(u.uSombra, 1); gl.uniform1fv(u.uGanho, ga); gl.uniform1f(u.uPulso, self.pulso);
      gl.bindVertexArray(G.vao); gl.drawElements(gl.TRIANGLES, G.nt, gl.UNSIGNED_SHORT, 0);
      gl.useProgram(G.peca.p); u = G.peca.u;
      gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uSVP, false, SVP); gl.uniform1i(u.uSo, so ? 1 : 0); gl.uniform1i(u.uSombra, 1);
      if (!so) comuns(u);
      for (var k in self.gl.m) {
        var ms = mov[k]; if (!ms) ms = [un]; else if (typeof ms[0] === 'number') ms = [ms];
        gl.bindVertexArray(self.gl.m[k].v);
        ms.forEach(function (m) { gl.uniformMatrix4fv(u.uMod, false, m); gl.drawElements(gl.TRIANGLES, self.gl.m[k].n, gl.UNSIGNED_INT, 0); });
      }
    }
    function comuns(u) {
      gl.uniform3fv(u.uOlho, olho); gl.uniform3fv(u.uL, L); gl.uniform3fv(u.uDir, dir); gl.uniform1i(u.uSombra, 1);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, G.tSom);
    }
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.fSom); gl.viewport(0, 0, 1024, 1024); gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); cena(true); gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.fMS); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.useProgram(G.fundo.p); gl.bindVertexArray(G.vaz); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
    cena(false);
    gl.useProgram(G.chao.p); comuns(G.chao.u); gl.uniformMatrix4fv(G.chao.u.uVP, false, VP); gl.uniformMatrix4fv(G.chao.u.uSVP, false, SVP); gl.uniform4f(G.chao.u.uCentro, c[0], 0, c[2], R * 2.3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(G.chaoV); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND);
    /* resolve e brilho */
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, G.fMS);
    [[gl.COLOR_ATTACHMENT0, G.aCor], [gl.COLOR_ATTACHMENT1, G.aBr]].forEach(function (x) { gl.readBuffer(x[0]); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, x[1].f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); });
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(G.vaz); gl.useProgram(G.borra.p); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(G.borra.u.uT, 0);
    function passa(de, para, x, y) { gl.bindFramebuffer(gl.FRAMEBUFFER, para.f); gl.viewport(0, 0, para.w, para.h); gl.bindTexture(gl.TEXTURE_2D, de.t); gl.uniform2f(G.borra.u.uPasso, x / para.w, y / para.h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    passa(G.aBr, G.b1t, 1, 0); passa(G.b1t, G.b1, 0, 1); passa(G.b1, G.b2t, 1, 0); passa(G.b2t, G.b2, 0, 1); passa(G.b2, G.b2t, 1.8, 0); passa(G.b2t, G.b2, 0, 1.8);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(G.final.p);
    [['uC', G.aCor], ['uB1', G.b1], ['uB2', G.b2]].forEach(function (x, k) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, x[1].t); gl.uniform1i(G.final.u[x[0]], k); });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.ctx.drawImage(tela, 0, 0);
  };
  function ganhos(ms) { var g = new Float32Array(32); Object.keys(ms).forEach(function (k) { var i = CORPO.musc.indexOf(k); if (i > 0) g[i] = ms[k]; }); return g; }
  View.prototype.semGL = function () {
    var x = this.ctx, w = this.cv.width, h = this.cv.height; x.fillStyle = '#2B2E31'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center';
    x.font = Math.round(w / 26) + 'px sans-serif'; x.fillText('Este navegador não mostra a animação 3D.', w / 2, h / 2);
  };
  View.M = M; View.resolver = resolver; View.corpo = carregarCorpo;
  return View;
})();
