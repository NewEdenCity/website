const canvas = document.querySelector('#city');
const railMonogram = CITY_NAME.split(/\s+/)
  .map((word) => word[0])
  .join('')
  .slice(0, 3)
  .toUpperCase();
const ctx = canvas.getContext('2d');
const { width, height } = canvas;
const groundCanvas = makeCanvas(width, height);
const ground = groundCanvas.getContext('2d');
const hub = [384, 240];
const fullTurn = Math.PI * 2;
const railRadius = 238;
const stations = [
  { angle: 1.15, wait: 3.2, travel: 17 },
  { angle: 4.12, wait: 2.4, travel: 19 },
];
const railPeriod = stations.reduce((total, station) => total + station.wait + station.travel, 0);
const trainCycle = createTrainCycle(railPeriod, railPeriod + 12);
const bridges = [214, 297, 382, 480, 554];
const canal = [
  [111, 274],
  [148, 278],
  [186, 293],
  [228, 308],
  [269, 322],
  [316, 331],
  [373, 335],
  [433, 334],
  [483, 325],
  [530, 311],
  [573, 294],
  [614, 278],
  [652, 267],
];
const canalLength = canal
  .slice(1)
  .reduce((total, point, i) => total + Math.hypot(point[0] - canal[i][0], point[1] - canal[i][1]), 0);
const buildings = [];
const marks = [];

function makeCanvas(w, h) {
  const layer = document.createElement('canvas');
  layer.width = w;
  layer.height = h;
  return layer;
}

// A fixed seed keeps the streets and window patterns stable across reloads.
let seed = 42;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function choose(items) {
  return items[Math.floor(random() * items.length)];
}

function rect(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

function poly(g, points, color) {
  g.beginPath();
  g.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}

function line(g, points, thickness, color) {
  g.beginPath();
  g.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
  g.lineWidth = thickness;
  g.lineJoin = 'round';
  g.strokeStyle = color;
  g.stroke();
}

function oval(g, x, y, rx, ry, color, outline = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, fullTurn);
  if (outline) {
    g.lineWidth = outline;
    g.strokeStyle = color;
    g.stroke();
  } else {
    g.fillStyle = color;
    g.fill();
  }
}

function polar(angle, radius) {
  return [hub[0] + Math.cos(angle) * radius, hub[1] + Math.sin(angle) * radius * 0.55];
}

function urbanRadius(x, y) {
  return Math.hypot(x - hub[0], (y - hub[1]) / 0.55);
}

function canalY(x) {
  for (let i = 1; i < canal.length; i++) {
    const [endX, endY] = canal[i];
    if (x > endX) continue;
    const [startX, startY] = canal[i - 1];
    return startY + ((endY - startY) * (x - startX)) / (endX - startX);
  }
  return canal.at(-1)[1];
}

function alongCanal(distance) {
  for (let i = 1; i < canal.length; i++) {
    const [x, y] = canal[i - 1];
    const [endX, endY] = canal[i];
    const dx = endX - x;
    const dy = endY - y;
    const length = Math.hypot(dx, dy);
    if (distance <= length || i === canal.length - 1) {
      return [x + (dx * distance) / length, y + (dy * distance) / length, Math.atan2(dy, dx)];
    }
    distance -= length;
  }
}

function panel(g, x, y, w, d) {
  rect(g, x, y, w, d, '#adcbb6');
  rect(g, x + 1, y + 1, w - 2, d - 2, '#30506a');
  rect(g, x + 1, y + 1, w - 2, 1, '#5b879a');
  for (let i = 4; i < w - 1; i += 4) rect(g, x + i, y + 1, 1, d - 2, '#85a6a6');
  if (d >= 6) rect(g, x + 1, y + 3, w - 2, 1, '#648d99');
}

function tree(g, x, y, size, palm = false) {
  x = Math.round(x);
  y = Math.round(y);
  oval(g, x + size * 0.5, y, size * 0.55, size * 0.22, '#273c335a');
  if (size >= 7 && !palm) {
    rect(g, x - 1, y - 5, 2, 5, '#694133');
    oval(g, x, y - size * 0.65, size * 0.59, size * 0.51, '#123f3c');
    oval(g, x - 1, y - size * 0.85, size * 0.51, size * 0.38, '#257e48');
    oval(g, x - 2, y - size * 0.95, size * 0.34, size * 0.26, '#86af34');
    rect(g, x - 2, y - size, 2, 1, '#e1dd67');
  } else if (palm) {
    rect(g, x, y - size, 1, size, '#b6a276');
    rect(g, x - 1, y - size - 2, 3, 5, '#56794d');
    rect(g, x - 3, y - size, 7, 2, '#789b5b');
    rect(g, x - 3, y - size + 2, 2, 2, '#527956');
    rect(g, x + 2, y - size + 2, 2, 2, '#527956');
  } else {
    rect(g, x, y - 3, 1, 3, '#725b46');
    rect(g, x - size / 2, y - size + 1, size, size - 2, '#133d3c');
    rect(g, x - size / 2 + 1, y - size - 1, size - 2, size - 2, '#277248');
    rect(g, x - size / 2 + 1, y - size, Math.max(2, size - 3), 2, '#adbf42');
  }
}

const atlasLighting = {
  daylight: {
    tint: '#eddcb80a',
    window: '#76b6ab',
  },
  sunset: { tint: '#ff752126' },
  sundown: {
    cloud: '#ca9c934f',
    haze: '#d7a5913f',
    tint: '#3e406b53',
    window: '#ffcf88',
    stars: 28,
  },
  night: {
    disc: { x: 650, y: 23, size: 10 },
    cloud: '#8fa6bd30',
    haze: '#556e8f40',
    tint: '#0a1c4bbb',
    window: '#ffdc87',
    stars: 64,
  },
};
const skyMarks = [];

function paintAtlasSky(g, preset) {
  if (!preset.stars) return;
  if (preset.disc) g.drawImage(CityLight.moon, preset.disc.x - 10, preset.disc.y - 10);
  for (const [i, mark] of skyMarks.entries()) {
    if (preset.stars && i < preset.stars) {
      const nearDisc =
        preset.disc && Math.hypot(mark.x - preset.disc.x, mark.y - preset.disc.y) < preset.disc.size + 2;
      if (!nearDisc) rect(g, mark.x, mark.y, 1, i % 9 === 0 ? 2 : 1, i % 3 ? '#c1d0d593' : '#f1dda5');
    } else {
      rect(g, mark.x, mark.y, mark.width, i % 4 === 0 ? 2 : 1, i % 3 === 0 ? preset.cloud : preset.haze);
    }
  }
}

