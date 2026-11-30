import { notFound, redirect } from 'next/navigation';
import Footer from '@/components/commons/Footer';
import Header from '@/components/commons/Header';
import Board from '@/components/reusables/Board';
import Chat from '@/components/reusables/Chat';
import { ClueProvider } from '@/components/reusables/ClueContext';
import GameOverModal from '@/components/reusables/GameOverModal';
import GameOverSetup from '@/components/reusables/GameOverSetup';
import Leave from '@/components/reusables/Leave';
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
  const { players, aiTeams } = room.lobbyView();

  return (
    <main className="min-h-screen text-center">
      <Header/>
      <ClueProvider roomCode={room.code} seat={playerSeat} initialState={room.viewFor(audienceOf(playerSeat))}>
        <div className="mx-auto my-4 flex w-[calc(100%-2rem)] max-w-5xl flex-col gap-4 xl:max-w-[100rem] xl:flex-row xl:gap-6">
          <TeamPanelSide
            className="xl:w-80 xl:shrink-0"
            players={players}
            aiTeams={aiTeams}
          />
          <Board type={board.type} team={board.team} words={room.words} colors={room.colors}/>
          <Chat className="xl:w-80 xl:shrink-0"/>
        </div>
        <div className="mb-4 flex justify-center">
          <Leave roomCode={room.code}/>
        </div>
        <GameOverSetup/>
        <GameOverModal words={room.words}/>
      </ClueProvider>
      <Footer/>
    </main>
  );
}
