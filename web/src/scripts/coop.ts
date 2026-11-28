/**
 * 2-Player Online Co-Op over Free Peer-to-Peer WebRTC (PeerJS, $0 server cost!).
 *   - Create a room (e.g. TEHRAN-4821) and share the ?room= link with your brother
 *   - Fly/drive side-by-side across Tehran at 20 Hz with live vehicle sync (all 7 rides!)
 *   - Send quick emotes (👋 Salam!, 🔥 Race me!, 🤖 Boss time!, 🎆 Boom!)
 *   - Shared Fireworks & 2P Co-Op Boss Battle damage!
 */
import type { BossId, GameProfile, RideKind } from "./profile.ts";
import { TehranTaxi, type PlayerSyncState } from "./taxi.ts";

interface PeerConn {
  open: boolean;
  send(data: unknown): void;
  close(): void;
  on(event: string, cb: (arg?: unknown) => void): void;
}
interface PeerInstance {
  id: string;
  on(event: string, cb: (arg?: unknown) => void): void;
  connect(id: string): PeerConn;
  destroy(): void;
}
type PeerCtor = new (id?: string) => PeerInstance;

export interface CoopHost {
  enu2px: number[][];
  profile: GameProfile;
  getPlayerState(): PlayerSyncState | null;
  onRemoteFirework(x: number, y: number): void;
  onRemoteBossHit(bossId: BossId, dmg: number): void;
  onRemoteStartBoss(bossId: BossId): void;
}

interface RemotePeer {
  name: string;
  x: number;
  y: number;
  tx: number;
  ty: number;
  ang: number;
  ride: RideKind;
  emote?: { text: string; t: number };
}

type WireMsg =
  | { type: "pos"; name: string; x: number; y: number; ang: number; ride: RideKind }
  | { type: "emote"; name: string; text: string }
  | { type: "fw"; x: number; y: number }
  | { type: "boss-hit"; bossId: BossId; dmg: number }
  | { type: "boss-start"; bossId: BossId };

let peerCtorPromise: Promise<PeerCtor> | null = null;
function loadPeerJS(): Promise<PeerCtor> {
  if (peerCtorPromise) return peerCtorPromise;
  peerCtorPromise = new Promise((resolve, reject) => {
    const win = window as unknown as { Peer?: PeerCtor };
    if (win.Peer) { resolve(win.Peer); return; }
    const urls = [
      "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js",
      "https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js",
    ];
    let idx = 0;
    const tryNext = () => {
      if (idx >= urls.length) { peerCtorPromise = null; reject(new Error("Could not load PeerJS")); return; }
      const s = document.createElement("script");
      s.src = urls[idx++];
      s.async = true;
      s.onload = () => {
        if (win.Peer) resolve(win.Peer);
        else tryNext();
      };
      s.onerror = tryNext;
      document.head.appendChild(s);
    };
    tryNext();
  });
  return peerCtorPromise;
}

const CSS = `
#coop-pill {
  position: fixed; z-index: 15; left: 16px; bottom: calc(22px + env(safe-area-inset-bottom, 0px));
  display: flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 999px;
  background: rgba(15, 23, 42, 0.92); border: 1.5px solid rgba(74, 222, 128, 0.7);
  color: #fff; font: 700 12px/1.2 ui-sans-serif, system-ui, sans-serif;
  box-shadow: 0 6px 20px rgba(0,0,0,0.4);
}
#coop-pill[hidden] { display: none; }
#coop-pill button {
  border: 0; border-radius: 999px; padding: 3px 8px; cursor: pointer;
  background: rgba(255,255,255,0.16); color: #fff; font: 700 11.5px ui-sans-serif, sans-serif;
}
#coop-pill button:hover { background: rgba(255,255,255,0.28); }
body.video #coop-pill { display: none; }
`;

export class TehranCoop {
  status: "idle" | "connecting" | "hosting" | "connected" = "idle";
  roomCode = "";
  statusText = "Not connected";
  remote: RemotePeer | null = null;
  private peer: PeerInstance | null = null;
  private conn: PeerConn | null = null;
  private inv: [[number, number], [number, number]];
  private pill: HTMLDivElement;
  private listeners = new Set<() => void>();
  private sendTimer = 0;
  private t = 0;
  private myEmote: { text: string; t: number } | null = null;

  constructor(private host: CoopHost) {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    const M = host.enu2px;
    const a = M[0][0], b = M[0][1], c = M[1][0], d = M[1][1];
    const det = a * d - b * c || 1;
    this.inv = [[d / det, -b / det], [-c / det, a / det]];

    this.pill = document.createElement("div");
    this.pill.id = "coop-pill";
    this.pill.hidden = true;
    document.body.appendChild(this.pill);

    // Auto-join if opened with ?room=TEHRAN-XXXX invite link!
    const urlRoom = new URLSearchParams(location.search).get("room");
    if (urlRoom) {
      setTimeout(() => { void this.joinRoom(urlRoom); }, 1500);
    }
  }