function drawDesert() {
  for (let i = 0; i < 75; i++) {
    skyMarks.push({ x: random() * width, y: 7 + random() * 55, width: 4 + Math.floor(random() * 29) });
  }
  ground.imageSmoothingEnabled = false;
  ground.drawImage(paintLandscape(makeCanvas(640, 360), 'horizon'), 0, 0, 640, 173, 0, 0, width, 74);
  rect(ground, 0, 73, width, height - 73, '#dc9654');
  ground.drawImage(art.dunes(), 0, 0);
}

function drawFarm(x, y, w, h, solarFarm = false) {
  poly(
    ground,
    [
      [x, y],
      [x + w, y],
      [x + w - 11, y + h],
      [x - 11, y + h],
    ],
    solarFarm ? '#7c8f68' : '#a9a469',
  );
  for (let row = 3; row < h - 4; row += 6) {
    const start = x - (row * 11) / h;
    if (solarFarm) {
      for (let column = 2; column < w - 10; column += 13) panel(ground, start + column, y + row, 11, 5);
    } else {
      rect(ground, start + 2, y + row, w - 5, 3, row % 4 === 1 ? '#70874f' : '#627e50');
      rect(ground, start + 2, y + row, w - 5, 1, '#b4b96c');
    }
  }
}

function drawCityGround() {
  const edge = [
    [35, 213],
    [73, 175],
    [121, 157],
    [151, 129],
    [226, 103],
    [308, 89],
    [396, 93],
    [475, 96],
    [551, 115],
    [618, 146],
    [646, 169],
    [704, 189],
    [734, 231],
    [724, 287],
    [740, 330],
    [710, 368],
    [669, 389],
    [630, 417],
    [552, 436],
    [464, 450],
    [362, 458],
    [262, 449],
    [177, 429],
    [132, 405],
    [75, 384],
    [48, 350],
    [50, 316],
    [25, 280],
  ];
  poly(
    ground,
    edge.map(([x, y]) => [x + 4, y + 6]),
    '#a88d5e',
  );
  poly(ground, edge, '#62933e');
  oval(ground, 382, 265, 300, 158, '#4a773f');
  oval(ground, 382, 255, 279, 147, '#497649');
  for (let i = 0; i < 1600; i++) {
    const x = 33 + random() * 705;
    const y = 93 + random() * 362;
    const radius = Math.hypot((x - 382) / 340, (y - 269) / 171);
    if (radius < 1)
      rect(
        ground,
        x,
        y,
        1 + Math.floor(random() * 7),
        1,
        choose(['#657f5790', '#a4a87490', '#55785265']),
      );
  }

  drawFarm(77, 208, 60, 33);
  drawFarm(142, 158, 53, 24, true);
  drawFarm(216, 119, 52, 22);
  drawFarm(587, 157, 56, 27);
  drawFarm(666, 220, 49, 35, true);
  drawFarm(631, 337, 66, 31);
  drawFarm(58, 326, 46, 30, true);

  for (const [radius, surface, size] of [
    [292, '#a0a17b', 6],
    [258, '#c1b590', 6],
    [195, '#b7b28a', 8],
    [138, '#d0bf94', 8],
    [95, '#bcb991', 5],
  ]) {
    oval(ground, ...hub, radius, radius * 0.55, '#597658', size + 3);
    oval(ground, ...hub, radius, radius * 0.55, surface, size);
  }
  for (let sector = 0; sector < 12; sector++) {
    const angle = (sector / 12) * fullTurn;
    const points = [polar(angle, 53), polar(angle, sector % 3 === 0 ? 319 : 290)];
    line(ground, points, sector % 3 === 0 ? 10 : 5, '#617b5b');
    line(ground, points, sector % 3 === 0 ? 7 : 3, '#c7bf99');
    if (sector % 3 === 0) line(ground, points, 1, '#e0cfac');
  }

  // Water is kept within the urban footprint by two basins and lined banks.
  line(ground, canal, 34, '#587959');
  line(ground, canal, 26, '#c8be97');
  line(
    ground,
    canal.map(([x, y]) => [x, y + 1]),
    18,
    '#e0c58f',
  );
  line(ground, canal, 15, '#116989');
  line(
    ground,
    canal.map(([x, y]) => [x, y - 2]),
    10,
    '#25bcc0',
  );
  line(
    ground,
    canal.map(([x, y]) => [x, y + 5]),
    2,
    '#75e0ce',
  );

  drawBasin(110, 274, 27, 16);
  drawBasin(651, 267, 23, 14);
  for (let i = 0; i < 3; i++) {
    const x = 650 + i * 11;
    oval(ground, x, 246, 5, 4, '#d0c49b');
    oval(ground, x, 245, 4, 2, '#7fb0a2');
    rect(ground, x - 3, 244, 5, 1, '#e0d1a7');
  }

  // The elevated railway crosses the canal as part of the continuous loop.
  oval(ground, hub[0] + 1, hub[1] + 4, railRadius, railRadius * 0.55, '#354b476e', 11);
  oval(ground, ...hub, railRadius, railRadius * 0.55, '#b8af92', 9);
  oval(ground, ...hub, railRadius, railRadius * 0.55, '#50646a', 5);
  oval(ground, ...hub, railRadius - 2, (railRadius - 2) * 0.55, '#ced2b6', 1);
  oval(ground, ...hub, railRadius + 2, (railRadius + 2) * 0.55, '#e1d7b3', 1);
  for (let i = 0; i < 160; i++) {
    const [x, y] = polar((fullTurn * i) / 160, railRadius);
    rect(ground, x, y, 2, 1, '#8a978c');
  }

  for (const { angle } of stations) {
    const platform = Array.from({ length: 12 }, (_, i) =>
      polar(angle - 0.31 + i * 0.032, railRadius + 9),
    );
    line(ground, platform, 7, '#4e685b');
    line(ground, platform, 5, '#d0bf98');
    line(ground, platform, 1, '#f4d18c');
  }

  for (const x of bridges) {
    const y = canalY(x);
    line(
      ground,
      [
        [x + 3, y - 14],
        [x - 5, y + 16],
      ],
      9,
      '#29484b7d',
    );
    line(
      ground,
      [
        [x, y - 15],
        [x - 8, y + 14],
      ],
      8,
      '#d6c6a0',
    );
    line(
      ground,
      [
        [x + 3, y - 15],
        [x - 5, y + 14],
      ],
      1,
      '#f1dab0',
    );
    line(
      ground,
      [
        [x - 4, y - 15],
        [x - 12, y + 14],
      ],
      1,
      '#6d8275',
    );
  }
  for (const x of [250, 349, 455, 521]) {
    const y = canalY(x);
    rect(ground, x - 6, y + 7, 14, 3, '#ad8d65');
    rect(ground, x, y + 4, 4, 7, '#c8a375');
    rect(ground, x - 6, y + 7, 14, 1, '#ead3a0');
  }

  // Conduits run from the tower's utility court to the industrial wings.
  oval(ground, ...hub, 82, 44, '#4f6860');
  oval(ground, ...hub, 77, 41, '#b8af89');
  oval(ground, ...hub, 74, 40, '#ded1a4', 2);
  for (const [direction, end] of [
    [-1, 287],
    [1, 484],
  ]) {
    for (let i = 0; i < 3; i++) {
      const y = hub[1] - 8 + i * 7;
      const points = [
        [hub[0] + direction * 24, y],
        [hub[0] + direction * 48, y],
        [hub[0] + direction * 57, y + 5],
        [end, y + 5],
      ];
      line(ground, points, 3, '#4e685e');
      line(ground, points, 1, i === 1 ? '#a4d3b3' : '#e5ca87');
    }
  }
  oval(ground, ...hub, 46, 26, '#466963');
  oval(ground, ...hub, 45, 25, '#ddc990', 2);
  oval(ground, ...hub, 36, 20, '#35585a', 2);
  oval(ground, ...hub, 32, 16, '#6d9691', 1);
  for (const [x, y] of [
    [320, 218],
    [331, 255],
    [431, 217],
    [425, 258],
  ]) {
    panel(ground, x, y, 15, 7);
  }
  for (const [x, y] of [
    [349, 252],
    [354, 260],
    [417, 252],
    [412, 260],
  ]) {
    oval(ground, x, y + 2, 5, 3, '#577971');
    oval(ground, x, y, 5, 3, '#c2c7a6');
    oval(ground, x, y, 3, 1, '#7ea7a0');
  }

  for (let x = 124; x <= 631; x += 8) {
    const y = canalY(x);
    if (Math.abs(urbanRadius(x, y) - railRadius) < 11) continue;
    if (bridges.some((bridge) => Math.abs(bridge - x) < 13)) continue;
    tree(ground, x, y - 13, 6, true);
    if (x % 3 === 0) {
      tree(ground, x + 1, y + 16, 5, true);
    } else {
      rect(ground, x, y + 11, 1, 4, '#3f5b50');
      rect(ground, x - 1, y + 10, 3, 1, '#ffe09c');
    }
  }
}

