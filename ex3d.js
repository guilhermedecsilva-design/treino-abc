/* Treino ABC: os 21 exercícios em 3D. p vai de 0 (posição alongada) a 1 (fim da força).
   Medidas em cm; Y para cima; a pessoa em pé olha para +Z. O lado esquerdo é calculado e o direito é espelhado. */
var EX3D = (function () {
  var M = V3D.M, RAIZ = [0, 93.9, -5.3], FE = 0, ES = 1, CR = 2, BO = 3, CZ = 4, PL = 5;
  function mix(a, b, t) { return a + (b - a) * t; }
  function v(a, b, t) { return M.mix(a, b, t); }
  function esp(p) { return [-p[0], p[1], p[2]]; }
  /* ponto do corpo em repouso levado para a pose da pelve */
  function wp(pel, c) { return M.add(pel.p, M.mv(pel.r, M.sub(c, RAIZ))); }
  function dirAng(g) { g *= Math.PI / 180; return [0, -Math.cos(g), Math.sin(g)]; } /* 0 = para baixo, 90 = para a frente */
  function par(m, s, f) { f(s); f([-s[0], s[1], s[2]]); }

  /* ---------- peças prontas ---------- */
  function almofada(m, c, s, R, r) { m.caixa(c, s, ES, r == null ? Math.min(s[0], s[1], s[2]) * 0.42 : r, R); }
  function padCorpo(m, pel, c, s) { almofada(m, wp(pel, c), s, pel.r); }
  function anilha(m, c, u, r, e) {
    m.torno(c, u, [[2.6, 0], [r * 0.36, 0], [r * 0.40, e * 0.12, BO], [r * 0.80, e * 0.12], [r * 0.85, 0], [r - e * 0.2, 0], [r, e * 0.2], [r, e * 0.8], [r - e * 0.2, e], [r * 0.85, e], [r * 0.80, e * 0.88], [r * 0.40, e * 0.88], [r * 0.36, e], [2.6, e]], BO, 36);
    m.torno(c, u, [[2.6, -0.2], [4.6, -0.2], [4.6, 0], [4.6, e], [4.6, e + 0.2], [2.6, e + 0.2]], CZ, 24);
  }
  /* halter com pegada no eixo X, centro na origem */
  function halter(m, r, e) {
    r = r || 6.4; e = e || 6;
    m.cil([-6.5, 0, 0], [6.5, 0, 0], 1.45, CR);
    [1, -1].forEach(function (s) {
      m.torno([s * 6.2, 0, 0], [s, 0, 0], [[0, 0], [3, 0], [3.2, 0.9], [r * 0.8, 1], [r, 1.9], [r, e * 0.52], [r * 0.95, e * 0.55], [r * 0.95, e * 0.62], [r, e * 0.65], [r, e], [r * 0.82, e + 1], [2.6, e + 1], [2.4, e + 1.5], [0, e + 1.5]], BO, 26);
      m.torno([s * 6.2, 0, 0], [s, 0, 0], [[r * 0.5, e + 1.02], [r * 0.62, e + 1.12], [r * 0.66, e + 1.02]], CZ, 26);
    });
  }
  function matX(c, eixo, ref) { var x = M.norm(eixo), y = M.orto(ref || (Math.abs(x[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]), x); return M.m4(M.base(x, y), c); }
  function halteres(q) { var a = matX(q.G, q.X), b = matX(esp(q.G), [-q.X[0], q.X[1], q.X[2]]); return [a, b]; }
  function barra(m, meia, anilhas) {
    m.cil([-meia, 0, 0], [meia, 0, 0], 1.4, CR);
    [1, -1].forEach(function (s) {
      var a = meia - 26; m.cil([s * a, 0, 0], [s * (a + 2), 0, 0], 3.6, CR); m.cil([s * (a + 2), 0, 0], [s * meia, 0, 0], 2.4, CR);
      var x = a + 2; anilhas.forEach(function (w) { anilha(m, [s * x, 0, 0], [s, 0, 0], w[0], w[1]); x += w[1] + 0.3; });
      m.cil([s * x, 0, 0], [s * (x + 2.4), 0, 0], 3.3, PL);
    });
  }
  function cabo(m) { m.cil([0, 0, 0], [0, 0, 1], 0.42, PL, 0, 8); }
  function ligar(a, b) { var z = M.sub(b, a), l = M.len(z); z = M.mul(z, 1 / l); var x = M.orto(Math.abs(z[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], z), y = M.cross(z, x); return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0] * l, z[1] * l, z[2] * l, 0, a[0], a[1], a[2], 1]; }
  function roldana(m, c, u, r) { m.torno(M.mad(c, u, -1.3), u, [[0, 0], [r, 0], [r, 0.4], [r * 0.82, 1.3], [r, 2.2], [r, 2.6], [0, 2.6]], PL, 26); m.torno(M.mad(c, u, -1.6), u, [[0, 0], [r * 0.3, 0], [r * 0.3, 3.2], [0, 3.2]], CR, 16); }
  function pe(m, x, z0, z1, y) { m.viga([x, y || 3, z0], [x, y || 3, z1], [6, 5], FE); m.caixa([x, 1, z0 + 1], [7, 2, 4], BO, 0.6); m.caixa([x, 1, z1 - 1], [7, 2, 4], BO, 0.6); }
  function traves(m, z, l, y) { m.viga([-l, y || 3, z], [l, y || 3, z], [6, 5], FE); m.caixa([-l + 1, 1, z], [4, 2, 7], BO, 0.6); m.caixa([l - 1, 1, z], [4, 2, 7], BO, 0.6); }
  /* coluna de pesos com guias */
  function pilha(m, c, n, larg) {
    larg = larg || 26; var k, y0 = 9;
    [-1, 1].forEach(function (s) { m.cil([c[0] + s * larg * 0.28, 4, c[2]], [c[0] + s * larg * 0.28, c[1], c[2]], 1, CR); });
    for (k = 0; k < n; k++) m.caixa([c[0], y0 + k * 3.7, c[2]], [larg, 3.3, 11], k % 2 ? PL : FE, 0.4);
    m.caixa([c[0], 5, c[2]], [larg + 8, 3, 15], FE, 0.6);
  }
  function torre(m, x, z, h, larg) {
    [-1, 1].forEach(function (s) { m.viga([x + s * larg, 0, z], [x + s * larg, h, z], [6, 8], FE); });
    m.viga([x - larg - 3, h, z], [x + larg + 3, h, z], [8, 6], FE); m.viga([x - larg - 3, 3, z], [x + larg + 3, 3, z], [8, 6], FE);
  }
  /* banco reto: topo do estofado na altura h, de z0 a z1 */
  function banco(m, h, z0, z1) {
    almofada(m, [0, h - 3.6, (z0 + z1) / 2], [28, 7.2, z1 - z0], null, 2.4); m.caixa([0, h - 8, (z0 + z1) / 2], [20, 1.6, z1 - z0 - 8], FE, 0.4);
    m.viga([0, h - 11, z0 + 6], [0, h - 11, z1 - 6], [6, 5], FE);
    [z0 + 16, z1 - 14].forEach(function (z) { m.viga([0, 4, z], [0, h - 9, z], [6, 6], FE); traves(m, z, 25); });
  }
  /* banco inclinado: assento e encosto seguindo a pelve */
  function bancoInclinado(m, pel, h, ate) {
    var z = pel.p[2];
    almofada(m, [0, h - 3.4, z + 14], [30, 6.8, 40], M.rx(-6), 2.4);
    padCorpo(m, pel, [0, (99 + ate) / 2, -8.7 - 3.5], [28, ate - 99, 7]);
    var a = wp(pel, [0, 112, -18.5]), b = wp(pel, [0, ate - 6, -18.5]);
    m.viga(wp(pel, [0, 100, -18.5]), b, [6, 5], FE);
    m.viga([0, 5, z + 22], [0, h - 8, z + 22], [6, 6], FE); m.viga([0, h - 9, z + 30], [0, h - 9, z - 12], [6, 5], FE); m.viga([0, h - 9, z - 10], wp(pel, [0, 102, -17]), [6, 5], FE);
    m.viga([0, 5, b[2] + 4], M.mix(a, b, 0.55), [6, 6], FE); m.viga([0, 5, z + 24], [0, 5, b[2] + 2], [6, 6], FE);
    traves(m, z + 24, 24); traves(m, b[2] + 2, 27);
  }
  /* cadeira de máquina: assento, encosto e base */
  function cadeira(m, pel, h, ate, prof) {
    var z = pel.p[2];
    almofada(m, [0, h - 3.6, z + prof / 2 - 6], [42, 7.2, prof], M.rx(-3), 2.6);
    padCorpo(m, pel, [0, (101 + ate) / 2, -8.7 - 4], [40, ate - 101, 8]);
    m.viga([0, h - 9, z - 14], [0, h - 9, z + prof - 14], [8, 6], FE); m.viga(wp(pel, [0, 98, -20]), wp(pel, [0, ate - 8, -20]), [8, 6], FE);
    m.viga([0, 4, z + prof - 24], [0, h - 8, z + prof - 24], [8, 8], FE); m.viga([0, 4, z - 20], wp(pel, [0, 122, -20]), [8, 8], FE);
    m.viga([0, 4, z - 26], [0, 4, z + prof - 14], [8, 6], FE); traves(m, z - 24, 32); traves(m, z + prof - 18, 32);
  }
  function rolo(m, c, l, r) { m.torno([-l, c[1], c[2]], [1, 0, 0], [[0, 0], [r - 1.4, 0], [r, 1.4], [r, l * 2 - 1.4], [r - 1.4, l * 2], [0, l * 2]], ES, 26); m.cil([-l - 3, c[1], c[2]], [l + 3, c[1], c[2]], 1.4, CR); }
  function manopla(m, a, b, r) { m.cil(a, b, r || 2, BO, 0.5, 18); }

  var FEC = [66, 92, 58], ABERTA = [8, 10, 8];
  var DEITADO = { r: M.rx(-90), p: [0, 47.6, 22] };
  var PES_BANCO = { tornozelo: [23, 7.4, 57], joelho: [0.35, 1, 0.55], pe: [[0.28, 0, 1], [0, 1, 0]] };
  function emPe(x, z) { return { tornozelo: [x, 7.4, z || -1], joelho: [0.12, 0, 1], pe: [[0.2, 0, 1], [0, 1, 0]] }; }
  function pelveEmPe(y, inc) { return { r: M.rx(inc || 0), p: [0, y || 93.4, -5.3] }; }
  var E = {};

  /* ================= TREINO A ================= */
  E.supino_reto_barra = {
    cam: [-38, 20], musculos: { peitoral: 1, peitoral_sup: 1, delt_ant: 0.5, triceps: 0.5 }, centro: [0, 56, -3], raio: 92,
    pose: function (p) {
      return { pelve: DEITADO, coluna: [-5, 3], cabeca: 6, perna: PES_BANCO,
        braco: { pega: [35, mix(69.5, 110, p), mix(-11, -24, p) - 3 * Math.sin(p * 3.14)], eixo: [-1, 0, 0], cotovelo: [0.75, -0.75, 0.42], dobra: 26, dedos: FEC, ombro: [-2, 6 * p - 6] } };
    },
    aparelho: function (g) {
      var m = g('fixo'); banco(m, 44, -58, 32);
      [-1, 1].forEach(function (s) { m.viga([s * 44, 0, -50], [s * 44, 104, -50], [6, 7], FE); pe(m, s * 44, -76, -22); m.tubo([[s * 44, 93, -46], [s * 44, 93, -40], [s * 44, 99, -39]], 1.5, CR, 3); m.caixa([s * 44, 90, -45], [5, 6, 3], CZ, 0.6); });
      m.viga([-44, 24, -50], [44, 24, -50], [5, 5], FE);
      barra(g('barra'), 80, [[21.5, 4.2], [15, 3.4]]);
    },
    mover: function (p, q) { return { barra: M.m4(M.I(), [0, q.G[1], q.G[2]]) }; }
  };
  E.supino_inclinado_halteres = (function () {
    var pel = { r: M.rx(-57), p: [0, 53.5, 8] };
    return {
      cam: [-42, 14], musculos: { peitoral_sup: 1, peitoral: 0.55, delt_ant: 0.5, triceps: 0.45 }, centro: [0, 67, 9], raio: 95,
      pose: function (p) {
        return { pelve: pel, coluna: [-3, 3], cabeca: 8, perna: { tornozelo: [24, 7.4, 50], joelho: [0.4, 1, 0.5], pe: [[0.28, 0, 1], [0, 1, 0]] },
          braco: { pega: [mix(42, 17, p * p * 0.4 + p * 0.6), mix(92, 143, p), mix(-15, -22, p)], eixo: [-1, 0, 0.12], cotovelo: [0.8, -0.9, 0.35], dobra: 14, dedos: FEC, ombro: [0, 6 * p - 5] } };
      },
      aparelho: function (g) { bancoInclinado(g('fixo'), pel, 49, 172); halter(g('halter'), 7.2, 7); },
      mover: function (p, q) { return { halter: halteres(q) }; }
    };
  })();
  E.landmine_press = (function () {
    var PIV = [0, 5, 160], L = 178;
    function ponta(p) { var a = mix(42, 57, p) * Math.PI / 180; return [0, PIV[1] + L * Math.sin(a), PIV[2] - L * Math.cos(a)]; }
    return {
      cam: [-38, 9], musculos: { delt_ant: 1, peitoral_sup: 0.6, triceps: 0.5 }, centro: [0, 87, 30], raio: 92,
      pose: function (p) {
        var t = ponta(p), d = M.norm(M.sub(t, PIV)), g = M.mad(t, d, -7);
        return { pelve: pelveEmPe(90.5, 5), coluna: [2, mix(-4, 2, p)], cabeca: -4, perna: { tornozelo: [17, 7.4, -2], joelho: [0.15, 0, 1], pe: [[0.22, 0, 1], [0, 1, 0]] },
          braco: { pega: [1.2, g[1], g[2]], eixo: d, cotovelo: [0.55, -1, 0.1], mao: [0, 0.7, 0.75], recuo: [7.6, 3.6], dedos: [38, 55, 40], polegar: [[0.8, 0.45, 0.35], [0.9, 0.1, 0.4], [0.9, -0.2, 0.4]], ombro: [mix(0, 6, p), mix(4, 14, p)] } };
      },
      aparelho: function (g) {
        var m = g('fixo'); m.caixa([0, 1.5, 160], [34, 3, 34], FE, 0.8); m.cil([0, 3, 160], [0, 7, 160], 5, PL); m.viga([-5, 6, 160], [5, 6, 160], [3, 8], FE);
        var b = g('barra'); b.cil([0, 0, 0], [0, 0, 178], 1.4, CR); b.cil([0, 0, 136], [0, 0, 138], 3.6, CR); b.cil([0, 0, 138], [0, 0, 178], 2.4, CR);
        anilha(b, [0, 0, 138.2], [0, 0, 1], 17, 4); b.cil([0, 0, 142.6], [0, 0, 145], 3.4, PL); b.cil([0, 0, 0], [0, 0, 26], 3, FE);
      },
      mover: function (p) { var d = M.norm(M.sub(ponta(p), PIV)); return { barra: M.m4(M.base(M.norm(M.cross([0, 1, 0], d)), M.norm(M.cross(d, M.norm(M.cross([0, 1, 0], d))))), PIV) }; }
    };
  })();
  E.elevacao_lateral = {
    cam: [-68, 7], musculos: { delt_lat: 1, delt_ant: 0.35, trap_sup: 0.3 }, centro: [0, 85, -5], raio: 99,
    pose: function (p) {
      var a = mix(9, 84, p) * Math.PI / 180, r = 59.2;
      return { pelve: pelveEmPe(93, 2), coluna: [1, 1], cabeca: 0, perna: emPe(15),
        braco: { pega: [21 + r * Math.sin(a), 140.5 + 3.5 * p - r * Math.cos(a), 6], eixo: [0, 0.12 * p, 1], cotovelo: [0.1, -0.25 * (1 - p) + 0.1, -1], dedos: FEC, ombro: [mix(-1, 13, p), 0] } };
    },
    aparelho: function (g) { g('fixo'); halter(g('halter'), 5.4, 5); },
    mover: function (p, q) { return { halter: halteres(q) }; }
  };
  E.crucifixo_halteres = {
    cam: [-58, 26], musculos: { peitoral: 1, peitoral_sup: 0.7, delt_ant: 0.35 }, centro: [0, 34, -23], raio: 103,
    pose: function (p) {
      var a = mix(82, -13, p) * Math.PI / 180, r = 57.5;
      return { pelve: DEITADO, coluna: [-5, 3], cabeca: 6, perna: PES_BANCO,
        braco: { pega: [21 + r * Math.sin(a), 51 + 5.5 * p + r * Math.cos(a), -23], eixo: [0, 0, -1], cotovelo: [mix(0.9, 1, p), mix(-1, -0.35, p), 0.25], dedos: FEC, ombro: [0, mix(-8, 8, p)] } };
    },
    aparelho: function (g) { banco(g('fixo'), 44, -58, 32); halter(g('halter'), 6, 5.6); },
    mover: function (p, q) { return { halter: halteres(q) }; }
  };
  E.triceps_testa = {
    cam: [-20, 14], musculos: { triceps: 1 }, centro: [0, 54, -4], raio: 90,
    pose: function (p) {
      /* braço inclinado para trás; o antebraço gira em torno do cotovelo */
      var t = mix(206, 117, p) * Math.PI / 180, f = [-0.2, Math.sin(t), Math.cos(t)];
      return { pelve: DEITADO, coluna: [-3, 2], cabeca: 4, perna: PES_BANCO,
        braco: { E: [17.5, 80, -35], f: f, eixo: [-0.93, 0.0, mix(0.1, -0.36, p)], dobra: 8, dedos: FEC, ombro: [2, 6] } };
    },
    aparelho: function (g) {
      banco(g('fixo'), 44, -58, 32); var m = g('barra');
      m.tubo([[-46, 0, 0], [-22, 0, 0], [-16, 0, 4.5], [-6.5, 0, -1.8], [0, 0, 2], [6.5, 0, -1.8], [16, 0, 4.5], [22, 0, 0], [46, 0, 0]], 1.35, CR, 2.2);
      [1, -1].forEach(function (s) { m.cil([s * 27, 0, 0], [s * 28.5, 0, 0], 3.2, CR); m.cil([s * 28.5, 0, 0], [s * 46, 0, 0], 2.2, CR); anilha(m, [s * 28.6, 0, 0], [s, 0, 0], 12.5, 3.2); m.cil([s * 32.4, 0, 0], [s * 34.6, 0, 0], 3.1, PL); });
    },
    mover: function (p, q) {
      /* a barra W acompanha a mão */
      var y = M.norm([0, q.P[1], q.P[2]]), x = [1, 0, 0]; return { barra: M.m4([1, 0, 0, 0, y[1], y[2], 0, -y[2], y[1]], [0, q.G[1], q.G[2]]) };
    }
  };
  E.triceps_barra_v = (function () {
    var ALTO = [0, 206, 40];
    return {
      cam: [2, 8], musculos: { triceps: 1 }, centro: [0, 83, 19], raio: 93,
      pose: function (p) {
        var t = mix(106, 7, p) * Math.PI / 180;
        return { pelve: pelveEmPe(91.5, 13), coluna: [3, 4], cabeca: -10, perna: { tornozelo: [14, 7.4, -3], joelho: [0.12, 0, 1], pe: [[0.18, 0, 1], [0, 1, 0]] },
          braco: { E: [22.5, 108, mix(11, 15, p)], f: [mix(-0.40, -0.27, p), -Math.cos(t), Math.sin(t)], eixo: [-0.86, 0.45 * Math.sin(t), 0.45 * Math.cos(t)], dobra: -4, dedos: FEC, ombro: [-3, 4] } };
      },
      aparelho: function (g) {
        var m = g('fixo'); torre(m, 0, 74, 212, 22); pilha(m, [0, 206, 74], 15, 28); m.viga([0, 210, 76], [0, 210, 34], [7, 7], FE); roldana(m, [0, 203, 40], [1, 0, 0], 5.5); traves(m, 96, 34); [-1, 1].forEach(function (s) { m.viga([s * 22, 3, 30], [s * 22, 3, 98], [6, 5], FE); });
        cabo(g('cabo'));
        var b = g('barra'); b.tubo([[-18, -8.6, 0], [-1.6, 0, 0], [1.6, 0, 0], [18, -8.6, 0]], 1.5, CR, 1.5); [1, -1].forEach(function (s) { manopla(b, [s * 7, -2.9, 0], [s * 17.6, -8.4, 0], 1.9); }); b.cil([0, 0, 0], [0, 5, 0], 1, CR); b.esfera([0, 6, 0], 1.8, PL);
      },
      mover: function (p, q) {
        var c = [0, q.G[1], q.G[2]], a = M.norm(M.sub(ALTO, c)), x = [1, 0, 0], z = M.cross(x, a), o = M.mad(c, a, 4.6);
        return { barra: M.m4([1, 0, 0, a[0], a[1], a[2], z[0], z[1], z[2]], o), cabo: ligar(M.mad(o, a, 7), [0, 203, 45 - 10.4]) };
      }
    };
  })();

  /* ================= TREINO B ================= */
  E.barra_assistida = (function () {
    function y(p) { return mix(107.5, 157, p); }
    return {
      cam: [52, 5], musculos: { dorsal: 1, escapula: 0.5, trapezio: 0.35, biceps: 0.5 }, centro: [0, 137, -5], raio: 111,
      pose: function (p) {
        var Y = y(p);
        return { pelve: { r: M.rx(mix(-3, -13, p)), p: [0, Y, mix(-7, -1, p)] }, coluna: [-3 * p, -8 * p], cabeca: mix(-8, -10, p),
          perna: { joelhoEm: [13, Y - 45, mix(4, 7, p)], tornozelo: [12, Y - 47, -44], joelho: [0, 0.1, 1], pe: 38 },
          braco: { pega: [36, 218, 6], eixo: [-0.97, 0.16, 0], cotovelo: [mix(0.8, 0.75, p), mix(-0.4, -1, p), mix(0.5, -0.25, p)], dobra: 0, dedos: FEC, ombro: [mix(20, -5, p), mix(6, -8, p)] } };
      },
      aparelho: function (g) {
        var m = g('fixo');
        [-1, 1].forEach(function (s) { m.viga([s * 30, 0, 52], [s * 30, 222, 52], [7, 9], FE); m.viga([s * 30, 3, -34], [s * 30, 3, 66], [7, 6], FE); m.caixa([s * 30, 1, -33], [8, 2, 5], BO, 0.6); m.tubo([[s * 30, 219, 52], [s * 30, 219, 14], [s * 24, 219, 6], [s * 12, 219, 6]], 2, FE, 6); m.tubo([[s * 18, 219, 6], [s * 28, 217.2, 6], [s * 46, 220, 6], [s * 56, 215, 6]], 1.7, CR, 4); manopla(m, [s * 30, 217.7, 6], [s * 43, 219.4, 6], 2); m.tubo([[s * 30, 118, 52], [s * 33, 118, 22], [s * 33, 118, 4]], 1.9, FE, 6); manopla(m, [s * 33, 118, 18], [s * 33, 118, 3], 2.1); m.caixa([s * 21, 24, -26], [18, 3, 16], PL, 0.8); m.viga([s * 30, 24, -26], [s * 30, 3, -26], [5, 5], FE); });
        m.viga([-33, 222, 52], [33, 222, 52], [9, 7], FE); m.viga([-33, 3, 60], [33, 3, 60], [9, 6], FE); pilha(m, [0, 210, 58], 14, 30);
        m.tubo([[-18, 219, 6], [18, 219, 6]], 1.7, CR);
        var a = g('apoio'); almofada(a, [0, 0, -12], [42, 7, 40], null, 2.6); a.caixa([0, -4.6, -12], [34, 2, 32], FE, 0.5); a.viga([0, -7, -26], [0, -7, 52], [8, 6], FE); a.caixa([0, -7, 52], [22, 14, 9], FE, 1);
      },
      mover: function (p) { return { apoio: M.m4(M.I(), [0, y(p) - 45 - 9.6, 0]) }; }
    };
  })();
  E.remada_baixa = (function () {
    var R0 = [0, 34, 118];
    function inc(p) { return mix(20, -4, p); }
    return {
      cam: [38, 13], musculos: { dorsal: 1, escapula: 0.55, trapezio: 0.5, biceps: 0.5 }, centro: [0, 80, 34], raio: 76,
      pose: function (p) {
        return { pelve: { r: M.rx(inc(p)), p: [0, 52.5, -8] }, coluna: [mix(6, 0, p), mix(12, -4, p)], cabeca: mix(-16, 2, p),
          perna: { tornozelo: [13, 37, 74], joelho: [0.12, 1, 0.2], pe: [[0.08, 0.86, 0.5], [0, 0.5, -0.86]] },
          braco: { pega: [4.6, mix(77, 72.5, p), mix(82, 21, p)], eixo: [0.05, 1, mix(0.2, 0.1, p)], cotovelo: [mix(0.4, 0.28, p), -0.7, -1], recuo: [7.6, 3], dedos: FEC, ombro: [0, mix(13, -12, p)] } };
      },
      aparelho: function (g) {
        var m = g('fixo'); almofada(m, [0, 43, 6], [30, 7, 58], null, 2.6); m.viga([0, 36, -20], [0, 36, 34], [8, 6], FE); m.viga([0, 32, -18], [0, 32, 112], [8, 7], FE); m.viga([0, 4, -14], [0, 30, -14], [7, 7], FE); traves(m, -14, 26);
        torre(m, 0, 122, 176, 24); pilha(m, [0, 170, 124], 14, 30); traves(m, 140, 34); roldana(m, R0, [1, 0, 0], 6); m.viga([0, 32, 108], [0, 32, 124], [8, 8], FE);
        [-1, 1].forEach(function (s) { m.caixa([s * 15, 35, 84], [15, 26, 2.6], PL, 0.8, M.rx(30)); m.viga([s * 15, 32, 88], [0, 32, 92], [5, 5], FE); });
        cabo(g('cabo')); var t = g('tri');
        [-1, 1].forEach(function (s) { manopla(t, [s * 4.6, -6.5, 0], [s * 4.6, 6.5, 0], 1.9); t.tubo([[s * 4.6, -6.5, 0], [s * 4.6, -8, 0.6], [s * 1, 0, 13]], 0.9, CR, 1.5); t.tubo([[s * 4.6, 6.5, 0], [s * 4.6, 8, 0.6], [s * 1, 0, 13]], 0.9, CR, 1.5); });
        t.caixa([0, 0, 14], [4, 3, 3], CR, 0.8);
      },
      mover: function (p, q) {
        var c = [0, q.G[1], q.G[2]], z = M.norm(M.sub([0, 40, 118], c)), x = [1, 0, 0], y = M.cross(z, x);
        return { tri: M.m4([1, 0, 0, y[0], y[1], y[2], z[0], z[1], z[2]], c), cabo: ligar(M.mad(c, z, 15), [0, 40, 118]) };
      }
    };
  })();
  E.remada_articulada = (function () {
    var pel = { r: M.rx(9), p: [0, 60, -16.5] }, PV = [0, 163, 62];
    function mao(p) { /* o braço da máquina gira em torno de PV */
      var a = mix(8, -28, p) * Math.PI / 180, r = 64; return [mix(36, 41, p), PV[1] - r * Math.cos(a), PV[2] + r * Math.sin(a) - 9]; }
    return {
      cam: [40, 12], musculos: { dorsal: 1, escapula: 1, trapezio: 0.6, delt_post: 0.5 }, centro: [0, 66, 26], raio: 82,
      pose: function (p) {
        return { pelve: pel, coluna: [0, mix(4, -5, p)], cabeca: -8, perna: { tornozelo: [25, 7.4, 6], joelho: [0.45, 0.6, 1], pe: [[0.3, 0, 1], [0, 1, 0]] },
          braco: { pega: mao(p), eixo: [-1, 0, 0.08], cotovelo: [1, mix(-0.6, -0.42, p), -0.5], dedos: FEC, ombro: [0, mix(14, -14, p)] } };
      },
      aparelho: function (g) {
        var m = g('fixo'); almofada(m, [0, 45.6, -12.5], [32, 7, 32], null, 2.6); m.viga([0, 4, -8], [0, 40, -8], [8, 8], FE); traves(m, -16, 30);
        var c = wp(pel, [0, 124, 19.6]); almofada(m, c, [26, 34, 7.5], pel.r); m.viga(M.add(c, [0, -6, 5]), [0, 88, 58], [7, 7], FE);
        m.viga([0, 4, -22], [0, 4, 78], [8, 7], FE); m.viga([0, 4, 62], [0, 163, 62], [9, 9], FE); traves(m, 76, 34); m.viga([-44, 163, 62], [44, 163, 62], [7, 7], FE);
        var b = g('braco');
        [1].forEach(function () { b.cil([-3.6, 0, 0], [3.6, 0, 0], 5, PL); b.viga([0, 0, 0], [0, -54, 0], [5, 7], FE); b.tubo([[0, -52, 0], [0, -64, 0], [0, -64, -9]], 2, FE, 4); manopla(b, [-8, -64, -9], [8, -64, -9], 2); b.viga([0, -18, 0], [0, -20, 24], [5, 5], FE); b.cil([-9, -20, 26], [9, -20, 26], 2.3, CR); anilha(b, [4, -20, 26], [1, 0, 0], 15, 3.6); });
      },
      mover: function (p) {
        var a = mix(8, -28, p), x = mix(36, 41, p); function mt(s) { return M.m4(M.rx(-a), [s * x, PV[1], PV[2]]); }
        return { braco: [mt(1), mt(-1)] };
      }
    };
  })();
  E.crucifixo_invertido = (function () {
    var pel = { r: M.rx(3), p: [0, 60, -12] };
    function ang(p) { return mix(6, 84, p) * Math.PI / 180; }
    return {
      cam: [44, 24], musculos: { delt_post: 1, trapezio: 0.6, escapula: 0.6 }, centro: [0, 65, 23], raio: 78,
      pose: function (p) {
        var a = ang(p), r = 61.5;
        return { pelve: pel, coluna: [0, 0], cabeca: -3, perna: { tornozelo: [25, 7.4, 8], joelho: [0.45, 0.6, 1], pe: [[0.3, 0, 1], [0, 1, 0]] },
          braco: { pega: [17 + r * Math.sin(a), 104, -3 + r * Math.cos(a)], eixo: [0, 1, 0], cotovelo: [0.6 * Math.cos(a), -0.45, -0.8 * Math.sin(a) - 0.1], dedos: FEC, ombro: [0, mix(6, -12, p)] } };
      },
      aparelho: function (g) {
        var m = g('fixo'); almofada(m, [0, 46, -8], [32, 7, 32], null, 2.6); m.viga([0, 4, -6], [0, 40, -6], [8, 8], FE); traves(m, -18, 30);
        almofada(m, wp(pel, [0, 122, 20]), [24, 42, 8], pel.r); m.viga([0, 86, 16], [0, 86, 48], [7, 7], FE);
        m.viga([0, 4, -22], [0, 4, 66], [8, 7], FE); torre(m, 0, 54, 172, 20); pilha(m, [0, 160, 56], 14, 28); traves(m, 66, 34); m.viga([0, 169, 58], [0, 169, -4], [10, 7], FE); m.cil([0, 158, -3], [0, 172, -3], 6, PL);
        var b = g('braco'); b.viga([4, 0, 0], [46, 0, 0], [6, 6], FE); b.tubo([[44, 0, 0], [61.5, 0, 0], [61.5, -45, 0]], 2, FE, 7); manopla(b, [61.5, -64, 0], [61.5, -45, 0], 2); b.caixa([61.5, -44, 0], [5, 4, 5], PL, 1);
      },
      mover: function (p) {
        var a = ang(p); /* braço esquerdo: +X vira a direção da mão */
        return { braco: [M.m4([Math.sin(a), 0, Math.cos(a), 0, 1, 0, -Math.cos(a), 0, Math.sin(a)], [17, 161, -3]), M.m4([-Math.sin(a), 0, Math.cos(a), 0, 1, 0, -Math.cos(a), 0, -Math.sin(a)], [-17, 161, -3])] };
      }
    };
  })();
  E.rosca_inclinada = (function () {
    var pel = { r: M.rx(-32), p: [0, 55.5, 4] };
    return {
      cam: [-60, 10], musculos: { biceps: 1, braquial: 0.5 }, centro: [0, 57, 18], raio: 81,
      pose: function (p) {
        var t = mix(4, 138, p) * Math.PI / 180, S = wp(pel, [21.2, 140, 2]);
        return { pelve: pel, coluna: [0, 0], cabeca: 4, perna: { tornozelo: [24, 7.4, 48], joelho: [0.4, 1, 0.5], pe: [[0.28, 0, 1], [0, 1, 0]] },
          braco: { E: [S[0] + 5, S[1] - 25, S[2] + mix(-2, 3, p)], f: [0.10, -Math.cos(t), Math.sin(t)], eixo: [1, 0, 0], dobra: mix(6, -6, p), dedos: FEC, ombro: [-3, -6] } };
      },
      aparelho: function (g) { bancoInclinado(g('fixo'), pel, 49.5, 160); halter(g('halter'), 5.8, 5.6); },
      mover: function (p, q) { return { halter: halteres(q) }; }
    };
  })();
  E.rosca_martelo = {
    cam: [-42, 7], musculos: { braquial: 1, braquiorradial: 1, biceps: 0.7 }, centro: [0, 87, 16], raio: 95,
    pose: function (p) {
      var t = mix(6, 132, p) * Math.PI / 180, f = [0.03, -Math.cos(t), Math.sin(t)];
      return { pelve: pelveEmPe(93, 1), coluna: [0, 0], cabeca: 0, perna: emPe(14),
        braco: { E: [25.5, 115.5, mix(1, 3, p)], f: f, eixo: M.cross([-1, 0, 0], f), dedos: FEC, ombro: [-3, 0] } };
    },
    aparelho: function (g) { g('fixo'); halter(g('halter'), 6, 5.8); },
    mover: function (p, q) { return { halter: halteres(q) }; }
  };
  E.prancha = {
    cam: [-24, 5], musculos: { abdomen: 1, obliquo: 0.6, lombar: 0.4, gluteo: 0.3 }, centro: [0, 18, -26], raio: 94,
    pose: function () {
      return { pelve: { r: M.rx(83.5), p: [0, 37.6, -34] }, coluna: [1, 2], cabeca: -6, perna: { tornozelo: [10, 17.2, -121], joelho: [0, -1, 0], pe: [[0, -0.97, 0.26], [0, 0.26, -0.97].map(function (x, i) { return i === 1 ? 0.3 : i === 2 ? -0.95 : 0; })], dedos: 62 },
        braco: { E: [19, 4.8, 12], f: [-0.22, -0.02, 1], eixo: [-1, 0, 0], dedos: ABERTA, polegar: null, ombro: [0, 10] } };
    },
    aparelho: function (g) { g('fixo').caixa([0, 0.6, -40], [70, 1.2, 190], BO, 0.5); }
  };

  /* ================= TREINO C ================= */
  E.hack = (function () {
    var AN = [17, 27, 34], d = M.norm([0, 0.80, -0.60]), g0 = Math.atan2(0.6, 0.8) * 180 / Math.PI;
    var H1 = [0, AN[1] + 78, AN[2] - 34];
    function pel(p) { var h = M.mad(H1, d, -mix(43, 0, p)), r = M.rx(-g0); return { r: r, p: M.sub(h, M.mv(r, [0, 0.4, 4.9])) }; }
    var P1 = null;
    return {
      cam: [-36, 9], musculos: { reto_femoral: 1, vasto_lateral: 1, vasto_medial: 1, gluteo: 0.5, adutores: 0.3 }, centro: [0, 95, 14], raio: 88,
      pose: function (p) {
        var q = pel(p), G = wp(q, [31, 143, 14]);
        return { pelve: q, coluna: [0, 0], cabeca: 4, perna: { tornozelo: AN, joelho: [0.28, 0.5, 1], pe: [[0.16, 0.36, 0.93], [0, 0.93, -0.36]] },
          braco: { pega: G, eixo: M.mv(q.r, [-1, 0.1, 0]), cotovelo: [0.75, -1, -0.1], dedos: FEC, ombro: [2, 0] } };
      },
      aparelho: function (g) {
        var m = g('fixo'), q = pel(1), q0 = pel(0);
        m.caixa([0, AN[1] - 10.5, AN[2] + 4], [66, 3.4, 40], PL, 0.8, M.rx(-21)); m.viga([-26, 4, 30], [-26, 14, 34], [6, 6], FE); m.viga([26, 4, 30], [26, 14, 34], [6, 6], FE); traves(m, 50, 38);
        [-1, 1].forEach(function (s) { var a = wp(q0, [s * 27, 62, -20]), b = wp(q, [s * 27, 150, -20]); a = M.mad(a, d, 2); m.cil(a, b, 2.4, CR, 0.5, 18); m.viga([s * 27, 3, 52], [s * 27, 3, b[2] - 4], [7, 6], FE); m.viga([s * 27, 3, b[2]], b, [7, 7], FE); m.viga([s * 27, 3, 40], a, [6, 6], FE); });
        var b = wp(q, [0, 150, -20]); m.viga([-30, b[1], b[2]], [30, b[1], b[2]], [7, 7], FE); traves(m, b[2] - 2, 38);
        /* carrinho, montado na posição p=1 */
        P1 = q.p; var c = g('carro');
        padCorpo(c, q, [0, 123, -12.6], [36, 58, 8]); padCorpo(c, q, [0, 158, -8.4], [22, 13, 7]);
        [-1, 1].forEach(function (s) { almofada(c, wp(q, [s * 17, 153, 0]), [13, 8, 24], q.r); c.viga(wp(q, [s * 17, 156, -16]), wp(q, [s * 17, 158, 6]), [5, 4], FE); c.tubo([wp(q, [s * 23, 156, 4]), wp(q, [s * 31, 154, 10]), wp(q, [s * 31, 143, 14])], 1.8, FE, 4); manopla(c, wp(q, [s * 24, 143, 14]), wp(q, [s * 38, 143, 14]), 2); c.cil(wp(q, [s * 30, 112, -20]), wp(q, [s * 52, 112, -20]), 2.3, CR); anilha(c, wp(q, [s * 33, 112, -20]), [s, 0, 0], 19, 4); anilha(c, wp(q, [s * 37.4, 112, -20]), [s, 0, 0], 19, 4); c.caixa(wp(q, [s * 27, 140, -20]), [8, 12, 8], PL, 1, q.r); c.caixa(wp(q, [s * 27, 100, -20]), [8, 12, 8], PL, 1, q.r); });
        c.caixa(wp(q, [0, 122, -19.5]), [50, 46, 3], FE, 0.8, q.r);
      },
      mover: function (p) { return { carro: M.m4(M.I(), M.sub(pel(p).p, pel(1).p)) }; }
    };
  })();
  E.mesa_flexora = (function () {
    var pel = { r: M.rx(90), p: [0, 76, 0] }, K = [11.5, 69.5, -42.5];
    function sh(p) { var a = mix(6, 112, p) * Math.PI / 180; return [0, Math.sin(a), -Math.cos(a)]; }
    return {
      cam: [-34, 17], musculos: { posterior_coxa: 1, gastrocnemio: 0.45 }, centro: [0, 79, -1], raio: 95,
      pose: function (p) {
        return { pelve: pel, coluna: [-4, -6], cabeca: -12, perna: { joelhoEm: K, tornozelo: M.mad(K, sh(p), 44), joelho: [0, -1, 0], pe: mix(6, -4, p) },
          braco: { pega: [25, 55, 58], eixo: [0, 0, 1].map(function (x, i) { return [0, 0.05, 1][i]; }), cotovelo: [1, 0.2, 0.2], mao: [0.1, -1, 0.1], dedos: FEC, ombro: [6, 6] } };
      },
      aparelho: function (g) {
        var m = g('fixo'); almofada(m, [0, 55.2, 30], [34, 8, 58], M.rx(-3), 3); almofada(m, [0, 54.6, -20], [38, 8, 40], M.rx(5), 3); m.viga([0, 49, -36], [0, 49, 56], [9, 7], FE);
        m.viga([0, 4, 40], [0, 47, 40], [8, 8], FE); m.viga([0, 4, -26], [0, 47, -26], [8, 8], FE); m.viga([0, 4, -46], [0, 4, 62], [8, 7], FE); traves(m, 58, 32); traves(m, -44, 34);
        [-1, 1].forEach(function (s) { m.tubo([[s * 6, 50, 52], [s * 25, 50, 52], [s * 25, 55, 52]], 1.7, FE, 3); manopla(m, [s * 25, 55, 51], [s * 25, 55, 66], 2); });
        torre(m, 48, -44, 128, 16); pilha(m, [48, 122, -44], 11, 22); m.viga([20, 66, -42.5], [48, 66, -42.5], [6, 6], FE);
        var a = g('alav'); a.cil([15.5, 0, 0], [25, 0, 0], 5.5, PL); a.viga([22, 0, 0], [22, 0, -38], [5, 6], FE); a.cil([-17, 8.6, -38], [23.6, 8.6, -38], 1.5, CR); a.viga([22, 8.6, -38], [22, 0, -36], [5, 5], FE); rolo(a, [0, 8.6, -38], 16, 5.2);
      },
      mover: function (p) { var a = mix(6, 112, p); return { alav: M.m4(M.rx(a), K.map(function (x, i) { return i ? x : 0; })) }; }
    };
  })();
  E.leg_press_horizontal = (function () {
    var AN = [15, 66, 71], r = M.rx(-28);
    function pel(p) { var h = [0, 57, AN[2] - mix(58, 84.5, p)]; return { r: r, p: M.sub(h, M.mv(r, [0, 0.4, 4.9])) }; }
    return {
      cam: [-26, 14], musculos: { reto_femoral: 1, vasto_lateral: 1, vasto_medial: 1, gluteo: 0.5 }, centro: [0, 88, 20], raio: 69,
      pose: function (p) {
        var q = pel(p);
        return { pelve: q, coluna: [0, 0], cabeca: 8, perna: { tornozelo: AN, joelho: [0.3, 1, 0], pe: [[0.12, 0.98, 0.17], [0, 0.17, -0.98]] },
          braco: { pega: M.add(q.p, [27, -2, 9]), eixo: [0, 0.1, 1], cotovelo: [0.7, 0, -1], dedos: FEC, ombro: [0, 0] } };
      },
      aparelho: function (g) {
        var m = g('fixo'), q = pel(1); m.caixa([0, 70, AN[2] + 10], [62, 50, 3.6], PL, 1, M.rx(-9)); m.viga([-20, 4, 92], [-20, 88, 86], [7, 7], FE); m.viga([20, 4, 92], [20, 88, 86], [7, 7], FE); m.viga([-20, 74, 88], [20, 74, 88], [6, 6], FE);
        [-1, 1].forEach(function (s) { m.cil([s * 13, 27, -44], [s * 13, 27, 90], 2.2, CR, 0.5, 18); }); traves(m, 92, 36); traves(m, -46, 36); m.viga([0, 3, -46], [0, 3, 92], [8, 6], FE); m.viga([-15, 27, -46], [15, 27, -46], [7, 7], FE); m.viga([0, 4, -46], [0, 27, -46], [8, 7], FE); m.viga([-22, 27, 90], [22, 27, 90], [7, 7], FE);
        torre(m, 58, 30, 150, 16); pilha(m, [58, 144, 30], 13, 22);
        var c = g('carro'), z = q.p[2];
        almofada(c, [0, q.p[1] - 8.4, z + 12], [38, 8, 36], M.rx(-9), 2.8); padCorpo(c, q, [0, 126, -12.6], [38, 56, 8]); padCorpo(c, q, [0, 163, -8.6], [24, 15, 7]);
        c.viga(wp(q, [0, 100, -20]), wp(q, [0, 166, -20]), [8, 6], FE); c.caixa([0, 33, z + 4], [36, 6, 44], FE, 1); c.viga([0, 34, z + 12], [0, q.p[1] - 12, z + 12], [14, 10], FE); c.viga([0, 34, z - 14], wp(q, [0, 118, -20]), [8, 8], FE);
        [-1, 1].forEach(function (s) { c.tubo([[s * 14, q.p[1] - 20, z + 6], [s * 27, q.p[1] - 20, z + 6], [s * 27, q.p[1] - 3, z + 6]], 1.8, FE, 4); manopla(c, [s * 27, q.p[1] - 2, z + 2], [s * 27, q.p[1] - 2, z + 17], 2.1); });
      },
      mover: function (p) { return { carro: M.m4(M.I(), M.sub(pel(p).p, pel(1).p)) }; }
    };
  })();
  function maquinaPerna(g, pel, K, lado) {
    var m = g('fixo'); cadeira(m, pel, 52, 156, 48);
    [-1, 1].forEach(function (s) { m.tubo([[s * 18, 40, pel.p[2] + 4], [s * 29, 40, pel.p[2] + 4], [s * 29, 53, pel.p[2] + 4]], 1.8, FE, 4); manopla(m, [s * 29, 54, pel.p[2] - 2], [s * 29, 54, pel.p[2] + 14], 2.1); });
    torre(m, 52, pel.p[2] - 4, 140, 16); pilha(m, [52, 134, pel.p[2] - 4], 12, 22); m.viga([22, K[1], K[2]], [52, K[1], K[2]], [6, 6], FE); m.viga([52, 3, pel.p[2] - 4], [52, K[1], K[2]], [6, 6], FE);
  }
  E.cadeira_flexora = (function () {
    var pel = { r: M.rx(-14), p: [0, 59, -18] }, K = [12, 59, 29.5];
    function sh(p) { return dirAng(mix(84, -22, p)); }
    return {
      cam: [-20, 2], musculos: { posterior_coxa: 1, gastrocnemio: 0.4 }, centro: [0, 71, 22], raio: 73,
      pose: function (p) {
        return { pelve: pel, coluna: [0, 0], cabeca: 5, perna: { joelhoEm: K, tornozelo: M.mad(K, sh(p), 44), joelho: M.orto([0, 1, 0.4], [0, -0.1, 1]), pe: mix(0, -6, p) },
          braco: { pega: [29, 54, -12], eixo: [0, 0.05, 1], cotovelo: [0.6, 0.1, -1], dedos: FEC, ombro: [0, 0] } };
      },
      aparelho: function (g) {
        maquinaPerna(g, pel, K); var m = g('fixo'); rolo(m, [0, 72.5, 17], 19, 4.6); m.viga([24, 72.5, 17], [24, 50, 12], [4, 5], FE); m.viga([-24, 72.5, 17], [-24, 50, 12], [4, 5], FE);
        var a = g('alav'); a.cil([17, 0, 0], [26, 0, 0], 5.5, PL); a.viga([23, 0, 0], [23, -40, 0], [5, 6], FE); a.viga([23, -39, 0], [23, -39, -8], [5, 5], FE); rolo(a, [0, -39, -8.6], 18, 5);
      },
      mover: function (p) { return { alav: M.m4(M.rx(-mix(84, -22, p)), [0, K[1], K[2]]) }; }
    };
  })();
  E.extensora = (function () {
    var pel = { r: M.rx(-14), p: [0, 59, -18] }, K = [12, 59, 29.5];
    function an(p) { return mix(-12, 84, p); }
    return {
      cam: [-36, 12], musculos: { reto_femoral: 1, vasto_lateral: 1, vasto_medial: 1 }, centro: [0, 72, 22], raio: 77,
      pose: function (p) {
        return { pelve: pel, coluna: [0, 0], cabeca: 5, perna: { joelhoEm: K, tornozelo: M.mad(K, dirAng(an(p)), 44), joelho: M.orto([0, 1, 0.4], [0, -0.1, 1]), pe: mix(6, 2, p) },
          braco: { pega: [29, 54, -12], eixo: [0, 0.05, 1], cotovelo: [0.6, 0.1, -1], dedos: FEC, ombro: [0, 0] } };
      },
      aparelho: function (g) { maquinaPerna(g, pel, K); var a = g('alav'); a.cil([17, 0, 0], [26, 0, 0], 5.5, PL); a.viga([23, 0, 0], [23, -37, 0], [5, 6], FE); a.viga([23, -36, 0], [23, -36, 9], [5, 5], FE); rolo(a, [0, -36, 9.4], 18, 5); },
      mover: function (p) { return { alav: M.m4(M.rx(-an(p)), [0, K[1], K[2]]) }; }
    };
  })();
  E.panturrilha = (function () {
    var B = [13, 21.6, 14], AN0 = [0, 5.6, -13];
    function giro(p) { return mix(-17, 33, p); }
    function torn(p) { return M.add(B, M.mv(M.rx(giro(p)), AN0)); }
    function pel(p) { var a = torn(p); return { r: M.rx(1), p: [0, a[1] + 86.4, a[2] - 5.2] }; }
    return {
      cam: [38, 8], musculos: { gastrocnemio: 1, soleo: 0.7 }, centro: [0, 108, 13], raio: 103,
      pose: function (p) {
        var q = pel(p), a = torn(p), g = giro(p), R = M.rx(g);
        return { pelve: q, coluna: [0, 0], cabeca: 0, perna: { tornozelo: a, joelho: [0.05, 0, 1], pe: [M.mv(R, [0.06, 0, 1]), M.mv(R, [0, 1, 0])], dedos: Math.max(0, g) },
          braco: { pega: M.add(q.p, [27, 47, 27]), eixo: [0, 1, 0.1], cotovelo: [0.8, -1, -0.2], dedos: FEC, ombro: [0, 4] } };
      },
      aparelho: function (g) {
        var m = g('fixo'), q = pel(1); m.caixa([0, 13.5, 20], [54, 10, 18], PL, 1.6); m.caixa([0, 19, 20], [52, 1.6, 17], BO, 0.6); m.caixa([0, 5, 20], [60, 8, 26], FE, 1);
        torre(m, 0, 58, 206, 24); pilha(m, [0, 200, 60], 15, 30); traves(m, 74, 36); [-1, 1].forEach(function (s) { m.viga([s * 24, 3, 6], [s * 24, 3, 76], [6, 6], FE); });
        var c = g('carro'), y = q.p[1];
        [-1, 1].forEach(function (s) { almofada(c, [s * 17.5, y + 57.4, q.p[2] + 7], [13, 9, 26], M.rx(4), 3.6); c.viga([s * 17.5, y + 63.5, q.p[2] - 2], [s * 17.5, y + 65, 50], [6, 5], FE); c.tubo([[s * 27, y + 66, 26], [s * 27, y + 60, 26], [s * 27, y + 38, 24]], 1.8, FE, 3); c.viga([s * 17.5, y + 66, 26], [s * 27, y + 66, 26], [4, 4], FE); manopla(c, [s * 27, y + 40, 24.4], [s * 27, y + 54, 25.6], 2); });
        c.caixa([0, y + 66, 50], [44, 12, 9], FE, 1.4);
      },
      mover: function (p) { return { carro: M.m4(M.I(), [0, pel(p).p[1] - pel(1).p[1], 0]) }; }
    };
  })();
  E.abdominal_supra = {
    cam: [-40, 27], musculos: { abdomen: 1, obliquo: 0.35 }, centro: [0, 20, -8], raio: 74,
    pose: function (p) {
      return { pelve: { r: M.rx(-90), p: [0, 4.3, 4] }, coluna: [mix(0, 12, p), mix(0, 34, p)], cabeca: mix(4, 12, p), perna: { tornozelo: [15, 8.6, 42], joelho: [0.15, 1, 0.1], pe: [[0.15, 0, 1], [0, 1, 0]] },
        braco: { preso: 'cabeca', pega: [9.4, 163.5, 0], eixo: [0.05, -0.92, -0.38], mao: [-0.42, 0.32, -0.85], cotovelo: [1, 0.02, 0.1], recuo: [8, 1.4], dedos: [16, 22, 14], polegar: null, ombro: [16, -6] } };
    },
    aparelho: function (g) { g('fixo').caixa([0, 0.6, -10], [74, 1.2, 190], BO, 0.5); }
  };
  return E;
})();