  onChange(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emitChange() {
    this.renderPill();
    for (const fn of this.listeners) fn();
  }

  get inviteUrl(): string {
    if (!this.roomCode) return location.href;
    const u = new URL(location.href);
    u.searchParams.set("room", this.roomCode);
    return u.href;
  }

  private normalizePeerId(code: string): string {
    const digits = code.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^TEHRAN/, "");
    return `isometric-tehran-room-${digits || "1001"}`;
  }

  async createRoom(): Promise<string> {
    this.disconnect();
    const num = Math.floor(1000 + Math.random() * 9000);
    this.roomCode = `TEHRAN-${num}`;
    this.status = "connecting";
    this.statusText = `Starting room ${this.roomCode}...`;
    this.emitChange();
    try {
      const Peer = await loadPeerJS();
      const peer = new Peer(this.normalizePeerId(this.roomCode));
      this.peer = peer;
      peer.on("open", () => {
        this.status = "hosting";
        this.statusText = `Room ${this.roomCode} ready! Waiting for Player 2...`;
        this.host.profile.unlockAchievement("coop-buddy");
        this.emitChange();
      });
      peer.on("connection", (raw) => {
        this.attachConn(raw as PeerConn);
      });
      peer.on("error", (err) => {
        this.status = "idle";
        this.statusText = `Connection note: ${String((err as { message?: string })?.message ?? "retry in a moment")}`;
        this.emitChange();
      });
    } catch {
      this.status = "idle";
      this.statusText = "WebRTC signaling temporarily unavailable.";
      this.emitChange();
    }
    return this.roomCode;
  }

  async joinRoom(code: string) {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    this.disconnect();
    this.roomCode = clean.startsWith("TEHRAN-") ? clean : `TEHRAN-${clean.replace(/^TEHRAN-?/i, "")}`;
    this.status = "connecting";
    this.statusText = `Joining ${this.roomCode}...`;
    this.emitChange();
    try {
      const Peer = await loadPeerJS();
      const peer = new Peer();
      this.peer = peer;
      peer.on("open", () => {
        const conn = peer.connect(this.normalizePeerId(this.roomCode));
        this.attachConn(conn);
        this.host.profile.unlockAchievement("coop-buddy");
      });
      peer.on("error", () => {
        this.status = "idle";
        this.statusText = `Room ${this.roomCode} not found yet — ask host to create it first!`;
        this.emitChange();
      });
    } catch {
      this.status = "idle";
      this.statusText = "WebRTC signaling temporarily unavailable.";
      this.emitChange();
    }
  }

  private attachConn(conn: PeerConn) {
    this.conn = conn;
    conn.on("open", () => {
      this.status = "connected";
      this.statusText = `Connected in ${this.roomCode}!`;
      this.host.profile.toast("👥", "Player 2 Connected!", `Flying together in ${this.roomCode}`);
      this.emitChange();
    });
    conn.on("data", (raw) => this.handleMsg(raw as WireMsg));
    conn.on("close", () => {
      this.remote = null;
      this.status = this.peer ? "hosting" : "idle";
      this.statusText = "Player 2 disconnected.";
      this.emitChange();
    });
  }

  disconnect() {
    try { this.conn?.close(); } catch { /* ignore */ }
    try { this.peer?.destroy(); } catch { /* ignore */ }
    this.conn = null;
    this.peer = null;
    this.remote = null;
    this.roomCode = "";
    this.status = "idle";
    this.statusText = "Not connected";
    this.emitChange();
  }

  private send(msg: WireMsg) {
    if (this.conn?.open) {
      try { this.conn.send(msg); } catch { /* ignore */ }
    }
  }

  sendEmote(text: string) {
    this.myEmote = { text, t: this.t };
    this.send({ type: "emote", name: this.host.profile.state.name, text });
  }

  sendFirework(x: number, y: number) {
    this.send({ type: "fw", x, y });
  }

  sendBossHit(bossId: BossId, dmg: number) {
    this.send({ type: "boss-hit", bossId, dmg });
  }

  sendBossStart(bossId: BossId) {
    this.send({ type: "boss-start", bossId });
  }