function acrossCanal(x, y) {
  return x >= canal[0][0] && x <= canal.at(-1)[0] && y > canalY(x);
}

function buildPowerAndBusinessCore() {
  for (const [x, y, w, depth, tall] of [
    [287, 224, 29, 11, 12],
    [294, 245, 24, 10, 15],
    [316, 258, 22, 10, 10],
    [466, 221, 26, 10, 11],
    [482, 242, 25, 12, 14],
    [455, 261, 24, 11, 12],
  ]) {
    buildings.push({ x, y, w, depth, tall, form: 'factory', palette: 6 });
  }
  for (const [radius, count] of [
    [104, 22],
    [127, 28],
  ]) {
    for (let i = 0; i < count; i++) {
      const angle = (fullTurn * (i + 0.45)) / count;
      if (Math.abs(Math.sin(angle)) < 0.42 || Math.abs(Math.cos(angle)) < 0.13) continue;
      const [x, y] = polar(angle, radius);
      const north = y < hub[1];
      const w = 12 + Math.floor(random() * 8);
      const depth = 6 + Math.floor(random() * 4);
      const tall = (north ? 33 : 20) + Math.floor(random() * (north ? 33 : 15));
      if (
        buildings.some(
          (block) => Math.abs(block.x - x) < (block.w + w) * 0.44 && Math.abs(block.y - y) < 9,
        )
      )
        continue;
      buildings.push({ x, y, w, depth, tall, form: 'glass', palette: i % 4 === 0 ? 6 : 3 + (i % 3) });
    }
  }
}

function buildApartmentDistricts() {
  const rings = [
    { radius: 151, count: 48, base: 23, range: 24 },
    { radius: 176, count: 57, base: 19, range: 24 },
    { radius: 210, count: 68, base: 16, range: 24 },
    { radius: 225, count: 76, base: 14, range: 18 },
    { radius: 270, count: 86, base: 13, range: 16 },
    { radius: 283, count: 88, base: 11, range: 15 },
    { radius: 307, count: 92, base: 10, range: 13 },
    { radius: 323, count: 96, base: 9, range: 12 },
  ];
  const reserves = [
    [105, 224, 39, 20],
    [168, 170, 34, 17],
    [241, 130, 32, 15],
    [612, 170, 34, 16],
    [689, 236, 27, 21],
    [663, 352, 36, 21],
    [80, 340, 26, 19],
    [111, 274, 33, 23],
    [651, 267, 32, 26],
  ];
  for (const [ringIndex, ring] of rings.entries()) {
    for (let i = 0; i < ring.count; i++) {
      const offset = ringIndex % 2 ? 0.72 : 0.34;
      const angle = (fullTurn * (i + offset)) / ring.count;
      if (Math.abs(Math.sin(angle * 6)) < 0.13) continue;
      const [x, y] = polar(angle, ring.radius + (random() - 0.5) * 7);
      const canalMargin = 15 + Math.abs(x - 384) / 270;
      if (y < 102 || acrossCanal(x, y) || (x >= 97 && x <= 670 && Math.abs(y - canalY(x)) < canalMargin))
        continue;
      if (y > 293 && (x < 111 || x > 652)) continue;
      if (reserves.some(([cx, cy, dx, dy]) => Math.abs(cx - x) < dx && Math.abs(cy - y) < dy)) continue;
      const w = (ringIndex < 3 ? 12 : 9) + Math.floor(random() * 7);
      const depth = 5 + Math.floor(random() * 4);
      const tall = ring.base + Math.floor(random() * ring.range);
      if (
        buildings.some(
          (block) =>
            Math.abs(block.x - x) < (block.w + w) * 0.43 &&
            Math.abs(block.y - y) < (block.depth + depth) * 0.42,
        )
      )
        continue;
      const form = w > 12 && i % 5 !== 0 ? 'terraced' : 'courtyard';
      const palette = (i + ringIndex * 3 + Math.floor(angle * 2)) % materials.length;
      buildings.push({ x, y, w, depth, tall, form, palette });
    }
  }

  // Low apartment blocks on the city side preserve a view of the canal.
  for (let x = 174; x <= 600; x += 16) {
    const y = canalY(x) - 19 - (x % 3) * 2;
    if (bridges.some((bridge) => Math.abs(bridge - x) < 8)) continue;
    if (Math.abs(urbanRadius(x, y) - railRadius) < 9) continue;
    if (buildings.some((block) => Math.abs(block.x - x) < 14 && Math.abs(block.y - y) < 7)) continue;
    const palette = Math.floor(x / 16) % materials.length;
    buildings.push({ x, y, w: 14, depth: 6, tall: 12 + (x % 9), form: 'terraced', palette });
  }
}

