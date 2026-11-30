# Espelho de vendas 3D · Armani Residences by Embraed

Este é o espelho da torre única do Armani Residences, na Barra Sul (Balneário Camboriú).
Usa o mesmo motor do Vista Artefacto, com Three.js, Vite, texturas e céu do Poly Haven (CC0) e SunCalc.

## Rodar (na raiz do repositório)

```bash
npm install
npm run armani          # abre em http://localhost:5173
npm run armani:build    # gera armani/dist-armani/
npm run publicar:armani # gera docs/armani/ para o GitHub Pages
```

## O que tem

- **Renders oficiais** (tela inicial): frente mar, aérea e tipologias, com as 26 janelas do
  Tipo 2 marcadas, clicáveis e coloridas pelo status. Dá para alternar entre o zoom na fase e a torre inteira.
  As marcações ficam em `armani/src/ui/foto.js` (lista `FOTOS`, campo `faixa`, em pixels de
  cada imagem). Para trocar por um render em alta resolução, substitua o arquivo em
  `public/assets/armani/` e multiplique os números pela nova escala.
- **Torre de 82 pavimentos** modelada a partir da imagem de tipologias da Embraed:
  embasamento, Beach Houses, Tipo 2, Duplex, Tipo 1, Penthouses e coroamento em madeira.
  Os limites entre as faixas são aproximados.
- **Fase atual**: só o Tipo 2 de 317 m², do 10º ao 22º andar, com 2 unidades por andar
  (26 unidades). Final 01 fica ao norte, com vista da Praia Central. Final 02 fica ao sul,
  com vista da Barra Sul e do Molhe. Cada janela dessas é clicável e colorida pelo status.
- **Painel** só com a fase atual: percentual vendido, VGV vendido, filtros (final 01 ou 02,
  andares baixos ou altos) e "Destacar disponíveis".
- **Ficha** com valor de tabela de sócio-fundador (R$ 50 mil/m², ou R$ 15,85 mi por unidade)
  e o **simulador de 100% em 18 mensais direto com a construtora**: parcela, primeira e
  última, quantas parcelas estarão pagas no lançamento previsto e a tabela prevista de
  R$ 110 mil/m².
- **Sol real** da Barra Sul por hora e mês, com a sombra da torre e dos prédios vizinhos.
- **Câmeras**: fase 10º–22º, frente (mar), lateral, fundos e aérea. Também dá para entrar no
  hall, na garagem e no apartamento, com a vista calculada daquele andar.
- **Reserva e venda**: o corretor reserva e o gerente confirma a venda, como no Vista Artefacto.

## Ainda falta da construtora

Edite `armani/src/dados/unidades.js` quando chegarem:
- quartos, suítes e vagas do Tipo 2, que hoje aparecem como "a confirmar";
- status inicial de cada unidade (`STATUS_INICIAL`) e valores diferentes por andar, se houver.

Arquivos opcionais em `public/assets/armani/`:
- `plantas/tipo2-01.jpg` e `plantas/tipo2-02.jpg`: plantas oficiais. Sem elas aparece uma planta ilustrativa.
- `vistas/<andar>.jpg`: foto 360° de drone (equirretangular 2:1) daquele andar, por exemplo `vistas/15.jpg`.

Os prédios vizinhos, os morros e o mar são volumes ilustrativos, para a sombra e a vista ficarem próximas da realidade.

## Reservas compartilhadas (Supabase gratuito)

Siga os passos do README da raiz, com estas diferenças: use um projeto Supabase só para o Armani,
rode `supabase/schema.sql` e depois `armani/seed_status.sql`, e coloque as chaves em `armani/.env`.
