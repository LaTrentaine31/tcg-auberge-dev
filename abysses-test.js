(function(){
'use strict';
const base='https://latrentaine31.github.io/tcg-auberge-dev/';
const stamp=Date.now();
let timer, count=0, pending=0, ready=false;
const css=document.createElement('link'); css.rel='stylesheet'; css.href=base+'abysses-style.css?t='+stamp;
const data=document.createElement('script'); data.src=base+'abysses-data.js?t='+stamp;
function fail(){console.error('Auberge V0.3 : dépendance indisponible');}
const cssReady=new Promise((resolve,reject)=>{css.onload=resolve;css.onerror=reject;});
const dataReady=new Promise((resolve,reject)=>{data.onload=resolve;data.onerror=reject;});
function show(){
 if(!ready){pending++;return;}
 const places=window.AubergeAbyssesData;
 let panel=document.getElementById('abysses-v03');
 if(!panel){panel=document.createElement('div');panel.id='abysses-v03';panel.innerHTML='<small>EXTENSION II</small><h1>Les Terres Englouties</h1><p></p><small>Prototype V0.3 — CSS + JS + DATA</small>';document.body.appendChild(panel);}
 panel.querySelector('p').textContent=places[count%places.length]+' — Étape '+(count%places.length+1)+'/4';count++;
 panel.style.display='block';clearTimeout(timer);timer=setTimeout(()=>panel.style.display='none',8000);
}
window.AubergeAbyssesTest={version:'0.3',show};
Promise.all([cssReady,dataReady]).then(()=>{ready=true;while(pending>0){pending--;show();}}).catch(fail);
document.head.appendChild(css);document.head.appendChild(data);
})();
