// Áreas clicáveis de cada unidade sobre as renderizações oficiais.
// Coordenadas de 0 a 1 (fração da largura e da altura da imagem).
// O gerente pode marcar mais unidades pela própria tela ("Marcar unidades") e exportar.
const r = (x0, y0, x1, y1) => [[x0 / 1600, y0 / 900], [x1 / 1600, y0 / 900], [x1 / 1600, y1 / 900], [x0 / 1600, y1 / 900]];

export const FOTOS = [
  { id: 'frontal', arquivo: 'frontal.jpg', titulo: 'Fachada frontal · Torre I', legenda: 'Vista da Estrada Caminho dos Açores. À esquerda, os finais 01 (oeste/norte); à direita, os finais 02 (oeste/sul).' },
  { id: 'aerea', arquivo: 'aerea.jpg', titulo: 'Aérea · Torres I e II', legenda: 'As duas torres com a baía ao fundo.' },
  { id: 'entrada', arquivo: 'entrada.jpg', titulo: 'Entrada e embasamento', legenda: 'Acesso de pedestres, lojas e café.' },
  { id: 'integracao', arquivo: 'integracao.jpg', titulo: 'Jardim de integração', legenda: 'Praça central entre as torres.' },
  { id: 'piscina-a', arquivo: 'piscina-a.jpg', titulo: 'Piscina com vista mar', legenda: 'Espaço Acqua.' },
  { id: 'piscina-b', arquivo: 'piscina-b.jpg', titulo: 'Piscina e deck', legenda: 'Espaço Acqua.' },
];

export const MARCACOES = {
  frontal: {
    '1-401': r(615, 258, 800, 320),
    '1-402': r(805, 258, 1000, 320),
    '1-301': r(520, 335, 798, 428),
    '1-302': r(802, 335, 1088, 428),
    '1-201': r(508, 458, 798, 508),
    '1-202': r(802, 458, 1092, 508),
    '1-101': r(512, 514, 798, 575),
    '1-102': r(802, 514, 1088, 575),
  },
};
