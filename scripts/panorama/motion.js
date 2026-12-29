(() => {
  const canvas = document.querySelector('canvas'),
    g = canvas.getContext('2d');
  const district = document.body.dataset.district;
  const { scene, front, windows, falls, rail, mills, mayor } = paintLandscape(
    document.createElement('canvas'),
    district,
  );
  const paintBox = (ctx, x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const box = (x, y, w, h, c) => paintBox(g, x, y, w, h, c);
  const glow = (x, y, r, c) => paintRadialGlow(g, x, y, r, c);
  const darkMode = () => ['night', 'sundown'].includes(CityLight.mode);
  const bank = district === 'south-bank',
    canal = district === 'canal-quarter',
    marina = district === 'east-marina',
    highGardens = district === 'high-gardens-a3',
    office = district === 'mayors-office';
  const moonX = office ? 127 : 472;
  const moonY = office ? 88 : 39;
  const moonRadius = CityLight.moon.width / 2;
  const trainSpeed = 32;
  const trainStart = 820, cars = 5, carWidth = 41;
  const trainCycle = bank && createTrainCycle(
    (trainStart + cars * carWidth) / trainSpeed, 1344 / trainSpeed, 466 / trainSpeed,
  );
  let roofLights, hallLights, mayorPortrait;

  function paintStreetLights(ctx) {
    if (highGardens) {
      paintRadialGlow(ctx, 352, 87, 24, '#ff962e99');
      gardenStar(ctx, '#ffe893');
      const roof = trees.getContext('2d');
      for (const x of [279, 302, 325]) {
        paintRadialGlow(roof, x, 76, 15, '#ffb33377');
        paintBox(roof, x - 1, 76, 2, 2, '#fff0a1');
      }
      for (let y = 114; y < 360; y += 34) {
        for (const x of [338, 365]) {
          paintRadialGlow(ctx, x, y, 7, '#ffad43ab');
          paintBox(ctx, x - 1, y - 1, 3, 2, '#fff0a1');
        }
      }
      return;
    }
    if (marina) {
      for (const x of [148, 312, 473]) {
        paintRadialGlow(ctx, x + 1, 207, 11, '#ffb34e88');
        paintBox(ctx, x - 1, 206, 4, 3, '#ffe8aa');
      }
      return;
    }
    for (let x = 14; x < 640; x += 26) {
      const y = bank || canal ? 257 : district === 'heart' ? 262 : 248;
      if (district === 'city-hall' && Math.abs(x - 320) < 100) continue;
      paintRadialGlow(ctx, x, y, 10, '#ffa33c88');
      paintBox(ctx, x, y - 1, 2, 2, '#fff19c');
      if (bank) {
        paintRadialGlow(ctx, x, rail(x) + 4, 7, '#ffb04a77');
        paintBox(ctx, x, rail(x) + 3, 2, 1, '#fff2a1');
      }
    }
  }

  function lampLayer(height, paint) {
    const layer = document.createElement('canvas');
    layer.width = 640;
    layer.height = height;
    paint(layer.getContext('2d'));
    return layer;
  }

  function paintRoofLights(ctx) {
    if (canal || district === 'gardens') {
      const roofs = canal
        ? [
            [116, 146, 28],
            [402, 145, 53],
            [501, 176, 38],
          ]
        : [
            [53, 196, 64],
            [482, 195, 68],
            [238, 186, 105],
          ];
      for (const [x, y, r] of roofs) {
        paintRadialGlow(ctx, x, y - r * 0.36, Math.round(r * 0.85), '#ffb14866');
        paintRadialGlow(ctx, x, y - r * 0.8 - 8, 9, '#ffb148cc');
        paintBox(ctx, x - 1, y - r * 0.8 - 9, 3, 3, '#ffe190');
      }
      if (canal)
        for (let x = 14; x < 640; x += 31) {
          paintRadialGlow(ctx, x, 232, 18, '#ff8e31a0');
          paintBox(ctx, x, 229, 3, 4, '#ffdf79');
        }
    }
    if (bank || district === 'heart') paintRadialGlow(ctx, 320, 149, 67, '#ff952e55');
  }

  function paintHallLights(ctx) {
    for (const [x, y] of [
      [115, 95],
      [320, 47],
      [525, 95],
    ]) {
      paintRadialGlow(ctx, x, y, 12, '#ffc540a8');
      paintBox(ctx, x - 1, y - 1, 3, 3, '#ffde69');
    }
    paintRadialGlow(ctx, 320, 150, 79, '#ffa5419c');
    paintRadialGlow(ctx, 320, 55, 49, '#ffbc554d');
    for (let j = -23; j <= 23; j++) {
      const w = Math.round(Math.sqrt(529 - j * j));
      paintBox(ctx, 320 - w, 150 + j, w * 2 + 1, 1, '#ffde87');
    }
    // Sample the upper arch of the right tower after the palms and trim are painted.
    const officeX = 525;
    ctx.save();
    ctx.beginPath();
    for (let y = 151; y < 191; y++) {
      for (let x = officeX - 12; x <= officeX + 12; x++) {
        const i = (y * 640 + x) * 4;
        const r = basePixels[i], g = basePixels[i + 1], b = basePixels[i + 2];
        if ((r === 22 && g === 63 && b === 75) || (r === 54 && g === 120 && b === 121))
          ctx.rect(x, y, 1, 1);
      }
    }
    ctx.clip();
    paintRadialGlow(ctx, officeX, 170, 20, '#ffab5577');
    for (let i = -1; i <= 1; i++) paintBox(ctx, officeX + i * 5, 167, 2, 20, '#ffdc8a');
    ctx.restore();
  }

  function train(t) {
    // Leave more time between trains at night without slowing a crossing.
    const lead = trainStart - trainCycle(t) * trainSpeed;
    for (let j = 0; j < cars; j++) {
      const start = Math.round(lead + j * carWidth);
      for (let i = 0; i < carWidth; i++) {
        const x = start + i,
          y = rail(x);
        const cut = j === 0 ? Math.max(0, 10 - i) : j === cars - 1 ? Math.max(0, i - 30) : 0;
        box(x, y - 14 + cut, 1, 14 - cut, '#162f43');
        if (i === carWidth - 1) continue;
        box(x, y - 13 + cut, 1, 10 - cut, '#fff2c7');
        if (cut < 7 && (i % 6 !== 0 || (j === 0 && i < 12))) {
          box(x, y - 11 + cut, 1, 6 - Math.min(6, cut), '#214360');
          box(x, y - 10 + cut, 1, 1, '#73cbd2');
        }
        box(x, y - 4, 1, 2, '#d5943f');
        box(x, y - 2, 1, 1, '#819b99');
      }
    }
    glow(lead + 3, rail(lead) - 4, 9, '#ffdc84');
  }
  function water(t) {
    for (const [x, y, w] of falls) {
      for (let j = 0; j < w * 3; j++) {
        const dy = (j * 31 + t * (38 + (j % 5) * 7)) % (255 - y);
        box(x + (j % w), y + dy, 1, 2 + (j % 5), '#eeffff94');
        const phase = (j * 0.37 + t * 1.6) % 1;
        box(
          x + (j % w) + (j % 2 ? 1 : -1) * phase * 10,
          261 - 18 * phase * (1 - phase),
          2,
          2,
          '#e1fff4',
        );
      }
    }
    for (let j = 0; j < 155; j++) {
      const x = (j * 137) % 640,
        y = 266 + ((j * 29) % 94);
      const w = Math.round(5 * Math.sin(t * 2 + j * 63));
      if (w > 0) box(x + Math.sin(j + t) * 3, y, w, 1, '#fffbd9bb');
    }
  }
  function marinaWater(t, dark) {
    for (let i = 0; i < 85; i++) {
      const y = 283 + (i * 13) % 56;
      const x = (i * 127 + t * (2 + i % 3)) % 650;
      const glint = Math.sin(i * 19 + t * 1.4);
      if (glint > 0) box(x, y, 2 + glint * (3 + i % 8), 1, dark ? '#79c6be55' : '#c7efd288');
    }
    if (dark) {
      for (let i = 0; i < 38; i++) {
        const x = 33 + (i * 53) % 552 + 3 * Math.sin(i + t * 2);
        const y = 282 + (i * 17) % 36;
        if (Math.cos(t + i) > -0.2) box(x, y, 2 + i % 6, 1, '#ffbf6266');
      }
    }
    ferry(t * 0.63 + 13, 318);
  }
  function ferry(t, level) {
    const x = Math.round((t * 14 + 242) % 720) - 40,
      y = level + Math.round(Math.sin(t * 2));
    for (let i = 0; i < 16; i++) {
      box(x - i * 3, y + 1 + Math.sin(i + t * 3) * 2, 2 + (i % 4), 1, '#93f2dc88');
    }
    box(x, y + 2, 37, 2, '#163d4f');
    box(x + 5, y - 9, 24, 7, '#fff2bf');
    for (let i = 0; i < 5; i++) box(x + 7 + i * 4, y - 8, 3, 5, '#225369');
    box(x + 3, y - 10, 27, 2, '#e37738');
    box(x + 12, y - 14, 1, 4, '#463542');
    box(x + 12, y - 14, 5, 2, '#ffe071');
    for (let i = 0; i < 5; i++) box(x + i, y - 3 + i, 40 - 2 * i, 1, i < 2 ? '#ffebc1' : '#bd4d34');
    glow(x + 31, y - 4, 6, '#ffb23899');
  }
  function fireflies(t) {
    for (let i = 0; i < 34; i++) {
      const x = (i % 2 ? 0 : 484) + ((i * 31) % 151) + 6 * Math.cos(t + i);
      const y = 298 + ((i * 47) % 60) + 5 * Math.sin(t * 0.8 + i);
      if (Math.cos(t * 1.6 + i * 72) > 0.2) {
        glow(x, y, 5, '#ffb22c88');
        box(x, y, 1, 1, '#fff9a6');
      }
    }
  }
  function birds(t) {
    for (let i = 0; i < 9; i++) {
      const x = ((t * 12 + 63 + i * 13) % 730) - 45,
        y = 62 + Math.sin(t * 0.6 + i) * 2 - Math.abs(i - 4) * 4;
      for (let k = -3; k <= 3; k++)
        box(x + k, y + Math.abs(k) * Math.sin(t * 5 + i) * 0.72, 1, 1, '#253746');
    }
  }
  let background, trees;
  function grade(source, offsetX = 0, offsetY = 0, into) {
    // Relight reruns on every light change, so reuse the layer canvases it was given.
    const layer = into ?? document.createElement('canvas');
    if (layer.width !== source.width || layer.height !== source.height) {
      layer.width = source.width;
      layer.height = source.height;
    }
    const ctx = layer.getContext('2d');
    ctx.clearRect(0, 0, source.width, source.height);
    ctx.drawImage(source, 0, 0);
    const pixels = ctx.getImageData(0, 0, source.width, source.height),
      p = pixels.data;
    let [r, g, b] = {
      night: [0.23, 0.37, 0.62],
      sundown: [0.65, 0.43, 0.65],
      sunset: [1.15, 0.77, 0.71],
      daylight: [1, 1, 1],
    }[CityLight.mode];
    const indoors = office && source !== scene;
    const lamplit = indoors && darkMode();
    if (indoors) {
      // The window follows city light while the room keeps its warmer indoor light.
      r = 0.68 + r * 0.32;
      g = 0.68 + g * 0.32;
      b = 0.68 + b * 0.32;
    }
    // Grade the cropped portrait and the room in the same lamp coordinates.
    const lampX = 260 - offsetX;
    const lampY = 214 - offsetY;
    for (let i = 0; i < p.length; i += 4) {
      const beacon = (i / 4) % 640;
      if (
        (district === 'heart' || district === 'south-bank') &&
        CityLight.mode === 'night' &&
        i / 2560 > (district === 'heart' ? 0 : 85) &&
        i / 2560 < 217 &&
        Math.abs(beacon - 320) < (district === 'heart' ? 103 : 34) &&
        [
          '255,207,101',
          '255,243,173',
          '239,168,86',
          '255,241,175',
          '255,214,133',
          '255,226,152',
        ].includes([p[i], p[i + 1], p[i + 2]].join(','))
      )
        continue;
      let warmth = 0;
      if (lamplit) {
        const dx = (i / 4) % source.width - lampX;
        const dy = Math.floor(i / 4 / source.width) - lampY;
        warmth = Math.max(-0.3, 1 - Math.sqrt(dx * dx + dy * dy) / 201);
      }
      p[i] = p[i] * (r + warmth * 0.48);
      p[i + 1] = p[i + 1] * (g + warmth * 0.24);
      p[i + 2] = p[i + 2] * b + (1 - g) * 32;
    }
    ctx.putImageData(pixels, 0, 0);
    if (source === scene && ['night', 'sundown'].includes(CityLight.mode)) {
      // Test the visible facade after trees and closer buildings have covered some panes.
      for (const [x, y, w, h] of windows) {
        const i = 4 * (Math.round(x) + 640 * Math.round(y));
        if (basePixels[i] === 135 && basePixels[i + 1] === 207 && basePixels[i + 2] === 173) {
          ctx.fillStyle = (x + y) % 3 ? '#ffc565' : '#fff0ab';
          ctx.fillRect(x, y, w, h);
          ctx.fillStyle = '#ffab441f';
          ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
        }
      }
    }
    return layer;
  }
  function rotor(x, y, r, t, c) {
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + t;
      for (let j = 1; j <= r; j++) {
        const w = Math.ceil((1 - j / r) * r * 0.13);
        box(x + j * Math.cos(a) - w / 2, y + j * Math.sin(a) - w / 2, w + 1, w + 1, c);
      }
    }
    box(x - 2, y - 2, 5, 5, '#c27b46');
    box(x - 1, y - 1, 3, 3, '#ffec93');
  }
  function fountain(t) {
    for (const x of [240, 280, 320, 360, 400]) rotor(x, 241, 13, t * 2, '#ffe9ac');
    for (let j = -3; j <= 3; j++) {
      const h = 48 - 10 * Math.abs(j) + 6 * Math.sin(t * 2 + j);
      for (let k = 0; k < 52; k++) {
        const f = (t * 1.1 + k / 52) % 1;
        const x = 320 + j * (19 + f * 10);
        const y = 315 - 4 * h * f * (1 - f);
        box(x, y, 2, 2, k % 3 ? '#98f8eb' : '#f6fff4');
        box(x + Math.sin(k * 17) * f * 6, y + f * 4, 1, 1, '#ffffffaa');
      }
    }
  }
  // Each row is one pixel high. Hair, face and neck move as a single silhouette.
  const heads = [
    ['..hhhh..', '.hHHhhh.', 'hhhhhhs.', 'hhsssss.', 'hhSsseS.', '.hsssss.', '..Ssss..', '..SSs...'],
    ['..hhhh..', '.hHHHhh.', 'hhHHhhh.', 'hhhssss.', 'hhhsseS.', 'hhsSsss.', 'hhSsss..', 'hhSSs...'],
    ['..cccc..', '.cCCCCc.', 'hhhhhhhh', 'hhsssss.', 'hhSsseS.', '.hsssss.', '..Ssss..', '..SSs...'],
  ];
  const outfits = [
    ['#f07943', '#a73b37', '#ffe19d', '#a75637'],
    ['#f4dea0', '#be7847', '#b9623e', '#512d31'],
    ['#3cb9aa', '#11656a', '#ffcb86', '#623230'],
    ['#d95d78', '#862e52', '#8c462c', '#241f32'],
    ['#8295cb', '#3d507d', '#db8657', '#462a32'],
  ];
  function pedestrian(i, phase) {
    const [shirt, shadow, skin, hair] = outfits[i % outfits.length];
    const ink = '#211f31';
    const step = [0, 1, 2, 1, 0, -1, -2, -1][phase];
    const lift = phase % 4 === 0 ? 1 : 0;
    // Feet stay at pavement height while the shoulders rise on the passing step.
    box(-5, 0, 11, 2, '#43293966');
    for (const side of [-1, 1]) {
      const foot = side * step;
      const raised = side * [1, 1, 0, -1, -1, -1, 0, 1][phase] > 0 ? 1 : 0;
      const pants = side === 1 ? '#36435a' : ink;
      for (let j = 0; j < 6 - raised; j++) box(-1 + side * 0.5 + (foot * j) / 5, -6 + j, 2, 1, pants);
      box(-1 + side * 0.5 + foot, -1 - raised, 3, 1, ink);
    }
    g.translate(0, -lift);
    box(1 + step, -12, 2, 5, shadow);
    box(1 + step, -8, 2, 2, skin);
    box(-3, -13, 6, 8, shadow);
    box(-2, -14, 4, 2, shirt);
    box(-1, -13, 4, 7, shirt);
    box(2, -12, 1, 4, '#fff2b655');
    if (i % 3 === 1) box(-4, -6, 8, 2, shadow);
    for (let j = 0; j < 5; j++) box(-3 - (step * j) / 5, -13 + j, 2, 1, shirt);
    box(-3 - step, -9, 2, 2, skin);
    const palette = { h: ink, H: hair, s: skin, S: '#ad5a40', e: ink, c: shadow, C: shirt };
    const head = heads[i % heads.length];
    for (let row = 0; row < head.length; row++) {
      for (let col = 0; col < head[row].length; col++) {
        const color = palette[head[row][col]];
        if (color) box(col - 3, row - 21, 1, 1, color);
      }
    }
  }
  function walkers(t, y) {
    // Draw the far lane first, so passing figures occlude one another consistently.
    for (let lane = 0; lane < 2; lane++) {
      const direction = lane === 0 ? 1 : -1;
      for (let i = lane; i < (CityLight.isNight ? 5 : 10); i += 2) {
        const distance = t * (9 + lane) + Math.round(17 * Math.sin(i * 7 + district.length));
        const x = Math.floor((distance + Math.floor(i / 2) * 136 + lane * 59 + 74) % 680);
        const step = Math.floor((distance * 8) / 12 + i);
        const phase = ((step % 8) + 8) % 8;
        g.save();
        g.translate(direction === 1 ? x - 20 : 660 - x, y + lane * 4);
        g.scale(direction, 1);
        pedestrian(i, phase);
        g.restore();
      }
    }
  }
  function gardenLifts(t, dark) {
    for (const x of [343, 353]) {
      const travel = Math.cos(0.16 * t + (x === 343 ? 1 : 4));
      const y = 238 + Math.round(132 * travel);
      box(x, y, 9, 15, '#392e36');
      box(x, y + 1, 9, 12, dark ? '#b76536' : '#eb903b');
      box(x, y + 2, 9, 1, '#fff2aa');
      box(x, y + 4, 9, 7, '#173d4c');
      for (const dx of [1, 5]) box(x + dx, y + 5, 3, 5, dark ? '#ffda79' : '#7bddd1');
      if (dark) glow(x + 4, y + 7, 11, '#ffad3559');
    }
    for (let i = 0; i < (CityLight.isNight ? 2 : 5); i++) {
      const distance = (t * 8 + i * 57 + 18) % 264;
      const x = Math.round(i % 2 ? 241 - distance : distance - 23);
      if (x < 0 || x > 208) continue;
      const bridge = gardenBridge(x);
      const y = bridge.y + bridge.h - 2;
      const step = Math.round(Math.sin(distance * 0.7));
      box(x - 1, y - 10, 3, 3, '#352f35');
      box(x - 1, y - 7, 3, 4, dark ? '#4a3c48' : outfits[i][0]);
      box(x - 1, y - 3, 3, 2, '#183a45');
      box(x + step, y - 1, 1, 2, '#183a45');
      box(x - step, y - 1, 1, 2, '#183a45');
    }
  }
  function councilSquare(t, dark) {
    for (const x of [164, 476]) {
      for (let j = 0; j < 35; j++) {
        const y = 89 + Math.sin(j * 0.19 - t * 3) * j * 0.1;
        box(x + j, y, 1, 16, j % 16 < 8 ? '#096066' : '#147877');
        box(x + j, y + 14, 1, 2, '#ffb847');
        if (Math.abs(j - 13) < 5)
          box(
            x + j,
            y + 4 + Math.floor(Math.abs(j - 13) * 0.6),
            1,
            8 - Math.floor(Math.abs(j - 13) * 1.2),
            '#ffdf69',
          );
      }
    }
    if (dark) g.drawImage(hallLights, 0, 0);
    const ink = '#582e29';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      box(319 + 20 * Math.sin(a), 149 - 20 * Math.cos(a), 2, 2, ink);
    }
    for (const [length, period] of [
      [12, 720],
      [17, 60],
    ]) {
      const a = (CityLight.minutes * Math.PI * 2) / period;
      for (let j = 0; j <= length; j++) box(319 + j * Math.sin(a), 149 - j * Math.cos(a), 2, 2, ink);
    }
    box(318, 148, 5, 5, '#aa582c');
    for (let j = 0; j < 54; j++) {
      const radius = Math.round((1 - Math.abs(27 - j) / 32) * 14);
      const shift = Math.round(4 * Math.sin(j * 3 + t * 2));
      box(320 - radius + shift, 301 + j, radius * 2, 1, dark ? '#ffbf6377' : '#fff79d55');
    }
    for (let j = 0; j < 140; j++) {
      const y = (j * 37) % 64;
      const x = 320 + Math.sin(j * 19) * (56 + y * 0.8) + Math.sin(t * 1.6 + j) * 3;
      box(
        x,
        296 + y,
        2 + (j % 7),
        1,
        Math.abs(320 - x) < 19 ? '#ffe89aba' : dark ? '#74cbe560' : '#aaf4deba',
      );
    }
  }
  function draw(t) {
    // Translucent pixels in the background must not retain the previous frame.
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(background, 0, 0);
    const dark = darkMode();
    if (dark) {
      for (let i = 0; i < 145; i++)
        box(
          (i * 109) % 640,
          (i * i * 7) % 74,
          1,
          1,
          Math.sin(t * 2 + i) > 0.2 ? '#ffefbb' : '#afcaf588',
        );
      if (bank || canal)
        for (let i = 0; i < 340; i++) {
          const y = 264 + ((i * 17) % 94),
            x = 14 + (i % 24) * 26 + Math.sin(t * 1.6 + i) * 4;
          if (canal || y < rail(x) - 14 || (y > rail(x) + 10 && Math.abs(((x + 69) % 87) - 43) < 32))
            box(x, y, 1 + (i % 6), 1, i % 4 ? '#ffbf6244' : '#ffe895aa');
        }
      if (roofLights) g.drawImage(roofLights, 0, 0);
      g.drawImage(CityLight.moon, moonX - moonRadius, moonY - moonRadius);
    }
    if (bank) paintSun(g, 320, 66, 1, t);
    if (canal) paintSun(g, 205, 96, 0.52, t);
    if (!CityLight.isNight) birds(t);
    if (bank || canal) {
      water(t);
      ferry(t, bank ? 336 : 290);
      if (bank) train(t);
      else if (!CityLight.isNight) {
        g.save();
        g.translate(640, 0);
        g.scale(-1, 1);
        ferry(t * 0.78 + 21, 310);
        g.restore();
      }
    } else if (marina) marinaWater(t, dark);
    else if (highGardens) gardenLifts(t, dark);
    else if (district === 'heart') fountain(t);
    else if (district === 'city-hall') councilSquare(t, dark);
    else if (district === 'gardens')
      for (const [x, y] of mills) rotor(x, y, 40, t * 0.65 + x, dark ? '#9aaece' : '#fff0c1');
    g.drawImage(trees, 0, 0);
    if (canal) walkers(t, 340);
    if (district === 'heart' || district === 'city-hall') walkers(t, 283);
    if (office && dark) {
      g.drawImage(mayorPortrait, mayor.x, mayor.y);
      const stroke = Math.round(Math.sin(t * 3) * 2);
      const hand = 325 + stroke;
      box(321, 221, 6, 10, '#f2ce86');
      box(hand, 226, 13, 6, '#843d35');
      box(hand + 3, 232, 8, 1, '#843d35');
      box(hand, 224, 12, 6, '#d98150');
      box(hand + 2, 230, 8, 1, '#d98150');
      box(hand + 2, 222, 8, 4, '#ffb670');
      box(hand + 1, 224, 4, 4, '#ffb670');
      for (let i = 0; i < 17; i++)
        box(hand + i, 219 + i, 2, 2, i < 13 ? '#292535' : '#9d4c32');
      box(hand, 219, 3, 2, '#f6bc5d');
      box(hand + 6, 225, 7, 3, '#ffc375');
      box(hand + 9, 228, 5, 2, '#e58d52');
      box(hand + 10, 231, 3, 1, '#ffc081');
    } else if (!office && !highGardens && dark) fireflies(t);
  }
  const basePixels = scene.getContext('2d').getImageData(0, 0, 640, 360).data;
  function lightOffice() {
    const room = trees.getContext('2d');
    if (darkMode()) {
      mayorPortrait = grade(mayor.image, mayor.x, mayor.y, mayorPortrait);
      // Light a few panes in the distant blocks, leaving the mountain slopes dark.
      const skyline = background.getContext('2d');
      for (let y = 148; y < 197; y++) {
        for (let x = 73; x < 296; x += 3) {
          const i = 4 * (y * 640 + x);
          if (basePixels[i + 1] > basePixels[i] && (x * 17 + y * 31 + x * y) % 13 < 4)
            paintBox(skyline, x, y, 2, 1, '#ffcb73');
        }
      }
      for (const y of [106, 115, 123, 142, 155, 162]) {
        const d = y > 141 ? 11 : 7;
        for (const x of [171 - d, 171 + d]) paintBox(skyline, x, y, 2, 1, '#ffcf7e');
      }
      paintRadialGlow(skyline, 171, 93, 10, '#ffb54166');
      paintBox(skyline, 170, 92, 2, 2, '#ffdd83');
      paintRadialGlow(room, 250, 216, 80, '#ff9b303b');
      paintRadialGlow(room, 249, 205, 30, '#ffae3677');
      paintBox(room, 222, 202, 54, 2, '#fff8b4');
    }
    paintRadialGlow(room, 264, 237, 49, '#ffc44855');
  }
  function relight() {
    background = grade(scene, 0, 0, background);
    trees = grade(front, 0, 0, trees);
    if (office) {
      lightOffice();
    } else if (darkMode()) {
      // Street lamps are below the stars and behind the moving reflections.
      paintStreetLights(background.getContext('2d'));
      if (district === 'city-hall') hallLights ??= lampLayer(230, paintHallLights);
      else if (!marina && !highGardens) roofLights ??= lampLayer(250, paintRoofLights);
    }
    draw(motion.time);
  }
  const motion = createCityMotion(draw);
  if (district === 'city-hall')
    document.addEventListener('city-minute-change', () => {
      if (!motion.playing) draw(motion.time);
    });
  document.addEventListener('city-light-change', relight);
  document.addEventListener('city-moon-change', () => draw(motion.time));
  relight();
  const view = canvas.closest('[data-scene]');
  if (canvas.parentElement === view) {
    const panorama = document.createElement('div');
    panorama.className = 'panorama-view';
    canvas.before(panorama);
    panorama.append(canvas);
  }
  CityLight.addMoonButton(canvas, moonX, moonY, darkMode);
  document.querySelector('.mayor-window')?.addEventListener('focus', (event) =>
    event.target.scrollIntoView({ inline: 'center', block: 'nearest' }),
  );
  let scrollable = false;
  function centerPanorama() {
    const overflow = view.scrollWidth - view.clientWidth;
    if (overflow > 0 && !scrollable) view.scrollLeft = overflow / 2;
    scrollable = overflow > 0;
  }
  centerPanorama();
  window.addEventListener('resize', centerPanorama);
})();
