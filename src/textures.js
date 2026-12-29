// Every surface is drawn here with code, so the game loads fast and uses no one else's pictures.
import * as THREE from 'three';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
};

function texture(c, color = false) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function speckle(g, w, h, amount, random, size = 2) {
  for (let i = 0; i < amount; i++) {
    const v = random() > 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${v},${v},${v},${random() * 0.09})`;
    g.fillRect(random() * w, random() * h, random() * size + 0.5, random() * size + 0.5);
  }
}

/** Turns a grey height picture into a normal map, which gives flat walls real depth in the light. */
function normalFrom(c, strength) {
  const { width: w, height: h } = c;
  const src = c.getContext('2d').getImageData(0, 0, w, h).data;
  const [out, g] = canvas(w, h);
  const image = g.createImageData(w, h);
  const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      image.data[i] = (dx / l) * 127 + 128;
      image.data[i + 1] = (dy / l) * 127 + 128;
      image.data[i + 2] = (1 / l) * 127 + 128;
      image.data[i + 3] = 255;
    }
  g.putImageData(image, 0, 0);
  return texture(out);
}

/** Four by four window bays. The wall is near white, so each building can have its own colour. */
export function facade() {
  const S = 1024, B = S / 4, r = rng(7);
  const [c, g] = canvas(S, S), [rough, q] = canvas(S, S), [high, n] = canvas(S, S), [light, e] = canvas(S, S);
  g.fillStyle = '#efe9df'; g.fillRect(0, 0, S, S);
  q.fillStyle = 'rgb(0,225,0)'; q.fillRect(0, 0, S, S);
  n.fillStyle = '#999'; n.fillRect(0, 0, S, S);
  e.fillStyle = '#000'; e.fillRect(0, 0, S, S);
  // Weathered plaster: soft stains and streaks under the sills.
  for (let i = 0; i < 90; i++) {
    const x = r() * S, y = r() * S, R = 30 + r() * 120;
    const s = g.createRadialGradient(x, y, 0, x, y, R);
    s.addColorStop(0, `rgba(120,95,70,${0.05 + r() * 0.07})`); s.addColorStop(1, 'rgba(120,95,70,0)');
    g.fillStyle = s; g.fillRect(x - R, y - R, R * 2, R * 2);
  }
  speckle(g, S, S, 26000, r); speckle(n, S, S, 16000, r);
  for (let j = 0; j < 4; j++) {
    // A moulding between the floors.
    const y = j * B;
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, y, S, 9);
    g.fillStyle = 'rgba(70,45,30,.35)'; g.fillRect(0, y + 9, S, 5);
    n.fillStyle = '#e4e4e4'; n.fillRect(0, y, S, 11);
    for (let i = 0; i < 4; i++) {
      const x = i * B, wx = x + 74, wy = y + 58, ww = 108, wh = 150;
      n.fillStyle = '#d6d6d6'; n.fillRect(wx - 14, wy - 14, ww + 28, wh + 28);
      g.fillStyle = '#fbf8f2'; g.fillRect(wx - 14, wy - 14, ww + 28, wh + 28);
      n.fillStyle = '#222'; n.fillRect(wx, wy, ww, wh);
      const glass = g.createLinearGradient(wx, wy, wx + ww, wy + wh);
      glass.addColorStop(0, '#2c4148'); glass.addColorStop(0.5, '#16242a'); glass.addColorStop(1, '#0d171c');
      g.fillStyle = glass; g.fillRect(wx, wy, ww, wh);
      q.fillStyle = 'rgb(0,22,60)'; q.fillRect(wx, wy, ww, wh);
      g.fillStyle = 'rgba(225,210,190,.35)'; g.fillRect(wx, wy, ww * (0.18 + r() * 0.2), wh);
      if (r() > 0.42) {
        const warm = ['#ffc877', '#ffd9a0', '#ffb35c', '#bfe0ff'][(r() * 4) | 0];
        const l = e.createLinearGradient(0, wy, 0, wy + wh);
        l.addColorStop(0, warm); l.addColorStop(1, '#6b3d12');
        e.fillStyle = l; e.fillRect(wx, wy, ww, wh);
      }
      for (const [G, col] of [[g, '#e9e2d5'], [n, '#8a8a8a'], [e, '#000']]) {
        G.fillStyle = col; G.fillRect(wx + ww / 2 - 4, wy, 8, wh); G.fillRect(wx, wy + 48, ww, 7);
      }
      q.fillStyle = 'rgb(0,150,0)'; q.fillRect(wx + ww / 2 - 4, wy, 8, wh);
      // Open wooden shutters.
      if (r() > 0.3) for (const sx of [wx - 50, wx + ww + 16]) {
        g.fillStyle = ['#4d6b5b', '#6e4a34', '#3f5f70'][(i + j) % 3]; g.fillRect(sx, wy, 34, wh);
        n.fillStyle = '#c4c4c4'; n.fillRect(sx, wy, 34, wh);
        for (let k = 6; k < wh - 4; k += 9) {
          g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(sx + 4, wy + k, 26, 3);
          n.fillStyle = '#777'; n.fillRect(sx + 4, wy + k, 26, 4);
        }
      }
      g.fillStyle = '#fffdf8'; g.fillRect(wx - 20, wy + wh + 12, ww + 40, 9);
      n.fillStyle = '#fff'; n.fillRect(wx - 20, wy + wh + 10, ww + 40, 12);
      const drip = g.createLinearGradient(0, wy + wh + 20, 0, y + B);
      drip.addColorStop(0, 'rgba(90,65,45,.22)'); drip.addColorStop(1, 'rgba(90,65,45,0)');
      g.fillStyle = drip; g.fillRect(wx - 10, wy + wh + 21, ww + 20, 28);
    }
  }
  return { map: texture(c, true), roughnessMap: texture(rough), normalMap: normalFrom(high, 2.6), emissiveMap: texture(light, true) };
}

/** Eight shop fronts in a row, with signs in Tigrinya. */
export function shops() {
  const W = 2048, H = 256, r = rng(21);
  const [c, g] = canvas(W, H), [rough, q] = canvas(W, H), [light, e] = canvas(W, H);
  const signs = [['እንዳ ቡን', '#7a2f1d'], ['እንዳ ባኒ', '#c98a1c'], ['ፎቶ', '#1b5e6b'], ['ሲነማ', '#8e1f3a'],
    ['መጽሓፍቲ', '#2d5a3d'], ['ጀላቶ', '#d9688a'], ['ክዳን', '#37476b'], ['ሻሂ', '#a5521e']];
  signs.forEach(([name, color], i) => {
    const x = i * 256;
    g.fillStyle = '#d8cdbb'; g.fillRect(x, 0, 256, H);
    q.fillStyle = 'rgb(0,200,0)'; q.fillRect(x, 0, 256, H);
    g.fillStyle = color; g.fillRect(x + 8, 10, 240, 54);
    g.fillStyle = '#fff4dc'; g.font = '700 38px "Noto Sans Ethiopic", Kefa, Nyala, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, x + 128, 39);
    e.fillStyle = color; e.globalAlpha = 0.55; e.fillRect(x + 8, 10, 240, 54); e.globalAlpha = 1;
    e.fillStyle = '#ffe9bd'; e.font = g.font; e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillText(name, x + 128, 39);
    const pane = (px, w) => {
      const s = g.createLinearGradient(0, 80, 0, 236);
      s.addColorStop(0, '#33454a'); s.addColorStop(1, '#18211f');
      g.fillStyle = s; g.fillRect(px, 80, w, 156);
      q.fillStyle = 'rgb(0,14,90)'; q.fillRect(px, 80, w, 156);
      const l = e.createLinearGradient(0, 80, 0, 236);
      l.addColorStop(0, '#ffd693'); l.addColorStop(1, '#8a5320');
      e.fillStyle = l; e.fillRect(px, 80, w, 156);
      for (let k = 0; k < 9; k++) {
        const col = ['#a33b20', '#d59a37', '#efe2c4', '#355d58', '#5a3424'][(r() * 5) | 0];
        const bw = 9 + r() * 15, bh = 12 + r() * 34, bx = px + 6 + r() * (w - 30), by = 176 + ((k % 2) * 48);
        for (const G of [g, e]) { G.fillStyle = col; G.fillRect(bx, by - bh + 8, bw, bh); }
      }
      for (const G of [g, e]) { G.fillStyle = '#2a1a11'; G.fillRect(px, 183, w, 4); }
    };
    pane(x + 14, 128); pane(x + 160, 78);
    g.fillStyle = '#4a2c1c';
    for (const [a, b, w2, h2] of [[8, 74, 240, 7], [8, 74, 7, 170], [142, 74, 18, 170], [240, 74, 8, 170], [8, 234, 240, 12]]) {
      g.fillRect(x + a, b, w2, h2); q.fillStyle = 'rgb(0,130,0)'; q.fillRect(x + a, b, w2, h2); e.fillStyle = '#000'; e.fillRect(x + a, b, w2, h2);
    }
    g.fillStyle = '#8b7d6c'; g.fillRect(x, 246, 256, 10);
  });
  speckle(g, W, H, 9000, r);
  return { map: texture(c, true), roughnessMap: texture(rough), emissiveMap: texture(light, true) };
}

export function asphalt() {
  const S = 1024, r = rng(3);
  const [c, g] = canvas(S, S), [rough, q] = canvas(S, S), [high, n] = canvas(512, 512);
  g.fillStyle = '#4a4745'; g.fillRect(0, 0, S, S);
  q.fillStyle = 'rgb(0,178,0)'; q.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) {
    const x = r() * S, y = r() * S, R = 40 + r() * 150, s = g.createRadialGradient(x, y, 0, x, y, R);
    const v = r() > 0.5 ? '20,16,14' : '120,110,100';
    s.addColorStop(0, `rgba(${v},.2)`); s.addColorStop(1, `rgba(${v},0)`);
    g.fillStyle = s; g.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  // Smooth, worn patches that catch the low sun.
  for (let i = 0; i < 26; i++) {
    const x = 150 + r() * (S - 300), y = 150 + r() * (S - 300), R = 50 + r() * 100, s = q.createRadialGradient(x, y, 0, x, y, R);
    s.addColorStop(0, 'rgba(0,70,0,.75)'); s.addColorStop(1, 'rgba(0,70,0,0)');
    q.fillStyle = s; q.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  speckle(g, S, S, 60000, r, 2.4);
  g.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    let x = r() * S, y = r() * S; g.strokeStyle = 'rgba(18,14,12,.28)'; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 12; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); }
    g.stroke();
  }
  n.fillStyle = '#808080'; n.fillRect(0, 0, 512, 512); speckle(n, 512, 512, 50000, r, 2.4);
  return { map: texture(c, true), roughnessMap: texture(rough), normalMap: normalFrom(high, 2.2) };
}

export function paving() {
  const S = 512, r = rng(5), [c, g] = canvas(S, S), [high, n] = canvas(S, S);
  g.fillStyle = '#6d6257'; g.fillRect(0, 0, S, S); n.fillStyle = '#444'; n.fillRect(0, 0, S, S);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const v = 168 + r() * 34, x = i * 64, y = j * 64;
    g.fillStyle = `rgb(${v + 12},${v},${v - 18})`; g.fillRect(x + 2, y + 2, 60, 60);
    n.fillStyle = `rgb(${190 + r() * 30},0,0)`; n.fillRect(x + 3, y + 3, 58, 58);
  }
  speckle(g, S, S, 16000, r);
  return { map: texture(c, true), normalMap: normalFrom(high, 1.6) };
}

export function soil() {
  const S = 512, r = rng(9), [c, g] = canvas(S, S);
  g.fillStyle = '#a5824f'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) {
    const x = r() * S, y = r() * S, R = 10 + r() * 60, s = g.createRadialGradient(x, y, 0, x, y, R);
    const v = ['121,128,62', '190,150,92', '118,82,48'][(r() * 3) | 0];
    s.addColorStop(0, `rgba(${v},.4)`); s.addColorStop(1, `rgba(${v},0)`); g.fillStyle = s; g.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  speckle(g, S, S, 20000, r, 3);
  return texture(c, true);
}

/** One palm frond, lying along the picture. */
export function frond() {
  const [c, g] = canvas(256, 128);
  g.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const x = 6 + i * 5.2, l = Math.sin((i / 46) * Math.PI * 0.86 + 0.25) * 58;
    for (const s of [-1, 1]) {
      g.strokeStyle = `hsl(${78 + (i % 5) * 5},${38 + (i % 3) * 6}%,${24 + (i % 4) * 5}%)`;
      g.lineWidth = 3.6; g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + 10, 64 + s * l * 0.5, x + 26, 64 + s * l); g.stroke();
    }
  }
  g.strokeStyle = '#8b8a4c'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 64); g.lineTo(246, 64); g.stroke();
  return texture(c, true);
}

/** A cluster of leaves or jacaranda flowers. */
export function leaves(hues) {
  const [c, g] = canvas(256, 256), r = rng(hues[0] + 1);
  for (let i = 0; i < 340; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 112, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d;
    g.fillStyle = `hsl(${hues[(r() * hues.length) | 0]},${36 + r() * 24}%,${28 + r() * 34}%)`;
    g.beginPath(); g.ellipse(x, y, 5 + r() * 8, 3 + r() * 4, r() * 3.14, 0, 6.283); g.fill();
  }
  return texture(c, true);
}

export function glow() {
  const [c, g] = canvas(128, 128), s = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  s.addColorStop(0, 'rgba(255,255,255,1)'); s.addColorStop(0.3, 'rgba(255,255,255,.4)'); s.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = s; g.fillRect(0, 0, 128, 128);
  return texture(c, true);
}
