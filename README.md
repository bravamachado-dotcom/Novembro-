# Espelho de vendas 3D · Vista Artefacto by KDS

Espelho de vendas que roda no navegador, feito só com ferramentas gratuitas:
Three.js + Vite, texturas e céu HDRI do Poly Haven (licença CC0), SunCalc para o sol real
e, opcionalmente, Supabase (plano gratuito) para a equipe compartilhar reservas.

## Rodar

```bash
npm install
npm run assets   # baixa as texturas e o céu do Poly Haven (só na primeira vez)
npm run dev      # abre em http://localhost:5173
npm run build    # gera a pasta dist/ para publicar
```

A pasta `dist/` pode ser publicada de graça no GitHub Pages, Netlify ou Vercel.

## O que tem

- **Fotos oficiais** (tela inicial): as renderizações da KDS em alta resolução, com as
  janelas clicáveis e coloridas pelo status. As 8 unidades de frente mar da Torre I já estão
  marcadas na fachada frontal. O gerente, logado, usa "Marcar unidades" para traçar as
  janelas em qualquer foto (clique nos cantos) e "Exportar" para salvar as áreas em
  `src/dados/marcacoes.js`.

- **Duas torres** com uma unidade clicável por janela, colorida pelo status:
  verde disponível, laranja reservado e cinza vendido. O botão "Cores de status"
  mostra o vidro como ficará na obra pronta.
- **Ficha** em gaveta lateral, com torre, andar, áreas, quartos, suítes, vagas, hobby box,
  fachada, vista oficial, valor de tabela, planta do caderno e simulador de parcelas
  (entrada, mensais e intermediárias semestrais ou anuais). Até as chaves o cliente paga
  sempre 50%, e o corretor redistribui esses 50% entre entrada, mensais e intermediárias.
  Os outros 50% ficam para as chaves ou o financiamento. O fluxo padrão é 15/20/15/50.
  O limite fica em `ATE_CHAVES`, no arquivo `src/dados/unidades.js`.
- **Painel** com o espelho por pavimento, o percentual vendido, filtros por tipologia e o
  botão "Destacar disponíveis".
- **Sol real** de Santo Antônio de Lisboa, controlado por hora e mês. A ficha mostra se o
  sol bate na unidade agora e quantas horas de sol direto ela tem no dia 21 do mês, já
  considerando a sombra das torres e do morro.
- **Câmeras** de frente (mar), lateral, fundos e aérea.
- **Hall, garagem e apartamento** por dentro, com pontos de visita no piso. A janela do
  apartamento mostra a vista calculada daquele andar e daquela fachada.
- **Reserva e venda**: o corretor reserva com o nome do cliente e um prazo de validade, e
  o gerente confirma a venda. Reservas vencidas voltam a ficar disponíveis sozinhas.

## Dados

- `src/dados/unidades.js`: a tabela de vendas de nov/26 (65 unidades). Para atualizar
  preços, altere esta lista.
- `src/dados/plantas.js`: gerado do caderno de plantas e do site oficial (vista, hobby box,
  área total com vagas). Dez unidades não têm página própria no caderno: 1-102, 1-201,
  1-203, 1-205, 1-301, 2-303, 2-306, 2-307, 2-308 e 2-602. Para elas aparece a planta da
  unidade equivalente da mesma prumada, com um aviso na ficha.
- `public/plantas/<torre>-<unidade>.jpg`: plantas do caderno. Os duplex têm também
  `-sup.jpg` (mezanino).
- `src/config.js`: coordenadas, fuso e validade padrão da reserva.

## Vista real com drone

Coloque uma foto 360° (equirretangular, 2:1) em `public/vistas/<torre>-<andar>.jpg`.
Exemplo: `public/vistas/1-3.jpg` é o 3º andar da Torre I. Quando a foto existe, ela
substitui a vista calculada dentro do apartamento.

## Reservas compartilhadas (Supabase gratuito)

Sem configuração, o sistema roda em modo demonstração e salva os dados só no navegador.
Para a equipe toda compartilhar:

1. Crie um projeto em supabase.com (plano Free).
2. No SQL Editor, rode `supabase/schema.sql` e depois `supabase/seed_status.sql`.
3. Em Authentication › Users, crie os usuários. Para cada um, insira uma linha em
   `public.perfis` (`id` do usuário, `nome`, `papel` = `corretor` ou `gerente`).
4. Copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e
   `VITE_SUPABASE_ANON_KEY` (Project Settings › API). Rode `npm run build` de novo.

As regras ficam no banco, não no navegador:
- só reserva quem está logado;
- só o gerente confirma venda;
- só quem reservou, ou o gerente, cancela a reserva.

Quem não está logado (o cliente no stand) vê só as cores, sem o nome de clientes.
Todas as ações ficam registradas na tabela `historico`.
