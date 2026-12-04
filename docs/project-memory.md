# Memória do projeto · Starship Archive

## Propósito

Experimento independente de fã para o portfólio, na categoria **Experimentos**. É um atlas interativo de Star Wars: explorar uma nave em 3D, identificar suas partes e entender seu papel na saga. A qualidade visual vem antes da quantidade de efeitos.

- [Site publicado](https://www.neybarao.com/star-wars-spacecrafts/)
- [Especificação inicial](spec.md) · [README](../README.md)
- Registro técnico de 4 de dezembro de 2026. A entrega de referência é o commit [`beb8de5`](https://github.com/neybarao/star-wars-spacecrafts/commit/beb8de5420208ef7a41a8b95d4cb783848a0aaea).

## Decisões a preservar

- **Visor imponente:** a Millennium Falcon abre o atlas. O visor ocupa a largura e altura da primeira tela; o modo tela cheia do navegador é opcional. A interface deve lembrar um terminal tecnológico de Star Wars, não um catálogo minimalista. O HUD deve dar contexto sem competir com a nave.
- **Aparência de miniatura de cinema, não de brinquedo:** priorizar silhueta, proporções e volumes mecânicos reconhecíveis. Usar geometria de verdade onde muda o perfil ou produz sombra visível. Reservar texturas para desgaste, pintura e relevo fino; não aumentar polígonos só por aumentar.
- **Interação sem atrito:** arrastar para girar, selecionar pontos de inspeção para identificar peças e usar os botões +/− para zoom. Scroll comum continua rolando a página, inclusive sobre o visor; não capturar a roda ou o trackpad. O painel de inspeção fica à esquerda no desktop para não cobrir o close.
- **Exploração mesmo sem 3D:** manter ilustração alternativa, ficha e índice de peças se WebGL 2 não estiver disponível. Enquadrar cada nave individualmente: o tamanho no visor não é uma comparação de escala.
- **Conteúdo verificável:** explicar função, aparições e curiosidades. Usar referências oficiais nas fichas; só informar dimensões quando verificadas.

## Estado entregue

O catálogo reúne 18 modelos 3D procedurais, com enquadramento próprio, ficha e pontos de inspeção: Millennium Falcon, X-wing, TIE fighter, A-wing, B-wing, Y-wing, Jedi starfighter, Razor Crest, Slave I, Ghost, Scimitar, Star Destroyer, Executor, Death Star, Tantive IV, Home One, Invisible Hand e Venator. O índice fica em `#indice` e uma nave pode ser aberta por URL, por exemplo `?nave=razor-crest`.

A rodada de acabamento refinou a geometria dos 18 modelos: placas chanfradas, fendas, aletas e peças mecânicas em relevo. A Death Star ganhou uma trincheira modelada e encaixe da antena; a Razor Crest recebeu motores e casco com mais profundidade. Os 18 modelos foram validados e conferidos no navegador desktop. Não há benchmark de desempenho em aparelhos móveis registrado nessa entrega.

## Como retomar

1. Instalar e rodar: `npm ci && npm run dev` (Vite + Three.js).
2. Antes de publicar: `node scripts/verify-fleet.mjs` e `npm run build`. Conferir o visor em desktop e celular, incluindo scroll sobre o canvas, zoom pelos botões, inspeção e navegação.
3. Publicar por GitHub Actions com push em `main`. Em **Settings → Pages**, a fonte é **GitHub Actions**. Após o deploy, conferir o site publicado.
4. Se houver nova rodada visual, começar pela Falcon e pelo X-wing como referência de acabamento: comparar silhueta e closes sob a mesma luz antes de espalhar novos detalhes pelo catálogo. Medir desempenho em celular antes de aumentar a complexidade de toda a frota.
