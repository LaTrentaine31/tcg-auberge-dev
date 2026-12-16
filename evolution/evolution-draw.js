/* Evolution 0.2 — tirage et collection indépendante */
window.AubEvolutionDraw = function(bridge){
 const KEY='aubergeEvolutionCollectionsV1';
 let pool=[], loading=null, queue=Promise.resolve();
 const load=()=>loading||(loading=fetch('https://latrentaine31.github.io/tcg-auberge-dev/evolution/cards.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(data=>{const a=data.cards.filter(c=>c.stage===1&&c.rarity==='commune'&&c.obtention.includes('tirage'));if(a.length!==21||new Set(a.map(c=>c.id)).size!==21||a.some(c=>!c.image||!c.name))throw Error('Catalogue invalide');pool=a;return a;}).catch(e=>{loading=null;throw e;}));
 load().catch(e=>console.warn('[EVO]',e));
 const pick=(random=Math.random)=>pool[Math.floor(random()*pool.length)];
 const visual=c=>({...c,number:c.id,stars:1});
 async function read(){let v;try{v=await bridge.get(KEY);}catch(e){if(!bridge.missing(e))throw e;}if(v==null)return {};if(typeof v!=='object'||Array.isArray(v))throw Error('Collection Evolution invalide');return v;}
 function grant(name,c){const task=queue.catch(()=>{}).then(async()=>{const all=await read(),k=name.toLowerCase();if(!Object.hasOwn(all,k))Object.defineProperty(all,k,{value:{},enumerable:true,writable:true,configurable:true});const previous=Number(all[k][c.id]||0);all[k][c.id]=previous+1;await bridge.set(KEY,all);const check=await read();if(check[k]?.[c.id]!==previous+1)throw Error('Sauvegarde non confirmée');});queue=task;return task;}
 async function image(c){await new Promise((ok,fail)=>{const i=new Image(),t=setTimeout(()=>fail(Error('Image timeout')),8000);i.onload=()=>{clearTimeout(t);ok();};i.onerror=()=>{clearTimeout(t);fail(Error('Image inaccessible'));};i.src=c.image;});}
 window.addEventListener('onEventReceived',e=>{const d=e.detail||{},m=d.event?.data||d.event||{};if(d.listener!=='message'||String(m.nick||m.username||'').toLowerCase()!=='latrentaine31')return;const cmd=String(m.text||m.message||'').trim().toLowerCase();if(cmd==='!testevolutiontirage')bridge.test(async()=>{await load();const c=pick();await image(c);return bridge.show('LaTrentaine31 · TEST',visual(c));});});
 return {async tryDraw(name){if(Math.random()>=.15)return false;let c;try{await load();c=pick();await image(c);}catch(e){console.warn('[EVO] Tirage historique de secours',e);return false;}await grant(name,c);return bridge.show(name,visual(c));}};
};
