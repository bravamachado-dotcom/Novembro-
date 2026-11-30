import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const cache = {};
const BASE = import.meta.env.BASE_URL + 'assets/tex/';

// Material PBR com as texturas do Poly Haven (cor, normal e rugosidade).
export function pbr(nome, { repeat = [1, 1], color = 0xffffff, roughness = 1, metalness = 0, normalScale = 1, envMapIntensity = 1, rotation = 0 } = {}) {
  const key = `${nome}:${repeat}:${color}:${rotation}`;
  if (cache[key]) return cache[key];
  const carregar = (arq, srgb) => {
    const t = loader.load(`${BASE}${nome}/${arq}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
    t.rotation = rotation;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return (cache[key] = new THREE.MeshStandardMaterial({
    map: carregar('diff', true), normalMap: carregar('nor'), roughnessMap: carregar('rough'),
    normalScale: new THREE.Vector2(normalScale, normalScale), color, roughness, metalness, envMapIntensity,
  }));
}

export const COR_STATUS = { disponivel: 0x2fa45a, reservado: 0xef8a1f, vendido: 0x8d969e };

// Caixilhos desenhados num canvas, multiplicados pela cor do vidro.
let texCaixilho;
function caixilho() {
  if (texCaixilho) return texCaixilho;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#2b2f33';
  g.fillRect(0, 0, 9, 128); g.fillRect(119, 0, 9, 128);
  g.fillRect(0, 0, 128, 8); g.fillRect(0, 118, 128, 10);
  g.fillRect(60, 0, 6, 128);
  g.fillStyle = 'rgba(255,255,255,.35)'; // reflexo suave no vidro
  g.beginPath(); g.moveTo(14, 112); g.lineTo(44, 14); g.lineTo(56, 14); g.lineTo(26, 112); g.fill();
  texCaixilho = new THREE.CanvasTexture(c);
  texCaixilho.colorSpace = THREE.SRGBColorSpace;
  texCaixilho.wrapS = texCaixilho.wrapT = THREE.RepeatWrapping;
  return texCaixilho;
}

export function vidroUnidade(larg, alt) {
  const map = caixilho().clone();
  map.needsUpdate = true;
  map.repeat.set(Math.max(1, Math.round(larg / 2.4)), Math.max(1, Math.round(alt / 3)));
  return new THREE.MeshPhysicalMaterial({
    map, color: COR_STATUS.disponivel, emissive: COR_STATUS.disponivel, emissiveIntensity: 0.18,
    roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.9, envMapIntensity: 1.4, clearcoat: 0.6,
  });
}

export const simples = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
