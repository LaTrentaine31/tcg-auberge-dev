/* Chroniques de l'Evolution - test visuel uniquement */
window.AubEvolutionTest = function (bridge) {
  const card = Object.freeze({name:'Pikenpousse',number:0,stars:1,image:'https://raw.githubusercontent.com/LaTrentaine31/tcg-auberge-dev/main/evolution/images/creatures/pikenpousse.webp'});
  let pending = false;
  window.addEventListener('onEventReceived', async e => {
    const d=e.detail||{}, m=d.event?.data||d.event||{};
    if(d.listener!=='message'||String(m.nick||m.username||'').toLowerCase()!=='latrentaine31'||String(m.text||m.message||'').trim().toLowerCase()!=='!testevolution'||pending) return;
    pending=true;
    try {
      await new Promise((resolve,reject)=>{
        const img=new Image(); const timer=setTimeout(()=>reject(Error('Délai image dépassé')),10000);
        img.onload=()=>{clearTimeout(timer);resolve();}; img.onerror=()=>{clearTimeout(timer);reject(Error('Image GitHub inaccessible'));}; img.src=card.image;
      });
      bridge.queue(card,()=>{pending=false;});
    } catch(err){pending=false;console.error('[EVOLUTION TEST]',err);bridge.notice('Test Évolution : image inaccessible');}
  });
};
