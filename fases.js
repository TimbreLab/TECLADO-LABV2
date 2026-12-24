/* órgão, arpejo, acordes, macros, setlist, palco e medidores */
const card=(page,title,html)=>{const s=el('section',undefined,'card');s.dataset.page=page;s.innerHTML='<h2>'+title+'</h2>'+html;$('kb').before(s);return s};
const sel2=(box,t,opts,v,fn)=>{const w=el('label',t+' ');w.append(select(opts,v,t,fn));box.append(w)};
const btn=(box,t,fn)=>{const b=el('button',t);b.onclick=fn;box.append(b);return b};

/* órgão */
const HARM=[.5,1.5,1,2,3,4,5,6,8],DB=["16'","5⅓'","8'","4'","2⅔'","2'","1⅗'","1⅓'","1'"];
const ORG={Cheio:[8,8,8,8,6,5,4,4,4],Gospel:[8,8,8,4,0,0,0,0,8],Jazz:[8,8,8,0,0,0,0,0,0],Balada:[0,0,8,4,0,0,0,0,0]};
function organVoice(m,out){const o=P.org,v=voice(m,{o:HARM.map((h,i)=>['sine',h,o.d[i]/8*.22,0]),noise:[.05,.012,2500]},out,.6),t=ac.currentTime;
  const trem=ac.createGain(),a=ac.createGain(),b=ac.createGain(),l=ac.createOscillator();v.g.disconnect();v.g.connect(trem).connect(out);
  l.frequency.value=o.fast?6.6:.8;a.gain.value=.15*o.les/100;b.gain.value=14*o.les/100+o.vib/4;l.connect(a).connect(trem.gain);l.connect(b);v.os.forEach(x=>b.connect(x.detune));l.start();v.aux.push(l);v.les=l;
  if(o.perc){const x=ac.createOscillator(),g=ac.createGain();x.frequency.value=freq(m)*2;x.base=0;g.gain.setValueAtTime(.3,t);g.gain.setTargetAtTime(0,t,.1);x.connect(g).connect(v.g);x.start();v.os.push(x)}return v}
const org=card('mesa timbres','Órgão drawbar','<div class="row" id="orgb"></div><div class="faders" id="orgd" style="margin-top:8px"></div>');
function drawOrg(){const o=P.org,r=$('orgb'),d=$('orgd');r.textContent=d.textContent='';
  btn(r,'Usar na camada',()=>setInst(sel,NI('Órgão drawbar')));
  sel2(r,'Preset',[['','—'],...Object.keys(ORG).map(k=>[k,k])],'',k=>{if(ORG[k]){o.d=[...ORG[k]];work();drawOrg()}});
  const tg=(k,t)=>{btn(r,t,()=>{o[k]=!o[k];for(const l of live.values())for(const v of l)v.les?.frequency.setTargetAtTime(o.fast?6.6:.8,ac.currentTime,.5);work();drawOrg()}).className=o[k]?'on':''};tg('fast','Leslie rápido');tg('perc','Percussão');
  for(const[k,t]of[['les','Leslie'],['vib','Vibrato']]){const[w,i]=hbar(k,t);r.append(w);slider(i,0,100,()=>o[k],x=>o[k]=x)}
  o.d.forEach((_,i)=>{const[w,inp]=fader('d'+i,DB[i]);d.append(w);slider(inp,0,8,()=>o.d[i],x=>o.d[i]=x)})}