function populateCity() {
  buildPowerAndBusinessCore();
  buildApartmentDistricts();

  for (let i = 0; i < 1550; i++) {
    const x = 33 + random() * 700;
    const y = 100 + random() * 350;
    const radius = urbanRadius(x, y);
    if (radius < 82 || radius > 340 || Math.abs(radius - railRadius) < 8) continue;
    if (x > 91 && x < 677 && Math.abs(y - canalY(x)) < 22) continue;
    if (
      Math.abs(radius - 195) < 6 ||
      Math.abs(radius - 138) < 6 ||
      Math.abs(radius - 258) < 5 ||
      Math.abs(radius - 292) < 5
    )
      continue;
    const angle = Math.atan2((y - hub[1]) / 0.55, x - hub[0]);
    if (Math.abs(Math.sin(angle * 6)) < 0.1) continue;
    if (
      buildings.some(
        (block) => Math.abs(block.x - x) < block.w * 0.58 + 3 && Math.abs(block.y - y) < block.depth + 4,
      )
    )
      continue;
    if (
      [
        [103, 226],
        [164, 170],
        [240, 129],
        [613, 169],
        [686, 234],
        [660, 350],
        [78, 340],
      ].some(([cx, cy]) => Math.abs(cx - x) < 25 && Math.abs(cy - y) < 12)
    )
      continue;
    tree(ground, x, y, 4 + Math.floor(random() * 5), i % 9 === 0);
  }
}

function drawBuildingShadows() {
  for (const block of buildings) {
    const { x, y, w, tall, depth } = block;
    oval(ground, x, y, w * 0.67, depth * 0.88, '#475e42');
    poly(
      ground,
      [
        [x - w / 2, y],
        [x + w / 2, y - depth],
        [x + w / 2 + tall * 0.53, y - depth + tall * 0.17],
        [x - w / 2 + tall * 0.53, y + tall * 0.17],
      ],
      '#152b4188',
    );
  }
}

const materials = [
  { wall: '#d77348', side: '#72574e', glass: '#544f57', trim: '#f5d6ab', roof: '#9da574' },
  { wall: '#fab56b', side: '#557d70', glass: '#3e6968', trim: '#ebe4bd', roof: '#8fa96e' },
  { wall: '#eb9847', side: '#9e5633', glass: '#596367', trim: '#f5deaa', roof: '#aeba78' },
  { wall: '#448d91', side: '#435f76', glass: '#304c66', trim: '#e5ddd1', roof: '#92a77d' },
  { wall: '#e7b46b', side: '#8c4f39', glass: '#5d546b', trim: '#ead7bf', roof: '#a3b780' },
  { wall: '#55a790', side: '#436f6d', glass: '#355f66', trim: '#d7e5bb', roof: '#9cb47b' },
  { wall: '#ffce87', side: '#af6542', glass: '#537271', trim: '#f4e3ba', roof: '#adc182' },
  { wall: '#df9056', side: '#895f5c', glass: '#66566a', trim: '#ffe0b9', roof: '#9dba7f' },
];

function planter(g, x, y, w, variant, trail = 0) {
  rect(g, x, y, w, 2, '#705d43');
  rect(g, x, y - 2, w, 2, '#175c40');
  for (let stem = 0; stem < w; stem += 3) {
    const canopy = (stem + variant) % 4;
    rect(
      g,
      x + stem,
      y - 2 - canopy,
      Math.min(3, w - stem),
      2 + canopy,
      canopy > 1 ? '#398046' : '#85ad39',
    );
    rect(g, x + stem, y - 2 - canopy, 1, 1, '#e0db57');
    if ((stem + variant) % 5 < 2) {
      rect(g, x + stem + 1, y - 2 - canopy, 1, 1, variant % 2 ? '#eea6a7' : '#ffd384');
    }
  }
  if (trail) {
    const vine = x + (variant % w);
    rect(g, vine, y + 1, 1, trail, '#4d814e');
    for (let row = 1; row < trail; row += 2) {
      rect(g, vine - (row % 4 === 1 ? 1 : 0), y + row, 2, 1, '#9abc6a');
    }
  }
}

function drawVillaRoof(g, x, top, w, depth, material, palette) {
  const ridge = [Math.round(x + w * 0.5), top - 4];
  const peak = [ridge[0] + depth, ridge[1] - depth];
  const tile = ['#b84728', '#247a7d', '#ce572b', '#325f71'][palette % 4];
  poly(g, [ridge, peak, [x + w + depth + 1, top - depth], [x + w + 1, top]], tile);
  poly(g, [[x - 1, top], ridge, [x + w + 1, top]], material.wall);
  line(g, [[x - 1, top], ridge, [x + w + 1, top]], 1, material.trim);
  rect(g, ridge[0], top - 2, 1, 1, material.glass);
  rect(g, x + Math.round(w * 0.5) + depth + 1, top - depth - 3, 2, 4, '#a18267');
}

