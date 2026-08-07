const PasteDetailsComponent = ({ content  = "" }: { content: string }) => {
    return (
        <div className="min-h-svh w-full bg-black text-white font-mono p-4">{content}</div>
    )
};

export default PasteDetailsComponent;