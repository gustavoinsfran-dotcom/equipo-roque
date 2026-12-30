'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const lee=id=>JSON.parse($('#'+id).textContent),RES=lee('d-res'),PU=lee('d-pu'),IC=lee('d-ic');
const suave=matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const plata=n=>'$'+Math.round(n).toLocaleString('es-AR',{useGrouping:'always'});
// lo último que se vio en este celular, por si después no hay señal
const caja={lee:k=>{try{return JSON.parse(localStorage.getItem('roque-'+k))}catch{return null}},pone:(k,v)=>{try{localStorage.setItem('roque-'+k,JSON.stringify(v))}catch{}}};
const trae=async u=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}};
const sello=t=>{const [d,h]=t.split('T'),[,m,x]=d.split('-');return `${+x}/${+m} a las ${h.slice(0,5)}`};
// hora de Chile continental y fecha de hoy allá
const chile=(d=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago',dateStyle:'short',timeStyle:'short'}).format(d).replace(' ','T');
const suma=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const SEM=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'],dia=d=>SEM[new Date(d+'T12:00:00Z').getUTCDay()]+' '+(+d.slice(8));

/* clima */
const LUG={vina:[-33.0113,-71.5575],santiago:[-33.4372,-70.6506]};
const cielo=c=>c===0?['Despejado','sol']:c===1?['Casi despejado','sol']:c===2?['Algo nublado','parcial']:c===3?['Nublado','nube']:c<50?['Niebla','niebla']:c<58?['Llovizna','lluvia']:c<95?['Lluvia','lluvia']:['Tormenta','lluvia'];
const deOpenMeteo=async()=>{
 const j=await trae(`https://api.open-meteo.com/v1/forecast?latitude=${LUG.vina[0]},${LUG.santiago[0]}&longitude=${LUG.vina[1]},${LUG.santiago[1]}&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunset&timezone=America%2FSantiago&forecast_days=16&cell_selection=nearest`);
 const f=o=>({ahora:[o.current.temperature_2m,o.current.weather_code,o.current.wind_speed_10m],ocaso:o.daily.sunset[0].slice(11,16),dias:Object.fromEntries(o.daily.time.map((t,i)=>[t,[o.daily.weather_code[i],o.daily.temperature_2m_max[i],o.daily.temperature_2m_min[i]]]).filter(x=>x[1][1]!=null))});
 return{t:chile(),por:'Open-Meteo',vina:f(j[0]),santiago:f(j[1])}};
const simbolo=s=>{s=(s||'').split('_')[0];return s==='clearsky'?0:s==='fair'?1:s==='partlycloudy'?2:s==='cloudy'?3:s==='fog'?45:/thunder/.test(s)?95:s?61:3};
const deMet=async()=>{
 const uno=async([a,b])=>{const s=(await trae(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${a}&lon=${b}`)).properties.timeseries,d={};
  s.forEach(x=>{const l=chile(new Date(x.time)),k=l.slice(0,10),q=(d[k]=d[k]||{t:[],c:3,h:99});q.t.push(x.data.instant.details.air_temperature);const n=x.data.next_6_hours||x.data.next_1_hours,h=Math.abs(+l.slice(11,13)-13);if(n&&h<q.h){q.h=h;q.c=simbolo(n.summary.symbol_code)}});
  const p=s[0].data,n=p.next_1_hours||p.next_6_hours;
  return{ahora:[p.instant.details.air_temperature,simbolo(n?.summary.symbol_code),p.instant.details.wind_speed*3.6],ocaso:'',dias:Object.fromEntries(Object.entries(d).filter(([,q])=>q.t.length>3).map(([k,q])=>[k,[q.c,Math.max(...q.t),Math.min(...q.t)]]))}};
 const [vina,santiago]=await Promise.all([uno(LUG.vina),uno(LUG.santiago)]);return{t:chile(),por:'MET Norway',vina,santiago}};
const VIAJE=['2027-01-19','2027-01-20','2027-01-21','2027-01-22','2027-01-23','2027-01-24'];
const icono=n=>{const s=el('span');s.innerHTML=IC[n];return s.firstChild};
const casilla=(d,x,lugar,falta)=>{const l=el('li');l.append(el('small','',dia(d)));if(lugar)l.append(el('span','lu2',lugar));
 if(x){const [t,i]=cielo(x[0]);l.append(icono(i),el('b','',Math.round(x[1])+'°'),el('span','',Math.round(x[2])+'° de noche'),el('span','lu2',t))}else l.append(el('b','esp',falta));
 return l};
const estado=(e,vivo,tx)=>{e.className='est2 '+(vivo?'si':'no');e.textContent=tx};
let clima=null,vivoC=false,cambio=null,vivoK=false;
const pintaClima=()=>{
 const hoy=chile().slice(0,10);
 for(const [k,id] of [['santiago','ah-s'],['vina','ah-v']]){const a=clima[k].ahora,e=$('#'+id);$('b',e).textContent=Math.round(a[0])+'°';$('span',e).textContent=cielo(a[1])[0]}
 const oc=clima.vina.ocaso?` Hoy atardece en Viña a las ${clima.vina.ocaso}.`:'';
 estado($('#cl-e'),vivoC,vivoC?`En vivo.${oc}`:`Guardado del ${sello(clima.t)}.`);
 const v=$('#viaje');v.replaceChildren();let hay=0;
 VIAJE.forEach((d,i)=>{const s=i===0,x=(s?clima.santiago:clima.vina).dias[d];hay+=!!x;const sale=suma(d,-15),l=casilla(d,x,s?'Santiago':'Viña',sale>hoy?`Pronóstico desde el ${+sale.slice(8)}/${+sale.slice(5,7)}`:'Sin dato por ahora');if(i===1&&TORTA){const c=el('i','cum');c.title='Cumple de Gus';c.innerHTML=TORTA;l.append(c)}v.append(l)});
 v.hidden=!hay;$('#viaje-n').textContent=(hay?(suma(VIAJE[0],-7)>hoy?'A más de una semana conviene tomarlo como orientación. ':''):'El pronóstico del 19 aparecería solo desde el 4/1 y el del 24, desde el 9/1.');
 const s=$('#semana');s.replaceChildren();Object.keys(clima.vina.dias).filter(d=>d>=hoy).slice(0,7).forEach(d=>s.append(casilla(d,clima.vina.dias[d])));
 if(!s.children.length)s.append(el('li','','Sin pronóstico por ahora'))};
const TORTA=$('.cum')?.innerHTML||'';

/* cambio */
const deDolar=async()=>{const j=await trae('https://dolarapi.com/v1/cotizaciones/clp');if(!(j.venta>0))throw 0;return{t:chile(new Date(j.fechaActualizacion)),por:'DolarAPI',v:j.venta}};
const deRates=async()=>{const j=await trae('https://open.er-api.com/v6/latest/CLP');if(!(j.rates?.ARS>0))throw 0;return{t:chile(new Date(j.time_last_update_unix*1000)),por:'Exchange Rate API',v:j.rates.ARS}};
const cuenta=()=>{const n=+$('#clp').value.replace(/\D/g,'');$('#ars').textContent=n?'Son '+plata(n*cambio.v):' '};
const pintaCambio=()=>{const e=$('#ah-c');$('b',e).textContent=plata(cambio.v*1000);$('span',e).textContent='argentinos';
 $('#cam-n').textContent=`${vivoK?'Cotización':'Última cotización guardada,'} del ${sello(cambio.t)}, de ${cambio.por}.`;
 $$('[data-clp]').forEach(b=>b.textContent=plata(b.dataset.clp*cambio.v));cuenta()};
$('#clp').oninput=e=>{const n=e.target.value.replace(/\D/g,'').slice(0,9);e.target.value=n?(+n).toLocaleString('es-AR',{useGrouping:'always'}):'';cuenta()};

/* cada fuente tiene su reemplazo, y si no hay ninguna queda lo guardado */
const primero=async(...f)=>{for(const g of f)try{return await g()}catch{}return null};
let ultima=0,yendo=false;
const actualiza=async()=>{if(yendo)return;yendo=true;
 const [c,k]=await Promise.all([primero(deOpenMeteo,deMet),primero(deDolar,deRates)]);
 vivoC=!!c;vivoK=!!k;if(c){clima=c;caja.pone('clima',c)}if(k){cambio=k;caja.pone('cambio',k)}
 pintaClima();pintaCambio();ultima=Date.now();yendo=false;
 estado($('#ah-e'),c&&k,c&&k?`En vivo, ${chile().slice(11,16)} en Chile`:`Datos guardados del ${sello((c?cambio:clima).t)}`)};
const nuevo=(k,r)=>{const g=caja.lee(k);return g&&g.t>r.t?g:r};
clima=nuevo('clima',RES.clima);cambio=nuevo('cambio',RES.cambio);
actualiza();setInterval(()=>{if(!document.hidden)actualiza()},600000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-ultima>600000){actualiza();tarifas().then(pesifica)}});

/* tarifas: se cargan a mano en tarifas.json. Si no se puede leer, quedan las de la página */
const tarifas=async()=>{let j;try{j=await trae('tarifas.json?v='+Date.now())}catch{return}
 $('#tar-t').textContent=j.cargado;
 const x=k=>{const [a,b]=k.split('.');return j.lugares[a]?.[b]},ok=u=>/^https:\/\//.test(u||'');
 $$('[data-tar]').forEach(e=>{const t=x(e.dataset.tar);if(!t)return;for(const c of ['precio','detalle','visto']){const n=$(`[data-c=${c}]`,e);if(n&&t[c]&&!(c==='precio'&&n.dataset.clp)){n.textContent=t[c];delete n.dataset.usd}}
  e.classList.toggle('no',/^Sin lugar/i.test(t.visto));if(e.href&&ok(t.link))e.href=t.link});
 $$('[data-lk]').forEach(a=>{const t=x(a.dataset.lk);if(t&&ok(t.link))a.href=t.link})};
tarifas().then(()=>pesifica());

/* cuenta regresiva */
(()=>{const e=$('#cuenta');if(!e)return;const d=Math.ceil((new Date('2027-01-19T00:00:00-03:00')-Date.now())/864e5);
 if(d>0){e.innerHTML=`<span class="cr-ic" aria-hidden="true">⛺</span><b>${d}</b><span class="cr-tx">${d===1?'día':'días'} para<br>el Equipo Roque</span>`}
 else e.innerHTML=`<span class="cr-ic" aria-hidden="true">🌊</span><span class="cr-tx">${d===0?'¡Hoy arranca<br>el Equipo Roque!':'Equipo Roque<br>en marcha'}</span>`})();

/* precios en dólares de Airbnb, pasados a pesos (dólar tarjeta, o el oficial si no responde) */
let usd=caja.lee('usd');
const pesifica=()=>{return;/* Airbnb queda en dólares, a pedido de Gus */if(!usd)return;$$('[data-c=precio]').forEach(b=>{const m=b.textContent.match(/USD\s*([\d.,]+)/)||(b.dataset.usd&&[0,b.dataset.usd]);if(!m)return;const n=+String(m[1]).replace(/[.,]/g,'');b.dataset.usd=n;b.textContent=plata(n*usd.v);b.title=`USD ${n}, al dólar ${usd.n} del ${usd.t}`})};
(async()=>{for(const f of [async()=>{const j=await trae('https://dolarapi.com/v1/dolares/tarjeta');return{n:'tarjeta',v:j.venta,t:new Date(j.fechaActualizacion).toLocaleDateString('es-AR')}},async()=>{const j=await trae('https://open.er-api.com/v6/latest/USD');return{n:'oficial',v:j.rates.ARS,t:new Date(j.time_last_update_unix*1000).toLocaleDateString('es-AR')}}])try{const r=await f();if(r.v>0){usd=r;caja.pone('usd',r);break}}catch{}pesifica()})();

/* los dos caminos: cambian paradas, noches y tarifas */
$$('[data-ir]').forEach(b=>b.onclick=()=>{const p=b.dataset.ir;$$('[data-ir]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.ir===p));$$('[data-plan]').forEach(x=>x.hidden=x.dataset.plan!==p)});
const tipo=t=>{$$('[data-op]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.op===t));$$('.car').forEach(c=>c.hidden=c.dataset.t!==t)};
$$('[data-op]').forEach(b=>b.onclick=()=>tipo(b.dataset.op));
// menú: marca la sección que se está viendo
const na=$$('nav a'),DE={ruta:'vuelo',el19:'vuelo',clima:'lugares',definir:'lugares',llevar:'dormir',costos:'dormir'},io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)na.forEach(a=>a.toggleAttribute('aria-current',a.hash==='#'+(DE[e.target.id]||e.target.id)))}),{rootMargin:'-45% 0px -54%'});
$$('#inicio,main>section[id]').forEach(s=>io.observe(s));
const hoy=chile().slice(0,10);$$('.lin li').find(l=>l.dataset.f>=hoy)?.classList.add('pr');

/* mapa real */
const fic=$('#fic'),marca=id=>$$('.ops button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pu===id));
const mapa=()=>{escudar();
 const m=L.map('lienzo',{scrollWheelZoom:false,minZoom:7,maxZoom:18,maxBounds:[[-35,-73.500],[-31,-69]]});
 m.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');let bien=0,malas=0;
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'})
  .on('tileload',()=>{bien++;$('#mfa').hidden=true}).on('tileerror',()=>{malas++;if(!bien&&malas>3)$('#mfa').hidden=false}).addTo(m);
 m.on('focus',()=>m.scrollWheelZoom.enable()).on('blur',()=>m.scrollWheelZoom.disable());window.MAPA=m;
 const VI=[-33.0245,-71.5519],SA=[-33.4372,-70.6506],curva=[];for(let i=0;i<=24;i++){const t=i/24,c=[-33.13,-71.05];curva.push([0,1].map(k=>(1-t)**2*SA[k]+2*t*(1-t)*c[k]+t*t*VI[k]))}
 L.polyline(curva,{color:'#d9541a',weight:4,dashArray:'2 10',lineCap:'round',interactive:false}).addTo(m);
 const vista=v=>v==='todo'?m.fitBounds([[-33.62,-71.78],[-32.48,-70.58]]):v==='stgo'?m.setView(SA,12):m.setView([-33.005,-71.555],m.getSize().x<600?11:12);
 vista('vina');$$('[data-v]').forEach(b=>b.onclick=()=>vista(b.dataset.v));
 const pus=PU.sort((a,b)=>a.n-b.n).map(p=>{const k=L.marker(p.p,{icon:L.divIcon({className:'pu '+p.c,html:`<span class="pi">${p.i}</span><span class="pl"></span>`,iconSize:[0,0]}),title:p.t,alt:p.t,keyboard:true,riseOnHover:true}).addTo(m),e=k.getElement();
  $('.pl',e).textContent=p.t;const o={p,k,e,w:0};k.on('click',()=>abre(o));return o});
 // primero entran todos los íconos, por orden de importancia; después, los nombres que quepan
 const acomoda=()=>{const an=m.getSize().x,caj=[],ven=[],ch=(a,yo)=>caj.some(b=>b!==yo&&a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]);
  for(const o of pus){const q=m.latLngToContainerPoint(o.p.p),z=o.p.c==='pla'?12:14,act=o.e.classList.contains('act'),c=[q.x-z,q.y-z,q.x+z,q.y+z],ve=act||!ch(c);
   o.e.classList.toggle('oc',!ve);o.e.tabIndex=ve?0:-1;if(ve){caj.push(c);ven.push([o,q,act,c])}}
  for(const [o,q,act,c] of ven){const r=o.p.c==='pla'?13:19,w=o.w||(o.w=$('.pl',o.e).offsetWidth),der=[q.x+r,q.y-12,q.x+r+w+6,q.y+12],izq=[q.x-r-w-6,q.y-12,q.x-r,q.y+12],d=der[2]<an&&!ch(der,c),i=izq[0]>0&&!ch(izq,c),iz=!d&&(i||der[2]>=an),le=act||d||i;
   o.e.classList.toggle('iz',iz);o.e.classList.toggle('sl',!le);if(le)caj.push(iz?izq:der)}};
 const abre=o=>{pus.forEach(x=>x.e.classList.toggle('act',x===o));marca(o.p.id);fic.replaceChildren($('#f-'+o.p.id).content.cloneNode(true));$$('[data-op-ir]',fic).forEach(a=>a.onclick=()=>tipo(a.dataset.opIr));acomoda();document.dispatchEvent(new Event('ficha'))};
 m.on('moveend zoomend resize',acomoda);document.fonts?.ready.then(()=>{pus.forEach(o=>o.w=0);acomoda()});abre(pus[0]);
 $$('.ops button').forEach(b=>b.onclick=()=>{const o=pus.find(x=>x.p.id===b.dataset.pu);m.setView(o.p.p,o.p.id==='stgo'?12:13);abre(o)});
};
const sinMapa=()=>{$('#mfa').hidden=false};
new IntersectionObserver((es,ob)=>{if(!es.some(e=>e.isIntersecting))return;ob.disconnect();
 const c=el('link');c.rel='stylesheet';c.href='leaflet/leaflet.css';const listo=()=>{const s=el('script');s.src='leaflet/leaflet.js';s.onload=mapa;s.onerror=sinMapa;document.head.append(s)};c.onload=listo;c.onerror=sinMapa;document.head.prepend(c)},{rootMargin:'900px'}).observe($('#lienzo'));

const WA='https://wa.me/5491134341489';
/* respuestas de Thomi: solo arman el texto, no se guardan ni se mandan solas */
const cam=$$('#resp textarea'),texto=()=>'Equipo Roque, mis respuestas\n'+cam.map(t=>'\n'+t.parentNode.firstChild.textContent+'\n'+(t.value.trim()||'Todavía no sé')).join('\n');
const arma=()=>{if(!$('#wa'))return;$('#wa').href=WA+'?text='+encodeURIComponent(texto())};
cam.forEach(t=>t.oninput=arma);arma();
if($('#cop'))$('#cop').onclick=()=>{const d=()=>{$('#nota').textContent='Copiado. Lo pegás donde quieras.'};navigator.clipboard?.writeText?navigator.clipboard.writeText(texto()).then(d,()=>{$('#nota').textContent='No se pudo copiar. Queda el botón de WhatsApp.'}):$('#nota').textContent='No se pudo copiar. Queda el botón de WhatsApp.'};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]'),d=a&&$(a.getAttribute('href'));if(!d)return;e.preventDefault();d.scrollIntoView({behavior:suave,block:'start'});d.tabIndex=-1;d.focus({preventScroll:true})});

/* vuelo de Thomi: lo carga él; queda en su teléfono y le llega a Gus por WhatsApp. Si Gus lo pasa a tarifas.json ("vueloThomi"), lo ven los dos */
const AVION=$('.ruta2')?.innerHTML||'',VT=['if','id','is','il','vf','vd','vs','vl','ae'];
const boleto=(dia,a,b,ha,hb)=>{const d=el('div','bol bol-t');d.innerHTML=`<div class="bt1"><p><small></small><span class="ok">Cargado por Thomi</span></p><div class="tr"><p><b></b><span></span></p><div class="ruta2">${AVION}</div><p><b></b><span></span></p></div></div><div class="bt2"><small>Vuela</small><b>Thomi</b><small>Horas locales</small></div>`;
 $('small',d).textContent=dia;const p=$$('.tr>p',d);$('b',p[0]).textContent=ha||'--:--';$('span',p[0]).textContent=a||'';$('b',p[1]).textContent=hb||'--:--';$('span',p[1]).textContent=b||'';return d};
const pintaVT=v=>{$$('.bol-t:not(.bol-th)').forEach(x=>x.remove());if(!v)return;const vu=$('.vu');
 if(v.is||v.il)vu.append(boleto(v.if,v.id,'Santiago',v.is,v.il));if(v.vs||v.vl)vu.append(boleto(v.vf,'Santiago',v.vd,v.vs,v.vl));
 VT.forEach(k=>{const i=$(`#fvt [name=${k}]`);if(i&&v[k])i.value=v[k]});
 if(v.il){const p=+v.il.slice(0,2)<14?'thomi':'santiago';{const bb=$(`#el19 [data-ir=${p}]`);if(bb&&bb.getAttribute('aria-expanded')!=='true')bb.click()}}
 const l=$$('.def li').find(x=>/Llegada de Thomi/.test(x.textContent));if(l&&v.il)marcaDef(l,true)};
$('#fvt')?.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target),v={};VT.forEach(k=>v[k]=(f.get(k)||'').trim());caja.pone('vuelo-thomi',v);pintaVT(v);
 const t=`Equipo Roque: mi vuelo\n\nIda: ${v.if}, sale de ${v.id||'?'} a las ${v.is||'?'}, llega a Santiago a las ${v.il||'?'}\nVuelta: ${v.vf}, sale de Santiago a las ${v.vs||'?'}, llega a ${v.vd||'?'} a las ${v.vl||'?'}${v.ae?'\nVuelo: '+v.ae:''}`;
 window.open(WA+'?text='+encodeURIComponent(t),'_blank','noopener');$('#fvt-n').textContent='Guardado. Ya se ve arriba, con los boletos.';$('#vth').open=false;$('#vuelo').scrollIntoView({behavior:suave})});
fetch('tarifas.json?v='+Date.now()).then(r=>r.json()).then(j=>pintaVT(j.vueloThomi||caja.lee('vuelo-thomi'))).catch(()=>pintaVT(caja.lee('vuelo-thomi')));

/* listas que se pueden tildar: quedan marcadas en este teléfono */
const CHK='<svg class="ic " viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7"/></svg>',hechos=new Set(caja.lee('hechos')||[]);
const clave=l=>l.querySelector('b')?.textContent||l.textContent.trim();
function marcaDef(l,on){l.classList.toggle('ya',on);const m=l.firstElementChild;m.outerHTML=on?CHK:'<i></i>';l.setAttribute('aria-pressed',on);on?hechos.add(clave(l)):hechos.delete(clave(l));caja.pone('hechos',[...hechos])}
$$('.def li').forEach(l=>{if(l.classList.contains('ya')&&!hechos.has(clave(l))&&/Confirmado/.test(l.textContent))return;
 l.classList.add('tild');l.tabIndex=0;l.setAttribute('role','button');if(hechos.has(clave(l)))marcaDef(l,true);else l.setAttribute('aria-pressed','false');
 const t=()=>marcaDef(l,!l.classList.contains('ya'));l.onclick=t;l.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();t()}}});
