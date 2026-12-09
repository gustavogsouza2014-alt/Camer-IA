/* Camer IA: a Lua em 3D (fotos reais da NASA) no topo das páginas internas.
   Gira com a mão e com a rolagem, e só desenha enquanto está na tela.
   Sem WebGL, o espaço fica vazio e a página segue normal; com movimento reduzido, fica parada. */
import * as THREE from '../vendor/three.module.min.js';
import { montarLuas } from './lua.js?v=646bc96b';

const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const leve = matchMedia('(max-width: 760px)').matches;
try { montarLuas(THREE, { reduzido, leve, base: '/' }); } catch { /* sem WebGL */ }