/* acordes e arpejo */
const CH={'Desligado':[0],'Maior':[0,4,7],'Menor':[0,3,7],'Diminuto':[0,3,6],'Aumentado':[0,4,8],'7':[0,4,7,10],'7M':[0,4,7,11],'m7':[0,3,7,10],'sus2':[0,2,7],'sus4':[0,5,7],'Personalizado':null};
const keysDown=new Map(),pool=new Map();let arpT=null,arpI=0,extBpm=0;
const ivs=()=>CH[P.arp.chord]||(P.arp.chord==='Personalizado'?String(P.arp.custom||'0').split(',').map(Number).filter(n=>Number.isInteger(n)&&Math.abs(n)<25):[0]);
function keyOn(n,vel=100,ch=0){audio();const list=ivs().map(i=>n+i);keysDown.set(n,list);
  if(!P.arp.mode)return list.forEach(x=>noteOn(x,vel,ch));
  list.forEach(x=>pool.set(x,[vel,ch]));paint(n,true);if(!arpT){arpI=0;arpStep()}}
function keyOff(n){const list=keysDown.get(n)||[n];keysDown.delete(n);const still=new Set([...keysDown.values()].flat());
  list.forEach(x=>{if(!still.has(x)){pool.delete(x);if(!P.arp.mode)noteOff(x)}});paint(n,false)}
function arpStep(){if(!pool.size||!P.arp.mode){arpT=null;return}const a=P.arp,base=[...pool.keys()].sort((x,y)=>x-y);
  let seq=[];for(let o=0;o<(a.oct||1);o++)seq.push(...base.map(n=>[n+12*o,n]));
  if(a.mode==='down')seq.reverse();if(a.mode==='updown')seq=seq.concat(seq.slice(1,-1).reverse());
  const[note,src]=seq[a.mode==='random'?Math.random()*seq.length|0:arpI%seq.length],[vel,ch]=pool.get(src);
  const step=60000/(extBpm||cfg.bpm)/(a.div||2),dur=step*(1+(arpI%2?-1:1)*(a.swing||0)/100);arpI++;
  noteOn(note,vel,ch);setTimeout(()=>noteOff(note),dur*(a.gate||60)/100);arpT=setTimeout(arpStep,dur)}
function stopArp(){clearTimeout(arpT);arpT=null;pool.clear();keysDown.clear()}
const pan0=panic;panic=()=>{stopArp();pan0()};$('panic').onclick=panic;
card('mesa palco','Arpejo e acordes','<div class="row" id="arp"></div>');
function drawArp(){const b=$('arp'),a=P.arp;b.textContent='';const set=(k,num)=>v=>{stopArp();pan0();a[k]=num?+v:v;work();drawArp()},nums=l=>l.map(n=>[n,n]);
  sel2(b,'Arpejo',[['','Desligado'],['up','Sobe'],['down','Desce'],['updown','Sobe e desce'],['random','Aleatório']],a.mode||'',set('mode'));
  sel2(b,'Divisão',[[1,'1/4'],[2,'1/8'],[3,'tercina'],[4,'1/16']],a.div||2,set('div',1));sel2(b,'Oitavas',nums([1,2,3,4]),a.oct||1,set('oct',1));
  sel2(b,'Gate %',nums([25,40,60,80,95]),a.gate||60,set('gate',1));sel2(b,'Swing %',nums([0,10,20,30]),a.swing||0,set('swing',1));
  sel2(b,'Acorde',Object.keys(CH).map(k=>[k,k]),a.chord||'Desligado',set('chord'));
  if(a.chord==='Personalizado'){const i=el('input');i.value=a.custom||'0,4,7';i.setAttribute('aria-label','Semitons do acorde');i.onchange=()=>set('custom')(i.value);b.append(i)}}

/* macros */
card('mesa palco','Macros','<div id="mac"></div><div id="xy" aria-label="Controle XY: macro 1 e 2" style="height:120px;margin-top:8px;border:1px solid var(--line);border-radius:10px;touch-action:none;cursor:crosshair;display:grid;place-items:center;color:var(--mut)">XY · macro 1 ↔ macro 2 ↕</div>');
const macv=[0,0];
function setMacro(i,v){macv[i]=v;for(const t of P.mac[i]||[]){const b=binds[t];if(b&&!t.startsWith('macro'))b.set(Math.round(b.min+v/100*(b.max-b.min)))}}
function drawMac(){const box=$('mac');box.textContent='';const opts=[['','—'],...Object.keys(binds).filter(k=>!k.startsWith('macro')).map(k=>[k,label(k)||k])];
  [0,1].forEach(i=>{const row=el('div',undefined,'row'),[w,inp]=hbar('macro'+(i+1),'Macro '+(i+1));w.style.flex='1';P.mac[i]=P.mac[i]||[];
    [0,1].forEach(j=>row.append(select(opts,P.mac[i][j]||'','Destino '+(j+1),v=>{P.mac[i][j]=v;work()})));row.append(w);box.append(row);slider(inp,0,100,()=>macv[i],v=>setMacro(i,v))})}