const av=[...document.querySelectorAll('details.mas summary')].find(s=>/Qué falta averiguar/.test(s.textContent));
if(av){av.parentNode.open=true;$$('li',av.parentNode).forEach(li=>{const k='av:'+li.textContent,c=el('input');c.type='checkbox';c.checked=hechos.has(k);const lb=el('label','chk');lb.append(c,el('span','',li.textContent));li.replaceChildren(lb);li.classList.toggle('ok',c.checked);
 c.onchange=()=>{c.checked?hechos.add(k):hechos.delete(k);li.classList.toggle('ok',c.checked);caja.pone('hechos',[...hechos])}})}

/* opciones de llegada: cada tarjeta despliega su itinerario debajo */
(()=>{const box=$('#el19 .op2');if(!box)return;const sec=$('#el19 .in');
 const planes=$$(':scope>[data-plan]',sec);
 $$('button[data-ir]',box).forEach(b=>{const p=planes.find(x=>x.dataset.plan===b.dataset.ir);if(!p)return;const w=el('div','opc');b.before(w);w.append(b,p);p.classList.add('desp');
  b.setAttribute('aria-expanded','false');p.hidden=true;b.setAttribute('aria-pressed','false')});
 const cerrar=()=>{$$('button[data-ir]',box).forEach(b=>{b.setAttribute('aria-pressed','false');b.setAttribute('aria-expanded','false')});planes.forEach(p=>p.hidden=true)};
 $$('button[data-ir]',box).forEach(b=>{const orig=b.onclick;b.onclick=e=>{if(b.getAttribute('aria-expanded')==='true'){cerrar();return}
  orig&&orig.call(b,e);$$('button[data-ir]',box).forEach(x=>x.setAttribute('aria-expanded',x===b));
  setTimeout(()=>b.scrollIntoView({behavior:suave,block:'start'}),60)}});
 // la tarifa de Dormir sigue mostrando la opción 1 hasta que se elija otra
 $$('[data-plan]').filter(x=>!sec.contains(x)).forEach(x=>x.hidden=x.dataset.plan!=='costa');
})();