function drawFactoryRoof(g, x, top, w, depth, lit) {
  const bayWidth = Math.floor((w - 2) / 3);
  for (let bay = 0; bay < 3; bay++) {
    const start = x + 1 + bay * bayWidth;
    poly(
      g,
      [
        [start, top - 1],
        [start + bayWidth - 2, top - 5],
        [start + bayWidth + depth - 2, top - depth - 5],
        [start + depth, top - depth - 1],
      ],
      '#78999c',
    );
    poly(
      g,
      [
        [start + bayWidth - 2, top - 5],
        [start + bayWidth + depth - 2, top - depth - 5],
        [start + bayWidth + depth, top - depth - 1],
        [start + bayWidth, top - 1],
      ],
      '#486c78',
    );
    line(
      g,
      [
        [start, top - 1],
        [start + bayWidth - 2, top - 5],
      ],
      1,
      '#e1d7ad',
    );
  }
  const stackX = x + w + depth - 5;
  rect(g, stackX, top - depth - 10, 4, 9, '#75867f');
  rect(g, stackX, top - depth - 10, 2, 9, '#c2c2a1');
  rect(g, stackX - 1, top - depth - 11, 6, 2, '#4b6964');
  rect(g, x + 2, top + 5, w - 4, 3, '#4b716e');
  for (let position = 4; position < w - 2; position += 4) {
    rect(g, x + position, top + 5, 1, 2, '#e0cf97');
  }
  planter(g, x + 1, top - 1, Math.min(7, w - 2), lit, 3);
}

function tier(g, x, bottom, w, tall, depth, material, glass, lit) {
  const top = bottom - tall;
  rect(g, x, top, w, tall, material.wall);
  poly(
    g,
    [
      [x + w, top],
      [x + w + depth, top - depth],
      [x + w + depth, bottom - depth],
      [x + w, bottom],
    ],
    material.side,
  );
  poly(
    g,
    [
      [x, top],
      [x + depth, top - depth],
      [x + w + depth, top - depth],
      [x + w, top],
    ],
    material.roof,
  );

  const columns = Math.max(2, Math.floor((w - 3) / 4));
  const spacing = (w - 3) / columns;
  for (let row = top + 3; row < bottom - 2; row += 5) {
    if (glass) rect(g, x + 1, row, w - 2, 3, material.glass);
    for (let col = 0; col < columns; col++) {
      const glow = (row + col * 3 + lit) % 8 < 3;
      rect(g, x + 2 + col * spacing, row, glass ? 1 : 2, 2, glow ? '#ffdda3' : material.glass);
    }
    for (let off = 2; off < depth; off += 3) {
      rect(g, x + w + off, row - off, 1, 2, (row + off + lit) % 7 < 2 ? '#c4cdaa' : '#406560');
    }
  }
  rect(g, x, top, 1, tall, material.trim);
  if (tall > 14)
    for (let y = top + 6; y < bottom - 2; y += 10) {
      rect(g, x - 1, y, w + 1, 1, '#ffda88');
      rect(g, x, y + 1, w, 1, '#783c36');
    }
  rect(g, x - 1, top, w + 2, 1, material.trim);
  line(
    g,
    [
      [x + w + 1, top],
      [x + w + depth, top - depth],
    ],
    1,
    '#a0b294',
  );
  return top;
}

function drawBlock(block) {
  const { x, y, w, depth, tall, form, palette } = block;
  const material = materials[palette];
  const sprite = makeCanvas(w + depth + 12, tall + depth + 25);
  const g = sprite.getContext('2d');
  const left = 5;
  const base = tall + depth + 14;
  const lit = Math.round(x + y);
  let top;
  let roofWidth = w;
  let roofLeft = left;

  if (form === 'terraced') {
    const lower = Math.max(6, Math.floor(tall * 0.42));
    const terrace = tier(g, left, base, w, lower, depth, material, false, lit);
    roofLeft = left + 3;
    roofWidth = w - 5;
    top = tier(g, roofLeft, terrace - 1, roofWidth, tall - lower, depth - 1, material, false, lit);
    planter(g, left + 1, terrace - 1, w - 1, lit, Math.min(lower - 2, 5 + (lit % 5)));
    if (w >= 18) tree(g, left + w - 3, terrace - 2, 5 + (palette % 2));
  } else {
    top = tier(g, left, base, w, tall, depth, material, form === 'glass', lit);
    if (form === 'glass') {
      rect(g, left + 2, top + 2, 1, tall - 3, material.trim);
      rect(g, left + w - 3, top + 2, 1, tall - 3, material.trim);
    }
  }

  if (form === 'villa') {
    drawVillaRoof(g, left, top, w, depth, material, palette);
    planter(g, left + 1, top + 5, 4, lit);
  } else if (form === 'factory') {
    drawFactoryRoof(g, left, top, w, depth, lit);
  } else {
    const gardenWidth = Math.max(5, Math.floor(roofWidth * 0.4));
    const panelWidth = Math.max(5, roofWidth - gardenWidth - 1);
    planter(g, roofLeft + 1, top - 1, gardenWidth, lit, Math.min(tall - 2, 4 + (lit % 5)));
    if (form !== 'courtyard' || palette % 2 === 0) {
      panel(g, roofLeft + depth + gardenWidth - 1, top - depth + 1, panelWidth, 4);
    }
    if (form === 'courtyard' || w >= 19) {
      tree(
        g,
        roofLeft + gardenWidth + 2,
        top - 1,
        5 + (palette % 2),
        form === 'courtyard' && palette % 3 === 0,
      );
    }
  }

  if (tall > 25) {
    for (let floor = top + 10; floor < base - 7; floor += 12) {
      const setback = floor % 3 === 0 ? 1 : 2;
      planter(g, left + w - 6, floor + setback, 6, lit + floor, 4 + (palette % 3));
      if (w > 17 && floor % 2 === 0) planter(g, left + 1, floor + setback, 4, lit + floor + 1, 3);
    }
  }
  if (form === 'glass' && tall > 36 && palette % 2 === 0) {
    rect(g, roofLeft + depth + 3, top - depth - 4, 1, 5, '#d3cca4');
  }
  return { y, image: sprite, x: Math.round(x - w / 2 - left), top: Math.round(y - base) };
}

function drawTower() {
  const image = makeCanvas(150, 235);
  const g = image.getContext('2d');
  const tower = paintLandscape(document.createElement('canvas'), 'atlas');
  g.drawImage(tower, 245, 30, 150, 235, 0, 0, 150, 235);
  return { image, beacon: true, x: 309, top: 21, y: 244 };
}

