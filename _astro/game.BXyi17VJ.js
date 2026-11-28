import{a as e}from"./camera.DoXaHtHr.js";var t=`
#game-toggle { order: 5; font-size: 16px; }
#game-panel {
  position: fixed; z-index: 13; top: calc(62px + env(safe-area-inset-top, 0px));
  left: calc(12px + env(safe-area-inset-left, 0px));
  width: min(330px, calc(100vw - 24px)); max-height: calc(100vh - 120px);
  display: flex; flex-direction: column; overflow: hidden;
  border-radius: 14px; background: rgba(255, 255, 255, 0.95); backdrop-filter: blur(10px);
  color: #1f2a37; box-shadow: 0 8px 28px rgba(0,0,0,0.28);
  font: 400 13px/1.4 ui-sans-serif, system-ui, sans-serif;
}
#game-panel[hidden] { display: none; }
#game-panel header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 14px; border-bottom: 1px solid rgba(15,23,42,0.1);
}
#game-panel header h2 { margin: 0; font-size: 14px; font-weight: 700; display: flex; gap: 8px; align-items: baseline; }
#game-panel header .fa { color: #0e7490; font-size: 13px; }
#game-panel header button { border: 0; background: transparent; font-size: 18px; color: #64748b; cursor: pointer; padding: 2px 6px; }
#game-progress { padding: 8px 14px 4px; font-size: 12px; font-weight: 600; color: #0e7490; display: flex; justify-content: space-between; align-items: center; }
#game-bar { height: 5px; margin: 4px 14px 8px; border-radius: 99px; background: #e2e8f0; overflow: hidden; }
#game-bar > i { display: block; height: 100%; background: linear-gradient(90deg, #06b6d4, #22c55e); transition: width 0.35s ease; }
#game-list { overflow-y: auto; padding: 4px 10px 10px; display: flex; flex-direction: column; gap: 6px; }
.q-item {
  display: flex; gap: 9px; align-items: flex-start; padding: 8px 10px; border-radius: 10px;
  border: 1px solid rgba(15,23,42,0.09); background: #fff; text-align: left;
}
.q-item.done { background: #f0fdf4; border-color: rgba(34, 197, 94, 0.35); }
.q-check { font-size: 15px; line-height: 1.2; flex-shrink: 0; }
.q-body { flex: 1; min-width: 0; }
.q-en { font-weight: 600; font-size: 12.5px; color: #0f172a; }
.q-item.done .q-en { text-decoration: line-through; color: #15803d; }
.q-fa { font-size: 11.5px; color: #0e7490; direction: rtl; text-align: right; margin-top: 1px; }
.q-hint { font-size: 11px; color: #64748b; margin-top: 2px; }
.q-go { border: 0; background: #e0f2fe; color: #0369a1; border-radius: 999px; padding: 3px 8px; font: 600 11px ui-sans-serif, sans-serif; cursor: pointer; flex-shrink: 0; }
.q-go:hover { background: #bae6fd; }
#game-foot { padding: 8px 12px; border-top: 1px solid rgba(15,23,42,0.08); display: flex; gap: 8px; justify-content: space-between; align-items: center; }
#game-foot button {
  border: 0; border-radius: 8px; padding: 6px 10px; font: 600 12px ui-sans-serif, sans-serif; cursor: pointer;
  background: #0e7490; color: #fff;
}
#game-foot button.sec { background: #f1f5f9; color: #334155; }
#game-toast {
  position: fixed; z-index: 15; left: 50%; top: calc(56px + env(safe-area-inset-top, 0px));
  transform: translateX(-50%) scale(0.92); opacity: 0; pointer-events: none;
  padding: 8px 16px; border-radius: 999px; background: #0f172a; color: #fff;
  font: 700 13px/1.3 ui-sans-serif, system-ui, sans-serif; box-shadow: 0 6px 24px rgba(0,0,0,0.34);
  transition: opacity 0.25s ease, transform 0.25s ease;
}
#game-toast.show { opacity: 1; transform: translateX(-50%) scale(1); }
body.video #game-toggle, body.video #game-panel, body.video #game-toast { display: none; }
`,n=`isometric-tehran-quests-v1`,r=[`#facc15`,`#06b6d4`,`#ef4444`,`#22c55e`,`#f97316`,`#a855f7`],i=class{host;btn;panel;toast;toastTimer=0;quests=[];done=new Set;confetti=[];openState=!1;constructor(r){this.host=r;let i=document.createElement(`style`);i.textContent=t,document.head.appendChild(i);let a=new Set(r.renderedAreas),o=(t,n,r,i,a)=>{let[o,s]=e(t,n,r);return{x:o,y:s,radiusArtPx:i,flyW:a}},s=[{id:`mellat-bridge`,area:`tehran-mellat`,en:`Click the footbridge across Mellat Park lake`,fa:`روی پل عابر دریاچهٔ پارک ملت کلیک کن`,hint:`Look inside the turquoise lake in Mellat Park`,spot:o(35.77825,51.41095,1468,125,650)},{id:`azadi-pools`,area:`tehran-azadi`,en:`Click Azadi Tower's turquoise marble plinth`,fa:`روی برج آزادی و حوض‌های فیروزه‌ای کلیک کن`,hint:`Center of Azadi Square (District 9)`,spot:o(35.69973,51.33807,1170,140,580)},{id:`tabiat-span`,area:`tehran-tabiat`,en:`Spot the 3-level curving Tabiat Bridge`,fa:`پل طبیعت بر فراز بزرگراه مدرس را پیدا کن`,hint:`Connecting Ab-o-Atash Park and Taleghani Park`,spot:o(35.75417,51.42028,1410,160,620)},{id:`milad-crown`,area:`tehran-milad`,en:`Find Tehran's 435 m Milad Tower`,fa:`برج میلاد ۴۳۵ متری را پیدا کن`,hint:`Rises high above Gisha / Shahrak-e Gharb`,spot:o(35.74484,51.37532,1380,180,780)},{id:`pet-cat`,en:`Pet a Tehran street or park cat`,fa:`یک گربهٔ پارک ملت یا خیابان را نوازش کن`,hint:`Zoom into Mellat Park or Azadi Square and click a cat`},{id:`ride-brt`,en:`Click a passing red-and-white BRT bus`,fa:`روی یک اتوبوس تندرو (BRT) قرمز کلیک کن`,hint:`Watch Valiasr Street or Azadi Square for red buses`},{id:`taxi-honk`,en:`Drive the Yellow Taxi (T) & honk (Space)`,fa:`تاکسی زرد را بران (T) و بوق بزن (Space)`,hint:`Press T or click the 🚕 button, then hit Space!`}];this.quests=s.filter(e=>!e.area||a.has(e.area));try{let e=JSON.parse(localStorage.getItem(n)??`[]`);Array.isArray(e)&&e.forEach(e=>this.done.add(String(e)))}catch{}this.btn=document.createElement(`button`),this.btn.id=`game-toggle`,this.btn.type=`button`,this.btn.title=`Find It in Tehran · Scavenger Hunt (G)`,this.btn.setAttribute(`aria-label`,`Find It in Tehran Mini-Game`),this.btn.setAttribute(`aria-pressed`,`false`),this.btn.textContent=`🏆`,this.btn.addEventListener(`click`,()=>this.toggle()),document.getElementById(`corner-buttons`)?.appendChild(this.btn),this.panel=document.createElement(`aside`),this.panel.id=`game-panel`,this.panel.hidden=!0,document.body.appendChild(this.panel),this.toast=document.createElement(`div`),this.toast.id=`game-toast`,document.body.appendChild(this.toast),window.addEventListener(`keydown`,e=>{e.target?.closest?.(`input, textarea`)||e.key.toLowerCase()===`g`&&this.toggle()}),this.renderPanel()}toggle(e){this.openState=e??!this.openState,this.panel.hidden=!this.openState,this.btn.setAttribute(`aria-pressed`,String(this.openState))}save(){try{localStorage.setItem(n,JSON.stringify([...this.done]))}catch{}}complete(e,t,n){let r=this.quests.find(t=>t.id===e);if(!r||this.done.has(e))return;this.done.add(e),this.save(),this.renderPanel();let i=this.quests.filter(e=>this.done.has(e.id)).length,a=i===this.quests.length;this.showToast(a?`🎉 Tehran Explorer Complete! (${i}/${this.quests.length})`:`✅ Found: ${r.en} (${i}/${this.quests.length})`),this.burst(t??window.innerWidth*.5,n??window.innerHeight*.45,a?95:42)}checkMapClick(e,t,n,r){for(let i of this.quests)if(i.spot&&!this.done.has(i.id)&&Math.hypot(e-i.spot.x,t-i.spot.y)<=i.spot.radiusArtPx)return this.complete(i.id,n,r),!0;return!1}showToast(e){this.toast.textContent=e,this.toast.classList.add(`show`),window.clearTimeout(this.toastTimer),this.toastTimer=window.setTimeout(()=>this.toast.classList.remove(`show`),3200)}burst(e,t,n){let i=window.devicePixelRatio||1;for(let a=0;a<n;a++){let n=Math.random()*Math.PI*2,o=(90+Math.random()*240)*i;this.confetti.push({x:e*i,y:t*i,vx:Math.cos(n)*o,vy:Math.sin(n)*o-120*i,color:r[a%r.length],size:(4+Math.random()*4.5)*i,rot:Math.random()*Math.PI*2,vrot:(Math.random()-.5)*10,life:1.6+Math.random()*.9})}}renderPanel(){let e=this.quests.filter(e=>this.done.has(e.id)).length,t=this.quests.length?Math.round(e/this.quests.length*100):0;this.panel.innerHTML=`
      <header>
        <h2><span>🏆 Find It in Tehran</span><span class="fa" dir="rtl">پیدا کن</span></h2>
        <button type="button" aria-label="Close">×</button>
      </header>
      <div id="game-progress"><span>Progress: ${e} / ${this.quests.length}</span><span>${t}%</span></div>
      <div id="game-bar"><i style="width:${t}%"></i></div>
      <div id="game-list"></div>
      <div id="game-foot">
        <button type="button" class="sec" data-act="reset">Reset</button>
        <button type="button" data-act="share">Copy Score</button>
      </div>
    `,this.panel.querySelector(`header button`).addEventListener(`click`,()=>this.toggle(!1));let n=this.panel.querySelector(`#game-list`);for(let e of this.quests){let t=this.done.has(e.id),r=document.createElement(`div`);r.className=`q-item${t?` done`:``}`,r.innerHTML=`
        <span class="q-check">${t?`✅`:`⬜`}</span>
        <div class="q-body">
          <div class="q-en">${e.en}</div>
          <div class="q-fa" dir="rtl">${e.fa}</div>
          <div class="q-hint">${e.hint}</div>
        </div>
        ${e.spot?`<button type="button" class="q-go" title="Hint: fly near area">Hint</button>`:``}
      `,e.spot&&r.querySelector(`.q-go`).addEventListener(`click`,()=>{this.host.go(e.spot.x,e.spot.y,e.spot.flyW*1.45,``)}),n.appendChild(r)}this.panel.querySelector(`[data-act="reset"]`)?.addEventListener(`click`,()=>{this.done.clear(),this.save(),this.renderPanel()}),this.panel.querySelector(`[data-act="share"]`)?.addEventListener(`click`,()=>{let t=`🏆 Isometric Tehran Explorer: ${e}/${this.quests.length} gems found! Explore Tehran in 3D: ${location.origin}${location.pathname}`;navigator.clipboard?.writeText(t).then(()=>this.showToast(`📋 Score copied to clipboard!`)).catch(()=>this.showToast(t))})}step(e){e=Math.min(e,.05);let t=window.devicePixelRatio||1;for(let n of this.confetti)n.x+=n.vx*e,n.y+=n.vy*e,n.vy+=420*t*e,n.rot+=n.vrot*e,n.life-=e;this.confetti=this.confetti.filter(e=>e.life>0)}draw(e){if(this.confetti.length){e.save();for(let t of this.confetti)e.globalAlpha=Math.max(0,Math.min(1,t.life)),e.translate(t.x,t.y),e.rotate(t.rot),e.fillStyle=t.color,e.fillRect(-t.size/2,-t.size*.35,t.size,t.size*.7),e.setTransform(1,0,0,1,0,0);e.restore()}}};export{i as TehranGame};