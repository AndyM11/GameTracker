import { GameDetailContainer } from "@/components/containers/GameDetailContainer";

export default async function GameDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  return <GameDetailContainer gameId={id} />;
}
