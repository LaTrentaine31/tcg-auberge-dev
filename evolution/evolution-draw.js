/* Evolution 0.16 — tirage et collection indépendante */
window.AubEvolutionDraw = function(bridge){
 const KEY='aubergeEvolutionCollectionsV1';
 let catalog=[], pool=[], loading=null, queue=Promise.resolve();
 const load=()=>loading||(loading=fetch('https://latrentaine31.github.io/tcg-auberge-dev/evolution/cards.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(data=>{const a=data.cards.filter(c=>c.stage===1&&c.rarity==='commune'&&c.obtention.includes('tirage'));if(a.length!==21||new Set(a.map(c=>c.id)).size!==21||a.some(c=>!c.image||!c.name))throw Error('Catalogue invalide');catalog=data.cards;pool=a;return a;}).catch(e=>{loading=null;throw e;}));
 load().catch(e=>console.warn('[EVO]',e));
 const pick=(random=Math.random)=>pool[Math.floor(random()*pool.length)];
 const visual=c=>({...c,number:c.id,stars:1});
 async function read(storageKey=KEY){let v;try{v=await bridge.get(storageKey);}catch(e){if(!bridge.missing(e))throw e;}if(v==null)return {};if(typeof v!=='object'||Array.isArray(v))throw Error('Collection Evolution invalide');return v;}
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
    lines=Object.entries(own).filter(([id,n])=>!id.startsWith('__')&&Number(n)>0).map(([id,n])=>(catalog.find(c=>c.id===id)?.name||id)+' ×'+n);
    lines.unshift(lines.length+' carte(s) différente(s) · quantités sauvegardées');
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
 const recipes={
 absintille:['absintox'],acizillon:['acizembrase'],arlequifer:['arlequimetal'],askombre:['askorbeau'],chuilune:['chuiastral'],darkogivre:['darkoblizzard'],deadpoussin:['deadphantome'],kazephyr:['kazelame'],laoidelle:['laoidelia'],matpature:['matpismeuh'],mikaroc:['mikatitan'],pandamoka:['pandarabica'],pikenpousse:['pikenflore'],rawendeau:['rawendeferlante'],shockito:['shockvolt'],spelldraco:['spellhydra'],tormodjo:['tormodkai'],trentachat:['trentanox','trentasol'],welspark:['welthunder'],wilibond:['wilidunk'],yovalarve:['yovaspic']};
 const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 function evolve(name,source,target,storageKey=KEY){const task=queue.catch(()=>{}).then(async()=>{
  const all=await read(storageKey),k=name.toLowerCase(),own=Object.hasOwn(all,k)?all[k]:{};
  const remaining=360000-(Date.now()-Number(own.__evolutionAt||0));
  if(remaining>0)return 'Évolution disponible dans '+Math.ceil(remaining/1000)+' s.';
  const count=Number(own[source.id]||0),before=Number(own[target.id]||0);
  if(!Number.isSafeInteger(count)||!Number.isSafeInteger(before)||before<0)throw Error('Quantité invalide');
  if(count<5)return source.name+' : '+count+'/5 exemplaires nécessaires.';
  await image(target);
  if(count===5)delete own[source.id];else own[source.id]=count-5;
  own[target.id]=before+1;own.__evolutionAt=Date.now();all[k]=own;
  await bridge.set(storageKey,all);const check=(await read(storageKey))[k];
  if(Number(check?.[source.id]||0)!==count-5||check?.[target.id]!==before+1||check?.__evolutionAt!==own.__evolutionAt)throw Error('Sauvegarde non confirmée');
  return null;
 });queue=task;return task;}
 window.addEventListener('onEventReceived',e=>{
  const d=e.detail||{},m=d.event?.data||d.event||{};if(d.listener!=='message')return;
  const parts=String(m.text||m.message||'').trim().split(/\s+/);if(parts[0].toLowerCase()!=='!evolution')return;
  const name=String(m.nick||m.username||'').trim();if(!/^[a-z0-9_]{1,25}$/i.test(name)||['testuser','testuser1','testuser2','nickname','opponent123'].includes(name.toLowerCase()))return;
  bridge.test(async()=>{try{await load();const source=catalog.find(c=>c.stage===1&&norm(c.name)===norm(parts[1]||''));
   if(!source){const a=catalog.find(c=>c.stage===2&&norm(c.name)===norm(parts[1]||''));if(a&&advancedRecipes[a.id.slice(4)]&&parts.length===2){if(name.toLowerCase()!=='latrentaine31')return notice('Évolution avancée en test privé.');return await realAdvanced(name,a);}return notice(name+' · !evolution <créature>');}if(parts.length>3)return notice('Syntaxe incorrecte');
   const options=recipes[source.id.slice(4)]||[];
   if(options.length>1&&parts.length!==3)return notice(name+' · !evolution trentachat trentanox / trentasol');
   const dest=parts.length===3?options.find(x=>x===norm(parts[2])):options[0];
   const target=catalog.find(c=>c.id==='evo-'+dest&&c.stage===2);if(!target)return notice(name+' · Évolution inconnue.');
   const error=await evolve(name,source,target);if(error)return notice(name+' · '+error);
   notice(name+' · ÉVOLUTION : '+source.name+' → '+target.name);return bridge.show(name,visual(target));
  }catch(err){console.error('[EVO evolution]',err);return notice(name+' · Évolution : opération non confirmée. Vérifie ta collection.');}});
 });
 window.addEventListener('onEventReceived',e=>{
  const d=e.detail||{},m=d.event?.data||d.event||{};
  if(d.listener!=='message'||String(m.nick||m.username||'').toLowerCase()!=='latrentaine31')return;
  const cmd=String(m.text||m.message||'').trim().toLowerCase();
  if(!['!testevolutionfusion','!testevolutionfusioncheck'].includes(cmd))return;
  const key='aubergeEvolutionFusionTestV1',name='latrentaine31';
  bridge.test(async()=>{try{
   await load();await queue.catch(()=>{});
   const source=catalog.find(c=>c.id==='evo-welspark'),target=catalog.find(c=>c.id==='evo-welthunder');
   if(!source||!target)throw Error('Cartes test introuvables');
   if(cmd==='!testevolutionfusioncheck'){
    const own=(await read(key))[name]||{};
    return notice('TEST · Welspark ×'+Number(own[source.id]||0)+' · Welthunder ×'+Number(own[target.id]||0)+' · Cooldown '+Math.max(0,Math.ceil((360000-(Date.now()-Number(own.__evolutionAt||0)))/1000))+' s');
   }
   await bridge.set(key,{[name]:{[source.id]:5}});
   const error=await evolve(name,source,target,key);if(error)throw Error(error);
   const own=(await read(key))[name];
   if(own[source.id]!==undefined||own[target.id]!==1)throw Error('Quantités incorrectes');
   const retry=await evolve(name,source,target,key);if(!retry||!retry.startsWith('Évolution disponible'))throw Error('Cooldown non confirmé');
   notice('TEST RÉUSSI · 5 Welspark → 1 Welthunder · Cooldown OK');
   return bridge.show('LaTrentaine31 · TEST',visual(target));
  }catch(err){console.error('[EVO fusion test]',err);return notice('TEST ÉCHOUÉ · '+err.message);}});
 });
 // Stade III : simulation isolée, aucune écriture dans les collections réelles.
 const advancedRecipes={absintox:'absintenebre',acizembrase:'acizferno',kazelame:'kazestorm',pikenflore:'pikendril',rawendeferlante:'rawendral',shockvolt:'shockfoudre'};
 const advancedKey='aubergeEvolutionAdvancedTestV1';
 function advancedPlan(state,source,target,historical,now){
  const next=JSON.parse(JSON.stringify(state));
  if(now-Number(next.evolution.__evolutionAt||0)<360000)throw Error('Cooldown actif');
  if(Number(next.evolution[source.id]||0)<3)throw Error('3 cartes stade II nécessaires');
  if(Number(next.historical[historical]||0)<1)throw Error('Carte historique manquante');
  next.evolution[source.id]-=3;if(!next.evolution[source.id])delete next.evolution[source.id];
  next.historical[historical]--;if(!next.historical[historical])delete next.historical[historical];
  next.evolution[target.id]=Number(next.evolution[target.id]||0)+1;next.evolution.__evolutionAt=now;return next;
 }
 window.addEventListener('onEventReceived',e=>{
  const d=e.detail||{},m=d.event?.data||d.event||{};if(d.listener!=='message'||String(m.nick||m.username||'').toLowerCase()!=='latrentaine31')return;
  const cmd=String(m.text||m.message||'').trim().toLowerCase();if(!['!testevolutionavancee','!testevolutionavanceecheck'].includes(cmd))return;
  bridge.test(async()=>{try{
   await load();await queue.catch(()=>{});
   for(const [a,b] of Object.entries(advancedRecipes))if(!catalog.some(c=>c.id==='evo-'+a&&c.stage===2)||!catalog.some(c=>c.id==='evo-'+b&&c.stage===3))throw Error('Recette invalide : '+a);
   const source=catalog.find(c=>c.id==='evo-pikenflore'),target=catalog.find(c=>c.id==='evo-pikendril'),historical='pikendil-test';
   if(cmd==='!testevolutionavanceecheck'){
    const state=await read(advancedKey);if(!state.evolution||!state.historical)return notice('Aucun test enregistré');
    return notice('TEST · Pikenflore ×'+Number(state.evolution[source.id]||0)+' · Pikendil historique ×'+Number(state.historical[historical]||0)+' · Pikendril ×'+Number(state.evolution[target.id]||0));
   }
   const initial={evolution:{[source.id]:3},historical:{[historical]:1}};
   const now=Date.now();const missing={evolution:{[source.id]:3},historical:{}};
   let refused=false;try{advancedPlan(missing,source,target,historical,now);}catch(err){refused=err.message==='Carte historique manquante';}if(!refused||missing.evolution[source.id]!==3)throw Error('Refus non confirmé');
   const next=advancedPlan(initial,source,target,historical,now);
   if(initial.evolution[source.id]!==3||initial.historical[historical]!==1)throw Error('Mutation prématurée');
   let cooldown=false;try{advancedPlan(next,source,target,historical,now);}catch(err){cooldown=err.message==='Cooldown actif';}if(!cooldown)throw Error('Cooldown non confirmé');
   await image(target);await bridge.set(advancedKey,next);const check=await read(advancedKey);
   if(Number(check.evolution?.[source.id]||0)!==0||Number(check.historical?.[historical]||0)!==0||check.evolution?.[target.id]!==1||check.evolution?.__evolutionAt!==now)throw Error('Sauvegarde test non confirmée');
   notice('TEST RÉUSSI · 3 Pikenflore + 1 Pikendil → Pikendril · Refus et cooldown OK');return bridge.show('LaTrentaine31 · TEST',visual(target));
  }catch(err){console.error('[EVO advanced test]',err);return notice('TEST ÉCHOUÉ · '+err.message);}});
 });

 // Diagnostic réel en lecture seule : aucune attribution ni aucun sacrifice.
 const historicalIds={absintox:10,acizembrase:11,kazelame:16,pikenflore:12,rawendeferlante:23,shockvolt:2};
 window.addEventListener('onEventReceived',e=>{
  const d=e.detail||{},m=d.event?.data||d.event||{};
  if(d.listener!=='message'||String(m.nick||m.username||'').toLowerCase()!=='latrentaine31'||String(m.text||m.message||'').trim().toLowerCase()!=='!testevolutionliaison')return;
  bridge.test(async()=>{try{
   await load();await queue.catch(()=>{});
   const k='latrentaine31',own=(await read())[k]||{};
   const counts=await read('revealedCountsByUser'),lists=await read('revealedCardsByUser');
   if(!Object.hasOwn(counts,k)&&!Object.hasOwn(lists,k))throw Error('Profil historique introuvable');
   const lines=Object.entries(historicalIds).map(([id,num])=>{
    const c=catalog.find(c=>c.id==='evo-'+id);if(!c)throw Error('Recette introuvable');
    const n=Number(counts[k]?.[num]??((lists[k]||[]).map(Number).includes(num)?1:0));
    if(!Number.isSafeInteger(n)||n<0)throw Error('Quantité historique invalide');
    return c.name+' ×'+Number(own[c.id]||0)+' / historique #'+num+' ×'+n;
   });
   const panel=document.createElement('div');panel.style.cssText='position:fixed;inset:0;display:grid;place-items:center;z-index:99999;pointer-events:none';
   const box=document.createElement('div');box.style.cssText='background:#101827f5;color:#fff4d1;border:3px solid #d5ad63;border-radius:16px;padding:24px 36px;text-align:center;white-space:pre-line;font:bold 24px Georgia';
   box.textContent=['LIAISON DES COLLECTIONS · LECTURE SEULE',...lines,'Aucun sacrifice effectué'].join('\n');panel.append(box);document.body.append(panel);setTimeout(()=>panel.remove(),10000);return 11000;
  }catch(err){console.error('[EVO liaison]',err);return notice('LIAISON ÉCHOUÉE · '+err.message);}});
 });
 // V0.9 : journal et deux inventaires exclusivement fictifs.
 const txKeys={journal:'aubergeEvoTxTestJournalV2',evolution:'aubergeEvoTxTestEvolutionV2',historical:'aubergeEvoTxTestHistoricalV2'};
 const clone=v=>JSON.parse(JSON.stringify(v));
 const canonical=v=>Array.isArray(v)?v.map(canonical):v!==null&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
 const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
 async function txWrite(key,value){
  // Enveloppe non vide, même lorsque l'inventaire est vide.
  await bridge.set(key,{payload:clone(value)});
  for(let i=0;i<5;i++){if(i)await new Promise(r=>setTimeout(r,200*i));if(equal((await read(key)).payload,value))return;}
  throw Error('Écriture non confirmée · '+Object.keys(txKeys).find(k=>txKeys[k]===key));
 }
 async function txRead(key){return (await read(key)).payload||{};}
 async function txRecover(){const j=await txRead(txKeys.journal);if(j.status!=='pending')return j;
  // Annulation idempotente : le journal reste présent jusqu'à confirmation des deux restaurations.
  await txWrite(txKeys.evolution,j.before.evolution);await txWrite(txKeys.historical,j.before.historical);
  const done={...j,status:'rolledback'};await txWrite(txKeys.journal,done);return done;
 }
 async function txScenario(mode){await txRecover();const source={id:'evo-pikenflore'},target={id:'evo-pikendril'},historical='12';
  const before={evolution:{[source.id]:3},historical:{[historical]:1}};
  const after=advancedPlan(before,source,target,historical,Date.now());
  await txWrite(txKeys.evolution,before.evolution);await txWrite(txKeys.historical,before.historical);
  const j={status:'pending',mode,before,after};await txWrite(txKeys.journal,j);
  try{await txWrite(txKeys.evolution,after.evolution);
   if(mode==='interruption')return 'INTERRUPTION SIMULÉE · Actualise OBS puis !testevolutionsecuritecheck';
   if(mode==='echec')throw Error('PANNE SIMULÉE');
   await txWrite(txKeys.historical,after.historical);await txWrite(txKeys.journal,{...j,status:'committed'});
   return 'SUCCÈS · 0 Pikenflore · 0 Pikendil · 1 Pikendril';
  }catch(err){await txRecover();if(mode!=='echec'||err.message!=='PANNE SIMULÉE')throw err;
   if(!equal(await txRead(txKeys.evolution),before.evolution)||!equal(await txRead(txKeys.historical),before.historical))throw Error('Restauration incorrecte');
   return 'ÉCHEC SIMULÉ · 3 Pikenflore · 1 Pikendil · 0 Pikendril · Restauration OK';}
 }
 const txStartup=txRecover().catch(err=>{console.error('[EVO test recovery]',err);return null;});
 window.addEventListener('onEventReceived',e=>{const d=e.detail||{},m=d.event?.data||d.event||{};
  if(d.listener!=='message'||String(m.nick||m.username||'').toLowerCase()!=='latrentaine31')return;
  const [cmd,mode]=String(m.text||m.message||'').trim().toLowerCase().split(/\s+/);
  if(cmd!=='!testevolutionsecurite'&&cmd!=='!testevolutionsecuritecheck')return;
  bridge.test(async()=>{try{await txStartup;
   if(cmd==='!testevolutionsecuritecheck'){const j=await txRecover(),a=await txRead(txKeys.evolution),b=await txRead(txKeys.historical);return notice('TEST · '+(j.status||'aucun')+' · Pikenflore ×'+Number(a['evo-pikenflore']||0)+' · Pikendil ×'+Number(b['12']||0)+' · Pikendril ×'+Number(a['evo-pikendril']||0));}
   if(!['succes','echec','interruption'].includes(mode))return notice('TEST · succes / echec / interruption');
   return notice(await txScenario(mode));
  }catch(err){console.error('[EVO tx test]',err);return notice('TEST ÉCHOUÉ · '+err.message);}});
 });
 // V0.11 : diagnostic sans écriture sur les collections historiques.
 window.addEventListener('onEventReceived',e=>{
  const d=e.detail||{},m=d.event?.data||d.event||{};
  if(d.listener!=='message'||String(m.nick||m.username||'').toLowerCase()!=='latrentaine31'||String(m.text||m.message||'').trim().toLowerCase()!=='!testevolutionsync')return;
  bridge.test(async()=>{try{
   if(typeof bridge.historicalSnapshot!=='function')throw Error('Pont V0.11 absent');
   await queue.catch(()=>{});await load();
   const mem=await bridge.historicalSnapshot(),k='latrentaine31';
   const counts=await read('revealedCountsByUser'),lists=await read('revealedCardsByUser');
   if(!Object.hasOwn(counts,k)||!Object.hasOwn(lists,k))throw Error('Profil historique absent');
   const a=mem.counts[k]||{},b=counts[k]||{},l=mem.lists[k]||[],r=lists[k]||[];
   const countsOK=equal(a,b),listsOK=equal(l.map(Number).sort((a,b)=>a-b),r.map(Number).sort((a,b)=>a-b));
   return notice('SYNC V0.11 · Quantités '+(countsOK?'OK':'DIFFÉRENTES')+' · Listes '+(listsOK?'OK':'DIFFÉRENTES')+' · Pikendil #12 : mémoire '+Number(a[12]||0)+' / sauvegarde '+Number(b[12]||0)+' · Lecture seule');
  }catch(err){console.error('[EVO sync]',err);return notice('SYNC ÉCHOUÉE · '+err.message);}});
 });
 // V0.12 : réécriture à l'identique, aucun sacrifice.
 window.addEventListener('onEventReceived',e=>{const d=e.detail||{},m=d.event?.data||d.event||{};
 if(d.listener!=='message'||String(m.nick||m.username||'').toLowerCase()!=='latrentaine31'||String(m.text||m.message||'').trim().toLowerCase()!=='!testevolutionecriture')return;
 bridge.test(async()=>{try{if(typeof bridge.historicalLock!=='function')throw Error('Pont V0.13 absent');await queue.catch(()=>{});await bridge.historicalLock(async snapshot=>{const before=snapshot(),pairs=[['revealedCountsByUser',before.counts],['revealedCardsByUser',before.lists]];for(const [key,value] of pairs)if(!equal(await bridge.get(key),value))throw Error('Divergence avant écriture : '+key);for(const [key,value] of pairs){if(!equal(await bridge.get(key),value)||!equal(snapshot(),before))throw Error('Modification concurrente : '+key);await bridge.set(key,value);let ok=false;for(const delay of [0,350,700,1400,2800]){if(delay)await new Promise(r=>setTimeout(r,delay));if(equal(await bridge.get(key),value)){ok=true;break;}}if(!ok)throw Error('Relecture non confirmée : '+key);}if(!equal(snapshot(),before))throw Error('Mémoire modifiée pendant le test');});return notice('V0.13 · Écriture quantités OK · Écriture listes OK · Mémoire inchangée · Aucun sacrifice');}catch(err){console.error('[EVO write probe]',err);return notice('ÉCRITURE NON CONFIRMÉE · '+err.message);}});
 });

 // V0.14 : transaction réelle contrôlée, un seul compte, journal durable.
 const realKey='aubergeEvolutionRealJournalV1', owner='latrentaine31';
 const realStores=[KEY,'revealedCountsByUser','revealedCardsByUser'];
 async function verifiedWrite(key,value){await bridge.set(key,value);for(const delay of [0,350,700,1400,2800]){if(delay)await new Promise(r=>setTimeout(r,delay));if(equal(await bridge.get(key),value))return;}throw Error('Écriture non confirmée : '+key);}
 async function realState(){return Promise.all(realStores.map(k=>read(k)));}
 function userState(all){return all.map((v,i)=>clone(v[owner]??(i===2?[]:{})));}
 async function recoverReal(snapshot,apply){const j=await read(realKey);if(j.status!=='pending')return false;
  const all=await realState(),u=userState(all);if(!u.every((v,i)=>equal(v,j.before[i])||equal(v,j.after[i])))throw Error('Journal divergent : intervention manuelle requise');
  const mem=snapshot();if(![mem.counts[owner]||{},mem.lists[owner]||[]].every((v,i)=>equal(v,j.before[i+1])||equal(v,j.after[i+1])))throw Error('Mémoire divergente : intervention manuelle requise');
  for(let i=0;i<3;i++){const fresh=await read(realStores[i]);const v=fresh[owner]??(i===2?[]:{});if(!equal(v,j.before[i])&&!equal(v,j.after[i]))throw Error('Modification concurrente');fresh[owner]=clone(j.before[i]);await verifiedWrite(realStores[i],fresh);}
  const restored=await realState();apply({counts:restored[1],lists:restored[2]});await verifiedWrite(realKey,{...j,status:'rolledback'});return true;
 }
 async function realAdvanced(name,source){if(typeof bridge.historicalCommit!=='function')return notice('Pont V0.14 absent');
  const target=catalog.find(c=>c.id==='evo-'+advancedRecipes[source.id.slice(4)]),id=historicalIds[source.id.slice(4)];if(!target||!id)throw Error('Recette inconnue');
  await image(target);const task=queue.catch(()=>{}).then(()=>bridge.historicalCommit(async(snapshot,apply)=>{
   if(await recoverReal(snapshot,apply))return 'Transaction précédente restaurée. Relance la commande.';
   const all=await realState(),mem=snapshot();if(!equal(mem.counts,all[1])||!equal(mem.lists,all[2]))throw Error('Collections historiques divergentes');
   const before=userState(all),[e,c,l]=before;const n=Number(c[id]||0);if(!Number.isSafeInteger(n)||n<1||!l.map(Number).includes(id))return 'Carte historique #'+id+' manquante ou incohérente.';
   if(Date.now()-Number(e.__evolutionAt||0)<360000)return 'Cooldown actif.';if(Number(e[source.id]||0)<3)return source.name+' : '+Number(e[source.id]||0)+'/3 exemplaires nécessaires.';
   const plan=advancedPlan({evolution:e,historical:c},source,target,id,Date.now()),after=[plan.evolution,plan.historical,n===1?l.filter(x=>Number(x)!==id):clone(l)];
   const j={status:'pending',before,after,at:Date.now(),source:source.id,target:target.id};await verifiedWrite(realKey,j);
   try{for(let i=0;i<3;i++){const fresh=await read(realStores[i]);if(!equal(fresh,all[i])||!equal(snapshot(),mem))throw Error('Modification concurrente');fresh[owner]=clone(after[i]);await verifiedWrite(realStores[i],fresh);}
    const saved=await realState();if(!equal(userState(saved),after)||!equal(snapshot(),mem))throw Error('Vérification finale non conforme');apply({counts:saved[1],lists:saved[2]});await verifiedWrite(realKey,{...j,status:'committed'});
   }catch(err){const current=await read(realKey);if(current.status==='committed'&&current.at===j.at&&equal(current.after,j.after)){const saved=await realState();if(!equal(userState(saved),after))throw Error('Journal validé mais inventaire divergent');apply({counts:saved[1],lists:saved[2]});return null;}await recoverReal(snapshot,apply);throw err;}return null;
  }));queue=task;const result=await task;if(result)return notice(result);return showCommitted(name,target);
 }
 window.addEventListener('onEventReceived',e=>{const d=e.detail||{},m=d.event?.data||d.event||{};if(d.listener!=='message'||String(m.nick||m.username||'').toLowerCase()!==owner)return;const cmd=String(m.text||m.message||'').trim().toLowerCase();if(cmd!=='!evolutionrecuperation')return;bridge.test(async()=>{try{await queue.catch(()=>{});return notice(await bridge.historicalCommit(recoverReal)?'Transaction restaurée':'Aucune transaction en attente');}catch(err){return notice('Récupération non confirmée : '+err.message);}});});
 // V0.16 : séparer le résultat durable de la présentation.
 function showCommitted(name,target){
  try{notice(name+' · Évolution enregistrée : '+target.name);return bridge.show(name,visual(target));}
  catch(err){console.error('[EVO animation après validation]',err);return notice('Évolution enregistrée : '+target.name+' · animation indisponible. Aucun nouveau sacrifice.');}
 }
 // Rejouer uniquement la présentation de la dernière transaction validée.
 window.addEventListener('onEventReceived',e=>{const d=e.detail||{},m=d.event?.data||d.event||{};
  if(d.listener!=='message'||String(m.nick||m.username||'').toLowerCase()!==owner||String(m.text||m.message||'').trim().toLowerCase()!=='!testevolutionconfirmation')return;
  bridge.test(async()=>{try{await load();await queue.catch(()=>{});const j=await read(realKey);if(j.status!=='committed')return notice('Aucune évolution validée à afficher.');const target=catalog.find(c=>c.id===j.target);if(!target)throw Error('Carte introuvable');const all=await realState();if(!equal(userState(all),j.after))return notice('Journal validé, inventaire modifié depuis : aucune écriture.');await image(target);return showCommitted(owner,target);}catch(err){console.error('[EVO confirmation]',err);return notice('Test visuel indisponible : '+err.message);}});
 });
 // Récupération au démarrage : uniquement si un journal pending existe.
 // Le pont refuse les écritures avant chargement des collections historiques.
 async function startupRecovery(attempt=0){try{const j=await read(realKey);if(j.status!=='pending')return;bridge.test(async()=>{try{const task=queue.catch(()=>{}).then(()=>bridge.historicalCommit(recoverReal));queue=task;const restored=await task;return restored?notice('Évolution interrompue : transaction restaurée.'):100;}catch(err){if(attempt<5&&/Widget réel au repos requis/.test(err.message))setTimeout(()=>startupRecovery(attempt+1),5000);else{console.error('[EVO récupération]',err);return notice('Récupération à vérifier : !evolutionrecuperation');}return 100;}});}catch(err){console.error('[EVO journal démarrage]',err);if(attempt<5)setTimeout(()=>startupRecovery(attempt+1),5000);}}
 setTimeout(()=>startupRecovery(),5000);
 // V0.15 : préparation unique, réservée au propriétaire, sans modifier l'historique.
 window.addEventListener('onEventReceived',e=>{
  const d=e.detail||{},m=d.event?.data||d.event||{};
  if(d.listener!=='message'||String(m.nick||m.username||'').toLowerCase()!==owner)return;
  const cmd=String(m.text||m.message||'').trim().toLowerCase();
  if(!['!testevolutionpreparation','!testevolutionreelcheck'].includes(cmd))return;
  bridge.test(async()=>{try{
   await load();const task=queue.catch(()=>{}).then(()=>bridge.historicalCommit(async(snapshot)=>{
    const all=await realState(),mem=snapshot(),[own,counts,lists]=userState(all);
    if(!equal(mem.counts,all[1])||!equal(mem.lists,all[2]))throw Error('Collections historiques divergentes');
    const j=await read(realKey);if(j.status==='pending')throw Error('Transaction en attente : !evolutionrecuperation');
    const id='evo-pikenflore',target='evo-pikendril',n=Number(counts[12]||0);
    if(cmd==='!testevolutionreelcheck')return 'Pikenflore ×'+Number(own[id]||0)+' · Pikendil #12 ×'+n+' · Pikendril ×'+Number(own[target]||0)+' · Journal : '+(j.status||'aucun');
    if(cmd==='!testevolutionpreparation')return 'Préparation désactivée. Aucun ajout.';

   }));queue=task;return notice(await task);
  }catch(err){console.error('[EVO preparation]',err);return notice('PRÉPARATION / CONTRÔLE : '+err.message);}});
 });
 return {async tryDraw(name){if(Math.random()>=.15)return false;let c;try{await load();c=pick();await image(c);}catch(e){console.warn('[EVO] Tirage historique de secours',e);return false;}await grant(name,c);return bridge.show(name,visual(c));}};
};
