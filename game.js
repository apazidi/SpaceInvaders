'use strict';
(() => {
const $ = id=>document.getElementById(id);
const main=document.querySelector('main'), field=$('field'), ctx=field.getContext('2d');
const {make,lay,word,chart,snow,star,diamond,heart,tree,gift,moths,boss,bullet,comet,rgb}=Knit;
const touch=matchMedia('(pointer: coarse)').matches;
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const removeDead=arr=>arr.filter(item=>!item.dead);
const read=(k,d)=>{try{return localStorage.getItem('nyi.'+k)??d}catch{return d}};
const write=(k,v)=>{try{localStorage.setItem('nyi.'+k,v)}catch{}};
let sound=read('sound','1')==='1', best=Number(read('score',0))||0, audio;
function enableAudio(){
  if(!sound)return;
  try {
    audio ||= new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}
}
// Short, non-musical game sounds. Nothing plays before a gesture.
function fx(event) {
  if(!sound||!audio||audio.state!=='running')return;
  const [freq,end,len,vol,type='sine']={
    fire:[990,510,.065,.026],pop:[435,85,.115,.12,'triangle'],catch:[560,1760,.19,.08],
    hit:[160,36,.3,.18,'triangle'],tap:[530,780,.085,.08],victory:[270,1800,.48,.07],
    swoop:[540,96,.27,.047],lost:[280,45,.5,.09,'triangle']
  }[event];
  const t=audio.currentTime, o=audio.createOscillator(), gain=audio.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(vol,t+.006);
  gain.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(gain).connect(audio.destination);
  o.start(t);o.stop(t+len+.01);
}

let H=720, scale=1, top=0, left=0, mode='home', world, ready=false;
let pressed=new Set(), pointer=null, clock=0;
const photo=new Image(), portrait=new Image();
function resize(){
  if(!ready)return;
  const W=main.clientWidth,V=main.clientHeight,aspect=W/V,oldH=H;
  const active=mode!=='home'&&mode!=='help';
  const phone=portrait.naturalWidth>0&&(aspect<.69||!photo.naturalWidth);
  const bg=$('cloth'), b=bg.getContext('2d'),dpr=Math.min(2,window.devicePixelRatio||1);
  bg.width=Math.round(W*dpr);bg.height=Math.round(V*dpr);
  b.scale(dpr,dpr);b.imageSmoothingQuality='high';
  if(!photo.naturalWidth&&!portrait.naturalWidth){
    scale=Math.min(W/700,V/960);top=(V-720*scale)/2;H=720;
    b.fillStyle="#800a16";b.fillRect(0,0,W,V);
  }else if(phone){
    b.drawImage(portrait,0,0,W,V);
    scale=W/792;
    top=V*.12;
    H=(V*.78)/scale;
  }else{
    // Fit the collar and both cuffs on wide screens. Move closer during play.
    const zoom=active?1.18:1;
    scale=Math.min(W/686,V/1024*zoom);
    const sw=Math.max(scale*1536,W), sh=Math.max(scale*1024,V);
    b.drawImage(photo,(W-sw)/2,(V-sh)/2,sw,sh);
    top=(V-sh)/2+sh*(164/1024);
    H=(sh*720/1024)/scale;
  }
  left=(W-640*scale)/2;
  const board=$('board');
  board.style.cssText='left:'+left+'px;top:'+top+'px;transform:scale('+scale+');height:'+H+'px';
  const resolution=clamp(scale*dpr*1.35,1.25,2.5);
  field.width=Math.ceil(704*resolution);field.height=Math.ceil((H+146)*resolution);
  field.style.width='704px';field.style.height=(H+146)+'px';
  ctx.setTransform(resolution,0,0,resolution,32*resolution,110*resolution);
  const buttonY=clamp(-top/scale+46,-47,48);
  for(const id of ['l','r'])$(id).style.top=(buttonY-44)+'px';
  if(world && H!==oldH){
    for(const item of [...world.enemies,...world.foes,...world.shots,...world.loot,...world.particles]){
      item.y*=H/oldH;
      if(item.vy!==undefined)item.vy*=H/oldH;
      if(item.baseY!==undefined)item.baseY*=H/oldH;
    }
    world.drop*=H/oldH;
  }
  ui();draw();
}
const art=(pat,x,y,w,h)=>lay(ctx,pat,x,y,w,h);
const text=(s,x,y,w,h,c,r)=>word(ctx,s,x,y,w,h,c,r);
function setButton(id,img,label){
  const button=$(id);button.hidden=false;
  button.title=label;button.setAttribute('aria-label',label);
  button.replaceChildren(img);img.setAttribute('aria-hidden','true');
}
function control(icon){
  const im=make(152,152),p=im.getContext('2d');im.style.width=im.style.height='76px';
  p.scale(2,2);p.translate(38,38);
  p.fillStyle='#3f0407a8';p.beginPath();p.arc(1,3,33,0,7);p.fill();
  p.fillStyle='#810b19';p.beginPath();p.arc(0,0,32,0,7);p.fill();
  p.strokeStyle='#f1cc9a';p.lineWidth=2.6;p.setLineDash([4,4]);p.stroke();p.setLineDash([]);
  p.lineWidth=4;p.lineCap='round';p.lineJoin='round';p.strokeStyle=p.fillStyle='#fff2d4';
  if(icon==='?'){p.beginPath();p.moveTo(-10,-7);p.bezierCurveTo(-8,-21,16,-15,8,-3);p.lineTo(0,3);p.lineTo(0,5);p.stroke();p.beginPath();p.arc(0,14,2.8,0,7);p.fill();}
  else if(icon==='pause'){p.fillRect(-11,-13,7,26);p.fillRect(4,-13,7,26)}
  else if(icon==='close'){
    p.beginPath();p.moveTo(-10,-10);p.lineTo(10,10);p.moveTo(10,-10);p.lineTo(-10,10);p.stroke();
  }else{
    p.beginPath();p.moveTo(-16,-6);p.lineTo(-9,-6);p.lineTo(0,-14);p.lineTo(0,14);
    p.lineTo(-9,6);p.lineTo(-16,6);p.closePath();p.fill();
    if(icon==='on'){
      for(const r of [10,17]){p.beginPath();p.arc(-1,0,r,-.8,.8);p.stroke()}
    }else{
      p.beginPath();p.moveTo(7,-5);p.lineTo(16,5);p.moveTo(7,5);p.lineTo(16,-5);p.stroke();
    }
  }
  return im;
}
const tabPattern=chart(Array.from({length:15},(_,j)=>Array.from({length:54},(_,i)=>
  (i<1||i>52||j===14)?'f':j===0?'v':'e').join('')));
const triangle=chart(['w....','ww...','www..','wwww.','wwwww','wwww.','www..','ww...','w....']);
function patch(label){
  const im=make(708,220),p=im.getContext('2d');
  im.style.width='354px';im.style.height='110px';
  p.scale(2,2);p.translate(177,53);
  p.shadowColor='rgba(38,0,0,.75)';p.shadowBlur=11;p.shadowOffsetY=7;
  p.beginPath();p.roundRect(-166,-45,332,90,17);p.fillStyle='#044b3f';p.fill();
  p.shadowColor='transparent';p.save();p.clip();lay(p,tabPattern,0,0,334,92);p.restore();
  p.lineWidth=2.6;p.strokeStyle='#fff2c9';p.setLineDash([6,6]);p.lineCap='round';
  p.beginPath();p.roundRect(-157,-36,314,72,11);p.stroke();
  const size=Math.min(215,32*label.length);
  lay(p,triangle,-size/2-13,0,20,30);
  word(p,label,20,0,size,label.length>7?33:38);
  return im;
}
const instruction=touch?'Веди ёлку пальцем':'Веди ёлку мышью или стрелками';
function ui(){
  const entry=mode==='home',playing=mode==='play',paused=mode==='pause',help=mode==='help';
  const end=mode==='won'||mode==='lost';
  const label=paused?'ПРОДОЛЖИТЬ':end?'ЕЩЁ РАЗ':'ИГРАТЬ';
  const y=entry?(H>920?.798:.816):help?.846:.774;
  $('play').hidden=playing;
  if(!playing){
    setButton('play',patch(label),label[0]+label.slice(1).toLowerCase());
    $('play').style.top=(H*y-48)+'px';
  }
  const back=$('back');
  back.hidden=!(paused||end);back.style.top=(H*.91-31)+'px';
  setButton('l',control(sound?'on':'off'),sound?'Выключить звук':'Включить звук');
  $('l').setAttribute('aria-pressed',String(sound));
  setButton('r',control(playing?'pause':entry?'?':'close'),playing?'Пауза':entry?'Как играть':paused?'Продолжить':'В начало');
  const hint=$('hint'),tip=$('tip');
  hint.style.fontSize=H>920?'31px':'25px'; tip.style.fontSize=H>920?'28px':'23px';
  hint.textContent=entry?instruction:paused?instruction:help?'Спаси свитер от космомоли!':end?'Рекорд · '+best:'';
  hint.style.top=H*(entry?(H>920?.901:.922):help?.198:.612)+'px';
  tip.style.top=H*(entry?(H>920?.949:.973):help?.955:.667)+'px';
  tip.textContent=entry?(best?'Рекорд · '+best:'Ёлка стреляет сама'):help?(touch?'':'Пробел — пауза'):paused?'Ёлка стреляет сама':mode==='won'?'С Новым годом!':'';
}
function state(next){
  mode=next;pressed.clear();pointer=null;
  if(next==='home')world=null;
  $('live').textContent=({home:'New Year Invaders',play:'Игра идёт',pause:'Пауза',help:'Как играть',won:'Свитер спасён',lost:'Игра окончена'})[next];
  resize();
}
function ornament(y,wide=1){
  for(let i=-9;i<=9;i++){
    const x=320+i*31*wide;
    if(i%2===0)art(diamond,x,y,17);
    else art(star,x,y,11);
  }
}
function shine(x,y,r,a) {
  const g=ctx.createRadialGradient(x,y,1,x,y,r);
  g.addColorStop(0,'rgba(255,223,105,'+a+')');g.addColorStop(1,'rgba(255,183,25,0)');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function title(){
  const t=quiet?0:clock;
  text('NEW YEAR',320,H*.051,373,53,'g',2);
  for(const x of [63,577])art(snow,x,H*.055,62);
  text('INVADERS',320,H*.17,574,81,'w',2);
  ornament(H*.27);
  const more=H-720;
  const size=clamp(79+more*.021,78,90);
  for(let i=0;i<3;i++){
    const offset=quiet?0:Math.round(3*Math.sin(t*1.25+i*.7))*5;
    const rowY=H*(.341+.101*i);
    for(let j=0;j<5;j++){
      const frame=((Math.floor(t*2.25)+i+j)%2);
      art(moths[[0,2,1][i]][frame],320+(j-2)*116+offset,rowY,size);
    }
  }
  for(const x of [55,150,216,424,490,585]){
    const outer=x<90||x>550, mid=x===150||x===490;
    art(mid?snow:outer?diamond:star,x,H*.665,mid?43:outer?24:20);
  }
  const x=320+Math.round(3*Math.sin(t*1.8))*5;
  const treeY=H*.667,treeSize=clamp(H*.098,62,99);
  shine(x,treeY-treeSize*.6,32,.5+.24*Math.sin(t*6));
  art(tree,x,treeY,treeSize);
}
function helpScreen(){
  text('КАК ИГРАТЬ',320,H*.092,515,62,'w',2);
  const lines=[
    [tree,instruction,'Иголки летят сами'],
    [moths[0][0],'Не подпускай моль к ёлке','Уворачивайся от льдинок'],
    [gift,'Лови подарки','Они дают тройной выстрел'],
    [boss,'Выдержи три волны','И победи королеву моли']
  ];
  lines.forEach(([artwork,a,b],i)=>{
    const y=H*(.313+.14*i);
    art(artwork,92,y,i===0?52:i===3?96:68);
    caption(a,170,y-17,25,'left');caption(b,170,y+18,24,'left','#ffda86');
  });
}
function caption(s,x,y,size=24,align='center',fill='#fff1d2'){
  ctx.save();ctx.textAlign=align;ctx.textBaseline='middle';ctx.font='bold '+size+'px system-ui, sans-serif';
  ctx.shadowColor='#400612';ctx.shadowBlur=5;ctx.shadowOffsetY=2;ctx.fillStyle=fill;
  ctx.fillText(s,x,y,align==='left'?465:605);ctx.restore();
}
// Positions are in a 640-unit wide field. Vertical speeds scale with height so
// a falling ice crystal takes about the same time on a phone as on a laptop.
const heroY=()=>H-76-Math.max(0,H-720)*.134;
function start(){
  enableAudio();fx('tap');
  world={time:0,wave:0,score:0,lives:3,invuln:0,boost:0,cool:0,hero:320,target:320,
    chain:0,streak:0,particles:[],labels:[],enemies:[],loot:[],foes:[],shots:[],drop:0};
  state('play');nextWave();
}
function nextWave(){
  const w=world;
  w.wave++;w.waveTime=0;w.drop=0;w.enemies=[];w.foes=[];w.shots=[];w.breakTime=0;
  w.incoming=1.8;w.intro=1.45;w.cool=.15;w.trigger=0;
  if(w.wave===4){
    w.enemies.push({kind:4,idx:0,x:320,y:H*.24,hp:35,max:35,flash:0});
  }else{
    const rows=[0,3,4,4][w.wave],cols=w.wave===3?6:5;
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const x=320+(j-(cols-1)/2)*(cols===6?88:103);
      const y=H*(.175+i*.102);
      w.enemies.push({kind:[0,2,1,3][(i+w.wave-1)%4],idx:i*cols+j,
        x,y,baseX:x,baseY:y,row:i,col:j,hp:1,flash:0});
    }
  }
  w.count=w.enemies.length;
  $('live').textContent=w.wave===4?'Королева моли':'Волна '+w.wave;
}
function award(pts){
  world.score+=pts;
  if(world.score>best){best=world.score;write('score',best)}
}
function burst(x,y,color,n=14){
  const parts=world.particles;
  for(let i=0;i<(quiet?3:n);i++){
    const a=Math.random()*Math.PI*2, r=32+Math.random()*136;
    parts.push({x,y,vx:r*Math.cos(a),vy:r*Math.sin(a)-46,rot:a,spin:Math.random()*13-6,
      life:.43+Math.random()*.38,c:rgb[Math.random()>.22?color:'w'],len:7+Math.random()*16});
  }
}
function message(x,y,s,gold=false){
  world.labels.push({x:clamp(x,70,570),y,s,life:.85,gold});
}
function hurt(){
  const w=world;if(w.invuln>0)return;
  w.lives--;w.chain=0;w.streak=0;w.boost=0;w.invuln=1.7;
  burst(w.hero,heroY(),'v',22);fx('hit');
  if(w.lives===0){w.finish=.78;w.foes=[];w.shots=[]}
}
function ice(x,y,vx,vy){
  world.foes.push({x,y,vx,vy:vy*H/720});
}
function attack(){
  const w=world,queen=w.wave===4;
  const e=w.enemies[w.trigger%w.enemies.length];
  w.trigger++;
  const aim=clamp((w.hero-e.x)*.45,-132,132);
  if(queen){
    const enraged=e.hp<16;
    w.incoming=enraged?1.18:1.38;
    const direction=w.trigger%2===0?aim*.7:0;
    for(let i=-1;i<=1;i++)ice(e.x+i*33,e.y+54,direction+i*109,238+(enraged?38:0));
    if(enraged&&w.trigger%2===1) {
      ice(e.x-66,e.y+32,-191,212);ice(e.x+66,e.y+32,191,212);
    }
  }else{
    w.incoming=[0,1.32,1.02,.84][w.wave]*(.87+Math.random()*.26);
    const pick=w.enemies[Math.floor(Math.random()*w.enemies.length)];
    const a=w.enemies.filter(m=>m.col===pick.col).at(-1);
    const drift=w.trigger%3===0?clamp((w.hero-a.x)*.54,-120,120):0;
    ice(a.x,a.y+21,drift,150+w.wave*33);
    if(w.wave===3&&w.trigger%3===1&&e!==a)ice(e.x,e.y+23,aim,221);
  }
}
function march(dt){
  const w=world,t=w.waveTime;
  w.drop+=dt*(H/720)*[0,4.4,6.1,7.5,0][w.wave];
  const drift=54*Math.sin(t*.95);
  for(const e of w.enemies){
    e.flash=Math.max(0,e.flash-dt);
    if(e.kind===4){
      e.x=320+192*Math.sin(t*.94)+25*Math.sin(t*2.3);
      e.y=H*(.244+.043*Math.sin(t*1.7));
      continue;
    }
    const tilt=e.row*.6;
    e.x=e.baseX+drift;
    e.y=e.baseY+w.drop+5*Math.sin(1.9*t+tilt+e.col*.35);
    if(w.wave===2)e.x=e.baseX+60*Math.sin(t*1.35+tilt);
    if(w.wave===3){
      e.x=e.baseX+49*Math.sin(t*1.63+tilt);
      e.y+=13*Math.sin(t*2.4+e.col*.95);
    }
    if(e.y>heroY()-43){
      if(w.invuln<=0){w.drop-=H*.12;burst(e.x,e.y,'g');hurt()}
    }
  }
}
function hit(e){
  const w=world;
  if(--e.hp>0){
    e.flash=.075;fx('pop');award(10);
    burst(e.x+(Math.random()-.5)*110,e.y+35,'t',5);
    if(e.hp===28||e.hp===13)w.loot.push({x:e.x,y:e.y+15});
    return;
  }
  e.dead=true;fx('pop');burst(e.x,e.y,['w','u','g','t','h'][e.kind],e.kind===4?75:15);
  w.chain=w.streak>0?w.chain+1:1;w.streak=1.38;
  const mult=Math.min(4,1+Math.floor(w.chain/4));
  const pts=e.kind===4?1000:([30,20,25,40][e.kind]*mult);
  award(pts);message(e.x,e.y-18,'+'+pts,mult>1);
  const killed=w.count-w.enemies.filter(m=>!m.dead).length;
  if(e.kind!==4&&killed%8===4)w.loot.push({x:e.x,y:e.y});
}
function update(dt){
  const w=world,py=heroY();
  w.time+=dt;
  for(const a of w.particles){
    a.life-=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=308*dt;a.rot+=a.spin*dt;
  }
  w.particles=w.particles.filter(a=>a.life>0);
  for(const a of w.labels){a.life-=dt;a.y-=dt*51}
  w.labels=w.labels.filter(a=>a.life>0);
  if(w.finish>0){
    w.finish-=dt;if(w.finish<=0){fx('lost');state('lost')}return;
  }
  const direction=Number(pressed.has('ArrowRight')||pressed.has('KeyD'))-
                 Number(pressed.has('ArrowLeft')||pressed.has('KeyA'));
  if(direction)w.target=clamp(w.hero+direction*490*dt,36,604);
  w.hero+=clamp(w.target-w.hero,-1060*dt,1060*dt);
  w.invuln=Math.max(0,w.invuln-dt);
  w.streak=Math.max(0,w.streak-dt);
  w.intro=Math.max(0,w.intro-dt);
  for(const item of w.loot){
    item.y+=193*H/720*dt;
    if(Math.abs(item.x-w.hero)<46&&Math.abs(item.y-py)<48){
      item.dead=true;w.boost=5.5;award(75);fx('catch');burst(w.hero,py-25,'g',20);
      message(w.hero,py-64,'Тройной залп!',true);
    }
  }
  w.loot=w.loot.filter(a=>!a.dead&&a.y<H);
  if(w.breakTime>0){
    w.breakTime-=dt;
    if(w.breakTime<=0){
      if(w.wave===4){award(w.lives*200);fx('victory');state('won')}
      else nextWave();
    }
    return;
  }
  w.waveTime+=dt;
  march(dt);
  if(w.finish>0)return;
  w.incoming-=dt;w.cool-=dt;w.boost=Math.max(0,w.boost-dt);
  if(w.incoming<=0&&w.enemies.length)attack();
  if(w.cool<=0) {
    fx('fire');w.cool=w.boost>0?.195:.255;
    for(const i of w.boost>0?[-1,0,1]:[0])w.shots.push({x:w.hero+i*12,y:py-50,vx:i*125});
  }
  for(const s of w.shots){
    s.y-=dt*650*H/720;s.x+=dt*s.vx;
    for(const e of w.enemies){
      if(e.dead)continue;
      const big=e.kind===4;
      if(Math.abs(s.y-e.y)<(big?53:26)&&Math.abs(s.x-e.x)<(big?76:30)){
        s.dead=true;hit(e);break;
      }
    }
  }
  w.shots=w.shots.filter(s=>!s.dead&&s.y>54&&s.x>0&&s.x<640);
  w.enemies=removeDead(w.enemies);
  if(!w.enemies.length){
    w.foes=[];w.shots=[];w.breakTime=w.wave===4?1.05:1.65;
    if(w.wave!==4&&w.lives<3){
      w.lives++;
      message(320,H*.55,'+1 жизнь',true);
    }
    return;
  }
  for(const s of w.foes){
    s.y+=dt*s.vy;s.x+=dt*s.vx;
    if(Math.abs(s.y-py)<35&&Math.abs(s.x-w.hero)<(s.y<py-6?15:27)){
      s.dead=true;hurt();if(w.finish>0)return;
    }
  }
  w.foes=w.foes.filter(s=>!s.dead&&s.y<H&&s.x>-10&&s.x<650);
}
function number(n,x,y,step,height,pad=1,c='w'){
  const s=String(n).padStart(pad,'0');
  for(let i=0;i<s.length;i++)text(s[i],x+(i-(s.length-1)/2)*step,y,step*.82,height,c);
}
function sceneSnow(t,bright=false){
  for(let i=0;i<34;i++){
    const x=(i*173.83+20+6*Math.sin(i+t))%633;
    const y=66+(i*57+t*(12+i%4*7))%(H-73);
    ctx.globalAlpha=(bright?.62:.2)+.09*Math.sin(t*1.4+i);
    art(i%6===0?snow:i%2?star:diamond,x,y,(bright?15:8)+i%5*2);
  }
  ctx.globalAlpha=1;
}
function paintGame(){
  const w=world,py=heroY(),t=w.time;
  if(!quiet)sceneSnow(t);
  number(w.score,104,25,28,33,6);
  const isBoss=w.wave===4;
  text(isBoss?'БОСС':'ВОЛНА '+w.wave,320,25,isBoss?111:166,26,'g');
  for(let i=0;i<3;i++){
    ctx.globalAlpha=i<w.lives?1:.22;art(heart,504+i*44,25,34);
  }
  ctx.globalAlpha=1;
  for(let i=0;i<50;i++){
    const yellow=isBoss&&i<Math.ceil(50*(w.enemies[0]?.hp||0)/35);
    ctx.globalAlpha=yellow?.98:.48;
    art(yellow?star:diamond,26+12*i,58,yellow?14:8);
  }
  ctx.globalAlpha=1;
  for(const e of w.enemies){
    const big=e.kind===4;
    const frame=((Math.floor(t*(1.8+.35*w.wave))+e.idx)%2);
    if(e.flash>0)ctx.globalAlpha=.54;
    if(big)art(boss,e.x,e.y,183+8*Math.sin(t*8),124);
    else art(moths[e.kind][frame],e.x,e.y,w.wave===3?67:72);
    ctx.globalAlpha=1;
  }
  for(const s of w.shots) {
    ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.vx/650);
    art(bullet,0,0,13,29);ctx.restore();
  }
  for(const a of w.foes){
    ctx.save();ctx.translate(a.x,a.y);ctx.rotate(-Math.atan2(a.vx,a.vy));
    art(comet,0,0,26,34);ctx.restore();
  }
  for(const p of w.loot){
    shine(p.x,p.y,40,.5);art(gift,p.x,p.y,44);
  }
  if(w.lives>0){
    ctx.globalAlpha=w.invuln>0&&Math.floor(t*9)%2===0?.38:1;
    shine(w.hero,py-40,25,.44);
    art(tree,w.hero,py,69);
    if(w.boost>0){
      for(const side of [-1,1])art(star,w.hero+side*36,py-24,19);
      for(let i=0;i<w.boost*2;i++)art(star,w.hero+(i-5)*7,py+57,8);
    }
    ctx.globalAlpha=1;
  }
  if(H>920){
    ornament(H-44,.98);
    if(w.wave===1&&w.waveTime<5)caption(instruction,320,H-103,29);
  }
  for(const p of w.particles){
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);
    ctx.globalAlpha=clamp(p.life*3.7,0,1);ctx.beginPath();
    ctx.moveTo(-p.len*.65,0);
    ctx.bezierCurveTo(-3,-9,2,9,p.len*.55,0);
    ctx.lineCap='round';ctx.lineWidth=4;ctx.strokeStyle=p.c;ctx.stroke();
    ctx.restore();
  }
  for(const label of w.labels){
    ctx.globalAlpha=Math.min(1,label.life*2.7);
    caption(label.s,label.x,label.y,24,'center',label.gold?'#ffdb61':'#fff5dc');
  }
  ctx.globalAlpha=1;
  if(w.intro>.08||w.breakTime>.08){
    const before=w.intro>0;
    const line=before?(isBoss?'КОРОЛЕВА МОЛИ':'ВОЛНА '+w.wave):(isBoss?'УРА!':'ГОТОВО!');
    ctx.globalAlpha=clamp((before?w.intro:w.breakTime)*2,0,1);
    text(line,320,H*.636,line.length*35,42,'w');
    ctx.globalAlpha=1;
  }
}
function results(){
  const w=world,won=mode==='won',pause=mode==='pause';
  if(won&&!quiet)sceneSnow(clock,true);
  const s=pause?'ПАУЗА':won?'СВИТЕР СПАСЁН':'МОЛЬ СЫТА';
  text(s,320,H*.11,Math.min(585,s.length*62),s.length>10?53:70,'w',2);
  ornament(H*.225);
  const x=320,y=H*.362;
  if(pause||won){
    shine(x,y-65,42,.5);art(tree,x,y,H>960?128:100);
  }else art(boss,x,y,188);
  for(const side of [-1,1]){
    art(snow,x+side*197,y,67);art(star,x+side*126,y,24);
  }
  number(w.score,320,H*.526,47,49,6,'g');
}
function playOrContinue(){
  if(!ready)return;
  if(mode==='pause'){enableAudio();fx('tap');state('play')}
  else if(mode!=='play')start();
}
function action(){
  if(mode==='play')state('pause');
  else if(mode==='pause')playOrContinue();
  else state(mode==='home'?'help':'home');
}
$('play').onclick=playOrContinue;
$('back').onclick=()=>state('home');
$('l').onclick=()=>{
  sound=!sound;write('sound',sound?'1':'0');enableAudio();fx('tap');ui();
};
$('r').onclick=action;
function follow(e){
  if(mode!=='play'||(e.pointerType!=='mouse'&&pointer!==e.pointerId))return;
  world.target=clamp((e.clientX-left)/scale,36,604);
}
main.addEventListener('pointerdown',e=>{
  if(mode!=='play'||e.target.closest('button')||!e.isPrimary)return;
  main.setPointerCapture(e.pointerId);pointer=e.pointerId;follow(e);
});
main.addEventListener('pointermove',e=>{
  if(!e.target.closest('button'))follow(e);
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])
  main.addEventListener(event,e=>{if(pointer===e.pointerId)pointer=null});
