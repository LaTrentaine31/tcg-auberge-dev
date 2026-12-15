(async()=>{'use strict';
const places=window.AubergeAbyssesData;if(!Array.isArray(places)||places.length!==7){document.getElementById('progress').textContent='Données V0.5 indisponibles';return;}
let players, exportedAt;
try {
 const response=await fetch('abysses-progress.json?t='+Date.now(),{cache:'no-store'});
 if(!response.ok) throw new Error('HTTP '+response.status);
 const data=await response.json();
 const validId=i=>Number.isInteger(i)&&i>=0&&i<places.length;
 if(data.schema!==1||data.source!=='abysses-lab-v05'||!Array.isArray(data.players)||!Number.isFinite(Date.parse(data.exportedAt))) throw new Error('Format invalide');
 const names=new Set();
 for(const q of data.players){
  if(!q||typeof q.name!=='string'||!q.name.trim()||names.has(q.name.toLowerCase())||!Array.isArray(q.path)||!q.path.length||q.path[0]!==0||!Array.isArray(q.visited)||!q.visited.every(validId)||!q.path.every((id,i)=>validId(id)&&q.visited.includes(id)&&(i===0||places[q.path[i-1]].next.includes(id)))) throw new Error('Progression invalide');
  names.add(q.name.toLowerCase());
 }
 players=data.players; exportedAt=data.exportedAt;
} catch(e){document.getElementById('sync').textContent='Données indisponibles : '+e.message;document.getElementById('individual').disabled=true;document.getElementById('community').disabled=true;return;}
document.getElementById('sync').textContent=`Dernier export : ${new Date(exportedAt).toLocaleString('fr-FR')} · ${players.length} explorateur(s) · Mise à jour manuelle`;
if(!players.length) document.getElementById('individual').disabled=true;
const coords=[[320,60],[320,155],[155,265],[485,265],[155,375],[485,375],[320,495]];
const descriptions=['Un quai abandonné marque le seuil des profondeurs.','Une porte ancienne ouvre deux chemins.','Des vestiges silencieux reposent sous les eaux.','Une cavité sombre s’enfonce dans la roche.','Un coffre mystérieux, sans récompense active dans ce prototype.','Une présence veille ici, sans combat actif dans ce prototype.','Le dernier lieu de cette carte expérimentale.'];
const $=id=>document.getElementById(id), ns='http://www.w3.org/2000/svg';let mode='community',selected=null;
players.forEach((p,i)=>{const o=document.createElement('option');o.value=i;o.textContent=p.name;$('player').append(o)});
function svg(tag,attrs,parent,txt){const el=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));if(txt!==undefined)el.textContent=txt;parent.append(el);return el;}
function render(){const p=players[Number($('player').value)], individual=mode==='individual', seen=new Set(individual?p.visited:players.flatMap(q=>q.visited)), current=individual?p.path.at(-1):null;const map=$('map');map.replaceChildren();$('progress').textContent=`${seen.size}/7 lieux découverts · ${Math.round(seen.size/7*100)} %`;$('bar').value=seen.size;$('position').textContent=individual?'Position : '+places[current].name:'Découvertes cumulées des explorateurs enregistrés';$('route').textContent=individual?p.path.map(i=>places[i].name).join(' → '):'Sélectionne la carte individuelle pour consulter un itinéraire.';
places.forEach((n,i)=>n.next.forEach(j=>{const [x,y]=coords[i],[a,b]=coords[j];const known=seen.has(i)&&seen.has(j);svg('line',{x1:x,y1:y,x2:a,y2:b,stroke:known?'#77bacb':'#314454','stroke-width':2,'stroke-dasharray':known?'none':'5 8'},map)}));
places.forEach((n,i)=>{const [x,y]=coords[i],known=seen.has(i),active=i===current;const g=svg('g',known?{role:'button',tabindex:0,'aria-label':n.name}:{},map);if(active)svg('circle',{cx:x,cy:y,r:32,fill:'none',stroke:'#e4c78c','stroke-width':2},g);svg('circle',{cx:x,cy:y,r:23,fill:known?'#235368':'#0a1928',stroke:known?'#e4c78c':'#38505f','stroke-width':2},g);svg('text',{x,y:y+6,'text-anchor':'middle',fill:known?'#e4c78c':'#8297a4','font-size':20},g,active?'◎':known?'◆':'?');svg('text',{x,y:y+44,'text-anchor':'middle',fill:known?'#e2eef2':'#8297a4','font-size':15},g,known?n.name:'Inexploré');if(known){const open=()=>{selected=i;detail(seen,current)};g.addEventListener('click',open);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}})}});detail(seen,current);}
function detail(seen,current){if(selected===null||!seen.has(selected)){$('name').textContent='Choisis un lieu découvert';$('detail').textContent='Les profondeurs gardent encore leurs secrets.';return;}$('name').textContent=places[selected].name;$('detail').textContent=descriptions[selected]+(selected===current?' Tu te trouves ici.':'');}
function switchMode(m){mode=m;selected=null;$('community').setAttribute('aria-pressed',String(m==='community'));$('individual').setAttribute('aria-pressed',String(m==='individual'));$('playerwrap').hidden=m!=='individual';render();}$('community').onclick=()=>switchMode('community');$('individual').onclick=()=>switchMode('individual');$('player').onchange=()=>{selected=null;render()};render();})();
