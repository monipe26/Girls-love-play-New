/* Celebración breve de Año Nuevo GLP: confeti existente + destellos discretos.
   Activa del 30/12/2026 al 02/01/2027 inclusive. Vista previa: ?fiesta=preview */
(function(){
  var params=new URLSearchParams(window.location.search);
  var prueba=params.get('fiesta')==='preview';
  var ahora=new Date();
  var inicio=new Date('2026-12-30T00:00:00');
  var fin=new Date('2027-01-03T00:00:00');
  var activa=ahora>=inicio&&ahora<fin;
  if(!prueba&&!activa)return;
  try{if(!prueba&&sessionStorage.getItem('glpFiestaVista')==='1')return;}catch(e){}
  var reducido=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function iniciar(){
    if(!document.body)return;
    var capa=document.createElement('div');capa.id='glp-ano-nuevo';capa.setAttribute('aria-hidden','true');
    var cerrar=document.createElement('button');cerrar.className='glp-cerrar';cerrar.type='button';
    cerrar.setAttribute('aria-label','Desactivar efecto de Año Nuevo');cerrar.textContent='✕';
    cerrar.addEventListener('click',finalizar);capa.appendChild(cerrar);
    var colores=['#d9a7b8','#f4d58d','#d9dce5','#fff0c2','#c98d9f'];
    if(!reducido){
      for(var i=0;i<85;i++){
        var p=document.createElement('i');p.className='glp-particula';
        if(i%7===0)p.classList.add('glp-brillo');
        p.style.setProperty('--x',Math.random()*100+'vw');
        p.style.setProperty('--w',(i%7===0?5:4+Math.random()*7)+'px');
        p.style.setProperty('--h',(i%7===0?5:9+Math.random()*13)+'px');
        p.style.setProperty('--c',colores[Math.floor(Math.random()*colores.length)]);
        p.style.setProperty('--r',Math.random()*180+'deg');
        p.style.setProperty('--rad',i%7===0?'50%':'1px');
        p.style.setProperty('--d',(4.5+Math.random()*1.5)+'s');
        p.style.setProperty('--delay',(Math.random()*1.5)+'s');
        p.style.setProperty('--drift',(-70+Math.random()*140)+'px');
        capa.appendChild(p);
      }
      for(var j=0;j<7;j++){
        var estrella=document.createElement('i');estrella.className='glp-estrella';
        estrella.style.left=(8+Math.random()*84)+'vw';
        estrella.style.top=(10+Math.random()*65)+'vh';
        estrella.style.animationDelay=(Math.random()*1.8)+'s';
        capa.appendChild(estrella);
      }
    }
    document.body.appendChild(capa);
    var temporizador=setTimeout(finalizar,reducido?1200:6000);
    function finalizar(){
      clearTimeout(temporizador);capa.classList.add('glp-oculto');
      setTimeout(function(){capa.remove()},550);
      try{sessionStorage.setItem('glpFiestaVista','1')}catch(e){}
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
})();
