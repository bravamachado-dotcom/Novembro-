// Baixa do Poly Haven (CC0, gratuito) as texturas e o céu usados no espelho.
// Uso: npm run assets
import { mkdir, writeFile, access } from 'node:fs/promises';
import { dirname } from 'node:path';
import { execFileSync } from 'node:child_process';

// curl respeita proxy corporativo (HTTPS_PROXY); o fetch do Node 22 não.
const pegar = (url) => execFileSync('curl', ['-sSfL', url], { maxBuffer: 1 << 28 });
const json = (url) => JSON.parse(pegar(url).toString());

const TEXTURAS = {
  fachada: 'beige_wall_001',
  madeira: 'oak_veneer_01',
  piso: 'laminate_floor_02',
  concreto: 'concrete_floor_02',
  garagem: 'concrete_floor_worn_001',
  marmore: 'marble_01',
  grama: 'aerial_grass_rock',
  parede: 'white_plaster_02',
  areia: 'aerial_beach_01',
  pedra: 'white_sandstone_blocks_02', // embasamento em pedra clara, como nos renders
  ripado: 'wood_planks', // painéis de madeira da fachada
};
const CEU = 'kloofendal_48d_partly_cloudy_puresky';
const RES = '1k';

async function baixar(url, destino) {
  try { await access(destino); return; } catch {}
  await mkdir(dirname(destino), { recursive: true });
  await writeFile(destino, pegar(url));
  console.log('ok', destino);
}

for (const [apelido, id] of Object.entries(TEXTURAS)) {
  const f = json(`https://api.polyhaven.com/files/${id}`);
  const mapas = { diff: f.Diffuse, nor: f.nor_gl, rough: f.Rough };
  for (const [k, m] of Object.entries(mapas)) {
    const url = m?.[RES]?.jpg?.url;
    if (url) await baixar(url, `public/assets/tex/${apelido}/${k}.jpg`);
  }
}
const ceu = json(`https://api.polyhaven.com/files/${CEU}`);
await baixar(ceu.hdri['2k'].hdr.url, 'public/assets/ceu.hdr');
