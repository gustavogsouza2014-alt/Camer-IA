# Camer IA — site

**Versão publicada:** a pasta `site/` (HTML, CSS e JS puros, sem build). O Cloudflare publica essa pasta (veja `wrangler.jsonc`).

- `site/index.html`, `site/sobre.html` e `site/contato.html`: visual claro em preto e branco (fundo com linhas onduladas, objetos 3D, cartões com sombra suave). Visual em `site/assets/css/camer.css` e animações em `site/assets/js/camer.js`. Objetos 3D em preto e branco: `site/img/mono-*.webp`.
- `site/imagens.html` e `site/videos.html`: página de cada curso, com o link da Kiwify.
- `site/sobre.html`: sobre e contato (WhatsApp e Instagram).
- `site/privacidade/`, `site/termos/`, `site/cookies/`, `site/reembolso/`: políticas.
- `site/404.html`: página de erro em português.
- `site/assets/css/site.css`: visual (vidro, 3D, layout). `site/assets/js/site.js`: animações de rolagem, aviso de cookies e PostHog.
- `site/assets/video/`: vídeos de fundo.

O PostHog só para de medir se a pessoa clicar em "Recusar" no aviso de cookies (mesmo comportamento da versão anterior).

## Segurança

- `site/_headers` liga os cabeçalhos de segurança (HTTPS obrigatório, política de conteúdo, proteção contra o site ser aberto dentro de outro, etc.).
- A política de conteúdo só deixa rodar dois `<script>` escritos direto no HTML (o que liga as animações e o do PostHog), pela "impressão" sha256 de cada um. **Se mudar algum desses dois scripts, atualize a impressão em `_headers`**, senão o navegador bloqueia o script.
- CSS e JS levam a versão no endereço (`site.css?v=...`). Ao mudar um deles, troque o `?v=` nas páginas para os visitantes receberem a versão nova.
- Bibliotecas em `site/assets/vendor`: GSAP 3.15.1 e Lenis 1.3.30.

---

# Camer IA — site

Next.js 15 + React 19 + TypeScript + Tailwind CSS 4. Pronto para publicar na Vercel.

## Rodar no computador

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

## Publicar na Vercel (grátis)

1. Crie um repositório no GitHub e envie esta pasta.
2. Em vercel.com, clique em **Add New → Project**, escolha o repositório e clique em **Deploy**.
   A Vercel reconhece o Next.js sozinha, então não precisa mudar nenhuma configuração.

## O que editar antes de publicar

Tudo fica em `lib/site.ts`:

- **Blog**: troque os 3 posts de exemplo pelos seus (título, data e link) e mude
  `CONTEUDO_DE_EXEMPLO` para `false` (isso tira a etiqueta "Exemplo").
- Os links da Kiwify dos dois cursos já estão certos.

Outras trocas:

- **Sua foto**: coloque `foto.jpg` em `public/` e, em `components/Sections.tsx` (seção Bio),
  troque o círculo com o logo por `<img src="/foto.jpg" alt="" className="h-full w-full rounded-full object-cover" />`.
- **Imagens 3D**: as ilustrações em `components/Renders.tsx` são desenhadas em código.
  Se tiver renders 3D de verdade, coloque em `public/` e troque o componente por `<img>`.

## Animação de fundo

A animação que muda com a rolagem fica em `lib/film.ts` (desenho) e `components/Film.tsx`
(seção "Aprender. Imaginar. Transformar."). Quem usa o celular com "reduzir movimento"
ativado vê as cenas trocarem sem a transição.

## Estrutura

```
app/layout.tsx        fontes (EB Garamond + Host Grotesk) e SEO
app/page.tsx          ordem das seções
app/globals.css       cores, fontes e estilos base
components/Header.tsx cabeçalho + menu do celular
components/Sections.tsx todas as seções
components/Renders.tsx  ilustrações
lib/site.ts           textos, links e preços
```

## Página inicial (design "Norte", globo 3D)

A página inicial (`site/index.html`) agora é feita na pasta `landing/` (Vite, Three.js e Lenis), com o conteúdo da Camer IA.
As outras páginas (imagens, vídeos, sobre, políticas) continuam em `site/` como antes.

- Editar textos: `landing/src/sections/*.html` (uma seção por arquivo). Cores: `landing/src/styles/tokens.css`.
- Publicar: dentro de `landing/`, rode `npm install` (só na primeira vez) e depois `npm run publicar`.
  Isso gera a página e copia para `site/` (`index.html`, `l/`, `img/`, `textures/`). Depois é só enviar para o GitHub.
- O script do PostHog no `<head>` é o mesmo de antes: se mudar, atualize a "impressão" sha256 no `site/_headers`.
- O guia do design está em `landing/CLAUDE.md`.
