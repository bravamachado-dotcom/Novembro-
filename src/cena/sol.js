import * as THREE from 'three';
import SunCalc from 'suncalc';
import { CONFIG } from '../config.js';
import { NORMAIS, pontoFachada } from './torres.js';

// Data local do empreendimento (UTC-3) -> Date em UTC.
export function dataLocal(mes, minutos, ano = new Date().getFullYear(), dia = 21) {
  minutos = Math.floor(minutos);
  const h = Math.floor(minutos / 60), m = minutos % 60;
  return new Date(Date.UTC(ano, mes - 1, dia, h - CONFIG.fusoUTC, m));
}

// Direção do sol (vetor unitário apontando PARA o sol) nos eixos da cena.
export function direcaoSol(data) {
  const p = SunCalc.getPosition(data, CONFIG.latitude, CONFIG.longitude);
  // SunCalc: azimute 0 = sul, positivo para oeste. Cena: x = leste, z = sul.
  const c = Math.cos(p.altitude);
  return { dir: new THREE.Vector3(-Math.sin(p.azimuth) * c, Math.sin(p.altitude), Math.cos(p.azimuth) * c), altitude: p.altitude };
}

export function horariosSol(mes) {
  const t = SunCalc.getTimes(dataLocal(mes, 720), CONFIG.latitude, CONFIG.longitude);
  const fmt = (d) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
  return { nascer: fmt(t.sunrise), por: fmt(t.sunset) };
}

const ray = new THREE.Raycaster();

// O sol bate na unidade? Testa cada fachada: sol à frente dela e nada no caminho.
export function solNaUnidade(u, mesh, data, obstaculos) {
  const { dir, altitude } = direcaoSol(data);
  if (altitude <= 0.01) return { sol: false, fachadas: [] };
  const fachadas = u.fachadas.filter((f) => {
    if (NORMAIS[f].dot(dir) < 0.06) return false;
    // Dois pontos: o vidro perto do piso e a borda do terraço.
    const piso = mesh.position.y - mesh.userData.alt / 2;
    return [[0.2, 0.7], [2.3, 1.2]].some(([afastar, alt]) => {
      const origem = pontoFachada(mesh, f, afastar);
      origem.y = piso + alt;
      ray.set(origem, dir); ray.far = 600;
      return !ray.intersectObjects(obstaculos, false).some((h) => h.object !== mesh);
    });
  });
  return { sol: fachadas.length > 0, fachadas };
}

// Horas de sol diretas na unidade no dia 21 do mês escolhido.
export function horasDeSol(u, mesh, mes, obstaculos) {
  let passos = 0, janelas = [], ini = null;
  for (let min = 300; min <= 1230; min += 15) {
    const ok = solNaUnidade(u, mesh, dataLocal(mes, min), obstaculos).sol;
    if (ok) { passos++; if (ini == null) ini = min; }
    else if (ini != null) { janelas.push([ini, min]); ini = null; }
  }
  if (ini != null) janelas.push([ini, 1230]);
  const hh = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}h${String(m % 60).padStart(2, '0')}`;
  return { horas: passos * 0.25, faixas: janelas.map(([a, b]) => `${hh(a)} às ${hh(b)}`) };
}
