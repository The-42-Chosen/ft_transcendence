import { notFound, redirect } from 'next/navigation';
import Footer from '@/components/commons/Footer';
import Header from '@/components/commons/Header';
import Board from '@/components/reusables/Board';
import Chat from '@/components/reusables/Chat';
import { ClueProvider } from '@/components/reusables/ClueContext';
import GameOverModal from '@/components/reusables/GameOverModal';
import TeamPanelSide from '@/components/commons/TeamPanelSide';
import { audienceOf } from '@/lib/game';
import { seatBoard } from '@/lib/lobby';
import { currentSeat, getRoom } from '@/lib/rooms';

type Parameters = {
  params: Promise<{ code: string }>;
};

export default async function GamePage({ params }: Parameters) {
  const { code } = await params;
  const room = getRoom(code);

  if (!room) {
    notFound();
  }
  if (room.status !== "playing") {
    redirect(`/room/${room.code}`);
  }

  // Seat saved in the lobby, unknown players watch as spectators
  const playerSeat = await currentSeat(room);
  const board = seatBoard(playerSeat);

  return (
    <main className="min-h-screen pb-0 text-center md:flex md:h-svh md:min-h-[36rem] md:flex-col">
      <Header/>
      <ClueProvider roomCode={room.code} seat={playerSeat} initialState={room.viewFor(audienceOf(playerSeat))} initialLobby={room.lobbyView()}>
        <div className="mx-auto my-1 flex w-[calc(100%-0.5rem)] max-w-5xl flex-col gap-1 sm:my-4 sm:w-[calc(100%-2rem)] sm:gap-4 md:my-0 md:grid md:min-h-0 md:flex-1 md:grid-cols-[minmax(0,1fr)_17rem] md:grid-rows-[auto_minmax(0,1fr)] md:gap-3 md:py-3 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-4 xl:max-w-[100rem] xl:grid-cols-[18rem_minmax(0,1fr)_20rem] xl:grid-rows-[minmax(0,1fr)] xl:gap-6">
          <TeamPanelSide
            className="xl:col-start-1 xl:row-start-1 xl:min-h-0 xl:overflow-y-auto"
            buttonClassName="md:col-start-2 md:row-start-1"
          />
          <Board className="md:col-start-1 md:row-span-2 md:row-start-1 xl:col-start-2 xl:row-span-1" roomCode={room.code} type={board.type} team={board.team} words={room.words} colors={room.colors}/>
          <Chat className="md:col-start-2 md:row-start-2 md:min-h-0 xl:col-start-3 xl:row-start-1" roomCode={room.code}/>
        </div>
        <GameOverModal words={room.words}/>
      </ClueProvider>
      <Footer fixed={false}/>
    </main>
  );
}
