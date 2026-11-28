import{a as e}from"./camera.DoXaHtHr.js";var t=[[35.7764,51.4141,`Valiasr South Gate`],[35.7782,51.4133,`Valiasr Plane Trees`],[35.7802,51.4126,`Mellat North Curve`],[35.7808,51.4105,`Mellat Cineplex Straight`],[35.7793,51.4094,`Mellat Lake Bend`],[35.7774,51.4104,`Park Fountain Chicane`],[35.7768,51.4123,`Niayesh Overpass`],[35.7786,51.4128,`FINISH · Mellat Plaza!`]],n=[[35.7788,51.4128,`Mellat Park Main Gate`],[35.7807,51.4105,`Mellat Cineplex`],[35.7779,51.4107,`Mellat Lake Boathouse`],[35.7765,51.414,`Valiasr & Niayesh`],[35.7812,51.4135,`Jordan Boulevard`],[35.7796,51.4152,`Africa (Jordan) Towers`],[35.7755,51.4119,`Sabet Pasal Palace`],[35.7784,51.4091,`Mellat West Lawn`]],r=`
#modes-hud {
  position: fixed; z-index: 16; left: 50%; top: calc(12px + env(safe-area-inset-top, 0px));
  transform: translateX(-50%); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center;
  padding: 9px 15px; border-radius: 16px;
  background: rgba(15, 23, 42, 0.94); backdrop-filter: blur(10px);
  border: 1.5px solid rgba(250, 204, 21, 0.65); color: #fff;
  box-shadow: 0 8px 28px rgba(0,0,0,0.45);
  font: 700 13px/1.3 ui-sans-serif, system-ui, sans-serif;
  max-width: calc(100vw - 24px);
}
#modes-hud[hidden] { display: none; }
#modes-hud .pill { padding: 2px 9px; border-radius: 999px; background: #facc15; color: #0f172a; font-weight: 800; }
#modes-hud .cyan { color: #38bdf8; }
#modes-hud .green { color: #4ade80; }
#modes-hud button {
  border: 0; border-radius: 999px; padding: 4px 10px; cursor: pointer;
  background: rgba(255,255,255,0.16); color: #fff; font: 700 12px ui-sans-serif, sans-serif;
}
#modes-modal {
  position: fixed; z-index: 22; left: 50%; top: 50%; transform: translate(-50%, -50%);
  width: min(370px, calc(100vw - 32px)); padding: 20px; border-radius: 20px; text-align: center;
  background: rgba(15, 23, 42, 0.97); backdrop-filter: blur(14px); color: #fff;
  border: 2px solid rgba(250, 204, 21, 0.75); box-shadow: 0 18px 48px rgba(0,0,0,0.65);
  font: 600 14px/1.45 ui-sans-serif, system-ui, sans-serif;
}
#modes-modal[hidden] { display: none; }
#modes-modal h2 { margin: 0 0 6px; font-size: 22px; }
#modes-modal .medal { font-size: 44px; margin: 4px 0; }
#modes-modal .meta { font-size: 13px; color: #cbd5e1; margin-bottom: 14px; }
#modes-modal .btns { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
#modes-modal button {
  border: 0; border-radius: 12px; padding: 10px 15px; cursor: pointer; font: 700 13px ui-sans-serif, sans-serif;
  background: linear-gradient(90deg, #f59e0b, #ef4444); color: #fff;
}
#modes-modal button.sec { background: rgba(255,255,255,0.14); }
body.video #modes-hud, body.video #modes-modal { display: none; }
`,i=class{host;mode=`none`;hud;modal;gates=[];gateIdx=0;raceElapsed=0;taxiTime=0;taxiScore=0;taxiCombo=1;taxiFares=0;taxiStage=`pickup`;taxiTarget=null;pops=[];t=0;audioCtx=null;constructor(e){this.host=e;let t=document.createElement(`style`);t.textContent=r,document.head.appendChild(t),this.hud=document.createElement(`div`),this.hud.id=`modes-hud`,this.hud.hidden=!0,document.body.appendChild(this.hud),this.modal=document.createElement(`div`),this.modal.id=`modes-modal`,this.modal.hidden=!0,document.body.appendChild(this.modal),window.addEventListener(`keydown`,e=>{e.key===`Escape`&&this.mode!==`none`&&this.stop()})}beep(e,t,n=.16){try{let r=window.AudioContext||window.webkitAudioContext;this.audioCtx||=new r;let i=this.audioCtx.currentTime,a=this.audioCtx.createOscillator(),o=this.audioCtx.createGain();a.type=`triangle`,a.frequency.setValueAtTime(e,i),a.frequency.exponentialRampToValueAtTime(t,i+n),o.gain.setValueAtTime(.001,i),o.gain.linearRampToValueAtTime(.05,i+.015),o.gain.exponentialRampToValueAtTime(.001,i+n),a.connect(o),o.connect(this.audioCtx.destination),a.start(i),a.stop(i+n+.02)}catch{}}startRace(){this.host.onBeforeStart?.(),this.mode=`race`,this.modal.hidden=!0,this.hud.hidden=!1,this.host.setHideFreeMission(!0),this.gates=t.map(([t,n,r])=>{let[i,a]=e(t,n,1470);return{x:i,y:a,name:r}}),this.gateIdx=0,this.raceElapsed=0;let n=e(35.7756,51.4146,1470),r=this.host.profile.state.ride;this.host.startRideAt(r,n[0],n[1]),this.pops.push({x:n[0],y:n[1]-25,text:`🏁 GO! VALIASR RACE!`,color:`#facc15`,t:this.t}),this.beep(523,1046,.25),this.renderHud()}startCrazyTaxi(){this.host.onBeforeStart?.(),this.mode=`crazy-taxi`,this.modal.hidden=!0,this.hud.hidden=!1,this.host.setHideFreeMission(!0),this.taxiTime=90,this.taxiScore=0,this.taxiCombo=1,this.taxiFares=0,this.taxiStage=`pickup`;let t=e(35.7788,51.4128,1470),n=this.host.profile.state.ride;this.host.startRideAt(n,t[0],t[1]),this.pickNextTaxiTarget(t[0],t[1]),this.pops.push({x:t[0],y:t[1]-25,text:`🚕 CRAZY TAXI! 90s GO!`,color:`#facc15`,t:this.t}),this.beep(440,880,.25),this.renderHud()}stop(){this.mode=`none`,this.hud.hidden=!0,this.modal.hidden=!0,this.host.setHideFreeMission(!1)}pickNextTaxiTarget(t,r){let i=n.map(([n,i,a])=>{let[o,s]=e(n,i,1470);return{x:o,y:s,name:a,d:Math.hypot(o-t,s-r)}}).filter(e=>e.d>140),a=i[Math.floor(Math.random()*i.length)]??{x:t+180,y:r-80,name:`Valiasr St`};this.taxiTarget={x:a.x,y:a.y,name:a.name}}renderHud(){if(this.mode===`race`){let e=this.gates[this.gateIdx];this.hud.innerHTML=`
        <span class="pill">🏁 VALIASR RACE</span>
        <span>⏱️ ${this.raceElapsed.toFixed(1)}s</span>
        <span class="cyan">Gate ${this.gateIdx+1}/${this.gates.length}: ${e?.name??``}</span>
        <button type="button" data-act="stop">✕ Quit</button>
      `}else if(this.mode===`crazy-taxi`)this.hud.innerHTML=`
        <span class="pill">🚕 CRAZY TAXI</span>
        <span>⏱️ ${Math.ceil(this.taxiTime)}s</span>
        <span class="green">Score: ${this.taxiScore} (${this.taxiCombo}×)</span>
        <span class="cyan">${this.taxiStage===`pickup`?`🙋 Pickup`:`🏁 Drop-off`}: ${this.taxiTarget?.name??``}</span>
        <button type="button" data-act="stop">✕ Quit</button>
      `;else return;this.hud.querySelector(`[data-act="stop"]`)?.addEventListener(`click`,()=>this.stop())}finishRace(){let e=this.raceElapsed,t=e<34?`🥇 GOLD`:e<48?`🥈 SILVER`:`🥉 BRONZE`,n=e<34?180:e<48?110:65;this.host.profile.recordRace(e,n),this.host.launchVictoryFireworks(),this.mode=`none`,this.hud.hidden=!0,this.host.setHideFreeMission(!1),this.modal.hidden=!1,this.modal.innerHTML=`
      <h2>🏁 VALIASR RACE COMPLETE!</h2>
      <div class="medal">${t}</div>
      <div class="meta">Time: <b>${e.toFixed(1)}s</b> · Best: <b>${this.host.profile.state.bestRaceTime}s</b> · Reward: <b>+${n} 🪙</b></div>
      <div class="btns">
        <button type="button" data-act="again">🏁 Race Again</button>
        <button type="button" class="sec" data-act="close">Close</button>
      </div>
    `,this.modal.querySelector(`[data-act="again"]`)?.addEventListener(`click`,()=>this.startRace()),this.modal.querySelector(`[data-act="close"]`)?.addEventListener(`click`,()=>{this.modal.hidden=!0})}finishCrazyTaxi(){let e=this.taxiScore,t=Math.max(40,Math.round(e*.45));this.host.profile.recordCrazyTaxi(e,t),this.host.launchVictoryFireworks(),this.mode=`none`,this.hud.hidden=!0,this.host.setHideFreeMission(!1),this.modal.hidden=!1,this.modal.innerHTML=`
      <h2>🚕 CRAZY TAXI FINISH!</h2>
      <div class="medal">${e>=450?`🏆 LEGEND`:e>=250?`⭐ PRO CABBY`:`🚕 NICE RUN`}</div>
      <div class="meta">Score: <b>${e}</b> · Fares: <b>${this.taxiFares}</b> · Reward: <b>+${t} 🪙</b></div>
      <div class="btns">
        <button type="button" data-act="again">🚕 Play Again</button>
        <button type="button" class="sec" data-act="close">Close</button>
      </div>
    `,this.modal.querySelector(`[data-act="again"]`)?.addEventListener(`click`,()=>this.startCrazyTaxi()),this.modal.querySelector(`[data-act="close"]`)?.addEventListener(`click`,()=>{this.modal.hidden=!0})}step(e){if(e=Math.min(e,.05),this.t+=e,this.pops=this.pops.filter(e=>this.t-e.t<1.5),this.mode===`none`)return;let t=this.host.getPlayerArtPos(),n=52+this.host.profile.magnetBonus*.5;if(this.mode===`race`){this.raceElapsed+=e;let r=this.gates[this.gateIdx];if(t&&r&&Math.hypot(t[0]-r.x,t[1]-r.y)<n&&(this.gateIdx++,this.host.giveSpeedBoost(1.5),this.host.burstFirework(r.x,r.y-16),this.beep(660+this.gateIdx*55,1100+this.gateIdx*40,.16),this.pops.push({x:r.x,y:r.y-24,text:`⚡ GATE ${this.gateIdx}/${this.gates.length}! BOOST!`,color:`#4ade80`,t:this.t}),this.gateIdx>=this.gates.length)){this.finishRace();return}this.renderHud()}else if(this.mode===`crazy-taxi`){if(this.taxiTime-=e,this.taxiTime<=0){this.finishCrazyTaxi();return}if(t&&this.taxiTarget&&Math.hypot(t[0]-this.taxiTarget.x,t[1]-this.taxiTarget.y)<n){if(this.taxiStage===`pickup`)this.taxiStage=`dropoff`,this.beep(587,880,.14),this.pops.push({x:this.taxiTarget.x,y:this.taxiTarget.y-22,text:`🙋 VIP ON BOARD! GO!`,color:`#38bdf8`,t:this.t});else{this.taxiFares++;let e=100*this.taxiCombo;this.taxiScore+=e,this.taxiCombo=Math.min(5,this.taxiCombo+1),this.taxiTime=Math.min(99,this.taxiTime+8),this.taxiStage=`pickup`,this.host.burstFirework(this.taxiTarget.x,this.taxiTarget.y-18),this.beep(740,1320,.2),this.pops.push({x:this.taxiTarget.x,y:this.taxiTarget.y-24,text:`💰 +${e} PTS · +8s!`,color:`#facc15`,t:this.t})}this.pickNextTaxiTarget(t[0],t[1])}this.renderHud()}}draw(e,t,n){if(this.mode===`none`&&!this.pops.length)return;let r=this.host.getPlayerArtPos(),i=(i,a,o,s)=>{let[c,l]=t(i,a),u=1+Math.sin(this.t*6)*.2;e.save(),e.strokeStyle=o,e.lineWidth=4*n,e.beginPath(),e.ellipse(c,l,28*u*n,15*u*n,0,0,Math.PI*2),e.stroke();let d=e.createLinearGradient(c,l,c,l-64*n);if(d.addColorStop(0,o),d.addColorStop(1,`rgba(0,0,0,0)`),e.globalAlpha=.4,e.fillStyle=d,e.fillRect(c-16*n,l-64*n,32*n,64*n),e.globalAlpha=1,e.font=`900 ${12*n}px ui-sans-serif, system-ui, sans-serif`,e.textAlign=`center`,e.lineWidth=3*n,e.strokeStyle=`rgba(15,23,42,0.92)`,e.fillStyle=`#fff`,e.strokeText(s,c,l-38*n),e.fillText(s,c,l-38*n),e.restore(),r){let[i,a]=t(r[0],r[1]),s=Math.atan2(l-a,c-i),u=i+Math.cos(s)*34*n,d=a+Math.sin(s)*24*n;e.save(),e.translate(u,d),e.rotate(s),e.fillStyle=o,e.strokeStyle=`#0f172a`,e.lineWidth=1.6*n,e.beginPath(),e.moveTo(11*n,0),e.lineTo(-6*n,-6*n),e.lineTo(-6*n,6*n),e.closePath(),e.fill(),e.stroke(),e.restore()}};if(this.mode===`race`){let r=this.gates[this.gateIdx],a=this.gates[this.gateIdx+1];if(a){let[r,i]=t(a.x,a.y);e.save(),e.globalAlpha=.45,e.strokeStyle=`#38bdf8`,e.lineWidth=2.5*n,e.beginPath(),e.ellipse(r,i,22*n,12*n,0,0,Math.PI*2),e.stroke(),e.restore()}r&&i(r.x,r.y,this.gateIdx===this.gates.length-1?`#facc15`:`#4ade80`,`🏁 GATE ${this.gateIdx+1}/${this.gates.length}`)}else this.mode===`crazy-taxi`&&this.taxiTarget&&i(this.taxiTarget.x,this.taxiTarget.y,this.taxiStage===`pickup`?`#22d3ee`:`#4ade80`,this.taxiStage===`pickup`?`🙋 VIP · ${this.taxiTarget.name}`:`🏁 DROP-OFF · ${this.taxiTarget.name}`);for(let r of this.pops){let i=this.t-r.t,[a,o]=t(r.x,r.y);e.save(),e.globalAlpha=Math.max(0,1-i/1.5),e.font=`900 ${14*n}px ui-sans-serif, system-ui, sans-serif`,e.textAlign=`center`,e.lineWidth=3.5*n,e.strokeStyle=`rgba(15,23,42,0.92)`,e.fillStyle=r.color,e.strokeText(r.text,a,o-(18+i*34)*n),e.fillText(r.text,a,o-(18+i*34)*n),e.restore()}}};export{i as TehranModes};