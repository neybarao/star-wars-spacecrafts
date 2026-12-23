# Memória do projeto · Starship Archive

## Propósito

Experimento independente de fã para o portfólio, na categoria **Experimentos**. É um atlas interativo de Star Wars: explorar uma nave em 3D, identificar suas partes e entender seu papel na saga. A qualidade visual vem antes da quantidade de efeitos.

- [Site publicado](https://www.neybarao.com/star-wars-spacecrafts/)
- [Especificação inicial](spec.md) · [README](../README.md)
- Última atualização: 23 de dezembro de 2026. A entrega de referência anterior, de 4 de dezembro, é o commit [`beb8de5`](https://github.com/neybarao/star-wars-spacecrafts/commit/beb8de5420208ef7a41a8b95d4cb783848a0aaea).

## Decisões a preservar

- **Visor imponente:** a Millennium Falcon abre o atlas. O visor ocupa a largura e altura da primeira tela; o modo tela cheia do navegador é opcional. A interface deve lembrar um terminal tecnológico de Star Wars, não um catálogo minimalista. O HUD deve dar contexto sem competir com a nave.
- **Aparência de miniatura de cinema, não de brinquedo:** priorizar silhueta, proporções e volumes mecânicos reconhecíveis. Usar geometria de verdade onde muda o perfil ou produz sombra visível. Reservar texturas para desgaste, pintura e relevo fino; não aumentar polígonos só por aumentar.
- **Interação sem atrito:** arrastar para girar, selecionar pontos de inspeção para identificar peças e usar os botões +/− para zoom. Scroll comum continua rolando a página, inclusive sobre o visor; não capturar a roda ou o trackpad. O painel de inspeção fica à esquerda no desktop para não cobrir o close.
- **Exploração mesmo sem 3D:** manter ilustração alternativa, ficha e índice de peças se WebGL 2 não estiver disponível. Enquadrar cada nave individualmente: o tamanho no visor não é uma comparação de escala.
- **Conteúdo verificável:** explicar função, aparições e curiosidades. Usar referências oficiais nas fichas; só informar dimensões quando verificadas.

## Estado entregue

O catálogo reúne 18 modelos 3D procedurais, com enquadramento próprio, ficha e pontos de inspeção: Millennium Falcon, X-wing, TIE fighter, A-wing, B-wing, Y-wing, Jedi starfighter, Razor Crest, Slave I, Ghost, Scimitar, Star Destroyer, Executor, Death Star, Tantive IV, Home One, Invisible Hand e Venator. O índice fica em `#indice` e uma nave pode ser aberta por URL, por exemplo `?nave=razor-crest`.

A rodada de acabamento refinou a geometria dos 18 modelos: placas chanfradas, fendas, aletas e peças mecânicas em relevo. A Death Star ganhou uma trincheira modelada e encaixe da antena; a Razor Crest recebeu motores e casco com mais profundidade. Os 18 modelos foram validados e conferidos no navegador desktop. Não há benchmark de desempenho em aparelhos móveis registrado nessa entrega.

## Rodada de realismo · 23 de dezembro de 2026

Os 18 modelos foram reconstruídos. Fichas, textos e fluxo da página foram mantidos. A rodada foi publicada no mesmo dia pelo [pull request 1](https://github.com/neybarao/star-wars-spacecrafts/pull/1).

**Como o código se divide**

- `src/hull-finish.js`: gera cor, relevo e rugosidade do casco a partir do mesmo desenho de painéis (`worn`, `painted`, `capital`, `metal`).
- `src/hull-kit.js`: peças de construção (`Kit`), como cascos, placas, tubos, bocais e maquinário. `finish()` junta a geometria por material para reduzir chamadas de desenho.
- `src/studio.js`: luz, reflexos e sombras. Nave e luzes não se movem, então a sombra é desenhada uma vez. Há uma versão mais leve para celular e toque.
- `src/*-model(s).js`: uma função por nave, com seus pontos de inspeção.
- `src/falcon-viewer.js`: enquadra cada nave pela silhueta real, em qualquer proporção de tela.

**Convenções**

- +Z é a proa e +Y é cima; portanto **estibordo é −X**. A Falcon anterior estava espelhada. Agora a cabine fica a estibordo e a antena a bombordo.
- `userData.occluder` marca o casco que pode esconder um ponto de inspeção. A âncora deve ficar na face externa da peça.
- `userData.engines` define a luz de cada motor; não há mais uma luz azul única para todas as naves.

**Dimensões conferidas em 23 de dezembro de 2026**

- As medidas exibidas batem com o Databank de StarWars.com, em parte lido de cópias armazenadas da página.
- Os 160 km da Estrela da Morte não estão na página do Databank ligada na ficha. A fonte é [Inside Intel: The Death Star](https://www.starwars.com/news/star-wars-inside-intel-the-death-star), também de StarWars.com.
- Razor Crest, Slave I, Ghost e Invisible Hand seguem como "Não informado", porque a fonte da ficha não traz medida.

**O que foi verificado**

- `verify-fleet`, build e 72 combinações no Chromium: 18 naves × PT/EN × 1440×900 e celular emulado em 390×844. Todos os pontos abrem e ficam visíveis; zoom, restaurar e Esc funcionam; não há erro nem rolagem horizontal. No desktop, arrastar e setas giram a nave, e a roda rola a página sem dar zoom.
- Ilustração alternativa sem WebGL 2, perda e recuperação do contexto gráfico, e animação da câmera em quatro naves.

**Desempenho medido, sem GPU (renderização por software)**

| Nave | Triângulos | Chamadas de desenho | Até o 3D aparecer |
| --- | --- | --- | --- |
| Falcon | 46.448 → 71.628 | 27 → 15 | 2,3 → 2,5 s |
| X-wing | 38.394 → 61.876 | 23 → 14 | 1,9 → 2,2 s |
| Executor | 40.786 → 152.270 | 17 → 11 | 1,5 → 2,2 s |

Os tempos são de uma única medição em servidor local. Ao arrastar em tela de 390 px, os quadros por segundo caíram de 10,5 para 7,8 na Falcon e de 30 para 8,8 no Executor. Sem GPU, esses números indicam apenas que cada quadro custa mais; não preveem o resultado em um celular.

**Ainda não testado:** celular real, Safari, Firefox e tela cheia. O primeiro passo é abrir Falcon e Executor em um celular. Se houver lentidão, reduzir em `studio.js` as luzes com sombra do modo `compact` e, no visor, o limite de `setPixelRatio`.

## Modo foto · 23 de dezembro de 2026

O botão **Modo foto**, nos controles do visor, abre um painel para exportar a nave em PNG. O código fica em `src/photo-mode.js`; o visor cuida da câmera e do desenho.

- **Fundos:** transparente, espaço, estúdio e terminal. São desenhados por código, sem imagens externas, e a prévia usa a mesma função do arquivo final.
- **Formatos:** 16:9, 1:1, 4:5 e 9:16, com lado maior de 1920 ou 3840 px. A moldura na tela é o enquadramento exato do arquivo.
- **Câmera:** girar, zoom, de cima e traseira continuam valendo. A roda segue rolando a página. Ao sair, a câmera volta para onde estava.
- **Imagens grandes** são desenhadas em blocos de até 2048 px, para não depender do limite da placa de vídeo.
- **Verificado no Chromium, sem GPU:** exportação transparente das 18 naves em 16:9 e 9:16 sem corte, os quatro fundos, 3840 px sem emenda entre blocos, PT e EN, teclado, tela cheia, perda do contexto gráfico e larguras de 320 a 1440 px.
- **Ainda não testado:** celular real, Safari e Firefox, em especial o download no iPhone e a memória usada em 3840 px.

## Como retomar

1. Instalar e rodar: `npm ci && npm run dev` (Vite + Three.js).
2. Antes de publicar: `node scripts/verify-fleet.mjs` e `npm run build`. Conferir o visor em desktop e celular, incluindo scroll sobre o canvas, zoom pelos botões, inspeção e navegação.
3. Publicar por GitHub Actions com push em `main`. Em **Settings → Pages**, a fonte é **GitHub Actions**. Após o deploy, conferir o site publicado.
4. Se houver nova rodada visual, usar Falcon e X-wing como referência de acabamento e comparar silhueta e closes sob a mesma luz. Medir em um celular real antes de aumentar a complexidade da frota.
