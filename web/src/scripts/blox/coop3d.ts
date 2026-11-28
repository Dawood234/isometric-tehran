/**
 * Free Peer-to-Peer 2-Player 3D Co-Op (PeerJS WebRTC) for Mellat Blox 3D World!
 * Syncs live 3D position (x, y, z), facing yaw, ToolSlot (on foot / car / blaster / jetpack),
 * avatar colors, hopping 3D pet, quick chat bubbles, and Boss Arena damage!
 */
import * as THREE from "three";
import { buildRobloxAvatar, buildRobloxCar, buildRobloxPet, makeLabelSprite, type AvatarRig } from "./models.ts";
import { BLOX_PETS, type AvatarColors, type PetKind, type ToolSlot } from "./types.ts";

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
  tool: ToolSlot;
  supercar: boolean;
  avatar: AvatarColors;
  pet: PetKind | null;
}

type WireMsg =
  | ({ type: "pos" } & Local3DState)
  | { type: "boss-hit"; dmg: number }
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

export class BloxCoop3D {
  status: "idle" | "connecting" | "hosting" | "connected" = "idle";
  roomCode = "";
  statusText = "Play solo or invite a friend!";
  private peer: PeerInstance | null = null;
  private conn: PeerConn | null = null;
  private remoteRig: AvatarRig | null = null;
  private remoteCar: THREE.Group | null = null;
  private remotePet: THREE.Group | null = null;
  private remotePetKind: PetKind | null = null;
  private remoteTag: THREE.Sprite | null = null;
  private remoteGroup: THREE.Group;
  private targetPos = new THREE.Vector3(0, 0, 4);
  private targetYaw = 0;
  private targetSpeed = 0;
  private targetTool: ToolSlot = 1;
  private targetSuper = false;
  private lastAvatarSig = "";
  private sendTimer = 0;
  private animT = 0;
  private listeners = new Set<() => void>();

  constructor(
    private scene: THREE.Scene,
    private getLocal: () => Local3DState,
    private onRemoteBossHit: (dmg: number) => void,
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
    return `mellat-blox-3d-${d || "1001"}`;
  }

  async createRoom() {
    this.disconnect();
    this.roomCode = `TEHRAN-${Math.floor(1000 + Math.random() * 9000)}`;
    this.status = "connecting";
    this.statusText = `Starting ${this.roomCode}...`;
    this.emit();
    try {
      const Peer = await loadPeer();
      const peer = new Peer(this.peerId(this.roomCode));
      this.peer = peer;
      peer.on("open", () => {
        this.status = "hosting";
        this.statusText = `Room ${this.roomCode} ready! Send link to your friend.`;
        this.emit();
      });
      peer.on("connection", (c) => this.attach(c as PeerConn));
      peer.on("error", () => {
        this.status = "idle";
        this.statusText = "Could not start room — try again.";
        this.emit();
      });
    } catch {
      this.status = "idle";
      this.statusText = "WebRTC unavailable right now.";
      this.emit();
    }
  }

  async joinRoom(code: string) {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    this.disconnect();
    this.roomCode = clean.startsWith("TEHRAN-") ? clean : `TEHRAN-${clean.replace(/^TEHRAN-?/i, "")}`;
    this.status = "connecting";
    this.statusText = `Joining ${this.roomCode}...`;
    this.emit();
    try {
      const Peer = await loadPeer();
      const peer = new Peer();
      this.peer = peer;
      peer.on("open", () => { this.attach(peer.connect(this.peerId(this.roomCode))); });
      peer.on("error", () => {
        this.status = "idle";
        this.statusText = `Room ${this.roomCode} not found yet!`;
        this.emit();
      });
    } catch {
      this.status = "idle";
      this.statusText = "WebRTC unavailable right now.";
      this.emit();
    }
  }

  private attach(conn: PeerConn) {
    this.conn = conn;
    conn.on("open", () => {
      this.status = "connected";
      this.statusText = `Connected with friend in ${this.roomCode}!`;
      this.onToast(`👥 Friend joined ${this.roomCode}!`);
      this.emit();
    });
    conn.on("data", (raw) => this.handle(raw as WireMsg));
    conn.on("close", () => {
      this.remoteGroup.visible = false;
      this.status = this.peer ? "hosting" : "idle";
      this.statusText = "Friend left the room.";
      this.emit();
    });
  }