$('xy').onpointerdown=e=>{const x=$('xy'),move=m=>{const r=x.getBoundingClientRect(),c=v=>Math.round(Math.max(0,Math.min(1,v))*100);binds.macro1.set(c((m.clientX-r.left)/r.width));binds.macro2.set(c(1-(m.clientY-r.top)/r.height))};
  x.setPointerCapture(e.pointerId);move(e);x.onpointermove=move;x.onpointerup=x.onpointercancel=()=>x.onpointermove=null};

/* setlists */
let sets=load('sets',[]),si=num(load('si',0),0,0,99),song=-1;if(!Array.isArray(sets)||!sets.length)sets=[{name:'Meu show',songs:[]}];if(!sets[si])si=0;
const songs=()=>sets[si].songs,saveSets=()=>{keep('sets',sets);keep('si',si)},copyP=()=>clean(JSON.parse(JSON.stringify(P)));
card('setlist','Setlist','<div class="row" id="slh"></div><div id="sll" style="margin-top:10px"></div>');
function openSong(i){const s=songs()[i];if(!s)return;song=i;P=clean(JSON.parse(JSON.stringify(s.p)));cur=-1;cfg.bpm=num(s.bpm,120,40,240);$('bpm').value=cfg.bpm;keep('cfg',cfg);stopArp();drawProjects();show();drawSets()}
const stepSong=d=>openSong(song<0?0:Math.max(0,Math.min(songs().length-1,song+d)));
function drawSets(){const h=$('slh'),l=$('sll');h.textContent=l.textContent='';
  sel2(h,'Lista',sets.map((s,i)=>[i,s.name]),si,v=>{si=+v;song=-1;saveSets();drawSets()});
  btn(h,'Nova lista',()=>{si=sets.push({name:'Lista '+(sets.length+1),songs:[]})-1;song=-1;saveSets();drawSets()});
  btn(h,'+ Música com os timbres atuais',()=>{songs().push({name:P.name||'Música '+(songs().length+1),tom:'',bpm:cfg.bpm,obs:'',p:copyP()});saveSets();drawSets()});
  songs().forEach((s,i)=>{const r=el('div',undefined,'row');r.style.marginTop='6px';btn(r,(i+1)+' ▶',()=>openSong(i)).className=i===song?'on':'';
    for(const[k,t]of[['name','Música'],['tom','Tom'],['bpm','BPM'],['obs','Observações']]){const x=el('input');x.value=s[k];x.placeholder=t;x.setAttribute('aria-label',t);if(k==='tom'||k==='bpm')x.style.width='70px';x.onchange=()=>{s[k]=x.value.slice(0,120);saveSets();drawStage()};r.append(x)}
    btn(r,'Gravar timbres',()=>{if(confirm('Substituir os timbres desta música?')){s.p=copyP();saveSets();stat('Timbres gravados.')}});
    btn(r,'↑',()=>{if(i){[songs()[i-1],songs()[i]]=[s,songs()[i-1]];song=-1;saveSets();drawSets()}});
    btn(r,'✕',()=>{if(confirm('Remover "'+s.name+'"?')){songs().splice(i,1);song=-1;saveSets();drawSets()}});l.append(r)});drawStage()}

