import { CreatePaste, GetPasteContent, PasteResponse } from "@/types/paste";
import apiClient from "./axios";

export const createPasteAPI = (payload: CreatePaste) =>
    apiClient.post<PasteResponse>('/submit', payload.content).then((r) => r.data);

export const getPasteContentAPI = (payload: GetPasteContent) =>
    apiClient.post<PasteResponse>(`/paste/${payload.token}`).then((r) => r.data);