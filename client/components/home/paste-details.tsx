"use client";

import { PasteStore } from '@/store/paste';

const PasteDetailsComponent = ({ pasteId }: { pasteId: string }) => {
    const content = PasteStore().getPasteContent({ token: pasteId })

    console.log(content);
    return (
        <div>PasteDetailsComponent</div>
    )
}

export default PasteDetailsComponent;