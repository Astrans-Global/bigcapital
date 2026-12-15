const S = 7;
const OX = 32;
const OY = 44;
const A = Math.cos(Math.PI / 6);

const P = (x, y, z) => [OX + (x - y) * A * S, OY + (x + y) * 0.5 * S - z * S];

const face = (role, pts) => ({ role, pts });
const loops = (role, rings) => ({ role, loops: rings });

function box(x0, y0, z0, w, d, h, roles = { t: 't', l: 'l', r: 'r' }) {
  const yF = y0 + d;
  const xF = x0 + w;
  const z1 = z0 + h;
  return [
    face(roles.l, [P(x0, yF, z0), P(xF, yF, z0), P(xF, yF, z1), P(x0, yF, z1)]),
    face(roles.r, [P(xF, y0, z0), P(xF, yF, z0), P(xF, yF, z1), P(xF, y0, z1)]),
    face(roles.t, [P(x0, y0, z1), P(xF, y0, z1), P(xF, yF, z1), P(x0, yF, z1)]),
  ];
}

function decalTop(points2d, z, role) {
  return face(role, points2d.map(([x, y]) => P(x, y, z)));
}

function decalLeft(x0, x1, z0, z1, yFace, role) {
  return face(role, [P(x0, yFace, z0), P(x1, yFace, z0), P(x1, yFace, z1), P(x0, yFace, z1)]);
}

function decalRight(y0, y1, z0, z1, xFace, role) {
  return face(role, [P(xFace, y0, z0), P(xFace, y1, z0), P(xFace, y1, z1), P(xFace, y0, z1)]);
}

function ellipse(cx, cy, rx, ry, steps = 24) {
  const pts = [];
  for (let i = 0; i < steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    pts.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]);
  }
  return pts;
}

function cylinder(cx, cy, z0, r, h, roles = { t: 't', l: 'l', r: 'r' }) {
  const top = P(cx, cy, z0 + h);
  const rx = r * S * 1.2247;
  const ry = r * S * 0.7071;
  const drop = h * S;
  const steps = 24;
  const topPts = ellipse(top[0], top[1], rx, ry, steps);
  const botPts = topPts.map(([x, y]) => [x, y + drop]);
  const leftTop = topPts.slice(12, 19);
  const leftBot = botPts.slice(12, 19).slice().reverse();
  const rightTop = topPts.slice(0, 7);
  const rightBot = botPts.slice(0, 7).slice().reverse();
  return [
    face(roles.l, leftTop.concat(leftBot)),
    face(roles.r, rightTop.concat(rightBot)),
    face(roles.t, topPts),
  ];
}

function cone(cx, cy, z0, r, h, roles = { t: 't', l: 'l', r: 'r' }) {
  const apex = P(cx, cy, z0 + h);
  const baseC = P(cx, cy, z0);
  const rx = r * S * 1.2247;
  const ry = r * S * 0.7071;
  const base = ellipse(baseC[0], baseC[1], rx, ry, 24);
  return [
    face(roles.l, [apex, base[18], base[12], base[6]]),
    face(roles.r, [apex, base[6], base[0], base[18]]),
    face(roles.t, base),
  ];
}

function pyramid(cx, cy, z0, w, h, roles = { t: 't', l: 'l', r: 'r' }) {
  const x0 = cx - w / 2;
  const y0 = cy - w / 2;
  const apex = P(cx, cy, z0 + h);
  const a = P(x0, y0, z0);
  const b = P(x0 + w, y0, z0);
  const c = P(x0 + w, y0 + w, z0);
  const d = P(x0, y0 + w, z0);
  return [
    face(roles.l, [apex, d, c]),
    face(roles.r, [apex, c, b]),
    face(roles.t, [apex, b, a, d]),
  ];
}

