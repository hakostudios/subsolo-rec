"use strict";
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const clamp = (value,min=0,max=1) => Math.max(min,Math.min(max,value));
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const small = matchMedia("(max-width:680px)");
const gs = window.gsap;
const trigger = window.ScrollTrigger;
if(gs && trigger) gs.registerPlugin(trigger);
document.documentElement.classList.add("js");
let paused=reduced.matches, heroVisible=true, outroVisible=false;
const motion=$(".motion"),hero=$(".hero"),stage=$(".stage"),letters=$$(".letters i"),word=$(".letters"),platter=$(".platter");
const wave=$(".wave"),pen=wave.getContext("2d");
let x=.59,y=.53,aimX=x,aimY=y,energy=.1,impulse=.1,phase=0,lastTime=0,raf=0,waveW=1,waveH=1,drawRecord=null;
let letterCenters=[];
function sizeStage(){
  waveW=stage.clientWidth;waveH=stage.clientHeight;
  const dpr=Math.min(devicePixelRatio,1.6);
  wave.width=Math.round(waveW*dpr);wave.height=Math.round(waveH*dpr);
  pen.setTransform(dpr,0,0,dpr,0,0);
  const available=waveW*(small.matches ? .94 : .83);
  word.style.setProperty("--fit",available/word.offsetWidth);
  const bounds=stage.getBoundingClientRect();
  letterCenters=letters.map(letter=>{
    const rect=letter.getBoundingClientRect();
    return (rect.left+rect.width/2-bounds.left)/bounds.width;
  });
  paint();
}
const outro=$(".outro-wave"), outroPen=outro.getContext("2d"), join=$(".join");
let outroX=.6,outroAim=.6,outroW=0,outroH=0;
function frequency(ctx,w,h,t,focus,power){
  ctx.clearRect(0,0,w,h);
  for(let layer=0;layer<3;layer++){
    ctx.beginPath();
    for(let px=0;px<=w+3;px+=3){
      const u=px/w, local=Math.exp(-Math.pow((u-focus)*5,2));
      const envelope=.10+.68*Math.pow(.5+.5*Math.cos(u*22-t*.56),5)+local*(.22+power*.7);
      const carrier=Math.sin(u*65-t*2+layer*.37)+.44*Math.sin(u*112+t*1.3-layer*.33);
      const level=h*(.51+carrier*envelope*.104+layer*.009*Math.cos(u*32+t)+.011*Math.sin(u*14+t*.7));
      if(px===0)ctx.moveTo(px,level);else ctx.lineTo(px,level);
    }
    ctx.strokeStyle=["#edc071","rgba(218,158,75,.52)","rgba(246,213,153,.28)"][layer];
    ctx.lineWidth=layer===0?1.5:1;ctx.stroke();
  }
  ctx.fillStyle="rgba(239,206,144,.44)";
  for(let i=0;i<19;i++){
    const depth=.4+(i%5)*.15;
    const u=(i*.618+t*.003*depth+(focus-.5)*depth*.012+1)%1;
    ctx.fillRect(w*u,h*(.16+.69*((i*.437)%1)+.016*Math.sin(t*.5+i)),i%4===0?1.8:1,1.4);
  }
}
function paintOutro(){
  frequency(outroPen,outroW,outroH,phase,outroX,.22);
  join.style.setProperty("--outro-tilt",(-17+(outroX-.5)*19).toFixed(1)+"deg");
}
new ResizeObserver(()=>{
  outroW=outro.clientWidth;outroH=outro.clientHeight;
  const scale=Math.min(devicePixelRatio,1.5);
  outro.width=Math.round(outroW*scale);outro.height=Math.round(outroH*scale);
  outroPen.setTransform(scale,0,0,scale,0,0);paintOutro();
}).observe(outro);
function touchOutro(e){const rect=join.getBoundingClientRect();outroAim=clamp((e.clientX-rect.left)/rect.width);}
join.addEventListener("pointermove",touchOutro,{passive:true});join.addEventListener("pointerdown",touchOutro,{passive:true});
function paint(){
  frequency(pen,waveW,waveH,phase,x,energy);
  drawRecord?.(phase,(x-.5)*2,(y-.5)*2);
  platter.style.setProperty("--tx",((.5-y)*9).toFixed(2)+"deg");
  platter.style.setProperty("--ty",((x-.5)*14).toFixed(2)+"deg");
  letters.forEach((letter,i)=>{
    const weight=Math.exp(-Math.pow(((letterCenters[i]??i/6)-x)*6,2))*energy;
    const angle=paused?0:Math.sin(phase*.55+i*1.2)*.95+weight*Math.sin(phase*2+i*.45)*3.6;
    letter.style.transform="translateY("+(-weight*12).toFixed(1)+"px) skewX("+(angle+weight*(y-.5)*12).toFixed(2)+"deg) scaleY("+(1+weight*.095).toFixed(3)+")";
  });
}
function tick(now){
  raf=0;
  if(paused || document.hidden || (!heroVisible && !outroVisible) || modal.open) {lastTime=0;return;}
  if(lastTime && now-lastTime<30){raf=requestAnimationFrame(tick);return;}
  const dt=lastTime?Math.min((now-lastTime)/1000,.09):0;
  lastTime=now;phase+=dt;
  x+=(aimX-x)*.16;y+=(aimY-y)*.16;energy+=(impulse-energy)*.12;impulse*=.93;
  if(heroVisible)paint();
  if(outroVisible){outroX+=(outroAim-outroX)*.13;paintOutro();}
  raf=requestAnimationFrame(tick);
}
function animateHero(){if(!raf)raf=requestAnimationFrame(tick);}
function interact(e){
  if(paused)return;
  const b=stage.getBoundingClientRect();
  const next=clamp((e.clientX-b.left)/b.width);
  impulse=clamp(.45+Math.abs(next-aimX)*4);aimX=next;aimY=clamp((e.clientY-b.top)/b.height);
}
stage.addEventListener("pointermove",interact,{passive:true});stage.addEventListener("pointerdown",interact,{passive:true});
stage.addEventListener("pointerleave",()=>{aimX=.59;aimY=.53;});
new ResizeObserver(sizeStage).observe(stage);
document.fonts.ready.then(sizeStage);
import("./vinil.js").then(({makeVinyl})=>{drawRecord=makeVinyl($(".vinyl"));paint();}).catch(()=>{});
const nav=$("#main-nav"),menu=$(".menu");
function setMenu(open){nav.classList.toggle("open",open);menu.setAttribute("aria-expanded",String(open));}
menu.addEventListener("click",()=>setMenu(menu.getAttribute("aria-expanded")!=="true"));
nav.addEventListener("click",()=>setMenu(false));small.addEventListener("change",()=>setMenu(false));
document.addEventListener("keydown",e=>{if(e.key==="Escape" && menu.getAttribute("aria-expanded")==="true"){setMenu(false);menu.focus();}});

