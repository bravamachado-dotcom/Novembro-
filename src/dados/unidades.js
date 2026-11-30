// Tabela de vendas "Vista Artefacto by KDS" (nov/26), transcrita do PDF da construtora.
// Colunas: torre | fachada | unidade | duplex | suítes | área privativa apto | área privativa total | vagas | status inicial | valor de venda
// Status inicial: D disponível, R reservado, V vendido. Unidades vendidas não têm valor publicado.
const T = `
1|Oeste/Norte|101||3|284.68|325.25|3|R|8666407.87
1|Oeste/Sul|102||3|285.91|315.31|2|D|8359679.16
1|Oeste/Norte|201||3|284.68|325.90|3|V|
1|Oeste/Sul|202||3|285.91|327.48|3|D|8867466.27
1|Oeste/Norte|301|d|4|390.05|442.59|4|V|
1|Oeste/Sul|302|d|4|393.26|446.08|4|D|12373430.99
1|Oeste/Norte|401||4|369.41|422.23|4|D|12092336.78
1|Oeste/Sul|402||4|371.85|413.42|3|D|11829555.13
1|Norte/Leste/Sul|403||3|312.79|354.36|3|D|9561328.15
1|Norte|103||2|125.02|152.86|2|R|2937351.84
1|Sul|104||2|123.05|152.10|2|D|2833608.41
1|Norte|105||3|187.56|217.84|2|D|4261493.56
1|Sul|106||3|186.17|216.47|2|D|4120497.53
1|Norte|203||2|125.02|142.38|1|V|
1|Sul|204||2|123.05|151.25|2|D|2939234.97
1|Norte|205||3|187.56|216.90|2|D|4579874.58
1|Sul|206||3|186.17|215.50|2|D|4350881.73
1|Norte|303|d|3|191.17|221.21|2|D|4468560.11
1|Sul|304|d|3|188.75|218.79|2|D|4630000.35
1|Norte|305|d|4|276.38|317.95|3|D|6405087.05
1|Sul|306|d|4|275.11|316.68|3|D|6687769.92
2|Oeste/Norte|101||3|211.83|238.42|2|D|4308582.70
2|Oeste/Sul|102||3|206.14|232.53|2|D|4061874.77
2|Oeste/Norte|201||3|178.09|216.98|3|D|3812533.64
2|Oeste/Sul|202||3|178.12|217.39|3|D|3680236.27
2|Oeste/Norte|301||3|178.09|216.98|3|D|4182521.73
2|Oeste/Sul|302||3|178.12|218.24|3|D|4119882.19
2|Oeste/Norte|401||3|178.09|216.98|3|R|4443891.88
2|Oeste/Sul|402||3|178.12|217.01|3|D|4255917.75
2|Oeste/Norte|501||3|178.09|217.28|3|V|
2|Oeste/Sul|502||3|178.12|217.16|3|D|4373280.61
2|Oeste/Norte|601||3|248.47|300.14|4|D|6574674.51
2|Oeste/Sul|602||3|248.47|276.22|2|D|6361066.55
2|Norte|103||2|161.83|188.80|2|D|3085516.59
2|Sul|104||2|156.45|183.42|2|D|2998544.38
2|Norte|203||2|131.22|159.89|2|D|2930228.05
2|Sul|204||2|131.21|158.76|2|D|2917369.54
2|Norte|303||2|131.22|146.79|1|D|2803471.17
2|Sul|304||2|131.21|157.86|2|D|2988166.23
2|Norte|403||2|131.22|157.69|2|D|2951026.83
2|Sul|404||2|131.21|158.13|2|R|3137666.40
2|Norte|503||2|131.22|157.81|2|V|
2|Sul|504||2|131.21|158.05|2|D|3165500.34
2|Norte/Leste|603||2|193.35|220.28|2|D|4077265.26
2|Sul/Leste|604||2|195.66|222.16|2|D|4073414.28
2|Norte|105||1|71.54|84.04|1|R|1309199.06
2|Sul|106||1|69.30|81.80|1|D|1244752.30
2|Norte|107||1|72.21|84.71|1|D|1320694.89
2|Sul|108||1|70.02|82.52|1|D|1256549.06
2|Norte|205||1|59.43|71.93|1|D|1191152.89
2|Sul|206||1|59.33|71.83|1|D|1157493.30
2|Norte|207||1|60.59|73.09|1|D|1212411.30
2|Sul|208||1|60.59|73.09|1|R|1179843.42
2|Norte|305||1|59.43|71.93|1|D|1223083.02
2|Sul|306||1|59.33|74.58|1|D|1215367.49
2|Norte|307||1|60.59|76.06|1|D|1284236.44
2|Sul|308||1|60.59|76.01|1|D|1276135.46
2|Norte|405||1|59.43|75.56|1|D|1357438.17
2|Sul|406||1|59.33|75.46|1|D|1319943.24
2|Norte|407||1|60.59|76.84|1|V|
2|Sul|408||1|60.59|73.09|1|D|1306171.46
2|Norte|505||1|59.43|86.78|2|D|1512527.67
2|Sul|506||1|59.33|74.58|1|D|1345012.59
2|Norte|507||1|60.59|76.06|1|D|1410367.04
2|Sul|508||1|60.59|76.07|1|D|1373106.38
`;

import { EXTRAS } from './plantas.js';

const STATUS = { D: 'disponivel', R: 'reservado', V: 'vendido' };
export const COBERTURA = { 1: 4, 2: 6 }; // andar da cobertura em cada torre

// Planos de pagamento da tabela (percentuais do valor de venda).
// As unidades grandes de frente mar da Torre I não têm parcela de chaves.
export const PLANOS = {
  padrao: { entrada: 15, mensais: 20, nMensais: 48, periodicas: 15, nPeriodicas: 7, periodo: 'semestrais', chaves: 50 },
  semChaves: { entrada: 15, mensais: 35, nMensais: 48, periodicas: 50, nPeriodicas: 7, periodo: 'semestrais', chaves: 0 },
};
const SEM_CHAVES = new Set(['1-101', '1-102', '1-201', '1-202', '1-301', '1-302', '1-401', '1-402', '1-403']);

export const UNIDADES = T.trim().split('\n').map((l) => {
  const [torre, fachada, num, duplex, suites, areaApto, areaTotal, vagas, st, valor] = l.split('|');
  const t = +torre, n = +num, andar = Math.floor(n / 100);
  const id = `${t}-${num}`;
  return {
    id, torre: t, numero: num, andar, final: n % 100,
    fachada, fachadas: fachada.split('/').map((s) => s.trim().toLowerCase()),
    duplex: duplex === 'd', cobertura: andar === COBERTURA[t],
    suites: +suites, quartos: +suites, // todos os dormitórios do empreendimento são suítes
    areaApto: +areaApto, areaTotal: +areaTotal, vagas: +vagas,
    statusInicial: STATUS[st], valor: valor ? +valor : null,
    plano: SEM_CHAVES.has(id) ? 'semChaves' : 'padrao',
    ...EXTRAS[id],
  };
});

export const porId = Object.fromEntries(UNIDADES.map((u) => [u.id, u]));

export function tipologia(u) {
  if (u.cobertura) return `Cobertura ${u.suites} suítes`;
  return `${u.suites} ${u.suites === 1 ? 'suíte' : 'suítes'}${u.duplex ? ' duplex' : ''}`;
}

// Classificação oficial de vista (site da KDS).
export const vista = (u) => u.vistas.join(' · ');

export const nomeTorre = (t) => (t === 1 ? 'Torre I' : 'Torre II');
export const brl = (v) => v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const m2 = (v) => `${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} m²`;
