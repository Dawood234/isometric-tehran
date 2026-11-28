/**
 * Isometric Tehran · Game Hub ("مرکز بازی تهران ایزومتریک") — Press "H" or click 🎮 PLAY!
 * 5-tab full game hub:
 *   1. ⚔️ Campaign  — 4-District Boss Campaign (Mellat Park → Tabiat Bridge → Milad Tower → Azadi Square)
 *   2. 🕹️ Arcade    — Valiasr Race, Crazy Taxi (90s), Coin Rush (60s), Scavenger Hunt, Fireworks, UFO, Airdrop, Party
 *   3. 🔧 Garage    — Spend Tehran Coins (🪙) on 7 Vehicles, 4 Neon Trails & 4 Stat Upgrades
 *   4. 👥 2P Co-Op  — Create/Join free P2P Room Code (e.g. TEHRAN-4821) + copy invite link + quick emotes
 *   5. 🏅 Trophies  — 16 Tehran Achievements, Player Level/XP, Arcade Synth Music toggle & Mobile PWA Install
 */
import {
  ACHIEVEMENTS, PETS, RIDES, TRAILS, UPGRADES,
  type ArcadeMusic, type BossId, type GameProfile, type PetId, type RideKind, type TrailKind, type UpgradeKey,
} from "./profile.ts";
import { BOSS_STAGES } from "./boss.ts";
import type { TehranCoop } from "./coop.ts";
declare const __BASE_PATH__: string;

export interface HubHost {
  profile: GameProfile;
  music: ArcadeMusic;
  coop: TehranCoop;
  startBoss(id: BossId): void;
  startRace(): void;
  startCrazyTaxi(): void;
  startObby(): void;
  focusTycoon(): void;
  startCoinRush(): void;
  startScavenger(): void;
  startFreeRide(ride: RideKind): void;
  triggerFireworks(): void;
  triggerUfo(): void;
  triggerAirdrop(): void;
  toggleParty(): void;
}

type TabId = "campaign" | "arcade" | "garage" | "pets" | "coop" | "trophies";

const CSS = `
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
`;

export class TehranGameHub {
  private bar: HTMLDivElement;
  private launchBtn: HTMLButtonElement;
  private musicBtn: HTMLButtonElement;
  private backdrop: HTMLDivElement;
  private modal: HTMLDivElement;
  private tab: TabId = "campaign";
  private openState = false;
  private installPrompt: { prompt(): Promise<void> } | null = null;

