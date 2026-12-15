(function(){
'use strict';
const base='https://latrentaine31.github.io/tcg-auberge-dev/', stamp=Date.now();
const prefix='auberge_abysses_lab_v04_';
let timer, queue=Promise.resolve();
function panel(message){
 let el=document.getElementById('abysses-v03');
 if(!el){el=document.createElement('div');el.id='abysses-v03';el.innerHTML='<small>EXTENSION II</small><h1>Les Terres Englouties</h1><p></p><small>Prototype V0.4 — Sauvegarde LAB</small>';document.body.appendChild(el);}
 el.querySelector('p').textContent=message;el.style.display='block';clearTimeout(timer);timer=setTimeout(()=>el.style.display='none',8000);
}
function load(tag,prop,url){return new Promise((resolve,reject)=>{const el=document.createElement(tag);if(tag==='link')el.rel='stylesheet';el[prop]=base+url+'?t='+stamp;el.onload=resolve;el.onerror=()=>reject(new Error(url+' indisponible'));document.head.appendChild(el);});}
const ready=Promise.all([load('link','href','abysses-style.css'),load('script','src','abysses-data.js')]);
ready.catch(e=>panel(e.message));
async function command(data){
 await ready;
 const cmd=String(data.text||'').trim().toLowerCase();
 const login=String(data.nick||data.tags?.login||'').toLowerCase();
 if(!/^[a-z0-9_]{1,25}$/.test(login))throw new Error('Identité Twitch indisponible');
 if(cmd==='!testreset'&&login!=='latrentaine31'){panel('Réinitialisation réservée à LaTrentaine31');return;}
 if(typeof SE_API==='undefined'||!SE_API.store)throw new Error('Stockage StreamElements indisponible');
 const key=prefix+login, places=window.AubergeAbyssesData;
 const raw=await SE_API.store.get(key);
 let pos=-1;
 if(raw!=null){if(raw.schema!==1||!Number.isInteger(raw.position)||raw.position< -1||raw.position>=places.length)throw new Error('Sauvegarde LAB invalide');pos=raw.position;}
 if(cmd==='!testabysses'||cmd==='!testreset'){
 pos=cmd==='!testreset'?-1:(pos+1)%places.length;
 await SE_API.store.set(key,{schema:1,position:pos});
 const check=await SE_API.store.get(key);
 if(!check||check.schema!==1||check.position!==pos)throw new Error('Écriture LAB non confirmée');
 }
 panel(login+' — '+(pos<0?'Aucune exploration':places[pos]+' — Étape '+(pos+1)+'/'+places.length)+(cmd==='!testposition'?' | Position lue': ' | Sauvegarde vérifiée'));
}
window.AubergeAbyssesTest={version:'0.4',show:()=>ready.then(()=>panel('V0.4 prête — !testabysses')).catch(e=>panel(e.message)),handle:function(data){if(!['!testabysses','!testposition','!testreset'].includes(String(data?.text||'').trim().toLowerCase()))return;queue=queue.then(()=>command(data)).catch(e=>{console.error('LAB V0.4',e);panel('Erreur LAB : '+(e?.message||String(e)));});}};
})();
