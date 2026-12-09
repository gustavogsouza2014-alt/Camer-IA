// A Lua em cada [data-lua]: o Three.js chega por import() dinâmico (main.js), depois do texto.
import * as THREE from 'three';
import { montarLuas } from './lua.js';

export function montarPalcos(opcoes) {
  try { montarLuas(THREE, { ...opcoes, base: import.meta.env.BASE_URL }); } catch { /* sem WebGL: fica o fundo preto */ }
}