function buildVillaDistrict() {
  const lanes = [
    { from: 133, to: 634, offset: 45 },
    { from: 145, to: 618, offset: 67 },
    { from: 167, to: 590, offset: 88 },
    { from: 219, to: 549, offset: 110 },
    { from: 292, to: 477, offset: 117 },
  ];
  for (const [row, lane] of lanes.entries()) {
    const path = [];
    for (let x = lane.from; x <= lane.to; x += 10) {
      const y = canalY(x) + lane.offset - Math.abs(x - 384) * 0.055 + (row === 4 ? 4 : 0);
      if (y > 447) continue;
      path.push([x, y + 5]);
    }
    line(ground, path, 6, '#526f55');
    line(ground, path, 3, '#b7af88');
    for (let x = lane.from + 8 + (row % 2) * 6; x <= lane.to - 7; x += 18) {
      const y = canalY(x) + lane.offset - Math.abs(x - 384) * 0.055 + (row === 4 ? 4 : 0);
      if (y > 447 || Math.abs(urbanRadius(x, y) - railRadius) < 12) continue;
      if (bridges.some((bridge) => Math.abs(bridge - x) < 8)) continue;
      if (buildings.some((block) => Math.abs(block.x - x) < 12 && Math.abs(block.y - y) < 9)) continue;
      rect(ground, x - 8, y - 6, 16, 10, '#c5c194');
      rect(ground, x - 7, y - 5, 14, 8, '#74995d');
      rect(ground, x - 5, y + 2, 8, 1, '#e0cf9d');
      if (Math.round(x) % 4 < 2) rect(ground, x + 3, y - 4, 3, 4, '#73aea0');
      tree(ground, x - 7, y - 1, 5, row % 2 === 0);
      const palette = (row + Math.floor(x / 14)) % materials.length;
      buildings.push({
        x,
        y,
        w: 9 + Math.floor(random() * 4),
        depth: 4,
        tall: 6 + Math.floor(random() * 5),
        form: 'villa',
        palette,
      });
    }
  }
}

function infrastructure() {
  for (const [x, y, w, depth, tall] of [
    [98, 251, 20, 8, 8],
    [123, 257, 18, 8, 12],
    [641, 251, 17, 7, 9],
    [674, 262, 21, 7, 12],
    [198, 340, 20, 8, 12],
    [564, 320, 21, 8, 13],
  ])
    buildings.push({ x, y, w, depth, tall, form: 'glass', palette: 1 });
  poly(
    ground,
    [
      [354, 239],
      [405, 224],
      [495, 252],
      [450, 269],
    ],
    '#263e4249',
  );
}

function drawBasin(x, y, rx, ry) {
  oval(ground, x, y, rx + 5, ry + 5, '#4d6e58');
  oval(ground, x, y, rx + 2, ry + 2, '#d2c49a');
  oval(ground, x, y, rx, ry, '#1f596c');
  oval(ground, x, y - 2, rx - 2, ry - 3, '#22aebb');
  oval(ground, x, y + 1, rx - 4, ry - 4, '#89edd1', 1);
}

const art = createAtlasArt();
drawDesert();
drawCityGround();
ground.drawImage(art.lagoon(), 0, 0);
ground.drawImage(art.promenade(), 0, 0);
populateCity();
buildVillaDistrict();
infrastructure();
// Keep the hall's approach clear of the apartment rows in front of it.
for (let i = buildings.length - 1; i >= 0; i--) {
  const { x, y, tall } = buildings[i];
  if (Math.abs(x - 584) < 40 && y >= 175 && y - tall < 189 && y < 210) buildings.splice(i, 1);
}
ground.drawImage(art.terraces(), 0, 0);
drawBasin(683, 268, 34, 18);
// Open the inner bank so the marina shares water with the ferry basin.
rect(ground, 641, 262, 25, 10, '#22aebb');
rect(ground, 641, 271, 25, 1, '#89edd1');
drawBuildingShadows();

const skyline = buildings.map(drawBlock);
skyline.push(drawTower(), art.court());
const foreground = art.foreground();
for (const [x, y, kind] of [
  [584, 183, 'city-hall'],
  [114, 260, 'garden'],
  [622, 264, 'market'],
  [239, 184, 'high'],
  [522, 177, 'high'],
  [185, 244, 'low'],
  [558, 240, 'low'],
  [307, 307, 'low'],
  [458, 305, 'low'],
  [684, 284, 'marina'],
]) {
  skyline.push(art.landmark(x, y, kind));
}
skyline.sort((a, b) => a.y - b.y);
for (let i = 0; i < 560; i++) {
  const a = random() * fullTurn;
  const x = 382 + Math.cos(a) * (324 + random() * 17),
    y = 270 + Math.sin(a) * (166 + random() * 11);
  if (y < 240 || (x < 154 && y > 314) || (x > 617 && y > 305)) continue;
  tree(ground, x, y, 4 + Math.floor(random() * 7), i % 4 === 0);
}
for (let i = 0; i < 96; i++) {
  marks.push({
    distance: random() * canalLength,
    shift: random() * 9 - 4.5,
    width: 1 + Math.floor(random() * 4),
    phase: random() * fullTurn,
  });
}

function drawWater(time) {
  for (const mark of marks) {
    const distance = (mark.distance + time * 0.8) % canalLength;
    const [x, y] = alongCanal(distance);
    if (bridges.some((bridge) => Math.abs(bridge - x) < 9)) continue;
    if (Math.abs(urbanRadius(x, y) - railRadius) < 9) continue;
    if (Math.sin(time * 1.1 + mark.phase) > -0.22)
      rect(ctx, x, y + mark.shift, mark.width, 1, '#b9cead7c');
  }
}