  disconnect() {
    try { this.conn?.close(); } catch { /* ignore */ }
    try { this.peer?.destroy(); } catch { /* ignore */ }
    this.conn = null; this.peer = null;
    this.remoteGroup.visible = false;
    this.roomCode = "";
    this.status = "idle";
    this.statusText = "Play solo or invite a friend!";
    this.emit();
  }

  sendBossHit(dmg: number) {
    if (this.conn?.open) try { this.conn.send({ type: "boss-hit", dmg } as WireMsg); } catch { /* ignore */ }
  }

  sendChat(text: string) {
    if (this.conn?.open) try { this.conn.send({ type: "chat", name: this.getLocal().name, text } as WireMsg); } catch { /* ignore */ }
  }

  private handle(msg: WireMsg) {
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "boss-hit") { this.onRemoteBossHit(msg.dmg); return; }
    if (msg.type === "chat") { this.onToast(`💬 ${msg.name}: ${msg.text}`); return; }
    if (msg.type !== "pos") return;

    this.remoteGroup.visible = true;
    this.targetPos.set(msg.x, msg.y, msg.z);
    this.targetYaw = msg.yaw;
    this.targetSpeed = msg.speed;
    this.targetTool = msg.tool;

    const sig = JSON.stringify(msg.avatar) + ":" + msg.name;
    if (!this.remoteRig) {
      this.remoteRig = buildRobloxAvatar(msg.avatar);
      this.remoteGroup.add(this.remoteRig.root);
    } else if (sig !== this.lastAvatarSig) {
      this.remoteRig.setColors(msg.avatar);
    }
    if (sig !== this.lastAvatarSig) {
      this.lastAvatarSig = sig;
      if (this.remoteTag) this.remoteGroup.remove(this.remoteTag);
      this.remoteTag = makeLabelSprite(`⭐ ${msg.name}`, "rgba(20,83,45,0.9)", "#4ade80", 4.5);
      this.remoteTag.position.y = 4.2;
      this.remoteGroup.add(this.remoteTag);
    }

    if (!this.remoteCar || this.targetSuper !== msg.supercar) {
      if (this.remoteCar) this.remoteGroup.remove(this.remoteCar);
      this.targetSuper = msg.supercar;
      this.remoteCar = buildRobloxCar(msg.supercar);
      this.remoteGroup.add(this.remoteCar);
    }
    this.remoteCar.visible = msg.tool === 2;
    this.remoteRig.root.visible = msg.tool !== 2;
    this.remoteRig.blaster.visible = msg.tool === 3;
    this.remoteRig.jetpack.visible = msg.tool === 4;

    if (msg.pet !== this.remotePetKind) {
      if (this.remotePet) this.remoteGroup.remove(this.remotePet);
      this.remotePet = null;
      this.remotePetKind = msg.pet;
      const spec = msg.pet ? BLOX_PETS.find((p) => p.id === msg.pet) : null;
      if (spec) {
        this.remotePet = buildRobloxPet(spec);
        this.remoteGroup.add(this.remotePet);
      }
    }
  }

  step(dt: number) {
    this.animT += dt;
    if (this.status === "connected") {
      this.sendTimer -= dt;
      if (this.sendTimer <= 0) {
        this.sendTimer = 0.05;
        if (this.conn?.open) try { this.conn.send({ type: "pos", ...this.getLocal() } as WireMsg); } catch { /* ignore */ }
      }
    }
    if (this.remoteGroup.visible) {
      this.remoteGroup.position.lerp(this.targetPos, Math.min(1, dt * 14));
      this.remoteGroup.rotation.y = this.targetYaw;
      if (this.remoteRig && this.targetTool !== 2) {
        const swing = this.targetSpeed > 0.5 ? Math.sin(this.animT * 12) * 0.75 : 0;
        this.remoteRig.leftLeg.rotation.x = swing;
        this.remoteRig.rightLeg.rotation.x = -swing;
        this.remoteRig.leftArm.rotation.x = -swing;
        this.remoteRig.rightArm.rotation.x = this.targetTool === 3 ? -Math.PI * 0.45 : swing;
      }
      if (this.remotePet) {
        this.remotePet.position.set(-1.9, 0.8 + Math.abs(Math.sin(this.animT * 6)) * 0.65, -1.5);
      }
    }
  }
}
