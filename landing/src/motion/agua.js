// A água do hero: uma camada de tela cheia por cima do globo já desenhado (uGlobo).
// O mar começa no horizonte (atrás do globo) e o globo "pousa" nele na linha de contato:
// abaixo dela, o globo vira reflexo, ondulado por um campo de ondas em perspectiva,
// com anéis que saem de onde ele toca a água e o brilho do pôr do sol cintilando nas cristas.
// uForca leva tudo de volta ao globo normal (a água some com a rolagem).

export const vertAgua = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const fragAgua = /* glsl */ `
  uniform sampler2D uGlobo;
  uniform vec2 uTela;        // px de CSS
  uniform float uDpr;
  uniform float uT;
  uniform float uForca;
  uniform float uHorizonte;  // y do horizonte (px de CSS, do topo da tela)
  uniform float uContato;    // y onde o globo toca a água
  uniform float uFundo;      // y onde o hero acaba (a água termina antes)
  uniform vec2 uCentro;      // centro do globo
  uniform float uRaio;
  uniform vec3 uFundoCor;
  uniform vec3 uAmeixa;
  uniform vec3 uBrilhoCor;
  uniform vec3 uClaro;
  uniform vec3 uRosa;
  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float ruido(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 2.0 - 1.0;
  }

  // altura da água no plano (X para o lado, Z para o fundo). lod: px de tela por unidade em Z
  // (as ondas pequenas somem ao longe antes de virarem chuvisco)
  float altura(vec2 p, float lod, vec2 anel, float r0) {
    float h = 0.0;
    float t = uT;
    // marulho: ondas compridas em direções diferentes
    h += 0.050 * sin(dot(p, vec2(0.30, 0.95)) * 5.2 - t * 0.85);
    h += 0.034 * sin(dot(p, vec2(-0.62, 0.78)) * 7.9 - t * 1.10);
    h += 0.022 * sin(dot(p, vec2(0.85, 0.52)) * 11.3 - t * 1.45) * smoothstep(4.0, 12.0, lod * 0.56);
    // textura fina: ruído que anda
    float f = 9.0;
    float a = 0.014;
    for (int i = 0; i < 4; i++) {
      float vis = smoothstep(6.0, 16.0, lod * 6.2832 / f);
      h += a * vis * ruido(p * f + vec2(t * 0.35, -t * 0.55) * (1.0 + float(i) * 0.4));
      f *= 2.03;
      a *= 0.55;
    }
    // anéis que saem de onde o globo toca a água
    float rho = length(p - anel) - r0;
    float fora = smoothstep(-0.05, 0.25, rho);
    float onda = sin(rho * 15.0 - t * 1.9) * 0.5 + sin(rho * 23.0 - t * 2.7) * 0.25;
    h += 0.055 * onda * exp(-max(rho, 0.0) * 0.55) * fora * smoothstep(2.0, 8.0, lod * 0.42);
    return h;
  }

  vec4 globo(vec2 px) {
    vec2 uv = vec2(px.x / uTela.x, 1.0 - px.y / uTela.y);
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
    return texture2D(uGlobo, uv);
  }

  void main() {
    vec2 px = vec2(gl_FragCoord.x, uTela.y * uDpr - gl_FragCoord.y) / uDpr;
    vec4 g = texture2D(uGlobo, vUv);
    float d = px.y - uHorizonte;
    if (uForca <= 0.0 || d <= 0.0 || px.y > uFundo) {
      gl_FragColor = g;
      #include <colorspace_fragment>
      return;
    }

    // o plano da água visto de uma câmera na altura 1, com foco F (px)
    float F = uTela.y;
    float Z = F / d;
    float X = (px.x - uTela.x * 0.5) / d;
    float lod = d * d / F;                      // px de tela por unidade de Z
    float dc = max(uContato - uHorizonte, 8.0);
    vec2 anel = vec2((uCentro.x - uTela.x * 0.5) / dc, F / dc);
    float meio = sqrt(max(uRaio * uRaio - (uContato - uCentro.y) * (uContato - uCentro.y), 0.0));
    float r0 = meio / dc;
    anel.y += r0;                                // o centro do círculo de contato fica atrás do ponto da frente

    vec2 p = vec2(X, Z);
    float e = 0.012 * max(Z, 1.0);
    float h0 = altura(p, lod, anel, r0);
    float hx = (altura(p + vec2(e, 0.0), lod, anel, r0) - h0) / e;
    float hz = (altura(p + vec2(0.0, e), lod, anel, r0) - h0) / e;
    vec3 n = normalize(vec3(-hx, 1.0, -hz));

    // fresnel: rasante perto do horizonte (quase espelho), menos perto de quem olha
    vec3 v = normalize(vec3(p.x, -1.0, p.y));
    float cosv = clamp(dot(-v, n), 0.0, 1.0);
    float fres = 0.02 + 0.98 * pow(1.0 - cosv, 5.0);
    float fundo = smoothstep(0.0, uTela.y * 0.35, d);
    float espelho = clamp(mix(0.95, 0.62, fundo) + fres * 0.3, 0.0, 1.0);

    // a linha de contato ondula com a água (não é um corte reto)
    float contato = uContato + h0 * 26.0 * smoothstep(0.0, 40.0, uContato - uHorizonte);

    // o reflexo do globo: espelhado na linha de contato e entortado pelas ondas
    vec2 desvio = vec2(n.x * d * 0.55, n.z * d * 0.30);
    float yRef = 2.0 * uContato - px.y + desvio.y;
    vec4 refl = globo(vec2(px.x + desvio.x, yRef));
    float naFrente = smoothstep(contato - 1.5, contato + 1.5, px.y);
    float some = exp(-max(px.y - uContato, 0.0) / (uRaio * 1.25));
    // perto do contato a água escurece um pouco (a sombra do globo na água)
    float sombra = 1.0 - 0.35 * exp(-max(px.y - uContato, 0.0) / 10.0) * naFrente;
    refl *= naFrente * mix(0.7, 1.15, some) * sombra;
    // o reflexo fica um tom mais escuro e mais quente que o globo
    refl.rgb *= vec3(0.92, 0.84, 0.86);

    // o pôr do sol (atrás do globo) cintilando nas cristas
    vec3 sol = normalize(vec3((uCentro.x - uTela.x * 0.5) / F, 0.03, 1.0));
    vec3 r = reflect(v, n);
    float rs = max(dot(r, sol), 0.0);
    float faixa = exp(-pow((px.x - uCentro.x) / (uTela.x * 0.24), 2.0));
    float perto = exp(-d / (uTela.y * 0.16));
    vec3 brilho = uClaro * pow(rs, 420.0) * 2.4 + uBrilhoCor * pow(rs, 48.0) * 0.5 * faixa;

    // céu refletido: escuro, com o laranja do horizonte só perto dele e no meio
    float crista = clamp(0.5 + n.z * 7.0 + n.x * 2.0, 0.0, 1.0);
    vec3 quente = mix(uRosa, uBrilhoCor, faixa);
    vec3 ceu = uAmeixa * 0.13 + quente * 0.34 * perto * (0.12 + 0.88 * faixa);
    ceu *= 0.55 + 0.9 * crista;

    // a água (pré-multiplicada)
    float aBase = mix(0.82, 0.97, fundo);
    vec3 base = mix(ceu, uFundoCor * 0.7 * (0.7 + 0.6 * crista), fundo * 0.8) * aBase;
    float ra = refl.a * espelho;
    vec3 cor = refl.rgb * espelho + base * (1.0 - ra);
    float a = ra + aBase * (1.0 - ra);
    cor += brilho * (0.2 + 0.8 * faixa) * (1.0 - refl.a * 0.5);
    a = clamp(a + dot(brilho, vec3(0.3)) * 0.5, 0.0, 1.0);

    // névoa no horizonte e o fim da água antes da próxima seção
    float borda = smoothstep(0.0, 10.0, d);
    vec3 nevoa = quente * 0.35 * exp(-d / 6.0) * (0.3 + 0.7 * faixa);
    cor += nevoa;
    float fim = 1.0 - smoothstep(uFundo - uTela.y * 0.12, uFundo, px.y);
    vec4 mar = vec4(cor, a) * borda * fim;
    // o globo acima da linha de contato fica por cima da água
    float acima = 1.0 - naFrente;
    vec4 agua = g * acima + mar * (1.0 - g.a * acima);
    gl_FragColor = mix(g, agua, uForca);
    #include <colorspace_fragment>
  }
`;
