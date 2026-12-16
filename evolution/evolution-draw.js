/* Evolution 0.4 — tirage et collection indépendante */
window.AubEvolutionDraw = function(bridge){
 const KEY='aubergeEvolutionCollectionsV1';
 let catalog=[], pool=[], loading=null, queue=Promise.resolve();
 const load=()=>loading||(loading=fetch('https://latrentaine31.github.io/tcg-auberge-dev/evolution/cards.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(data=>{const a=data.cards.filter(c=>c.stage===1&&c.rarity==='commune'&&c.obtention.includes('tirage'));if(a.length!==21||new Set(a.map(c=>c.id)).size!==21||a.some(c=>!c.image||!c.name))throw Error('Catalogue invalide');catalog=data.cards;pool=a;return a;}).catch(e=>{loading=null;throw e;}));
 load().catch(e=>console.warn('[EVO]',e));
 const pick=(random=Math.random)=>pool[Math.floor(random()*pool.length)];
 const visual=c=>({...c,number:c.id,stars:1});
 async function read(){let v;try{v=await bridge.get(KEY);}catch(e){if(!bridge.missing(e))throw e;}if(v==null)return {};if(typeof v!=='object'||Array.isArray(v))throw Error('Collection Evolution invalide');return v;}
 function grant(name,c,starter=false){const task=queue.catch(()=>{}).then(async()=>{const all=await read(),k=name.toLowerCase();if(!Object.hasOwn(all,k))Object.defineProperty(all,k,{value:{},enumerable:true,writable:true,configurable:true});if(starter&&all[k].__starter)return false;const previous=Number(all[k][c.id]||0);all[k][c.id]=previous+1;if(starter)all[k].__starter=c.id;await bridge.set(KEY,all);const check=await read();if(check[k]?.[c.id]!==previous+1||(starter&&check[k]?.__starter!==c.id))throw Error('Sauvegarde non confirmée');return true;});queue=task;return task;}
 async function image(c){await new Promise((ok,fail)=>{const i=new Image(),t=setTimeout(()=>fail(Error('Image timeout')),8000);i.onload=()=>{clearTimeout(t);ok();};i.onerror=()=>{clearTimeout(t);fail(Error('Image inaccessible'));};i.src=c.image;});}
 // Lecture seule : inventaire relu depuis le stockage StreamElements.
 window.addEventListener('onEventReceived',e=>{
  const d=e.detail||{},m=d.event?.data||d.event||{};
  if(d.listener!=='message'||String(m.text||m.message||'').trim().toLowerCase()!=='!collectionevolution')return;
  const name=String(m.nick||m.username||'');if(!name)return;
  if(name.toLowerCase()!=='latrentaine31')return;
  bridge.test(async()=>{
   let lines=[];
   try{await load();await queue.catch(()=>{});const all=await read(),own=Object.hasOwn(all,name.toLowerCase())?all[name.toLowerCase()]:{};
    lines=Object.entries(own).filter(([id,n])=>id!=='__starter'&&Number(n)>0).map(([id,n])=>(catalog.find(c=>c.id===id)?.name||id)+' ×'+n);
    lines.unshift(lines.length+' carte(s) différente(s)');
   }catch(err){console.error('[EVO collection]',err);lines=['Lecture impossible — réessaie.'];}
   const panel=document.createElement('div');panel.style.cssText='position:fixed;inset:0;display:grid;place-items:center;z-index:99999;pointer-events:none';
   const box=document.createElement('div');box.style.cssText='background:#101827f5;color:#fff4d1;border:3px solid #d5ad63;border-radius:16px;padding:24px 36px;max-width:85vw;text-align:center;font: bold 24px Georgia;box-shadow:0 0 24px #000';
   const title=document.createElement('div');title.textContent='COLLECTION ÉVOLUTION — '+name;title.style.cssText='color:#efc879;margin-bottom:16px';box.append(title);
   const list=document.createElement('div');list.style.cssText='white-space:pre-line;font-size:20px;columns:'+Math.max(1,Math.ceil(lines.length/12));list.textContent=lines.join('\n');box.append(list);panel.append(box);document.body.append(panel);setTimeout(()=>panel.remove(),9500);return 11000;
  });
 });
 window.addEventListener('onEventReceived',e=>{const d=e.detail||{},m=d.event?.data||d.event||{};if(d.listener!=='message'||String(m.nick||m.username||'').toLowerCase()!=='latrentaine31')return;const cmd=String(m.text||m.message||'').trim().toLowerCase();if(cmd==='!testevolutiontirage')bridge.test(async()=>{await load();const c=pick();await image(c);return bridge.show('LaTrentaine31 · TEST',visual(c));});});
 const starters={plante:'evo-pikenpousse',feu:'evo-acizillon',eau:'evo-rawendeau'};
 function notice(message){const el=document.createElement('div');el.style.cssText='position:fixed;top:15%;left:50%;transform:translateX(-50%);z-index:99999;background:#101827;color:#fff4d1;border:2px solid #d5ad63;border-radius:12px;padding:20px;text-align:center;font:bold 24px Georgia;pointer-events:none';el.textContent=message;document.body.append(el);setTimeout(()=>el.remove(),5500);return 6000;}
 window.addEventListener('onEventReceived',e=>{
  const d=e.detail||{},m=d.event?.data||d.event||{};if(d.listener!=='message')return;
  const parts=String(m.text||m.message||'').trim().toLowerCase().split(/\s+/);if(parts[0]!=='!starter')return;
  const name=String(m.nick||m.username||'').trim();if(!/^[a-z0-9_]{1,25}$/i.test(name)||['testuser','testuser1','testuser2','nickname','opponent123'].includes(name.toLowerCase()))return;
  bridge.test(async()=>{try{if(parts.length!==2||!Object.hasOwn(starters,parts[1]))return notice(name+' · !starter plante / feu / eau');await load();const c=catalog.find(c=>c.id===starters[parts[1]]);if(!c)throw Error('Starter introuvable');await queue.catch(()=>{});const all=await read();if(all[name.toLowerCase()]?.__starter)return notice(name+' · Starter déjà choisi !');await image(c);if(!await grant(name,c,true))return notice(name+' · Starter déjà choisi !');return bridge.show(name,visual(c));}catch(err){console.error('[EVO starter]',err);return notice(name+' · Starter : opération non confirmée, réessaie.');}});
 });
 return {async tryDraw(name){if(Math.random()>=.15)return false;let c;try{await load();c=pick();await image(c);}catch(e){console.warn('[EVO] Tirage historique de secours',e);return false;}await grant(name,c);return bridge.show(name,visual(c));}};
};
