(function(){
  "use strict";
  var calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var celular = window.matchMedia("(max-width: 760px)").matches;

  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "precision mediump float;",
    "uniform vec2 uRes;uniform float uT;uniform float uZoom;uniform float uLuz;uniform float uY;",
    "float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}",
    "vec3 fogo(float t){vec3 c=mix(vec3(.22,.03,.0),vec3(.92,.3,.04),smoothstep(0.,.3,t));c=mix(c,vec3(1.,.66,.26),smoothstep(.3,.7,t));return mix(c,vec3(1.,.95,.84),smoothstep(.7,1.25,t));}",
    "float disco0(float r,float a,float R){",
    "  float u=r/R;",
    "  float s=fbm(vec2(a*2.2+uT*.07+u*.9,u*7.));",
    "  float f=fbm(vec2(a*7.-uT*.11,u*26.));",
    "  float fio=pow(n(vec2(a*1.3+uT*.05,u*60.)),3.);",
    "  return pow(s,1.7)*2.1*(.55+.9*f)+fio*.9;",
    "}",
    "float disco(float r,float a,float R){float w=smoothstep(2.5,3.1416,abs(a));float v=disco0(r,a,R);if(w>0.){v=mix(v,disco0(r,a-sign(a)*6.2832,R),w*.5);}return v;}",
    "void main(){",
    "  vec2 uv=(gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y);",
    "  uv.y-=uY;uv/=uZoom;",
    "  float R=.15;float r=length(uv);",
    "  vec3 base=vec3(.067,.059,.051);",
    "  vec3 col=base;",
    "  vec2 sp=gl_FragCoord.xy/uRes.y*260.;vec2 ci=floor(sp);float st=h(ci);",
    "  float dd=length(fract(sp)-.5);",
    "  col+=vec3(1.,.93,.85)*step(.993,st)*smoothstep(.5,.0,dd)*(.25+.5*h(ci+3.))*.45;",
    "  float tilt=.17;",
    "  vec2 dp=vec2(uv.x,uv.y/tilt);float dr=length(dp);float da=atan(dp.y,dp.x);",
    "  float ini=R*1.32,fim=R*6.2;",
    "  float faixa=smoothstep(ini,ini*1.12,dr)*(1.-smoothstep(fim*.45,fim,dr));",
    "  float calor=1.-smoothstep(ini,fim*.8,dr);",
    "  float dop=1.+.28*cos(da+3.1416);",
    "  float D=0.;if(faixa>.001){D=faixa*disco(dr,da,R)*(.25+1.9*calor*calor)*dop;}",
    "  float frente=1.-smoothstep(-.003,.003,uv.y);",
    "  float ang=atan(uv.y,uv.x);",
    "  float anel=smoothstep(R*1.0,R*1.07,r)*(1.-smoothstep(R*1.22,R*2.05,r));",
    "  float topo=.35+.65*smoothstep(-.5,.85,sin(ang));",
    "  float L=0.;if(anel>.001){L=anel*disco(r*2.6,ang,R)*1.25*topo;}",
    "  float foton=exp(-pow((r-R*1.035)/(R*.03),2.))*1.15;",
    "  float sombra=1.-smoothstep(R*.975,R*1.005,r);",
    "  float atras=(D*(1.-frente)+L+foton)*(1.-sombra);",
    "  col+=fogo(atras)*min(atras,1.6);",
    "  col=mix(col,base*.55,sombra);",
    "  float F=D*frente;",
    "  col+=fogo(F)*min(F,1.6);",
    "  float halo=exp(-max(r-R,0.)*5.5)*(1.-sombra);",
    "  col+=vec3(1.,.42,.08)*.22*halo;",
    "  col+=vec3(1.,.4,.06)*.12*exp(-abs(uv.y)*9.)*exp(-abs(uv.x)*1.4)*(1.-sombra);",
    "  col=mix(base,1.-exp(-(col-base)*1.35)+base,uLuz);",
    "  vec2 q=gl_FragCoord.xy/uRes-.5;col*=1.-dot(q,q)*.55;",
    "  gl_FragColor=vec4(col,1.);",
    "}"
  ].join("\n");

  function criaBuraco(canvas, opcoes){
    var gl = canvas.getContext("webgl", {antialias:false, alpha:false, powerPreference:"high-performance"});
    if(!gl) return null;
    function sh(t, s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o;}
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var u = {res:gl.getUniformLocation(pr,"uRes"), t:gl.getUniformLocation(pr,"uT"), zoom:gl.getUniformLocation(pr,"uZoom"), luz:gl.getUniformLocation(pr,"uLuz"), y:gl.getUniformLocation(pr,"uY")};
    var estado = {zoom:opcoes.zoom||1, luz:1, y:opcoes.y||0, visivel:true};
    var escala = opcoes.escala || .8, minimo = opcoes.minimo || .55;
    var medias = 0, quadros = 0, anterior = 0;
    function medir(){
      var d = escala;
      var w = Math.max(1, Math.round(canvas.clientWidth*d)), hh = Math.max(1, Math.round(canvas.clientHeight*d));
      if(canvas.width!==w || canvas.height!==hh){canvas.width=w;canvas.height=hh;gl.viewport(0,0,w,hh);}
    }
    var inicio = performance.now();
    function desenha(agora){
      medir();
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.t, calmo ? 4.0 : (agora-inicio)/1000);
      gl.uniform1f(u.zoom, estado.zoom);
      gl.uniform1f(u.luz, estado.luz);
      gl.uniform1f(u.y, estado.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function laco(agora){
      if(estado.visivel && estado.luz > 0 && !document.hidden){
        desenha(agora);
        if(anterior){
          medias += agora - anterior; quadros++;
          if(quadros >= 20){
            var m = medias / quadros; medias = 0; quadros = 0;
            if(m > 30 && escala > minimo){ escala = Math.max(minimo, escala - .05); }
          }
        }
        anterior = agora;
      } else { anterior = 0; }
      if(!calmo) requestAnimationFrame(laco);
    }
    requestAnimationFrame(laco);
    if("IntersectionObserver" in window){
      new IntersectionObserver(function(e){estado.visivel = e[0].isIntersecting;}).observe(canvas);
    }
    window.addEventListener("resize", function(){ if(calmo) desenha(performance.now()); });
    estado.redesenha = function(){ desenha(performance.now()); };
    return estado;
  }

  /* hero: o buraco cresce com a rolagem até cobrir a tela */
  var hero = document.querySelector(".horizonte");
  var tela = document.getElementById("buraco");
  var bh = tela ? criaBuraco(tela, {zoom:1, y:celular ? .02 : -.02, escala: celular ? .7 : .8, minimo: celular ? .5 : .6}) : null;
  if(bh){ setTimeout(function(){ tela.classList.add("pronto"); }, 150); }
  var textos = document.querySelectorAll("[data-some]");
  var veu = document.querySelector(".horizonte__veu");
  var raio = document.querySelector("[data-raio]");
  function rolagem(){
    if(!hero) return;
    var total = hero.offsetHeight - window.innerHeight;
    var p = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / total));
    if(bh){
      bh.zoom = 1 + Math.pow(p, 2.2) * 26;
      bh.luz = 1 - Math.max(0, (p-.82)/.18);
      if(calmo) bh.redesenha();
    }
    var o = Math.max(0, 1 - p/.18);
    for(var i=0;i<textos.length;i++){ textos[i].style.opacity = o; textos[i].style.transform = "translate3d(0," + (-p*60) + "px,0)"; textos[i].style.visibility = o > 0 ? "visible" : "hidden"; }
    if(veu) veu.style.opacity = Math.max(0, (p-.86)/.14);
    if(raio) raio.textContent = (20 * (1-p)).toFixed(2).replace(".", ",");
  }
  var pedido = 0;
  window.addEventListener("scroll", function(){ if(!pedido) pedido = requestAnimationFrame(function(){ pedido = 0; rolagem(); }); }, {passive:true});
  window.addEventListener("resize", rolagem);
  rolagem();

  /* buraco pequeno do rodapé */
  var telaPe = document.getElementById("buraco-pe");
  if(telaPe){ criaBuraco(telaPe, {zoom: celular ? 1.2 : 1.45, y:.04, escala:.65}); }

  /* topo fica escuro depois de rolar */
  var nav = document.querySelector(".nav");
  function navEstado(){ nav.classList.toggle("rolou", window.scrollY > 40); }
  window.addEventListener("scroll", navEstado, {passive:true}); navEstado();

  /* menu do celular */
  var botaoMenu = document.querySelector(".nav__menu"), menu = document.getElementById("menu");
  if(botaoMenu && menu){
    botaoMenu.addEventListener("click", function(){
      var abre = botaoMenu.getAttribute("aria-expanded") !== "true";
      botaoMenu.setAttribute("aria-expanded", abre); menu.hidden = !abre;
      botaoMenu.setAttribute("aria-label", abre ? "Fechar o menu" : "Abrir o menu");
    });
    menu.addEventListener("click", function(e){ if(e.target.tagName==="A"){ botaoMenu.setAttribute("aria-expanded","false"); menu.hidden = true; } });
  }

  /* títulos que aparecem palavra por palavra */
  document.querySelectorAll("[data-palavras]").forEach(function(el){
    var palavras = el.textContent.trim().split(/\s+/);
    el.setAttribute("aria-label", el.textContent.trim());
    el.innerHTML = palavras.map(function(w,i){ return '<span class="p" aria-hidden="true" style="--i:'+i+'">'+w+'</span>'; }).join(" ");
  });
  var observados = document.querySelectorAll("[data-palavras],.revela,[data-ver]");
  if("IntersectionObserver" in window && !calmo){
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("visto"); io.unobserve(e.target); } }); }, {rootMargin:"0px 0px -12% 0px"});
    observados.forEach(function(el){ io.observe(el); });
  } else { observados.forEach(function(el){ el.classList.add("visto"); }); }

  /* linha do tempo das aulas (arrastar) */
  document.querySelectorAll("[data-linha]").forEach(function(caixa){
    var trilho = caixa.querySelector(".linha-tempo__trilho"), cheio = caixa.querySelector(".linha-tempo__cheio"),
        cabeca = caixa.querySelector(".linha-tempo__cabeca"), num = caixa.querySelector("[data-aula]");
    function poe(f){
      f = Math.min(1, Math.max(0, f));
      cheio.style.width = (f*100)+"%"; cabeca.style.left = (f*100)+"%";
      num.textContent = String(Math.max(1, Math.ceil(f*12))).padStart(2,"0");
      trilho.setAttribute("aria-valuenow", Math.max(1, Math.ceil(f*12)));
    }
    var arrastando = false;
    function f(e){ var r = trilho.getBoundingClientRect(); return (e.clientX - r.left) / r.width; }
    trilho.addEventListener("pointerdown", function(e){ arrastando = true; trilho.setPointerCapture(e.pointerId); poe(f(e)); });
    trilho.addEventListener("pointermove", function(e){ if(arrastando) poe(f(e)); });
    trilho.addEventListener("pointerup", function(){ arrastando = false; });
    trilho.addEventListener("keydown", function(e){
      var atual = parseInt(num.textContent,10);
      if(e.key==="ArrowRight"){ poe((atual+1)/12); e.preventDefault(); }
      if(e.key==="ArrowLeft"){ poe((atual-1)/12); e.preventDefault(); }
    });
    poe(3/12);
  });

  /* segurar para começar */
  document.querySelectorAll("[data-segurar]").forEach(function(bt){
    var cheio = bt.querySelector(".segurar__cheio"), texto = bt.querySelector("span"), t0 = 0, id = 0, pronto = false;
    var DUR = 900;
    function passo(agora){
      var f = Math.min(1, (agora - t0) / DUR);
      cheio.style.transform = "scaleX(" + f + ")";
      if(f >= 1){ pronto = true; bt.classList.add("feito"); cheio.style.transform = "scaleX(0)"; texto.textContent = "Pronto! Escolha seu curso ↓";
        setTimeout(function(){ document.getElementById("cursos").scrollIntoView({behavior: calmo ? "auto" : "smooth"}); }, 500); return; }
      id = requestAnimationFrame(passo);
    }
    function comeca(e){ if(pronto) return; e.preventDefault(); t0 = performance.now(); id = requestAnimationFrame(passo); }
    function para(){ if(pronto) return; cancelAnimationFrame(id); cheio.style.transform = "scaleX(0)"; }
    bt.addEventListener("pointerdown", comeca);
    ["pointerup","pointerleave","pointercancel"].forEach(function(ev){ bt.addEventListener(ev, para); });
    bt.addEventListener("click", function(){ if(pronto) document.getElementById("cursos").scrollIntoView({behavior: calmo ? "auto" : "smooth"}); });
    bt.addEventListener("keydown", function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); document.getElementById("cursos").scrollIntoView({behavior: calmo ? "auto" : "smooth"}); } });
  });

  /* raios da chamada final */
  var raios = document.querySelector(".final__raios");
  if(raios){
    var cx = raios.getContext("2d");
    var desenhaRaios = function(){
      var d = Math.min(window.devicePixelRatio||1, 2), w = raios.clientWidth, hh = raios.clientHeight;
      raios.width = w*d; raios.height = hh*d; cx.scale(d,d);
      var ox = w/2, oy = hh*1.05, semente = 7;
      function rnd(){ semente = (semente*16807) % 2147483647; return semente/2147483647; }
      for(var i=0;i<140;i++){
        var a = Math.PI + rnd()*Math.PI, len = hh*(.6+rnd()*.9);
        cx.strokeStyle = "rgba(250,250,249," + (.05 + rnd()*.18) + ")"; cx.lineWidth = .6;
        cx.beginPath(); cx.moveTo(ox, oy);
        cx.quadraticCurveTo(ox + Math.cos(a)*len*.5 + (rnd()-.5)*80, oy + Math.sin(a)*len*.5, ox + Math.cos(a)*len, oy + Math.sin(a)*len); cx.stroke();
        cx.fillStyle = "rgba(250,250,249,.55)"; cx.fillRect(ox + Math.cos(a)*len*rnd(), oy + Math.sin(a)*len*rnd(), 1.4, 1.4);
      }
    };
    desenhaRaios();
    var ultimaLargura = window.innerWidth;
    window.addEventListener("resize", function(){ if(window.innerWidth !== ultimaLargura){ ultimaLargura = window.innerWidth; desenhaRaios(); } });
  }

  /* aviso de cookies (mesma escolha guardada da versão anterior) */
  var CHAVE = "camer-cookies";
  function le(){ try{ return localStorage.getItem(CHAVE); }catch(e){ return null; } }
  function grava(v){ try{ v ? localStorage.setItem(CHAVE, v) : localStorage.removeItem(CHAVE); }catch(e){} }
  function aplica(v){ var ph = window.posthog; if(!ph) return; if(v==="aceito" && ph.opt_in_capturing) ph.opt_in_capturing(); if(v==="recusado" && ph.opt_out_capturing) ph.opt_out_capturing(); }
  var aviso = document.querySelector(".cookie");
  if(aviso){
    var abre = function(){ aviso.hidden = false; requestAnimationFrame(function(){ aviso.classList.add("aberto"); }); };
    var fecha = function(){ aviso.classList.remove("aberto"); setTimeout(function(){ aviso.hidden = true; }, 400); };
    var escolha = le();
    if(escolha) aplica(escolha); else setTimeout(abre, 1400);
    aviso.querySelectorAll("[data-cookies]").forEach(function(b){ b.addEventListener("click", function(){ var v = b.getAttribute("data-cookies"); grava(v); aplica(v); fecha(); }); });
    document.querySelectorAll("[data-cookies-rever]").forEach(function(b){ b.addEventListener("click", function(){ grava(null); abre(); }); });
  }
})();