/* ===== escudo del Equipo Roque en cada punto del mapa ===== */
const ESC_O='M60 2C78 11 96 14 115 14V68C115 102 92 125 60 137 28 125 5 102 5 68V14C24 14 42 11 60 2z',ESC_I='M60 9C76 17 92 20 108 20V68C108 98 88 118 60 129 32 118 12 98 12 68V20C28 20 44 17 60 9z';
const OLA='<path d="M3 13c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2M3 17.5c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 3 2"/>';
const COL={casa:'#17545f',carpa:'#2c6b3a',ciu:'#4b5b66',sit:'#f26b2f',pla:'#2f97a8'};
const escudo=(c,icono,est)=>{const marca=est==='no'?'<path d="M22 26L98 110M98 26L22 110" stroke="#fff" stroke-width="22" stroke-linecap="round"/><path d="M22 26L98 110M98 26L22 110" stroke="#d62828" stroke-width="13" stroke-linecap="round"/>'
  :est==='ver'?'<circle cx="98" cy="24" r="22" fill="#e09a00" stroke="#fff" stroke-width="5"/><path d="M98 12v14M98 34v.5" stroke="#fff" stroke-width="7" stroke-linecap="round"/>'
  :est==='apta'?'<circle cx="98" cy="24" r="22" fill="#14804a" stroke="#fff" stroke-width="5"/><path d="M87 24l8 8 14-15" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>':'';
 return `<svg class="escm" viewBox="-4 -4 128 146" aria-hidden="true"><path d="${ESC_O}" fill="#fff"/><path d="${ESC_I}" fill="${COL[c]||'#17545f'}"/><g transform="translate(27 30) scale(2.75)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icono}</g>${marca}</svg>`};