/* palco */
card('palco','Palco','<div id="stage" style="text-align:center"></div><div class="row" id="stb" style="justify-content:center;margin-top:12px"></div>');
function drawStage(){const b=$('stage'),s=songs()[song],n=i=>songs()[i]?.name||'—';b.textContent='';
  const t=el('div',s?s.name:P.name||'Sem música');t.style.cssText='font:700 clamp(28px,7vw,60px) Orbitron,sans-serif';
  b.append(t,el('div','Tom '+(s?.tom||'—')+' · '+(s?.bpm||cfg.bpm)+' BPM · Preset: '+(P.name||'—')),el('div','Anterior: '+n(song-1)+' · Próxima: '+n(song+1),'mut'),el('div',s?.obs||'','mut'),el('div',access&&[...access.inputs.values()].length?'● MIDI conectado':'○ MIDI desconectado','mut'))}
function fade(){audio();const t=ac.currentTime,v=P.fx.vol/100*.6;master.gain.setTargetAtTime(0,t,1);stat('Fade out…');setTimeout(()=>{panic();master.gain.cancelScheduledValues(ac.currentTime);master.gain.value=v},5000)}
for(const[t,m,fn]of[['◀ Anterior','songprev',()=>stepSong(-1)],['Próxima ▶','songnext',()=>stepSong(1)],['Fade out','fade',fade],['PANIC','panic',()=>panic()]]){const b=btn($('stb'),t,fn);b.dataset.map=m;b.style.cssText='font-size:22px;padding:22px 26px'}
const lock=btn($('stb'),'Travar tela',()=>{const on=document.body.classList.toggle('locked');lock.textContent=on?'Destravar (toque duplo)':'Travar tela';if(on)setLearn(false)});
lock.onclick=()=>{if(!document.body.classList.contains('locked')){document.body.classList.add('locked');setLearn(false);lock.textContent='Destravar (toque duplo)'}};
lock.ondblclick=()=>{document.body.classList.remove('locked');lock.textContent='Travar tela'};
addEventListener('keydown',e=>{if(e.target.matches('input,select'))return;if(e.key==='PageDown')stepSong(1);else if(e.key==='PageUp')stepSong(-1);else return;e.preventDefault()});

$('pads').before($('stage').parentNode);

/* medidores */
const vu=card('mesa','Níveis','<div id="vu"></div>'),data=new Float32Array(512);let mAn;const clip=[];
setInterval(()=>{if(!ac||vu.hidden)return;if(!mAn){mAn=ac.createAnalyser();mAn.fftSize=512;master.connect(mAn)}
  const list=[...P.layers.map((l,i)=>{const c=chain(i);if(!c.an){c.an=ac.createAnalyser();c.an.fftSize=512;c.pan.connect(c.an)}return[c.an,'Camada '+(i+1)]}),[mAn,'Master']],b=$('vu');
  if(b.children.length!==list.length){b.textContent='';list.forEach(([,t])=>{const w=el('div',undefined,'h'),m=el('meter');m.style.width='100%';w.append(el('span',t),m,el('span'));b.append(w)})}
  list.forEach(([an],i)=>{an.getFloatTimeDomainData(data);let p=0;for(const v of data)p=Math.max(p,Math.abs(v));const w=b.children[i];w.children[1].value=Math.min(1,p);if(p>=.99)clip[i]=Date.now();w.children[2].textContent=Date.now()-clip[i]<1500?'CLIP':''})},100);

/* configurações */
const conf=card('config','Backup e dados','<div class="row" id="cf"></div><p>Exporte um backup antes de cada apresentação e depois de mudanças importantes.</p>');
$('cf').append($('export'),$('import').parentNode,$('install'));
btn($('cf'),'Pedir armazenamento permanente',async()=>stat(await navigator.storage?.persist?.()?'Armazenamento permanente ativado.':'O navegador não liberou.'));

const show0=show;show=()=>{show0();drawOrg();drawArp();drawMac();drawStage()};
drawOrg();drawArp();drawMac();drawSets();route();
