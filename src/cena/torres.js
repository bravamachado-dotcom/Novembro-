import * as THREE from 'three';
import { UNIDADES } from '../dados/unidades.js';
import { pbr, simples, vidroUnidade } from './materiais.js';

// Eixos: x = leste, z = sul, y = altura (metros). O mar fica a oeste (x negativo).
const PE = 3.24;      // pé-direito entre lajes (corte esquemático)
const LAJE = 0.32;
const TERRACO = 2.6;  // balanço das lajes além da fachada

// Cada pavimento é dividido em segmentos de oeste para leste. Um segmento tem
// uma unidade ao norte e outra ao sul, ou uma única que atravessa o prédio.
export const TORRES = {
  1: {
    nome: 'Torre I', x: -26, base: 0, terreo: 4.6, prof: 24,
    niveis: [ // andar da unidade -> níveis ocupados, segmentos [largura, finais]
      { andar: 1, niveis: [1], seg: [[22, '01', '02'], [10, '03', '04'], [14, '05', '06']] },
      { andar: 2, niveis: [2], seg: [[22, '01', '02'], [10, '03', '04'], [14, '05', '06']] },
      { andar: 3, niveis: [3, 4], seg: [[22, '01', '02'], [10, '03', '04'], [14, '05', '06']] },
      { andar: 4, niveis: [5], seg: [[22, '01', '02'], [14, '03']], recuo: 3 },
    ],
  },
  2: {
    nome: 'Torre II', x: 46, base: 5, terreo: 8.2, prof: 22,
    niveis: [1, 2, 3, 4, 5].map((a) => ({ andar: a, niveis: [a], seg: [[15, '01', '02'], [11, '03', '04'], [5.6, '05', '06'], [5.6, '07', '08']] }))
      .concat([{ andar: 6, niveis: [6], seg: [[20, '01', '02'], [16, '03', '04']], recuo: 1.5 }]),
  },
};

export const NORMAIS = {
  norte: new THREE.Vector3(0, 0, -1), sul: new THREE.Vector3(0, 0, 1),
  leste: new THREE.Vector3(1, 0, 0), oeste: new THREE.Vector3(-1, 0, 0),
};

const yNivel = (t, n) => t.base + t.terreo + (n - 1) * PE;

