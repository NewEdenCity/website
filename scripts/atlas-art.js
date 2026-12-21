// The atlas shares the street palette and foliage, but uses smaller, oblique buildings.
function createAtlasArt() {
  const sheet = document.createElement('canvas');
  const { box, disk, bush, tree, palm, garden, rnd, pick } = paintLandscape(sheet, 'atlas-brushes');
  const g = sheet.getContext('2d');
  const falls = [],
    lamps = [],
    glints = [];
  function clear() {
    g.clearRect(0, 0, sheet.width, sheet.height);
  }
  function copy(x, y, w, h) {
    const result = makeCanvas(w, h);
    result.getContext('2d').drawImage(sheet, x, y, w, h, 0, 0, w, h);
    return result;
  }
  function dunes() {
    clear();
    for (let j = 0; j < 6; j++) {
      const phase = rnd(8);
      for (let x = 0; x < 768; x++) {
        const a = x / (23 + j * 7) + phase;
        const y = 77 + j * 19 + (7 + j * 2) * Math.sin(a) + 4 * Math.cos(2.4 * a);
        const slope = Math.cos(a);
        box(x, y, 1, 65, slope > 0 ? '#d88152' : '#f6b366');
        box(x, y, 1, 3 + Math.max(0, -slope) * 9, '#ffcc7b');
        box(x, y, 1, 1, '#ffe19a');
      }
    }
    for (let i = 0; i < 1900; i++)
      box(rnd(768), 76 + rnd(180), rnd(13), 1, pick(['#ffe5a450', '#af534333']));
    // Wind-carved buttes receding behind the oasis.
    for (const [x, y, w, h] of [
      [11, 117, 43, 33],
      [64, 105, 14, 18],
      [715, 116, 29, 25],
      [750, 135, 49, 47],
      [93, 144, 31, 20],
      [669, 132, 22, 18],
    ]) {
      for (let i = 0; i < w * 2; i++) {
        const u = i / w - 1;
        const top = y - h * Math.min(1, 1.8 * (1 - Math.abs(u))) + rnd(2);
        box(
          x - w + i,
          top,
          1,
          y - top,
          pick(u < -0.1 ? ['#ec985a', '#e4894a'] : ['#b65842', '#c96d4c']),
        );
        box(x - w + i, top, 1, 2 + Math.floor(rnd(4)), '#ffcd79');
        for (let z = 8; z < y - top; z += 9) box(x - w + i, y - z, 1, 2, '#80343a44');
      }
    }
    return sheet;
  }
  function lagoon() {
    clear();
    // The retaining wall is built from vertical sandstone shelves.
    for (let x = 0; x < 768; x++) {
      const f = (x - 384) / 366;
      const y = 275 + 185 * Math.sqrt(Math.max(0, 1 - f * f));
      const top = y + 2 * Math.sin(x * 0.15) + rnd(2);
      const bottom = top + 20 + 6 * Math.cos(x * 0.06);
      box(x, top - 5, 1, 40, '#8e4837');
      box(x, top, 1, bottom - top, pick(['#c76b3f', '#af563d', '#e38d4b']));
      box(x, top, 1, 3, '#ffcf74');
      for (let j = 1; j <= 3; j++) box(x, top + j * 5, 1, 1, '#71353566');
      box(x, bottom, 1, 488 - bottom, '#116080');
      box(x, bottom, 1, 7 + rnd(4), '#219eaa');
      box(x, bottom, 1, 2, '#80e3ce');
      for (let i = bottom + 6; i < 488; i += 3 + rnd(6))
        box(x, i, 2 + rnd(8), 1, pick(['#31b8b966', '#82eee066', '#0a344e77']));
      if (x % 6 === 0) glints.push([x, bottom + 3 + rnd(15)]);
    }
    for (let x = 24; x < 745; x += 3) {
      const y = 275 + 185 * Math.sqrt(1 - ((x - 384) / 366) ** 2);
      bush(x, y - 2 - rnd(9), 4 + rnd(6));
      if (x % 9 === 0)
        for (let k = 0; k < 4; k++) box(x + k, y, 1, rnd(13), pick(['#216044', '#669431', '#96bd42']));
      if (x % 24 === 0) palm(x, y - 3, 13 + rnd(13), rnd(8) - 4);
    }
    for (const x of [138, 152, 218, 513, 604, 620]) {
      const y = Math.round(268 + 185 * Math.sqrt(1 - ((x - 384) / 366) ** 2));
      const w = x === 138 || x === 604 ? 14 : 7;
      cascade(x, y, w, 32);
    }
    return sheet;
  }
  function cascade(x, y, w, h) {
    falls.push({ x, y, w, h });
    disk(x + w / 2, y, w * 0.87, 3, '#2ca6ad');
    for (let i = 0; i < w; i++) box(x + i, y, 1, h, pick(['#227c9d', '#4acada', '#a3f6e8', '#5dded6']));
    box(x, y, w, 1, '#e1fff1');
    for (let i = 0; i < 24; i++)
      disk(
        x - 2 + rnd(w + 5),
        y + h + rnd(3),
        1 + rnd(3),
        1 + rnd(1),
        pick(['#55dbdc', '#adf5dd', '#f8fff0']),
      );
  }
  function foreground() {
    clear();
    for (let side = 0; side < 2; side++) {
      const edge = side ? 768 : 0,
        s = side ? -1 : 1;
      for (let i = 0; i < 195; i++) {
        const y = 407 + i * 0.44 + 9 * Math.sin(i / 23);
        box(edge + s * i, y, 1, 100, '#103b39');
        if (i % 4 === 0) bush(edge + s * i, y, 11 + rnd(12));
      }
      for (const [x, h] of [
        [12, 132],
        [55, 101],
        [98, 60],
        [154, 45],
      ])
        palm(edge + s * x, 440 + x * 0.34, h, s * (8 + rnd(22)));
      for (let i = 0; i < 199; i += 4) bush(edge + s * i, 438 + i * 0.28 + rnd(16), 9 + rnd(13));
      for (let i = 0; i < 310; i++) {
        const x = rnd(190),
          y = 426 + x * 0.29 + rnd(39);
        box(edge + s * x, y, 2, 2, pick(['#ea5c37', '#f9b336', '#ffe785', '#fc9280']));
      }
      for (let i = 0; i < 155; i += 7) bush(edge + s * i, 478 + i * 0.19, 15 + rnd(12));
    }
    return copy(0, 0, 768, 488);
  }
  function dome(x, y, r) {
    for (let j = 0; j < r; j++) {
      const w = Math.round(Math.sqrt(r * r - j * j));
      box(x - w - 1, y - j, 2 * w + 2, 1, '#683831');
      box(x - w, y - j, w * 2, 1, '#13546a');
      box(x - w, y - j, w * 1.35, 1, '#189499');
      box(x - w * 0.8, y - j, w * 0.6, 1, '#75ded0');
      for (let k = -2; k <= 2; k++) box(x + k * w * 0.39, y - j, 1, 1, '#ffcf6a');
    }
    box(x - 1, y - r - 6, 2, 7, '#915438');
    disk(x, y - r - 4, 2, 2, '#ffda67');
    box(x - r - 2, y, r * 2 + 4, 2, '#ffeab0');
  }
  function pavilion(x, y, r) {
    box(x - r, y, r * 2, 12, '#ba6037');
    for (let j = x - r + 2; j < x + r - 1; j += 6) {
      box(j, y + 2, 4, 9, '#264953');
      box(j + 1, y + 1, 2, 2, '#264953');
      box(j - 1, y + 3, 1, 9, '#ffe3a1');
      box(j, y + 5, 2, 3, '#ffdda3');
    }
    dome(x, y, r);
  }
  function landmark(x, y, kind) {
    clear();
    // Sprite origin is the bottom center of the building.
    g.save();
    g.translate(80, 115);
    if (kind === 'city-hall') {
      disk(0, -2, 42, 10, '#945638');
      disk(0, -3, 41, 9, '#ffca7e');
      disk(0, 3, 13, 2, '#349f9b');
      for (const side of [-1, 1]) {
        pavilion(side * 26, -15, 11);
        palm(side * 40, 0, 23, side * 3);
      }
      box(-15, -45, 31, 44, '#9b5031');
      box(-13, -45, 24, 44, '#ffcb74');
      dome(0, -45, 14);
      for (const x of [-13, 10]) box(x, -40, 4, 31, '#116a69');
      disk(0, -30, 10, 10, '#7c422a');
      disk(0, -30, 8, 8, '#ffdda3');
      box(0, -36, 1, 7, '#3b3431');
      box(0, -30, 5, 1, '#3b3431');
      disk(0, -12, 6, 6, '#204352');
      box(-6, -12, 13, 12, '#204352');
      for (let j = 0; j < 3; j++)
        box(-16 - j * 3, -4 + j * 2, 32 + j * 6, 2, j % 2 ? '#b76235' : '#ffe796');
      for (const x of [-38, 20]) garden(x, -1, 18, 3);
    } else if (kind === 'marina') {
      for (const [x, y, w, hull, roof] of [
        [-18, -23, 24, '#8e4c3a', '#b86a4a'],
        [2, -15, 23, '#226f68', '#548b81'],
        [-11, -4, 27, '#284b68', '#aa6549'],
      ]) {
        box(x + 2, y + 3, w - 4, 2, '#244753');
        box(x, y, w, 3, hull);
        box(x + 3, y - 6, w - 8, 6, '#e3b887');
        box(x + 2, y - 7, w - 6, 2, roof);
        for (let i = x + 5; i < x + w - 6; i += 4) {
          box(i, y - 4, 2, 2, '#ffdda3');
        }
        box(x + 3, y + 1, w - 6, 1, '#ffe0a2');
        box(x + w - 6, y + 3, 2, 4, '#a97d56');
      }
    } else if (kind === 'market' || kind === 'garden') {
      const r = kind === 'market' ? 16 : 20;
      pavilion(-25, -14, 10);
      pavilion(24, -14, 11);
      pavilion(0, -18, r);
      for (let j = -34; j <= 34; j += 4) {
        box(j, -7, 4, 5, (j + 34) % 8 === 0 ? '#fff1c1' : kind === 'market' ? '#d44e2e' : '#279998');
      }
      for (const i of [-38, 36]) palm(i, -1, 22, i * 0.13);
      garden(-38, 0, 76, 3);
    } else {
      const levels = kind === 'high' ? 5 : 3;
      for (let j = 0; j < levels; j++) {
        const w = 30 - j * 4,
          t = -j * 13;
        box(-w, t - 13, 2 * w, 14, '#713d30');
        box(-w, t - 13, 2 * w - 6, 12, '#f8aa58');
        box(-w + 1, t - 11, 2 * w - 2, 7, '#184353');
        box(-w + 2, t - 10, w * 1.5, 4, '#388d8f');
        for (let k = -w + 3; k < w - 2; k += 5) {
          box(k, t - 11, 1, 7, '#204352');
          if (rnd(1) < 0.45) box(k + 1, t - 9, 2, 3, '#ffdda3');
        }
        box(-w - 1, t - 4, 2 * w + 2, 2, '#ffde8a');
        garden(-w, t - 13, w * 2, 3);
      }
      tree(0, -levels * 13 - 3, 10);
      palm(-11, -levels * 13 - 3, 14, 2);
    }
    g.restore();
    return { image: copy(0, 0, 160, 125), x: x - 80, y, top: y - 115 };
  }
  function promenade() {
    clear();
    for (let x = 135; x < 640; x += 10) {
      const y = canalY(x);
      if (bridges.some((b) => Math.abs(x - b) < 13) || Math.abs(urbanRadius(x, y) - railRadius) < 13)
        continue;
      if (x % 30 === 15) palm(x, y + 17, 10 + rnd(6), 3);
      else bush(x, y + 16, 4);
      lamps.push([x, y + 10]);
    }
    for (let i = 0; i < 1100; i++) {
      const x = 135 + rnd(499);
      if (
        bridges.some((b) => Math.abs(x - b) < 14) ||
        Math.abs(urbanRadius(x, canalY(x)) - railRadius) < 12
      )
        continue;
      box(x, canalY(x) - 6 + rnd(12), 1 + rnd(6), 1, pick(['#7effe855', '#18537455', '#fffcc855']));
    }
    for (const x of bridges) {
      const y = canalY(x);
      for (const side of [-4, 4]) {
        for (let j = 0; j < 30; j++) {
          const px = x + side - j * 0.27;
          box(px, y - 15 + j, 2, 1, side < 0 ? '#ffde8f' : '#924732');
          if (j % 7 === 0) {
            box(px, y - 18 + j, 2, 4, '#65372f');
            box(px, y - 18 + j, 2, 1, '#ffe898');
          }
        }
      }
    }
    return sheet;
  }
  function terraces() {
    clear();
    // Date groves, flower beds and orchard paths along the outside of the villa lanes.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 130; i++) {
        const x = 384 + side * (230 + rnd(93)),
          y = 292 + rnd(130);
        if (y > 263 + 169 * Math.sqrt(1 - ((x - 384) / 348) ** 2) || y < canalY(x) + 25) continue;
        if ((x > 620 && y > 326 && y < 368) || (x < 110 && y > 318 && y < 358)) continue;
        bush(x, y, 3 + rnd(4));
        if (i % 5 === 0) palm(x, y, 10 + rnd(9), rnd(6) - 3);
      }
      if (side === 1)
        for (let j = 0; j < 5; j++) {
          const y = 339 + j * 6;
          for (let x = 0; x < 53; x += 2) {
            const px = 655 + x - j * 4;
            bush(px, y, 2);
            box(px, y - 2, 2, 1, pick(j % 2 ? ['#fa9350', '#ffcb59'] : ['#ffc0a6', '#ec5862']));
          }
        }
      for (let i = 0; i < 24; i++) {
        const x = 384 + side * (309 + rnd(21)),
          y = 212 + rnd(110);
        if ((x < 85 && y > 290) || (x > 680 && y > 260)) palm(x, y, 12 + rnd(8), rnd(6) - 3);
      }
    }
    for (let x = 176; x < 592; x += 4) {
      const y = canalY(x) + 19;
      if (bridges.some((b) => Math.abs(x - b) < 14) || Math.abs(urbanRadius(x, y) - railRadius) < 12)
        continue;
      bush(x, y, 2 + rnd(3));
      if (x % 16 === 0) palm(x, y, 12, 2);
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 68; j++) {
        const y = 188 + j * 1.5;
        const x = 384 + side * (317 + Math.min(32, j * 0.78) + rnd(7));
        bush(x, y, 5 + rnd(4));
        if (j % 8 === 0) palm(x, y, 15 + rnd(10), 4 * side);
      }
    }
    for (let i = 0; i < 4000; i++) {
      const x = rnd(768),
        y = rnd(488);
      const radius = Math.hypot((x - 384) / 351, (y - 267) / 182);
      if (radius < 0.81 || radius > 1 || y < 152) continue;
      box(x, y, 1 + rnd(3), 1, pick(['#e4db6944', '#0a491d44', '#ffdb9933']));
    }
    return sheet;
  }
  function court() {
    clear();
    const cx = 384,
      cy = 251;
    for (const [dy, w, h, c] of [
      [5, 61, 23, '#4e4934'],
      [3, 60, 22, '#ac6542'],
      [1, 60, 22, '#ffc578'],
      [0, 57, 20, '#fff0af'],
      [0, 54, 18, '#207485'],
      [1, 51, 16, '#3ac0bc'],
      [0, 46, 13, '#af6435'],
      [-2, 46, 13, '#f5ba66'],
    ])
      disk(cx, cy + dy, w, h, c);
    for (let j = 0; j < 5; j++) {
      const x = cx + (j - 2) * 15;
      disk(x, 244, 7, 7, '#ffc067');
      disk(x, 244, 6, 6, '#233c42');
    }
    for (let i = 0; i < 5; i++) {
      box(357, 253 + i * 2, 55, 1, i % 2 ? '#d08b4f' : '#ffdf95');
    }
    for (let i = 0; i < 25; i++) {
      const a = (i / 24) * Math.PI;
      const x = cx + Math.cos(a) * 57,
        y = cy + Math.sin(a) * 21;
      if (i % 3 === 0) {
        bush(x, y, 3);
        lamps.push([x, y - 3]);
      }
      if (i % 6 === 0) palm(x, y, 12, 2);
    }
    return { image: copy(314, 232, 140, 50), x: 314, top: 232, y: 245, court: true };
  }
  function light(g, x, y, r, color) {
    const halo = g.createRadialGradient(x, y, 0, x, y, r);
    halo.addColorStop(0, color);
    halo.addColorStop(1, color.slice(0, 7) + '00');
    g.fillStyle = halo;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function illuminate(g) {
    for (const r of [95, 138, 195, 258, 292]) {
      for (let i = 0; i < r * 0.57; i++) {
        const [x, y] = polar((i / 0.57 / r) * fullTurn, r);
        if (x < 108 || x > 662 || Math.abs(y - canalY(x)) < 16) continue;
        light(g, x, y, 6, '#ffa33e88');
        rect(g, x, y, 1, 1, '#ffeea5');
      }
    }
    for (let i = 0; i < 12; i++) {
      const angle = (i * fullTurn) / 12;
      for (let r = 81; r < 296; r += 12) {
        const [x, y] = polar(angle, r);
        if (Math.abs(y - canalY(x)) < 13) continue;
        light(g, x, y, 7, '#ffb84988');
        rect(g, x, y, 2, 1, '#ffea97');
      }
    }
    for (const x of bridges) {
      const y = canalY(x);
      for (const j of [0, 14, 28]) {
        light(g, x - j * 0.27, y - 14 + j, 8, '#ffc35188');
        rect(g, x - j * 0.27, y - 14 + j, 2, 1, '#fff2a1');
      }
    }
    for (const { x, y, w, h } of falls) light(g, x + w / 2, y + h - 5, 24, '#25e5fc66');
  }
  function nightGlow(g) {
    for (const [x, y] of lamps) light(g, x, y, 8, '#ffb64f66');
    for (const [x, y, r] of [
      [114, 243, 29],
      [622, 246, 28],
      [386, 239, 58],
      [239, 122, 22],
      [522, 115, 22],
    ]) {
      light(g, x, y, r, '#ffb74759');
    }
    for (const [x, y] of [
      [114, 234],
      [622, 242],
    ]) {
      light(g, x, y, 10, '#ffc83ebb');
      rect(g, x - 1, y - 1, 2, 2, '#ffffb0');
    }
  }
  function courtyardMotion(time, dark) {
    for (let j = -2; j <= 2; j++) {
      const x = 384 + j * 15;
      for (let k = 0; k < 3; k++) {
        const a = time * 1.6 + k * 2.094 + j;
        for (let i = 0; i < 5; i++)
          rect(ctx, x + i * Math.cos(a), 244 + i * Math.sin(a), 1, 1, '#ffeab0');
      }
    }
    for (let j = -4; j <= 4; j++) {
      const x = 384 + j * 8,
        y = 268 - Math.round(j * j * 0.25);
      for (let k = 0; k < 10; k++) {
        const f = (time * 1.4 + k * 0.1) % 1;
        rect(
          ctx,
          x + f * 3,
          y - 4 * f * (1 - f) * (5 + Math.sin(time * 2 + j) * 2),
          1,
          1,
          dark ? '#80efff' : '#ebffff',
        );
      }
    }
  }
  function animate(t, dark) {
    for (const { x, y, w, h } of falls) {
      for (let i = 0; i < w * 2; i++) {
        const v = (t * 25 + i * 7) % (h - 3);
        rect(ctx, x + (i % w), y + v, 1, 3, dark ? '#72dcee99' : '#e5fff3bd');
        rect(ctx, x - 2 + (i % (w + 4)), y + h - 2 + Math.sin(t * 5 + i) * 2, 2, 1, '#d3fff2aa');
      }
    }
    for (const [x, y] of glints)
      if (Math.sin(t * 2 + x) > 0.62) rect(ctx, x, y, 4, 1, dark ? '#a1ebff66' : '#e5ffebbb');
    for (const [x, y] of [
      [110, 274],
      [651, 267],
    ]) {
      for (let i = 0; i < 24; i++) {
        const offset = 9 * Math.sin(i * 37);
        const u = 15 * Math.cos(i * 23) + Math.sin(t * 1.1 + i) * 2;
        if (Math.sin(t * 1.8 + i * 41) > 0)
          rect(ctx, x + u, y + offset, 1 + (i % 4), 1, dark ? '#78d8ea77' : '#a2fff0aa');
      }
    }
    if (!CityLight.isNight)
      for (let i = 0; i < 7; i++) {
        const x = ((t * 9 + 67 + i * 10) % 825) - 30,
          y = 32 + Math.sin(i + t * 0.45) * 3 - Math.abs(i - 3) * 3;
        const wing = Math.round(Math.sin(t * 4 + i));
        rect(ctx, x, y, 1, 1, '#263242');
        rect(ctx, x - 2, y - wing, 2, 1, '#263242');
        rect(ctx, x + 1, y - wing, 2, 1, '#263242');
      }
    if (dark)
      for (const [x, y] of lamps) {
        rect(ctx, x, y, 2, 1, '#fff2a1');
        rect(ctx, x + Math.sin(t + x) * 2, y - 5, 3, 1, '#ffc056aa');
      }
  }
  return {
    dunes,
    lagoon,
    foreground,
    landmark,
    promenade,
    animate,
    terraces,
    court,
    illuminate,
    nightGlow,
    courtyardMotion,
  };
}
