/**
 * Free Peer-to-Peer 2-Player 3D Co-Op (PeerJS WebRTC)
 * Syncs your friend's live 3D Bicycle (with flowing cape!), Walking Avatar, or Yellow Peykan Taxi
 * directly inside Mellat Park or ANY neighborhood on Earth you picked!
 */
import * as THREE from "three";
import { buildBikeRig, CITADEL_BIKE_STYLE, type BikeRig } from "./bike.ts";
import { buildRobloxAvatar, buildRobloxCar, makeLabelSprite, type AvatarRig } from "./models.ts";
import type { AvatarColors, RideMode } from "./types.ts";

interface PeerConn {
  open: boolean;
  send(data: unknown): void;
  close(): void;
  on(ev: string, cb: (arg?: unknown) => void): void;
}
interface PeerInstance {
  on(ev: string, cb: (arg?: unknown) => void): void;
  connect(id: string): PeerConn;
  destroy(): void;
}
type PeerCtor = new (id?: string) => PeerInstance;

export interface Local3DState {
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  lean: number;
  mode: RideMode;
  avatar: AvatarColors;
}

type WireMsg =
  | ({ type: "pos" } & Local3DState)
  | { type: "chat"; name: string; text: string };

let peerPromise: Promise<PeerCtor> | null = null;
function loadPeer(): Promise<PeerCtor> {
  if (peerPromise) return peerPromise;
  peerPromise = new Promise((resolve, reject) => {
    const w = window as unknown as { Peer?: PeerCtor };
    if (w.Peer) { resolve(w.Peer); return; }
    const urls = [
      "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js",
      "https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js",
    ];
    let i = 0;
    const next = () => {
      if (i >= urls.length) { peerPromise = null; reject(new Error("PeerJS load failed")); return; }
      const s = document.createElement("script");
      s.src = urls[i++]; s.async = true;
      s.onload = () => (w.Peer ? resolve(w.Peer) : next());
      s.onerror = next;
      document.head.appendChild(s);
    };
    next();
  });
  return peerPromise;
}

function hexToNum(hex: string, fallback: number): number {
  const n = parseInt(hex.replace("#", ""), 16);
  return Number.isFinite(n) ? n : fallback;
}

export class BloxCoop3D {
  status: "idle" | "connecting" | "hosting" | "connected" = "idle";
  roomCode = "";
  statusText = "Ride solo or invite a friend into your neighborhood!";
  private peer: PeerInstance | null = null;
  private conn: PeerConn | null = null;
  private remoteBike: BikeRig | null = null;
  private remoteRig: AvatarRig | null = null;
  private remoteCar: THREE.Group | null = null;
  private remoteTag: THREE.Sprite | null = null;
  private remoteGroup: THREE.Group;
  private targetPos = new THREE.Vector3(0, 0, 4);
  private targetYaw = 0;
  private targetSpeed = 0;
  private targetLean = 0;
  private targetMode: RideMode = 1;
  private lastAvatarSig = "";
  private sendTimer = 0;
  private animT = 0;
  private listeners = new Set<() => void>();

  constructor(
    private scene: THREE.Scene,
    private getLocal: () => Local3DState,
    private onToast: (msg: string) => void,
  ) {
    this.remoteGroup = new THREE.Group();
    this.remoteGroup.visible = false;
    this.scene.add(this.remoteGroup);

    const urlRoom = new URLSearchParams(location.search).get("room");
    if (urlRoom) setTimeout(() => { void this.joinRoom(urlRoom); }, 1200);
  }

  onChange(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() { for (const f of this.listeners) f(); }

  get inviteUrl(): string {
    const u = new URL(location.href);
    if (this.roomCode) u.searchParams.set("room", this.roomCode);
    return u.href;
  }

  private peerId(code: string) {
    const d = code.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^TEHRAN/, "");
    return `tehran-ride-3d-${d || "1001"}`;
  }

  async createRoom() {
    this.disconnect();
    this.roomCode = `TEHRAN-${Math.floor(1000 + Math.random() * 9000)}`;
    this.status = "connecting";
    this.statusText = `Opening room ${this.roomCode}...`;
    this.emit();
    try {
      const Peer = await loadPeer();
      const peer = new Peer(this.peerId(this.roomCode));
      this.peer = peer;
      peer.on("open", () => {
        this.status = "hosting";
        this.statusText = `Waiting for your friend · Code: ${this.roomCode}`;
        this.emit();
        this.onToast(`👥 Room ${this.roomCode} ready — send the invite link!`);
      });
      peer.on("connection", (c) => this.attachConn(c as PeerConn));
      peer.on("error", () => {
        this.status = "idle";
        this.statusText = "Could not open room — try again!";
        this.emit();
      });
    } catch {
      this.status = "idle";
      this.statusText = "Co-op server unavailable right now";
      this.emit();
    }
  }

