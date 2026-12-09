// O estado da câmera 3D, à parte do Three.js: a coreografia escreve aqui antes de a cena carregar.
export const estado = {
  rotX: 0.06, rotY: 0.55,   // giro (rad); somado ao arrasto com a mão e à inclinação do mouse
  arrasto: 0,               // giro dado com a mão (rad), com inércia
  x: 0,                     // deslocamento para o lado (fração da meia largura da tela, -1 a 1)
  telaY: 0.36,              // altura do centro da câmera na tela (0 = topo, 1 = base)
  ancora: null,             // um elemento: a câmera segue o centro dele na tela
  escala: 1,
  luz: 0,                   // 0 = apagada, 1 = luz de estúdio acesa
  giro: 0,                  // giro contínuo (rad/s), usado no fim da página
  visivel: true,
};