function drawFerry(g, x, y, angle, large) {
  const size = large ? 17 : 11;
  g.save();
  const bridge = bridges.find((deck) => Math.abs(deck - x) < size + 8);
  if (bridge !== undefined) {
    const bank = canalY(bridge);
    g.beginPath();
    // Keep the cutout local to the ferry, its wake and the bridge deck.
    g.rect(x - 40, y - 32, 80, 64);
    g.moveTo(bridge - 4, bank - 16);
    g.lineTo(bridge + 4, bank - 16);
    g.lineTo(bridge - 4, bank + 15);
    g.lineTo(bridge - 12, bank + 15);
    g.closePath();
    g.clip('evenodd');
  }
  g.translate(Math.round(x), Math.round(y));
  g.rotate(angle);
  rect(g, -size, 0, size / 2, 1, '#b5cda9a0');
  rect(g, -size - 3, 2, size / 2, 1, '#7da79d');
  poly(
    g,
    [
      [-size / 2, -2],
      [size / 2, -2],
      [size / 2 + 2, 0],
      [size / 2, 3],
      [-size / 2, 3],
    ],
    large ? '#d38c71' : '#e5c984',
  );
  rect(g, -size / 2 + 2, -3, size - 3, 4, '#e6d9af');
  panel(g, -size / 2 + 3, -4, size - 5, 4);
  g.restore();
}

function trainPosition(time) {
  // The last stop has a longer layover during night service.
  let remaining = trainCycle(time);
  for (const [i, station] of stations.entries()) {
    if (remaining < station.wait) return station.angle;
    remaining -= station.wait;
    if (remaining < station.travel) {
      const nextAngle = stations[i + 1]?.angle ?? stations[0].angle + fullTurn;
      const progress = remaining / station.travel;
      const ramp = 0.16;
      // Integrate a steady cruise speed with linear acceleration and braking.
      const rampDistance = (step) => (step * step) / (2 * ramp * (1 - ramp));
      let distance = (progress - ramp / 2) / (1 - ramp);
      if (progress < ramp) distance = rampDistance(progress);
      if (progress > 1 - ramp) distance = 1 - rampDistance(1 - progress);
      return station.angle + (nextAngle - station.angle) * distance;
    }
    remaining -= station.travel;
  }
  return stations[0].angle;
}

function drawTrain(g, x, y, angle, compression, car) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.rotate(angle);
  g.scale(compression, 1);
  rect(g, -9, -3, 18, 7, '#324b4c');
  rect(g, -8, -4, 16, 5, '#f1dda8');
  rect(g, -8, 1, 16, 2, '#3c8977');
  for (let i = -6; i <= 5; i += 4) rect(g, i, -1, 2, 2, '#496976');
  if (car === 0) rect(g, 7, -1, 2, 1, '#fff3bb');
  if (car === 1 || car === 2) {
    g.font = 'bold 4px monospace';
    g.textAlign = 'center';
    g.fillStyle = '#294854';
    g.fillText(railMonogram, 0, 1, 12);
  }
  g.restore();
}

function drawPeople(time) {
  for (let i = 0; i < 26; i++) {
    if (CityLight.isNight && i % 4 >= 2) continue;
    const distance = 48 + ((i * 19 + ((time * (i % 2 ? 3 : -2)) % 474) + 474) % 474);
    const [x, y] = alongCanal(distance);
    const side = i % 2 ? -1 : 1;
    if (Math.abs(urbanRadius(x, y + side * 11) - railRadius) < 6) continue;
    const step = Math.floor(time * 4 + i) % 2;
    const px = Math.round(x),
      feet = Math.round(y) + side * 11 + 2;
    rect(ctx, px + step, feet, 1, 1, '#242334');
    rect(ctx, px, feet - 2, 2, 2, ['#ffca65', '#50c1ab', '#ef7354', '#fff2c4'][i % 4]);
    rect(ctx, px, feet - 4, 2, 2, '#472c32');
    rect(ctx, px + (i % 2), feet - 3, 1, 1, '#ffb67e');
  }
}

const turbines = [
  // West Gardens dunes.
  [17, 156, 13, 0.8],
  [57, 128, 14, 0],
  [89, 128, 12, 2],
  // The eastern field follows the dunes outside the city edge.
  [684, 94, 9, 0.3],
  [671, 108, 10, 1.7],
  [701, 116, 11, 0.5],
  [731, 120, 10, 1.4],
  [754, 119, 10, 1.1],
  [683, 126, 12, 1],
  [745, 148, 13, 1.9],
  [718, 160, 15, 3],
  [746, 188, 15, 1.2],
  [752, 219, 15, 0.2],
];

function animateTurbines(time) {
  const dark = atlasLighting[CityLight.mode].stars;
  const cream = dark ? '#b7b298' : '#f0e2ba';
  const shade = dark ? '#555b64' : '#9d7966';
  for (const [x, y, size, offset] of turbines) {
    oval(ctx, x + 2, y, 4, 2, shade);
    rect(ctx, x, y - size, 1, size, cream);
    rect(ctx, x + 1, y - size, 1, size, shade);
    for (let blade = 0; blade < 3; blade++) {
      const angle = time * 1.3 + offset + (blade * fullTurn) / 3;
      const points = [
        [x, y - size],
        [x + Math.cos(angle) * size * 0.72, y - size + Math.sin(angle) * size * 0.72],
      ];
      line(ctx, points, 2, shade);
      line(ctx, points, 1, cream);
    }
    rect(ctx, x, y - size, 2, 2, cream);
  }
}

let litGround, litForeground, atmosphere;
let skylineBatches;

// Batch geometry never changes with the light mode, so reuse the canvases.
const batchCanvases = [];

function batchSkyline(items) {
  const batches = [];
  let start = 0;
  const batchSize = 16;
  for (const [index, item] of items.entries()) {
    // The moving courtyard sits immediately after its own sprite in depth order.
    if (index - start + 1 < batchSize && !item.court && index < items.length - 1) continue;
    const sprites = items.slice(start, index + 1);
    const x = Math.min(...sprites.map((sprite) => sprite.x));
    const top = Math.min(...sprites.map((sprite) => sprite.top));
    const right = Math.max(...sprites.map((sprite) => sprite.x + sprite.image.width));
    const bottom = Math.max(...sprites.map((sprite) => sprite.top + sprite.image.height));
    let image = batchCanvases[batches.length];
    if (!image || image.width !== right - x || image.height !== bottom - top) {
      image = batchCanvases[batches.length] = makeCanvas(right - x, bottom - top);
    }
    const g = image.getContext('2d');
    g.clearRect(0, 0, image.width, image.height);
    for (const sprite of sprites) g.drawImage(sprite.image, sprite.x - x, sprite.top - top);
    batches.push({ sprites, image, x, top, y: item.y, court: item.court });
    start = index + 1;
  }
  return batches;
}

