// Ordem de inicialização. O CSS não entra por aqui: ele vem por <link> no index.html (src/styles/site.css).
//   nav, carrossel dos cartões, formulário do WhatsApp, cookies, textos que entram;
//   e os objetos 3D (imagens) que giram e sobem com a rolagem, num laço só (rolagem.js).
import { aCadaQuadro, reduzido } from './motion/rolagem.js';
import { revelar } from './motion/revelar.js';
import { iniciarMigracao } from './motion/migracao.js';
import { iniciarCookies } from './motion/cookies.js';
import { iniciarNav } from './motion/nav.js';
import { iniciarCarrossel } from './motion/carrossel.js';
import { iniciarObjetos } from './motion/objetos.js';

if (reduzido) document.documentElement.classList.add('reduzido');
iniciarNav();
iniciarCarrossel();
iniciarMigracao();
iniciarCookies();
revelar();
iniciarObjetos({ aCadaQuadro, reduzido });
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('assentou')));
