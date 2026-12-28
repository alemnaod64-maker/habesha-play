/** Destination boards on the buses: a lit board above the windscreen, route bands on both sides and a number at the back. */
import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();
function board(lines: string[], w: number, h: number, bg: string, ink: string, glow: boolean) {
  const k = `${lines.join('|')}${w}${h}${bg}${ink}`, old = cache.get(k); if (old) return old;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const d = c.getContext('2d')!;
  d.fillStyle = bg; d.fillRect(0, 0, w, h); d.strokeStyle = 'rgba(255,255,255,.25)'; d.lineWidth = 4; d.strokeRect(4, 4, w - 8, h - 8);
  d.fillStyle = ink; d.textAlign = 'center'; d.textBaseline = 'middle'; if (glow) { d.shadowColor = ink; d.shadowBlur = 14; }
  const size = (h * 0.62) / lines.length; lines.forEach((t, i) => { d.font = `800 ${Math.round(size)}px 'Noto Sans Ethiopic', sans-serif`; d.fillText(t, w / 2, (h / lines.length) * (i + 0.5) + 2, w - 30); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; cache.set(k, t); return t;
}
const plane = (map: THREE.Texture, w: number, h: number, lit: number) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lit, roughness: 0.5 }));
/** `to` is where the bus goes, in English and in Ge'ez letters; `route` its number. The bus front is +z. */
export function busSigns(to: [string, string], route: string) {
  const g = new THREE.Group();
  const front = plane(board([`${route}  ${to[0].toUpperCase()}`, to[1]], 512, 128, '#111418', '#ffb43a', true), 2.1, 0.5, 0.9); front.position.set(0, 2.5, 4.53); g.add(front);
  const back = plane(board([route], 128, 96, '#111418', '#ffb43a', true), 0.6, 0.42, 0.9); back.position.set(0, 2.5, -4.53); back.rotation.y = Math.PI; g.add(back);
  const band = board([`${to[0]} · ${to[1]}`], 1024, 96, '#ffffff', '#0b2a66', false);
  for (const s of [-1, 1]) { const m = plane(band, 5.2, 0.42, 0.15); m.position.set(s * 1.265, 1.72, 0.2); m.rotation.y = s * Math.PI / 2; g.add(m); }
  return g;
}