  constructor(private host: HubHost) {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    this.bar = document.createElement("div");
    this.bar.id = "hub-bar";
    this.launchBtn = document.createElement("button");
    this.launchBtn.id = "hub-launch";
    this.launchBtn.type = "button";
    this.launchBtn.title = "Open Isometric Tehran Game Hub (H)";
    this.launchBtn.addEventListener("click", () => this.open("campaign"));

    this.musicBtn = document.createElement("button");
    this.musicBtn.id = "hub-music";
    this.musicBtn.type = "button";
    this.musicBtn.title = "Toggle Retro Tehran Arcade Music";
    this.musicBtn.textContent = "🎵";
    this.musicBtn.addEventListener("click", () => {
      this.host.music.toggle();
      this.renderBar();
    });

    const bloxLink = document.createElement("a");
    bloxLink.id = "hub-blox";
    bloxLink.href = `${typeof __BASE_PATH__ !== "undefined" ? __BASE_PATH__ : ""}/`;
    bloxLink.textContent = "🧱 3D Blox";
    bloxLink.style.cssText = "text-decoration:none;border:1.5px solid rgba(74,222,128,0.75);border-radius:999px;padding:7px 12px;background:rgba(15,23,42,0.92);color:#4ade80;font:800 12.5px/1 ui-sans-serif,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,0.38);";
    this.bar.append(bloxLink, this.launchBtn, this.musicBtn);
    document.body.appendChild(this.bar);

    this.backdrop = document.createElement("div");
    this.backdrop.id = "hub-backdrop";
    this.backdrop.hidden = true;
    this.backdrop.addEventListener("click", (e) => { if (e.target === this.backdrop) this.close(); });

    this.modal = document.createElement("div");
    this.modal.id = "hub-modal";
    this.backdrop.appendChild(this.modal);
    document.body.appendChild(this.backdrop);

    window.addEventListener("keydown", (e) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea")) return;
      if (e.key.toLowerCase() === "h") { e.preventDefault(); this.openState ? this.close() : this.open(); }
      if (e.key === "Escape" && this.openState) this.close();
    });

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      this.installPrompt = e as unknown as { prompt(): Promise<void> };
      if (this.openState) this.renderModal();
    });

    host.profile.onChange(() => { this.renderBar(); if (this.openState) this.renderModal(); });
    host.music.onChange(() => { this.renderBar(); if (this.openState) this.renderModal(); });
    host.coop.onChange(() => { if (this.openState && this.tab === "coop") this.renderModal(); });

    this.renderBar();
  }

  /** Hide the top-center hub bar while a Boss/Race HUD occupies top-center. */
  setCompact(compact: boolean) {
    this.bar.hidden = compact;
  }

  open(tab?: TabId) {
    if (tab) this.tab = tab;
    this.openState = true;
    this.backdrop.hidden = false;
    this.renderModal();
  }

  close() {
    this.openState = false;
    this.backdrop.hidden = true;
  }

  private renderBar() {
    const p = this.host.profile;
    this.launchBtn.innerHTML = `<span>🎮 PLAY HUB</span><span class="coin-pill">🪙 ${p.state.coins}</span>`;
    this.musicBtn.classList.toggle("on", this.host.music.playing);
    this.musicBtn.textContent = this.host.music.playing ? "🔊" : "🎵";
  }

  private renderModal() {
    const p = this.host.profile;
    const tabs: Array<[TabId, string]> = [
      ["campaign", `⚔️ Campaign (${p.state.bossCleared.length}/4)`],
      ["arcade", "🕹️ Arcade"],
      ["garage", "🔧 Garage"],
      ["pets", `🐾 Pets (${p.state.unlockedPets.length}/${PETS.length})`],
      ["coop", `👥 2P Co-Op${this.host.coop.status === "connected" ? " 🟢" : ""}`],
      ["trophies", `🏅 Trophies (${p.state.achievements.length}/${ACHIEVEMENTS.length})`],
    ];

    this.modal.innerHTML = `
      <div class="hub-head">
        <div class="hub-title">
          <span style="font-size:28px">🎮</span>
          <div>
            <h2>ISOMETRIC TEHRAN · ARCADE</h2>
            <div class="fa" dir="rtl">بازی تهران ایزومتریک · Lv.${p.level} ${p.title}</div>
          </div>
        </div>
        <div class="hub-stats">
          <span class="hub-chip gold">🪙 ${p.state.coins}</span>
          <span class="hub-chip">⭐ Lv.${p.level}</span>
          <button type="button" class="hub-close" data-act="close" title="Close (Esc)">✕</button>
        </div>
      </div>
      <div class="hub-tabs">
        ${tabs.map(([id, label]) => `<button type="button" class="${this.tab === id ? "on" : ""}" data-tab="${id}">${label}</button>`).join("")}
      </div>
      <div class="hub-body" id="hub-body"></div>
    `;
    this.modal.querySelector('[data-act="close"]')?.addEventListener("click", () => this.close());
    this.modal.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((b) =>
      b.addEventListener("click", () => { this.tab = b.dataset.tab as TabId; this.renderModal(); }));

    const body = this.modal.querySelector("#hub-body") as HTMLDivElement;
    if (this.tab === "campaign") this.renderCampaign(body);
    else if (this.tab === "arcade") this.renderArcade(body);
    else if (this.tab === "garage") this.renderGarage(body);
    else if (this.tab === "pets") this.renderPets(body);
    else if (this.tab === "coop") this.renderCoop(body);
    else this.renderTrophies(body);
  }

  private renderCampaign(body: HTMLDivElement) {
    const p = this.host.profile.state;
    body.innerHTML = `
      <div class="hub-sec-title">⚔️ 4-District Tehran Boss Campaign — Defend the City!</div>
      <div class="hub-grid">
        ${BOSS_STAGES.map((b) => {
          const cleared = p.bossCleared.includes(b.id);
          const best = p.bossBestTimes[b.id];
          return `
            <div class="hub-card ${cleared ? "done" : ""}">
              <div class="top"><span class="emo">${b.emoji}</span><span class="tag">${cleared ? `✅ ${best}s` : `STAGE ${b.stage}`}</span></div>
              <div class="name">${b.name}</div>
              <div style="font-size:11.5px;color:#38bdf8" dir="rtl">${b.fa}</div>
              <div class="desc">${b.desc}</div>
              <div style="font-size:11.5px;color:#fde047">HP: ${b.hp} · Reward: +${b.reward} 🪙</div>
              <button type="button" class="hub-btn red" data-boss="${b.id}">⚔️ Fight at ${b.district}</button>
            </div>
          `;
        }).join("")}
      </div>
    `;
    body.querySelectorAll<HTMLButtonElement>("[data-boss]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const id = btn.dataset.boss as BossId;
        this.close();
        this.host.startBoss(id);
        this.host.coop.sendBossStart(id);
      }));
  }

  private renderArcade(body: HTMLDivElement) {
    const p = this.host.profile.state;
    body.innerHTML = `
      <div class="hub-sec-title">🕹️ Replayable Tehran Mini-Games (incl. Roblox Pack!)</div>
      <div class="hub-grid">
        <div class="hub-card">
          <div class="top"><span class="emo">🏃</span><span class="tag">${p.bestObbyTime ? `Best ${p.bestObbyTime}s` : "OBBY PARKOUR"}</span></div>
          <div class="name">Mellat Sky Obby</div>
          <div class="desc">9 floating neon stages over Mellat Park! Dodge spinning 🔴 kill-lasers, hit ⚡ boost pads & grab the 👑 Crown!</div>
          <button type="button" class="hub-btn" style="background:linear-gradient(90deg,#ec4899,#8b5cf6)" data-mode="obby">🏃 Play Sky Obby</button>
        </div>
        <div class="hub-card">
          <div class="top"><span class="emo">🏭</span><span class="tag">TYCOON Lv.${p.tycoonLevel}/4</span></div>
          <div class="name">Mellat Arcade Tycoon</div>
          <div class="desc">Drive over glowing green pads in Mellat Park to build Coin Droppers & Neon Tower HQ for passive 🪙!</div>
          <button type="button" class="hub-btn green" data-mode="tycoon">🏭 Visit Tycoon Base</button>
        </div>
        <div class="hub-card">
          <div class="top"><span class="emo">🏁</span><span class="tag">${p.bestRaceTime ? `Best ${p.bestRaceTime}s` : "TIME TRIAL"}</span></div>
          <div class="name">Valiasr Street Race</div>
          <div class="desc">Blast through 8 holographic speed-boost gates around Valiasr & Mellat Park for Gold!</div>
          <button type="button" class="hub-btn green" data-mode="race">🏁 Start Race</button>
        </div>
        <div class="hub-card">
          <div class="top"><span class="emo">🚕</span><span class="tag">${p.bestCrazyTaxi ? `Best ${p.bestCrazyTaxi}` : "90s BLITZ"}</span></div>
          <div class="name">Crazy Taxi Tehran</div>
          <div class="desc">90-second VIP passenger blitz! Chain 5× combos & earn +8s time bonuses + big coins.</div>
          <button type="button" class="hub-btn gold" data-mode="crazy">🚕 Start Crazy Taxi</button>
        </div>
        <div class="hub-card">
          <div class="top"><span class="emo">🪙</span><span class="tag">${p.bestCoinRush ? `Best ${p.bestCoinRush}` : "60s RUSH"}</span></div>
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
    `;
    body.querySelector('[data-mode="obby"]')?.addEventListener("click", () => { this.close(); this.host.startObby(); });
    body.querySelector('[data-mode="tycoon"]')?.addEventListener("click", () => { this.close(); this.host.focusTycoon(); });
    body.querySelector('[data-mode="race"]')?.addEventListener("click", () => { this.close(); this.host.startRace(); });
    body.querySelector('[data-mode="crazy"]')?.addEventListener("click", () => { this.close(); this.host.startCrazyTaxi(); });
    body.querySelector('[data-mode="coins"]')?.addEventListener("click", () => { this.close(); this.host.startCoinRush(); });
    body.querySelector('[data-mode="hunt"]')?.addEventListener("click", () => { this.close(); this.host.startScavenger(); });
    body.querySelector('[data-toy="fw"]')?.addEventListener("click", () => { this.close(); this.host.triggerFireworks(); });
    body.querySelector('[data-toy="ufo"]')?.addEventListener("click", () => { this.close(); this.host.triggerUfo(); });
    body.querySelector('[data-toy="drop"]')?.addEventListener("click", () => { this.close(); this.host.triggerAirdrop(); });
    body.querySelector('[data-toy="party"]')?.addEventListener("click", () => { this.close(); this.host.toggleParty(); });
    body.querySelector('[data-toy="roam"]')?.addEventListener("click", () => { this.close(); this.host.startFreeRide(this.host.profile.state.ride); });
  }

  private renderGarage(body: HTMLDivElement) {
    const p = this.host.profile.state;
    body.innerHTML = `
      <div class="hub-sec-title">🚗 Tehran Garage — 7 Vehicles (Your Coins: 🪙 ${p.coins})</div>
      <div class="hub-grid">
        ${RIDES.map((r) => {
          const owned = p.unlockedRides.includes(r.id);
          const active = p.ride === r.id;
          const canBuy = p.coins >= r.price;
          return `
            <div class="hub-card ${active ? "equipped" : owned ? "done" : ""}">
              <div class="top"><span class="emo">${r.emoji}</span><span class="tag">${active ? "EQUIPPED" : owned ? "OWNED" : `🪙 ${r.price}`}</span></div>
              <div class="name">${r.name}</div>
              <div class="desc">${r.desc} (${r.flying ? "✈️ Flying" : "🛣️ Street"})</div>
              <button type="button" class="hub-btn ${owned ? (active ? "gold" : "green") : ""}" data-buy-ride="${r.id}" ${!owned && !canBuy ? "disabled" : ""}>
                ${active ? "🚗 Drive Now" : owned ? "Equip & Drive" : `Unlock · 🪙 ${r.price}`}
              </button>
            </div>
          `;
        }).join("")}
      </div>

      <div class="hub-sec-title">⚡ Stat Upgrades</div>
      <div class="hub-grid">
        ${UPGRADES.map((u) => {
          const lv = p.upgrades[u.key];
          const max = u.costs.length;
          const cost = u.costs[lv];
          return `
            <div class="hub-card ${lv >= max ? "done" : ""}">
              <div class="top"><span class="emo">${u.emoji}</span><span class="tag">Lv.${lv}/${max}</span></div>
              <div class="name">${u.name}</div>
              <div class="desc">${u.desc}</div>
              <button type="button" class="hub-btn gold" data-upg="${u.key}" ${lv >= max || p.coins < cost ? "disabled" : ""}>
                ${lv >= max ? "✅ MAXED" : `Upgrade · 🪙 ${cost}`}
              </button>
            </div>
          `;
        }).join("")}
      </div>

      <div class="hub-sec-title">🌈 Custom Boost Trails</div>
      <div class="hub-grid">
        ${TRAILS.map((tr) => {
          const owned = p.unlockedTrails.includes(tr.id);
          const active = p.trail === tr.id;
          return `
            <div class="hub-card ${active ? "equipped" : ""}">
              <div class="top"><span class="emo">${tr.emoji}</span><span class="tag">${active ? "ACTIVE" : owned ? "OWNED" : `🪙 ${tr.price}`}</span></div>
              <div class="name">${tr.name}</div>
              <button type="button" class="hub-btn ${owned ? "green" : ""}" data-trail="${tr.id}" ${!owned && p.coins < tr.price ? "disabled" : ""}>
                ${active ? "✅ Equipped" : owned ? "Equip" : `Unlock · 🪙 ${tr.price}`}
              </button>
            </div>
          `;
        }).join("")}
      </div>
    `;

    body.querySelectorAll<HTMLButtonElement>("[data-buy-ride]").forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.dataset.buyRide as RideKind;
        if (this.host.profile.buyRide(id)) {
          this.close();
          this.host.startFreeRide(id);
        }
      }));
    body.querySelectorAll<HTMLButtonElement>("[data-upg]").forEach((b) =>
      b.addEventListener("click", () => { this.host.profile.buyUpgrade(b.dataset.upg as UpgradeKey); }));
    body.querySelectorAll<HTMLButtonElement>("[data-trail]").forEach((b) =>
      b.addEventListener("click", () => { this.host.profile.buyTrail(b.dataset.trail as TrailKind); }));
  }

  private renderPets(body: HTMLDivElement) {
    const p = this.host.profile.state;
    const canHatch = p.coins >= 120;
    body.innerHTML = `
      <div class="hub-sec-title">🥚 Tehran Pet Eggs — Hatch & Equip Floating Companions!</div>
      <div class="coop-row" style="margin-bottom:14px">
        <button type="button" class="hub-btn gold" id="hub-hatch-egg" ${!canHatch ? "disabled" : ""}>
          🥚 Hatch Mystery Pet Egg · 🪙 120
        </button>
        <span style="font-size:12px;color:#94a3b8">Pets orbit your ride & boost your Coins + Boss Damage!</span>
      </div>
      <div class="hub-grid">
        ${PETS.map((pet) => {
          const owned = p.unlockedPets.includes(pet.id);
          const equipped = p.equippedPet === pet.id;
          return `
            <div class="hub-card ${equipped ? "equipped" : owned ? "done" : ""}">
              <div class="top"><span class="emo">${owned ? pet.emoji : "🥚"}</span><span class="tag" style="color:${pet.color}">${pet.rarity}</span></div>
              <div class="name">${owned ? pet.name : "??? Mystery Pet"}</div>
              <div style="font-size:11px;color:#38bdf8" dir="rtl">${owned ? pet.fa : "تخم‌مرغ مرموز"}</div>
              <div class="desc">🪙 ${pet.coinMult}× Coins · 🔫 ${pet.dmgMult}× Boss Dmg</div>
              ${owned
                ? `<button type="button" class="hub-btn ${equipped ? "gold" : "green"}" data-equip-pet="${pet.id}">${equipped ? "✅ Equipped" : "Equip Pet"}</button>`
                : `<button type="button" class="hub-btn sec" disabled>🔒 Hatch Egg</button>`}
            </div>
          `;
        }).join("")}
      </div>
    `;
    body.querySelector("#hub-hatch-egg")?.addEventListener("click", () => {
      this.host.profile.hatchEgg(120);
    });
    body.querySelectorAll<HTMLButtonElement>("[data-equip-pet]").forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.dataset.equipPet as PetId;
        this.host.profile.equipPet(p.equippedPet === id ? null : id);
      }));
  }

  private renderCoop(body: HTMLDivElement) {
    const c = this.host.coop;
    const name = this.host.profile.state.name;
    body.innerHTML = `
      <div class="hub-sec-title">👥 2-Player Online Co-Op (100% Free Peer-to-Peer!)</div>
      <div class="coop-box">
        <div class="coop-row">
          <label style="font-size:12px;color:#94a3b8">Your Pilot Name:</label>
          <input id="coop-name" type="text" value="${name.replace(/"/g, "&quot;")}" maxlength="18" />
          <button type="button" class="hub-btn sec" id="coop-save-name">Save</button>
        </div>
        <div class="coop-status">
          <b>Status:</b> ${c.statusText}
          ${c.roomCode ? `<div style="margin-top:6px;color:#fde047">Room Code: <b>${c.roomCode}</b></div>` : ""}
        </div>
        <div class="coop-row">
          <button type="button" class="hub-btn green" id="coop-create">🚀 Create Room for Friend</button>
          ${c.roomCode ? `<button type="button" class="hub-btn gold" id="coop-copy">📋 Copy Invite Link</button>` : ""}
          ${c.status !== "idle" ? `<button type="button" class="hub-btn red" id="coop-leave">Disconnect</button>` : ""}
        </div>
        <div class="coop-row">
          <input id="coop-join-input" type="text" placeholder="Enter code e.g. TEHRAN-4821" value="${c.roomCode}" />
          <button type="button" class="hub-btn" id="coop-join">🔗 Join Room</button>
        </div>
        <div style="font-size:12px;color:#94a3b8">
          Tip: Both players see each other's vehicles live over Tehran, can send quick emotes (👋 🔥 🤖), launch shared fireworks, and team up against District Bosses together!
        </div>
      </div>
    `;
    body.querySelector("#coop-save-name")?.addEventListener("click", () => {
      const inp = body.querySelector("#coop-name") as HTMLInputElement;
      this.host.profile.setName(inp.value);
      this.host.profile.toast("✨", `Pilot Name Saved: ${this.host.profile.state.name}`);
    });
    body.querySelector("#coop-create")?.addEventListener("click", () => { void c.createRoom(); });
    body.querySelector("#coop-copy")?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(c.inviteUrl); this.host.profile.toast("📋", "Invite Link Copied!", "Send it to your friend to join!"); }
      catch { this.host.profile.toast("🔗", `Share Code: ${c.roomCode}`); }
    });
    body.querySelector("#coop-leave")?.addEventListener("click", () => c.disconnect());
    body.querySelector("#coop-join")?.addEventListener("click", () => {
      const inp = body.querySelector("#coop-join-input") as HTMLInputElement;
      void c.joinRoom(inp.value);
    });
  }

  private renderTrophies(body: HTMLDivElement) {
    const p = this.host.profile;
    body.innerHTML = `
      <div class="coop-row" style="margin-bottom:12px">
        <button type="button" class="hub-btn ${this.host.music.playing ? "green" : ""}" id="hub-music-tog">
          ${this.host.music.playing ? "🔊 Retro Arcade Music: ON" : "🎵 Turn On Retro Arcade Music"}
        </button>
        ${this.installPrompt ? `<button type="button" class="hub-btn gold" id="hub-pwa">📲 Install Mobile App (PWA)</button>` : ""}
      </div>
      <div class="hub-sec-title">🏅 Tehran Trophies (${p.state.achievements.length}/${ACHIEVEMENTS.length}) · XP: ${p.state.xp}</div>
      <div class="hub-grid">
        ${ACHIEVEMENTS.map((a) => {
          const got = p.state.achievements.includes(a.id);
          return `
            <div class="hub-card ${got ? "done" : ""}">
              <div class="top"><span class="emo">${got ? a.emoji : "🔒"}</span><span class="tag">${got ? "✅ UNLOCKED" : `+${a.reward} 🪙`}</span></div>
              <div class="name">${a.name}</div>
              <div style="font-size:11px;color:#38bdf8" dir="rtl">${a.fa}</div>
              <div class="desc">${a.desc}</div>
            </div>
          `;
        }).join("")}
      </div>
    `;
    body.querySelector("#hub-music-tog")?.addEventListener("click", () => { this.host.music.toggle(); });
    body.querySelector("#hub-pwa")?.addEventListener("click", async () => {
      if (this.installPrompt) { await this.installPrompt.prompt(); this.installPrompt = null; this.renderModal(); }
    });
  }
}