const interior=h=>(h.match(/<svg[^>]*>([\s\S]*)<\/svg>/)||[,''])[1].replace(/<svg[\s\S]*$/,'');
let escudado=false;
function escudar(){if(escudado)return;escudado=true;{const d=PU.findIndex(p=>p.id==='depto');if(d>=0)PU.splice(d,1);$('.ops button[data-pu=depto]')?.remove()}
 PU.forEach(p=>{if(p.c==='base')return;const est=(p.i.match(/class="sem ([a-z]+)/)||[])[1];p.i=escudo(p.c,p.c==='pla'?OLA:interior(p.i),est)});
 if(!PU.find(p=>p.id==='sombras'))PU.push({id:'sombras',c:'carpa',n:6,t:'Sombras del Valle (aprox.)',p:[-32.80,-71.47],i:escudo('carpa','<path d="M12 5L2.500 20h19zM12 5l-1-2M12 5l1-2M12 12l-4 8M12 12l4 8"/>')},{id:'panal',c:'carpa',n:7,t:'El Panal, glamping',p:[-32.655,-71.425],i:escudo('carpa','<path d="M12 5L2.500 20h19zM12 5l-1-2M12 5l1-2M12 12l-4 8M12 12l4 8"/>')});
 PU.forEach(p=>{if(!$('#f-'+p.id)){const t=el('template');t.id='f-'+p.id;const LK={sombras:['https://www.instagram.com/camping.sombras.del.valle/','Ver el camping'],panal:['https://es.airbnb.com/rooms/19922515','Ver en Airbnb']}[p.id];t.innerHTML=`<div class="fi2"><h3>${p.t}</h3><p>Idea de camping, a elegir por Thomi.</p><div class="bo2">${LK?`<a class="bt" href="${LK[0]}" target="_blank" rel="noopener">${LK[1]}</a>`:''}<a class="bt cl" href="#op-${p.id}" data-op-ir="carpa">Ver la ficha</a></div></div>`;document.body.append(t)}})}
// leyenda del mapa con los escudos
$$('.ley li').forEach(li=>{const s=li.querySelector('svg.sem');if(!s)return;const est=['apta','ver','no'].find(k=>s.classList.contains(k));s.outerHTML=escudo('pla',OLA,est).replace('class="escm"','class="escm ley-e"')});

/* ===== estado de cada alojamiento ===== */
const ESTT={opcion:'Opción',reservado:'Reservado',descartado:'Descartado',elegido:'Elegido'};
const pintaEstados=e=>$$('.estado').forEach(p=>{const k=(e&&e[p.dataset.id])||p.dataset.est;p.dataset.est=k;p.textContent=ESTT[k]||k;p.closest('.ca')?.classList.toggle('desc',k==='descartado')});
fetch('tarifas.json?v='+Date.now()).then(r=>r.json()).then(j=>pintaEstados(j.estados)).catch(()=>pintaEstados());

/* ===== qué llevar ===== */
(()=>{const ul=$('#llev-l');if(!ul)return;const BASE=['La carpa','Bolsas de dormir','Aislantes o colchonetas','Linterna o frontal','Abrigo para la noche','Protector solar','Repelente','Botella de agua'];
 let L=caja.lee('llevar')||BASE.map(t=>({t,ok:false}));const guarda=()=>{caja.pone('llevar',L);pinta()};
 const pinta=()=>{ul.replaceChildren(...L.map((x,i)=>{const li=el('li',x.ok?'ok':''),lb=el('label','chk'),c=el('input'),q=el('button','llev-x','×');c.type='checkbox';c.checked=x.ok;c.onchange=()=>{x.ok=c.checked;guarda()};
   q.type='button';q.title='Sacar';q.setAttribute('aria-label','Sacar '+x.t);q.onclick=()=>{L.splice(i,1);guarda()};lb.append(c,el('span','',x.t));li.append(lb,q);return li}));
  $('#llev-wa').href=WA+'?text='+encodeURIComponent('Equipo Roque: lo que llevaríamos al camping\n\n'+L.map(x=>(x.ok?'✅ ':'⬜ ')+x.t).join('\n'))};
 $('#llev-f').onsubmit=e=>{e.preventDefault();const v=$('#llev-i').value.trim();if(v){L.push({t:v,ok:false});$('#llev-i').value='';guarda()}};pinta()})();

/* ===== cuánto saldría, por persona ===== */
const PLANES={thomi:{t:'El viaje completo',n:'2 de carpa, 2 de Airbnb y 1 en Santiago',air:[100,102],cam:2,stgo:38}};
const CAMP=15000,MICRO=14000; // CLP por persona: camping por noche (idea 1, verano 2026) y micros ida y vuelta con traslados al aeropuerto
const pintaCostos=()=>{const g=$('#cos-g');if(!g||!cambio)return;g.replaceChildren(...Object.entries(PLANES).map(([k,p])=>{const d=el('div','cos-c'+(k==='thomi'?' th':''));
  const a0=Math.round((p.air[0]+p.stgo)/2),a1=Math.round((p.air[1]+p.stgo)/2),clp=CAMP*p.cam+MICRO,ars=clp*cambio.v;
  d.innerHTML=`<small>${p.t}</small><b class="cos-n"></b><ul><li><span>Airbnb${p.stgo?' + noche en Santiago':''}</span><b>USD ${a0===a1?a0:a0+' a '+a1}</b></li><li><span>Camping, ${p.cam} noches</span><b>${plata(CAMP*p.cam*cambio.v)}</b></li><li><span>Micros</span><b>${plata(MICRO*cambio.v)}</b></li></ul><p class="cos-t">USD ${a0===a1?a0:a0+'–'+a1} + ${plata(ars)}</p>`;$('.cos-n',d).textContent=p.n;return d}))};
setInterval(pintaCostos,15000);setTimeout(pintaCostos,300);

/* ===== opción 3 (la de Thomi): Dormir muestra precios de 2 noches ===== */
$$('button[data-ir]').forEach(b=>b.addEventListener('click',()=>{const sec=$('#el19 .in'),p=b.dataset.ir;if(p==='thomi')modoThomi();
 $$('[data-plan=thomi]').filter(x=>!sec.contains(x)).forEach(x=>x.hidden=p!=='thomi');plan=p;pintaRuta()}));
let plan='thomi';
// con la propuesta de Thomi: Airbnb con precios de 2 noches, camping con las fechas del 19 al 21
function modoThomi(){const sec=$('#el19 .in');$$('[data-plan]').filter(x=>!sec.contains(x)).forEach(x=>{const enCarpa=!!x.closest('.car[data-t=carpa]'),enCasa=!!x.closest('.car[data-t=casa]')||!!x.closest('#dormir details');
 x.hidden=x.dataset.plan==='thomi'?false:enCarpa?x.dataset.plan!=='costa':enCasa?x.dataset.plan!=='santiago':true})}

/* ===== línea de tiempo: el ícono avanza y se transforma ===== */
const ETAPAS={costa:[['📋','Previa','hasta el 18'],['✈️','Vuelo','19, 5:20'],['🚌','Micro','19'],['⛺','Carpa','19 al 21'],['🏠','Airbnb','21 al 24'],['✈️','Vuelta','24, 13:23']],
 santiago:[['📋','Previa','hasta el 18'],['✈️','Vuelo','19, 5:20'],['🏙️','Santiago','19 al 20'],['🚌','Micro','20'],['⛺','Carpa','20 al 22'],['🏠','Airbnb','22 al 24'],['✈️','Vuelta','24, 13:23']],
 thomi:[['📋','Previa','hasta el 18'],['✈️','Vuelo','19, 5:20'],['🚌','Micro','19'],['⛺','Carpa','19 al 21'],['🏠','Airbnb','21 al 23'],['🏙️','Santiago','23 al 24'],['✈️','Vuelta','24, 13:23']]};
// hora de Chile (UTC-3 en enero) en el que arranca cada etapa
const INI={costa:['','2027-01-19T05:20','2027-01-19T07:42','2027-01-19T15:00','2027-01-21T14:00','2027-01-24T13:23','2027-01-24T15:30'],
 santiago:['','2027-01-19T05:20','2027-01-19T07:42','2027-01-20T09:00','2027-01-20T12:00','2027-01-22T14:00','2027-01-24T13:23','2027-01-24T15:30'],
 thomi:['','2027-01-19T05:20','2027-01-19T07:42','2027-01-19T15:00','2027-01-21T14:00','2027-01-23T13:00','2027-01-24T13:23','2027-01-24T15:30']};
function pintaRuta(){const ol=$('#rt-et');if(!ol)return;const E=ETAPAS[plan]||ETAPAS.thomi,T=INI[plan]||INI.thomi,n=E.length,ahora=Date.now(),ms=x=>new Date(x+':00-03:00').getTime();
 $('#rt').style.setProperty('--n',n);if(ol.dataset.p!==plan){ol.dataset.p=plan;ol.replaceChildren(...E.map(e=>{const li=el('li');li.innerHTML='<i></i><b></b><small></small>';$('i',li).textContent=e[0];$('b',li).textContent=e[1];$('small',li).textContent=e[2];return li}))}
 const defs=$$('.def li'),hechas=defs.filter(l=>l.classList.contains('ya')).length,avs=$$('#definir details.mas li input[type=checkbox]'),okA=avs.filter(c=>c.checked).length,YA=4,tot=defs.length+avs.length+YA,org=(hechas+okA+YA)/tot;
 let k=0,frac=org;for(let i=1;i<n;i++)if(ahora>=ms(T[i]))k=i;
 if(k>0){const a=ms(T[k]),b=T[k+1]?ms(T[k+1]):a;frac=b>a?Math.min(1,(ahora-a)/(b-a)):1}
 const fin=k===n-1&&ahora>=ms(T[n]||T[n-1]),pos=fin?1:(k+frac)/(n-1),em=fin?'🏁':k===0?'✈️':E[k][0];
 $('#rt-fill').style.width=(pos*100)+'%';const ic=$('#rt-ico');ic.style.left=`calc(${pos} * (100% - 100% / ${n}))`;
 const sp=$('span',ic);if(sp.textContent!==em){ic.classList.remove('cambia');void ic.offsetWidth;ic.classList.add('cambia');sp.textContent=em}
 $$('li',ol).forEach((li,i)=>{li.classList.toggle('rt-pas',i<k||fin);li.classList.toggle('rt-act',i===k&&!fin)});
 const d=Math.ceil((ms('2027-01-19T00:00')-ahora)/864e5);
 $('#rt-est').textContent=fin?'¡Volvimos! Viaje cumplido.':k===0?`Organizando: ${hechas+okA+YA} de ${tot} cosas listas. Faltan ${d} días.`:`Ahora: ${E[k][1].toLowerCase()} (${E[k][2]}).`;
 $('#rt-nota').textContent=k===0?'El ícono avanza a medida que tildamos lo que falta. Desde el 19 se mueve solo, con el viaje.':'Se mueve solo, según el día y la hora de Chile.'}
document.addEventListener('change',e=>{if(e.target.closest('#definir'))pintaRuta()});document.addEventListener('click',e=>{if(e.target.closest('.def li'))setTimeout(pintaRuta,50)});
setInterval(pintaRuta,60000);

/* abre de entrada la propuesta de Thomi, sin mover la pantalla */
(()=>{const b=$('#el19 button[data-ir=thomi]');if(!b)return;const pl=$('#el19 [data-plan=thomi]');$$('#el19 button[data-ir]').forEach(x=>{x.setAttribute('aria-pressed',x===b);x.setAttribute('aria-expanded',x===b)});
 $$('#el19 .opc>[data-plan]').forEach(x=>x.hidden=x!==pl);modoThomi();pintaRuta()})();

pintaRuta();

/* mapa a pantalla completa */
(()=>{const ma=$('#mapa .ma');if(!ma)return;const b=el('button','mfull');b.type='button';
 const ABRIR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>Pantalla completa</span>',CERRAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span>Cerrar</span>';
 b.innerHTML=ABRIR;ma.append(b);
 const ajusta=()=>setTimeout(()=>window.MAPA&&window.MAPA.invalidateSize(),60);
 const pon=on=>{ma.classList.toggle('full',on);document.documentElement.classList.toggle('mapa-full',on);b.innerHTML=on?CERRAR:ABRIR;b.setAttribute('aria-label',on?'Cerrar pantalla completa':'Ver el mapa en pantalla completa');
  if(window.MAPA){on?window.MAPA.scrollWheelZoom.enable():window.MAPA.scrollWheelZoom.disable()}ajusta();if(!on)ma.scrollIntoView({block:'center'})};
 b.onclick=()=>pon(!ma.classList.contains('full'));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ma.classList.contains('full'))pon(false)});
 addEventListener('resize',()=>{if(ma.classList.contains('full'))ajusta()})})();

/* al tocar un escudo: en pantalla completa la ficha sube como panel; en el celu, se baja hasta la ficha */
(()=>{let primera=true;const fic=$('#fic');if(!fic)return;
 const cerrar=()=>{fic.classList.remove('sheet');$('.fic-x',fic)?.remove()};
 document.addEventListener('ficha',()=>{if(primera){primera=false;return}
  if(document.documentElement.classList.contains('mapa-full')){fic.classList.add('sheet');fic.scrollTop=0;if(!$('.fic-x',fic)){const x=el('button','fic-x','×');x.type='button';x.setAttribute('aria-label','Cerrar la ficha');x.onclick=cerrar;fic.prepend(x)}}
  else if(matchMedia('(max-width:759px)').matches)fic.scrollIntoView({behavior:suave,block:'start'})});
 new MutationObserver(()=>{if(!document.documentElement.classList.contains('mapa-full'))cerrar()}).observe(document.documentElement,{attributes:true,attributeFilter:['class']})})();

/* más Airbnb libres para nuestras fechas */
(()=>{const g=$('#ma-g');if(!g)return;let D=null,z='todo',ord='r',cuantos=8;
 const pt=x=>((x.r||4.6)*x.n+4.8*15)/(x.n+15);const ZN={vina:'Viña y Reñaca',concon:'Concón',valpo:'Valparaíso',stgo:'Santiago'};
 const pinta=()=>{if(!D)return;let L=D.lista.filter(x=>z==='todo'||x.z===z);
  L.sort(ord==='p'?(a,b)=>a.usd-b.usd:ord==='n'?(a,b)=>b.n-a.n:(a,b)=>pt(b)-pt(a));
  const ver=L.slice(0,cuantos);g.replaceChildren(...ver.map(x=>{const f=x.z==='stgo'?D.fechas.stgo:D.fechas.costa,u=`https://www.airbnb.com.ar/rooms/${x.id}?check_in=${f[0]}&check_out=${f[1]}&adults=2`;
   const a=el('a','ma-c');a.href=u;a.target='_blank';a.rel='noopener';
   a.innerHTML=`<div class="ma-f"><img loading="lazy" alt=""><span class="ma-zn"></span>${x.fav?'<span class="ma-fav">Favorito</span>':''}</div><div class="ma-t"><small></small><b></b><p class="ma-r"></p><p class="ma-p"></p></div>`;
   $('img',a).src=x.img+'?im_w=480';$('img',a).alt=x.t;$('.ma-zn',a).textContent=ZN[x.z];$('small',a).textContent=x.tipo;$('b',a).textContent=x.t;
   $('.ma-r',a).textContent=x.r?`★ ${x.r.toFixed(x.r*100%10?2:1).replace('.',',')} · ${x.n} reseñas`:'Nuevo, sin reseñas';$('.ma-p',a).textContent=`USD ${x.usd} · ${x.z==='stgo'?'1 noche':'2 noches'}`;return a}));
  $('#ma-mas').hidden=L.length<=cuantos;$('#ma-mas').textContent=`Ver más (${L.length-cuantos})`};
 $$('.ma-z button').forEach(b=>b.onclick=()=>{z=b.dataset.z;cuantos=8;$$('.ma-z button').forEach(x=>x.setAttribute('aria-pressed',x===b));pinta()});
 $('#ma-ord').onchange=e=>{ord=e.target.value;pinta()};$('#ma-mas').onclick=()=>{cuantos+=12;pinta()};
 fetch('airbnbs.json?v='+Date.now()).then(r=>r.json()).then(j=>{D=j;pinta()}).catch(()=>{$('#mas-air').hidden=true})})();
