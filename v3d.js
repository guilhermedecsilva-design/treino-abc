var V3D = (function () {
  var COL = [[83, 86, 90], [23, 130, 161], [130, 133, 136], [236, 237, 238], [110, 113, 116], [236, 237, 239], [43, 46, 49]];
  var LIGHT = (function () { var l = [-0.35, -0.85, 0.4], m = Math.hypot(l[0], l[1], l[2]); return [l[0] / m, l[1] / m, l[2] / m]; })();
  function rgb(c, k, toWhite) {
    var r, g, b;
    if (toWhite) { r = c[0] + (255 - c[0]) * k; g = c[1] + (255 - c[1]) * k; b = c[2] + (255 - c[2]) * k; }
    else { r = Math.min(255, c[0] * k); g = Math.min(255, c[1] * k); b = Math.min(255, c[2] * k); }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  function View(cv, d) {
    this.cv = cv; this.d = d; this.ctx = cv.getContext('2d');
    this.yaw = d.cam[0] * Math.PI / 180; this.pitch = d.cam[1] * Math.PI / 180;
    var n = d.ns + d.nd;
    this.P = new Float32Array(n * 3); this.R = new Float32Array(n * 5);
    for (var i = 0; i < d.ns * 3; i++) this.P[i] = d.S[i];
    this.set(1);
  }
  View.prototype.setCam = function (yawDeg, pitchDeg) { this.yaw = yawDeg * Math.PI / 180; this.pitch = pitchDeg * Math.PI / 180; };
  View.prototype.set = function (p) {
    var d = this.d; if (!d.nd) return;
    var F = d.F, x = p * (F - 1), j = Math.min(F - 2, Math.max(0, Math.floor(x))), fr = x - j;
    var base = d.ns * 3, n3 = d.nd * 3, D = d.D, P = this.P, o0 = j * n3, o1 = (j + 1) * n3;
    for (var k = 0; k < n3; k++) { var a = D[o0 + k]; P[base + k] = a + (D[o1 + k] - a) * fr; }
  };
  View.prototype.draw = function () {
    var cv = this.cv, ctx = this.ctx, W = cv.width, H = cv.height, d = this.d, bb = d.bb;
    if (!W || !H) return;
    var cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    var s = Math.min(W, H) * 0.49 / bb[3], Dd = bb[3] * 5, P = this.P, R = this.R, n = d.ns + d.nd;
    function proj(x, y, z, out) {
      x -= bb[0]; y -= bb[1]; z -= bb[2];
      var x1 = x * cy + z * sy, z1 = -x * sy + z * cy, ys = y * cp + z1 * sp, dep = z1 * cp - y * sp, f = Dd / (Dd - dep);
      out[0] = x1; out[1] = ys; out[2] = dep; out[3] = W / 2 + x1 * s * f; out[4] = H / 2 + ys * s * f; out[5] = f;
    }
    var tmp = [0, 0, 0, 0, 0, 0], i, k;
    for (i = 0; i < n; i++) { proj(P[3 * i], P[3 * i + 1], P[3 * i + 2], tmp); for (k = 0; k < 5; k++) R[5 * i + k] = tmp[k]; }
    var pr = d.pr, list = [], dmin = 1e9, dmax = -1e9;
    for (i = 0; i < pr.length; i++) {
      var q = pr[i], refs = q[3], m = refs.length, oc = (q[0] === 2 && q[4] === 1);
      if (oc) m -= 1;
      var dz = 0; for (k = 0; k < m; k++) dz += R[5 * refs[k] + 2]; dz /= m;
      if (oc && dz - R[5 * refs[m] + 2] <= 0.01) continue;
      list.push([dz + q[2], i, dz]);
      if (q[1] === 0) { if (dz < dmin) dmin = dz; if (dz > dmax) dmax = dz; }
    }
    list.sort(function (a, b) { return a[0] - b[0]; });
    var span = Math.max(1, dmax - dmin);
    ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (var L = 0; L < list.length; L++) {
      var q2 = pr[list[L][1]], t = Math.max(0, Math.min(1, (list[L][2] - dmin) / span)), c = q2[1], r = q2[3], col;
      if (c === 0) col = rgb(COL[0], 0.45 * (1 - t), true);
      else if (c === 1) col = rgb(COL[1], 0.3 * (1 - t), true);
      else if (c === 2) col = rgb(COL[2], 0.25 * (1 - t), true);
      else if (c === 6) col = rgb(COL[6], 0.4 * (1 - t), true);
      else col = rgb(COL[c], 0, true);
      if (q2[0] === 0) {
        var a = r[0] * 5, b = r[1] * 5;
        ctx.strokeStyle = col; ctx.lineWidth = q2[4] * s * (R[a + 0] * 0 + (tmpF(a) + tmpF(b)) / 2);
        ctx.beginPath(); ctx.moveTo(R[a + 3], R[a + 4]); ctx.lineTo(R[b + 3], R[b + 4]); ctx.stroke();
      } else if (q2[0] === 1) {
        var a1 = r[0] * 5; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(R[a1 + 3], R[a1 + 4], q2[4] * s * tmpF(a1), 0, 6.2832); ctx.fill();
      } else if (q2[0] === 2) {
        var mm = r.length - (q2[4] === 1 ? 1 : 0);
        ctx.beginPath();
        for (k = 0; k < mm; k++) { var o = r[k] * 5; if (k) ctx.lineTo(R[o + 3], R[o + 4]); else ctx.moveTo(R[o + 3], R[o + 4]); }
        ctx.closePath();
        if (c === 5) { ctx.fillStyle = col; ctx.fill(); continue; }
        var p0 = r[0] * 5, p1 = r[1] * 5, p2 = r[2] * 5;
        var ux = R[p1] - R[p0], uy = R[p1 + 1] - R[p0 + 1], uz = R[p1 + 2] - R[p0 + 2];
        var vx = R[p2] - R[p0], vy = R[p2 + 1] - R[p0 + 1], vz = R[p2 + 2] - R[p0 + 2];
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
        if (q2[4] === 1) {
          var oc2 = r[mm] * 5, cx = 0, cyy = 0, cz = 0;
          for (k = 0; k < mm; k++) { cx += R[r[k] * 5]; cyy += R[r[k] * 5 + 1]; cz += R[r[k] * 5 + 2]; }
          cx = cx / mm - R[oc2]; cyy = cyy / mm - R[oc2 + 1]; cz = cz / mm - R[oc2 + 2];
          if (nx * cx + ny * cyy + nz * cz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        }
        var br = 0.86 + 0.14 * (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
        ctx.fillStyle = rgb(COL[3], br, false); ctx.fill();
        ctx.strokeStyle = 'rgb(160,162,165)'; ctx.lineWidth = Math.max(1, s * 0.9); ctx.stroke();
      } else {
        var c0 = r[0] * 3, rr = q2[4], N = [q2[5], q2[6], q2[7]];
        var ax = Math.abs(N[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        var U = [N[1] * ax[2] - N[2] * ax[1], N[2] * ax[0] - N[0] * ax[2], N[0] * ax[1] - N[1] * ax[0]], ul = Math.hypot(U[0], U[1], U[2]);
        U = [U[0] / ul, U[1] / ul, U[2] / ul];
        var Vv = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]];
        ctx.beginPath();
        for (k = 0; k < 20; k++) {
          var an = k / 20 * 6.2832, ca = Math.cos(an) * rr, sa = Math.sin(an) * rr;
          proj(P[c0] + ca * U[0] + sa * Vv[0], P[c0 + 1] + ca * U[1] + sa * Vv[1], P[c0 + 2] + ca * U[2] + sa * Vv[2], tmp);
          if (k) ctx.lineTo(tmp[3], tmp[4]); else ctx.moveTo(tmp[3], tmp[4]);
        }
        ctx.closePath();
        ctx.fillStyle = c === 2 ? col : rgb(COL[3], 0.97, false); ctx.fill();
        ctx.strokeStyle = 'rgb(150,152,155)'; ctx.lineWidth = Math.max(1, s * 1.1); ctx.stroke();
      }
    }
    function tmpF(o) { var x = R[o + 2]; return Dd / (Dd - x); }
  };
  return View;
})();
