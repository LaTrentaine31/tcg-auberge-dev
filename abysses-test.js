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


(function(){
const legacy=window.AubergeAbyssesTest,base='https://latrentaine31.github.io/tcg-auberge-dev/',prefix='auberge_abysses_lab_v08_';
const cards=[{"nom": "Wlitw77", "rarete": "Commune", "image": "https://cdn.streamelements.com/uploads/01m6rmen847encgzr8cn0pvg20.webp"}, {"nom": "Arlequin", "rarete": "Rare", "image": "https://cdn.streamelements.com/uploads/01m6rmhp43rtd8gs9za8wt6d1y.webp"}, {"nom": "Deadpoule", "rarete": "Épique", "image": "https://cdn.streamelements.com/uploads/01m6rmqvn5a4j739s0t96far5g.webp"}, {"nom": "Le Symon", "rarete": "Légendaire", "image": "https://cdn.streamelements.com/uploads/01m6rmdbs4psfhpdcmmp6w1cmq.webp"}];
let queue=Promise.resolve(),appelPending=false;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function notice(message){const el=document.createElement('div');Object.assign(el.style,{position:'fixed',left:'28px',top:'50%',transform:'translateY(-50%)',width:'560px',padding:'20px',background:'#10272e',border:'2px solid #b49a65',borderRadius:'16px',color:'#fff4d8',font:'bold 24px Georgia',whiteSpace:'pre-wrap',zIndex:99999});el.textContent=message;document.body.append(el);return sleep(3500).then(()=>el.remove());}
async function animate(kind,params,ms){const f=document.createElement('iframe');Object.assign(f.style,{position:'fixed',inset:'0',width:'100%',height:'100%',border:'0',background:'transparent',pointerEvents:'none',zIndex:99999});const loaded=new Promise((resolve,reject)=>{f.onload=resolve;f.onerror=reject;});f.src=base+'lab08-'+kind+'.html?'+new URLSearchParams({...params,t:Date.now()});document.body.append(f);try{await Promise.race([loaded,sleep(10000).then(()=>{throw Error('Chargement animation trop long')})]);await sleep(ms);}finally{f.remove();}}
const fresh=()=>({schema:1,entered:false,journal:false,lastDig:0,lastRead:0,cards:{}});
// Dedicated fictional expedition ledger: never accesses real collections.
const expKey='auberge_abysses_lab_v091_expedition';
const quotas=[150,50,25,10,5], names=['Communes','Rares','Épiques','Légendaires classiques','Full Arts'];
const initial=()=>({schema:1,phase:'closed',totals:[0,0,0,0,0],players:{}});
const canonicalExp=v=>Array.isArray(v)?v.map(canonicalExp):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonicalExp(v[k])])):v;
async function readExp(){const e=await SE_API.store.get(expKey);if(e==null)return initial();if(e.schema!==1||!['closed','open','ready'].includes(e.phase)||!Array.isArray(e.totals)||e.totals.length!==5||!e.totals.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=quotas[i])||!e.players||typeof e.players!=='object')throw Error('Registre LAB invalide');return e;}
async function saveExp(e){const expected=JSON.stringify(canonicalExp(e));await SE_API.store.set(expKey,e);for(const d of [0,250,500,1000,2000]){await sleep(d);if(JSON.stringify(canonicalExp(await SE_API.store.get(expKey)))===expected)return;}throw Error('Écriture expédition non confirmée — consulter !expedition avant de réessayer');}
const progress=e=>names.map((n,i)=>n+' : '+e.totals[i]+'/'+quotas[i]).join('\n')+'\nTotal : '+e.totals.reduce((a,b)=>a+b,0)+'/240';
async function expedition(login,cmd){const admin=login==='latrentaine31';let e=await readExp();
if(cmd==='!testappelreset'){if(!admin)return;await saveExp(initial());return notice('Expédition LAB réinitialisée (collections fictives uniquement)');}
if(cmd==='!appel'){if(!admin)return;if(e.phase==='closed'){e.phase='open';await saveExp(e);}return animate('appel',{},58000);}
if(cmd==='!expedition')return notice('EXPÉDITION LAB — '+({closed:'Non ouverte',open:'Contributions ouvertes',ready:'Objectifs atteints — attente du Grand Départ'}[e.phase])+'\n'+progress(e)+'\nPionniers : '+Object.keys(e.players).length);
const own=Object.prototype.hasOwnProperty.call(e.players,login);const player=own?e.players[login]:{given:[0,0,0,0,0]};
if(cmd==='!teststock')return notice(login+' — STOCK FICTIF\n'+names.map((n,i)=>(i+1)+' : '+n+' — '+(quotas[i]-player.given[i])).join('\n')+'\n6 : Absinte (exclue)');
if(e.phase!=='open')return notice('Contributions fermées');
const [,idText,qtyText]=cmd.split(' '),id=Number(idText),qty=Number(qtyText),i=id-1;
if(!Number.isSafeInteger(qty)||qty<1)return notice('Quantité entière positive requise');
if(!Number.isInteger(id)||id<1||id>5)return notice('Carte fictive non éligible');
if(qty>quotas[i]-player.given[i])return notice('Stock fictif insuffisant');
if(qty>quotas[i]-e.totals[i])return notice('Contribution refusée : dépassement du quota restant');
player.given[i]+=qty;e.totals[i]+=qty;Object.defineProperty(e.players,login,{value:player,enumerable:true,writable:true,configurable:true});
if(e.totals.every((n,i)=>n===quotas[i]))e.phase='ready';await saveExp(e);
return notice(login+' — '+qty+' carte(s) offerte(s)\n'+progress(e)+(e.phase==='ready'?'\nTous les objectifs atteints ! Contributions fermées.':''));}
async function run(data,cmd){const login=String(data.nick||data.tags?.login||'').toLowerCase();if(!/^[a-z0-9_]{1,25}$/.test(login))throw Error('Identité indisponible');if(/^!(appel|expedition|teststock|testappelreset|contribuer(?: .*)?)$/.test(cmd))return expedition(login,cmd);const pseudo=data.displayName||login,key=prefix+login;let s=await SE_API.store.get(key)||fresh();if(s.schema!==1||typeof s.cards!=='object'||!s.cards)throw Error('Sauvegarde invalide');const canonical=v=>Array.isArray(v)?v.map(canonical):v!==null&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const save=async()=>{const expected=JSON.stringify(canonical(s));await SE_API.store.set(key,s);for(const delay of [0,250,500,1000,2000]){await sleep(delay);try{const check=await SE_API.store.get(key);if(JSON.stringify(canonical(check))===expected)return;}catch(e){console.warn('LAB lecture de confirmation',e);}}throw Error('Sauvegarde non confirmée après plusieurs lectures');};const now=Date.now();
if(cmd==='!testquaireset'){if(login!=='latrentaine31')return;s=fresh();await save();return notice('Quai LAB réinitialisé');}
if(cmd==='!exploration'){s.entered=true;await save();return animate('quai',{player:pseudo,desc:'Votre aventure commence au Quai oublié.',destination:'Porte immergée (bientôt)',move:'!fouiller'},8000);}
if(!s.entered)return notice(pseudo+' — Utilisez !exploration');
if(/^!inventaire(?: [1-9][0-9]{0,3})?$/.test(cmd)){const page=Number(cmd.split(' ')[1]||1);return animate('inventaire',{pseudo,journal:s.journal?'1':'0',page},10000);}
if(cmd==='!journal'){if(!s.journal)return notice('Journal non découvert');if(now-s.lastRead<5000)return notice('Journal : patientez quelques secondes');s.lastRead=now;await save();return animate('lecture',{pseudo},12000);}
if(cmd==='!fouiller'){if(now-s.lastDig<10000)return notice(pseudo+' — Fouille disponible dans '+Math.ceil((10000-now+s.lastDig)/1000)+' s');s.lastDig=now;if(!s.journal){s.journal=true;await save();return animate('journal',{pseudo},6000);}const r=Math.random()*100;const c=r<50?null:r<80?cards[0]:r<95?cards[1]:r<99?cards[2]:cards[3];if(!c){await save();return animate('echec',{pseudo},3000);}s.cards[c.nom]=(s.cards[c.nom]||0)+1;await save();return animate('carte',{...c,pseudo},11500);}
}
window.AubergeAbyssesTest={version:'0.9.1',show:()=>notice('V0.9.1 — Contributions LAB prêtes'),handle(data){const cmd=String(data?.text||'').trim().toLowerCase();if(cmd==='!appel'){if(String(data.nick||data.tags?.login||'').toLowerCase()!=='latrentaine31'||appelPending)return;appelPending=true;queue=queue.then(()=>run(data,cmd)).catch(e=>notice('Erreur LAB : '+e.message)).finally(()=>{appelPending=false;});return;}if(!/^!(expedition|teststock|testappelreset|contribuer(?: .*)?|exploration|fouiller|journal|inventaire(?: [1-9][0-9]{0,3})?|testquaireset)$/.test(cmd)){if(/^!test(?:abysses|position|retour|carte|reset|export(?: [a-z0-9_]{1,25})?|aller [12])$/.test(cmd))queue=queue.then(()=>{legacy.handle(data);return sleep(12500)});return;}queue=queue.then(()=>run(data,cmd)).catch(e=>notice('Erreur LAB : '+e.message));}};
})();
