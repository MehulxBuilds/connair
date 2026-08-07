import PasteDetailsComponent from "@/components/home/paste-details";

interface PageDetailsProps {
  params: Promise<{
    pasteId: string;
  }>
}

const PageDetails = async({ params }: PageDetailsProps) => {
  const { pasteId } = await params;

  if(!pasteId) {
    return <pre>loading...</pre>
  }

  return <PasteDetailsComponent pasteId={pasteId} />
}

export default PageDetails;