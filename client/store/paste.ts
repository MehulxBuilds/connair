import { createPasteAPI, getPasteContentAPI } from "@/lib/client";
import { CreatePaste, GetPasteContent, PasteResponse } from "@/types/paste";
import { create } from "zustand";

interface PasteStoreState {
    currentPaste: PasteResponse | null
    getPasteContent: (payload: GetPasteContent) => Promise<PasteResponse>
    createPaste: (payload: CreatePaste) => Promise<PasteResponse>
}

export const PasteStore = create<PasteStoreState>()((set) => ({
    currentPaste: null,
    createPaste: async(payload) => await createPasteAPI(payload),
    getPasteContent: async(payload) => {
        const res = await getPasteContentAPI(payload)
        set({
            currentPaste: res
        })
        return res;
    }
}));