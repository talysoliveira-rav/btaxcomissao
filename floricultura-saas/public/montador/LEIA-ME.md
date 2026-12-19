# Imagens do montador de buquê

As flores do montador precisam ser **fotográficas e realistas**. Nada de SVG, ilustração, emoji ou aparência de 3D.
Enquanto um arquivo desta lista não existir, o montador mostra um marcador neutro no lugar dele.

Depois de colocar um arquivo nesta pasta:
1. adicione o caminho em `src/lib/montador-assets.ts` (conjunto `AVAILABLE`);
2. registre a origem e a licença em `ORIGEM.md`. Só use imagens com licença para uso comercial.

## Padrão de todas as flores
- 1024 × 1024 px, WebP com fundo transparente (PNG transparente também serve).
- Só a cabeça da flor com um pouco de cálice, centralizada, todas na mesma escala (a cabeça ocupa ~80% do quadro; girassol e lírio podem ocupar 90%).
- Luz suave vinda do alto à esquerda. Sem sombra no fundo e sem borda branca no recorte.
- 3 variações por flor: `-1` de frente, `-2` levemente virada para a esquerda, `-3` levemente virada para a direita.

## Arquivos de flores (`flores/`), 33 no total

| Arquivo | Prompt para gerar (fotografia, ajuste a variação) |
|---|---|
| `flores/rosa-vermelha-{1,2,3}.webp` | Macro product photo of a single fresh red rose head with a little green calyx, isolated on transparent background, soft studio light from upper left, realistic petals, no shadow, centered, {front view / turned slightly left / turned slightly right} |
| `flores/rosa-cor-de-rosa-{1,2,3}.webp` | Same as above, soft pink rose head |
| `flores/rosa-branca-{1,2,3}.webp` | Same as above, white (cream) rose head |
| `flores/girassol-{1,2,3}.webp` | Macro product photo of a single sunflower head with short calyx, isolated, transparent background, soft light from upper left, no shadow, centered |
| `flores/gerbera-laranja-{1,2,3}.webp` | Macro product photo of a single orange gerbera daisy head, isolated, transparent background, soft light from upper left |
| `flores/lirio-rosa-{1,2,3}.webp` | Macro product photo of a single pink stargazer lily bloom, isolated, transparent background, soft light from upper left |
| `flores/lisianto-lilas-{1,2,3}.webp` | Macro product photo of a lilac lisianthus (eustoma) bloom with small bud, isolated, transparent background |
| `flores/cravo-pink-{1,2,3}.webp` | Macro product photo of a single hot pink carnation head, isolated, transparent background |
| `flores/tulipa-amarela-{1,2,3}.webp` | Macro product photo of a single yellow tulip head with short stem top, isolated, transparent background |
| `flores/mosquitinho-{1,2,3}.webp` | Product photo of a small cluster of white baby's breath (gypsophila), isolated, transparent background |
| `flores/eucalipto-{1,2,3}.webp` | Product photo of a silver dollar eucalyptus sprig (vertical, ~1024 px tall), isolated, transparent background |

## Embrulho (raiz da pasta), 4 arquivos

| Arquivo | Tamanho | Prompt |
|---|---|---|
| `papel-tras.webp` | 1024 × 1280 | Product photo of the back layer of an empty florist bouquet wrapping, matte off-white tissue/kraft paper cone opened like a fan, seen from the front, transparent background, soft light from upper left (neutro: o app tinge com a cor escolhida) |
| `papel-frente.webp` | 1024 × 1280 | Same wrapping, front layer only (lower part of the cone that covers the stems and the bottom of the flowers), transparent background |
| `laco.webp` | 512 × 512 | Product photo of a white satin ribbon bow, front view, transparent background, soft light from upper left (neutro: o app tinge) |
| `hastes.webp` | 512 × 768 | Product photo of a tied bundle of green flower stems seen from the front, transparent background |