  async joinRoom(rawCode: string) {
    const clean = rawCode.trim().toUpperCase();
    if (!clean) return;
    this.disconnect();
    this.roomCode = clean.startsWith("TEHRAN") ? clean : `TEHRAN-${clean}`;
    this.status = "connecting";
    this.statusText = `Joining ${this.roomCode}...`;
    this.emit();
    try {
      const Peer = await loadPeer();
      const peer = new Peer();
      this.peer = peer;
      peer.on("open", () => this.attachConn(peer.connect(this.peerId(this.roomCode))));
      peer.on("error", () => {
        this.status = "idle";
        this.statusText = `Could not find room ${this.roomCode}`;
        this.emit();
      });
    } catch {
      this.status = "idle";
      this.statusText = "Co-op server unavailable right now";
      this.emit();
    }
  }

  private attachConn(conn: PeerConn) {
    this.conn = conn;
    conn.on("open", () => {
      this.status = "connected";
      this.statusText = `Connected with your friend in ${this.roomCode}!`;
      this.remoteGroup.visible = true;
      this.emit();
      this.onToast("🎉 Your friend joined your neighborhood in 3D!");
    });
    conn.on("data", (raw) => this.handleMsg(raw as WireMsg));
    conn.on("close", () => {
      this.remoteGroup.visible = false;
      this.status = "idle";
      this.statusText = "Friend disconnected.";
      this.emit();
      this.onToast("👋 Friend left the room");
    });
  }

  private ensureRemoteMeshes(st: Local3DState) {
    const sig = `${st.name}|${st.avatar.skin}|${st.avatar.shirt}|${st.avatar.pants}|${st.avatar.cape}|${st.avatar.hat}`;
    if (!this.remoteBike) {
      this.remoteBike = buildBikeRig(CITADEL_BIKE_STYLE);
      this.remoteGroup.add(this.remoteBike.root);
    }
    if (!this.remoteRig) {
      this.remoteRig = buildRobloxAvatar(st.avatar);
      this.remoteGroup.add(this.remoteRig.root);
    }
    if (!this.remoteCar) {
      this.remoteCar = buildRobloxCar(false);
      this.remoteGroup.add(this.remoteCar);
    }
    if (sig !== this.lastAvatarSig) {
      this.lastAvatarSig = sig;
      this.remoteRig.setColors(st.avatar);
      this.remoteBike.setStyle({
        ...CITADEL_BIKE_STYLE,
        jersey: hexToNum(st.avatar.shirt, 0x38bdf8),
        shorts: hexToNum(st.avatar.pants, 0x1e3a8a),
        cape: hexToNum(st.avatar.cape, 0xf9411c),
      });
      if (this.remoteTag) this.remoteGroup.remove(this.remoteTag);
      this.remoteTag = makeLabelSprite(`⭐ ${st.name || "Friend"}`, "rgba(15,23,42,0.88)", "#4ade80", 4.0);
      this.remoteTag.position.y = 3.6;
      this.remoteGroup.add(this.remoteTag);
    }
  }

  private handleMsg(msg: WireMsg) {
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "pos") {
      this.ensureRemoteMeshes(msg);
      this.targetPos.set(msg.x, msg.y, msg.z);
      this.targetYaw = msg.yaw;
      this.targetSpeed = msg.speed;
      this.targetLean = msg.lean;
      this.targetMode = msg.mode;
    } else if (msg.type === "chat") {
      this.onToast(`💬 ${msg.name}: ${msg.text}`);
    }
  }

  sendChat(text: string) {
    if (this.conn?.open) this.conn.send({ type: "chat", name: this.getLocal().name, text });
  }

  step(dt: number) {
    if (this.conn?.open) {
      this.sendTimer += dt;
      if (this.sendTimer >= 0.05) {
        this.sendTimer = 0;
        this.conn.send({ type: "pos", ...this.getLocal() });
      }
    }
    if (!this.remoteGroup.visible) return;
    this.animT += dt;
    this.remoteGroup.position.lerp(this.targetPos, Math.min(1, dt * 12));
    this.remoteGroup.rotation.y = this.targetYaw;

    if (this.remoteBike) {
      this.remoteBike.root.visible = this.targetMode === 1;
      if (this.targetMode === 1) {
        this.remoteBike.root.rotation.y = Math.PI; // align -Z bike forward with +Z group yaw
        this.remoteBike.update(dt, this.targetSpeed, this.targetLean, this.targetLean, 0, false);
      }
    }
    if (this.remoteRig) {
      this.remoteRig.root.visible = this.targetMode === 2;
      const swing = this.targetSpeed > 0.6 ? Math.sin(this.animT * 12) * 0.8 : 0;
      this.remoteRig.leftLeg.rotation.x = swing;
      this.remoteRig.rightLeg.rotation.x = -swing;
      this.remoteRig.leftArm.rotation.x = -swing;
      this.remoteRig.rightArm.rotation.x = swing;
    }
    if (this.remoteCar) {
      this.remoteCar.visible = this.targetMode === 3;
    }
  }

  disconnect() {
    try { this.conn?.close(); } catch { /* ignore */ }
    try { this.peer?.destroy(); } catch { /* ignore */ }
    this.conn = null;
    this.peer = null;
    this.roomCode = "";
    this.remoteGroup.visible = false;
    this.status = "idle";
    this.statusText = "Ride solo or invite a friend into your neighborhood!";
    this.emit();
  }
}
