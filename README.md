# Starship Archive

Experimento independente de fã: um atlas visual das naves de Star Wars. O catálogo completo reúne 18 modelos 3D de naves e estações, cada um com ficha, enquadramento próprio e pontos de inspeção. As escalas do visor são individuais e não representam comparação de tamanho. O visor pode entrar em tela cheia quando o navegador permite. Quando WebGL 2 não estiver disponível, continuam acessíveis a ilustração, a ficha e o índice de peças.

O **Modo foto** exporta a nave em PNG, com fundo transparente ou cenário, em quatro formatos e até 3840 px.

- Desenvolvimento: npm ci && npm run dev
- Build de produção: npm run build
- Validação do catálogo: node scripts/verify-fleet.mjs
- Publicação: GitHub Actions em pushes para main; em Settings → Pages, selecione GitHub Actions como Source.
- [Especificação inicial](docs/spec.md)
- Idiomas: português por padrão; inglês com `?lang=en`. Para abrir uma ficha em inglês, combine `?nave=razor-crest&lang=en`.
