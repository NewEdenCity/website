// Paint the landscape once. Keep animated water and lit windows in scene coordinates.
function paintLandscape(scene, district) {
  scene.width = district === 'atlas-brushes' ? 768 : 640;
  scene.height = district === 'atlas-brushes' ? 488 : 360;
  const g = scene.getContext('2d');
  const windows = [],
    falls = [];
  let seed = {
    'south-bank': 127,
    heart: 203,
    'city-hall': 319,
    'canal-quarter': 810,
    'east-marina': 487,
    gardens: 30,
    atlas: 127,
    horizon: 127,
    'atlas-brushes': 71,
  }[district];
  const rnd = (n) => ((seed = (seed * 16807) % 2147483647) / 2147483647) * n;
  const pick = (a) => a[Math.floor(rnd(a.length))];
  function box(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function disk(x, y, w, h, c) {
    for (let j = -Math.floor(h); j <= h; j++) {
      const r = Math.round(w * Math.sqrt(1 - (j * j) / h / h));
      box(x - r, y + j, r * 2 + 1, 1, c);
    }
  }
  function gradient(y, end, colors) {
    const grad = g.createLinearGradient(0, y, 0, end);
    colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
    for (let i = y; i < end; i += 3) {
      g.fillStyle = grad;
      g.fillRect(0, i, 640, 3);
    }
  }
  function cloud(x, y, size) {
    const lobes = [];
    for (let i = 0; i < 32; i++) {
      const u = rnd(2) - 1,
        r = (1 - Math.abs(u) * 0.7) * size * (0.15 + rnd(0.22));
      lobes.push([x + u * size, y - r * 0.65 - rnd(r * 0.6), r]);
    }
    for (const [dy, c] of [
      [-2, '#fffbd9'],
      [1, '#ffebc1'],
      [9, '#ffd3a6'],
      [20, '#edb5a2'],
    ]) {
      for (const [cx, cy, r] of lobes) {
        for (let i = 0; i < r; i += 2) {
          const w = Math.round(Math.sqrt(r * r - i * i));
          if (cy + dy - i + Math.floor((cx % 8) * dy * 0.09) < y)
            box(cx - w, cy + dy - i + Math.floor((cx % 8) * dy * 0.09), w * 2, 2, c);
        }
      }
    }
    for (let i = 0; i < 27; i++)
      box(
        x - size + rnd(size * 2),
        y - rnd(size * 0.24),
        rnd(size * 0.55),
        1,
        pick(['#fff4cd', '#ffdfb4']),
      );
  }
  function sky() {
    gradient(0, 186, ['#348fc0', '#66c8da', '#ffecb6', '#ffb76f']);
    for (let i = 0; i < 70; i++) box(rnd(640), rnd(128), rnd(43), 1, '#fffbd345');
    for (const args of [
      [12, 79, 100],
      [106, 92, 55],
      [193, 54, 39],
      [494, 84, 66],
      [626, 65, 112],
      [411, 107, 54],
      [227, 112, 62],
    ])
      cloud(...args);
  }
  function desert() {
    sky();
    for (let layer = 0; layer < 3; layer++) {
      let noise = 0;
      for (let x = 0; x < 640; x++) {
        noise = noise * 0.955 + rnd(2.4) - 1.2;
        const wave = (x) =>
          12 * Math.sin(x * 0.027 + layer * 4) +
          7 * Math.cos(x * 0.067 + layer) +
          4 * Math.cos(x * 0.147);
        const y = Math.round(122 + layer * 19 + wave(x) + noise);
        box(x, y, 1, 230 - y, ['#efb686', '#e39969', '#b97158'][layer]);
        const light = wave(x + 9) - wave(x);
        box(x, y, 1, Math.max(1, light + 3 + rnd(3)), ['#ffe1a0', '#ffc278', '#ed9c69'][layer]);
      }
    }
    if (district === 'gardens' || district === 'horizon') return;
    for (let i = 0; i < 115; i++) {
      const x = rnd(640),
        y = 147 + rnd(59),
        w = 4 + rnd(13);
      box(x, y, w, 85, '#ad8470');
      box(x, y, w * 0.55, 85, '#f5c58b');
      box(x + 1, y - 3, w - 2, 3, '#e7ae76');
      for (let j = 2; j < 55; j += 4) box(x + 1, y + j, w - 2, 2, '#748e87');
    }
    box(0, 141, 640, 88, '#ffd79647');
  }
  const leaves = ['#103e40', '#19594c', '#32804e', '#73a841', '#b5cd50', '#f6dc68'];
  function bush(x, y, r) {
    disk(x, y, r, r * 0.61, leaves[0]);
    for (let i = 0; i < r * 3; i++) {
      const dx = rnd(2) - 1,
        dy = rnd(1);
      const level = Math.floor(1 + dy * 2.7 - dx * 0.65);
      disk(
        x + dx * r,
        y - dy * r * 0.72 * Math.sqrt(1 - dx * dx),
        1 + rnd(r * 0.32),
        1 + rnd(r * 0.18),
        leaves[level],
      );
    }
    for (let i = 0; i < r; i++)
      box(x - r + rnd(r * 1.6), y - rnd(r * 0.73), 2, 1, pick(leaves.slice(3)));
  }
  function tree(x, y, r) {
    box(x - 1, y - r * 1.5, 3, r * 1.5, '#533f32');
    box(x - 1, y - r, 1, r, '#df9654');
    bush(x, y - r * 1.4, r);
    bush(x - r * 0.5, y - r * 1.7, r * 0.65);
    bush(x + r * 0.34, y - r * 1.82, r * 0.68);
    bush(x - r * 0.1, y - r * 2.15, r * 0.57);
  }
  function palm(x, y, h, lean) {
    for (let i = 0; i < h; i++) {
      const dx = x + lean * (i / h) ** 2;
      box(dx, y - i, h / 12, 1, '#432f30');
      box(dx, y - i, h / 24, 1, i % 4 ? '#a56b3b' : '#e79d52');
    }
    x += lean;
    y -= h;
    for (let j = 0; j < 13; j++) {
      const dir = j % 2 ? 1 : -1,
        w = h * (0.12 + rnd(0.49)),
        rise = h * (rnd(0.5) - 0.28);
      for (let i = 0; i < w; i++) {
        const f = i / w,
          py = y + rise * f - Math.sin(f * Math.PI) * h * 0.19;
        box(x + i * dir, py, 2, (1 - f) * h * (0.06 + rnd(0.16)) + 1, leaves[j % 3]);
        box(x + i * dir, py, 1, 1 + Math.floor(h / 38), leaves[(j % 3) + 2]);
      }
    }
  }
  function garden(x, y, w, r) {
    for (let i = 0; i < w; i += r) {
      bush(x + i, y - rnd(3), r * 0.5 + rnd(r * 0.6));
      if (rnd(1) < 0.45)
        for (let k = 0; k < 4; k++) box(x + i + k, y, 1, rnd(r * 2), pick(leaves.slice(1, 4)));
    }
  }
  function block(x, y, w, h, step = 10) {
    const side = Math.floor(w * 0.3);
    box(x - 1, y - 1, w + 2, h + 1, '#654444');
    box(x, y, w, h, '#f6bb75');
    box(x + w - side, y, side, h, '#a4674e');
    for (let j = y; j < y + h - 4; j += step) {
      box(x, j, w, step - 2, '#224952');
      box(x + 1, j + 2, w - side - 2, step - 5, '#438e8b');
      box(x + 2, j + 3, w - side - 4, 1, '#87cfad');
      for (let i = 2; i < w - 3; i += 5) {
        box(x + i, j, 1, step - 2, '#254752');
        if (rnd(1) < 0.38) windows.push([x + i + 1, j + 3, 3, 2]);
      }
      box(x - 2, j - 1, w + 4, 2, '#a86647');
      box(x - 2, j - 2, w - side + 2, 2, '#ffe8a6');
      box(x + w - side, j - 2, side + 2, 1, '#e8a264');
      if (step > 10 && rnd(1) < 0.69) garden(x, j - 3, w, 3);
    }
    for (const i of [0, w - side, w - 2]) {
      box(x + i, y, 3, h, '#bd794f');
      box(x + i, y, 1, h, '#ffeca9');
    }
    box(x - 2, y - 5, w + 4, 4, '#935338');
    box(x - 2, y - 5, w + 3, 2, '#ffdb8d');
    garden(x, y - 6, w, 4);
  }
  function cascade(x, y, w) {
    falls.push([x, y, w]);
    box(x - 2, y, w + 4, 261 - y, '#193d49');
    for (let j = 0; j < w; j++)
      box(x + j, y, 1, 262 - y, pick(['#30aaba', '#70e2d5', '#4ccad2', '#c6ffed']));
    box(x, y, w, 2, '#efffd8');
  }
  function tower() {
    for (let y = 87; y < 242; y++) {
      const f = (y - 87) / 155,
        w = 3 + f * 10 + 39 * f ** 5;
      box(320 - w, y, 2 * w, 1, '#703f38');
      box(321 - w, y, w, 1, '#ffcf65');
      box(322, y, w - 3, 1, '#b86a38');
      if (y > 101) {
        box(319, y, 3, 1, '#fff3ad');
        for (const sign of [-1, 1]) {
          const edge = 320 + sign * (w * 0.68);
          box(edge - 1, y, 3, 1, y % 4 ? '#884233' : '#ffe998');
        }
      }
      for (const s of [-1, 1]) {
        const d = 9 + f * 6 + 38 * f ** 5 + 9 * (1 - f) ** 9;
        const x = 320 + s * d;
        const size = 2 + f * 8;
        box(x - size / 2 - 1, y, size + 2, 1, '#724139');
        box(x - size / 2, y, size, 1, '#efa856');
        box(x - size / 2, y, size * 0.53, 1, '#fff1af');
        if (y > 108 + f * 10) {
          const a = x + s * (6 + f * 6);
          box(a - 3, y, 7, 1, '#7f5244');
          box(a - 3, y, 4, 1, '#ffd685');
          if (y % 4) box(a, y, 2, 1, '#2b6565');
        }
      }
    }
    for (const [y, w] of [
      [167, 47],
      [190, 59],
      [214, 84],
      [230, 114],
    ]) {
      box(320 - w / 2, y, w, 6, '#643e35');
      box(320 - w / 2, y, w, 2, '#ffe298');
      garden(320 - w / 2, y - 1, w, 3);
    }
    block(276, 232, 88, 22);
  }
  function solar(x, y, w) {
    for (let i = 0; i < w; i++) {
      const top = y - 8 - Math.floor(i / 6);
      box(x + i, top, 1, 9, i % 6 ? '#204369' : '#73b3bd');
      box(x + i, top, 1, 1, '#fffbc1');
      box(x + i, top + 4, 1, 1, '#70a6ac');
      box(x + i, top + 8, 1, 1, '#ffe899');
      if (i % 12 === 1) box(x + i, top + 9, 1, 8, '#5d4334');
    }
  }
  function gardens() {
    for (let i = 0; i < 32; i++) {
      const x = rnd(640),
        y = 167 + rnd(58),
        w = Math.ceil(12 + rnd(24));
      if (Math.abs(x - 310) < 41) continue;
      block(x, y, w, 251 - y, 7);
    }
    box(0, 155, 640, 98, '#ffc47120');
    tower();
    for (const [x, y, w] of [
      [-6, 106, 65],
      [74, 146, 40],
      [154, 104, 38],
      [139, 138, 63],
      [126, 172, 90],
      [416, 142, 38],
      [465, 116, 49],
      [456, 156, 76],
      [553, 95, 58],
      [538, 134, 91],
      [2, 184, 99],
      [360, 213, 50],
      [218, 205, 44],
    ]) {
      block(x, y, w, 254 - y, 13);
      if (x % 3 === 0) tree(x + w * 0.42, y - 7, Math.min(w * 0.28, 17));
      else solar(x + 3, y - 8, w * 0.56);
      palm(x + w * 0.8, y - 6, 17, 3);
    }
    for (let x = 0; x < 640; x += 9) tree(x, 256, 5 + rnd(9));
    garden(0, 256, 640, 7);
    cascade(183, 167, 12);
    cascade(190, 166, 3);
    cascade(459, 151, 9);
    cascade(581, 190, 17);
    cascade(54, 179, 8);
  }
  function lake() {
    gradient(261, 360, ['#23808d', '#34c5c6', '#137999', '#125675']);
    for (let i = 0; i < 3200; i++) {
      const x = rnd(640),
        y = 261 + rnd(99);
      box(
        x,
        y,
        1 + rnd(16),
        1,
        Math.abs(x - 320) < rnd(12 + (y - 260) * 0.8)
          ? '#ffef9f99'
          : pick(['#18496055', '#8afae455', '#143f5644']),
      );
    }
    for (const [x, , w] of falls)
      for (let j = 0; j < 40; j++) box(x - 8 + rnd(w + 10), 262 + rnd(7), rnd(10), 1, '#ddffefaa');
  }
  const rail = (x) => Math.round(283 - 0.00027 * (x - 300) ** 2);
  function viaduct() {
    for (let x = 18; x < 660; x += 87) {
      const y = rail(x);
      for (let j = 0; j < 48; j++) {
        const w = 6 + 26 * Math.exp(-j * 0.17);
        box(x - w, y + j, w * 2, 1, '#513e40');
        box(x - w + 1, y + j, w * 0.77, 1, '#edac68');
        box(x - w + 1, y + j, 2, 1, '#ffdb89');
      }
      for (let i = 0; i < 18; i++) box(x - 7 + rnd(4), y + 48 + i, 10 + rnd(11), 1, '#16334499');
    }
    for (let x = 0; x < 640; x++) {
      const y = rail(x);
      box(x, y, 1, 10, '#392f37');
      box(x, y + 2, 1, 4, '#b16e50');
      box(x, y + 2, 1, 2, '#ffdb95');
      box(x, y + 7, 1, 1, '#724a41');
      if (x % 6 === 0) box(x, y, 1, 7, '#4c4542');
    }
  }
  function foreground() {
    for (const s of [-1, 1]) {
      const edge = s < 0 ? 0 : 640;
      for (let i = 0; i < 195; i++) box(edge - s * i, 327 + i * 0.16, 1, 40, leaves[0]);
      for (let i = 0; i < 207; i += 4) {
        const y = 300 + i * 0.32 + rnd(10);
        bush(edge - s * i, y, 12 + rnd(11));
      }
      for (const [x, h] of [
        [22, 107],
        [66, 67],
        [112, 45],
      ])
        palm(edge - s * x, 337 + x * 0.1, h, -s * 18);
      for (let i = 0; i < 220; i += 7) bush(edge - s * i, 333 + i * 0.15, 10 + rnd(16));
      for (let i = 0; i < 120; i++)
        box(edge - s * rnd(173), 324 + rnd(36), 2, 2, pick(['#f27a47', '#ffd35d', '#ffb684']));
    }
  }
  // Domed roofs share the same ribs, with transparent glass for the nurseries.
  function dome(x, y, r, glass = false) {
    const h = Math.round(r * 0.8);
    for (let i = 0; i < h; i++) {
      const w = Math.round(r * Math.sqrt(1 - (i / h) ** 2));
      box(x - w - 2, y - i, 2 * w + 4, 1, '#603e37');
      box(x - w, y - i, 2 * w, 1, '#195061');
      box(x - w, y - i, w * 1.53, 1, '#25848b');
      box(x - w * 0.86, y - i, w * 0.87, 1, '#5ac5b2');
      box(x - w * 0.6, y - i, w * 0.28, 1, '#abe5c1');
      if (glass && i < h * 0.53) box(x - w, y - i, 2 * w, 1, '#133e48');
    }
    if (glass) {
      for (let j = -0.78; j <= 0.78; j += 0.18) tree(x + j * r, y, 9 + rnd(11));
      disk(x, y, r, h, '#8de6da39');
    }
    for (let i = 0; i < h; i++) {
      const w = Math.round(r * Math.sqrt(1 - (i / h) ** 2));
      for (let j = -4; j <= 4; j++) box(x + (j * w) / 4, y - i, 2, 1, glass ? '#ffe9b6' : '#efb557');
      if (i % 14 === 0) box(x - w, y - i, 2 * w, 1, '#fce4a6');
    }
    box(x - 1, y - h - 15, 2, 16, '#7f482c');
    disk(x, y - h - 8, 4, 4, '#db873a');
    disk(x - 1, y - h - 9, 2, 2, '#ffec82');
    box(x - r - 4, y, r * 2 + 8, 6, '#a35a38');
    box(x - r - 4, y, r * 2 + 8, 2, '#ffe5a0');
  }
  function arcade(x, y, n) {
    const w = 30 * n;
    box(x, y, w, 53, '#bf7046');
    for (let i = x + 15; i < x + w; i += 30) {
      for (let r = 14; r >= 10; r -= 2) {
        const c = r === 14 ? '#ffdb8d' : r === 12 ? '#95503a' : '#18353c';
        disk(i, y + 22, r, r, c);
        box(i - r, y + 22, 2 * r + 1, 31, c);
      }
      box(i - 14, y + 23, 3, 30, '#ffe5a8');
      box(i - 16, y + 20, 7, 3, '#ecaa59');
      box(i - 6, y + 23, 3, 30, '#346366');
      box(i + 4, y + 23, 2, 30, '#346366');
    }
    garden(x, y, w, 6);
  }
  function paving(y) {
    gradient(y, 360, ['#d38a57', '#ffdb95', '#d99266']);
    for (let i = 0; i < 32; i++) {
      for (let j = 0; j < 360 - y; j++) box(320 + (i - 16) * (17 + j * 0.28), y + j, 1, 1, '#86443366');
    }
    for (let i = 0; i < 360 - y; i += 4 + i * 0.2) box(0, y + i, 640, 1, '#86443366');
    for (let i = 0; i < 470; i++)
      box(rnd(640), y + rnd(360 - y), rnd(13), 1, pick(['#fff6bb75', '#a7503933']));
  }
  function cityHall() {
    const gold = '#ffd486',
      stone = '#efad63',
      shade = '#91462e',
      glass = '#163f4b';
    function ledge(x, y, w) {
      box(x - 3, y, w + 6, 7, shade);
      box(x - 4, y, w + 8, 2, '#fff0ae');
      box(x - 2, y + 3, w + 4, 2, '#f79846');
      for (let i = x; i < x + w; i += 6) box(i, y + 6, 3, 3, gold);
    }
    function arch(x, y, r, h) {
      for (const [inset, c] of [
        [-5, shade],
        [-4, gold],
        [-1, '#be6c36'],
        [1, glass],
      ]) {
        disk(x, y, r - inset, r - inset, c);
        box(x - r + inset, y, 2 * (r - inset) + 1, h, c);
      }
      for (let i = 2 - r; i < r; i += 5) {
        box(x + i, y, 3, h - 2, '#367879');
        box(x + i, y, 1, h - 2, '#78bb9f');
      }
      box(x - r, y, 2 * r, 2, shade);
      box(x - 2, y - r - 6, 5, 7, '#ffedaa');
    }
    for (const x of [0, 556]) {
      block(x, 147, 83, 110, 15);
      tree(x + 48, 137, 19);
      solar(x + 6, 139, 32);
    }
    paving(250);
    for (const side of [-1, 1]) {
      const x = 320 + side * 156;
      box(x - 91, 157, 182, 94, stone);
      for (let i = -2; i <= 2; i++) arch(x + i * 34, 185, 10, 18);
      ledge(x - 92, 153, 184);
      arcade(x - 90, 198, 6);
      garden(x - 93, 151, 186, 6);
      for (let j = -1; j <= 1; j++) tree(x + 45 * j, 148, 10);
      const wing = 320 + side * 205;
      box(wing - 28, 127, 56, 124, shade);
      box(wing - 26, 130, 48, 121, stone);
      dome(wing, 126, 30);
      ledge(wing - 28, 131, 56);
      arch(wing, 163, 13, 28);
      ledge(wing - 27, 192, 54);
      arch(wing, 223, 13, 27);
      box(x - 1, 86, 2, 68, shade);
      disk(x, 85, 3, 3, gold);
    }
    // The clock drum and twin banners sit above the entrance loggia.
    box(257, 105, 126, 141, shade);
    box(261, 105, 115, 141, stone);
    dome(320, 105, 63);
    ledge(253, 108, 134);
    for (const side of [-1, 1]) {
      const x = 320 + side * 49;
      box(x - 12, 117, 24, 116, shade);
      box(x - 10, 117, 17, 116, gold);
      box(x - 10, 121, 20, 60, '#0e5c60');
      for (let j = 0; j < 10; j++) box(x - 10 + j, 181 + j, 20 - j * 2, 1, '#0e5c60');
      for (let k = 0; k < 8; k++)
        for (let r = 5; r <= 8; r++)
          box(x + Math.cos((k * Math.PI) / 4) * r, 148 + Math.sin((k * Math.PI) / 4) * r, 1, 1, gold);
      disk(x, 148, 4, 4, '#ffcd53');
    }
    for (const [r, c] of [
      [32, shade],
      [30, gold],
      [28, glass],
      [25, '#f7bc58'],
      [23, '#fff1b6'],
    ])
      disk(320, 150, r, r, c);
    ledge(250, 183, 140);
    arch(320, 217, 21, 28);
    for (let i = 0; i < 5; i++) {
      const x = 252 + i * 33;
      if (i === 2) continue;
      box(x - 6, 193, 15, 51, shade);
      box(x - 5, 193, 10, 51, '#ffda88');
      box(x - 4, 193, 3, 51, '#fff1bc');
      for (const y of [192, 236]) ledge(x - 7, y, 15);
    }
    for (let j = 0; j < 7; j++) {
      box(236 - j * 5, 244 + j * 4, 168 + j * 10, 4, shade);
      box(236 - j * 5, 244 + j * 4, 168 + j * 10, 2, '#ffe7a4');
    }
    for (let j = 0; j < 70; j++) {
      const w = 62 + j * 0.88;
      box(320 - w - 8, 292 + j, w * 2 + 16, 1, shade);
      box(320 - w - 5, 292 + j, w * 2 + 10, 1, gold);
      box(320 - w, 292 + j, w * 2, 1, j < 4 ? glass : '#23959f');
      box(320 - w * 0.45, 292 + j, w * 0.9, 1, '#55cfc1');
      box(320 - 7 - rnd(9), 292 + j, 15 + rnd(16), 1, '#ffda8188');
    }
    for (const side of [-1, 1]) {
      for (const [d, h, y] of [
        [295, 158, 279],
        [224, 103, 268],
        [161, 66, 270],
        [268, 109, 339],
      ]) {
        const x = 320 + side * d;
        palm(x, y, h, -side * 13);
        garden(x - 26, y - 3, 52, 10);
        box(x - 27, y, 54, 8, shade);
        box(x - 28, y, 56, 3, gold);
      }
      for (let j = 0; j < 40; j++) {
        const x = 320 + side * (85 + j * 2.6),
          y = 302 + j * 1.6;
        bush(x, y, 7 + rnd(6));
        for (let k = 0; k < 6; k++)
          box(x + rnd(12) - 6, y - rnd(10), 2, 2, pick(['#ffa02e', '#fb6051', '#fff295']));
      }
    }
  }
  function court() {
    for (const x of [0, 83, 468, 555]) {
      const y = x === 0 || x === 555 ? 81 : 144;
      block(x, y, 86, 260 - y, 18);
      tree(x + 39, y - 8, 22);
      palm(x + 64, y - 6, 32, 5);
    }
    g.save();
    g.translate(320, 262);
    g.scale(3, 3);
    g.translate(-320, -253);
    tower();
    g.restore();
    arcade(0, 211, 7);
    arcade(430, 211, 7);
    for (const x of [240, 280, 320, 360, 400]) {
      disk(x, 241, 20, 20, '#673c32');
      disk(x, 241, 18, 18, '#ffdc84');
      disk(x, 241, 16, 16, '#153741');
    }
    paving(263);
    for (const x of [20, 85, 155, 485, 555, 620]) {
      disk(x, 282, 37, 5, '#80363566');
      palm(x, 276, 88 + rnd(52), x < 320 ? 15 : -15);
      garden(x - 23, 273, 46, 9);
      box(x - 25, 276, 50, 7, '#994430');
      box(x - 26, 275, 52, 3, '#ffcd76');
    }
    disk(320, 319, 128, 22, '#ac6549');
    disk(320, 312, 124, 21, '#ffe6a1');
    disk(320, 312, 116, 17, '#296676');
    disk(320, 315, 111, 12, '#49c9c5');
    for (let i = 0; i < 150; i++) {
      const x = rnd(198) - 99;
      box(320 + x, 315 + (rnd(18) - 9) * Math.sqrt(1 - (x / 100) ** 2), 6, 1, '#b2f3d9');
    }
  }
  function market() {
    g.save();
    g.translate(205, 96);
    g.scale(0.5, 0.5);
    g.translate(-320, -66);
    tower();
    g.restore();
    box(155, 102, 100, 98, '#ffc98029');
    for (const [x, y, w] of [
      [-5, 107, 84],
      [86, 152, 59],
      [146, 188, 128],
      [278, 135, 72],
      [345, 151, 115],
      [459, 182, 85],
      [546, 92, 98],
    ]) {
      block(x, y, w, 251 - y, 15);
      if (x === 345 || x === 86 || x === 459) dome(x + w / 2, y - 6, w * 0.46);
      else {
        solar(x + 5, y - 8, w * 0.5);
        palm(x + w * 0.78, y - 8, 28, -6);
      }
    }
    arcade(0, 198, 22);
    for (let x = 0; x < 640; x += 62) {
      const c = pick(['#c84332', '#137980', '#df7133']);
      for (let i = 0; i < 52; i++) {
        const y = 215 + Math.floor(Math.abs(26 - i) * 0.2);
        box(x + i, y, 1, 11 + Math.round(2 * Math.sin(i * 0.9)), i % 14 < 7 ? c : '#fff0be');
      }
      box(x, 242, 52, 6, '#9b4d35');
      for (let j = 0; j < 25; j++)
        disk(x + rnd(48), 238 + rnd(4), 2, 2, pick(['#ffcc39', '#f05120', '#93be4b']));
      palm(x + 55, 247, 38 + rnd(31), 5);
    }
    box(0, 250, 640, 12, '#764638');
    box(0, 250, 640, 3, '#ffe6a1');
    for (let x = 0; x < 640; x += 16) box(x, 254, 13, 5, '#aa6549');
    cascade(154, 186, 12);
    cascade(514, 177, 10);
    lake();
  }
  function nursery() {
    box(0, 180, 640, 180, '#f5ba6b');
    for (let j = 0; j < 4; j++)
      for (let x = 0; x < 640; x++) {
        box(x, 170 + j * 10 + 9 * Math.sin(x * 0.023 + j), 1, 65, j % 2 ? '#ffcb71' : '#db834c');
      }
    for (const [x, y] of mills) {
      for (let i = y; i < 222; i++) {
        box(x - (i - y) * 0.04, i, 3 + (i - y) * 0.09, 1, '#975947');
        box(x - (i - y) * 0.04, i, 2 + (i - y) * 0.05, 1, '#fff2bb');
      }
    }
    garden(0, 219, 640, 14);
    for (const [x, y, r] of [
      [53, 196, 64],
      [482, 195, 68],
      [238, 186, 105],
    ]) {
      dome(x, y, r, true);
      arcade(x - r, y + 5, Math.round(r / 15));
    }
    for (let x = 0; x < 660; x += 26) tree(x, 249, 10 + rnd(11));
    paving(247);
    for (let j = 0; j < 9; j++) {
      const y = 252 + j * 14;
      for (const sign of [-1, 1]) {
        const end = 303 - j * 10;
        for (let i = 0; i < end; i += 7) {
          const x = 320 + sign * (320 - i);
          bush(x, y, 8);
          for (let k = 0; k < 8; k++)
            disk(
              x + rnd(8),
              y - rnd(9),
              1 + j * 0.12,
              1 + j * 0.1,
              pick(
                j % 3 === 0
                  ? ['#ffb434', '#ffe68e']
                  : j % 3 === 1
                    ? ['#ff7782', '#cb4153']
                    : ['#ac81bc', '#f9dbc5'],
              ),
            );
        }
      }
    }
  }
  function houseboat(x, y, w, hull, cabin, roof) {
    disk(x + w * 0.5, y + 11, w * 0.55, 6, '#15455d');
    for (let i = 0; i < 13; i++) {
      const bow = Math.round(i * 0.65 + i * i / 34);
      const stern = Math.round(i * i / 32);
      box(x + bow, y + i, w - bow - stern, 1, i < 2 ? '#ffe4aa' : i < 8 ? hull : '#243c46');
    }

    const left = x + 17, right = x + w - 24;
    const top = y - (y < 260 ? 26 : 30);
    box(left, top, right - left, y - top - 1, cabin);
    box(left, y - 10, right - left, 7, '#aa6550');
    for (let i = left + 6; i < right - 13; i += 17) {
      box(i - 2, top + 5, 14, 13, '#fff0bd');
      box(i, top + 7, 10, 9, '#224952');
      box(i, top + 7, 2, 7, '#64a6a4');
      box(i + 5, top + 7, 1, 9, '#68a6a5');
      windows.push([i + 2, top + 8, 3, 6], [i + 6, top + 8, 4, 6]);
    }
    box(right - 10, top + 5, 9, y - top - 6, '#265555');
    box(right - 4, y - 11, 2, 2, '#ffc978');
    for (let i = 0; i < 8; i++) box(left - i, top - 6 + i, right - left + 2 * i, 1, roof);
    box(left - 8, top + 1, right - left + 16, 2, '#ffe2ac');
    box(left + 8, top - 16, 5, 11, '#6d4b44');
    box(left + 7, top - 17, 7, 2, '#c78d68');
    solar(right - 27, top - 3, 22);
    for (const end of [x + 8, x + w - 11]) {
      box(end, y - 8, 3, 18, '#7b533b');
      box(end, y - 8, 2, 3, '#ffe1a0');
      box(end - 1, y + 1, 5, 3, '#514f3e');
    }
    box(left + 2, y - 13, 14, 4, '#a74634');
    for (let i = 0; i < 7; i++)
      box(left + 2 + i * 2, y - 15 - rnd(3), 2, 3, pick(['#f8cb54', '#ef8370', '#77ac4a']));
  }
  function marinaSkyline() {
    // Two rows of smaller apartment blocks recede behind the quay.
    const savedSeed = seed;
    for (const [step, base, stone, shadow, glass] of [
      [27, 176, '#caa48c', '#9d8280', '#8e9990'],
      [35, 198, '#ddab81', '#a47a67', '#5f8280'],
    ]) {
      for (let x = -8; x < 640; x += step) {
        const left = x + rnd(8);
        const w = step - 8 + rnd(7);
        const y = base - 25 - rnd(43) - 13 * Math.sin(left / 78) ** 2;
        const side = Math.round(w * 0.25);
        box(left, y, w, base - y, stone);
        box(left + w - side, y, side, base - y, shadow);
        box(left - 1, y - 2, w + 2, 2, '#eed0a6');
        box(left + 4, y - 6, w * 0.45, 4, stone);
        for (let floor = y + 5; floor < base - 4; floor += 7) {
          box(left + 2, floor + 3, w - side - 3, 1, '#eacc9c');
          for (let pane = 3; pane < w - side - 3; pane += 4)
            box(left + pane, floor, 2, 3, glass);
        }
      }
    }
    seed = savedSeed;
  }
  function marina() {
    marinaSkyline();
    for (const [x, y, w] of [
      [10, 167, 54], [72, 152, 49], [143, 162, 63], [241, 150, 88],
      [345, 160, 65], [462, 156, 49], [539, 147, 63],
    ]) {
      block(x, y, w, 208 - y, 13);
      if (w >= 60) garden(x, y - 3, w, 6);
      else dome(x + w * 0.45, y - 3, w * 0.42);
    }
    box(0, 153, 640, 56, '#f4c38e33');
    paving(204);
    for (const x of [70, 216, 423, 560]) {
      palm(x, 219, 25 + rnd(13), 4);
      garden(x - 15, 219, 30, 5);
    }
    gradient(232, 360, ['#368f95', '#52bcba', '#247f91', '#17546c']);
    for (let i = 0; i < 1100; i++)
      box(rnd(640), 233 + rnd(113), 1 + rnd(19), 1, pick(['#8adcc455', '#dbdeb355', '#14586e44']));
    box(0, 221, 640, 13, '#97624b');
    box(0, 221, 640, 3, '#ffe9b0');
    for (let x = 0; x < 640; x += 16) box(x, 226, 13, 4, '#d49f72');
    for (const [x, y, w, hull, cabin, roof] of [
      [12, 251, 133, '#a34939', '#e7ac75', '#633f46'],
      [158, 266, 151, '#22696b', '#f4cf97', '#385d60'],
      [322, 254, 145, '#32586d', '#ddb38b', '#b46047'],
      [480, 268, 138, '#9c4c43', '#f2c184', '#334e53'],
    ]) {
      const gangway = x + w - 16;
      for (let i = 0; i < y - 230; i++) {
        const left = gangway + (y - 230 - i) * 0.43;
        box(left, 230 + i, 10, 1, i % 4 ? '#b8845b' : '#f1d39a');
        box(left + 10, 230 + i, 2, 1, '#6b5144');
      }
      houseboat(x, y, w, hull, cabin, roof);
      for (const end of [x + 12, x + w - 20])
        for (let i = 0; i < 11; i++)
          box(end + i, y + 2 + Math.sin(i / 10 * Math.PI) * 3, 1, 1, '#d5b27b');
    }
    for (const x of [148, 312, 473]) {
      box(x, 208, 2, 15, '#634947');
      box(x - 2, 205, 6, 4, '#a78a61');
      box(x - 3, 204, 8, 2, '#debd84');
    }
  }
  function marinaQuay() {
    for (let x = 0; x < 640; x++) {
      const y = 344 - 12 * ((x - 320) / 320) ** 2;
      box(x, y, 1, 360 - y, '#a27156');
      box(x, y, 1, 2, '#f9d99d');
      if (x % 18 < 15) box(x, y + 5, 1, 3, '#d9af7a');
    }
    for (const x of [28, 121, 519, 610]) {
      box(x, 330, 5, 22, '#634947');
      box(x - 1, 330, 7, 3, '#dfbc81');
      if (x === 28 || x === 610) garden(x - 21, 354, 42, 7);
    }
  }
  const mills = [
    [371, 93],
    [427, 127],
    [575, 88],
  ];
  if (district === 'horizon') {
    desert();
    return scene;
  }
  if (district === 'atlas-brushes') return { box, disk, bush, tree, palm, garden, rnd, pick };
  if (district === 'atlas') {
    tower();
    return scene;
  }
  desert();
  if (district === 'south-bank') {
    gardens();
    lake();
    viaduct();
  } else if (district === 'heart') court();
  else if (district === 'canal-quarter') market();
  else if (district === 'city-hall') cityHall();
  else if (district === 'east-marina') marina();
  else nursery();
  const front = document.createElement('canvas');
  front.width = 640;
  front.height = 360;
  const base = g.getImageData(0, 0, 640, 360);
  g.clearRect(0, 0, 640, 360);
  if (district === 'south-bank') foreground();
  else if (district === 'east-marina') marinaQuay();
  else if (district === 'canal-quarter') {
    paving(325);
    for (let x = 0; x < 641; x += 33) box(x, 303, 5, 25, '#613a32');
    box(0, 302, 640, 4, '#9d5735');
    box(0, 302, 640, 1, '#ffe39b');
    for (const x of [16, 73, 578, 620]) palm(x, 354, 121, x < 320 ? 16 : -16);
    garden(0, 352, 142, 19);
    garden(502, 352, 138, 20);
  } else {
    for (const x of [0, 575]) garden(x, 358, 77, 27);
    if (district === 'gardens') for (const x of [43, 604]) palm(x, 338, 163, x < 320 ? 18 : -20);
  }
  front.getContext('2d').drawImage(scene, 0, 0);
  g.putImageData(base, 0, 0);
  return { scene, front, windows, falls, rail, mills };
}
function paintSun(g, x, y, scale, t) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.translate(-320, -66);
  const box = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function glow(x, y, r, c) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, c);
    grad.addColorStop(1, c.slice(0, 7) + '00');
    box(x - r, y - r, r * 2, r * 2, grad);
  }

  glow(320, 66, 79, '#ffb945b0');
  for (let j = 0; j < 24; j++) {
    const a = (j * Math.PI) / 12;
    const length = j % 2 ? 25 : j % 3 ? 34 : 49;
    for (let k = 17; k < length; k++) {
      const w = k < 24 && !(j % 2) ? 3 : 1;
      box(
        320 + k * Math.cos(a) - (w - 1) / 2,
        66 + k * Math.sin(a),
        w,
        w,
        k % 5 ? '#ffeb8e' : '#ffb52e',
      );
    }
  }
  for (const [r, c] of [
    [16, '#ffeaa0'],
    [15, '#ed872e'],
    [13, '#ffb434'],
    [11, '#ffda57'],
    [8, '#fffba5'],
    [6, '#ffffe4'],
  ]) {
    for (let i = -r; i <= r; i++) {
      const w = Math.round(Math.sqrt(r * r - i * i));
      box(320 - w, 66 + i, w * 2 + 1, 1, c);
    }
  }
  glow(320, 66, 30 + Math.round(4 * Math.sin(t * 2)), '#fff78d88');
  g.restore();
}
