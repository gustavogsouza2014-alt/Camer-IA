// Ordem de inicialização. O CSS não entra por aqui: ele vem por <link> no index.html (src/styles/site.css).
//   1. nav, formulário, cookies, textos que entram
//   2. a Lua (fotos da NASA) (Three.js num pedaço próprio) entram depois da página
import { tela, aCadaQuadro, reduzido } from './motion/rolagem.js';
import { revelar } from './motion/revelar.js';
import { iniciarMigracao } from './motion/migracao.js';
import { iniciarCookies } from './motion/cookies.js';
import { iniciarNav } from './motion/nav.js';
import { iniciarAbas } from './motion/abas.js';
import { iniciarCarrossel } from './motion/carrossel.js';
import { iniciarDentro } from './motion/dentro.js';

if (reduzido) document.documentElement.classList.add('reduzido');
iniciarNav();
iniciarAbas();
iniciarCarrossel();
iniciarDentro();
iniciarMigracao();
iniciarCookies();
revelar();
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('assentou')));

if (document.querySelector('[data-lua]')) {
  import('./motion/palco.js')
    .then(({ montarPalcos }) => montarPalcos({ aCadaQuadro, reduzido, leve: tela.celular }))
    .catch(() => {});
}
