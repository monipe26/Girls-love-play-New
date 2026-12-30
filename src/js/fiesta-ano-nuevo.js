/* Celebración breve de Año Nuevo GLP. Conserva el confeti original y suma destellos discretos. */
(function(){
  var params=new URLSearchParams(window.location.search);
  var prueba=params.get('fiesta')==='preview';
  var ahora=new Date();
  var inicio=new Date('2026-12-30T00:00:00');
  var fin=new Date('2027-01-03T00:00:00');
  var activa=ahora>=inicio&&ahora<fin;
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  try{if(localStorage.getItem('glpFiestaDesactivada')==='1')return;}catch(e){}
  if(!prueba&&!activa)return;
  try{if(!prueba&&sessionStorage.getItem('glpFiestaVista')==='1')return;}catch(e){}
  function iniciar(){
    if(!document.body)return;
    var capa=document.createElement('div');capa.id='glp-ano-nuevo';capa.setAttribute('aria-hidden','true');
    var cerrar=document.createElement('button');cerrar.className='glp-cerrar';cerrar.type='button';cerrar.setAttribute('aria-label','Cerrar animación');cerrar.textContent='×';
    cerrar.addEventListener('click',finalizar);capa.appendChild(cerrar);
    var desactivar=document.createElement('button');desactivar.className='glp-desactivar';desactivar.type='button';desactivar.textContent='Desactivar efecto';
    desactivar.addEventListener('click',function(){try{localStorage.setItem('glpFiestaDesactivada','1')}catch(e){}finalizar()});capa.appendChild(desactivar);
    var colores=['#d9a7b8','#f4d58d','#d9dce5','#fff0c2','#c98d9f'];
    for(var i=0;i<105;i++){
      var p=document.createElement('i');p.className='glp-particula';
      if(i%7===0)p.classList.add('glp-brillo');
      var ancho=i%7===0?5:4+Math.random()*7;
      p.style.setProperty('--x',Math.random()*100+'vw');p.style.setProperty('--w',ancho+'px');p.style.setProperty('--h',(i%7===0?5:9+Math.random()*13)+'px');
      p.style.setProperty('--c',colores[Math.floor(Math.random()*colores.length)]);p.style.setProperty('--r',Math.random()*180+'deg');p.style.setProperty('--rad',i%7===0?'50%':'1px');
      p.style.setProperty('--d',(6+Math.random()*5)+'s');p.style.setProperty('--delay',(Math.random()*2)+'s');p.style.setProperty('--drift',(-90+Math.random()*180)+'px');capa.appendChild(p);
    }
    for(var j=0;j<9;j++){var estrella=document.createElement('i');estrella.className='glp-estrella';estrella.style.setProperty('--x',(8+Math.random()*84)+'vw');estrella.style.setProperty('--y',(12+Math.random()*68)+'vh');estrella.style.setProperty('--delay',(Math.random()*2)+'s');capa.appendChild(estrella)}
    document.body.appendChild(capa);var temporizador=setTimeout(finalizar,8500);
    function finalizar(){clearTimeout(temporizador);capa.classList.add('glp-oculto');setTimeout(function(){capa.remove()},550);try{if(!prueba)sessionStorage.setItem('glpFiestaVista','1')}catch(e){}}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
})();
