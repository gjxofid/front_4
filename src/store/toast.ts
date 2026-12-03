"use client";

import { create } from "zustand";

export interface Toast {
  id: number;
  message: string;
  /** optional second line, e.g. what was changed automatically */
  detail?: string;
  action?: { label: string; run: () => void };
  tone?: "default" | "warn";
}

interface ToastState {
  toasts: Toast[];
  show: (t: Omit<Toast, "id">) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;
const TOAST_MS = 4000;

export const useToast = create<ToastState>()((set, get) => ({
  toasts: [],
  show: (t) => {
    const id = nextId++;
    // keep at most 3 on screen
    set({ toasts: [...get().toasts.slice(-2), { ...t, id }] });
    setTimeout(() => get().dismiss(id), TOAST_MS);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));
