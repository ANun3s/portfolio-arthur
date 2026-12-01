# Arthur Nunes Freitas — portfólio

Site estático em HTML, CSS e JavaScript (módulos nativos, sem etapa de empacotamento). Funciona no GitHub Pages sem configuração.

## Rodar localmente

```sh
npm run dev      # http://127.0.0.1:4188
npm run check    # valida sintaxe, arquivos referenciados e conteúdo
```

## Onde editar

| O quê | Arquivo |
|---|---|
| Projetos em destaque, outros projetos, projetos futuros, GitHub e e-mail | `src/data/conteudo.js` |
| Abertura, apresentação, sobre e contato | `index.html` |
| Cores, fontes, espaçamentos e tempos de animação | `styles/tokens.css` |
| Imagens dos projetos | `assets/projects/` |

Em `conteudo.js`, `codigoPrivado: true` mostra o selo “Código privado” e oculta o link do repositório (usado no ClinicOS). Deixe `site` ou `repositorio` vazio para omitir o botão.

## Estrutura

- `index.html`: estrutura e textos fixos.
- `styles/`: um arquivo por seção (`tokens`, `base`, `header`, `hero`, `projects`, `others`, `future`, `about`, `motion`).
- `src/main.js`: ponto de entrada.
- `src/render.js`: monta as seções a partir de `src/data/conteudo.js`.
- `src/pixel-orb.js`: esfera em pixels da abertura (canvas, pausa fora da tela).
- `src/future-art.js`: ilustrações SVG dos projetos futuros.
- `src/header.js`, `reveal.js`, `split-text.js`, `fit-text.js`, `preview.js`, `works-counter.js`: navegação e animações.
- `scripts/check.mjs`: validação usada por `npm run check` / `npm run build`.

## Componentes React (padrão shadcn)

O site continua estático; dois componentes React rodam como "ilhas" empacotadas por esbuild:

- `components/ui/neon-hello.tsx`: o "hello" em neon da abertura, sem fundo (opção `transparent`, acrescentada para o portfólio; cores em `src/react/site-theme.ts`).
- `components/ui/warp-carousel.tsx`: o carrossel de projetos, com a captura de cada site (opção `image`, acrescentada para o portfólio; cartões gerados em `warpCards()`, em `src/react/site-theme.ts`).
- `components/ui/CircularText.jsx` + `CircularText.css` (React Bits): o selo "ver projeto" que segue o ponteiro sobre o carrossel (`src/react/works-carousel.tsx`); clicar no cartão da frente abre o projeto.
- `components/ui/perspective-carousel.tsx`: carrossel anterior, mantido para reuso (não está na página).
- `components/demos/`: exemplos de uso dos componentes.
- `lib/utils.ts`: `cn()` (clsx + tailwind-merge), como no shadcn.
- `src/react/islands.tsx`: monta as ilhas em `[data-hello]` e `[data-works-carousel]`; o carrossel avisa o projeto ativo pelo evento `works:change`.
- `styles/tailwind.css`: Tailwind 4 só com tema e utilitários (sem o reset), gerado em `assets/build/tw.css`.

Por que `components/ui`: é o caminho padrão do shadcn (alias `@/components/ui`, definido em `tsconfig.json`). Componentes copiados de catálogos que seguem esse padrão funcionam sem ajustar imports.

Depois de alterar qualquer arquivo em `components/`, `src/react/`, `src/three/` ou `styles/tailwind.css`, rode `npm ci` (uma vez) e `npm run build`. Os arquivos gerados em `assets/build/` são versionados para o GitHub Pages servir sem etapa de build.

## 3D, líquido e rolagem

- `src/three/`: cenas em Three.js com luz de estúdio (`kit.js`): mão de manequim com os 21 pontos de rastreamento diante do MacBook, e scanner com manequim, iPhone e prévia ao vivo na tela do MacBook. São empacotadas por `npm run build` em `assets/build/scenes.js` (arquivo gerado e versionado, para o GitHub Pages servir sem etapa de build). Depois de editar `src/three/`, rode `npm run build` (requer `three` e `esbuild` em `node_modules`).
- `assets/models/macbook.glb`: modelo próprio do projeto MacBook Neo 3D; a tela recebe a animação do cursor.
- `src/fluid.js`: efeito líquido da abertura (WebGL2), ativado pelo mouse.
- `src/smooth-scroll.js`: rolagem suave com atraso (Lenis, MIT, em `src/vendor/`) e blur leve proporcional à velocidade.
- Transições entre seções usam scroll-driven animations do CSS (`styles/motion.css`); navegadores sem suporte mostram as seções normalmente.
- Sem WebGL, a arte 2D/SVG continua no lugar das cenas.

## Acessibilidade e movimento

Navegação por teclado, link “Pular para o conteúdo” e menu com Esc. Com `prefers-reduced-motion`, a rolagem volta a ser nativa, o líquido e o blur são desligados e as cenas 3D mostram um único quadro.

## Origem do conteúdo

- ClinicOS: capturas da clínica de demonstração com dados fictícios. O repositório é privado.
- ND Food, Nexo e outros: textos baseados nos READMEs, `PRODUCT.md` e código dos repositórios públicos em github.com/ANun3s. As capturas foram feitas nos sites publicados no GitHub Pages.
- Direção de navegação inspirada em revaprasetya.com, com composição e conteúdo próprios.

A versão anterior do site continua no histórico do Git deste repositório.
