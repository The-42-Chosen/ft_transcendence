import Word from '@/components/commons/Word';
import ClueBar from '@/components/reusables/ClueBar';
import ClueForm from '@/components/reusables/ClueForm';
import BoardTeam from '@/components/reusables/BoardTeam';
import BoardFooter from '@/components/reusables/BoardFooter';
import RemainingWords from '@/components/reusables/RemainingWords';
import SpymasterCard from '@/components/reusables/SpymasterCard';
import type { CardColor } from '@/lib/words';

type Parameters = {
	roomCode: string;
	type: "agent" | "spymaster" | "spectator";
	team: "red" | "blue" | "spectator";
	words: string[];
	colors: CardColor[];
};

const boardClass = "min-w-0 flex-1 rounded-xl bg-amber-100 p-1.5 sm:rounded-2xl sm:p-4 xl:p-6 max-sm:flex max-sm:h-[calc(100svh-7rem)] max-sm:min-h-[30rem] max-sm:flex-col";
const gridClass = "grid grid-cols-5 gap-1 sm:gap-3 xl:gap-4 max-sm:min-h-0 max-sm:flex-1 max-sm:grid-rows-5";

export default function Board({ roomCode, type, team, words, colors }: Parameters) {
	return (
		<>
			{type === "agent" && (
				<section className={boardClass}>
					<BoardTeam display="board" team={team}/>
					<div className={gridClass}>
						{words.map((word, i) => (<Word key={word} index={i} text={word.toUpperCase()} />))}
					</div>
					<ClueBar />
					<RemainingWords className="max-sm:hidden xl:hidden" />
					<BoardFooter roomCode={roomCode} type={type} team={team} />
				</section>
			)}
			{type === "spectator" && (
				<section className={boardClass}>
					<BoardTeam display="board" team={team} />
					<div className={gridClass}>
						{words.map((word, i) => (<Word key={word} index={i} text={word.toUpperCase()} readOnly />))}
					</div>
					<ClueBar />
					<RemainingWords className="max-sm:hidden xl:hidden" />
					<BoardFooter roomCode={roomCode} type={type} team={team} />
				</section>

			)}
			{type === "spymaster" && (
				<section className={boardClass}>
					<BoardTeam display="board" team={team} />
					<div className={gridClass}>
						{words.map((word, i) => (
							<SpymasterCard key={word} index={i} text={word.toUpperCase()} color={colors[i]} />
						))}
					</div>
					<ClueBar />
					<ClueForm />
					<RemainingWords className="max-sm:hidden xl:hidden" />
					<BoardFooter roomCode={roomCode} type={type} team={team} />
				</section>
			)}
		</>
	);
}
