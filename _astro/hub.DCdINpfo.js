import{a as e,i as t,o as n,t as r}from"./profile.CKtXA85n.js";import{t as i}from"./boss.C-i9ojLu.js";var a=`
#hub-bar {
  position: fixed; z-index: 15; left: 50%; top: calc(12px + env(safe-area-inset-top, 0px));
  transform: translateX(-50%); display: flex; align-items: center; gap: 6px;
}
#hub-bar.shifted { top: calc(74px + env(safe-area-inset-top, 0px)); opacity: 0.72; }
#hub-launch {
  border: 1.5px solid rgba(250, 204, 21, 0.75); border-radius: 999px;
  padding: 7px 14px; cursor: pointer; display: flex; align-items: center; gap: 8px;
  background: linear-gradient(135deg, rgba(15,23,42,0.92), rgba(30,27,75,0.92));
  color: #fff; font: 800 13px/1 ui-sans-serif, system-ui, sans-serif;
  box-shadow: 0 6px 24px rgba(0,0,0,0.42); backdrop-filter: blur(8px);
  transition: transform 0.14s, filter 0.14s;
}
#hub-launch:hover { transform: scale(1.04); filter: brightness(1.12); }
#hub-launch .coin-pill { padding: 3px 8px; border-radius: 999px; background: #facc15; color: #0f172a; font-size: 12px; }
#hub-music {
  width: 36px; height: 36px; border-radius: 50%; border: 1.5px solid rgba(56,189,248,0.55);
  background: rgba(15,23,42,0.9); color: #fff; font-size: 16px; cursor: pointer;
  display: grid; place-items: center; box-shadow: 0 4px 16px rgba(0,0,0,0.35);
}
#hub-music.on { background: linear-gradient(135deg, #06b6d4, #6366f1); border-color: #fff; }
#hub-backdrop {
  position: fixed; inset: 0; z-index: 25; background: rgba(2, 6, 23, 0.72); backdrop-filter: blur(6px);
  display: grid; place-items: center; padding: 14px;
}
#hub-backdrop[hidden] { display: none; }
#hub-modal {
  width: min(720px, calc(100vw - 24px)); max-height: calc(100vh - 36px);
  display: flex; flex-direction: column; overflow: hidden; border-radius: 22px;
  background: linear-gradient(180deg, #0f172a 0%, #111827 100%);
  border: 1.5px solid rgba(56, 189, 248, 0.45); color: #f8fafc;
  box-shadow: 0 24px 64px rgba(0,0,0,0.65);
  font: 600 13.5px/1.4 ui-sans-serif, system-ui, sans-serif;
}
.hub-head {
  display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;
  padding: 14px 18px; border-bottom: 1px solid rgba(255,255,255,0.1);
  background: linear-gradient(90deg, rgba(14,165,233,0.18), rgba(168,85,247,0.18));
}
.hub-title { display: flex; align-items: center; gap: 10px; }
.hub-title h2 { margin: 0; font-size: 18px; font-weight: 900; letter-spacing: -0.01em; }
.hub-title .fa { font-size: 12px; color: #38bdf8; }
.hub-stats { display: flex; align-items: center; gap: 8px; }
.hub-chip { padding: 4px 10px; border-radius: 999px; background: rgba(255,255,255,0.1); font-size: 12px; font-weight: 800; }
.hub-chip.gold { background: #facc15; color: #0f172a; }
.hub-close {
  border: 0; border-radius: 50%; width: 32px; height: 32px; cursor: pointer;
  background: rgba(255,255,255,0.14); color: #fff; font-size: 15px; font-weight: 800;
}
.hub-tabs {
  display: flex; gap: 6px; padding: 10px 14px; border-bottom: 1px solid rgba(255,255,255,0.08);
  overflow-x: auto; flex-shrink: 0;
}
.hub-tabs button {
  border: 0; border-radius: 11px; padding: 8px 13px; cursor: pointer; white-space: nowrap;
  background: rgba(255,255,255,0.08); color: #cbd5e1; font: 700 12.5px ui-sans-serif, sans-serif;
}
.hub-tabs button.on { background: linear-gradient(90deg, #06b6d4, #6366f1); color: #fff; }
.hub-body { padding: 14px 18px 18px; overflow-y: auto; flex: 1; }
.hub-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; }
.hub-card {
  padding: 12px; border-radius: 14px; background: rgba(255,255,255,0.06);
  border: 1px solid rgba(255,255,255,0.1); display: flex; flex-direction: column; gap: 6px;
}
.hub-card.done { border-color: rgba(74, 222, 128, 0.55); background: rgba(20, 83, 45, 0.24); }
.hub-card.equipped { border-color: rgba(250, 204, 21, 0.8); background: rgba(113, 63, 18, 0.25); }
.hub-card .top { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
.hub-card .emo { font-size: 24px; }
.hub-card .name { font-size: 14px; font-weight: 800; color: #fff; }
.hub-card .desc { font-size: 11.5px; color: #94a3b8; flex: 1; }
.hub-card .tag { font-size: 10.5px; padding: 2px 7px; border-radius: 999px; background: rgba(255,255,255,0.12); color: #fde047; font-weight: 800; }
.hub-btn {
  border: 0; border-radius: 10px; padding: 8px 12px; cursor: pointer; font: 800 12.5px ui-sans-serif, sans-serif;
  background: linear-gradient(90deg, #0ea5e9, #6366f1); color: #fff;
}
.hub-btn.red { background: linear-gradient(90deg, #ef4444, #f97316); }
.hub-btn.gold { background: linear-gradient(90deg, #eab308, #f97316); color: #0f172a; }
.hub-btn.green { background: linear-gradient(90deg, #10b981, #059669); }
.hub-btn.sec { background: rgba(255,255,255,0.14); color: #fff; }
.hub-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.hub-sec-title { margin: 14px 0 8px; font-size: 13px; color: #38bdf8; text-transform: uppercase; letter-spacing: 0.04em; }
.hub-sec-title:first-child { margin-top: 0; }
.coop-box { display: grid; gap: 12px; max-width: 520px; }
.coop-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.coop-box input {
  flex: 1; min-width: 150px; padding: 9px 12px; border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.08);
  color: #fff; font: 700 13px ui-sans-serif, sans-serif;
}
.coop-status { padding: 10px 12px; border-radius: 12px; background: rgba(255,255,255,0.07); font-size: 12.5px; color: #cbd5e1; }
body.video #hub-bar, body.video #hub-backdrop { display: none; }
@media (max-width: 640px) {
  #hub-bar { left: auto; right: 64px; transform: none; }
}
`,o=class{host;bar;launchBtn;musicBtn;backdrop;modal;tab=`campaign`;openState=!1;installPrompt=null;constructor(e){this.host=e;let t=document.createElement(`style`);t.textContent=a,document.head.appendChild(t),this.bar=document.createElement(`div`),this.bar.id=`hub-bar`,this.launchBtn=document.createElement(`button`),this.launchBtn.id=`hub-launch`,this.launchBtn.type=`button`,this.launchBtn.title=`Open Isometric Tehran Game Hub (H)`,this.launchBtn.addEventListener(`click`,()=>this.open(`campaign`)),this.musicBtn=document.createElement(`button`),this.musicBtn.id=`hub-music`,this.musicBtn.type=`button`,this.musicBtn.title=`Toggle Retro Tehran Arcade Music`,this.musicBtn.textContent=`🎵`,this.musicBtn.addEventListener(`click`,()=>{this.host.music.toggle(),this.renderBar()}),this.bar.append(this.launchBtn,this.musicBtn),document.body.appendChild(this.bar),this.backdrop=document.createElement(`div`),this.backdrop.id=`hub-backdrop`,this.backdrop.hidden=!0,this.backdrop.addEventListener(`click`,e=>{e.target===this.backdrop&&this.close()}),this.modal=document.createElement(`div`),this.modal.id=`hub-modal`,this.backdrop.appendChild(this.modal),document.body.appendChild(this.backdrop),window.addEventListener(`keydown`,e=>{e.target?.closest?.(`input, textarea`)||(e.key.toLowerCase()===`h`&&(e.preventDefault(),this.openState?this.close():this.open()),e.key===`Escape`&&this.openState&&this.close())}),window.addEventListener(`beforeinstallprompt`,e=>{e.preventDefault(),this.installPrompt=e,this.openState&&this.renderModal()}),e.profile.onChange(()=>{this.renderBar(),this.openState&&this.renderModal()}),e.music.onChange(()=>{this.renderBar(),this.openState&&this.renderModal()}),e.coop.onChange(()=>{this.openState&&this.tab===`coop`&&this.renderModal()}),this.renderBar()}setCompact(e){this.bar.hidden=e}open(e){e&&(this.tab=e),this.openState=!0,this.backdrop.hidden=!1,this.renderModal()}close(){this.openState=!1,this.backdrop.hidden=!0}renderBar(){let e=this.host.profile;this.launchBtn.innerHTML=`<span>🎮 PLAY HUB</span><span class="coin-pill">🪙 ${e.state.coins}</span>`,this.musicBtn.classList.toggle(`on`,this.host.music.playing),this.musicBtn.textContent=this.host.music.playing?`🔊`:`🎵`}renderModal(){let e=this.host.profile,t=[[`campaign`,`⚔️ Campaign (${e.state.bossCleared.length}/4)`],[`arcade`,`🕹️ Arcade`],[`garage`,`🔧 Garage`],[`coop`,`👥 2P Co-Op${this.host.coop.status===`connected`?` 🟢`:``}`],[`trophies`,`🏅 Trophies (${e.state.achievements.length}/${r.length})`]];this.modal.innerHTML=`
      <div class="hub-head">
        <div class="hub-title">
          <span style="font-size:28px">🎮</span>
          <div>
            <h2>ISOMETRIC TEHRAN · ARCADE</h2>
            <div class="fa" dir="rtl">بازی تهران ایزومتریک · Lv.${e.level} ${e.title}</div>
          </div>
        </div>
        <div class="hub-stats">
          <span class="hub-chip gold">🪙 ${e.state.coins}</span>
          <span class="hub-chip">⭐ Lv.${e.level}</span>
          <button type="button" class="hub-close" data-act="close" title="Close (Esc)">✕</button>
        </div>
      </div>
      <div class="hub-tabs">
        ${t.map(([e,t])=>`<button type="button" class="${this.tab===e?`on`:``}" data-tab="${e}">${t}</button>`).join(``)}
      </div>
      <div class="hub-body" id="hub-body"></div>
    `,this.modal.querySelector(`[data-act="close"]`)?.addEventListener(`click`,()=>this.close()),this.modal.querySelectorAll(`[data-tab]`).forEach(e=>e.addEventListener(`click`,()=>{this.tab=e.dataset.tab,this.renderModal()}));let n=this.modal.querySelector(`#hub-body`);this.tab===`campaign`?this.renderCampaign(n):this.tab===`arcade`?this.renderArcade(n):this.tab===`garage`?this.renderGarage(n):this.tab===`coop`?this.renderCoop(n):this.renderTrophies(n)}renderCampaign(e){let t=this.host.profile.state;e.innerHTML=`
      <div class="hub-sec-title">⚔️ 4-District Tehran Boss Campaign — Defend the City!</div>
      <div class="hub-grid">
        ${i.map(e=>{let n=t.bossCleared.includes(e.id),r=t.bossBestTimes[e.id];return`
            <div class="hub-card ${n?`done`:``}">
              <div class="top"><span class="emo">${e.emoji}</span><span class="tag">${n?`✅ ${r}s`:`STAGE ${e.stage}`}</span></div>
              <div class="name">${e.name}</div>
              <div style="font-size:11.5px;color:#38bdf8" dir="rtl">${e.fa}</div>
              <div class="desc">${e.desc}</div>
              <div style="font-size:11.5px;color:#fde047">HP: ${e.hp} · Reward: +${e.reward} 🪙</div>
              <button type="button" class="hub-btn red" data-boss="${e.id}">⚔️ Fight at ${e.district}</button>
            </div>
          `}).join(``)}
      </div>
    `,e.querySelectorAll(`[data-boss]`).forEach(e=>e.addEventListener(`click`,()=>{let t=e.dataset.boss;this.close(),this.host.startBoss(t),this.host.coop.sendBossStart(t)}))}renderArcade(e){let t=this.host.profile.state;e.innerHTML=`
      <div class="hub-sec-title">🕹️ Replayable Tehran Mini-Games</div>
      <div class="hub-grid">
        <div class="hub-card">
          <div class="top"><span class="emo">🏁</span><span class="tag">${t.bestRaceTime?`Best ${t.bestRaceTime}s`:`TIME TRIAL`}</span></div>
          <div class="name">Valiasr Street Race</div>
          <div class="desc">Blast through 8 holographic speed-boost gates around Valiasr & Mellat Park for Gold!</div>
          <button type="button" class="hub-btn green" data-mode="race">🏁 Start Race</button>
        </div>
        <div class="hub-card">
          <div class="top"><span class="emo">🚕</span><span class="tag">${t.bestCrazyTaxi?`Best ${t.bestCrazyTaxi}`:`90s BLITZ`}</span></div>
          <div class="name">Crazy Taxi Tehran</div>
          <div class="desc">90-second VIP passenger blitz! Chain 5× combos & earn +8s time bonuses + big coins.</div>
          <button type="button" class="hub-btn gold" data-mode="crazy">🚕 Start Crazy Taxi</button>
        </div>
        <div class="hub-card">
          <div class="top"><span class="emo">🪙</span><span class="tag">${t.bestCoinRush?`Best ${t.bestCoinRush}`:`60s RUSH`}</span></div>
          <div class="name">Mellat Park Coin Rush</div>
          <div class="desc">Grab spinning Gold & 5× Star Coins across Mellat Park before the 60s timer hits zero!</div>
          <button type="button" class="hub-btn" data-mode="coins">🪙 Start Coin Rush</button>
        </div>
        <div class="hub-card">
          <div class="top"><span class="emo">🔍</span><span class="tag">EXPLORE</span></div>
          <div class="name">Find It in Tehran</div>
          <div class="desc">Bilingual scavenger hunt across Azadi, Milad, Tabiat Bridge, Mellat Lake & park cats.</div>
          <button type="button" class="hub-btn sec" data-mode="hunt">🔍 Open Hunt</button>
        </div>
      </div>
      <div class="hub-sec-title">✨ Sandbox Chaos Toys</div>
      <div class="coop-row">
        <button type="button" class="hub-btn" data-toy="fw">🎆 Mellat Fireworks</button>
        <button type="button" class="hub-btn" data-toy="ufo">🛸 Summon Alien UFO</button>
        <button type="button" class="hub-btn" data-toy="drop">📦 Loot Airdrop</button>
        <button type="button" class="hub-btn" data-toy="party">🪩 Neon Party Mode</button>
        <button type="button" class="hub-btn sec" data-toy="roam">🚗 Free Roam Now</button>
      </div>
    `,e.querySelector(`[data-mode="race"]`)?.addEventListener(`click`,()=>{this.close(),this.host.startRace()}),e.querySelector(`[data-mode="crazy"]`)?.addEventListener(`click`,()=>{this.close(),this.host.startCrazyTaxi()}),e.querySelector(`[data-mode="coins"]`)?.addEventListener(`click`,()=>{this.close(),this.host.startCoinRush()}),e.querySelector(`[data-mode="hunt"]`)?.addEventListener(`click`,()=>{this.close(),this.host.startScavenger()}),e.querySelector(`[data-toy="fw"]`)?.addEventListener(`click`,()=>{this.close(),this.host.triggerFireworks()}),e.querySelector(`[data-toy="ufo"]`)?.addEventListener(`click`,()=>{this.close(),this.host.triggerUfo()}),e.querySelector(`[data-toy="drop"]`)?.addEventListener(`click`,()=>{this.close(),this.host.triggerAirdrop()}),e.querySelector(`[data-toy="party"]`)?.addEventListener(`click`,()=>{this.close(),this.host.toggleParty()}),e.querySelector(`[data-toy="roam"]`)?.addEventListener(`click`,()=>{this.close(),this.host.startFreeRide(this.host.profile.state.ride)})}renderGarage(r){let i=this.host.profile.state;r.innerHTML=`
      <div class="hub-sec-title">🚗 Tehran Garage — 7 Vehicles (Your Coins: 🪙 ${i.coins})</div>
      <div class="hub-grid">
        ${t.map(e=>{let t=i.unlockedRides.includes(e.id),n=i.ride===e.id,r=i.coins>=e.price;return`
            <div class="hub-card ${n?`equipped`:t?`done`:``}">
              <div class="top"><span class="emo">${e.emoji}</span><span class="tag">${n?`EQUIPPED`:t?`OWNED`:`🪙 ${e.price}`}</span></div>
              <div class="name">${e.name}</div>
              <div class="desc">${e.desc} (${e.flying?`✈️ Flying`:`🛣️ Street`})</div>
              <button type="button" class="hub-btn ${t?n?`gold`:`green`:``}" data-buy-ride="${e.id}" ${!t&&!r?`disabled`:``}>
                ${n?`🚗 Drive Now`:t?`Equip & Drive`:`Unlock · 🪙 ${e.price}`}
              </button>
            </div>
          `}).join(``)}
      </div>

      <div class="hub-sec-title">⚡ Stat Upgrades</div>
      <div class="hub-grid">
        ${n.map(e=>{let t=i.upgrades[e.key],n=e.costs.length,r=e.costs[t];return`
            <div class="hub-card ${t>=n?`done`:``}">
              <div class="top"><span class="emo">${e.emoji}</span><span class="tag">Lv.${t}/${n}</span></div>
              <div class="name">${e.name}</div>
              <div class="desc">${e.desc}</div>
              <button type="button" class="hub-btn gold" data-upg="${e.key}" ${t>=n||i.coins<r?`disabled`:``}>
                ${t>=n?`✅ MAXED`:`Upgrade · 🪙 ${r}`}
              </button>
            </div>
          `}).join(``)}
      </div>

      <div class="hub-sec-title">🌈 Custom Boost Trails</div>
      <div class="hub-grid">
        ${e.map(e=>{let t=i.unlockedTrails.includes(e.id),n=i.trail===e.id;return`
            <div class="hub-card ${n?`equipped`:``}">
              <div class="top"><span class="emo">${e.emoji}</span><span class="tag">${n?`ACTIVE`:t?`OWNED`:`🪙 ${e.price}`}</span></div>
              <div class="name">${e.name}</div>
              <button type="button" class="hub-btn ${t?`green`:``}" data-trail="${e.id}" ${!t&&i.coins<e.price?`disabled`:``}>
                ${n?`✅ Equipped`:t?`Equip`:`Unlock · 🪙 ${e.price}`}
              </button>
            </div>
          `}).join(``)}
      </div>
    `,r.querySelectorAll(`[data-buy-ride]`).forEach(e=>e.addEventListener(`click`,()=>{let t=e.dataset.buyRide;this.host.profile.buyRide(t)&&(this.close(),this.host.startFreeRide(t))})),r.querySelectorAll(`[data-upg]`).forEach(e=>e.addEventListener(`click`,()=>{this.host.profile.buyUpgrade(e.dataset.upg)})),r.querySelectorAll(`[data-trail]`).forEach(e=>e.addEventListener(`click`,()=>{this.host.profile.buyTrail(e.dataset.trail)}))}renderCoop(e){let t=this.host.coop;e.innerHTML=`
      <div class="hub-sec-title">👥 2-Player Online Co-Op (100% Free Peer-to-Peer!)</div>
      <div class="coop-box">
        <div class="coop-row">
          <label style="font-size:12px;color:#94a3b8">Your Pilot Name:</label>
          <input id="coop-name" type="text" value="${this.host.profile.state.name.replace(/"/g,`&quot;`)}" maxlength="18" />
          <button type="button" class="hub-btn sec" id="coop-save-name">Save</button>
        </div>
        <div class="coop-status">
          <b>Status:</b> ${t.statusText}
          ${t.roomCode?`<div style="margin-top:6px;color:#fde047">Room Code: <b>${t.roomCode}</b></div>`:``}
        </div>
        <div class="coop-row">
          <button type="button" class="hub-btn green" id="coop-create">🚀 Create Room for Brother</button>
          ${t.roomCode?`<button type="button" class="hub-btn gold" id="coop-copy">📋 Copy Invite Link</button>`:``}
          ${t.status===`idle`?``:`<button type="button" class="hub-btn red" id="coop-leave">Disconnect</button>`}
        </div>
        <div class="coop-row">
          <input id="coop-join-input" type="text" placeholder="Enter code e.g. TEHRAN-4821" value="${t.roomCode}" />
          <button type="button" class="hub-btn" id="coop-join">🔗 Join Room</button>
        </div>
        <div style="font-size:12px;color:#94a3b8">
          Tip: Both players see each other's vehicles live over Tehran, can send quick emotes (👋 🔥 🤖), launch shared fireworks, and team up against District Bosses together!
        </div>
      </div>
    `,e.querySelector(`#coop-save-name`)?.addEventListener(`click`,()=>{let t=e.querySelector(`#coop-name`);this.host.profile.setName(t.value),this.host.profile.toast(`✨`,`Pilot Name Saved: ${this.host.profile.state.name}`)}),e.querySelector(`#coop-create`)?.addEventListener(`click`,()=>{t.createRoom()}),e.querySelector(`#coop-copy`)?.addEventListener(`click`,async()=>{try{await navigator.clipboard.writeText(t.inviteUrl),this.host.profile.toast(`📋`,`Invite Link Copied!`,`Send it to your brother to join!`)}catch{this.host.profile.toast(`🔗`,`Share Code: ${t.roomCode}`)}}),e.querySelector(`#coop-leave`)?.addEventListener(`click`,()=>t.disconnect()),e.querySelector(`#coop-join`)?.addEventListener(`click`,()=>{let n=e.querySelector(`#coop-join-input`);t.joinRoom(n.value)})}renderTrophies(e){let t=this.host.profile;e.innerHTML=`
      <div class="coop-row" style="margin-bottom:12px">
        <button type="button" class="hub-btn ${this.host.music.playing?`green`:``}" id="hub-music-tog">
          ${this.host.music.playing?`🔊 Retro Arcade Music: ON`:`🎵 Turn On Retro Arcade Music`}
        </button>
        ${this.installPrompt?`<button type="button" class="hub-btn gold" id="hub-pwa">📲 Install Mobile App (PWA)</button>`:``}
      </div>
      <div class="hub-sec-title">🏅 Tehran Trophies (${t.state.achievements.length}/${r.length}) · XP: ${t.state.xp}</div>
      <div class="hub-grid">
        ${r.map(e=>{let n=t.state.achievements.includes(e.id);return`
            <div class="hub-card ${n?`done`:``}">
              <div class="top"><span class="emo">${n?e.emoji:`🔒`}</span><span class="tag">${n?`✅ UNLOCKED`:`+${e.reward} 🪙`}</span></div>
              <div class="name">${e.name}</div>
              <div style="font-size:11px;color:#38bdf8" dir="rtl">${e.fa}</div>
              <div class="desc">${e.desc}</div>
            </div>
          `}).join(``)}
      </div>
    `,e.querySelector(`#hub-music-tog`)?.addEventListener(`click`,()=>{this.host.music.toggle()}),e.querySelector(`#hub-pwa`)?.addEventListener(`click`,async()=>{this.installPrompt&&(await this.installPrompt.prompt(),this.installPrompt=null,this.renderModal())})}};export{o as TehranGameHub};