import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { RepurposeHistoryItem, RepurposeRequest } from "../types/repurpose";

interface RepurposeActions {
  addHistory: (item: Omit<RepurposeHistoryItem, "id" | "createdAt">) => void;
  removeHistory: (id: string) => void;
  clearHistory: () => void;
  setSelected: (next: Partial<RepurposeRequest>) => void;
}

interface RepurposeState {
  history: RepurposeHistoryItem[];
  selected: RepurposeRequest;
  actions: RepurposeActions;
}

const initialSelected: RepurposeRequest = {
  sourceUrl: "",
  channel: "x",
  tone: "friendly"
};

export const useRepurposeStore = create<RepurposeState>()(
  persist(
    (set) => ({
      history: [],
      selected: initialSelected,
      actions: {
        setSelected: (next) =>
          set((state) => ({
            selected: {
              ...state.selected,
              ...next
            }
          })),
        addHistory: (item) =>
          set((state) => ({
            history: [
              {
                ...item,
                id: crypto.randomUUID(),
                createdAt: new Date().toISOString()
              },
              ...state.history
            ].slice(0, 20)
          })),
        removeHistory: (id) =>
          set((state) => ({
            history: state.history.filter((item) => item.id !== id)
          })),
        clearHistory: () =>
          set({
            history: []
          })
      }
    }),
    {
      name: "repurpose-local-store"
    }
  )
);