  private handleMsg(msg: WireMsg) {
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "pos") {
      if (!this.remote) {
        this.remote = { name: msg.name, x: msg.x, y: msg.y, tx: msg.x, ty: msg.y, ang: msg.ang, ride: msg.ride };
      } else {
        this.remote.name = msg.name;
        this.remote.tx = msg.x;
        this.remote.ty = msg.y;
        this.remote.ang = msg.ang;
        this.remote.ride = msg.ride;
      }
    } else if (msg.type === "emote") {
      if (this.remote) this.remote.emote = { text: msg.text, t: this.t };
      this.host.profile.toast("💬", `${msg.name}: ${msg.text}`);
    } else if (msg.type === "fw") {
      this.host.onRemoteFirework(msg.x, msg.y);
    } else if (msg.type === "boss-hit") {
      this.host.onRemoteBossHit(msg.bossId, msg.dmg);
    } else if (msg.type === "boss-start") {
      this.host.onRemoteStartBoss(msg.bossId);
    }
  }

  private renderPill() {
    if (this.status === "idle") {
      this.pill.hidden = true;
      return;
    }
    this.pill.hidden = false;
    this.pill.innerHTML = `
      <span>${this.status === "connected" ? "🟢" : "🟡"} ${this.roomCode}</span>
      <button type="button" data-emo="👋 Salam!">👋</button>
      <button type="button" data-emo="🔥 Race me!">🔥</button>
      <button type="button" data-emo="🤖 Boss time!">🤖</button>
      <button type="button" data-act="leave">✕</button>
    `;
    this.pill.querySelectorAll<HTMLButtonElement>("[data-emo]").forEach((b) =>
      b.addEventListener("click", () => this.sendEmote(b.dataset.emo!)));
    this.pill.querySelector('[data-act="leave"]')?.addEventListener("click", () => this.disconnect());
  }

  step(dt: number) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    if (this.remote) {
      this.remote.x += (this.remote.tx - this.remote.x) * Math.min(1, dt * 12);
      this.remote.y += (this.remote.ty - this.remote.y) * Math.min(1, dt * 12);
    }
    if (this.status === "connected") {
      this.sendTimer -= dt;
      if (this.sendTimer <= 0) {
        this.sendTimer = 0.05; // 20 Hz smooth sync
        const st = this.host.getPlayerState();
        if (st) this.send({ type: "pos", name: this.host.profile.state.name, x: st.x, y: st.y, ang: st.ang, ride: st.ride });
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D, toScreen: (x: number, y: number) => [number, number], dpr: number, nightLights: boolean) {
    // Draw own emote bubble if sent recently
    if (this.myEmote && this.t - this.myEmote.t < 2.4) {
      const me = this.host.getPlayerState();
      if (me) this.drawEmote(ctx, toScreen(me.x, me.y), this.myEmote.text, this.t - this.myEmote.t, dpr, "#38bdf8");
    }
    if (!this.remote) return;

    const r = this.remote;
    const M = this.host.enu2px;
    const dx = Math.cos(r.ang), dy = Math.sin(r.ang);
    const rx = dy, ry = -dx;
    const P = (x: number, y: number, z: number) => {
      const ax = r.x + M[0][0] * (dx * x + rx * y) + M[0][1] * (dy * x + ry * y) + M[0][2] * z;
      const ay = r.y + M[1][0] * (dx * x + rx * y) + M[1][1] * (dy * x + ry * y) + M[1][2] * z;
      return toScreen(ax, ay);
    };
    TehranTaxi.drawVehicle(ctx, r.ride, P, this.t, dpr, nightLights);

    const [sx, sy] = toScreen(r.x, r.y);
    ctx.save();
    ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 2.2 * dpr;
    ctx.beginPath(); ctx.ellipse(sx, sy, 16 * dpr, 9 * dpr, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.font = `800 ${11 * dpr}px ui-sans-serif, system-ui, sans-serif`; ctx.textAlign = "center";
    ctx.lineWidth = 3 * dpr; ctx.strokeStyle = "rgba(15,23,42,0.92)"; ctx.fillStyle = "#4ade80";
    ctx.strokeText(`P2 · ${r.name}`, sx, sy - 24 * dpr);
    ctx.fillText(`P2 · ${r.name}`, sx, sy - 24 * dpr);
    ctx.restore();

    if (r.emote && this.t - r.emote.t < 2.6) {
      this.drawEmote(ctx, [sx, sy - 12 * dpr], r.emote.text, this.t - r.emote.t, dpr, "#4ade80");
    }
  }

  private drawEmote(ctx: CanvasRenderingContext2D, [sx, sy]: [number, number], text: string, age: number, dpr: number, border: string) {
    const a = Math.max(0, 1 - age / 2.6);
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = `700 ${12 * dpr}px ui-sans-serif, system-ui, sans-serif`;
    const tw = ctx.measureText(text).width + 16 * dpr;
    ctx.fillStyle = "rgba(15,23,42,0.94)"; ctx.strokeStyle = border; ctx.lineWidth = 1.8 * dpr;
    ctx.beginPath(); ctx.roundRect(sx - tw / 2, sy - (44 + age * 14) * dpr, tw, 24 * dpr, 12 * dpr); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, sx, sy - (32 + age * 14) * dpr);
    ctx.restore();
  }
}
