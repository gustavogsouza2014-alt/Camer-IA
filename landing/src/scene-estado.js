// O estado do objeto 3D, à parte do Three.js: a coreografia mexe nele antes de a cena carregar.
export const estado = {
  rotX: 0.12, rotY: -0.42,   // giro (rad), somado à inclinação do mouse
  z: 0,                      // aproxima da câmera (a 9 unidades)
  x: 0,                      // desloca para o lado (unidades do mundo)
  telaY: 0.33,               // altura do centro do objeto na tela (0 = topo, 1 = base)
  ancora: null,              // um elemento: o objeto segue o centro dele na tela
  escala: 0.78,
  explode: 0,                // 0 = montado, 1 = três camadas afastadas
  luz: 0,                    // 0 = apagado, 1 = luz acesa
  giro: 0,                   // giro contínuo (rad/s)
  visivel: true,
};
