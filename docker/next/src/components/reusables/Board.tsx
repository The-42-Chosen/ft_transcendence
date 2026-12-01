import Word from '@/components/commons/Word';
import ClueBar from '@/components/reusables/ClueBar';
import ClueForm from '@/components/reusables/ClueForm';
import BoardTeam from '@/components/reusables/BoardTeam';
import BoardFooter from '@/components/reusables/BoardFooter';
import RemainingWords from '@/components/reusables/RemainingWords';
import SpymasterCard from '@/components/reusables/SpymasterCard';
import { cn } from '@/lib/cn';
import type { CardColor } from '@/lib/words';

type Parameters = {
	className?: string;
	roomCode: string;
	type: "agent" | "spymaster" | "spectator";
	team: "red" | "blue" | "spectator";
	words: string[];
	colors: CardColor[];
};

const boardClass = "min-w-0 flex-1 rounded-xl bg-amber-100 p-1.5 sm:rounded-2xl sm:p-4 md:flex md:min-h-0 md:flex-col max-sm:flex max-sm:h-[calc(100svh-7rem)] max-sm:min-h-[30rem] max-sm:flex-col";
const gridClass = "grid grid-cols-5 gap-1 sm:gap-3 xl:gap-4 max-sm:min-h-0 max-sm:flex-1 max-sm:grid-rows-5 md:min-h-0 md:flex-1 md:grid-rows-5";

export default function Board({ className, roomCode, type, team, words, colors }: Parameters) {
	const sectionClass = cn(boardClass, className);
	return (
		<>
			{type === "agent" && (
				<section className={sectionClass}>
					<BoardTeam display="board" team={team}/>
					<div className={gridClass}>
						{words.map((word, i) => (<Word key={word} index={i} text={word.toUpperCase()} />))}
					</div>
					<ClueBar />
					<RemainingWords className="max-sm:hidden md:hidden" />
					<BoardFooter roomCode={roomCode} type={type} team={team} />
				</section>
			)}
			{type === "spectator" && (
				<section className={sectionClass}>
					<BoardTeam display="board" team={team} />
					<div className={gridClass}>
						{words.map((word, i) => (<Word key={word} index={i} text={word.toUpperCase()} readOnly />))}
					</div>
					<ClueBar />
					<RemainingWords className="max-sm:hidden md:hidden" />
					<BoardFooter roomCode={roomCode} type={type} team={team} />
				</section>

			)}
			{type === "spymaster" && (
				<section className={sectionClass}>
					<BoardTeam display="board" team={team} />
					<div className={gridClass}>
						{words.map((word, i) => (
							<SpymasterCard key={word} index={i} text={word.toUpperCase()} color={colors[i]} />
						))}
					</div>
					<div className="lg:grid lg:grid-cols-2 lg:gap-3">
						<ClueBar />
						<ClueForm />
					</div>
					<RemainingWords className="max-sm:hidden md:hidden" />
					<BoardFooter roomCode={roomCode} type={type} team={team} />
				</section>
			)}
		</>
	);
}