function drawSkyline(actors, time, dark) {
  actors.sort((a, b) => a.y - b.y);
  let next = 0;
  for (const batch of skylineBatches) {
    while (next < actors.length && actors[next].y < batch.sprites[0].y) actors[next++].paint();
    if (next === actors.length || actors[next].y >= batch.y) {
      ctx.drawImage(batch.image, batch.x, batch.top);
    } else {
      // Only a batch crossed by an actor needs its sprites drawn individually.
      for (const sprite of batch.sprites) {
        while (next < actors.length && actors[next].y < sprite.y) actors[next++].paint();
        ctx.drawImage(sprite.image, sprite.x, sprite.top);
      }
    }
    if (batch.court) art.courtyardMotion(time, dark);
  }
  while (next < actors.length) actors[next++].paint();
}

function relight() {
  const preset = atlasLighting[CityLight.mode];
  // Relight reruns on every light change, so reuse the fixed-size layers instead of
  // leaking a wasm surface per canvas; the clear keeps reused pixels from lingering.
  litGround ??= makeCanvas(width, height);
  const landscape = litGround.getContext('2d');
  landscape.clearRect(0, 0, width, height);
  landscape.drawImage(tintedCanvas(groundCanvas, preset.tint), 0, 0);
  paintAtlasSky(landscape, preset);
  if (preset.stars) {
    art.illuminate(landscape);
    for (let x = 132; x < 640; x += 16) {
      if (bridges.some((bridge) => Math.abs(bridge - x) < 10)) continue;
      const y = canalY(x) + 10;
      oval(landscape, x, y + 1, 4, 2, '#efbc6c58');
      rect(landscape, x, y, 1, 1, '#ffe4aa');
    }
  }
  litForeground = tintedCanvas(foreground, preset.tint);

  atmosphere ??= makeCanvas(width, height);
  const haze = atmosphere.getContext('2d');
  haze.clearRect(0, 0, width, height);
  if (preset.stars) art.nightGlow(haze);
  const gradient = haze.createLinearGradient(0, 0, 0, 260);
  const tone = { daylight: '#ffdb9c', sunset: '#ff7540', sundown: '#cf6792', night: '#254db0' }[
    CityLight.mode
  ];
  gradient.addColorStop(0, tone + '00');
  gradient.addColorStop(0.35, tone + (CityLight.mode === 'sunset' ? '60' : '30'));
  gradient.addColorStop(1, tone + '00');
  rect(haze, 0, 0, width, 260, gradient);
  const litSprites = skyline.map((item) => ({
    ...item,
    image: tintedCanvas(
      item.image,
      item.beacon && preset.stars ? '#96482333' : item.court && preset.stars ? '#18295177' : preset.tint,
      preset.window,
    ),
  }));
  skylineBatches = batchSkyline(litSprites);
}

// Tinted copies are pure functions of (source, tint), so relight can reuse them.
const tintCache = new WeakMap();

function tintedCanvas(source, tint, windowColor) {
  if (!tint) return source;
  const key = tint + (windowColor || '');
  let byTint = tintCache.get(source);
  if (!byTint) tintCache.set(source, (byTint = new Map()));
  const cached = byTint.get(key);
  if (cached) return cached;
  const result = makeCanvas(source.width, source.height);
  const g = result.getContext('2d');
  g.drawImage(source, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  rect(g, 0, 0, source.width, source.height, tint);

  if (windowColor) {
    const pixels = source.getContext('2d').getImageData(0, 0, source.width, source.height).data;
    g.fillStyle = windowColor;
    for (let i = 0; i < pixels.length; i += 4) {
      // Restore the deliberately lit panes above the ambient tint.
      if (pixels[i] !== 255 || pixels[i + 1] !== 221 || pixels[i + 2] !== 163 || pixels[i + 3] !== 255)
        continue;
      const pixel = i / 4;
      const x = pixel % source.width,
        y = Math.floor(pixel / source.width);
      g.fillRect(x, y, 1, 1);
      if (windowColor !== '#76b6ab') {
        g.fillStyle = '#ffae3c22';
        g.fillRect(x - 1, y - 1, 3, 3);
        g.fillStyle = windowColor;
      }
    }
  }
  byTint.set(key, result);
  return result;
}

function draw(time) {
  ctx.drawImage(litGround, 0, 0);
  drawWater(time);
  animateTurbines(time);
  drawPeople(time);

  const actors = [];
  // Ferries slow and turn at the basins instead of resetting mid-canal.
  for (const { phase, large } of [
    { phase: 0.96 + time * 0.035, large: false },
    { phase: 4.12 + time * 0.023, large: true },
  ]) {
    if (CityLight.isNight && !large) continue;
    const progress = (1 - Math.cos(phase)) / 2;
    const direction = Math.tanh(9 * Math.sin(phase));
    const [x, y, slope] = alongCanal(10 + progress * (canalLength - 20));
    const lane = -2 * direction;
    const facing = ((1 - direction) * Math.PI) / 2;
    if (Math.abs(urbanRadius(x, y + lane) - railRadius) < 6) continue;
    actors.push({ y: y + lane, paint: () => drawFerry(ctx, x, y + lane, slope + facing, large) });
  }
  const leadAngle = trainPosition(time);
  for (let car = 0; car < 4; car++) {
    const angle = leadAngle - car * 0.082;
    const [x, y] = polar(angle, railRadius);
    const dx = -Math.sin(angle);
    const dy = 0.55 * Math.cos(angle);
    const tangent = Math.atan2(dy, dx);
    const compression = Math.hypot(dx, dy);
    actors.push({ y, paint: () => drawTrain(ctx, x, y, tangent, compression, car) });
  }

  const dark = atlasLighting[CityLight.mode].stars;
  drawSkyline(actors, time, dark);
  ctx.drawImage(atmosphere, 0, 0);
  paintSun(ctx, 384, 57, 0.8, time);
  art.animate(time, dark);
  ctx.drawImage(litForeground, 0, 0);
}

const motion = createCityMotion(draw);
function redrawLighting() {
  relight();
  draw(motion.time);
}
document.addEventListener('city-light-change', redrawLighting);
document.addEventListener('city-moon-change', () => {
  if (CityLight.mode === 'night') redrawLighting();
});
redrawLighting();
const { x: moonX, y: moonY } = atlasLighting.night.disc;
CityLight.addMoonButton(canvas, moonX, moonY, () => Boolean(atlasLighting[CityLight.mode].disc));