const servicePanels=$$(".service"),channels=$$(".channel"),faders=$$(".fader"),listen=$(".listen"),lab=$("#lab");
let selected=0,mix=null,wantsSound=false,audioVersion=0;
function selectService(index){
  const changed=selected!==index;selected=index;
  channels.forEach((column,i)=>{
    column.classList.toggle("selected",i===index);
    $(".service-key",column).setAttribute("aria-pressed",String(i===index));
    servicePanels[i].hidden=i!==index;
  });
  if(changed && gs && !paused)gs.fromTo(servicePanels[index],{x:8,opacity:.5},{x:0,opacity:1,duration:.25,overwrite:true,clearProps:"transform,opacity"});
}
channels.forEach((column,i)=>{
  $(".service-key",column).addEventListener("click",()=>selectService(i));
  const fader=faders[i];
  fader.addEventListener("focus",()=>selectService(i));
  fader.addEventListener("pointerdown",()=>selectService(i));
  fader.addEventListener("input",()=>{
    column.style.setProperty("--level",fader.value+"%");fader.setAttribute("aria-valuetext",fader.value+"%");
    mix?.level(i,Number(fader.value));selectService(i);
  });
});
selectService(0);
function audioLabel(on){
  listen.setAttribute("aria-pressed",String(on));$("span",listen).textContent=on?"Parar mix":"Ouvir mix";$("i",listen).textContent=on?"Ⅱ":"▷";
}
const spectrum=$(".spectrum"),scope=spectrum.getContext("2d");
const heldPeaks=new Float32Array(49);
function drawSpectrum(bins){
  const {width:w,height:h}=spectrum;
  const count=49,step=w/count;
  scope.fillStyle="#0d100c";scope.fillRect(0,0,w,h);
  for(let i=0;i<count;i++){
    const bin=Math.round(Math.pow(500,i/(count-1))),value=bins?bins[bin]/255:0;
    heldPeaks[i]=bins?Math.max(value,heldPeaks[i]-.042):0;
    for(let row=0;row<12;row++){
      scope.fillStyle=(value>0 && row<=value*11)?(row>8?"#f5d493":"#af8847"):"#24251b";
      scope.fillRect(i*step+2,h-(row+1)*5,step-3,3);
    }
    if(heldPeaks[i]>.06){scope.fillStyle="#e8cf94";scope.fillRect(i*step+2,h-(1+Math.round(heldPeaks[i]*11))*5,step-3,1);}
  }
}
drawSpectrum(null);
const desk=$(".desk");
function lightDesk(e){
  if(paused)return;
  const rect=desk.getBoundingClientRect();
  desk.style.setProperty("--lamp",((e.clientX-rect.left)/rect.width*100).toFixed(1)+"%");
}
desk.addEventListener("pointermove",lightDesk,{passive:true});desk.addEventListener("pointerdown",lightDesk,{passive:true});
let meterTimer;
function updateMeters(){
  drawSpectrum(mix.frequencies());
  desk.style.setProperty("--needle",(-46+92*clamp((mix.masterDb()+36)/36)).toFixed(1)+"deg");
  channels.forEach((c,i)=>c.style.setProperty("--vu",(mix.readLevel(i)*100).toFixed(1)+"%"));
}
function stopMix(){desk.style.removeProperty("--needle");clearInterval(meterTimer);drawSpectrum(null);channels.forEach(c=>c.style.setProperty("--vu","0%"));lab.classList.remove("sounding");++audioVersion;wantsSound=false;audioLabel(false);mix?.stop().catch(()=>{});}
listen.addEventListener("click",async()=>{
  if(wantsSound){stopMix();return;}
  wantsSound=true;const current=++audioVersion;
  try{
    if(!mix){
      // O contexto de áudio é criado diretamente no gesto que liga a mesa.
      if(current!==audioVersion)return;
      mix=createMix(faders.map(f=>Number(f.value)));
    }
    await mix.start();
    if(current!==audioVersion){if(!wantsSound)await mix.stop();return;}
    lab.classList.add("sounding");clearInterval(meterTimer);meterTimer=setInterval(updateMeters,65);audioLabel(true);$(".audio-status").textContent="";
  }catch{stopMix();$(".audio-status").textContent="O navegador não conseguiu iniciar o áudio. Os canais continuam disponíveis para explorar os serviços.";}
});
const reservations=$("#reservas");
$(".booking-link").addEventListener("click",()=>{reservations.open=true;});
$$(".reserve").forEach(link=>link.addEventListener("click",()=>{
  reservations.open=true;$("select",reservations).value=link.dataset.service;
}));
const modal=$(".cinema"),player=$("video",modal);
function mediaUrl(video,base){
  return "assets/"+base+(video.canPlayType('video/webm; codecs="vp9"')?".webm":".mp4");
}
player.addEventListener("error",()=>{
  if(!modal.open || !player.hasAttribute("src"))return;
  if(player.src.endsWith(".webm")){
    player.src=player.src.replace(/\.webm$/,".mp4");
    player.play().catch(()=>{});
  }else{
    const status=$(".film-status");status.hidden=false;status.textContent="Não foi possível carregar o filme. Feche para voltar à galeria.";
  }
});
$$("a[data-film]").forEach(link=>link.addEventListener("click",e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!modal.showModal)return;
  e.preventDefault();stopMix();$("#film-title").textContent=link.dataset.title;
  const base=link.dataset.film==="cinema/filme" && small.matches?"cinema/filme-vertical":link.dataset.film;
  const still=roomImages[link.classList.contains("room-film")?roomIndex:0];
  player.poster=still.currentSrc||still.src;$(".film-status").hidden=true;
  modal.showModal();$("[data-close]",modal).focus({preventScroll:true});animateHero();player.src=mediaUrl(player,base);player.play().catch(()=>{});
}));
modal.addEventListener("keydown",e=>{
  if(e.key==="Escape" && !document.fullscreenElement){e.preventDefault();modal.close();}
});
$("[data-close]").addEventListener("click",()=>modal.close());
modal.addEventListener("click",e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close();}});
modal.addEventListener("close",()=>{if(modal.open)return;player.pause();player.removeAttribute("src");player.load();animateHero();});
const house=$("#casa"),screen=$(".gallery-screen"),rooms=$$(".room"),indices=$$(".room-index button"),arrows=$$("[data-step]"),roomFilm=$(".room-film");
const roomImages=rooms.map(room=>$("img",room));
const counter=$(".counter",house),roomName=$(".room-name",house),roomList=$(".room-list",house);
const lastRoom=rooms.length-1;
let roomIndex=-1,travel=0,galleryTrigger=null,lastPosition=NaN;
screen.tabIndex=0;screen.setAttribute("aria-label","Galeria da casa. Use as setas para mudar de ambiente.");
function drawGallery(p,force=false){
  p=clamp(p,0,lastRoom);
  if(!force && Math.abs(lastPosition-p)<.0004)return;
  lastPosition=p;const index=Math.round(p);
  rooms.forEach((room,i)=>{
    const d=i-p,visible=Math.abs(d)<1.001;
    room.style.visibility=visible?"visible":"hidden";
    if(!visible && !force)return;
    room.style.transform="translate3d("+(d*100).toFixed(3)+"%,0,0)";
    room.style.setProperty("--drift",(-d*4).toFixed(2)+"%");
    room.style.setProperty("--zoom",(1.09+Math.abs(d)*.04).toFixed(3));
  });
  screen.style.setProperty("--progress",((p+1)/rooms.length).toFixed(4));
  if(index===roomIndex&&!force)return;
  const title=$("figcaption",rooms[index]).textContent,film=rooms[index].dataset.film;
  roomIndex=index;
  rooms.forEach((room,i)=>room.setAttribute("aria-hidden",String(i!==index)));
  counter.textContent=String(index+1).padStart(2,"0")+" / "+String(rooms.length).padStart(2,"0");
  roomName.textContent=title;
  roomName.classList.toggle("room-name-long",rooms[index].hasAttribute("data-long-title"));
  roomFilm.dataset.film=film;roomFilm.dataset.title=title;roomFilm.href="assets/"+film+".mp4";
  indices.forEach((b,i)=>i===index?b.setAttribute("aria-current","true"):b.removeAttribute("aria-current"));
  arrows[0].disabled=index===0;arrows[1].disabled=index===lastRoom;
  if(!paused && gs)gs.fromTo(roomName,{opacity:.35,y:14},{opacity:1,y:0,duration:.36,clearProps:"transform,opacity",overwrite:true});
}
function galleryProgress(){
  return travel?clamp(-house.getBoundingClientRect().top/travel)*lastRoom:roomIndex;
}
function configureGallery(){
  galleryTrigger?.scrollTrigger?.kill();galleryTrigger?.kill();galleryTrigger=null;
  house.classList.toggle("scroll-gallery",!paused);
  travel=paused?0:Math.round(Math.max(315,screen.clientHeight*.64)*lastRoom);
  house.style.setProperty("--travel",travel+"px");
  if(paused){
    gs?.killTweensOf(roomName);
    roomName.style.removeProperty("transform");roomName.style.removeProperty("opacity");
    moveCamera(0,0);
  }
  if(gs && trigger && travel){
    const frame={position:0};
    galleryTrigger=gs.to(frame,{position:lastRoom,ease:"none",onUpdate:()=>drawGallery(frame.position),
      scrollTrigger:{trigger:house,start:"top top",end:()=>"+="+travel,scrub:.18,invalidateOnRefresh:true}});
  }
  drawGallery(travel?galleryProgress():Math.max(0,roomIndex),true);
}
function jump(index){
  index=clamp(index,0,lastRoom);
  if(paused){drawGallery(index,true);return;}
  const y=scrollY+house.getBoundingClientRect().top+travel*index/lastRoom;
  window.scrollTo({top:y,behavior:"smooth"});
}
indices.forEach((b,i)=>b.addEventListener("click",()=>{jump(i);roomList.open=false;$("summary",roomList).focus({preventScroll:true});}));arrows.forEach(b=>b.addEventListener("click",()=>jump(roomIndex+Number(b.dataset.step))));
screen.addEventListener("keydown",e=>{
  if(roomList.open && roomList.contains(e.target))return;
  const keys={ArrowRight:roomIndex+1,ArrowLeft:roomIndex-1,Home:0,End:lastRoom};
  if(!(e.key in keys))return;e.preventDefault();jump(keys[e.key]);
});
const cameraPosition={x:0,y:0};
function drawCamera(){
  screen.style.setProperty("--camera-x",cameraPosition.x.toFixed(3)+"%");
  screen.style.setProperty("--camera-y",cameraPosition.y.toFixed(3)+"%");
}
const cameraX=gs?.quickTo(cameraPosition,"x",{duration:.6,ease:"power2.out",onUpdate:drawCamera});
const cameraY=gs?.quickTo(cameraPosition,"y",{duration:.6,ease:"power2.out",onUpdate:drawCamera});
function moveCamera(x,y){
  if(cameraX && cameraY && !paused){cameraX(x);cameraY(y);return;}
  cameraX?.tween.pause();cameraY?.tween.pause();
  cameraPosition.x=x;cameraPosition.y=y;drawCamera();
}
screen.addEventListener("pointermove",e=>{
  if(paused || e.pointerType!=="mouse")return;
  const bounds=screen.getBoundingClientRect();
  moveCamera((.5-(e.clientX-bounds.left)/bounds.width)*4,(.5-(e.clientY-bounds.top)/bounds.height)*3);
},{passive:true});
screen.addEventListener("pointerleave",()=>moveCamera(0,0));
let swipe=null;
screen.addEventListener("pointerdown",e=>{
  if(e.pointerType==="touch" && e.isPrimary && !e.target.closest("a,button,summary"))
    swipe={id:e.pointerId,x:e.clientX,y:e.clientY,index:roomIndex};
});
screen.addEventListener("pointercancel",()=>swipe=null);
screen.addEventListener("pointerup",e=>{if(swipe?.id!==e.pointerId)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.25)jump(swipe.index+(dx<0?1:-1));swipe=null;});
let letterMotion=null;
function updateMotion(){
  document.documentElement.classList.toggle("motion-off",paused);motion.setAttribute("aria-pressed",String(paused));
  const label=paused?"Ativar movimento":"Pausar movimento";motion.setAttribute("aria-label",label);$("span",motion).textContent=label;$("i",motion).textContent=paused?"▷":"Ⅱ";
  letterMotion?.revert();letterMotion=null;
  if(gs && trigger && !paused)letterMotion=gs.context(()=>{
    gs.fromTo(".manifest-word",{yPercent:i=>i<4?21:13,rotation:i=>i<4?1.4:-2,opacity:.47},{yPercent:0,rotation:0,opacity:1,stagger:.16,ease:"none",scrollTrigger:{trigger:".manifesto-title",start:"top 92%",end:"bottom 66%",scrub:.22}});
    gs.to(".hero-center",{yPercent:18,opacity:.2,scale:.96,ease:"none",scrollTrigger:{trigger:hero,start:"top top",end:"bottom top",scrub:true}});
  });
  configureGallery();animateHero();
}
motion.addEventListener("click",()=>{paused=!paused;updateMotion();});
reduced.addEventListener("change",()=>{paused=reduced.matches;updateMotion();});
const view=new IntersectionObserver(entries=>{
  for(const e of entries){
    if(e.target===hero)heroVisible=e.isIntersecting;
    if(e.target===lab&&!e.isIntersecting&&wantsSound)stopMix();
    if(e.target===join){outroVisible=e.isIntersecting;$(".join-disc").classList.toggle("on-screen",outroVisible);}
  }
  animateHero();
});
[hero,lab,$(".join")].forEach(s=>view.observe(s));
let scrollFrame=0;
function onScroll(){
  scrollFrame=0;
  const floating=scrollY>innerHeight && house.getBoundingClientRect().top>innerHeight;
  $(".whats").classList.toggle("show",floating);
  if(travel&&!galleryTrigger)drawGallery(galleryProgress());
}
addEventListener("scroll",()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(onScroll);},{passive:true});
let resizeTimer;
let viewportWidth=innerWidth,viewportHeight=innerHeight;
addEventListener("resize",()=>{
  clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{
    if(innerWidth===viewportWidth && Math.abs(innerHeight-viewportHeight)<100)return;
    viewportWidth=innerWidth;viewportHeight=innerHeight;configureGallery();trigger?.refresh();
  },150);
});
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopMix();animateHero();});
const oldIds={"#sobre":"movimento","#espacos":"casa","#fotos":"casa","#servicos":"lab","#estudio":"casa","#ensaio":"casa","#lounge":"casa","#eventos":"lab","#coworking":"lab"};
function handleHash(){
  if(location.hash==="#reservas")reservations.open=true;
  const id=oldIds[location.hash];if(id)document.getElementById(id).scrollIntoView();
}
addEventListener("hashchange",handleHash);
updateMotion();onScroll();handleHash();
