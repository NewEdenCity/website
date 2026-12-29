// Canvas2D backend backed by the Blood WebAssembly software rasterizer.
// All scene painting is encoded into commands and rasterized in wasm/render.blood.
(() => {
  const binary = atob(window.NEW_EDEN_WASM_BASE64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

  // Pages call getContext('2d') synchronously during load, so instantiate here.
  const wasm = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
  wasm.__wasm_call_ctors();
  const ready = Promise.resolve(wasm);

  const OP = {
    CLEAR: 1, RECT: 2, GRADIENT_RECT: 3, LINE: 4, POLYGON: 5, BLIT: 6,
    PUT_IMAGE: 7, CLIP: 8, TEXT: 9, ATOP_RECT: 10, ERASE_RECT: 11, RESTORE_MASK: 12,
  };
  let dataBase = 16 * 1024 * 1024;
  const f32 = new Float32Array(1);
  const u32 = new Uint32Array(f32.buffer);
  const bits = (value) => { f32[0] = value; return u32[0]; };

  let heapPtr = 0;
  let heapSize = 0;
  let surfaceCursor = 0;
  let dataCursor = 0;
  let flushQueued = false;
  const cmdQueue = []; // global, in emit order: cross-surface reads (drawImage) depend on it
  const dirty = new Set();
  let H = new Uint8Array(0);

  function ensureHeap(needed) {
    if (needed <= heapSize) return;
    let size = Math.max(32 * 1024 * 1024, heapSize * 2);
    while (size < needed) size *= 2;
    // blood_alloc grows linear memory, which detaches the old view: snapshot first.
    const snapshot = H.length ? H.slice() : null;
    const next = wasm.blood_alloc(size, 16) >>> 0;
    if (!next) throw new Error('Blood wasm allocator out of memory');
    const view = new Uint8Array(wasm.memory.buffer, next, size);
    if (snapshot) view.set(snapshot);
    const previous = heapPtr;
    const previousSize = heapSize;
    heapPtr = next;
    heapSize = size;
    H = view;
    // The new block holds a full copy, so the old block can go back to the allocator.
    if (previous) wasm.blood_free(previous, previousSize);
    for (const context of surfaceContexts.values()) context.surface.view = null;
  }

  const scratch = new Uint8Array(f32.buffer);
  function writeU32(offset, value) { setU32(H, offset, value); }
  function setF32(target, offset, value) { f32[0] = value; target.set(scratch, offset); }
  function setU32(target, offset, value) { u32[0] = value >>> 0; target.set(scratch, offset); }
  function align4(n) { return (n + 3) & ~3; }

  function writeBytes(src) {
    const offset = dataBase + dataCursor;
    dataCursor += src.length;
    ensureHeap(dataBase + dataCursor + 64);
    H.set(src, offset);
    return offset;
  }

  const surfaceContexts = new Map(); // canvas -> WasmContext

  function rgba(style) {
    if (typeof style === 'string' && style[0] === '#') {
      const hex = style.slice(1);
      if (hex.length === 3) return ((parseInt(hex[0] + hex[0], 16) << 24) | (parseInt(hex[1] + hex[1], 16) << 16) |
        (parseInt(hex[2] + hex[2], 16) << 8) | 255) >>> 0;
      if (hex.length === 6) return (parseInt(hex, 16) << 8 | 255) >>> 0;
      if (hex.length === 8) return parseInt(hex, 16) >>> 0;
    }
    const fn = typeof style === 'string' && style.match(/^rgba?\(([^)]+)\)$/);
    if (fn) {
      const parts = fn[1].split(',').map((part) => part.trim());
      if (parts.length >= 3) {
        const chan = (value) => {
          const n = parseFloat(value);
          return (value.endsWith('%') ? Math.round((n / 100) * 255) : Math.round(n)) & 255;
        };
        const a = parts.length === 4 ? (parts[3].endsWith('%') ? Math.round((parseFloat(parts[3]) / 100) * 255) : Math.round(parseFloat(parts[3]) * 255)) : 255;
        return ((chan(parts[0]) << 24) | (chan(parts[1]) << 16) | (chan(parts[2]) << 8) | (a & 255)) >>> 0;
      }
    }
    return 0xff000000;
  }

  function gradient(kind, x0, y0, x1, y1) {
    return { __wasmGradient: true, kind, x0, y0, x1, y1, stops: [], addColorStop(pos, color) { this.stops.push([pos, rgba(color)]); } };
  }

  function createSurface(canvas, width, height) {
    flushAll(); // pending aux pointers are relative to dataBase, which moves with surfaces
    const pixelBytes = width * height * 4;
    const maskBytes = width * height;
    const total = 8 + pixelBytes + maskBytes;
    surfaceCursor = align4(surfaceCursor);
    ensureHeap(surfaceCursor + total + 64);
    const offset = surfaceCursor;
    surfaceCursor += total;
    dataBase = align4(Math.max(dataBase, surfaceCursor));
    writeU32(offset, width);
    writeU32(offset + 4, height);
    // Fresh surfaces must start transparent black like a native canvas; the heap
    // region can hold stale command bytes from earlier flushes.
    H.fill(0, offset + 8, offset + 8 + pixelBytes);
    H.fill(1, offset + 8 + pixelBytes, offset + total);

    return {
      canvas, offset, width, height, pixelBytes,
      view: null, present: null, clipCount: 0,
      state: {
        fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1,
        font: '10px sans-serif', textAlign: 'start',
        globalAlpha: 1, globalCompositeOperation: 'source-over',
        transform: [1, 0, 0, 1, 0, 0],
      },
      stack: [], path: [],
    };
  }

  function pixelsOf(surface) {
    if (!surface.view || surface.view.buffer !== wasm.memory.buffer) {
      surface.view = new Uint8Array(wasm.memory.buffer, heapPtr + surface.offset + 8, surface.pixelBytes);
    }
    return surface.view;
  }

  function maskOf(surface) {
    return new Uint8Array(wasm.memory.buffer, heapPtr + surface.offset + 8 + surface.pixelBytes, surface.width * surface.height);
  }

  function emit(surface, op, x = 0, y = 0, w = 0, h = 0, color = 0, aux = 0) {
    const cmd = new Uint8Array(32);
    const view = new Uint32Array(cmd.buffer);
    view[0] = op;
    view[1] = surface.offset;
    view[2] = aux >>> 0;
    view[3] = bits(x);
    view[4] = bits(y);
    view[5] = bits(w);
    view[6] = bits(h);
    view[7] = color >>> 0;
    cmdQueue.push(cmd);
    dirty.add(surface);
    if (!flushQueued) {
      flushQueued = true;
      queueMicrotask(flushAll);
    }
  }

  function flushAll() {
    flushQueued = false;
    if (!cmdQueue.length) return;
    const cmdOffset = align4(dataBase + dataCursor);
    const cmdLen = cmdQueue.length * 32;
    ensureHeap(cmdOffset + cmdLen);
    let at = cmdOffset;
    for (const cmd of cmdQueue) { H.set(cmd, at); at += 32; }
    cmdQueue.length = 0;
    wasm.render(heapPtr, heapSize, cmdOffset, cmdLen);
    // Detached scratch canvases never show, so skip copying their pixels to a native context.
    for (const surface of dirty) if (surface.present && surface.canvas.isConnected) surface.present();
    dirty.clear();
    dataCursor = 0;
  }

  function alpha(state, color) {
    const a = (color & 255) * state.globalAlpha;
    return (color & 0xffffff00) | (Math.round(a) & 255);
  }

  function transformPoint(state, x, y) {
    const [a, b, c, d, e, f] = state.transform;
    return [a * x + c * y + e, b * x + d * y + f];
  }

  function axisAligned(state) {
    const [a, b, c, d] = state.transform;
    return Math.abs(b) < 1e-9 && Math.abs(c) < 1e-9;
  }

  function writeInto(target, offset, x, y) {
    setF32(target, offset, x);
    setF32(target, offset + 4, y);
  }

  function encodePath(subpaths) {
    const size = 4 + subpaths.reduce((n, points) => n + 4 + points.length * 8, 0);
    const data = new Uint8Array(size);
    const view = new Uint32Array(data.buffer);
    view[0] = subpaths.length;
    let at = 4;
    for (const points of subpaths) {
      view[at / 4] = points.length;
      at += 4;
      for (const [x, y] of points) { writeInto(data, at, x, y); at += 8; }
    }
    return data;
  }

  function emitPath(surface, subpaths, color) {
    emit(surface, OP.POLYGON, 0, 0, 0, 0, color, writeBytes(encodePath(subpaths)));
  }

  function pushSubpath(surface) {
    if (surface.path.length && surface.path[surface.path.length - 1].length) surface.path.push([]);
  }

  class WasmContext {
    constructor(canvas) {
      this.canvas = canvas;
      this.surface = createSurface(canvas, canvas.width || 300, canvas.height || 150);
    }
    set fillStyle(v) { this.surface.state.fillStyle = v; }
    get fillStyle() { return this.surface.state.fillStyle; }
    set strokeStyle(v) { this.surface.state.strokeStyle = v; }
    get strokeStyle() { return this.surface.state.strokeStyle; }
    set lineWidth(v) { this.surface.state.lineWidth = v; }
    get lineWidth() { return this.surface.state.lineWidth; }
    set lineJoin(v) { this.surface.state.lineJoin = v; }
    set font(v) { this.surface.state.font = v; }
    set textAlign(v) { this.surface.state.textAlign = v; }
    set globalAlpha(v) { this.surface.state.globalAlpha = v; }
    set globalCompositeOperation(v) { this.surface.state.globalCompositeOperation = v; }
    set imageSmoothingEnabled(v) { this.surface.state.imageSmoothingEnabled = v; }

    save() {
      const surface = this.surface;
      if (surface.clipCount) flushAll(); // A nested save needs the mask from queued clips.
      // An untouched mask is all-visible, so only clip-exercised surfaces pay for the copy.
      surface.stack.push({
        ...surface.state, transform: surface.state.transform.slice(),
        clipCount: surface.clipCount, mask: surface.clipCount ? maskOf(surface).slice() : null,
      });
    }
    restore() {
      const surface = this.surface;
      const previous = surface.stack.pop();
      if (!previous) return;
      this.surface.state = previous;
      if (surface.clipCount === previous.clipCount) return;
      surface.clipCount = previous.clipCount;
      // aux 0 tells the rasterizer to refill the mask with "visible".
      if (previous.mask) emit(surface, OP.RESTORE_MASK, 0, 0, 0, 0, 0, writeBytes(previous.mask));
      else emit(surface, OP.RESTORE_MASK);
    }
    translate(x, y) {
      const [a, b, c, d, e, f] = this.surface.state.transform;
      this.surface.state.transform = [a, b, c, d, e + a * x + c * y, f + b * x + d * y];
    }
    scale(x, y) {
      const [a, b, c, d, e, f] = this.surface.state.transform;
      this.surface.state.transform = [a * x, b * x, c * y, d * y, e, f];
    }
    rotate(angle) {
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const [a, b, c, d, e, f] = this.surface.state.transform;
      this.surface.state.transform = [
        a * cos + c * sin, b * cos + d * sin,
        c * cos - a * sin, d * cos - b * sin, e, f,
      ];
    }
    beginPath() { this.surface.path = [[]]; }
    moveTo(x, y) {
      pushSubpath(this.surface);
      this.surface.path[this.surface.path.length - 1].push(transformPoint(this.surface.state, x, y));
    }
    lineTo(x, y) {
      if (!this.surface.path.length) this.beginPath();
      this.surface.path[this.surface.path.length - 1].push(transformPoint(this.surface.state, x, y));
    }
    rect(x, y, w, h) {
      if (!this.surface.path.length) this.beginPath();
      pushSubpath(this.surface);
      const corners = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([px, py]) =>
        transformPoint(this.surface.state, px, py));
      this.surface.path[this.surface.path.length - 1] = corners;
      this.closePath();
    }
    closePath() {
      const points = this.surface.path.at(-1);
      if (points?.length > 1 && points.at(-1) !== points[0]) points.push(points[0]);
    }

    clearRect(x, y, w, h) {
      if (x === 0 && y === 0 && w >= this.surface.width && h >= this.surface.height) {
        emit(this.surface, OP.CLEAR);
      } else {
        const state = this.surface.state;
        const corners = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([px, py]) =>
          transformPoint(state, px, py));
        const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
        emit(this.surface, OP.ERASE_RECT, Math.min(...xs), Math.min(...ys),
          Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      }
    }
    fillRect(x, y, w, h) {
      const state = this.surface.state;
      const style = state.fillStyle;
      if (!style || (typeof style === 'string' && (style === 'transparent' || (style.length === 9 && style.endsWith('00'))))) return;
      const corners = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([px, py]) =>
        transformPoint(state, px, py));
      if (style && style.__wasmGradient) {
        const g = style;
        const [x0, y0] = transformPoint(state, g.x0, g.y0);
        const [x1, y1] = transformPoint(state, g.x1, g.y1);
        const scale = Math.hypot(state.transform[0], state.transform[1]);
        const data = new Uint8Array(24 + g.stops.length * 8);
        setU32(data, 0, g.kind);
        setF32(data, 4, x0); setF32(data, 8, y0);
        setF32(data, 12, g.kind === 1 ? Math.max(0.001, g.x1 * scale) : x1);
        setF32(data, 16, g.kind === 1 ? 0 : y1);
        setU32(data, 20, g.stops.length);
        g.stops.forEach(([pos, color], i) => {
          setF32(data, 24 + i * 8, pos);
          setU32(data, 28 + i * 8, color);
        });
        const aux = writeBytes(data);
        if (axisAligned(state)) {
          const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
          emit(this.surface, OP.GRADIENT_RECT, Math.min(...xs), Math.min(...ys),
            Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 0, aux);
        } else {
          emitPath(this.surface, [corners], rgba(g.stops.at(-1)?.[1] || 0));
        }
        return;
      }
      const color = alpha(state, rgba(style));
      const op = state.globalCompositeOperation === 'source-atop' ? OP.ATOP_RECT : OP.RECT;
      if (axisAligned(state)) {
        const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
        emit(this.surface, op, Math.min(...xs), Math.min(...ys),
          Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), color);
      } else {
        emitPath(this.surface, [corners], color);
      }
    }
    fill() {
      const color = alpha(this.surface.state, rgba(this.surface.state.fillStyle));
      const subpaths = this.surface.path.filter((points) => points.length > 2);
      if (subpaths.length) emitPath(this.surface, subpaths, color);
    }
    stroke() {
      const state = this.surface.state;
      const color = alpha(state, rgba(state.strokeStyle));
      const scale = Math.hypot(state.transform[0], state.transform[1]) || 1;
      const width = state.lineWidth * scale;
      for (const points of this.surface.path) {
        for (let i = 1; i < points.length; i++) {
          emit(this.surface, OP.LINE, points[i - 1][0], points[i - 1][1],
            points[i][0], points[i][1], color, bits(width));
        }
      }
    }
    ellipse(x, y, rx, ry, rotation = 0, start = 0, end = Math.PI * 2) {
      if (!this.surface.path.length) this.beginPath();
      pushSubpath(this.surface);
      const steps = Math.max(12, Math.min(48, Math.round(Math.max(rx, ry) * 1.5)));
      const cos = Math.cos(rotation), sin = Math.sin(rotation);
      const points = [];
      for (let i = 0; i <= steps; i++) {
        const a = start + ((end - start) * i) / steps;
        const px = x + rx * Math.cos(a) * cos - ry * Math.sin(a) * sin;
        const py = y + rx * Math.cos(a) * sin + ry * Math.sin(a) * cos;
        points.push(transformPoint(this.surface.state, px, py));
      }
      this.surface.path[this.surface.path.length - 1] = points;
    }
    clip() {
      const subpaths = this.surface.path.filter((points) => points.length > 2);
      if (!subpaths.length) return;
      this.surface.clipCount++;
      emit(this.surface, OP.CLIP, 0, 0, 0, 0, 0, writeBytes(encodePath(subpaths)));
    }
    createLinearGradient(x0, y0, x1, y1) { return gradient(0, x0, y0, x1, y1); }
    createRadialGradient(x0, y0, r0, x1, y1, r1) { return gradient(1, x0, y0, x1 === x0 ? r1 : x1, y1); }
    drawImage(source, ...args) {
      const srcSurface = surfaceContexts.get(source)?.surface;
      if (!srcSurface) return;
      let sx, sy, sw, sh, dx, dy, dw, dh;
      if (args.length >= 8) {
        [sx, sy, sw, sh, dx, dy, dw, dh] = args;
      } else if (args.length >= 4) {
        [dx, dy, dw, dh] = args;
        sx = 0; sy = 0; sw = source.width; sh = source.height;
      } else {
        [dx, dy] = args;
        sx = 0; sy = 0; sw = source.width; sh = source.height; dw = sw; dh = sh;
      }
      const state = this.surface.state;
      const corners = [[dx, dy], [dx + dw, dy], [dx + dw, dy + dh], [dx, dy + dh]].map(([px, py]) =>
        transformPoint(state, px, py));
      const data = new Uint8Array(20);
      const view = new Uint32Array(data.buffer);
      view[0] = srcSurface.offset;
      setF32(data, 4, sx); setF32(data, 8, sy); setF32(data, 12, sw); setF32(data, 16, sh);
      const aux = writeBytes(data);
      const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
      emit(this.surface, OP.BLIT, Math.min(...xs), Math.min(...ys),
        Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys),
        Math.round(255 * state.globalAlpha), aux);
    }
    getImageData(x, y, w, h) {
      flushAll();
      const out = new Uint8ClampedArray(w * h * 4);
      const src = pixelsOf(this.surface);
      for (let row = 0; row < h; row++) {
        const sy = y + row;
        if (sy < 0 || sy >= this.surface.height) continue;
        for (let col = 0; col < w; col++) {
          const sxp = x + col;
          if (sxp < 0 || sxp >= this.surface.width) continue;
          const si = (sy * this.surface.width + sxp) * 4;
          const di = (row * w + col) * 4;
          out[di] = src[si]; out[di + 1] = src[si + 1];
          out[di + 2] = src[si + 2]; out[di + 3] = src[si + 3];
        }
      }
      return { width: w, height: h, data: out };
    }
    putImageData(image, dx, dy) {
      const w = image.width, h = image.height;
      const data = new Uint8Array(8 + w * h * 4);
      const view = new Uint32Array(data.buffer);
      view[0] = w; view[1] = h;
      data.set(image.data, 8);
      emit(this.surface, OP.PUT_IMAGE, dx, dy, 0, 0, 0, writeBytes(data));
    }
    fillText(text, x, y, maxWidth) {
      const state = this.surface.state;
      const natural = this.measureText(text).width;
      const width = Math.min(natural, maxWidth ?? natural);
      if (width <= 0) return;
      const scale = natural / (4 * text.length);
      if (state.textAlign === 'center') x -= width / 2;
      else if (state.textAlign === 'end' || state.textAlign === 'right') x -= width;
      const [px, py] = transformPoint(state, x, y);
      const [a, b, c, d] = state.transform;
      const advance = width / (4 * text.length);
      const data = new Uint8Array(12 + text.length);
      setU32(data, 0, text.length);
      writeInto(data, 4, c * scale, d * scale);
      for (let i = 0; i < text.length; i++) data[12 + i] = text.charCodeAt(i);
      emit(this.surface, OP.TEXT, px, py, a * advance, b * advance,
        alpha(state, rgba(state.fillStyle)), writeBytes(data));
    }
    createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
    measureText(text) {
      const size = Number(this.surface.state.font.match(/([\d.]+)px/)?.[1] ?? 10);
      return { width: text.length * 4 * Math.max(1, Math.round(size / 5)) };
    }
  }

  const nativeGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    if (kind !== '2d') return nativeGetContext.call(this, kind, ...rest);
    let context = surfaceContexts.get(this);
    if (!context) {
      context = new WasmContext(this);
      surfaceContexts.set(this, context);
      const presentCtx = nativeGetContext.call(this, '2d');
      if (presentCtx) {
        const image = presentCtx.createImageData(this.width, this.height);
        const surface = context.surface;
        surface.present = () => {
          image.data.set(pixelsOf(surface));
          presentCtx.putImageData(image, 0, 0);
        };
      }
    }
    return context;
  };

  window.NewEdenWasm = { ready, get exports() { return wasm; } };
})();
