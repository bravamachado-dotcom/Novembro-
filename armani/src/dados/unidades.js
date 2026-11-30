import { CONFIG } from '../config.js';

// Fase atual: só as unidades Tipo 2 de 317 m², do 10º ao 22º andar, 2 por andar.
// Final 01 fica no lado norte (vista da Praia Central) e final 02 no lado sul
// (vista da Barra Sul e do Molhe). Os dois têm frente para o mar (leste).
// Ajuste aqui quando a tabela oficial chegar: status inicial, suítes, vagas e valor.
export const FASE = { de: 10, ate: 22 };

// Dados ainda não informados pela construtora ficam null e aparecem como "a confirmar".
const TIPO2 = { area: 317, suites: null, quartos: null, vagas: null };

// Status inicial por unidade (D disponível, R reservado, V vendido). Sem tabela, tudo disponível.
const STATUS_INICIAL = {}; // exemplo: { '1201': 'R', '1502': 'V' }
const STATUS = { D: 'disponivel', R: 'reservado', V: 'vendido' };

const FINAIS = {
  1: { fachadas: ['leste', 'norte'], fachada: 'Leste/Norte', vista: 'Mar e Praia Central' },
  2: { fachadas: ['leste', 'sul'], fachada: 'Leste/Sul', vista: 'Mar, Barra Sul e Molhe' },
};

export const UNIDADES = [];
for (let andar = FASE.de; andar <= FASE.ate; andar++) {
  for (const final of [1, 2]) {
    const numero = `${andar}0${final}`;
    UNIDADES.push({
      id: numero, numero, andar, final,
      tipologia: 'Tipo 2', ...TIPO2, ...FINAIS[final],
      valor: TIPO2.area * CONFIG.precoM2,
      statusInicial: STATUS[STATUS_INICIAL[numero] || 'D'],
    });
  }
}
export const porId = Object.fromEntries(UNIDADES.map((u) => [u.id, u]));

// Faixas da torre (82 pavimentos), conforme a imagem de tipologias da Embraed.
// Os limites entre faixas são aproximados; só a faixa Tipo 2 está à venda.
export const FAIXAS = [
  { nome: 'Embasamento e lazer', de: 1, ate: 3, tipo: 'base' },
  { nome: 'Beach Houses', de: 4, ate: 9, tipo: 'beach', area: '520 m²' },
  { nome: 'Tipo 2', de: 10, ate: 22, tipo: 'fase', area: '317 m²' },
  { nome: 'Duplex', de: 23, ate: 24, tipo: 'duplex', area: '614 a 717 m²' },
  { nome: 'Tipo 1', de: 25, ate: 41, tipo: 'tipo', area: '317 a 340 m²' },
  { nome: 'Duplex', de: 42, ate: 43, tipo: 'duplex', area: '614 a 717 m²' },
  { nome: 'Tipo 1', de: 44, ate: 60, tipo: 'tipo', area: '317 a 340 m²' },
  { nome: 'Duplex e Gardens', de: 61, ate: 70, tipo: 'duplex', area: '415 a 717 m²' },
  { nome: 'Penthouses', de: 71, ate: 77, tipo: 'pent', area: '582 a 634 m²' },
  { nome: 'Coroamento', de: 78, ate: 82, tipo: 'topo' },
];
export const faixaDe = (andar) => FAIXAS.find((f) => andar >= f.de && andar <= f.ate);

export const brl = (v) => v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const mi = (v) => `R$ ${(v / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mi`;
export const m2 = (v) => `${v.toLocaleString('pt-BR')} m²`;
