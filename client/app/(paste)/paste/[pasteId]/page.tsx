import PasteDetailsComponent from "@/components/home/paste-details";
import { getPasteContentAPI } from "@/lib/client";

interface PageDetailsProps {
  params: Promise<{
    pasteId: string;
  }>
}

const PageDetails = async({ params }: PageDetailsProps) => {
  const { pasteId } = await params;
  const { content } = await getPasteContentAPI({ token:pasteId });

  if(!content) {
    return <pre>loading...</pre>
  }

  return <PasteDetailsComponent content={content?.content!} />
}

export default PageDetails;