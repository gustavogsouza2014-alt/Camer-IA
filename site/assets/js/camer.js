(function(){
  "use strict";
  var calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* linhas onduladas do fundo */
  document.querySelectorAll(".ondas").forEach(function(caixa){
    var W = 1600, H = 900, n = 34, d = "";
    for(var i=0;i<n;i++){
      var y0 = -200 + i*34, a = 120 + i*3, f = .0022 + i*.00002, fase = i*.16;
      d += "M0 " + (y0 + Math.sin(fase)*a).toFixed(1);
      for(var x=40;x<=W;x+=40){ d += " L" + x + " " + (y0 + Math.sin(x*f + fase)*a + Math.cos(x*.0011 + i*.3)*60).toFixed(1); }
    }
    caixa.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="' + d + '"/></svg>';
  });

  /* topo */
  var nav = document.querySelector(".nav");
  function navEstado(){ nav.classList.toggle("rolou", window.scrollY > 20); }
  window.addEventListener("scroll", navEstado, {passive:true}); navEstado();

  var botaoMenu = document.querySelector(".nav__menu"), menu = document.getElementById("menu");
  if(botaoMenu && menu){
    botaoMenu.addEventListener("click", function(){
      var abre = botaoMenu.getAttribute("aria-expanded") !== "true";
      botaoMenu.setAttribute("aria-expanded", abre); menu.hidden = !abre;
      botaoMenu.setAttribute("aria-label", abre ? "Fechar o menu" : "Abrir o menu");
    });
    menu.addEventListener("click", function(e){ if(e.target.closest("a")){ botaoMenu.setAttribute("aria-expanded","false"); menu.hidden = true; } });
  }

  /* aparecer ao rolar */
  var alvos = document.querySelectorAll(".revela,[data-ver]");
  if("IntersectionObserver" in window && !calmo){
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("visto"); io.unobserve(e.target); } }); }, {rootMargin:"0px 0px -10% 0px"});
    alvos.forEach(function(el){ io.observe(el); });
  } else { alvos.forEach(function(el){ el.classList.add("visto"); }); }

  /* texto que escurece palavra por palavra com a rolagem */
  var manifesto = document.querySelector(".manifesto");
  if(manifesto){
    var texto = manifesto.textContent.trim();
    manifesto.setAttribute("aria-label", texto);
    manifesto.innerHTML = texto.split(/\s+/).map(function(w){ return '<span class="p" aria-hidden="true">' + w + '</span>'; }).join(" ");
    var palavras = manifesto.querySelectorAll(".p"), pedido = 0;
    var pinta = function(){
      pedido = 0;
      var r = manifesto.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.min(1, Math.max(0, (vh*.85 - r.top) / (r.height + vh*.35)));
      var k = Math.round(p * palavras.length);
      for(var i=0;i<palavras.length;i++){ palavras[i].classList.toggle("on", i < k); }
    };
    if(calmo){ palavras.forEach(function(w){ w.classList.add("on"); }); }
    else { window.addEventListener("scroll", function(){ if(!pedido) pedido = requestAnimationFrame(pinta); }, {passive:true}); pinta(); }
  }

  /* números que contam */
  document.querySelectorAll("[data-conta]").forEach(function(el){
    var fim = parseFloat(el.getAttribute("data-conta"));
    if(calmo || !("IntersectionObserver" in window)){ el.textContent = fim; return; }
    el.textContent = "0";
    var ob = new IntersectionObserver(function(es){
      if(!es[0].isIntersecting) return; ob.disconnect();
      var t0 = performance.now(), dur = 1400;
      (function passo(t){ var f = Math.min(1,(t-t0)/dur); f = 1-Math.pow(1-f,3); el.textContent = Math.round(fim*f); if(f<1) requestAnimationFrame(passo); })(t0);
    });
    ob.observe(el);
  });

  /* só uma pergunta aberta por vez */
  var faqs = document.querySelectorAll(".lista-faq details");
  faqs.forEach(function(d){ d.addEventListener("toggle", function(){ if(d.open) faqs.forEach(function(o){ if(o !== d) o.open = false; }); }); });

  /* aviso de cookies (mesma escolha guardada das versões anteriores) */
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
