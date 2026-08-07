export interface PasteResponse {
    message: string,
    content?: string,
    token?: string,
}

export interface CreatePaste {
    content: string
}

export interface GetPasteContent {
    token: string
}