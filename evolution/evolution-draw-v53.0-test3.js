/* Evolution 0.36 — tirage et collection indépendante */
window.AubEvolutionDraw = function(bridge){
 const KEY='aubergeEvolutionCollectionsV1';
 let catalog=[], pool=[], loading=null, queue=Promise.resolve();
 const load=()=>loading||(loading=fetch('https://latrentaine31.github.io/tcg-auberge-dev/evolution/cards.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(data=>{const a=data.cards.filter(c=>c.stage===1&&c.rarity==='commune'&&c.obtention.includes('tirage'));if(a.length!==21||new Set(a.map(c=>c.id)).size!==21||a.some(c=>!c.image||!c.name))throw Error('Catalogue invalide');catalog=data.cards;pool=a;return a;}).catch(e=>{loading=null;throw e;}));
 load().catch(e=>console.warn('[EVO]',e));
 const pick=(random=Math.random)=>pool[Math.floor(random()*pool.length)];
 const visual=c=>({...c,number:c.id,stars:1});
 async function read(storageKey=KEY){let v;try{v=await bridge.get(storageKey);}catch(e){if(!bridge.missing(e))throw e;}if(v==null)return {};if(typeof v!=='object'||Array.isArray(v))throw Error('Collection Evolution invalide');return v;}
 function grant(name,c,starter=false){const task=queue.catch(()=>{}).then(async()=>{if((await read(realKey)).status==='pending')throw Error('Transaction en attente');const all=await read(),k=name.toLowerCase();if(!Object.hasOwn(all,k))Object.defineProperty(all,k,{value:{},enumerable:true,writable:true,configurable:true});if(starter&&all[k].__starter)return false;const previous=Number(all[k][c.id]||0);all[k][c.id]=previous+1;if(starter)all[k].__starter=c.id;await bridge.set(KEY,all);const check=await read();if(check[k]?.[c.id]!==previous+1||(starter&&check[k]?.__starter!==c.id))throw Error('Sauvegarde non confirmée');return true;});queue=task;return task;}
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
 const starters={plante:'evo-pikenpousse',feu:'evo-acizillon',eau:'evo-rawendeau'};
 function notice(message,duration=5500){const el=document.createElement('div');el.style.cssText='position:fixed;top:15%;left:50%;transform:translateX(-50%);z-index:99999;background:#101827;color:#fff4d1;border:2px solid #d5ad63;border-radius:12px;padding:20px;text-align:center;font:bold 24px Georgia;pointer-events:none';el.style.whiteSpace="pre-line";el.textContent=message;document.body.append(el);setTimeout(()=>el.remove(),duration);return duration+500;}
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
  if((await read(realKey)).status==='pending')throw Error('Transaction en attente');const all=await read(storageKey),k=name.toLowerCase(),own=Object.hasOwn(all,k)?all[k]:{};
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
   if(!source){const a=catalog.find(c=>c.stage===2&&norm(c.name)===norm(parts[1]||''));if(a&&advancedRecipes[a.id.slice(4)]&&parts.length===2){return await realAdvanced(name,a);}return notice(name+' · !evolution <créature>');}if(parts.length>3)return notice('Syntaxe incorrecte');
   const options=recipes[source.id.slice(4)]||[];
   if(options.length>1&&parts.length!==3)return notice(name+' · !evolution trentachat trentanox / trentasol');
   const dest=parts.length===3?options.find(x=>x===norm(parts[2])):options[0];
   const target=catalog.find(c=>c.id==='evo-'+dest&&c.stage===2);if(!target)return notice(name+' · Évolution inconnue.');
   const error=await evolve(name,source,target);if(error)return notice(name+' · '+error);
   return evolutionScene(name,source,target);
  }catch(err){console.error('[EVO evolution]',err);return notice(name+' · Évolution : opération non confirmée. Vérifie ta collection.');}});
 });

 function evolutionScene(name,source,target){
  const colors={'Feu':'#ff652d','Eau':'#36baff','Plante':'#77e45d','Électrik':'#ffe34c','Spectre':'#a579ff','Dragon':'#e45742','Glace':'#9aeaff','Poison':'#bd55db','Acier':'#aabed2','Sol':'#c6a06a','Roche':'#b59a68','Psy':'#ff76bc','Fée':'#ffc0e8','Ténèbres':'#7965aa','Vol':'#a8d7ff','Combat':'#e89555','Insecte':'#b3d64e','Normal':'#e6d9b7'};
  const major=target.stage===3,color=colors[target.types[0]]||'#e8c77a',accent=major?'#e9c879':color,reveal=major?5400:4000,end=major?12000:9500;
  const root=document.createElement('div');root.style.cssText='position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:99990;overflow:hidden';
  const panel=document.createElement('div');panel.style.cssText='position:relative;width:min(92vw,1000px);height:min(94vh,850px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#fff4d1;text-align:center;font:bold clamp(18px,3vh,32px) Georgia;text-shadow:0 2px 6px black,0 0 12px black';
  const make=(tag,css,text)=>{const e=document.createElement(tag);e.style.cssText=css;if(text)e.textContent=text;return e;};
  const title=make('div','z-index:3;letter-spacing:2px;color:'+accent,major?'L’ASCENSION':'L’ÉVEIL ÉLÉMENTAIRE');
  const sub=make('div','z-index:3;font-size:.65em;letter-spacing:2px', 'STADE '+(major?'II → III':'I → II')+' · '+target.types.join(' / '));
  const stage=make('div','position:relative;width:min(76vw,650px);height:min(65vh,560px);display:grid;place-items:center;isolation:isolate');
  const aura=make('div','position:absolute;inset:-10%;background:radial-gradient(ellipse,'+color+'45 0%,transparent 67%);opacity:0');stage.append(aura);aura.animate([{opacity:0},{opacity:.8,offset:.55},{opacity:.3}],{duration:reveal+2000,fill:'both'});
  for(let i=0;i<(major?3:2);i++){const ringColor=i===1&&major?accent:color;const ring=make('div','position:absolute;width:'+(88-i*13)+'%;aspect-ratio:1;border:'+(i===0?5:3)+'px '+(i===1?'dashed':'solid')+' '+ringColor+';border-radius:50%;box-shadow:0 0 5px #000,0 0 16px '+ringColor+'aa,inset 0 0 10px '+ringColor+'88;opacity:0');for(let j=0;j<12;j++){const rune=make('span','position:absolute;inset:0;text-align:center;padding-top:5px;color:'+ringColor+';font:bold 26px Georgia;text-shadow:0 0 3px #000,0 0 8px '+ringColor+';transform:rotate('+j*30+'deg)',['◇','✦','·'][j%3]);ring.append(rune);}stage.append(ring);ring.animate([{transform:'scale(.65) rotate(0deg)',opacity:0},{transform:'scale(1) rotate(35deg)',opacity:1,offset:.35},{transform:'scale(1.05) rotate('+(i%2?-110:120)+'deg)',opacity:.78}],{duration:end-500,fill:'both'});}
  const cardCss='position:absolute;height:96%;max-width:76%;object-fit:contain;filter:drop-shadow(0 0 12px '+color+'88);z-index:2';
  const before=make('img',cardCss),after=make('img',cardCss+';opacity:0');before.src=source.image;after.src=target.image;stage.append(before,after);
  before.animate([{opacity:0,transform:'scale(.86)'},{opacity:1,transform:'scale(1)',offset:.18},{opacity:1,transform:'scale(1.035)',offset:.77},{opacity:0,transform:'scale(.92)'}],{duration:reveal+350,fill:'both'});
  for(let i=0;i<(major?42:28);i++){const a=i*2.399,r=100+(i%7)*24;const dot=make('i','position:absolute;left:50%;top:50%;width:'+(3+i%4)+'px;height:'+(3+i%4)+'px;background:'+color+';border-radius:'+(target.types[0]==='Glace'?'0':'50%')+';box-shadow:0 0 8px '+color+';z-index:1');stage.append(dot);dot.animate([{opacity:0,transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r}px)`},{opacity:.8,offset:.25},{opacity:.65,transform:`translate(${Math.cos(a)*35}px,${Math.sin(a)*35}px)`,offset:.75},{opacity:0,transform:'translate(0,0)'}],{duration:reveal-500,delay:i*18,fill:'both'});}
  const label=make('div','z-index:3;font-size:1em',source.name);panel.append(title,sub,stage,label);if(typeof window.aubIndividualSeal==='function')window.aubIndividualSeal(panel,name);root.append(panel);document.body.append(root);
  setTimeout(()=>{title.textContent=major?'ASCENSION RÉUSSIE !':'ÉVOLUTION RÉUSSIE !';label.textContent=target.name;after.animate([{opacity:0,transform:'scale(.92)'},{opacity:1,transform:'scale(1.04)',offset:.65},{opacity:1,transform:'scale(1)'}],{duration:1100,fill:'both'});},reveal);
  setTimeout(()=>root.animate([{opacity:1},{opacity:0}],{duration:500,fill:'both'}),end-500);setTimeout(()=>root.remove(),end);return end+400;
 }
 window.addEventListener('onEventReceived',e=>{const d=e.detail||{},m=d.event?.data||d.event||{},name=String(m.nick||m.username||'').trim();if(d.listener!=='message'||name.toLowerCase()!==owner)return;const p=String(m.text||m.message||'').trim().toLowerCase().split(/\s+/);if(!['!testevo2','!testevo3','!testevo'].includes(p[0]))return;bridge.test(async()=>{try{await load();let source,target;if(p[0]==='!testevo3'){source=catalog.find(c=>c.id==='evo-pikenflore');target=catalog.find(c=>c.id==='evo-pikendril');}else if(p[0]==='!testevo2'){source=catalog.find(c=>c.id==='evo-pikenpousse');target=catalog.find(c=>c.id==='evo-pikenflore');}else{for(const c of catalog.filter(c=>c.stage===1)){const t=catalog.find(x=>x.id==='evo-'+(recipes[c.id.slice(4)]||[])[0]&&x.types.some(y=>norm(y)===norm(p[1]||'')));if(t){source=c;target=t;break;}}}if(!source||!target)return notice('Aucune évolution de test pour ce type.');await Promise.all([image(source),image(target)]);return evolutionScene(name,source,target);}catch(err){console.error('[EVO test visuel]',err);return notice('Test visuel indisponible.');}});});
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
 const historicalIds={absintox:10,acizembrase:11,kazelame:16,pikenflore:12,rawendeferlante:23,shockvolt:2};
 const clone=v=>JSON.parse(JSON.stringify(v));
 const canonical=v=>Array.isArray(v)?v.map(canonical):v!==null&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
 const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
 // V0.14 : transaction réelle contrôlée, un seul compte, journal durable.
 const realKey='aubergeEvolutionRealJournalV1', owner='latrentaine31';
 const realStores=[KEY,'revealedCountsByUser','revealedCardsByUser'];
 async function verifiedWrite(key,value){await bridge.set(key,value);for(const delay of [0,350,700,1400,2800]){if(delay)await new Promise(r=>setTimeout(r,delay));if(equal(await bridge.get(key),value))return;}throw Error('Écriture non confirmée : '+key);}
 async function realState(){return Promise.all(realStores.map(k=>read(k)));}
 function userState(all,k){return all.map((v,i)=>clone(Object.hasOwn(v,k)?v[k]:(i===2?[]:{})));}
 async function recoverReal(snapshot,apply){const j=await read(realKey);if(j.status!=='pending')return false;
  const k=j.player||owner;if(!/^[a-z0-9_]{1,25}$/.test(k))throw Error('Journal invalide');
  const all=await realState(),u=userState(all,k);if(!u.every((v,i)=>equal(v,j.before[i])||equal(v,j.after[i])))throw Error('Journal divergent : intervention manuelle requise');
  const mem=snapshot();if(![mem.counts[k]||{},mem.lists[k]||[]].every((v,i)=>equal(v,j.before[i+1])||equal(v,j.after[i+1])))throw Error('Mémoire divergente : intervention manuelle requise');
  for(let i=0;i<3;i++){const fresh=await read(realStores[i]);const v=fresh[k]??(i===2?[]:{});if(!equal(v,j.before[i])&&!equal(v,j.after[i]))throw Error('Modification concurrente');fresh[k]=clone(j.before[i]);await verifiedWrite(realStores[i],fresh);}
  const restored=await realState();apply({counts:restored[1],lists:restored[2]});await verifiedWrite(realKey,{...j,status:'rolledback'});return true;
 }
 async function realAdvanced(name,source){if(typeof bridge.historicalCommit!=='function')return notice('Pont V0.14 absent');
  const k=name.toLowerCase();const target=catalog.find(c=>c.id==='evo-'+advancedRecipes[source.id.slice(4)]),id=historicalIds[source.id.slice(4)];if(!target||!id)throw Error('Recette inconnue');
  await image(target);const task=queue.catch(()=>{}).then(()=>bridge.historicalCommit(async(snapshot,apply)=>{
   if(await recoverReal(snapshot,apply))return 'Transaction précédente restaurée. Relance la commande.';
   const all=await realState(),mem=snapshot();if(!equal(mem.counts,all[1])||!equal(mem.lists,all[2]))throw Error('Collections historiques divergentes');
   const before=userState(all,k),[e,c,l]=before;const n=Number(c[id]||0);if(!Number.isSafeInteger(n)||n<1||!l.map(Number).includes(id))return 'Carte historique #'+id+' manquante ou incohérente.';
   if(Date.now()-Number(e.__evolutionAt||0)<360000)return 'Cooldown actif.';if(Number(e[source.id]||0)<3)return source.name+' : '+Number(e[source.id]||0)+'/3 exemplaires nécessaires.';
   const plan=advancedPlan({evolution:e,historical:c},source,target,id,Date.now()),after=[plan.evolution,plan.historical,n===1?l.filter(x=>Number(x)!==id):clone(l)];
   const j={status:'pending',player:k,before,after,at:Date.now(),source:source.id,target:target.id};await verifiedWrite(realKey,j);
   try{for(let i=0;i<3;i++){const fresh=await read(realStores[i]);if(!equal(fresh,all[i])||!equal(snapshot(),mem))throw Error('Modification concurrente');fresh[k]=clone(after[i]);await verifiedWrite(realStores[i],fresh);}
    const saved=await realState();if(!equal(userState(saved,k),after)||!equal(snapshot(),mem))throw Error('Vérification finale non conforme');apply({counts:saved[1],lists:saved[2]});await verifiedWrite(realKey,{...j,status:'committed'});
   }catch(err){const current=await read(realKey);if(current.status==='committed'&&current.at===j.at&&equal(current.after,j.after)){const saved=await realState();if(!equal(userState(saved,k),after))throw Error('Journal validé mais inventaire divergent');apply({counts:saved[1],lists:saved[2]});return null;}await recoverReal(snapshot,apply);throw err;}return null;
  }));queue=task;const result=await task;if(result)return notice(result);return evolutionScene(name,source,target);
 }
 window.addEventListener('onEventReceived',e=>{const d=e.detail||{},m=d.event?.data||d.event||{};if(d.listener!=='message'||String(m.nick||m.username||'').toLowerCase()!==owner)return;const cmd=String(m.text||m.message||'').trim().toLowerCase();if(cmd!=='!evolutionrecuperation')return;bridge.test(async()=>{try{await queue.catch(()=>{});return notice(await bridge.historicalCommit(recoverReal)?'Transaction restaurée':'Aucune transaction en attente');}catch(err){return notice('Récupération non confirmée : '+err.message);}});});
 // V0.16 : séparer le résultat durable de la présentation.
 function showCommitted(name,target){
  try{notice(name+' · Évolution enregistrée : '+target.name);return bridge.show(name,visual(target));}
  catch(err){console.error('[EVO animation après validation]',err);return notice('Évolution enregistrée : '+target.name+' · animation indisponible. Aucun nouveau sacrifice.');}
 }
 // Récupération au démarrage : uniquement si un journal pending existe.
 // Le pont refuse les écritures avant chargement des collections historiques.
 async function startupRecovery(attempt=0){try{const j=await read(realKey);if(j.status!=='pending')return;bridge.test(async()=>{try{const task=queue.catch(()=>{}).then(()=>bridge.historicalCommit(recoverReal));queue=task;const restored=await task;return restored?notice('Évolution interrompue : transaction restaurée.'):100;}catch(err){if(attempt<5&&/Widget réel au repos requis/.test(err.message))setTimeout(()=>startupRecovery(attempt+1),5000);else{console.error('[EVO récupération]',err);return notice('Récupération à vérifier : !evolutionrecuperation');}return 100;}});}catch(err){console.error('[EVO journal démarrage]',err);if(attempt<5)setTimeout(()=>startupRecovery(attempt+1),5000);}}
 setTimeout(()=>startupRecovery(),5000);
 // V0.18 — table moderne des 18 types, lecture seule.
 const affinities={
 Normal:[[],['Roche','Acier'],['Spectre']],
 Feu:[['Plante','Glace','Insecte','Acier'],['Feu','Eau','Roche','Dragon'],[]],
 Eau:[['Feu','Sol','Roche'],['Eau','Plante','Dragon'],[]],
 'Électrik':[['Eau','Vol'],['Électrik','Plante','Dragon'],['Sol']],
 Plante:[['Eau','Sol','Roche'],['Feu','Plante','Poison','Vol','Insecte','Dragon','Acier'],[]],
 Glace:[['Plante','Sol','Vol','Dragon'],['Feu','Eau','Glace','Acier'],[]],
 Combat:[['Normal','Glace','Roche','Ténèbres','Acier'],['Poison','Vol','Psy','Insecte','Fée'],['Spectre']],
 Poison:[['Plante','Fée'],['Poison','Sol','Roche','Spectre'],['Acier']],
 Sol:[['Feu','Électrik','Poison','Roche','Acier'],['Plante','Insecte'],['Vol']],
 Vol:[['Plante','Combat','Insecte'],['Électrik','Roche','Acier'],[]],
 Psy:[['Combat','Poison'],['Psy','Acier'],['Ténèbres']],
 Insecte:[['Plante','Psy','Ténèbres'],['Feu','Combat','Poison','Vol','Spectre','Acier','Fée'],[]],
 Roche:[['Feu','Glace','Vol','Insecte'],['Combat','Sol','Acier'],[]],
 Spectre:[['Psy','Spectre'],['Ténèbres'],['Normal']],
 Dragon:[['Dragon'],['Acier'],['Fée']],
 'Ténèbres':[['Psy','Spectre'],['Combat','Ténèbres','Fée'],[]],
 Acier:[['Glace','Roche','Fée'],['Feu','Eau','Électrik','Acier'],[]],
 'Fée':[['Combat','Dragon','Ténèbres'],['Feu','Poison','Acier'],[]]
 };
 function affinity(attack,defenders){if(!Object.hasOwn(affinities,attack)||!Array.isArray(defenders)||defenders.length<1||defenders.length>2||new Set(defenders).size!==defenders.length||defenders.some(t=>!Object.hasOwn(affinities,t)))throw Error('Types invalides');const [strong,weak,immune]=affinities[attack];return defenders.reduce((v,t)=>v*(immune.includes(t)?0:strong.includes(t)?2:weak.includes(t)?.5:1),1);}
 const affinityCases=[['Feu',['Plante'],2],['Eau',['Eau'],.5],['Normal',['Feu'],1],['Électrik',['Sol'],0],['Glace',['Plante','Dragon'],4],['Feu',['Eau','Dragon'],.25],['Feu',['Plante','Dragon'],1],['Dragon',['Dragon','Fée'],0]];

 // V0.19 — calcul pur, sans écriture de collection.
 function combatStats(c){if(!c||!['att','defense','mana'].every(k=>Number.isSafeInteger(c[k])&&c[k]>0)||!Array.isArray(c.types)||!c.types.length||c.types.length>2||new Set(c.types).size!==c.types.length||c.types.some(t=>!Object.hasOwn(affinities,t)))throw Error('Statistiques de combat invalides');return {hp:c.defense*5,manaCost:c.mana};}
 function combatDamage(a,b,mana=0){const s=combatStats(a);combatStats(b);if(!Number.isSafeInteger(mana)||mana<0||mana>=s.manaCost)throw Error('Mana invalide');let type=a.types[0],multiplier=affinity(type,b.types);for(const t of a.types.slice(1)){const v=affinity(t,b.types);if(v>multiplier){type=t;multiplier=v;}}const special=mana+1>=s.manaCost;return {type,multiplier,special,damage:a.att*multiplier*(special?1.5:1),mana:special?0:mana+1};}
 function damageTests(){const c=id=>{const x=catalog.find(c=>c.id==='evo-'+id);if(!x)throw Error('Carte absente : '+id);return x;};const a=c('acizillon'),p=c('pikenpousse');const mock=(types,att=4,mana=2)=>({types,att,mana,defense:3});const fire=mock(['Feu']),plant=mock(['Plante']);const tests=[['PV Pikenpousse',combatStats(p).hp,15],['Acizillon spécial',combatDamage(a,p).damage,9],['Pikenpousse spécial',combatDamage(p,a).damage,1.5],['Attaque normale',combatDamage(fire,plant).damage,8],['Mana après attaque',combatDamage(fire,plant).mana,1],['Attaque spéciale',combatDamage(fire,plant,1).damage,12],['Mana après spécial',combatDamage(fire,plant,1).mana,0],['Meilleur type',combatDamage(mock(['Feu','Vol']),mock(['Combat'])).type,'Vol'],['Immunité',combatDamage(mock(['Électrik']),mock(['Sol'])).damage,0],['Double faiblesse',combatDamage(mock(['Glace']),mock(['Plante','Dragon'])).damage,16],['Double résistance',combatDamage(fire,mock(['Eau','Dragon'])).damage,1]];return tests;}

 // V0.20 — duel pur, un tour = une attaque, sans accès aux sauvegardes.
 function duel(a,b,random=Math.random){
  const cards=[a,b], hp=cards.map(c=>combatStats(c).hp), mana=[0,0], log=[];
  let actor=random()<.5?0:1, winner=null;
  const first=actor;
  for(let turn=1;turn<=50;turn++){
   const other=1-actor, hit=combatDamage(cards[actor],cards[other],mana[actor]);
   mana[actor]=hit.mana;hp[other]=Math.max(0,hp[other]-hit.damage);
   log.push({turn,actor,...hit,hp:hp.slice(),manaAfter:mana.slice()});
   if(hp[other]===0){winner=actor;break;}actor=other;
  }
  return {first,winner,hp,mana,log};
 }
 function duelTests(){
  const c=id=>{const x=catalog.find(c=>c.id==='evo-'+id);if(!x)throw Error('Carte absente : '+id);return x;};
  const pairs=[['acizillon','pikenpousse'],['rawendeau','acizillon'],['pikendril','rawendral'],['kazestorm','kazestorm']];
  const results=pairs.map(([a,b])=>{const cards=[c(a),c(b)],r=duel(...cards,()=>0);return {cards,r};});
  const mock=types=>({types,att:4,defense:3,mana:2});
  const tie=duel(mock(['Normal']),mock(['Spectre']),()=>0);
  const mirror=duel(c('kazestorm'),c('kazestorm'),()=>.9);
  const tests=[results[0].r.winner===0,results[1].r.winner===0,results[2].r.winner!==null,results[3].r.winner===0,mirror.winner===1,tie.winner===null&&tie.log.length===50&&tie.hp.every(x=>x===15),results.every(({r})=>r.log.every((x,i)=>x.actor===(r.first+i)%2&&x.hp.every(h=>h>=0))),results.every(({r})=>r.winner===null||r.hp[1-r.winner]===0)];
  return {results,tests};
 }


 // V0.24 — simulation 3 contre 3, aucune écriture.
 function teamCombat(teams,random=Math.random,carry=null){
  if(!Array.isArray(teams)||teams.length!==2||teams.some(t=>!Array.isArray(t))||![3,6].includes(teams[0].length)||teams[1].length!==teams[0].length)throw Error('Deux équipes de même taille (3 ou 6) requises');
  const state=teams.map(t=>t.map(c=>({hp:combatStats(c).hp,mana:0}))), active=[0,0],log=[];
  if(carry!==null){if(!Array.isArray(carry)||carry.length!==teams[0].length)throw Error('État invalide');state[0]=carry.map((x,i)=>{const max=combatStats(teams[0][i]);if(!Number.isFinite(x.hp)||x.hp<0||x.hp>max.hp||!Number.isInteger(x.mana)||x.mana<0||x.mana>=max.manaCost)throw Error('État invalide');return {...x};});active[0]=state[0].findIndex(x=>x.hp>0);if(active[0]<0)return {first:null,winner:1,reason:'ko',state,active,log};}
  let actor=random()<.5?0:1,winner=null,round=0,reason='limit';
  const first=actor;
  while(round<50){
   const other=1-actor,a=state[actor][active[actor]],b=state[other][active[other]],hit=combatDamage(teams[actor][active[actor]],teams[other][active[other]],a.mana);
   a.mana=hit.mana;b.hp=Math.max(0,b.hp-hit.damage);round++;
   log.push({actor,active:active.slice(),...hit,state:state.map(t=>t.map(x=>({...x})))});
   if(b.hp===0){active[other]++;while(active[other]<state[other].length&&state[other][active[other]].hp===0)active[other]++;round=0;if(active[other]===teams[other].length){winner=actor;reason='ko';break;}}
   actor=other;
  }
  return {first,winner,reason,state,active,log};
 }
 function teamTests(){
  const mock=(types,att=4,defense=3,mana=2)=>({types,att,defense,mana});
  const strong=mock(['Feu'],20,20,2),weak=mock(['Plante'],1,1,2),fill=c=>[c,c,c];
  const r=teamCombat([fill(strong),fill(weak)],()=>0),rev=teamCombat([fill(weak),fill(strong)],()=>.9);
  const n=mock(['Normal']),g=mock(['Spectre']),tie=teamCombat([fill(n),fill(g)],()=>0);
  const carry=teamCombat([fill(mock(['Feu'],4,20,3)),fill(mock(['Plante'],1,2,2))],()=>0);
  const ko=carry.log.findIndex(x=>x.state[1][0].hp===0),before=carry.log[ko],after=carry.log[ko+1];
  let invalid=false;try{teamCombat([[n],fill(g)]);}catch(e){invalid=true;}
  const tests=[['Victoire A',r.winner===0],['Victoire B',rev.winner===1],['Trois KO',r.state[1].every(x=>x.hp===0)],['Ordre',r.log.map(x=>x.active[1]).join(',')==='0,1,1,2,2'],['PV conservés',!!after&&after.state[0][0].hp===before.state[0][0].hp-after.damage],['Mana conservé',!!after&&after.state[0][0].mana===before.state[0][0].mana&&before.state[0][0].mana>0],['Nouvelle créature',!!after&&before.state[1][1].hp===10&&before.state[1][1].mana===0&&after.active[1]===1],['Égalité',tie.winner===null&&tie.log.length===50],['Équipe invalide',invalid],['Alternance',carry.log.every((x,i)=>x.actor===(carry.first+i)%2)]];
  return tests;
 }

 // V0.21 — scène indépendante, médias du combat historique, aucune écriture.
 function animateDuel(cards,r){
  const root=document.createElement('div');root.style.cssText='position:fixed;inset:0;z-index:99999;pointer-events:none;display:grid;place-items:center;font:bold 24px Georgia;color:#fff4d1';
  const panel=document.createElement('div');panel.style.cssText='position:relative;width:min(90vw,900px);text-align:center';root.append(panel);
  const video=document.createElement('video');video.muted=true;video.playsInline=true;video.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:.32;pointer-events:none';panel.append(video);
  const content=document.createElement('div');content.style.cssText='position:relative;z-index:1';panel.append(content);
  const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;justify-content:center;gap:clamp(24px,8vw,130px)';content.append(row);
  const sides=cards.map(c=>{const box=document.createElement('div');box.style.cssText='position:relative;width:min(25vw,280px,29vh);min-width:0';const img=document.createElement('img');img.src=c.image;img.style.cssText='width:100%;height:auto;max-height:42vh;object-fit:contain;filter:drop-shadow(0 5px 8px #000);display:block';box.append(img);const track=document.createElement('div');track.style.cssText='height:9px;background:#111b;border:1px solid #fff9;border-radius:6px;overflow:hidden;margin:6px 0';const fill=document.createElement('div');fill.style.cssText='height:100%;transition:width .45s;background:#36b967';track.append(fill);box.append(track);row.append(box);const ko=document.createElement('div');ko.textContent='K.O.';ko.style.cssText='display:none;position:absolute;top:38%;left:0;right:0;font:bold clamp(28px,5vh,60px) Arial;color:#ff6666;text-shadow:0 3px 8px black;transform:rotate(-12deg)';box.append(ko);return {img,fill,ko};});
  const status=document.createElement('div');status.style.cssText='height:1.5em;margin-top:8px;font-size:clamp(18px,2.8vh,30px);text-shadow:0 2px 4px black,0 0 8px black';content.append(status);
  function update(hp){sides.forEach((s,i)=>{const ratio=Math.max(0,Math.min(1,hp[i]/combatStats(cards[i]).hp));s.fill.style.width=(100*ratio)+'%';s.fill.style.background=ratio<=.3?'#e34c4c':ratio<=.6?'#e5ad36':'#36b967';});}
  const timers=[];const later=(fn,ms)=>timers.push(setTimeout(fn,ms));let audio;function media(src,loop=false){video.src=src;video.loop=loop;video.play().catch(()=>{});}
  update(r.initial||cards.map(c=>combatStats(c).hp),[0,0]);status.textContent='';document.body.append(root);
  r.log.forEach((hit,i)=>later(()=>{const a=hit.actor,b=1-a;status.textContent='';const distance=a===0?65:-65;sides[a].img.animate([{transform:'translateX(0)'},{transform:'translateX('+distance+'px) scale(1.05)'},{transform:'translateX(0)'}],{duration:650});sides[b].img.animate([{filter:'brightness(1)'},{filter:'brightness(2)'},{filter:'brightness(1)'}],{duration:500});media('https://cdn.streamelements.com/uploads/01k6d7gc06x60kss6tk5efmcyw.webm');try{if(audio)audio.pause();audio=new Audio('https://cdn.streamelements.com/uploads/01kg4y1vg6n6hq9dtbwbgsvdem.ogg');audio.volume=.5;audio.play().catch(()=>{});}catch(e){}update(hit.hp,hit.manaAfter);},1000+i*1500));
  const finish=1000+r.log.length*1500;later(()=>{status.textContent=r.winner===null?'ÉGALITÉ':'VICTOIRE — '+cards[r.winner].name;if(r.winner!==null){const loser=sides[1-r.winner],winner=sides[r.winner];loser.img.style.filter='grayscale(.85) brightness(.65)';loser.ko.style.display='block';winner.img.style.filter='drop-shadow(0 0 18px #f6cf65)';winner.img.animate([{transform:'scale(1)'},{transform:'scale(1.06)'},{transform:'scale(1)'}],{duration:900,iterations:2});status.style.cssText+=';color:#ffe19a;font-size:clamp(20px,3.5vh,38px)';media('https://cdn.streamelements.com/uploads/01k6d7gb42c6z0ghv08nqxng4s.webm',true);}},finish);later(()=>{timers.forEach(clearTimeout);video.pause();if(audio)audio.pause();root.remove();},finish+3500);return finish+4000;
 }

 // V0.25 — arène I, test administrateur uniquement, sans écriture.
 const arenas=[{"name": "Sanctuaire Sylvestre", "required": "evo-pikenpousse", "opponents": ["evo-pikenpousse", "evo-chuilune", "evo-sylvarion"], "badge": "sylvestre", "champion": "evo-sylvarion"}, {"name": "Arène II", "required": "evo-matpismeuh", "opponents": ["evo-mikatitan", "evo-arlequimetal", "evo-granithor"], "badge": "tellurique", "champion": "evo-granithor"}, {"name": "Royaume des Marées", "required": "evo-rawendeferlante", "opponents": ["evo-rawendeferlante", "evo-rawendeau", "evo-nereissa"], "badge": "oceanique", "champion": "evo-nereissa"}, {"name": "Bastion du Tonnerre", "required": "evo-welthunder", "opponents": ["evo-shockvolt", "evo-welthunder", "evo-voltharion"], "badge": "foudre", "champion": "evo-voltharion"}, {"name": "Forge Infernale", "required": "evo-acizferno", "opponents": ["evo-acizferno", "evo-kazelame", "evo-ignarok"], "badge": "infernal", "champion": "evo-ignarok"}, {"name": "Crypte des Âmes", "required": "evo-deadphantome", "opponents": ["evo-askorbeau", "evo-deadpoussin", "evo-morthelia"], "badge": "funebre", "champion": "evo-morthelia"}, {"name": "Forteresse Éternelle", "required": "evo-rawendral", "opponents": ["evo-arlequimetal", "evo-darkoblizzard", "evo-cryosthal"], "badge": "polaire", "champion": "evo-cryosthal"}, {"name": "Temple des Dragons", "required": "evo-pikendril", "opponents": ["evo-acizillon", "evo-pikenpousse", "evo-drakhael"], "badge": "draconique", "champion": "evo-drakhael"}]; const arenaOne=arenas[0];
 function arenaPlan(names,own,arena=arenaOne){
  if(names.length!==3)return {error:'Choisis trois créatures.'};
  const cards=names.map(n=>catalog.find(c=>norm(c.name)===norm(n)));
  if(cards.some(c=>!c))return {error:'Créature inconnue.'};
  if(new Set(cards.map(c=>c.id)).size!==3)return {error:'Trois créatures différentes requises.'};
  if(!cards.some(c=>c.id===arena.required))return {error:catalog.find(c=>c.id===arena.required).name+' obligatoire.'};
  if(cards.some(c=>!Object.hasOwn(own,c.id)||Number(own[c.id])<1))return {error:'Créature non possédée.'};
  const opponents=arena.opponents.map(id=>catalog.find(c=>c.id===id));
  if(opponents.some(c=>!c))throw Error('Catalogue arène incomplet');
  const adjusted=opponents.map(c=>c.id===arena.champion&&c.id==='evo-morthelia'?{...c,att:15,defense:13}:c.id===arena.champion&&c.id==='evo-drakhael'?{...c,att:20,defense:18}:c);
  return {cards,opponents:adjusted};
 }
 function arenaTests(){
  const names=['Pikenpousse','Acizillon','Welspark'],own={'evo-pikenpousse':1,'evo-acizillon':1,'evo-welspark':1};
  const p=arenaPlan(names,own),r=teamCombat([p.cards,p.opponents],()=>0);
  return [['Équipe valide',!p.error],['Ordre conservé',p.cards.map(c=>c.name).join('|')===names.join('|')],['Adversaires',p.opponents.map(c=>c.id).join('|')===arenaOne.opponents.join('|')],['Créature imposée',!!arenaPlan(['Acizillon','Welspark','Chuilune'],own).error],['Possession',!!arenaPlan(names,{}).error],['Doublon',!!arenaPlan(['Pikenpousse','Pikenpousse','Welspark'],own).error],['Taille',!!arenaPlan(names.slice(0,2),own).error],['Inconnue',!!arenaPlan(['Pikenpousse','xyz','Welspark'],own).error],['Simulation',r.log.length>0&&[0,1,null].includes(r.winner)]];
 }

 // V0.26 — récompense et progression atomiques dans la collection Evolution.
 const arenaDelay=1800000;
 function arenaReward(own,won,now,num=1){
  const arena=arenas[num-1];if(!arena)return {error:'Arène inconnue.'};
  if(num>1&&!own.__arenas?.[String(num-1)])return {error:'Arène verrouillée.'};
  if(own.__arenas?.[String(num)])return {error:'Arène déjà remportée.'};
  const left=arenaDelay-(now-Number(own.__arenaAt||0));
  if(left>0)return {error:'Prochaine tentative dans '+Math.ceil(left/60000)+' min.'};
  const next=clone(own);next.__arenaAt=now;
  if(won){const n=Number(next[arena.champion]||0);if(!Number.isSafeInteger(n)||n<0)throw Error('Quantité invalide');next[arena.champion]=n+1;next.__arenas={...next.__arenas,[String(num)]:{champion:arena.champion,badge:arena.badge,at:now}};next.__arenaUnlocked=num+1;}
  return {next};
 }
 function arenaSave(name,names,development=true,num=1){const task=queue.catch(()=>{}).then(async()=>{
  if((await read(realKey)).status==='pending')throw Error('Transaction en attente');
  const all=await read(),k=name.toLowerCase(),own=Object.hasOwn(all,k)?all[k]:{},now=Date.now();
  const check=arenaReward(own,false,now,num);if(check.error)return check;
  const p=arenaPlan(names,own,arenas[num-1]);if(p.error)return p;
  const r=teamCombat([p.cards,p.opponents]);const won=r.winner===0;
  const change=arenaReward(own,won,now,num);Object.defineProperty(all,k,{value:change.next,enumerable:true,writable:true,configurable:true});
  const first=recordFirst(all,name,won,now,development,num);
  try{await verifiedWrite(KEY,all);}catch(err){const saved=await read();if(!equal(saved[k],change.next)||(first&&!equal(saved.__arenaFirst,all.__arenaFirst)))throw err;}
  return {num,won,attacks:r.log.length,draw:r.winner===null,first,teams:[p.cards,p.opponents],combat:r};
 });queue=task;return task;}
 function arenaRewardTests(){const t=2000000,a=arenaReward({},true,t).next,b=arenaReward({},false,t).next;
  return [['Carte',a['evo-sylvarion']===1],['Badge',a.__arenas['1'].badge==='sylvestre'],['Déblocage',a.__arenaUnlocked===2],['Victoire unique',!!arenaReward(a,true,t+arenaDelay).error],['Défaite sans carte',!b['evo-sylvarion']],['Défaite sans badge',!b.__arenas],['Délai',!!arenaReward(b,true,t+1).error],['Expiration',!!arenaReward(b,true,t+arenaDelay).next],['Inventaire conservé',arenaReward({'evo-pikenpousse':3},true,t).next['evo-pikenpousse']===3]];
 }


 function recordFirst(all,name,won,now,development,num=1){
  if(!won||development||all.__arenaFirst?.[String(num)])return false;
  all.__arenaFirst={...all.__arenaFirst,[String(num)]:{player:name,at:now,champion:arenas[num-1].champion}};return true;
 }
 function arenaPrize(name,num=1){
  const arena=arenas[num-1],c=catalog.find(c=>c.id===arena.champion);
  const root=document.createElement('div');root.style.cssText='position:fixed;inset:0;display:grid;place-items:center;z-index:99999;pointer-events:none;color:#fff4d1;font:bold 24px Georgia;text-shadow:0 2px 5px black';
  const box=document.createElement('div');box.style.cssText='text-align:center';root.append(box);
  const title=document.createElement('div');title.textContent='Victoire contre '+c.name;box.append(title);window.aubIndividualSeal(box,name);
  const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;justify-content:center;gap:24px;margin:12px';box.append(row);
  for(const [src,h] of [[c.image,'29vh'],['https://latrentaine31.github.io/tcg-auberge-dev/evolution/images/badges/'+arena.badge+'.webp','17vh']]){const img=document.createElement('img');img.src=src;img.style.cssText='height:'+h+';max-width:28vw;object-fit:contain;filter:drop-shadow(0 3px 8px black)';row.append(img);}
  const label=document.createElement('div');label.textContent=c.name+' + Badge '+arena.badge;box.append(label);document.body.append(root);setTimeout(()=>root.remove(),7000);return 7500;
 }
 function arenaReplay(name,teams,r,num=1){
  // Reuse the V23 duel renderer, grouped by the active pair; retain actual HP on entry.
  const groups=[];for(const hit of r.log){const key=hit.active.join(',');let g=groups[groups.length-1];if(!g||g.key!==key){g={key,active:hit.active.slice(),log:[]};groups.push(g);}g.log.push(hit);}
  let offset=0;const previous=teams.map(t=>t.map(c=>({hp:combatStats(c).hp,mana:0})));
  for(const g of groups){const cards=g.active.map((n,i)=>teams[i][n]);const initial=g.active.map((n,i)=>previous[i][n].hp);const log=g.log.map(h=>({...h,hp:g.active.map((n,i)=>h.state[i][n].hp)}));const last=log[log.length-1];const winner=last.hp[0]===0?1:last.hp[1]===0?0:null;const segment={log,winner,initial};setTimeout(()=>animateDuel(cards,segment),offset);offset+=1000+log.length*1500+4000;for(let i=0;i<2;i++)for(let j=0;j<3;j++)previous[i][j]={...last.state[i][j]};}
  setTimeout(()=>arenaPrize(name,num),offset);return offset+7500;
 }
 function arenaNotification(name,r){if(r.error)return notice(name+' · '+r.error,3000);if(!r.won)return notice(name+' · '+(r.draw?'Égalité':'Défaite')+' contre '+catalog.find(c=>c.id===arenas[(r.num||1)-1].champion).name,3000);return r.first?arenaReplay(name,r.teams,r.combat,r.num):arenaPrize(name,r.num);}

 function allArenaTests(){const tests=[],now=2000000;let own={};for(let i=1;i<=8;i++){const a=arenas[i-1],required=catalog.find(c=>c.id===a.required),others=catalog.filter(c=>c.stage===1&&c.id!==a.required).slice(0,2),cards=[required,...others],inventory=Object.fromEntries(cards.map(c=>[c.id,1]));const p=arenaPlan(cards.map(c=>c.name),inventory,a);const r=teamCombat([p.cards,p.opponents],()=>0);const change=arenaReward(own,true,now+i*arenaDelay,i);tests.push([a.name,!p.error&&r.log.length>0&&change.next?.__arenas?.[String(i)]?.champion===a.champion&&change.next.__arenaUnlocked===i+1]);own=change.next;}tests.push(['Accès verrouillé',!!arenaReward({},true,now,2).error],['Récompense unique',!!arenaReward(own,true,now+20*arenaDelay,1).error]);return tests;}
 function notificationTests(){const a={},b={};return [['Développement exclu',!recordFirst(a,'dev',true,1,true)&&!a.__arenaFirst],['Défaite exclue',!recordFirst(a,'a',false,2,false)],['Première victoire',recordFirst(a,'a',true,3,false)],['Pseudo et date',a.__arenaFirst['1'].player==='a'&&a.__arenaFirst['1'].at===3],['Victoire suivante',!recordFirst(a,'b',true,4,false)&&a.__arenaFirst['1'].player==='a'],['Historique indépendant',recordFirst(b,'b',true,4,false)]];}

 // V0.31 — six contre six, test privé sans sauvegarde.
 function leagueTeamTests(){
  const mock=(types,att=4,defense=3,mana=2)=>({types,att,defense,mana});
  const fill=c=>Array.from({length:6},()=>({...c}));
  const strong=mock(['Feu'],20,20,2),weak=mock(['Plante'],1,1,2);
  const a=teamCombat([fill(strong),fill(weak)],()=>0),b=teamCombat([fill(weak),fill(strong)],()=>.9);
  const tie=teamCombat([fill(mock(['Normal'])),fill(mock(['Spectre']))],()=>0);
  const carry=teamCombat([fill(mock(['Feu'],4,20,3)),fill(mock(['Plante'],1,2,2))],()=>0);
  const i=carry.log.findIndex(h=>h.state[1][0].hp===0),x=carry.log[i],y=carry.log[i+1];
  let invalid=false;try{teamCombat([fill(strong),fill(weak).slice(0,3)]);}catch(e){invalid=true;}
  return [a.winner===0,b.winner===1,a.state[1].every(c=>c.hp===0),a.active[1]===6,a.log.filter(h=>h.actor===0).map(h=>h.active[1]).join(',')==='0,1,2,3,4,5',!!y&&y.state[0][0].hp===x.state[0][0].hp-y.damage&&y.state[0][0].mana===x.state[0][0].mana,!!y&&x.state[1][1].hp===10&&x.state[1][1].mana===0,tie.winner===null&&tie.log.length===50,invalid,teamTests().every(t=>t[1])];
 }
 window.addEventListener('onEventReceived',e=>{
  const d=e.detail||{},m=d.event?.data||d.event||{};if(d.listener!=='message'||String(m.nick||m.username||'').trim().toLowerCase()!==owner||String(m.text||m.message||'').trim().toLowerCase()!=='!testevolutionligue')return;
  bridge.test(async()=>{const t=leagueTeamTests();return notice('MOTEUR LIGUE · 6 contre 6\n'+t.filter(Boolean).length+'/'+t.length,5000);});
 });

 // V0.32 — simulation pure de cinq combats, sans sauvegarde.
 function leagueHeal(cards,state){return state.map((x,i)=>({...x,hp:x.hp===0?0:x.hp+(combatStats(cards[i]).hp-x.hp)/2}));}
 function leagueRun(cards,opponents,random=Math.random){
  if(cards.length!==6||opponents.length!==5||opponents.some(t=>t.length!==6))throw Error('Ligue invalide');
  let carry=null;const rounds=[];
  for(const enemy of opponents){const r=teamCombat([cards,enemy],random,carry);rounds.push(r);if(r.winner!==0)return {won:false,rounds};carry=leagueHeal(cards,r.state[0]);}
  return {won:true,rounds};
 }
 function leagueChainTests(){
  const mock=(types,att,defense,mana=2)=>({types,att,defense,mana}),fill=c=>Array.from({length:6},()=>({...c}));
  const strong=fill(mock(['Feu'],20,20)),weak=fill(mock(['Plante'],1,1)),normal=fill(mock(['Normal'],4,3)),ghost=fill(mock(['Spectre'],4,3));
  const state=strong.map((c,i)=>({hp:i===0?0:i===1?40:100,mana:1})),healed=leagueHeal(strong,state);
  const win=leagueRun(strong,Array(5).fill(weak),()=>0),loss=leagueRun(weak,Array(5).fill(strong),()=>0),tie=leagueRun(normal,Array(5).fill(ghost),()=>0);
  const carry=teamCombat([strong,weak],()=>0,healed);
  return [healed[0].hp===0,healed[1].hp===70,healed[2].hp===100,healed[1].mana===1,state[1].hp===40,win.won&&win.rounds.length===5,!loss.won&&loss.rounds.length===1,!tie.won&&tie.rounds.length===1,carry.log[0].active[0]===1&&carry.state[0][0].hp===0,teamTests().every(t=>t[1])];
 }
 window.addEventListener('onEventReceived',e=>{const d=e.detail||{},m=d.event?.data||d.event||{};if(d.listener!=='message'||String(m.nick||m.username||'').trim().toLowerCase()!==owner||String(m.text||m.message||'').trim().toLowerCase()!=='!testevolutionchaine')return;bridge.test(async()=>{const t=leagueChainTests();return notice('LIGUE · ENCHAÎNEMENT\n'+t.filter(Boolean).length+'/'+t.length,5000);});});


 // V0.33 — équipes réelles, simulation privée sans écriture.
 const leagueIds=[["evo-chuiastral", "evo-pandarabica", "evo-laoidelia", "evo-sylvarion", "evo-nereissa", "evo-morthelia"], ["evo-wilidunk", "evo-matpismeuh", "evo-welthunder", "evo-kazestorm", "evo-voltharion", "evo-ignarok"], ["evo-askorbeau", "evo-deadphantome", "evo-absintenebre", "evo-nereissa", "evo-morthelia", "evo-drakhael"], ["evo-pikendril", "evo-laoidelia", "evo-kazestorm", "evo-rawendral", "evo-cryosthal", "evo-drakhael"], ["evo-nereissa", "evo-voltharion", "evo-morthelia", "evo-cryosthal", "evo-drakhael", "evo-absinte-absolue"]];
 function leagueOpponents(){return leagueIds.map(t=>t.map(id=>{const c=catalog.find(x=>x.id===id);if(!c)throw Error('Carte Ligue absente : '+id);return {...c,att:Math.max(1,Math.round(c.att*0.45)),defense:Math.max(1,Math.round(c.defense*0.45))};}));}
 function leagueRosterTests(){const t=leagueOpponents(),before=JSON.stringify(catalog);const player=t[4];const r=leagueRun(player,t,()=>0);return [...t.map(a=>a.length===6&&new Set(a.map(c=>c.id)).size===6&&a.every(c=>c.image&&c.types.length)),t[2].some(c=>c.types.includes('Poison')),t[4][5].id==='evo-absinte-absolue',r.rounds.length>=1&&r.rounds.length<=5,r.won=== (r.rounds.length===5&&r.rounds.every(x=>x.winner===0)),JSON.stringify(catalog)===before];}
 window.addEventListener('onEventReceived',e=>{const d=e.detail||{},m=d.event?.data||d.event||{};if(d.listener!=='message'||String(m.nick||m.username||'').trim().toLowerCase()!==owner||String(m.text||m.message||'').trim().toLowerCase()!=='!testevolutionconseil')return;bridge.test(async()=>{try{await load();const t=leagueRosterTests();return notice('LIGUE · CONSEIL\n'+t.filter(Boolean).length+'/'+t.length,5000);}catch(err){console.error('[EVO Ligue]',err);return notice('LIGUE · Test impossible',5000);}});});

 function leagueBalanceTests(){const before=JSON.stringify(catalog),teams=leagueOpponents();const pairs=teams.flat().map(c=>[c,catalog.find(x=>x.id===c.id)]);return [teams.length===5,teams.every(t=>t.length===6),pairs.every(([c,o])=>c!==o),pairs.every(([c,o])=>c.att===Math.max(1,Math.round(o.att*.45))),pairs.every(([c,o])=>c.defense===Math.max(1,Math.round(o.defense*.45))),pairs.every(([c,o])=>c.mana===o.mana),pairs.every(([c,o])=>JSON.stringify(c.types)===JSON.stringify(o.types)),pairs.every(([c])=>combatStats(c).hp===c.defense*5),teams[4][5].id==='evo-absinte-absolue',JSON.stringify(catalog)===before];}
 window.addEventListener('onEventReceived',e=>{const d=e.detail||{},m=d.event?.data||d.event||{};if(d.listener!=='message'||String(m.nick||m.username||'').trim().toLowerCase()!==owner||String(m.text||m.message||'').trim().toLowerCase()!=='!testevolutionequilibrage')return;bridge.test(async()=>{try{await load();const t=leagueBalanceTests();return notice('LIGUE · ÉQUILIBRAGE\n'+t.filter(Boolean).length+'/'+t.length,5000);}catch(err){console.error('[EVO Ligue]',err);return notice('LIGUE · Test impossible',5000);}});});

 // V0.35 — Ligue : progression atomique, commande publique désactivée.
 const leagueDelay=43200000, leaguePrizeId='evo-absinte-absolue';
 function leagueEligibility(own,now){
  if(own.__league?.won)return 'Ligue déjà remportée.';
  if(!arenas.every((a,i)=>own.__arenas?.[String(i+1)]?.badge===a.badge))return 'Les huit badges sont nécessaires.';
  if(own.__leagueAt&&now-Number(own.__leagueAt)<leagueDelay)return 'Prochaine tentative dans '+Math.ceil((leagueDelay-now+Number(own.__leagueAt))/60000)+' min.';
  return null;
 }
 function leaguePlan(names,own){
  if(names.length!==6)return {error:'Six créatures nécessaires.'};
  const cards=names.map(n=>catalog.find(c=>norm(c.name)===norm(n)||norm(c.id.slice(4))===norm(n)));
  if(cards.some(c=>!c||c.id===leaguePrizeId))return {error:'Créature non admissible.'};
  if(new Set(cards.map(c=>c.id)).size!==6)return {error:'Six créatures différentes nécessaires.'};
  if(cards.some(c=>!Number.isSafeInteger(own[c.id])||own[c.id]<1))return {error:'Créature non possédée.'};
  return {cards};
 }
 function leagueReward(own,won,now){
  const error=leagueEligibility(own,now);if(error)return {error};
  const next=clone(own);next.__leagueAt=now;
  if(won){next[leaguePrizeId]=1;next.__league={won:true,at:now,insignia:'insigne-evolution-absolue',title:'Maître de l’Évolution'};}
  return {next};
 }
 function leagueRecord(all,name,won,now,development){if(!won||development||all.__leagueFirst)return false;all.__leagueFirst={player:name,at:now};return true;}
 function leagueSave(name,names){const task=queue.catch(()=>{}).then(async()=>{
  if((await read(realKey)).status==='pending')throw Error('Transaction en attente');
  await load();const all=await read(),k=name.toLowerCase(),own=Object.hasOwn(all,k)?all[k]:{},now=Date.now();
  const error=leagueEligibility(own,now);if(error)return {error};const plan=leaguePlan(names,own);if(plan.error)return plan;
  const result=leagueRun(plan.cards,leagueOpponents());const change=leagueReward(own,result.won,now);
  Object.defineProperty(all,k,{value:change.next,enumerable:true,writable:true,configurable:true});
  const first=leagueRecord(all,name,result.won,now,false);
  await verifiedWrite(KEY,all);return {...result,first};
 });queue=task;return task;}
 async function leagueRewardTests(){
  const now=100000000,own={__arenas:Object.fromEntries(arenas.map((a,i)=>[String(i+1),{badge:a.badge}]))};
  const cards=catalog.filter(c=>c.stage===1).slice(0,6);cards.forEach(c=>own[c.id]=1);const names=cards.map(c=>c.name);
  const win=leagueReward(own,true,now).next,loss=leagueReward(own,false,now).next,all={};
  const first=leagueRecord(all,'alpha',true,now,false),second=leagueRecord(all,'beta',true,now,false);
  const key='aubergeEvolutionLeagueTestV35';const fixture={winner:win,loser:loss,__leagueFirst:all.__leagueFirst};await verifiedWrite(key,fixture);const saved=await read(key);
  return [!!leagueEligibility({},now),!leagueEligibility(own,now),!leaguePlan(names,own).error,!!leaguePlan(names.slice(1),own).error,!!leaguePlan(Array(6).fill(names[0]),own).error,!!leaguePlan(names,{ }).error,!!leagueEligibility(loss,now+leagueDelay-1),!leagueEligibility(loss,now+leagueDelay),!loss[leaguePrizeId]&&!loss.__league,win[leaguePrizeId]===1&&win.__league.won&&!!win.__league.insignia&&!!win.__league.title,!!leagueEligibility(win,now+leagueDelay),first&&!second&&all.__leagueFirst.player==='alpha'&&!leagueRecord({},'test',true,now,true),cards.every(c=>win[c.id]===1)&&!own[leaguePrizeId],equal(saved,fixture)];
 }
 window.addEventListener('onEventReceived',e=>{const d=e.detail||{},m=d.event?.data||d.event||{};if(d.listener!=='message'||String(m.nick||m.username||'').trim().toLowerCase()!==owner||String(m.text||m.message||'').trim().toLowerCase()!=='!testevolutionliguerecompense')return;bridge.test(async()=>{try{await load();const t=await leagueRewardTests();return notice('LIGUE · RÉCOMPENSES\n'+t.filter(Boolean).length+'/'+t.length,5000);}catch(err){console.error('[EVO Ligue]',err);return notice('LIGUE · Sauvegarde test non confirmée',5000);}});});

 // V0.36 — Ligue publique, notifications compactes, couronnement spécial sur autorisation.
 const leagueNames=['Astrélys','Varkhan','Nyxaris','Aetherion','Absinte, l’Absolue'];
 const leaguePending=new Set();
 function leaguePrize(name,special=false){
  const c=catalog.find(c=>c.id===leaguePrizeId),root=document.createElement('div');
  root.style.cssText='position:fixed;inset:0;display:grid;place-items:center;z-index:99999;pointer-events:none;color:#fff4d1;font:bold 28px Georgia;text-shadow:0 2px 6px black';
  const box=document.createElement('div');box.style.cssText='text-align:center';root.append(box);
  const title=document.createElement('div');title.textContent=(special?'Premier couronnement · ':'')+'Maître de l’Évolution';box.append(title);window.aubIndividualSeal(box,name);
  const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;justify-content:center;gap:24px;margin:12px';box.append(row);
  for(const [src,h] of [[c.image,'35vh'],['https://latrentaine31.github.io/tcg-auberge-dev/evolution/images/recompenses/insigne-evolution-absolue.webp','22vh']]){const img=document.createElement('img');img.src=src;img.style.cssText='height:'+h+';max-width:32vw;object-fit:contain;filter:drop-shadow(0 3px 8px black)';row.append(img);}
  document.body.append(root);const duration=special?20000:15000;setTimeout(()=>root.remove(),duration);return duration+500;
 }
 function leagueScenes(name,r){
  if(r.error)return notice(name+' · '+r.error,3000);
  let offset=5500;notice(name+' · Entrée dans la Ligue',5000);
  r.rounds.forEach((round,i)=>{if(round.winner===0&&i<4){setTimeout(()=>notice(name+' · '+leagueNames[i]+' vaincu',3000),offset);offset+=3500;}else if(round.winner!==0){setTimeout(()=>notice(name+' · Échec contre '+leagueNames[i],3000),offset);offset+=3500;}});
  if(r.won){setTimeout(()=>leaguePrize(name),offset);offset+=15500;}return offset;
 }
 window.addEventListener('onEventReceived',e=>{
  const d=e.detail||{},m=d.event?.data||d.event||{};if(d.listener!=='message')return;
  const p=String(m.text||m.message||'').trim().split(/\s+/),cmd=p[0].toLowerCase(),name=String(m.nick||m.username||'').trim(),k=name.toLowerCase();
  if(cmd==='!couronnement'&&k===owner){bridge.test(async()=>{try{await load();const first=(await read()).__leagueFirst;if(!first)return notice('Aucun premier vainqueur enregistré.',3000);return leaguePrize(first.player,true);}catch(err){console.error(err);return notice('Couronnement indisponible.',3000);}});return;}
  if(cmd!=='!ligue'||! /^[a-z0-9_]{1,25}$/i.test(name)||['testuser','testuser1','testuser2','nickname','opponent123'].includes(k)||leaguePending.has(k))return;
  leaguePending.add(k);bridge.test(async()=>{try{if(p.length!==7)return notice(name+' · Six créatures nécessaires.',3000);return leagueScenes(name,await leagueSave(name,p.slice(1)));}catch(err){console.error('[EVO Ligue publique]',err);return notice(name+' · Résultat non confirmé. Vérifie ta progression.',3000);}finally{leaguePending.delete(k);}});
 });

 // V0.30 — public, une demande en attente par joueur.
 const arenaPending=new Set();
 window.addEventListener('onEventReceived',e=>{
  const d=e.detail||{},m=d.event?.data||d.event||{};if(d.listener!=='message')return;
  const p=String(m.text||m.message||'').trim().split(/\s+/);if(p[0].toLowerCase()!=='!arene')return;
  const name=String(m.nick||m.username||'').trim(),k=name.toLowerCase();if(!/^[a-z0-9_]{1,25}$/i.test(name)||['testuser','testuser1','testuser2','nickname','opponent123'].includes(k)||arenaPending.has(k))return;
  arenaPending.add(k);
  bridge.test(async()=>{try{if(p.length!==5||! /^[1-8]$/.test(p[1]))return notice(name+' · !arene numéro créature1 créature2 créature3',3000);await load();const r=await arenaSave(name,p.slice(2),false,Number(p[1]));return arenaNotification(name,r);}catch(err){console.error('[EVO arène publique]',err);return notice(name+' · Résultat non confirmé. Vérifie ta progression.',3000);}finally{arenaPending.delete(k);}});
 });

 window.addEventListener('onEventReceived',e=>{const d=e.detail||{},msg=d.event?.data||d.event||{};if(d.listener!=='message'||String(msg.nick||msg.username||'').trim().toLowerCase()!==owner||String(msg.text||msg.message||'').trim().toLowerCase()!=='!exportevolution')return;bridge.test(async()=>{try{const all=await queue.catch(()=>{}).then(()=>read());const players=Object.fromEntries(Object.entries(all).filter(([k,v])=>!k.startsWith('__')&&v&&typeof v==='object'));const data={updated:new Date().toISOString(),players,arenaFirst:all.__arenaFirst||{},leagueFirst:all.__leagueFirst||null,pvp:all.__pvp||{}};const json=JSON.stringify(data,null,2);console.log('[EXPORT EVOLUTION]',json);const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='collections.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);return notice('Export Évolution prêt',3000);}catch(err){console.error(err);return notice('Export Évolution impossible',3000);}});});

 const pvpCard=n=>catalog.find(c=>c.publicNumber==='E'+String(Number(String(n).replace(/^e/i,''))).padStart(3,'0'));
 async function pvpOwn(name,n){await load();await queue.catch(()=>{});const c=pvpCard(n),all=await read();return c&&Number(all[name.toLowerCase()]?.[c.id])>0?{...c,number:c.publicNumber,evolution:true}:null;}
 function pvpCommit(a,b,ca,cb){const task=queue.catch(()=>{}).then(async()=>{if((await read(realKey)).status==='pending')throw Error('Transaction en attente');const all=await read(),ka=a.toLowerCase(),kb=b.toLowerCase(),oa=all[ka],ob=all[kb];if(!oa||!ob||!Number.isSafeInteger(oa[ca.id])||oa[ca.id]<1||!Number.isSafeInteger(ob[cb.id])||ob[cb.id]<1)throw Error('Créature indisponible');const now=Date.now();if([oa,ob].some(o=>now-Number(o.__pvpAt||0)<180000))throw Error('Délai de duel actif');const r=duel(ca,cb);const rank=all.__pvp||(all.__pvp={});for(const [i,k,o] of [[0,ka,oa],[1,kb,ob]]){const row=rank[k]||(rank[k]={wins:0,losses:0,draws:0});row[r.winner===null?'draws':r.winner===i?'wins':'losses']++;o.__pvpAt=now;}if(r.winner!==null){const loser=r.winner===0?ob:oa,winner=r.winner===0?oa:ob,id=r.winner===0?cb.id:ca.id;const n=Number(winner[id]||0);if(!Number.isSafeInteger(n)||n<0)throw Error('Quantité invalide');if(--loser[id]===0)delete loser[id];winner[id]=n+1;}await verifiedWrite(KEY,all);return r;});queue=task;return task;}
 async function pvpRanking(){await queue.catch(()=>{});return (await read()).__pvp||{};}
 // V46 : échanges ordinaires, un exemplaire de chaque côté, consentement du destinataire.
 const evoOffers=new Map(),validPlayer=k=>/^[a-z0-9_]{1,25}$/.test(k)&&!['testuser','testuser1','testuser2','nickname','opponent123','__proto__','constructor','prototype'].includes(k);
 const ordinary=c=>c&&[1,2,3].includes(c.stage)&&['commune','rare','épique'].includes(c.rarity);
 const quantity=(all,k,c)=>{const n=all[k]?.[c.id]??0;if(!Number.isSafeInteger(n)||n<0)throw Error('Quantité invalide');return n;};
 function evoTradeCommit(o){const task=queue.catch(()=>{}).then(async()=>{
  if(!bridge.tradeReady()||Date.now()>o.until||(await read(realKey)).status==='pending')throw Error('Échange indisponible ou expiré');
  const all=await read();if(quantity(all,o.a,o.left)<1||quantity(all,o.b,o.right)<1)throw Error('Créature indisponible');
  for(const [k,g,w] of [[o.a,o.left,o.right],[o.b,o.right,o.left]]){const n=quantity(all,k,w);if(n>=Number.MAX_SAFE_INTEGER)throw Error('Quantité maximale');if(--all[k][g.id]===0)delete all[k][g.id];all[k][w.id]=n+1;}
  await verifiedWrite(KEY,all);
 });queue=task;return task;}
 window.addEventListener('onEventReceived',async e=>{const d=e.detail||{},m=d.event?.data||d.event||{},name=String(m.nick||m.username||'').trim(),k=name.toLowerCase(),p=String(m.text||m.message||'').trim().split(/\s+/),cmd=p[0].toLowerCase();
 if(d.listener!=='message'||!validPlayer(k)||!['!evoechange','!evoechangeok','!evoechangepasok'].includes(cmd))return;
 try{if(!bridge.tradeReady())return notice('Échange Évolution indisponible');
 for(const [key,o] of evoOffers)if(Date.now()>o.until)evoOffers.delete(key);
 if(cmd==='!evoechange'){
 const b=String(p[1]||'').replace(/^@/,'').toLowerCase();if(p.length!==4||!validPlayer(b)||b===k)return notice('!evoechange @joueur E012 E027');
 await load();await queue.catch(()=>{});const left=pvpCard(p[2]),right=pvpCard(p[3]);if(!ordinary(left)||!ordinary(right)||left.id===right.id)return notice('Deux créatures ordinaires différentes requises');
 const all=await read();if(quantity(all,k,left)<1||quantity(all,b,right)<1)return notice('Créature indisponible');
 if([...evoOffers.values()].some(o=>[o.a,o.b].some(x=>x===k||x===b)))return notice('Un échange est déjà en attente');
 const o={a:k,b,left,right,fromName:name,toName:b,until:Date.now()+60000};evoOffers.set(b,o);setTimeout(()=>{if(evoOffers.get(b)===o)evoOffers.delete(b);},60000);
 return notice(name+' propose '+left.name+' contre '+right.name+' à '+b+' · !evoechangeOK / !evoechangePASOK',8000);
 }
 if(p.length!==1)return;const o=evoOffers.get(k);if(!o)return notice('Aucun échange en attente');evoOffers.delete(k);if(cmd==='!evoechangepasok')return notice('Échange refusé');
 await evoTradeCommit(o);bridge.tradeVisual({...o,evoLeft:{...o.left,number:o.left.publicNumber},evoRight:{...o.right,number:o.right.publicNumber}});
 }catch(err){console.error('[EVO TRADE]',err);notice('Échange non confirmé : '+err.message);}});
  // V3.47 — forêt, inventaire dans la collection Evolution, achats journalisés.
 const forestLots=[{label:'PokeBerges',qty:5,cost:10,tier:1,chance:.3,color:'#b7473e'},{label:'MasterBerges',qty:3,cost:5,tier:2,chance:.6,color:'#426bc3'},{label:'UltraBerge',qty:1,cost:2,tier:3,chance:.9,color:'#9855bc'}];
 const forestShops=new Map(),forestQueued=new Set(),forestPanels=new Map();
 function forestStock(e){const a=e.__forestStock??[0,0,0];if(!Array.isArray(a)||a.length!==3||a.some(n=>!Number.isSafeInteger(n)||n<0))throw Error('Sac invalide');return a.slice();}
 function forestPlan(c,l,tier,cost){const next=clone(c);for(let i=0;i<cost;i++){const ids=Object.keys(next).filter(id=>/^\d+$/.test(id)&&Number.isSafeInteger(next[id])&&next[id]>1&&l.map(Number).includes(Number(id))&&bridge.forestTier(Number(id))===tier).sort((a,b)=>next[b]-next[a]||Number(a)-Number(b));if(!ids.length)throw Error('Doublons du TCG classique insuffisants');next[ids[0]]--;}return next;}
 function forestTask(fn){const task=queue.catch(()=>{}).then(async()=>{if(!bridge.tradeReady()||(await read(realKey)).status==='pending')throw Error('Widget indisponible ou transaction en attente');return fn();});queue=task;return task;}
 function forestBuy(k,i){return forestTask(()=>bridge.historicalCommit(async(snapshot,apply)=>{const all=await realState(),mem=snapshot();if(!equal(mem.counts,all[1])||!equal(mem.lists,all[2]))throw Error('Collections historiques divergentes');const before=userState(all,k),[e,c,l]=clone(before),lot=forestLots[i],stock=forestStock(e);const next=forestPlan(c,l,lot.tier,lot.cost);stock[i]+=lot.qty;if(!Number.isSafeInteger(stock[i]))throw Error('Sac plein');e.__forestStock=stock;const after=[e,next,l],j={status:'pending',player:k,before,after,at:Date.now(),source:'forest-shop',target:lot.label};await verifiedWrite(realKey,j);try{for(let n=0;n<3;n++){const fresh=await read(realStores[n]);if(!equal(fresh,all[n])||!equal(snapshot(),mem))throw Error('Modification concurrente');if(!equal(before[n],after[n])){fresh[k]=clone(after[n]);await verifiedWrite(realStores[n],fresh);}}const saved=await realState();if(!equal(userState(saved,k),after)||!equal(snapshot(),mem))throw Error('Vérification finale non conforme');apply({counts:saved[1],lists:saved[2]});await verifiedWrite(realKey,{...j,status:'committed'});}catch(err){const current=await read(realKey);if(current.status==='committed'&&current.at===j.at&&equal(current.after,j.after)){const saved=await realState();if(!equal(userState(saved,k),after))throw Error('Journal validé mais inventaire divergent');apply({counts:saved[1],lists:saved[2]});return stock;}await recoverReal(snapshot,apply);throw err;}return stock;}));}
 function forestPick(rng=Math.random){const x=rng(),rarity=x<.65?'commune':x<.90?'rare':'épique';const eligible=catalog.filter(c=>ordinary(c)&&c.rarity===rarity&&c.obtention.every(o=>['tirage','starter','evolution'].includes(o)));if(!eligible.length)throw Error('Rencontre indisponible');return eligible[Math.floor(rng()*eligible.length)];}
 const villainName="vAmEorE l'abruti",villainImage='https://latrentaine31.github.io/tcg-auberge-dev/evolution/vameore.webp';
 const villainQuotes=["Je suis littéralement imbattable.","T'es pas prêt, j'ai regardé un tuto hier.","Mes créatures sont stade I par choix stratégique.","Je pourrais être maître de la Ligue si je voulais.","J'ai jamais perdu, sauf quand j'ai perdu.","Gneugneugneu j'ai gagné les joutes"];
 function villainPick(){const a=catalog.filter(c=>ordinary(c)&&c.stage===1);if(!a.length)throw Error('Adversaire indisponible');return a[Math.floor(Math.random()*a.length)];}
 function villainFight(k,query){return forestTask(async()=>{await load();const all=await read(),e=all[k],p=e?.__forestEncounter;if(!p?.villain||Date.now()>=p.until)throw Error('Aucun défi actif');const a=catalog.find(c=>ordinary(c)&&(norm(c.name)===norm(query)||norm(c.publicNumber)===norm(query))),b=catalog.find(c=>c.id===p.id&&ordinary(c)&&c.stage===1);if(!a||!b||quantity(all,k,a)<1)throw Error('Créature indisponible');await Promise.all([image(a),image(b)]);if(Date.now()>=p.until)throw Error('Défi expiré');const r=duel(a,b),stock=forestStock(e);if(r.winner===0){const n=quantity(all,k,b);if(n>=Number.MAX_SAFE_INTEGER||stock[1]>Number.MAX_SAFE_INTEGER-2)throw Error('Inventaire plein');e[b.id]=n+1;stock[1]+=2;e.__forestStock=stock;}else if(r.winner===1){if(--e[a.id]===0)delete e[a.id];}delete e.__forestEncounter;await verifiedWrite(KEY,all);return {a,b,r};});}
 function villainResult(k,name,{a,b,r}){const p=forestPanels.get(k);if(!p){bridge.test(()=>notice(name+' · '+(r.winner===0?'Victoire : '+b.name+' + 2 MasterBerges':r.winner===1?'Défaite : '+a.name+' perdue':'Égalité')));return;}p.stop();p.clock.style.display='none';p.row.replaceChildren();p.h.textContent='DUEL';const cards=document.createElement('div');cards.style.cssText='display:flex;justify-content:center;align-items:center;gap:24px';for(const c of [a,b]){const img=document.createElement('img');img.src=c.image;img.style.cssText='height:min(32vh,270px);max-width:42%;object-fit:contain';cards.append(img);}p.row.append(cards);p.row.style.display='block';const imgs=cards.querySelectorAll('img');const steps=r.log.slice(0,8);steps.forEach((hit,i)=>setTimeout(()=>{if(!p.panel.isConnected)return;imgs[hit.actor].animate([{transform:'translateX(0)'},{transform:'translateX('+(hit.actor===0?35:-35)+'px)'},{transform:'translateX(0)'}],{duration:350});imgs[1-hit.actor].animate([{filter:'brightness(1)'},{filter:'brightness(2)'},{filter:'brightness(1)'}],{duration:350});},i*420));setTimeout(()=>{p.h.textContent=r.winner===0?'VICTOIRE !':r.winner===1?'DÉFAITE':'ÉGALITÉ';const msg=document.createElement('div');msg.textContent=r.winner===0?b.name+' + 2 MasterBerges — « De toute façon, j’avais pas ma vraie équipe. »':r.winner===1?a.name+' perdue':'Aucune carte perdue';p.row.append(msg);setTimeout(p.close,4500);},steps.length*420+300);}
 function forestOpen(k){return forestTask(async()=>{await load();const all=await read(),e=Object.hasOwn(all,k)?all[k]:{},now=Date.now();if(now-Number(e.__forestAt||0)<1800000)throw Error('Forêt : '+Math.ceil((1800000-now+Number(e.__forestAt||0))/60000)+' min restantes');const villain=Math.random()<.05,c=villain?villainPick():forestPick();await image(c);if(villain)await image({image:villainImage});const previous=Number.isSafeInteger(e.__forestVisits)&&e.__forestVisits>=0?e.__forestVisits:forestLegacyVisits(k,e);if(previous>=Number.MAX_SAFE_INTEGER)throw Error("Compteur maximal");e.__forestVisits=previous+1;e.__forestAt=Date.now();e.__forestEncounter={id:c.id,until:e.__forestAt+60000,villain};all[k]=e;await verifiedWrite(KEY,all);return {c,stock:forestStock(e),until:e.__forestEncounter.until,villain};});}
 function forestCapture(k,i){return forestTask(async()=>{const all=await read(),e=all[k],p=e?.__forestEncounter;if(!p||Date.now()>=p.until)throw Error('Aucune rencontre active');if(p.villain)throw Error('Utilise !mangetesmorts [créature]');const c=catalog.find(c=>c.id===p.id);if(!ordinary(c))throw Error('Créature invalide');const stock=forestStock(e);if(!stock[i])throw Error('Berge indisponible');stock[i]--;e.__forestStock=stock;delete e.__forestEncounter;const win=Math.random()<forestLots[i].chance;if(win){const n=quantity(all,k,c);if(n>=Number.MAX_SAFE_INTEGER)throw Error('Quantité maximale');e[c.id]=n+1;}await verifiedWrite(KEY,all);return {c,stock,win,i};});}
 function forestScene(k,name,title,stock,c,until,shop=false,villain=false){
 const root=document.createElement('div');root.style.cssText='position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:99990;overflow:hidden';
 const panel=document.createElement('div');panel.style.cssText='position:relative;isolation:isolate;width:min(900px,88vw);box-sizing:border-box;padding:12px 30px;text-align:center;color:#fff3d2;font: bold 22px Georgia;text-shadow:0 2px 4px #071c13,0 0 5px #071c13';root.append(panel);
 const art=document.createElement('div');art.style.cssText='position:absolute;inset:0;z-index:-1;pointer-events:none';
 art.innerHTML=`<svg viewBox="0 0 640 440" preserveAspectRatio="none" width="100%" height="100%"><defs><radialGradient id="forestGlow"><stop stop-color="#b5ef85" stop-opacity=".45"/><stop offset="1" stop-color="#8ae58a" stop-opacity="0"/></radialGradient><linearGradient id="forestGrass" x2="0" y2="1"><stop stop-color="#8fcb75"/><stop offset="1" stop-color="#316b48"/></linearGradient><g id="forestTree"><path d="M-8 0L-5 -100 8 -100 9 0Z" fill="#795640"/><path d="M0 -165L-53 -83 -28 -83 -66 -37 66 -37 28 -83 53 -83Z" fill="#397f54"/><path d="M0 -165L-53 -83 0 -99 53 -83Z" fill="#73b477"/><path d="M0 -99L-66 -37 0 -55 66 -37Z" fill="#519b64"/></g><g id="forestMush"><rect x="-4" y="-2" width="8" height="18" rx="3" fill="#f3d9b1"/><path d="M-18 0Q-16 -23 0 -23Q16 -23 18 0Z" fill="#d6858c"/><circle cx="-6" cy="-12" r="3" fill="#ffe4c7"/><circle cx="7" cy="-6" r="3" fill="#ffe4c7"/></g></defs><ellipse cx="320" cy="200" rx="290" ry="185" fill="url(#forestGlow)"/><path d="M30 285Q100 248 180 265Q320 235 470 265Q550 250 610 285L585 310Q320 350 55 310Z" fill="url(#forestGrass)"/><path d="M300 260Q365 275 310 290Q280 305 371 320L278 324Q218 305 278 287Q313 272 300 260" fill="#d9c89b"/><g opacity=".8"><use href="#forestTree" transform="translate(145 282) scale(.8)"/><use href="#forestTree" transform="translate(493 282) scale(.85)"/><use href="#forestTree" transform="translate(210 270) scale(.65)"/><use href="#forestTree" transform="translate(430 270) scale(.65)"/></g><g class="forestSway"><use href="#forestTree" transform="translate(76 300) scale(1.15)"/><use href="#forestTree" transform="translate(564 300) scale(1.15)"/></g><use href="#forestMush" transform="translate(145 304) scale(.8)"/><use href="#forestMush" transform="translate(169 312) scale(.5)"/><use href="#forestMush" transform="translate(478 304)"/><use href="#forestMush" transform="translate(507 312) scale(.6)"/></svg>`;panel.append(art);
 const add=(tag,t,parent=panel)=>{const n=document.createElement(tag);n.textContent=t;parent.append(n);return n;};
 const sign=add('div','');sign.style.cssText='position:relative;width:min(620px,90%);margin:0 auto 8px;padding:12px 30px 6px;box-sizing:border-box;isolation:isolate';
 const wood=add('div','',sign);wood.style.cssText='position:absolute;inset:5px 0 12px;z-index:-1;border:3px solid #bc8945;border-radius:20px 20px 12px 12px;background:repeating-linear-gradient(3deg,#ffffff08 0 2px,transparent 3px 13px),linear-gradient(#80502b,#382016 48%,#60391f);box-shadow:inset 0 0 0 2px #3a2416,0 4px 8px #0009';
 const ornament=add('div','',sign);ornament.style.cssText='position:absolute;inset:-10px -12px 0;pointer-events:none;z-index:-1';ornament.innerHTML=`<svg viewBox="0 0 620 110" width="100%" height="100%" preserveAspectRatio="none"><g fill="#54813b" stroke="#b4b96a" stroke-width="1.5"><path d="M45 24Q4 -1 9 23Q23 39 45 24M45 24Q18 3 35 0Q55 3 45 24M575 24Q616 -1 611 23Q597 39 575 24M575 24Q602 3 585 0Q565 3 575 24"/></g><g stroke="#d5a35b" stroke-width="3" fill="#372315"><path d="M20 30V53M600 30V53"/><path d="M8 57L20 48 32 57 29 85 11 85Z M588 57L600 48 612 57 609 85 591 85Z"/></g><g fill="#ffd477"><rect x="14" y="60" width="12" height="20" rx="3"/><rect x="594" y="60" width="12" height="20" rx="3"/></g></svg>`;ornament.animate([{filter:'drop-shadow(0 0 2px #f7bd55)'},{filter:'drop-shadow(0 0 7px #f7bd55)'}],{duration:1600,iterations:Infinity,direction:'alternate'});
 const crest=add('div','',sign);crest.style.cssText='width:32px;height:32px;margin:-20px auto 2px;border:2px solid #e4b968;border-radius:50%;background:#392419;box-shadow:0 2px 5px #0008';crest.innerHTML='<svg viewBox="0 0 32 32" width="100%" height="100%" fill="#f5d28a"><ellipse cx="16" cy="21" rx="8" ry="6"/><ellipse cx="7" cy="12" rx="3" ry="4"/><ellipse cx="13" cy="8" rx="3" ry="4"/><ellipse cx="20" cy="8" rx="3" ry="4"/><ellipse cx="26" cy="12" rx="3" ry="4"/></svg>';
 add('div',shop?'L’Échoppe des PokeBerges':'La Forêt de l’Auberge',sign).style.cssText='color:#ffe3a2;font-size:clamp(18px,2.7vw,32px);line-height:1.15;text-shadow:0 2px 3px #241308';const h=add('h1',shop?'Choisissez votre lot':title,sign);h.style.cssText='display:table;max-width:100%;margin:5px auto 0;padding:4px 18px;background:linear-gradient(#ffe2a0,#c99853);border:2px solid #815023;border-radius:6px;color:#392315;text-shadow:none;font-size:clamp(15px,2vw,24px);line-height:1.15';
 if(villain){const portrait=document.createElement('img');portrait.src=villainImage;portrait.style.cssText='height:min(30vh,250px);max-width:45%;object-fit:contain;filter:drop-shadow(0 0 12px #d6ad66)';panel.append(portrait);portrait.animate([{opacity:0,transform:'translateX(-70px) rotate(-8deg)'},{opacity:1,transform:'translateX(0) rotate(0)'}],{duration:850,fill:'both'});}if(c){const img=document.createElement('img');img.src=c.image;img.style.cssText='height:min(38vh,330px);max-width:90%;object-fit:contain;filter:drop-shadow(0 0 14px #9dc969)';if(villain)img.style.height='min(26vh,220px)';panel.append(img);add('div',c.name+' · '+c.rarity);if(villain){add('div',villainName).style.color='#ffe2a0';add('div','« '+villainQuotes[Math.floor(Math.random()*villainQuotes.length)]+' »');}}else{const spacer=add('div','');spacer.style.height='min(20vh,170px)';}const [player,...notes]=name.split(' · ');window.aubIndividualSeal(panel,player);if(notes.length)add('div',notes.join(' · ')).style.color='#e2f5c5';
 const row=add('div','');row.style.cssText='display:flex;gap:12px;justify-content:center;margin:10px 0';if(villain){row.style.display='block';add('div','!mangetesmorts [créature]',row);add('div','Victoire : créature adverse + 2 MasterBerges · Défaite : perte de votre créature',row).style.fontSize='18px';}else forestLots.forEach((b,i)=>{const cell=add('div','',row);cell.style.cssText='flex:1;min-width:0;border:1px solid #c3ad72;border-radius:12px;padding:8px 3px;background:#102b22df;font-size:clamp(13px,1.8vw,21px)';const orb=add('div','',cell);orb.style.cssText=`position:relative;width:min(82px,10vh);aspect-ratio:1;margin:4px auto 8px;border-radius:50%;border:2px solid #d6bd80;background:radial-gradient(ellipse at 30% 20%,#ffffff88,transparent 35%),linear-gradient(${b.color} 44%,#18201c 45%,#18201c 55%,#ded7be 56%);box-shadow:inset -6px -6px 12px #0005,0 0 14px ${b.color}`;const center=add('div','',orb);center.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:30%;aspect-ratio:1;border-radius:50%;background:#e6c77e;border:4px solid #263b32';orb.animate([{transform:'translateY(0)'},{transform:'translateY(-5px)'}],{duration:1400+i*150,iterations:Infinity,direction:'alternate',easing:'ease-in-out'});add('div',(shop?b.qty+' × ':'')+b.label,cell);add('div',Math.round(b.chance*100)+' % · Stock : '+stock[i],cell);if(shop)add('div',b.cost+' '+['communes','rares','épiques'][i]+' classiques',cell);add('div',(shop?'!achat ':'!capture ')+(i+1),cell).style.color='#ffe2a0';});
 const clock=add('div','');clock.style.cssText='font-size:20px';const track=add('div','');track.style.cssText='width:65%;height:8px;margin:6px auto;border:1px solid #d6bd80;border-radius:8px;background:#102b22';const bar=add('div','',track);bar.style.cssText='height:100%;border-radius:8px;background:#d6bd80;transition:width .25s linear';document.body.append(root);panel.animate([{opacity:0,transform:'scale(.85)'},{opacity:1,transform:'scale(1)'}],{duration:900,fill:'both'});for(let i=0;i<22;i++){const dot=add('i','',art);dot.style.cssText=`position:absolute;left:${10+Math.random()*80}%;top:${12+Math.random()*60}%;width:4px;height:4px;background:#d8f6a0;border-radius:50%;box-shadow:0 0 10px #c5ff87`;dot.animate([{opacity:.2,transform:'translateY(0)'},{opacity:1,transform:'translateY(-25px)'}],{duration:2500+i*70,iterations:Infinity,direction:'alternate'});}const sway=art.querySelector('.forestSway');sway.style.transformOrigin='50% 70%';sway.animate([{transform:'rotate(-.7deg)'},{transform:'rotate(.7deg)'}],{duration:4000,iterations:Infinity,direction:'alternate',easing:'ease-in-out'});
 const duration=Math.max(1,until-Date.now());return new Promise(resolve=>{let interval;const close=()=>{clearInterval(interval);root.remove();if(forestPanels.get(k)?.close===close)forestPanels.delete(k);resolve(100);};forestPanels.set(k,{close,h,panel,row,clock,stop:()=>{clearInterval(interval);track.style.display='none';},test:name.endsWith(' · TEST')});const tick=()=>{const ms=Math.max(0,until-Date.now());clock.textContent=Math.ceil(ms/1000)+' secondes restantes';bar.style.width=Math.min(100,ms/duration*100)+'%';if(!ms)close();};interval=setInterval(tick,250);tick();});}
 function forestResult(k,name,r){const p=forestPanels.get(k);if(!p){bridge.test(()=>notice(name+' · '+(r.win?'Capture réussie : '+r.c.name:'La créature s’est échappée')));return;}p.stop();p.row.style.display='none';p.clock.style.display='none';p.h.textContent='Tentative de capture…';p.panel.animate([{transform:'rotate(-1deg)'},{transform:'rotate(1deg)'}],{duration:180,iterations:8,direction:'alternate'});setTimeout(()=>{p.h.textContent=r.win?'✦ CAPTURE RÉUSSIE ✦':'LA CRÉATURE S’EST ÉCHAPPÉE';setTimeout(p.close,3500);},1500);}
 window.addEventListener('onEventReceived',async ev=>{const d=ev.detail||{},m=d.event?.data||d.event||{},name=String(m.nick||m.username||'').trim(),k=name.toLowerCase(),parts=String(m.text||m.message||'').trim().toLowerCase().split(/\s+/),cmd=parts[0];if(d.listener!=='message'||!validPlayer(k)||!['!forêt','!foret','!pokeberges','!achat','!capture','!sac','!testforet','!testechoppe','!testvameore','!mangetesmorts'].includes(cmd))return;const test=cmd.startsWith('!test');if(test&&k!==owner)return;if(!test&&!bridge.tradeReady())return;try{if(cmd==='!mangetesmorts'){if(forestPanels.get(k)?.test)return;if(parts.length<2)return;const r=await villainFight(k,parts.slice(1).join(' '));villainResult(k,name,r);return;}if(cmd==='!achat'||cmd==='!capture'){if(forestPanels.get(k)?.test)return;if(parts.length!==2||!/^[123]$/.test(parts[1]))return;const i=Number(parts[1])-1;if(cmd==='!achat'){const offer=forestShops.get(k);if(!offer||offer<Date.now())throw Error('Ouvre !pokeberges');forestShops.delete(k);try{const stock=await forestBuy(k,i);forestPanels.get(k)?.close();bridge.test(()=>notice(name+' · +'+forestLots[i].qty+' '+forestLots[i].label+' · Sac : '+stock.join(' / ')));}catch(e){if(offer>Date.now())forestShops.set(k,offer);throw e;}}else{const r=await forestCapture(k,i);forestResult(k,name,r);}return;}if(parts.length!==1)return;if(cmd==='!sac'){await queue.catch(()=>{});const stock=forestStock((await read())[k]||{});bridge.test(()=>notice(name+' · Sac : '+stock.map((n,i)=>n+' '+forestLots[i].label).join(' · ')));return;}if(forestQueued.has(k)||forestPanels.has(k))return;forestQueued.add(k);bridge.test(async()=>{try{if(test){await load();if(cmd==='!testvameore')return await forestScene(k,name+' · TEST','Rencontre indésirable',[0,0,0],villainPick(),Date.now()+15000,false,true);return await forestScene(k,name+' · TEST',cmd==='!testechoppe'?'L’Échoppe des PokeBerges':'Rencontre sauvage',[5,3,1],cmd==='!testforet'?forestPick():null,Date.now()+15000,cmd==='!testechoppe');}if(cmd==='!pokeberges'){await queue.catch(()=>{});const stock=forestStock((await read())[k]||{}),until=Date.now()+60000;forestShops.set(k,until);try{return await forestScene(k,name,'L’Échoppe des PokeBerges',stock,null,until,true);}finally{forestShops.delete(k);}}const r=await forestOpen(k);return await forestScene(k,name,r.villain?'Rencontre indésirable':'Une créature sauvage apparaît',r.stock,r.c,r.until,false,r.villain);}catch(e){return notice(name+' · '+e.message);}finally{forestQueued.delete(k);}});}catch(e){console.error('[FORET]',e);const p=forestPanels.get(k);if(p)p.clock.textContent=e.message;else bridge.test(()=>notice(name+' · '+e.message));}});



 function altarScene(name,stage,target=null){
 const major=stage===3, color=major?'#eac477':'#8de6bd', accent=major?'#9c75e8':'#3eae91', duration=target?9000:10500;
 const root=document.createElement('div');root.style.cssText='position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:99990;overflow:hidden';
 const panel=document.createElement('div');panel.style.cssText=`position:relative;width:min(86vw,900px);height:min(88vh,680px);box-sizing:border-box;overflow:hidden;border:2px solid ${color};border-radius:24px;background:radial-gradient(ellipse at 50% 65%,${accent}55,transparent 58%),linear-gradient(145deg,#101821f7,#080c14fa);box-shadow:0 0 36px ${accent}88,inset 0 0 50px #000;color:#fff4d1;text-align:center;font:bold clamp(14px,2.4vh,24px) Georgia;display:flex;flex-direction:column;align-items:center;padding:clamp(10px,2vh,20px);gap:8px`;
 const text=(s,css='')=>{const el=document.createElement('div');el.textContent=s;el.style.cssText=css;return el;};
 const title=text('L’AUTEL DE L’ÉVOLUTION',`letter-spacing:.13em;color:${color};font-size:clamp(18px,3.3vh,34px);text-shadow:0 0 18px ${accent}`), sub=text(name,'color:#fff;font-size:clamp(15px,2.5vh,25px)');panel.append(title,sub);root.append(panel);document.body.append(root);setTimeout(()=>root.remove(),duration);
 if(!target){
 panel.style.borderRadius='8px';panel.style.borderColor='#bda06b';panel.style.background='radial-gradient(ellipse at 25% 60%,#16382d,transparent 55%),radial-gradient(ellipse at 75% 60%,#302044,transparent 55%),linear-gradient(#121820,#080c12)';title.style.color='#f1d49b';title.style.textShadow='0 0 16px #a88448';
 panel.append(text('Choisissez une créature manquante','color:#e1d5bc;font-size:clamp(12px,2vh,20px)'));
 const row=document.createElement('div');row.style.cssText='display:flex;gap:12px;flex:1;width:100%;min-height:0';
 for(const s of [2,3]){const c=s===2?'#9cf8cc':'#f3d28a', glow=s===2?'#40dca1':'#a97aff';const b=document.createElement('div');b.style.cssText=`flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:4px;border:1px solid ${c};border-radius:8px;background:linear-gradient(180deg,#0b141c88,#080c14dd);padding:8px;box-shadow:inset 0 0 22px ${glow}33`;
 b.append(text(s===2?'RITUEL MINEUR':'RITUEL MAJEUR',`color:${c};letter-spacing:.08em;font-size:clamp(13px,2.5vh,26px)`));
 const art=document.createElement('div');art.style.cssText='position:relative;flex:1;min-height:0;width:100%;display:grid;place-items:center';
 art.innerHTML=`<svg viewBox="0 0 240 190" style="width:100%;height:100%;max-height:30vh;overflow:visible" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="${c}" style="filter:drop-shadow(0 0 5px ${glow})"><circle cx="120" cy="76" r="60" stroke-width="2.5"/><circle cx="120" cy="76" r="51" stroke-width="2" stroke-dasharray="3 7"><animateTransform attributeName="transform" type="rotate" from="0 120 76" to="360 120 76" dur="22s" repeatCount="indefinite"/></circle><path d="M120 26 L150 76 L120 126 L90 76 Z" fill="${glow}" fill-opacity=".15" stroke-width="2"/>${Array.from({length:12},(_,i)=>`<path transform="rotate(${i*30} 120 76)" d="M116 9 L120 3 L124 9 M120 3 V14" stroke-width="2"/>`).join('')}</g><text x="120" y="88" fill="${c}" font-size="34" text-anchor="middle" font-family="Georgia">${s===2?'II':'III'}</text><g stroke="#a49b88" stroke-width="1.5"><path d="M57 145 L183 145 L203 157 L37 157 Z" fill="#65636a"/><path d="M37 157 H203 V166 H37 Z" fill="#34343e"/><path d="M67 166 H173 L182 185 H58 Z" fill="#45444c"/><path d="M58 185 H182" stroke="${c}"/></g></svg>`;b.append(art,text(s===2?'5 doublons':'10 doublons',`color:${c};font-size:clamp(20px,4vh,40px)`),text('Créature de stade '+(s===2?'II':'III'),'font-size:clamp(12px,2.1vh,21px)'),text('!sacrifice '+s+' carte / créature','font:clamp(11px,1.9vh,19px) monospace;overflow-wrap:anywhere'),text('30 min · délai indépendant','font-size:clamp(11px,1.8vh,18px);color:#d5c6aa'));row.append(b);}
 panel.append(row,text('Doublons identiques · TCG classique ou Évolution · dernier exemplaire et exceptionnelles protégés','font-size:clamp(10px,1.7vh,17px);color:#d5c6aa'));return duration+300;}

 const label=text(major?'RITUEL MAJEUR':'RITUEL MINEUR',`color:${color};letter-spacing:.1em`);panel.append(label);
 const arena=document.createElement('div');arena.style.cssText='position:relative;flex:1;min-height:0;width:100%;display:grid;place-items:center';panel.append(arena);
 const ring=document.createElement('div');ring.style.cssText=`position:absolute;width:min(42vh,48vw);aspect-ratio:1;border:3px double ${color};border-radius:50%;box-shadow:0 0 35px ${accent},inset 0 0 30px ${accent};background:repeating-conic-gradient(from 0deg,transparent 0deg 27deg,${color}55 28deg 30deg);opacity:.8`;arena.append(ring);ring.animate([{transform:'rotate(0deg)'},{transform:'rotate(150deg)'}],{duration:4200,fill:'both'});
 const cost=major?10:5;for(let i=0;i<cost;i++){const angle=i*2*Math.PI/cost, x=Math.cos(angle)*Math.min(190,innerWidth*.22,innerHeight*.23),y=Math.sin(angle)*Math.min(125,innerHeight*.17);const token=text('✦',`position:absolute;display:grid;place-items:center;width:clamp(25px,5vh,48px);height:clamp(36px,7vh,68px);border:1px solid ${color};border-radius:5px;background:#14232c;box-shadow:0 0 12px ${accent};color:${color}`);arena.append(token);token.animate([{transform:`translate(${x}px,${y}px) scale(.5)`,opacity:0},{transform:`translate(${x}px,${y}px) scale(1)`,opacity:1,offset:.25},{transform:'translate(0,0) scale(.15)',opacity:0}],{duration:3000,delay:i*85,fill:'both'});}
 const img=document.createElement('img');img.src=target.image;img.alt=target.name;img.style.cssText=`position:absolute;max-width:90%;max-height:100%;object-fit:contain;opacity:0;filter:drop-shadow(0 0 18px ${accent})`;arena.append(img);const footer=text(cost+' doublons offerts à l’Autel');panel.append(footer);
 setTimeout(()=>{ring.animate([{opacity:.8},{opacity:0}],{duration:700,fill:'forwards'});label.textContent='RITUEL RÉUSSI';footer.textContent=target.name+' · Stade '+(major?'III':'II');img.animate([{opacity:0,transform:'scale(.75)'},{opacity:1,transform:'scale(1)'}],{duration:900,fill:'forwards'});},4100);return duration+300;
 }
 window.addEventListener('onEventReceived',e=>{const d=e.detail||{},m=d.event?.data||d.event||{},name=String(m.nick||m.username||'').trim();if(d.listener!=='message'||name.toLowerCase()!==owner||String(m.text||m.message||'').trim().toLowerCase()!=='!testautel')return;bridge.test(()=>altarScene(name+' · TEST',2));});
 // Autel : plan pur, journal partagé, cooldowns indépendants.
 function altarPlan(before,stage,target,now,source){
  const [e,c,l]=clone(before),cost=stage===2?5:10,key='__altarAt'+stage;
  if(![2,3].includes(stage)||!ordinary(target)||target.stage!==stage)throw Error('Créature de ce stade inconnue');
  if(Number(e[target.id]||0)>0)throw Error('Créature déjà détenue');
  const left=1800000-(now-Number(e[key]||0));if(left>0)throw Error('Rituel : '+Math.ceil(left/60000)+' min restantes');
  const bag=source.kind===0?c:e;
  if(source.kind===0&&(!bridge.altarEligible(Number(source.id))||!l.map(Number).includes(Number(source.id))))throw Error('Carte sacrifiée non éligible');
  if(source.kind===1&&!ordinary(catalog.find(x=>x.id===source.id)))throw Error('Carte sacrifiée non éligible');
  if(!Number.isSafeInteger(bag[source.id])||bag[source.id]<cost+1)throw Error('Il faut '+(cost+1)+' exemplaires de '+source.name+' (dernier protégé)');
  bag[source.id]-=cost;
  e[target.id]=1;e[key]=now;return [e,c,l];
 }
 function altarParse(p){const parts=p.slice(2).join(' ').split('/').map(x=>x.trim());if(!/^[23]$/.test(p[1]||'')||parts.length!==2||parts.some(x=>!x))throw Error('!sacrifice 2 ou 3 carte / créature');return {stage:Number(p[1]),sourceQuery:parts[0],query:parts[1]};}
 function altarSource(query){const matches=[...bridge.altarCards().filter(c=>norm(c.name)===norm(query)).map(c=>({id:String(c.number),name:c.name,kind:0})),...catalog.filter(c=>norm(c.name)===norm(query)).map(c=>({id:c.id,name:c.name,kind:1}))];if(matches.length!==1)throw Error(matches.length?'Nom de carte ambigu':'Carte sacrifiée inconnue');return matches[0];}
 async function altarCommit(k,stage,query,sourceQuery){await load();const source=altarSource(sourceQuery);const target=catalog.find(c=>ordinary(c)&&c.stage===stage&&(norm(c.name)===norm(query)||norm(c.publicNumber)===norm(query)));if(!target)throw Error('Créature de ce stade inconnue');
 return forestTask(()=>bridge.historicalCommit(async(snapshot,apply)=>{
 const all=await realState(),mem=snapshot();if(!equal(mem.counts,all[1])||!equal(mem.lists,all[2]))throw Error('Collections historiques divergentes');
 const before=userState(all,k),after=altarPlan(before,stage,target,Date.now(),source),j={status:'pending',player:k,before,after,at:Date.now(),source:'altar',target:target.id};
 await verifiedWrite(realKey,j);
 try{for(let i=0;i<3;i++){const fresh=await read(realStores[i]);if(!equal(fresh,all[i])||!equal(snapshot(),mem))throw Error('Modification concurrente');if(!equal(before[i],after[i])){fresh[k]=clone(after[i]);await verifiedWrite(realStores[i],fresh);}}
 const saved=await realState();if(!equal(userState(saved,k),after)||!equal(snapshot(),mem))throw Error('Vérification finale non conforme');apply({counts:saved[1],lists:saved[2]});await verifiedWrite(realKey,{...j,status:'committed'});
 }catch(err){const current=await read(realKey);if(current.status==='committed'&&current.at===j.at&&equal(current.after,j.after)){const saved=await realState();if(!equal(userState(saved,k),after))throw Error('Journal validé mais collection divergente');apply({counts:saved[1],lists:saved[2]});return target;}await recoverReal(snapshot,apply);throw err;}return target;
 }));}
 window.addEventListener('onEventReceived',async ev=>{const d=ev.detail||{},m=d.event?.data||d.event||{},name=String(m.nick||m.username||'').trim(),k=name.toLowerCase(),p=String(m.text||m.message||'').trim().split(/\s+/),cmd=p[0].toLowerCase();if(d.listener!=='message'||!validPlayer(k)||!['!sacrifice','!autel'].includes(cmd)||!bridge.tradeReady())return;
 try{if(cmd==='!autel'){if(p.length!==1)return;bridge.test(()=>altarScene(name,2));return;}
 const {stage,sourceQuery,query}=altarParse(p),target=await altarCommit(k,stage,query,sourceQuery);bridge.test(()=>{try{return altarScene(name,stage,target);}catch(err){console.error('[AUTEL animation]',err);return notice(name+' · Rituel enregistré : '+target.name);}});
 }catch(err){console.error('[AUTEL]',err);bridge.test(()=>notice(name+' · '+err.message));}});

 const exclusiveRecipes=[{id:158,owner:'pikendil',classic:{12:15,19:1,50:1,103:5,115:3},evo:'evo-pikenpousse'},{id:159,owner:'dienvost_hs',classic:{38:20,48:2,118:10,99:1},evo:'evo-acizembrase'},{id:160,owner:'arlequinhs',classic:{3:30,57:5,115:10,108:5},evo:'evo-arlequimetal'},{id:161,owner:'ic_spellitos',classic:{118:40,15:20,102:10}},{id:162,owner:'kazehs',classic:{16:5,126:10},evo:'evo-kazelame'}];
 let exclusiveBusy=false;
 async function exclusiveScan(){if(exclusiveBusy||!bridge.tradeReady())return;exclusiveBusy=true;
 try{await load();const task=queue.catch(()=>{}).then(()=>bridge.historicalCommit(async(snapshot,apply)=>{
 if(await recoverReal(snapshot,apply))return null;
 const all=await realState(),mem=snapshot();if(!equal(mem.counts,all[1])||!equal(mem.lists,all[2]))throw Error('Collections historiques divergentes');
 for(const r of exclusiveRecipes){if(r.id===162&&!bridge.exclusiveAvailable?.(r.id))continue;if(r.evo&&!catalog.some(c=>c.id===r.evo))throw Error('Recette Évolution inconnue');
 for(const k of new Set([r.owner,...Object.keys(all[1])])){if(!/^[a-z0-9_]{1,25}$/.test(k)||['testuser','testuser1','testuser2','opponent123','nickname'].includes(k))continue;
 const before=userState(all,k),[e,c,l]=clone(before);if(!Array.isArray(l)||Number(c[r.id]||0)>0||l.map(Number).includes(r.id))continue;
 const gift=k===r.owner&&!e['__exclusiveGift'+r.id];
 if(!gift&&((r.evo&&!(Number.isSafeInteger(e[r.evo])&&e[r.evo]>=1))||!Object.entries(r.classic).every(([id,n])=>Number.isSafeInteger(c[id])&&c[id]>=n&&l.map(Number).includes(Number(id)))))continue;
 if(gift)e['__exclusiveGift'+r.id]=true;else{if(r.evo&&--e[r.evo]===0)delete e[r.evo];for(const [id,n] of Object.entries(r.classic)){c[id]-=n;if(!c[id]){delete c[id];for(let i=l.length-1;i>=0;i--)if(Number(l[i])===Number(id))l.splice(i,1);}}}
 c[r.id]=1;l.push(r.id);const after=[e,c,l],j={status:'pending',player:k,before,after,at:Date.now(),target:r.id};await verifiedWrite(realKey,j);
 try{for(let i=0;i<3;i++){const fresh=await read(realStores[i]);if(!equal(fresh,all[i])||!equal(snapshot(),mem))throw Error('Modification concurrente');fresh[k]=clone(after[i]);await verifiedWrite(realStores[i],fresh);}const saved=await realState();if(!equal(userState(saved,k),after)||!equal(snapshot(),mem))throw Error('Vérification finale non conforme');apply({counts:saved[1],lists:saved[2]});await verifiedWrite(realKey,{...j,status:'committed'});}
 catch(err){const current=await read(realKey);if(current.status==='committed'&&current.at===j.at&&equal(current.after,j.after))return {k,id:r.id};await recoverReal(snapshot,apply);throw err;}return {k,id:r.id};
 }}return null;}));queue=task;const result=await task;if(result)bridge.exclusiveVisual(result.k,result.id);
 }catch(err){console.warn('[EXCLUSIVES]',err);}finally{exclusiveBusy=false;}}
 setInterval(exclusiveScan,15000);
 return {pvpOwn,pvpCommit,pvpRanking,async tryDraw(name){if(Math.random()>=.30)return false;let c;try{await load();c=pick();await image(c);}catch(e){console.warn('[EVO] Tirage historique de secours',e);return false;}try{await grant(name,c);}catch(err){console.error('[EVO draw]',err);return notice('Tirage Évolution non confirmé.');}return bridge.show(name,visual(c));}};
};

function forestLegacyVisits(k,e){const known=({"absinnte":[2,1797804027225],"arlequinhs":[1,1797808562454],"chuinnocent":[1,1797775114234],"dienvost_hs":[1,1797809389285],"latrentaine31":[2,1797809209448],"mikawete":[1,1797784441662],"pikendil":[2,1797800810953],"rawend2278":[2,1797809370758]})[k];const at=Number(e.__forestAt)||0;return at>0?(Array.isArray(known)&&at>=known[1]?known[0]+Number(at>known[1]):1):0;}
