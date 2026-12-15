(function(){
'use strict';
const base='https://latrentaine31.github.io/tcg-auberge-dev/', stamp=Date.now(), prefix='auberge_abysses_lab_v05_';
let timer,queue=Promise.resolve();
function panel(message){
 let el=document.getElementById('abysses-v03');
 if(!el){el=document.createElement('div');el.id='abysses-v03';el.innerHTML='<small>EXTENSION II</small><h1>Les Terres Englouties</h1><p></p><small>Prototype V0.7.1 — Exploration LAB</small>';document.body.appendChild(el);}
 el.querySelector('p').textContent=message;el.style.display='block';clearTimeout(timer);timer=setTimeout(()=>el.style.display='none',12000);
}
function load(tag,prop,url){return new Promise((resolve,reject)=>{const el=document.createElement(tag);if(tag==='link')el.rel='stylesheet';el[prop]=base+url+'?t='+stamp;el.onload=resolve;el.onerror=()=>reject(new Error(url+' indisponible'));document.head.appendChild(el);});}
const ready=Promise.all([load('link','href','abysses-style.css'),load('script','src','abysses-data.js')]);ready.catch(e=>panel(e.message));
async function exportPlayer(login){
 const s=await SE_API.store.get(prefix+login);
 if(!s||s.schema!==1||!Array.isArray(s.path)||!Array.isArray(s.visited))throw new Error('Aucune sauvegarde LAB valide pour '+login);
 const payload={schema:1,source:'abysses-lab-v05',exportedAt:new Date().toISOString(),players:[{name:login,path:s.path,visited:s.visited}]};
 const json=JSON.stringify(payload);
 console.log('ABYSSES_EXPORT '+json);
 panel('EXPORT LAB — '+json);
}
const fresh=()=>({schema:1,path:[],visited:[]});
async function command(data,cmd){
 await ready;
 const login=String(data.nick||data.tags?.login||'').toLowerCase();
 if(!/^[a-z0-9_]{1,25}$/.test(login))throw new Error('Identité Twitch indisponible');
 if(cmd==='!testreset'&&login!=='latrentaine31'){panel('Réinitialisation réservée à LaTrentaine31');return;}
 if(typeof SE_API==='undefined'||!SE_API.store)throw new Error('Stockage indisponible');
 if(cmd.startsWith('!testexport')){if(login!=='latrentaine31'){panel('Export réservé à LaTrentaine31');return;}await exportPlayer(cmd.split(' ')[1]||login);return;}
 const key=prefix+login,places=window.AubergeAbyssesData;
 let s=await SE_API.store.get(key);if(s==null)s=fresh();
 const valid=n=>Number.isInteger(n)&&n>=0&&n<places.length;
 if(s.schema!==1||!Array.isArray(s.path)||!Array.isArray(s.visited)||!s.path.every(valid)||!s.visited.every(valid)||s.path.some((n,i)=>i===0?n!==0:!places[s.path[i-1]].next.includes(n))||s.path.some(n=>!s.visited.includes(n)))throw new Error('Sauvegarde LAB invalide');
 let changed=false, note='';
 const current=()=>s.path[s.path.length-1];
 if(cmd==='!testreset'){s=fresh();changed=true;note='Progression réinitialisée. ';}
 else if(cmd==='!testabysses'&&!s.path.length){s.path.push(0);s.visited.push(0);changed=true;}
 else if(cmd.startsWith('!testaller ')){const dest=s.path.length?places[current()].next[Number(cmd.split(' ')[1])-1]:undefined;if(dest===undefined){note='Chemin indisponible. ';}else{s.path.push(dest);if(!s.visited.includes(dest))s.visited.push(dest);changed=true;}}
 else if(cmd==='!testretour'){if(s.path.length>1){s.path.pop();changed=true;}else note='Aucun retour possible. ';}
 if(changed){await SE_API.store.set(key,s);const check=await SE_API.store.get(key);if(!check||check.schema!==1||JSON.stringify(check.path)!==JSON.stringify(s.path)||JSON.stringify(check.visited)!==JSON.stringify(s.visited))throw new Error('Écriture LAB non confirmée');}
 if(cmd==='!testcarte'){panel(login+' — Lieux découverts : '+s.visited.length+'/'+places.length+'\n'+(s.visited.map(n=>places[n].name).join(' • ')||'Aucun'));return;}
 if(!s.path.length){panel(login+' — '+note+'!testabysses pour entrer');return;}
 const p=places[current()];panel(login+' — '+note+p.name+'\n'+(p.next.map((n,i)=>'!testaller '+(i+1)+' : '+places[n].name).join('\n')||'Fin du chemin')+'\n'+(s.path.length>1?'!testretour • ':'')+'Découvertes : '+s.visited.length+'/'+places.length+(changed?' • Sauvegarde vérifiée':''));
}
window.AubergeAbyssesTest={version:'0.7.1',show:()=>ready.then(()=>panel('V0.7.1 prête — !testabysses')).catch(e=>panel(e.message)),handle(data){const cmd=String(data?.text||'').trim().toLowerCase().replace(/\s+/g,' ');if(!/^!(testabysses|testposition|testretour|testcarte|testreset|testexport(?: [a-z0-9_]{1,25})?|testaller [12])$/.test(cmd))return;queue=queue.then(()=>command(data,cmd)).catch(e=>{console.error('LAB V0.7.1',e);panel('Erreur LAB : '+(e?.message||String(e)));});}};
})();