function prism(x0, y0, z0, w, d, h, ridgeAxis, roles = { t: 't', l: 'l', r: 'r' }) {
  if (ridgeAxis === 'x') {
    const ridge = [
      P(x0, y0 + d / 2, z0 + h),
      P(x0 + w, y0 + d / 2, z0 + h),
    ];
    return [
      face(roles.l, [P(x0, y0 + d, z0), P(x0 + w, y0 + d, z0), ridge[1], ridge[0]]),
      face(roles.r, [P(x0 + w, y0, z0), P(x0 + w, y0 + d, z0), ridge[1], P(x0 + w, y0, z0 + h * 0.15)]),
      face(roles.t, [P(x0, y0, z0), P(x0 + w, y0, z0), ridge[1], ridge[0]]),
    ];
  }
  const ridge = [
    P(x0 + w / 2, y0, z0 + h),
    P(x0 + w / 2, y0 + d, z0 + h),
  ];
  return [
    face(roles.l, [P(x0, y0 + d, z0), P(x0 + w, y0 + d, z0), ridge[1]]),
    face(roles.r, [P(x0 + w, y0, z0), P(x0 + w, y0 + d, z0), ridge[1], ridge[0]]),
    face(roles.t, [P(x0, y0, z0), P(x0 + w, y0, z0), ridge[0]]),
  ];
}

function sphere(cx, cy, cz, r, roles = { t: 't', l: 'l', r: 'r' }) {
  const c = P(cx, cy, cz);
  const rad = r * S;
  return [
    face(roles.l, ellipse(c[0], c[1], rad, rad, 24)),
    face(roles.t, ellipse(c[0] - rad * 0.28, c[1] - rad * 0.28, rad * 0.38, rad * 0.38, 16)),
  ];
}

function ring(cx, cy, z, rOuter, rInner, role) {
  const c = P(cx, cy, z);
  const outer = ellipse(c[0], c[1], rOuter * S * 1.2247, rOuter * S * 0.7071, 24);
  const inner = ellipse(c[0], c[1], rInner * S * 1.2247, rInner * S * 0.7071, 24).reverse();
  return loops(role, [outer, inner]);
}

function arrowTop(x, y, z, dir, len, role) {
  const shaft = 0.28;
  const head = 0.55;
  let pts;
  if (dir === '+x') {
    pts = [[x, y - shaft], [x + len - head, y - shaft], [x + len - head, y - head], [x + len, y], [x + len - head, y + head], [x + len - head, y + shaft], [x, y + shaft]];
  } else if (dir === '-x') {
    pts = [[x, y - shaft], [x - len + head, y - shaft], [x - len + head, y - head], [x - len, y], [x - len + head, y + head], [x - len + head, y + shaft], [x, y + shaft]];
  } else if (dir === '+y') {
    pts = [[x - shaft, y], [x - shaft, y + len - head], [x - head, y + len - head], [x, y + len], [x + head, y + len - head], [x + shaft, y + len - head], [x + shaft, y]];
  } else {
    pts = [[x - shaft, y], [x - shaft, y - len + head], [x - head, y - len + head], [x, y - len], [x + head, y - len + head], [x + shaft, y - len + head], [x + shaft, y]];
  }
  return decalTop(pts, z, role);
}

function lines(count, x, y, z, w, gap, role) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const yy = y + i * gap;
    out.push(decalTop([[x, yy], [x + w, yy], [x + w, yy + 0.12], [x, yy + 0.12]], z, role));
  }
  return out;
}

function group(...parts) {
  return parts.flat();
}

function translate(faces, dx, dy) {
  const sx = (dx - dy) * A * S;
  const sy = (dx + dy) * 0.5 * S;
  const shift = (pts) => pts.map(([x, y]) => [x + sx, y + sy]);
  return faces.map((f) => {
    if (f.loops) return { role: f.role, loops: f.loops.map(shift) };
    return { role: f.role, pts: shift(f.pts) };
  });
}

module.exports = {
  P, S, box, decalTop, decalLeft, decalRight, cylinder, cone, pyramid, prism,
  sphere, ring, arrowTop, lines, group, translate,
};
