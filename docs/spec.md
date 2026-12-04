# Starship Archive · Spec v0.1

Atlas 3D de naves de Star Wars, com linguagem de exposição cinematográfica. A nave tem prioridade: fundo quase preto (#090B0F), textos marfim (#F2EFE8), âmbar (#E4B56A) para seleção e luz de estúdio. Não usar logo oficial, letreiro ou HUD ostensivo.

## MVP

- Millennium Falcon, visual do Episódio IV, em vista superior de três quartos; materiais com desgaste localizado, contraste e silhueta legível.
- Three.js/WebGL2 com GLB de autoria própria ou autorizado. Conteúdo editorial e pôster não dependem do canvas.
- Órbita por arraste, zoom, restauração de câmera e cinco pontos de inspeção: cabine lateral, antena circular, rampa, motores traseiros e mandíbulas. Uma lista navegável por teclado aciona os mesmos pontos. Marcadores oclusos não vazam por cima da fuselagem. Respeitar movimento reduzido.
- Em desktop, visor e ficha em colunas; em mobile, visor e ficha empilhados com detalhe em painel inferior. Em falha de WebGL ou do modelo, manter ficha, pôster e lista de peças.
- Ficha da variante, função, dimensões, papel na saga, curiosidades e fontes. [Databank da Falcon](https://www.starwars.com/databank/millennium-falcon/).
- Catálogo movido a dados: um mesmo visualizador recebe modelo, pôster, textos, fontes, âncoras de inspeção e vistas de câmera. X-wing e TIE Fighter validam a expansão após a Falcon.
- Primeiro marco: validar imagem principal, traseira e close da cabine no modelo real e no celular. Comparação de escala, interiores e voo ficam fora da primeira versão.

## Deploy

Vite gera dist; GitHub Actions instala via npm ci, roda build, envia o artefato e publica no Pages. A URL usa o prefixo /star-wars-spacecrafts/. Referências dinâmicas a modelos e texturas devem usar a base do Vite.
