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
    'mayors-office': 563,
    'canal-quarter': 810,
    'east-marina': 487,
    'high-gardens-a3': 743,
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
    const high = district === 'high-gardens-a3';
    if (high) {
      cloud(70, 131, 77);
      cloud(575, 122, 91);
    }
    for (let layer = 0; layer < 3; layer++) {
      let noise = 0;
      for (let x = 0; x < 640; x++) {
        noise = noise * 0.955 + rnd(2.4) - 1.2;
        const wave = (x) =>
          12 * Math.sin(x * 0.027 + layer * 4) +
          7 * Math.cos(x * 0.067 + layer) +
          4 * Math.cos(x * 0.147);
        const y = Math.round((high ? 160 : 122) + layer * 19 + wave(x) + noise);
        box(x, y, 1, 230 - y, ['#efb686', '#e39969', '#b97158'][layer]);
        const light = wave(x + 9) - wave(x);
        box(x, y, 1, Math.max(1, light + 3 + rnd(3)), ['#ffe1a0', '#ffc278', '#ed9c69'][layer]);
      }
    }
    if (high || district === 'gardens' || district === 'horizon') return;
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
  function highGardens() {
    const gold = '#ffeaab',
      rust = '#a35436',
      ink = '#392e36',
      glass = '#163f50';

    // Seen from the upper gallery, even the nearest roofs are below the dunes.
    box(0, 223, 640, 137, '#9d7966');
    for (let row = 0; row < 3; row++) {
      for (let x = -20; x < 640; x += 8 + row * 8 + rnd(10)) {
        const y = Math.round(215 + row * 35 + rnd(39) - 16 * Math.cos(x * 0.045)),
          w = Math.round(9 + row * 9 + rnd(10));
        block(x, y, w, 120, 6 + row * 2);
        if (row && rnd(1) < 0.6) solar(x + 2, y - 9, w - 6);
        if (row) tree(x + w - 5, y - 6, 3 + row * 2);
      }
      box(0, row ? 210 + row * 23 : 151, 640, 220, ['#ffdda284', '#ffd39b59', '#edb89920'][row]);
    }

    // Keep only distant windows still visible through the layers of haze.
    const skyline = g.getImageData(0, 0, 640, 360).data;
    for (const [x, y] of windows.splice(0)) {
      const i = (y * 640 + Math.round(x)) * 4;
      if (x >= 0 && x < 640 && (x < 140 || x > 495) && skyline[i + 1] > skyline[i]) {
        box(x, y, 1, 1, '#438e8b');
        windows.push([Math.round(x), y, 1, 1]);
      }
    }

    // Both facades recede from the lift shaft toward the same horizon.
    const corner = 352;
    function facade(side, width, level) {
      const apartments = level === 5,
        top = 80 + level * 34,
        height = apartments ? 204 : 34;
      const shade = side > 0,
        pitch = shade ? 9 : 13,
        floor = apartments ? 12 : 17,
        edge = (d, y) => Math.round(y + (167 - y) * d / (shade ? 443 : 865));
      for (let d = 0; d < width; d++) {
        const x = corner + side * d,
          y = edge(d, top),
          end = edge(d, top + height),
          bay = d % pitch;
        box(x, y, 1, end - y + 2, shade ? '#713d36' : '#db824a');
        for (let h = 0; h < height; h += floor) {
          const sill = edge(d, top + h + floor),
            lintel = edge(d, top + h),
            pane = sill - lintel - 5;
          box(x, lintel, 1, sill - lintel - 2, shade ? '#142f40' : glass);
          if (bay > 0 && bay !== Math.floor(pitch / 2)) {
            box(x, lintel + 3, 1, pane, shade ? '#224952' : '#438e8b');
            box(x, lintel + 3, 1, 1, shade ? '#31646a' : '#90d8bf');
            if (bay === 2 || bay === pitch - 1)
              box(x, lintel + 4, 1, pane - 1, shade ? '#2b5961' : '#5ab7ac');
            const reflection = (d + Math.floor(h / 2) + top) % 31;
            if (reflection < 6)
              box(x, lintel + 4, 1, pane - 1, shade ? '#29616b' : '#72c7b2');
            if (bay === (shade ? 5 : 10) && rnd(1) < 0.42)
              windows.push([x, lintel + 4, shade ? 2 : 3, Math.min(5, pane - 1)]);
          }
          box(x, sill - 2, 1, 1, shade ? '#be764e' : '#ffda82');
          box(x, sill - 1, 1, 1, shade ? '#482f35' : rust);
        }
        // Tall sandstone ribs tie the apartment floors together.
        const rib = d % (pitch * 3);
        if (rib < 5 || d >= width - 4) {
          const trim = shade
            ? ['#d58448', '#aa593d', '#754139', '#523237', ink]
            : [rust, '#ed9f50', gold, '#ffce74', '#774139'];
          box(x, y, 1, end - y, trim[rib < 5 ? rib : width - d]);
        }
        box(x, y, 1, apartments ? 10 : 6, '#2b192b77');
        if (apartments) {
          // The bridge opens onto a double-height arcade under the penthouses.
          const base = edge(d, top + 24),
            arch = Math.abs(bay - pitch / 2) / (pitch / 2);
          box(x, y, 1, base - y, shade ? '#834333' : '#f1a654');
          if (bay > 1) {
            const apex = edge(d, top + 5 + arch ** 2 * 8);
            box(x, apex, 1, base - apex, glass);
            box(x, apex + 2, 1, base - apex - 4, shade ? '#224952' : '#347977');
            if (bay === 4) {
              box(x, base - 8, 1, 5, '#87c3a7');
              windows.push([x, base - 8, 1, 5]);
            }
          }
          box(x, base, 1, 3, rust);
          box(x, base, 1, 1, shade ? '#de8b50' : gold);
        }
      }

      // Projecting slabs, with a bright lip above a deep soffit.
      for (let d = 0; d < width + 6; d++) {
        const x = corner + side * d,
          y = edge(d, top);
        box(x, y, 1, 6, ink);
        box(x, y, 1, 3, shade ? rust : '#ed9750');
        box(x, y, 1, 1, shade ? '#ffb158' : gold);
        if (d % pitch < 2) box(x, y + 3, 1, 3, shade ? '#623636' : rust);
        if (d % pitch === 5) {
          box(x, y + 4, 1, 1, '#87c3a7');
          windows.push([x, y + 4, 1, 1]);
        }
      }
      if (apartments) {
        // Recessed balconies punctuate the longer drop beneath the gardens.
        for (let row = 2; row < 15; row += 3) {
          for (let d = 24 + (row % 2) * pitch * 3; d < width - 18; d += pitch * 6) {
            for (let k = -10; k <= 10; k++) {
              const x = corner + side * (d + k),
                y = edge(d + k, top + row * floor);
              box(x, y, 1, 4, ink);
              box(x, y, 1, 1, shade ? '#d58b54' : gold);
              if (k % 4 === 0) bush(x, y - 1, 4);
            }
          }
        }
        return;
      }

      // Small orchards and shade roofs occupy the setbacks on either side.
      const outer = corner + side * (width - 10),
        ground = edge(width - 10, top);
      if (level > 0) {
        if (level % 2 === (shade ? 0 : 1)) {
          tree(outer, ground - 2, 9);
          palm(outer + side * 9, ground, 30, side * 5);
        } else {
          for (const x of [outer - 14, outer - 2, outer + 10]) box(x, ground - 12, 1, 13, ink);
          solar(outer - 15, ground - 11, 34);
          palm(outer - side * 11, ground, 25, -side * 3);
        }
      }
      for (let d = 15; d < width + 3; d += 5) {
        const x = corner + side * d,
          y = edge(d, top);
        if (d % 40 === 25) tree(x, y - 1, 4 + rnd(4));
        bush(x, y - 2, 4 + rnd(4));
        if (rnd(1) < 0.38) {
          for (let k = 0; k < 5; k++) {
            const length = Math.floor(rnd(16) + 2);
            box(x + k, y - 1, 1, length, pick(leaves.slice(0, 4)));
            box(x + k, y + length - 2, 1, 2, leaves[3]);
          }
        }
        for (let k = 0; k < 3; k++)
          box(x + rnd(5), y - rnd(5), 1, 1, pick(['#ff9353', '#ffe05b', '#f78578']));
      }
    }

    // The five tiers on the atlas are the penthouses above a much deeper tower.
    for (const side of [-1, 1]) {
      facade(side, side < 0 ? 205 : 135, 5);
      for (let i = 0; i < 5; i++)
        facade(side, side < 0 ? 106 + i * 24 : 62 + i * 18, i);
    }

    // Twin glazed lifts rise between fluted, sunlit fins.
    box(335, 83, 35, 277, ink);
    for (const x of [336, 363]) {
      box(x, 82, 6, 278, rust);
      box(x, 82, 4, 278, '#f2a04b');
      box(x, 82, 2, 278, gold);
    }
    for (const x of [343, 353]) {
      box(x, 87, 9, 273, '#125366');
      box(x + 1, 87, 3, 273, '#2d9297');
      box(x + 1, 87, 1, 273, '#82dfc4');
      for (let y = 93; y < 360; y += 17) box(x, y, 9, 2, glass);
    }
    box(333, 78, 39, 6, rust);
    box(333, 78, 39, 2, gold);
    box(339, 83, 27, 5, ink);
    disk(352, 88, 12, 12, rust);
    disk(352, 87, 11, 11, gold);
    disk(352, 87, 9, 9, '#126263');
    gardenStar(g, '#ffcc53');

    // The skybridge broadens toward the gallery.
    for (let x = 0; x < 214; x++) {
      const { y, h } = gardenBridge(x);
      box(x, y, 1, h + 8, ink);
      box(x, y, 1, h, '#275966');
      box(x, y + 3, 1, h - 6, '#418987');
      box(x, y + 2, 1, 1, '#a2dbc1');
      box(x, y - 2, 1, 2, gold);
      box(x, y + h, 1, 4, rust);
      box(x, y + h, 1, 1, '#ffcc74');
      box(x, y + h + 6, 1, 1, rust);
      if (x % 14 === 7) {
        box(x, y + 1, 1, 1, '#87c3a7');
        windows.push([x, y + 1, 1, 1]);
      }
    }
    box(212, 247, 8, 24, rust);
    box(212, 247, 2, 24, gold);
  }
  function highGardensForeground() {
    // The roof tree spreads across the skyline in front of passing birds.
    palm(256, 89, 39, -7);
    for (const [dx, dy] of [
      [-47, 31],
      [40, 35],
      [-16, 49],
      [21, 43],
    ]) {
      for (let i = 0; i < dy; i++) {
        const f = i / dy,
          x = 315 + dx * f * f,
          w = Math.ceil(5 - 4 * f);
        box(x - w, 80 - i, w * 2, 1, '#523532');
        box(x - w, 80 - i, 2, 1, '#cd753d');
      }
    }
    for (const [x, y, r] of [
      [272, 46, 16], [297, 43, 21], [331, 42, 18], [357, 44, 17],
      [286, 35, 16], [346, 33, 17], [315, 31, 24], [306, 24, 15],
    ]) bush(x, y, r);
    for (let j = 0; j < 42; j++) {
      const x = 264 + rnd(103),
        y = 31 + Math.abs(x - 315) * 0.36 - rnd(14);
      bush(x, y, 4 + rnd(5));
    }
    garden(275, 82, 59, 6);
    palm(405, 91, 33, 6);

    // Keep the dust in front of the lower floors so it also softens the lit windows.
    gradient(269, 360, ['#efb67700', '#f8bf843d']);

    // People cross behind the struts and reflections of the enclosed bridge.
    for (let x = 0; x < 214; x++) {
      const { y, h } = gardenBridge(x);
      box(x, y + h - 5, 1, 1, '#96dfc5');
      if (x % 28 < 3) {
        box(x, y, 1, h, '#482f36');
        if (x % 28 === 0) box(x, y, 1, h, '#efac63');
      } else if (x % 14 === 0) box(x, y, 1, h, '#163f50');
      else if (x % 28 < 10) box(x, y + 3, 1, h - 4, '#a4f6da40');
    }

    // Closer leaves and the gallery balustrade frame the drop to the city.
    for (let x = 458; x < 640; x++) {
      const y = Math.round(373 - (x - 458) * 0.32);
      box(x, y, 1, 65, '#5e3834');
      box(x, y, 1, 3, '#efa65d');
      box(x, y - 20, 1, 4, '#633b34');
      box(x, y - 21, 1, 2, '#ffd781');
      if (x % 19 < 3) box(x, y - 16, 3, 16, '#553637');
    }
    palm(623, 348, 132, -20);
    palm(21, 363, 99, 14);
    garden(0, 353, 149, 17);
    garden(516, 354, 136, 21);
  }
  function officeExterior() {
    g.save();
    g.translate(171, 92);
    g.scale(0.53, 0.53);
    g.translate(-320, -87);
    const paneCount = windows.length;
    tower();
    windows.length = paneCount;
    g.restore();
  }
  function officeRoom() {
    // Layered sandstone arch and recessed window.
    for (let y = 0; y < 270; y++) {
      const wall = y < 90 ? '#ac6c48' : y < 175 ? '#97583e' : '#804434';
      box(0, y, 640, 1, wall);
      if (y >= 201) continue;
      for (const [rim, color] of [
        [16, '#633834'], [14, '#e99f5a'], [12, '#a35b36'], [9, '#ffc978'],
        [6, '#734136'], [2, '#4e3030'], [0, null],
      ]) {
        const rise = Math.max(0, 121 - y) / (73 + rim);
        if (rise >= 1) continue;
        const w = Math.round((112 + rim) * Math.sqrt(1 - rise * rise));
        if (color) box(184 - w, y, 2 * w + 1, 1, color);
        else g.clearRect(184 - w, y, 2 * w + 1, 1);
      }
    }
    for (let i = 0; i <= 16; i++) {
      const a = i * Math.PI / 16;
      for (let r = 9; r <= 14; r++)
        box(184 + Math.cos(a) * (112 + r), 121 - Math.sin(a) * (73 + r), 2, 1, '#854333');
    }
    box(182, 49, 5, 151, '#62443e');
    box(182, 49, 2, 151, '#e0ac6e');
    box(72, 132, 225, 5, '#684740');
    box(72, 132, 225, 2, '#d89960');
    for (const x of [72, 184, 296]) {
      disk(x, 134, 5, 5, '#744139');
      disk(x, 133, 4, 4, '#e7aa65');
      disk(x, 133, 2, 2, '#9f5337');
    }
    for (const x of [87, 190, 276]) {
      box(x, 141, 2, 49, '#c6fff526');
      box(x + 4, 141, 1, 29, '#c6fff522');
    }
    box(52, 200, 264, 13, '#59332f');
    box(55, 203, 258, 5, '#b36b44');
    box(50, 198, 268, 5, '#824233');
    box(50, 198, 268, 2, '#ffd089');
    box(72, 196, 224, 2, '#c59066');

    // Panelled woodwork and the carved cornice.
    box(0, 219, 640, 51, '#46292c');
    for (let x = 0; x < 640; x += 38) {
      box(x, 225, 36, 35, '#975339');
      box(x + 1, 226, 34, 33, '#35232a');
      box(x + 4, 229, 30, 29, '#734033');
      box(x + 5, 230, 29, 28, '#59302d');
    }
    for (const y of [217, 262]) {
      box(0, y, 640, 5, '#743a2e');
      box(0, y, 640, 1, '#e59b56');
    }
    for (const x of [0, 311]) {
      box(x, 38, x ? 329 : 103, 5, '#49253145');
      box(x, 43, x ? 329 : 75, 4, '#4925311f');
    }
    box(0, 0, 640, 23, '#4b2c2d');
    box(0, 3, 640, 16, '#754033');
    box(0, 5, 640, 11, '#1d4947');
    for (let x = 0; x < 640; x += 14) {
      disk(x, 10, 4, 3, '#457369');
      disk(x, 10, 2, 2, '#c8914f');
      box(x + 5, 10, 5, 1, '#d79b5a');
    }
    box(0, 21, 640, 17, '#643329');
    box(0, 21, 640, 7, '#c37942');
    box(0, 21, 640, 2, '#ffd387');
    for (let x = 0; x < 640; x += 8) box(x, 28, 4, 5, '#a45b37');
    for (const x of [28, 321, 613]) {
      box(x - 11, 28, 27, 235, '#49242a88');
      box(x - 10, 28, 20, 235, '#743b31');
      box(x - 9, 28, 13, 235, '#c47948');
      for (let i = -7; i < 4; i += 4) {
        box(x + i, 45, 2, 162, '#8a4636');
        box(x + i - 1, 45, 1, 162, '#eba25c');
      }
      for (const y of [29, 210, 254]) {
        box(x - 14, y, 28, 11, '#61322b');
        box(x - 13, y, 26, 7, '#ae5a35');
        box(x - 14, y, 28, 2, '#f4b062');
        box(x - 11, y + 8, 22, 1, '#dc9355');
      }
    }
    officeFloor();
    officeMap();
    officeLibrary();
    for (const [x, y, r] of [[99, 197, 8], [124, 197, 5], [552, 79, 8],
      [48, 302, 22], [593, 292, 19]]) officePlant(x, y, r);
    officeChair();
    officeDesk();
  }
  function officeFloor() {
    box(0, 270, 640, 90, '#98583e');
    for (let y = 270; y < 360; y++) {
      const pitch = 38 + (y - 270) * 0.37;
      for (let i = -9; i <= 9; i++) box(320 + i * pitch, y, 1, 1, '#693931');
    }
    for (let i = 0; i < 270; i++) box(rnd(640), 270 + rnd(90), 3 + rnd(25), 1, '#ffb06026');
    for (const y of [277, 288, 302, 319, 339]) {
      box(0, y, 640, 1, '#5b3030');
      box(0, y + 1, 640, 1, '#c47a48');
    }
    box(0, 270, 640, 8, '#2b192a55');
    disk(347, 319, 233, 38, '#43232a');
    disk(345, 316, 231, 37, '#164345');
    for (const [w, h, color] of [[222, 34, '#d09955'], [216, 32, '#903f31'],
      [211, 30, '#efb963'], [206, 29, '#26736b'], [176, 21, '#d79652'], [172, 20, '#195755']])
      disk(345, 316, w, h, color);
    for (let i = 0; i < 60; i++) {
      const a = i * Math.PI / 30, x = 345 + 191 * Math.cos(a), y = 316 + 25 * Math.sin(a);
      if (Math.abs(Math.sin(a)) < 0.36) continue;
      disk(x, y, 6, 2, '#e3b568');
      disk(x, y, 3, 1, i % 2 ? '#9a4835' : '#257977');
    }
    for (const x of [154, 536]) {
      disk(x, 316, 9, 4, '#d9914d');
      disk(x, 316, 6, 3, '#943b32');
      disk(x, 316, 3, 1, '#ffde8a');
    }
    disk(345, 300, 174, 24, '#12142b77');
  }
  function officeMap() {
    box(357, 56, 106, 79, '#55282ba8');
    box(353, 52, 106, 78, '#48282a');
    box(355, 54, 102, 74, '#d48045');
    box(355, 54, 102, 2, '#ffcb72');
    box(358, 57, 96, 68, '#78412c');
    box(360, 59, 92, 64, '#ebbc74');
    box(363, 62, 86, 58, '#174447');
    for (let i = 0; i < 160; i++) {
      const a = rnd(Math.PI * 2), r = rnd(32);
      box(406 + r * Math.cos(a), 90 + r * 0.65 * Math.sin(a), 3, 2, pick(['#377263', '#6c935b']));
    }
    for (const r of [12, 22, 32])
      for (let i = 0; i < 200; i++) {
        const a = i * Math.PI / 100;
        box(406 + r * Math.cos(a), 91 + r * Math.sin(a) * 0.66, 1, 1, '#dfba6d');
      }
    for (let x = 364; x < 447; x++)
      box(x, 100 + 5 * Math.sin((x - 384) / 12), 1, 2, '#77cec0');
    box(405, 69, 1, 44, '#e4b464');
    box(373, 90, 66, 1, '#e4b464');
    disk(406, 90, 4, 3, '#ffdc82');
    for (let i = 0; i < 3; i++) box(367, 66 + i * 2, 13 - i * 3, 1, '#efc77a');
    box(439, 66, 1, 11, '#e6b764');
    box(436, 71, 7, 1, '#e6b764');
    disk(439, 71, 1, 1, '#ffdb8d');
  }
  function officeLibrary() {
    box(479, 82, 125, 193, '#351f28a8');
    box(475, 82, 118, 188, '#50292b');
    box(480, 86, 107, 163, '#301f29');
    for (const y of [114, 147, 180, 214, 240]) {
      const start = y === 147 ? 516 : 486, end = y === 180 || y === 240 ? 544 : 582;
      for (let x = start; x < end - 4;) {
        const h = Math.round(12 + rnd(y === 240 ? 8 : 13)), w = Math.floor(4 + rnd(5));
        box(x, y - h, w - 1, h, pick(['#29736a', '#8e4934', '#b55c38', '#c69956', '#334853']));
        box(x, y - h, 1, h, '#ffbb644d');
        for (const dy of [h - 3, h - 5, 3]) box(x + 1, y - dy, w - 3, 1, '#ecbf77');
        x += w;
      }
      if (y === 147 || y === 180) {
        const x = y === 147 ? 485 : 548;
        for (let i = 0; i < 4; i++) {
          box(x + i % 3, y - 5 * i - 5, 27, 5, i % 2 ? '#23615c' : '#af5938');
          box(x + i % 3 + 2, y - 5 * i - 4, 24, 3, '#dba663');
        }
      }
      box(477, y, 113, 6, '#67332b');
      box(477, y, 113, 1, '#f3aa58');
      box(477, y + 1, 113, 2, '#9d4c30');
    }
    box(546, 226, 35, 14, '#8f4730');
    box(545, 225, 37, 3, '#c1763e');
    box(560, 228, 7, 4, '#eeb665');
    for (const x of [475, 584]) {
      box(x, 84, 9, 179, '#87402e');
      box(x, 84, 2, 179, '#d08b4a');
      box(x + 5, 84, 1, 179, '#58292b');
    }
    for (const y of [79, 247, 262]) {
      box(471, y, 126, 7, '#783728');
      box(471, y, 126, 2, '#e39852');
    }
    // A brass armillary and a trailing plant on the upper ledge.
    box(492, 76, 22, 3, '#dd9450');
    box(501, 69, 4, 8, '#a55c32');
    disk(503, 60, 5, 5, '#e79945');
    disk(502, 59, 3, 3, '#ffd77e');
    for (let i = 0; i < 120; i++) {
      const a = i * Math.PI / 60, dx = Math.cos(a), dy = Math.sin(a);
      box(503 + 14 * dx, 60 + 14 * dy, 2, 1, '#f4b966');
      box(503 + 17 * dx, 60 + 6 * dy - 7 * dx, 2, 1, '#ffce78');
    }
    for (const x of [571, 582, 589])
      for (let i = 0; i < (x === 582 ? 68 : 40); i++) {
        const dx = x + Math.sin(i / 6) * 2;
        box(dx, 69 + i, 1, 2, '#15433b');
        if (i % 4 === 0) disk(dx + (i % 8 ? 2 : -2), 69 + i, 3, 2, pick(leaves.slice(1, 5)));
      }
    bush(573, 71, 15);
  }
  function officePlant(x, y, r) {
    disk(x + r * 0.3, y, r * 1.35, r * 0.22, '#341f2d99');
    // Arching leaves, with the shorter outer leaves overlapping the tall ones.
    for (let j = 0; j < 15; j++) {
      const reach = r * (0.18 + j * 0.11 + rnd(0.35)) * (j % 2 ? 1 : -1);
      const rise = r * (4.2 - j * 0.22 + rnd(0.8));
      const level = Math.floor(rnd(3));
      const steps = Math.ceil(5 * r);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, bend = Math.sin(t * Math.PI);
        const px = x + reach * t ** 1.5, py = y - r - t * rise - bend * r * 1.05;
        const w = bend * r * 0.24;
        box(px - w, py - w * 0.6, 2 * w + 1, w * 1.2 + 2, leaves[level]);
        box(px - w, py - w * 0.6, w + 1, w * 0.65 + 1, leaves[level + 1]);
        if (t > 0.32) box(px + (reach < 0 ? w : -w), py - w * 0.6, 1, 1, leaves[level + 2]);
      }
    }
    for (let i = 0; i < r; i++) {
      const w = r - i * 0.24;
      box(x - w, y - r + i, 2 * w, 1, '#81352c');
      box(x - w, y - r + i, 1.4 * w, 1, '#cc6337');
      box(x - w * 0.75, y - r + i, w * 0.25, 1, '#ee9250');
      if (i === 0 || i === r - 3) box(x - w, y - r + i, 2 * w, 2, '#ffd378');
    }
    if (r > 10) {
      for (let i = -2; i <= 2; i++) {
        disk(x + i * 6, y - r * 0.55, 2, 3, '#743a30');
        disk(x + i * 6, y - r * 0.55, 1, 2, '#ffc978');
      }
    }
    box(x - r - 2, y - r - 4, 2 * r + 4, 4, '#215d59');
    box(x - r - 2, y - r - 4, 2 * r + 4, 1, '#ffbd69');
  }
  function officeChair() {
    disk(350, 201, 49, 67, '#413131');
    disk(349, 197, 45, 63, '#d49a5e');
    disk(349, 198, 40, 59, '#553e36');
    disk(349, 198, 36, 55, '#193d40');
    disk(349, 198, 33, 52, '#29625c');
    for (let i = 0; i < 21; i++) {
      const a = Math.PI * i / 20;
      disk(349 + 39 * Math.cos(a), 198 - 58 * Math.sin(a), 1, 1, '#ffbc61');
    }
    box(307, 206, 84, 31, '#432f30');
    for (let y = 154; y < 221; y += 14)
      for (let x = 328 + (y % 4) * 2; x < 379; x += 16) {
        box(x, y, 2, 2, '#17353a');
        box(x + 1, y + 2, 2, 1, '#a27856');
      }
  }
  // Scan across each row so diagonal edges stay on the pixel grid.
  function shape(color, ...points) {
    const rows = points.filter((_, i) => i % 2);
    const bottom = Math.max(...rows);
    for (let y = Math.min(...rows); y < bottom; y++) {
      const edges = [];
      for (let i = 0; i < points.length; i += 2) {
        const j = (i + 2) % points.length;
        const a = points[i + 1], b = points[j + 1];
        if ((a > y) !== (b > y))
          edges.push(Math.round(points[i] + (points[j] - points[i]) * (y - a) / (b - a)));
      }
      edges.sort((a, b) => a - b);
      for (let i = 0; i < edges.length; i += 2)
        box(edges[i], y, edges[i + 1] - edges[i], 1, color);
    }
  }
  function seatedMayor() {
    const ink = '#201d29', hair = '#37252b', chestnut = '#603832', copper = '#a65c40';
    const skin = '#f2a369', shade = '#c76a4b', light = '#ffd18a', gold = '#edaf57';

    // High collar, embroidered lapels and the city's sun pin.
    shape('#102e37', 296, 224, 301, 201, 309, 193, 339, 181, 357, 181, 386, 193, 394, 204, 399, 226);
    shape('#267775', 299, 222, 304, 201, 310, 195, 335, 185, 345, 208, 346, 224);
    shape('#195659', 347, 222, 358, 184, 385, 195, 392, 205, 395, 223);
    shape('#103e48', 317, 202, 347, 218, 371, 197, 377, 226, 309, 225);
    shape(shade, 334, 174, 357, 173, 357, 190, 345, 202, 334, 190);
    shape('#8c403a', 333, 180, 357, 173, 356, 182, 341, 195, 333, 190);
    shape('#fff0bc', 331, 183, 345, 196, 359, 184, 347, 212, 342, 211);
    shape('#c38d64', 341, 193, 345, 198, 349, 195, 346, 202, 348, 208, 342, 211, 344, 201);
    shape('#fff5d2', 333, 185, 337, 192, 342, 198, 341, 203, 337, 194);
    for (const s of [-1, 1]) {
      g.save();
      g.translate(345, 0);
      g.scale(s, 1);
      shape('#10363c', 0, 209, 15, 182, 27, 190, 22, 198, 25, 200, 1, 218);
      shape('#34827a', 1, 210, 15, 183, 23, 190, 19, 198, 22, 200, 1, 215);
      shape(gold, 0, 209, 15, 182, 17, 185, 1, 212);
      shape('#ffe297', 0, 209, 14, 185, 1, 211);
      shape('#b97740', 1, 216, 24, 199, 26, 200, 2, 218);
      shape('#cf9850', 28, 191, 41, 195, 47, 204, 39, 197);
      disk(30, 194, 2, 2, gold);
      shape('#62966d', 8, 208, 16, 201, 20, 200, 14, 205);
      shape('#87a771', 13, 204, 13, 200, 16, 197, 16, 201);
      shape('#62966d', 17, 199, 17, 195, 19, 192, 20, 197);
      g.restore();
    }
    for (const y of [212, 219]) disk(345, y, 1, 1, gold);
    box(365, 204, 1, 11, gold);
    box(361, 209, 9, 1, gold);
    disk(365, 209, 3, 3, '#cb8141');
    disk(364, 208, 2, 2, '#fff0a5');
    box(364, 208, 2, 2, '#4e9890');

    // Swept crown and loose waves that fall over both shoulders.
    shape(ink, 308, 197, 314, 185, 313, 176, 317, 161, 317, 150, 320, 141,
      328, 134, 338, 130, 348, 129, 358, 132, 365, 138, 370, 148, 371, 165,
      376, 177, 375, 186, 382, 196, 373, 194, 378, 201, 367, 199, 368, 205,
      358, 201, 351, 184, 335, 182, 331, 199, 323, 205, 317, 204, 321, 200, 311, 202);
    shape(hair, 310, 197, 316, 185, 315, 177, 319, 161, 318, 151, 322, 142,
      330, 135, 339, 132, 350, 131, 358, 134, 364, 139, 368, 149, 369, 168,
      374, 178, 373, 187, 379, 194, 370, 190, 365, 178, 368, 193, 374, 199,
      365, 197, 366, 202, 359, 199, 354, 184, 333, 178, 329, 197, 323, 202,
      325, 192, 317, 199, 319, 190, 314, 196);
    shape(copper, 313, 190, 315, 181, 315, 174, 319, 160, 318, 151, 321, 142,
      329, 135, 340, 131, 332, 136, 324, 144, 320, 152, 321, 161, 317, 175, 317, 182);
    shape(chestnut, 321, 153, 323, 144, 331, 138, 341, 135, 345, 135, 340, 138, 330, 142);
    shape(copper, 323, 146, 330, 138, 338, 135, 341, 135, 331, 140);
    shape(chestnut, 345, 138, 350, 133, 357, 134, 363, 137, 366, 143, 359, 138, 352, 136);
    shape('#885047', 348, 139, 355, 137, 362, 140, 366, 144, 369, 151, 361, 143, 354, 140);
    shape(chestnut, 351, 142, 359, 143, 366, 148, 369, 157, 364, 152, 358, 147);
    shape(chestnut, 365, 160, 368, 165, 368, 173, 372, 180, 372, 186, 377, 192,
      371, 189, 370, 181, 365, 175);
    shape('#865041', 359, 174, 362, 179, 362, 187, 365, 194, 370, 198, 365, 196,
      360, 189, 360, 183, 357, 180);
    shape(chestnut, 319, 197, 322, 187, 322, 178, 325, 168, 326, 177, 324, 189);
    shape('#8b4b38', 317, 192, 320, 183, 320, 176, 323, 168, 322, 180, 322, 185);

    // The near ear and fuller near cheek give the face a slight turn towards the plans.
    shape(shade, 322, 154, 326, 147, 332, 143, 341, 140, 348, 141, 354, 146,
      357, 152, 357, 157, 361, 153, 365, 154, 366, 158, 364, 165, 360, 169,
      357, 177, 352, 183, 344, 188, 335, 187, 327, 182, 323, 173, 321, 163);
    shape(skin, 323, 155, 327, 147, 334, 143, 342, 141, 348, 143, 352, 148,
      353, 157, 355, 163, 352, 173, 346, 179, 338, 181, 329, 176, 325, 169);
    shape(light, 323, 155, 327, 148, 332, 145, 327, 152, 325, 158, 325, 165,
      328, 172, 326, 173, 323, 166);
    shape('#f9b27b', 329, 150, 335, 145, 342, 144, 347, 148, 343, 152, 334, 152);
    shape('#e28a64', 341, 165, 349, 162, 352, 159, 351, 170, 345, 175, 339, 173);
    shape('#f5a474', 359, 158, 362, 154, 365, 156, 364, 161, 361, 166, 358, 166);
    shape('#984939', 359, 160, 362, 157, 364, 157, 361, 161, 361, 163, 359, 164);

    shape(hair, 323, 157, 326, 154, 331, 153, 333, 154, 333, 156, 328, 156, 324, 158);
    shape(hair, 338, 154, 342, 152, 347, 152, 351, 155, 352, 157, 347, 155, 340, 156, 337, 156);
    shape('#d37b56', 334, 158, 336, 157, 336, 163, 339, 167, 336, 168, 335, 164);
    shape('#fbc085', 333, 157, 334, 162, 333, 166, 330, 167, 331, 164);
    for (const [x, y, width] of [[324, 159, 7], [339, 158, 10]]) {
      box(x, y, width, 4, '#bc684e');
      box(x + 1, y + 1, width - 2, 2, '#f5cfaa');
      box(x + 1, y, width - 2, 1, '#552c2b');
      box(x + 2, y + 1, 3, 3, '#302027');
      box(x + 2, y + 1, 1, 1, '#ffdcaa');
      box(x + width - 2, y + 2, 1, 1, '#dc9472');
    }
    box(331, 168, 5, 1, '#a6533d');

    shape(hair, 322, 166, 325, 171, 327, 173, 330, 170, 334, 169, 338, 169,
      343, 171, 346, 174, 351, 170, 355, 164, 357, 157, 359, 157, 358, 170,
      355, 178, 350, 183, 343, 188, 336, 188, 330, 185, 325, 179, 323, 173);
    shape('#684036', 324, 171, 328, 176, 329, 182, 334, 185, 330, 184, 326, 179);
    shape('#6e3b34', 342, 183, 348, 178, 353, 171, 356, 164, 355, 173, 351, 179, 346, 183);
    shape('#8b4939', 328, 174, 332, 172, 338, 172, 342, 174, 339, 178, 331, 178);
    shape('#f0a17b', 328, 174, 333, 173, 337, 174, 341, 174, 337, 176, 332, 176);
    shape('#a75946', 331, 178, 337, 177, 340, 178, 337, 179, 337, 182, 332, 181);
    box(333, 179, 3, 1, '#36242b');

    // Both forearms rest on the desk. The pen hand moves separately.
    shape('#102e37', 296, 221, 301, 206, 318, 211, 327, 222, 326, 232, 304, 232, 297, 229);
    shape('#1d6563', 298, 222, 303, 204, 313, 210, 325, 222, 321, 230, 303, 229);
    shape('#469586', 299, 221, 304, 201, 308, 198, 305, 216, 315, 218);
    shape('#173f47', 298, 224, 313, 219, 322, 221, 307, 221);
    shape(gold, 318, 218, 324, 220, 320, 231, 316, 231);
    shape('#123b43', 371, 213, 389, 208, 397, 221, 395, 229, 388, 231, 365, 231);
    shape('#236664', 369, 219, 383, 212, 389, 208, 395, 224, 390, 228, 372, 228);
    shape(gold, 372, 217, 376, 216, 381, 229, 377, 230);
    shape('#fff2be', 368, 220, 372, 218, 376, 229, 371, 229);
    shape('#884337', 354, 231, 362, 223, 369, 220, 375, 228, 370, 233, 354, 234);
    shape(skin, 353, 231, 359, 225, 367, 221, 371, 223, 373, 228, 367, 232, 356, 232);
    for (const x of [359, 364, 369]) {
      shape(shade, x,232, x + 3, 227, x + 2, 232);
      box(x - 2, 230, 2, 1, light);
    }
  }
  function officeDesk() {
    // Twin drawer pedestals, with the sun seal on the recessed centre panel.
    box(211, 267, 265, 40, '#40222a');
    box(251, 274, 184, 28, '#77372b');
    box(255, 277, 176, 23, '#52282a');
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      for (let j = 9; j < (i % 2 ? 15 : 21); j++)
        box(345 + j * Math.cos(a), 288 + j * Math.sin(a) * 0.48, 2, 1, '#cd783e');
    }
    disk(345, 288, 9, 5, '#d58a48');
    disk(345, 288, 7, 4, '#1a504c');
    disk(345, 288, 4, 2, '#ffc76b');
    for (const x of [198, 422]) {
      disk(x + 35, 316, 44, 5, '#12172788');
      box(x, 271, 70, 46, '#39212a');
      box(x + 3, 273, 63, 41, '#94422e');
      for (const y of [276, 293]) {
        box(x + 9, y, 52, 16, '#44222a');
        box(x + 10, y + 1, 50, 13, '#ae5833');
        box(x + 11, y + 2, 48, 11, '#753329');
        box(x + 27, y + 6, 16, 5, '#422029');
        box(x + 28, y + 6, 14, 3, '#d5853f');
        box(x + 29, y + 6, 12, 1, '#ffcf70');
      }
      for (const dx of [3, 62]) box(x + dx, 276, 2, 33, '#dc8345');
      box(x - 2, 310, 74, 6, '#61302a');
      box(x - 2, 310, 74, 1, '#b46432');
    }
    box(181, 259, 329, 15, '#49242a');
    box(181, 261, 329, 9, '#963f29');
    box(179, 258, 333, 4, '#eb9248');
    box(179, 258, 333, 1, '#ffcd80');
    box(184, 269, 323, 1, '#d0783d');
    for (let x = 186; x < 505; x += 8) box(x, 264, 4, 3, '#64282a');

    shape('#b96639', 218, 222, 473, 222, 512, 258, 179, 258);
    for (let i = 0; i < 96; i++) {
      const y = 224 + rnd(33);
      box(219 - (y - 222) + rnd(220), y, 9 + rnd(30), 1, '#53233533');
    }
    shape('#713728', 279, 226, 398, 226, 412, 254, 266, 254);
    shape('#184648', 279, 225, 398, 225, 412, 252, 266, 252);
    shape('#c69148', 281, 227, 396, 227, 408, 250, 270, 250);
    shape('#29635a', 282, 228, 395, 228, 406, 249, 272, 249);

    // Canal survey, overlapping sheets and ink bottle.
    shape('#163536', 304, 230, 375, 230, 382, 248, 298, 248);
    shape('#d79a5e', 299, 230, 369, 227, 380, 244, 303, 248);
    shape('#ffdf9a', 302, 229, 374, 229, 380, 246, 297, 246);
    for (let x = 300; x < 378; x++) {
      const y = 237 + 3 * Math.sin((x - 314) / 7);
      box(x, y, 1, 2, '#449693');
      if (x % 9 === 0) box(x, y - 2, 2, 6, '#ba7444');
    }
    for (let i = 0; i < 3; i++) box(303, 231 + i * 2, 14 - 2 * i, 1, '#995537');
    box(358, 243, 17, 1, '#b26d40');
    disk(287, 244, 10, 2, '#143339');
    box(280, 236, 13, 8, '#172335');
    box(282, 236, 3, 6, '#347279');
    box(282, 233, 9, 3, '#48222d');
    box(281, 233, 11, 1, '#ffbd52');
    box(282, 237, 2, 2, '#9eeee0');

    // Water ledger and tea.
    disk(441, 244, 39, 5, '#4d242b88');
    box(406, 232, 39, 13, '#132d39');
    box(409, 240, 35, 4, '#ebbb69');
    box(410, 242, 31, 1, '#bd7644');
    box(405, 229, 40, 11, '#185452');
    box(406, 229, 2, 11, '#4b8872');
    box(409, 230, 34, 1, '#c6a557');
    box(416, 233, 20, 1, '#f4cc74');
    box(419, 235, 13, 1, '#cfa45a');
    box(433, 240, 3, 7, '#cd4830');
    disk(463, 241, 13, 4, '#bf733e');
    disk(462, 240, 12, 3, '#f9c679');
    disk(470, 233, 4, 4, '#ffdb91');
    disk(470, 233, 2, 2, '#99502e');
    disk(462, 237, 6, 4, '#e99f5a');
    box(456, 228, 13, 10, '#ffe09c');
    box(465, 229, 4, 10, '#db8e50');
    box(456, 233, 13, 2, '#2b7970');
    disk(462, 228, 6, 2, '#fff0b0');
    disk(462, 228, 5, 1, '#6c3229');
    officeLamp();
  }
  function officeLamp() {
    disk(243, 240, 37, 6, '#6b30275e');
    disk(246, 241, 18, 5, '#542628');
    disk(246, 239, 17, 4, '#e99643');
    disk(246, 238, 15, 3, '#966039');
    disk(246, 237, 10, 2, '#ffd07b');
    box(242, 192, 8, 45, '#64342d');
    box(244, 192, 5, 44, '#bf7436');
    box(247, 192, 2, 43, '#ffdb79');
    for (const y of [210, 232]) {
      disk(246, y, 6, 3, '#98552e');
      box(241, y - 2, 11, 2, '#ffcd62');
    }
    box(270, 199, 1, 18, '#e8a84a');
    disk(270, 217, 2, 2, '#ffda7c');
    disk(248, 188, 5, 5, '#e59340');
    shape('#54242a', 220, 204, 223, 191, 230, 186, 267, 186, 274, 190, 278, 204);
    shape('#15504f', 222, 201, 225, 191, 231, 187, 267, 187, 273, 192, 276, 201);
    shape('#218071', 224, 200, 226, 192, 231, 188, 263, 188, 268, 194, 268, 200);
    box(230, 189, 32, 2, '#47aa81');
    box(233, 189, 13, 1, '#bbdb89');
    box(228, 198, 44, 2, '#78b75f');
    for (const x of [229, 267]) box(x, 188, 2, 13, '#eab94e');
    disk(249, 203, 24, 3, '#ffc14c');
    box(220, 200, 58, 2, '#e29536');
    box(222, 202, 54, 2, '#fff2a1');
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
  else if (district === 'mayors-office') officeExterior();
  else if (district === 'canal-quarter') market();
  else if (district === 'city-hall') cityHall();
  else if (district === 'east-marina') marina();
  else if (district === 'high-gardens-a3') highGardens();
  else nursery();
  const front = document.createElement('canvas');
  front.width = 640;
  front.height = 360;
  const base = g.getImageData(0, 0, 640, 360);
  g.clearRect(0, 0, 640, 360);
  if (district === 'south-bank') foreground();
  else if (district === 'mayors-office') officeRoom();
  else if (district === 'east-marina') marinaQuay();
  else if (district === 'high-gardens-a3') highGardensForeground();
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
  let mayor;
  if (district === 'mayors-office') {
    g.clearRect(0, 0, 640, 360);
    seatedMayor();
    const x = 295, y = 128, w = 105, h = 107;
    const image = document.createElement('canvas');
    image.width = w;
    image.height = h;
    image.getContext('2d').drawImage(scene, x, y, w, h, 0, 0, w, h);
    mayor = { image, x, y };
  }
  g.putImageData(base, 0, 0);
  return { scene, front, windows, falls, rail, mills, mayor };
}
function gardenStar(ctx, color) {
  ctx.fillStyle = color;
  for (let i = -7; i <= 7; i++) {
    const r = Math.round((7 - Math.abs(i)) ** 2 / 14);
    ctx.fillRect(352 + i, 87 - r, 1, r * 2 + 1);
    ctx.fillRect(352 - r, 87 + i, r * 2 + 1, 1);
  }
}
// Shared by the bridge deck, the people inside and the glass in front of them.
function gardenBridge(x) {
  return { y: Math.round(300 - x * 0.24), h: Math.round(24 - x * 0.05) };
}
const sunSprites = new Map();
const sunGlowRadius = 79;

function paintSun(g, x, y, scale, t) {
  let sprite = sunSprites.get(scale);
  const margin = Math.ceil(sunGlowRadius * scale);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = margin * 2;
    const layer = sprite.getContext('2d');
    layer.translate(margin, margin);
    layer.scale(scale, scale);
    layer.translate(-320, -66);
    paintSunCore(layer);
    sunSprites.set(scale, sprite);
  }
  g.save();
  g.drawImage(sprite, x - margin, y - margin);
  paintSunGlow(g, x, y, (30 + Math.round(4 * Math.sin(t * 2))) * scale, '#fff78d88');
  g.restore();
}

function paintSunGlow(g, x, y, radius, color) {
  const glow = g.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, color);
  glow.addColorStop(1, color.slice(0, 7) + '00');
  g.fillStyle = glow;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function paintSunCore(g) {
  const box = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  paintSunGlow(g, 320, 66, sunGlowRadius, '#ffb945b0');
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
}
