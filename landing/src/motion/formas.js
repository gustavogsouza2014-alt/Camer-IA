// As figuras que as partículas formam. Cada uma é desenhada num canvas 2D e amostrada em pontos:
// 0 a marca da Camer IA, 1 uma imagem (moldura, sol e montanhas), 2 um vídeo (película com o play),
// 3 o ruído (uma nuvem solta, o começo de toda imagem gerada por IA).

const S = 400;

function amostrar(desenhar, n, espessura = 0.05) {
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  g.strokeStyle = '#fff';
  desenhar(g);
  const dados = g.getImageData(0, 0, S, S).data;
  const cheios = [];
  for (let i = 0; i < S * S; i++) if (dados[i * 4 + 3] > 128) cheios.push(i);
  const out = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const i = cheios[(Math.random() * cheios.length) | 0];
    const x = (i % S) + Math.random();
    const y = Math.floor(i / S) + Math.random();
    out[k * 3] = (x / S) * 2 - 1;
    out[k * 3 + 1] = 1 - (y / S) * 2;
    // um pouco de volume: a figura não é um papel
    out[k * 3 + 2] = (Math.random() + Math.random() - 1) * espessura;
  }
  return out;
}

function marca(g) {
  // o símbolo do logo (o mesmo do favicon), centrado
  g.save();
  g.translate(S / 2, S / 2);
  g.scale(0.62, 0.62);
  g.translate(-330, -290);
  g.translate(20, 20);
  g.scale(0.94, 0.94);
  g.fill(new Path2D('M300 130H500Q590 130 590 220V272H500V250Q500 220 470 220H288Q258 220 258 250V420Q258 450 288 450H470Q500 450 500 420V390H590V445Q590 535 500 535H260Q170 535 170 445V215H240V160H300Z'));
  g.fill(new Path2D('M342 268L452 338L342 406Z'));
  g.fillRect(68, 82, 40, 40);
  g.fillRect(162, 44, 40, 40);
  g.fillRect(116, 130, 60, 60);
  g.fillRect(204, 92, 62, 62);
  g.restore();
}

function imagem(g) {
  const x = 52;
  const y = 92;
  const w = S - 104;
  const h = S - 184;
  g.lineWidth = 16;
  g.beginPath();
  g.roundRect(x, y, w, h, 18);
  g.stroke();
  // o sol
  g.beginPath();
  g.arc(x + w * 0.72, y + h * 0.3, 26, 0, Math.PI * 2);
  g.fill();
  // as montanhas
  g.beginPath();
  g.moveTo(x + 14, y + h - 14);
  g.lineTo(x + w * 0.36, y + h * 0.4);
  g.lineTo(x + w * 0.56, y + h * 0.66);
  g.lineTo(x + w * 0.68, y + h * 0.52);
  g.lineTo(x + w - 14, y + h - 14);
  g.closePath();
  g.fill();
}

function video(g) {
  const x = 40;
  const y = 96;
  const w = S - 80;
  const h = S - 192;
  g.lineWidth = 14;
  g.beginPath();
  g.roundRect(x, y, w, h, 14);
  g.stroke();
  // os furos da película, em cima e embaixo
  for (let i = 0; i < 9; i++) {
    const fx = x + 22 + i * ((w - 44) / 8) - 9;
    g.fillRect(fx, y - 34, 18, 18);
    g.fillRect(fx, y + h + 16, 18, 18);
  }
  // o play
  g.beginPath();
  const cx = S / 2 + 8;
  const cy = y + h / 2;
  g.moveTo(cx - 38, cy - 48);
  g.lineTo(cx + 50, cy);
  g.lineTo(cx - 38, cy + 48);
  g.closePath();
  g.fill();
}

function ruido(n) {
  const out = new Float32Array(n * 3);
  // aglomerados soltos dentro de um volume largo
  const nucleos = Array.from({ length: 14 }, () => [(Math.random() * 2 - 1) * 1.5, (Math.random() * 2 - 1) * 0.9, (Math.random() * 2 - 1) * 0.9]);
  for (let k = 0; k < n; k++) {
    let x;
    let y;
    let z;
    if (Math.random() < 0.55) {
      const c = nucleos[(Math.random() * nucleos.length) | 0];
      const r = 0.06 + Math.random() * 0.32;
      const a = Math.random() * Math.PI * 2;
      const b = Math.acos(Math.random() * 2 - 1);
      x = c[0] + Math.sin(b) * Math.cos(a) * r;
      y = c[1] + Math.cos(b) * r;
      z = c[2] + Math.sin(b) * Math.sin(a) * r;
    } else {
      x = (Math.random() * 2 - 1) * 1.9;
      y = (Math.random() * 2 - 1) * 1.1;
      z = (Math.random() * 2 - 1) * 1.1;
    }
    out[k * 3] = x;
    out[k * 3 + 1] = y;
    out[k * 3 + 2] = z;
  }
  return out;
}

export function criarFormas(n) {
  return [amostrar(marca, n, 0.07), amostrar(imagem, n, 0.05), amostrar(video, n, 0.05), ruido(n)];
}