window.addEventListener('keydown',e=>{
  if(!ready||e.altKey||e.ctrlKey||e.metaKey)return;
  if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){
    e.preventDefault();pressed.add(e.code);return;
  }
  if(e.repeat){if(e.code==='Space')e.preventDefault();return;}
  if(e.code==='Escape'&&mode!=='home')action();
  if(e.code==='KeyP'&&['play','pause'].includes(mode))action();
  if(['Space','Enter'].includes(e.code)){
    if(e.target.closest?.('button')&&e.target.matches(':focus-visible')&&e.target.id!=='play'&&e.code==='Enter')return;
    e.preventDefault();
    if(mode==='play')action();else playOrContinue();
  }
});
window.addEventListener('keyup',e=>pressed.delete(e.code));
function pauseIfActive(){
  if(mode==='play')state('pause');
}
window.addEventListener('blur',pauseIfActive);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseIfActive()});
function draw(){
  ctx.clearRect(-32,-110,704,H+146);
  if(mode==='home')title();
  else if(mode==='help')helpScreen();
  else if(mode==='play')paintGame();
  else results();
}
function frame(now){
  const dt=Math.max(0,Math.min(.08,(now-previous)/1000));previous=now;
  if(!document.hidden){
    clock+=dt;
    if(mode==='play'){
      for(let rest=dt;rest>0&&mode==='play';rest-=1/120)update(Math.min(rest,1/120));
      draw();
    }else if((mode==='home'||mode==='won')&&!quiet&&now-lastMenu>1000/24){
      lastMenu=now;draw();
    }
  }
  requestAnimationFrame(frame);
}
function boot(){
  ready=true;resize();$('loading').hidden=true;
  requestAnimationFrame(frame);
}
let previous=performance.now(),lastMenu=0;
window.addEventListener('resize',resize);
photo.src='wool.webp';portrait.src='winter.webp';
Promise.allSettled([photo.decode(),portrait.decode()]).then(boot);
})();