export function construirTorres(cena) {
  const grupo = new THREE.Group();
  const unidades = {};       // id -> mesh
  const obstaculos = [];     // para o teste de sombra do sol
  const matLaje = pbr('fachada', { repeat: [8, 1], color: 0xe9e2d6 });
  const matMadeira = pbr('madeira', { repeat: [1, 2], color: 0xc9956a, roughness: 0.9 });
  const matConcreto = pbr('fachada', { repeat: [12, 1], color: 0xd9d2c4 });
  const matJardim = pbr('grama', { repeat: [10, 0.4], color: 0x6f8f4a });
  const matGuarda = new THREE.MeshPhysicalMaterial({ color: 0xcfe6ee, transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0 });
  const matFolha = simples(0x4f7a3a, { roughness: 0.9 });
  const folhas = [];

  const caixa = (w, h, d, mat, x, y, z, g = grupo, sombra = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = true;
    g.add(m); return m;
  };

  for (const [tid, t] of Object.entries(TORRES)) {
    const torre = new THREE.Group(); torre.name = `torre-${tid}`; grupo.add(torre);
    const comp = t.niveis[0].seg.reduce((s, x) => s + x[0], 0);
    const x0 = t.x - comp / 2;
    const D = t.prof;

    // Embasamento em concreto ripado e pilotis com fachada de vidro e madeira.
    caixa(comp + 10, t.terreo - 0.2, D + 10, matConcreto, t.x, t.base + (t.terreo - 0.2) / 2 - 0.1, 0, torre);
    caixa(comp - 6, 2.6, D - 6, new THREE.MeshPhysicalMaterial({ color: 0x9fb7c4, roughness: 0.05, transparent: true, opacity: 0.6 }), t.x, t.base + 1.3, 0, torre, false);
    for (let i = 0; i < 6; i++) caixa(0.9, 2.6, 0.9, matMadeira, x0 + 4 + i * (comp - 8) / 5, t.base + 1.3, D / 2 - 3, torre);
    caixa(comp + 10.4, 0.7, 1.2, matJardim, t.x, t.base + t.terreo - 0.1, D / 2 + 4.6, torre);
    caixa(comp + 10.4, 0.7, 1.2, matJardim, t.x, t.base + t.terreo - 0.1, -D / 2 - 4.6, torre);

    let topo = 0;
    for (const nv of t.niveis) {
      const larg = nv.seg.reduce((s, x) => s + x[0], 0);
      const xi = x0 + (nv.recuo ? 0 : 0);
      const n0 = nv.niveis[0], nN = nv.niveis.at(-1);
      // Lajes de cada nível com terraço em balanço, jardineira e guarda-corpo.
      for (const n of nv.niveis) {
        const y = yNivel(t, n);
        const balanco = TERRACO + (n % 2 ? 0 : 0.8);
        const lw = larg + balanco * 2, ld = D + balanco * 2;
        const cx = xi + larg / 2;
        obstaculos.push(caixa(lw, LAJE, ld, matLaje, cx, y, 0, torre));
        for (const s of [-1, 1]) {
          caixa(lw, 0.55, 0.7, matJardim, cx, y + 0.42, s * (ld / 2 - 0.35), torre);
          caixa(lw - 1.4, 1.05, 0.04, matGuarda, cx, y + 0.7, s * (ld / 2 - 0.9), torre, false);
          for (let k = 0; k < lw / 1.6; k++) folhas.push([xi - balanco + k * 1.6 + Math.random(), y + 0.75, s * (ld / 2 - 0.35), 0.5 + Math.random() * 0.4]);
        }
        caixa(0.7, 0.55, ld, matJardim, xi - balanco + 0.35, y + 0.42, 0, torre);
        caixa(0.04, 1.05, ld - 1.4, matGuarda, xi - balanco + 0.9, y + 0.7, 0, torre, false);
      }
      // Unidades: volume de vidro por unidade, clicável.
      const yb = yNivel(t, n0) + LAJE / 2;
      const alt = (nN - n0 + 1) * PE - LAJE;
      let xs = xi;
      for (const [w, ...finais] of nv.seg) {
        const lados = finais.length === 1 ? [[-D / 2, D / 2]] : [[-D / 2, -0.1], [0.1, D / 2]];
        finais.forEach((f, i) => {
          const id = `${tid}-${nv.andar}${f}`;
          const [za, zb] = lados[i];
          const geo = new THREE.BoxGeometry(w - 0.3, alt, zb - za);
          const m = new THREE.Mesh(geo, vidroUnidade(w, alt));
          m.position.set(xs + w / 2, yb + alt / 2, (za + zb) / 2);
          m.castShadow = true; m.receiveShadow = true;
          m.userData = { id, torre: +tid, larg: w, alt, prof: zb - za };
          torre.add(m); unidades[id] = m; obstaculos.push(m);
        });
        // Painéis de madeira nas divisas entre segmentos, como nos renders.
        for (const s of [-1, 1]) caixa(1.1, alt, 0.25, matMadeira, xs + w - 0.55, yb + alt / 2, s * (D / 2 + 0.13), torre);
        xs += w;
      }
      topo = Math.max(topo, yNivel(t, nN + 1));
      // Laje no topo desta faixa, para a parte que fica descoberta quando a de cima é recuada.
      if (nv !== t.niveis.at(-1)) obstaculos.push(caixa(larg + 2 * TERRACO, LAJE - 0.04, D + 2 * TERRACO, matLaje, xi + larg / 2, topo - 0.02, 0, torre));
      // Laje de cobertura sobre o último nível desta faixa, quando o próximo é menor.
      if (nv === t.niveis.at(-1)) {
        obstaculos.push(caixa(larg + 1.2, LAJE + 0.3, D + 1.2, matLaje, xi + larg / 2, topo, 0, torre));
        caixa(larg - 2, 1.0, D - 4, matLaje, xi + larg / 2 - 1, topo + 0.6, 0, torre);
        for (const cx of [0.2, 0.5, 0.8]) caixa(1.4, 2.6, 1.4, matLaje, xi + larg * cx, topo + 1.4, -D / 4, torre);
      }
    }
    // Pilares dos pilotis.
    for (let i = 0; i <= 5; i++) for (const z of [-D / 2 + 2, D / 2 - 2]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, t.terreo, 16), matLaje);
      p.position.set(x0 + 2 + i * (comp - 4) / 5, t.base + t.terreo / 2, z); p.castShadow = true; torre.add(p);
    }
  }

  // Vegetação das jardineiras em instâncias (leve para celular).
  const geoFolha = new THREE.IcosahedronGeometry(1, 0);
  const inst = new THREE.InstancedMesh(geoFolha, matFolha, folhas.length);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion();
  folhas.forEach(([x, y, z, s], i) => {
    q.setFromEuler(new THREE.Euler(Math.random(), Math.random() * 6, 0));
    mtx.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s * 1.2, s * 0.6, s * 0.8));
    inst.setMatrixAt(i, mtx);
  });
  inst.castShadow = true; inst.receiveShadow = true;
  grupo.add(inst);

  cena.add(grupo);
  return { grupo, unidades, obstaculos };
}

// Ponto no meio da fachada principal da unidade (para câmera, vista e sol).
export function fachadaPrincipal(u) {
  return u.fachadas.includes('oeste') ? 'oeste' : u.fachadas[0];
}

export function pontoFachada(mesh, fachada, afastar = 0.6) {
  const n = NORMAIS[fachada];
  const { larg, prof } = mesh.userData;
  const p = mesh.position.clone();
  p.x += n.x * (larg / 2 + afastar);
  p.z += n.z * (prof / 2 + afastar);
  return p;
}

export function alturaPiso(mesh) {
  return mesh.position.y - mesh.userData.alt / 2;
}

export { UNIDADES };
