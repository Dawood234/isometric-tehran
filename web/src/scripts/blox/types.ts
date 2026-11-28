/**
 * Real-Neighborhood 3D Ride & Explore — Profile, Avatar & Cape Styling, and Save State
 */

export type RideMode = 1 | 2 | 3; // 1=Bike (default), 2=Walk, 3=Taxi
export type TimeOfDay = "day" | "sunset" | "night";
export type HatKind = "none" | "cap" | "crown" | "headphones" | "shades";

export interface AvatarColors {
  skin: string;
  shirt: string;
  pants: string;
  cape: string;
  hat: HatKind;
}

export interface NeighborhoodSave {
  name: string;
  avatar: AvatarColors;
  rings: number;
  timeOfDay: TimeOfDay;
}

const SAVE_KEY = "tehran-ride-3d-v2";

export const DEFAULT_SAVE: NeighborhoodSave = {
  name: "TehranRider",
  avatar: { skin: "#fbd3a8", shirt: "#38bdf8", pants: "#1e3a8a", cape: "#f9411c", hat: "cap" },
  rings: 0,
  timeOfDay: "day",
};

export function loadSave(): NeighborhoodSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const p = JSON.parse(raw) as Partial<NeighborhoodSave>;
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...p,
      avatar: { ...DEFAULT_SAVE.avatar, ...(p.avatar ?? {}) },
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function writeSave(save: NeighborhoodSave) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ }
}
