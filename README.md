# Camer IA — site

**Versão publicada:** a pasta `site/` (HTML, CSS e JS puros, sem build). O Cloudflare publica essa pasta (veja `wrangler.jsonc`).

- `site/index.html`: início (vídeo de fundo, cursos, túnel 3D, passos, FAQ).
- `site/imagens.html` e `site/videos.html`: página de cada curso, com o link da Kiwify.
- `site/sobre.html`: sobre e contato (WhatsApp e Instagram).
- `site/privacidade/`, `site/termos/`, `site/cookies/`, `site/reembolso/`: políticas.
- `site/404.html`: página de erro em português.
- `site/assets/css/site.css`: visual (vidro, 3D, layout). `site/assets/js/site.js`: animações de rolagem, aviso de cookies e PostHog.
- `site/assets/video/`: vídeos de fundo.

O PostHog só para de medir se a pessoa clicar em "Recusar" no aviso de cookies (mesmo comportamento da versão anterior).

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
