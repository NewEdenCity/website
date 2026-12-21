(() => {
  const canvas = document.querySelector('canvas'),
    g = canvas.getContext('2d');
  const district = document.body.dataset.district;
  const { scene, front, windows, falls, rail, mills } = paintLandscape(
    document.createElement('canvas'),
    district,
  );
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
  function train(t) {
    const lead = 820 - ((t * 32 + 466) % 960);
    for (let j = 0; j < 5; j++) {
      const start = Math.round(lead + j * 41);
      for (let i = 0; i < 41; i++) {
        const x = start + i,
          y = rail(x);
        const cut = j === 0 ? Math.max(0, 10 - i) : j === 4 ? Math.max(0, i - 30) : 0;
        box(x, y - 14 + cut, 1, 14 - cut, '#162f43');
        if (i === 40) continue;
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
  function grade(source) {
    const layer = document.createElement('canvas');
    layer.width = 640;
    layer.height = 360;
    const ctx = layer.getContext('2d');
    ctx.drawImage(source, 0, 0);
    const pixels = ctx.getImageData(0, 0, 640, 360),
      p = pixels.data;
    const [r, g, b] = {
      night: [0.23, 0.37, 0.62],
      sundown: [0.65, 0.43, 0.65],
      sunset: [1.15, 0.77, 0.71],
      daylight: [1, 1, 1],
    }[CityLight.mode];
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
      p[i] = p[i] * r;
      p[i + 1] = p[i + 1] * g;
      p[i + 2] = p[i + 2] * b + (1 - g) * 32;
    }
    ctx.putImageData(pixels, 0, 0);
    if (source === scene && ['night', 'sundown'].includes(CityLight.mode)) {
      // Test the visible facade after trees and closer buildings have covered some panes.
      for (const [x, y, w, h] of windows) {
        const i = 4 * (Math.round(x) + 640 * Math.round(y));
        if ([135, 34, 67].includes(basePixels[i])) {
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
  function walkers(t, y) {
    for (let i = 0; i < 10; i++) {
      const d = i % 2 ? 1 : -1;
      const x = Math.floor((t * (8 + (i % 4)) + i * 113 + 17) % 680);
      const foot = Math.round(Math.sin(t * 6 + i) * 2);
      g.save();
      g.translate(d === 1 ? x - 20 : 660 - x, y + (i % 3) * 2);
      g.scale(d, 1);
      box(-5, 0, 11, 2, '#5d383376');
      box(-2 + foot, -5, 2, 6, '#283134');
      box(1 - foot, -5, 2, 6, '#382637');
      box(-3, -13, 6, 9, ['#ea6942', '#fff1ac', '#159599', '#b34956'][i % 4]);
      box(-2, -18, 5, 5, '#d68050');
      box(-3, -19, 6, 3, '#462d30');
      box(-3, -17, 2, 4, '#462d30');
      box(2, -16, 1, 1, '#271d22');
      if (i % 3 === 0) box(-5, -18, 11, 2, '#faca56');
      g.restore();
    }
  }
  function draw(t) {
    g.drawImage(background, 0, 0);
    const dark = ['night', 'sundown'].includes(CityLight.mode);
    const bank = district === 'south-bank',
      canal = district === 'canal-quarter';
    if (dark) {
      for (let i = 0; i < 145; i++)
        box(
          (i * 109) % 640,
          (i * i * 7) % 74,
          1,
          1,
          Math.sin(t * 2 + i) > 0.2 ? '#ffefbb' : '#afcaf588',
        );
      for (let x = 14; x < 640; x += 26) {
        const y = bank || canal ? 257 : district === 'heart' ? 262 : 248;
        glow(x, y, 10, '#ffa33c88');
        box(x, y - 1, 2, 2, '#fff19c');
        if (bank) {
          glow(x, rail(x) + 4, 7, '#ffb04a77');
          box(x, rail(x) + 3, 2, 1, '#fff2a1');
        }
      }
      if (bank || canal)
        for (let i = 0; i < 340; i++) {
          const y = 264 + ((i * 17) % 94),
            x = 14 + (i % 24) * 26 + Math.sin(t * 1.6 + i) * 4;
          if (canal || y < rail(x) - 14 || (y > rail(x) + 10 && Math.abs(((x + 69) % 87) - 43) < 32))
            box(x, y, 1 + (i % 6), 1, i % 4 ? '#ffbf6244' : '#ffe895aa');
        }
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
          glow(x, y - r * 0.36, Math.round(r * 0.85), '#ffb14866');
          glow(x, y - r * 0.8 - 8, 9, '#ffb148cc');
          box(x - 1, y - r * 0.8 - 9, 3, 3, '#ffe190');
        }
        if (canal)
          for (let x = 14; x < 640; x += 31) {
            glow(x, 232, 18, '#ff8e31a0');
            box(x, 229, 3, 4, '#ffdf79');
          }
      }
      if (bank || district === 'heart') glow(320, 149, 67, '#ff952e55');
      g.drawImage(CityLight.moon, 462, 29);
    }
    if (bank) paintSun(g, 320, 66, 1, t);
    if (canal) paintSun(g, 205, 96, 0.52, t);
    birds(t);
    if (bank || canal) {
      water(t);
      ferry(t, bank ? 336 : 290);
      if (bank) train(t);
      else {
        g.save();
        g.translate(640, 0);
        g.scale(-1, 1);
        ferry(t * 0.78 + 21, 310);
        g.restore();
      }
    } else if (district === 'heart') fountain(t);
    else for (const [x, y] of mills) rotor(x, y, 40, t * 0.65 + x, dark ? '#9aaece' : '#fff0c1');
    g.drawImage(trees, 0, 0);
    if (canal) walkers(t, 340);
    if (district === 'heart') walkers(t, 283);
    if (dark) fireflies(t);
  }
  const basePixels = scene.getContext('2d').getImageData(0, 0, 640, 360).data;
  const motion = document.querySelector('#motion');
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches,
    time = 0,
    last,
    request;
  function frame(now) {
    if (now - last >= 1000 / 30) {
      time += Math.min(0.1, (now - last) / 1000);
      last = now;
      draw(time);
    }
    request = requestAnimationFrame(frame);
  }
  function toggle() {
    motion.textContent = playing ? 'Pause' : 'Play';
    motion.classList.toggle('paused', !playing);
    last = performance.now();
    if (playing) request = requestAnimationFrame(frame);
    else cancelAnimationFrame(request);
  }
  function relight() {
    background = grade(scene);
    trees = grade(front);
    draw(time);
  }
  motion.onclick = () => {
    playing = !playing;
    toggle();
  };
  document.addEventListener('city-light-change', relight);
  document.addEventListener('city-moon-change', () => draw(time));
  relight();
  toggle();
  const view = canvas.parentElement;
  view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2;
})();
