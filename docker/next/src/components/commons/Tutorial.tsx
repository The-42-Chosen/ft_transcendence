"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import CardLabel from "@/components/reusables/CardLabel";
import { useLanguage } from "@/i18n/LanguageContext";
import { cn } from "@/lib/cn";
import { AI_PLAYER, cardColorClasses } from "@/lib/lobby";
import type { CardColor } from "@/lib/words";

// Example board: blue starts (9), red has 8, 7 bystanders, 1 assassin. Same order as tutorial.words.
const LAYOUT = "bbrnrbrnbxrnbrbnrbnrnbrnb";
const COLOR: Record<string, CardColor> = { r: "red", b: "blue", n: "neutral", x: "assassin" };
const colorAt = (i: number) => COLOR[LAYOUT[i]];

const panelClass = "rounded-3xl border border-white/10 bg-white/[0.03] p-5 shadow-[0_30px_80px_-40px_rgb(0_0_0/0.9)] backdrop-blur-sm sm:p-8";
const bodyClass = "text-pretty text-base leading-relaxed text-(--color-text-secondary)";

function Card({ word, color, hidden = false, className }: { word: string; color: CardColor; hidden?: boolean; className?: string }) {
	return (
		<div
			className={cn(
				"@container relative flex h-11 items-center justify-center overflow-hidden rounded-lg px-1 sm:h-14 sm:rounded-xl",
				hidden ? "word-card word-hidden" : cardColorClasses[color],
				className,
			)}
		>
			<CardLabel text={word} />
		</div>
	);
}

function Chapter({ id, index, title, children, visual, reverse = false }: { id: string; index: number; title: string; children: ReactNode; visual: ReactNode; reverse?: boolean }) {
	const { t } = useLanguage();
	return (
		<section id={id} className="scroll-mt-28 py-14 sm:py-20">
			<div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
				<div className={cn("text-left", reverse && "lg:order-2")}>
					<p className="flex items-center gap-3 font-agent text-xs uppercase tracking-[0.35em] text-(--color-accent-gold)">
						<span className="font-display text-3xl tracking-normal text-white/15">{String(index).padStart(2, "0")}</span>
						{t.tutorial.toc[index - 1]}
					</p>
					<h2 className="mt-3 font-display text-5xl tracking-wide text-(--color-text-primary) sm:text-6xl">{title}</h2>
					<div className="mt-5 flex flex-col gap-5">{children}</div>
				</div>
				<div className={cn(reverse && "lg:order-1")}>{visual}</div>
			</div>
		</section>
	);
}

function Icon({ path, className }: { path: string; className?: string }) {
	return (
		<svg aria-hidden viewBox="0 0 24 24" className={cn("size-5", className)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
			<path d={path} />
		</svg>
	);
}

const EYE = "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z";
const USERS = "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm13 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75";
const CHECK = "M20 6 9 17l-5-5";

/* 01 · Mission */
function MissionVisual() {
	const { t } = useLanguage();
	const m = t.tutorial.mission;
	const words = t.tutorial.words;
	const sample = [0, 2, 7, 5, 9, 4, 12, 3, 6];
	const roles = [
		{ title: m.spymaster, text: m.spymasterText, icon: EYE, hidden: false },
		{ title: m.operative, text: m.operativeText, icon: USERS, hidden: true },
	];
	return (
		<div className="grid gap-4 sm:grid-cols-2">
			{roles.map((role) => (
				<article key={role.title} className={cn(panelClass, "flex flex-col gap-4 text-left sm:p-6")}>
					<div className="flex items-center gap-3">
						<span className="flex size-10 items-center justify-center rounded-full bg-(--color-accent-gold)/15 text-(--color-accent-gold) ring-1 ring-(--color-accent-gold)/40">
							<Icon path={role.icon} />
						</span>
						<h3 className="font-display text-2xl tracking-wide">{role.title}</h3>
					</div>
					<div className="grid grid-cols-3 gap-1.5">
						{sample.map((i) => (
							<Card key={i} word={words[i]} color={colorAt(i)} hidden={role.hidden} className="h-9 sm:h-10" />
						))}
					</div>
					<p className="text-sm leading-relaxed text-(--color-text-secondary)">{role.text}</p>
				</article>
			))}
		</div>
	);
}

/* 02 · Board */
function BoardVisual() {
	const { t } = useLanguage();
	const b = t.tutorial.board;
	const [spymaster, setSpymaster] = useState(true);
	const legend = [
		{ count: 9, label: b.start, swatch: "word-blue" },
		{ count: 8, label: b.other, swatch: "word-red" },
		{ count: 7, label: b.neutral, swatch: "word-neutral" },
		{ count: 1, label: b.assassin, swatch: "word-assassin" },
	];
	return (
		<div className={panelClass}>
			<div role="tablist" className="mx-auto mb-5 flex w-fit rounded-full border border-white/10 bg-black/30 p-1">
				{[
					{ on: true, label: b.viewSpymaster, icon: EYE },
					{ on: false, label: b.viewOperative, icon: USERS },
				].map((tab) => (
					<button
						key={tab.label}
						type="button"
						role="tab"
						aria-selected={spymaster === tab.on}
						onClick={() => setSpymaster(tab.on)}
						className={cn(
							"flex items-center gap-2 whitespace-nowrap !rounded-full px-3 py-2 font-agent text-[0.65rem] uppercase tracking-wider transition sm:px-4 sm:text-xs sm:tracking-widest",
							spymaster === tab.on ? "!bg-(--color-accent-gold) text-(--color-bg-canvas)" : "!bg-transparent text-(--color-text-secondary) hover:text-(--color-text-primary)",
						)}
					>
						<Icon path={tab.icon} className="hidden size-4 sm:block" />
						{tab.label}
					</button>
				))}
			</div>
			<div className="grid grid-cols-5 gap-1.5 sm:gap-2">
				{t.tutorial.words.map((word, i) => (
					<Card key={`${i}-${spymaster}`} word={word} color={colorAt(i)} hidden={!spymaster} className="motion-safe:animate-flip-horizontal" />
				))}
			</div>
			<ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-left">
				{legend.map((item) => (
					<li key={item.label} className="flex items-center gap-2">
						<span className={cn("word-card size-4 shrink-0 rounded", item.swatch)} />
						<span className="font-display text-xl leading-none">{item.count}</span>
						<span className="font-agent text-xs leading-tight text-(--color-text-muted)">{item.label}</span>
					</li>
				))}
			</ul>
		</div>
	);
}

/* 03 · Clue */
function ClueVisual() {
	const { t } = useLanguage();
	const c = t.tutorial.clue;
	const words = t.tutorial.words;
	const cards = [
		{ i: 0, linked: true },
		{ i: 1, linked: true },
		{ i: 7, linked: false },
		{ i: 9, linked: false },
	];
	return (
		<div className={cn(panelClass, "flex flex-col items-center gap-6")}>
			<div className="flex items-center gap-3 rounded-full bg-amber-100 py-2 pr-2 pl-6 shadow-lg">
				<span className="font-display text-4xl tracking-[0.15em] text-amber-950">{c.word}</span>
				<span className="flex size-11 items-center justify-center rounded-full bg-(--color-brand-blue) font-display text-3xl text-white">2</span>
			</div>
			<svg aria-hidden viewBox="0 0 400 40" preserveAspectRatio="none" className="-my-3 h-8 w-full text-(--color-accent-gold)" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke">
				<path d="M200 0 C200 22 50 18 50 40" vectorEffect="non-scaling-stroke" />
				<path d="M200 0 C200 22 150 18 150 40" vectorEffect="non-scaling-stroke" />
			</svg>
			<div className="grid w-full grid-cols-4 gap-2">
				{cards.map(({ i, linked }) => (
					<div key={i} className="flex flex-col items-center gap-2">
						<Card
							word={words[i]}
							color={colorAt(i)}
							className={cn("w-full", linked && "ring-2 ring-(--color-accent-gold) ring-offset-2 ring-offset-(--color-bg-canvas)", colorAt(i) === "assassin" && "outline-2 outline-dashed outline-offset-4 outline-(--color-brand-red)")}
						/>
						<span className={cn("font-agent text-[0.6rem] uppercase tracking-widest", linked ? "text-(--color-accent-gold)" : "text-transparent")}>{c.linked}</span>
					</div>
				))}
			</div>
			<p className="flex items-start gap-2 rounded-2xl border border-(--color-brand-red)/40 bg-(--color-brand-red)/10 px-4 py-3 text-left text-sm text-(--color-text-primary)">
				<span aria-hidden>⚠</span>
				{c.trap}
			</p>
		</div>
	);
}

/* 04 · Guess (interactive) */
function GuessVisual() {
	const { t } = useLanguage();
	const g = t.tutorial.guess;
	const words = t.tutorial.words;
	const [revealed, setRevealed] = useState<number[]>([]);
	const outcomes: Record<CardColor, { title: string; text: string; tone: string }> = {
		blue: { title: g.team, text: g.teamText, tone: "text-(--color-status-online)" },
		neutral: { title: g.neutral, text: g.neutralText, tone: "text-amber-300" },
		red: { title: g.enemy, text: g.enemyText, tone: "text-(--color-brand-red)" },
		assassin: { title: g.assassin, text: g.assassinText, tone: "text-(--color-brand-red)" },
	};
	return (
		<div className={panelClass}>
			<p className="mb-5 font-agent text-xs uppercase tracking-[0.25em] text-(--color-accent-gold)">{g.try}</p>
			<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
				{[2, 0, 9, 7].map((i) => {
					const shown = revealed.includes(i);
					const outcome = outcomes[colorAt(i)];
					return (
						<div key={i} className="flex flex-col gap-2">
							<button
								type="button"
								disabled={shown}
								onClick={() => setRevealed((prev) => [...prev, i])}
								aria-label={words[i]}
								className={cn("!rounded-xl !bg-transparent p-0 transition", !shown && "word hover:-translate-y-0.5")}
							>
								<Card word={words[i]} color={colorAt(i)} hidden={!shown} className={cn("h-14 sm:h-16", shown && "motion-safe:animate-flip-horizontal")} />
							</button>
							<div className={cn("min-h-16 text-left transition-opacity duration-500", shown ? "opacity-100" : "opacity-0")} aria-live="polite">
								{shown && (
									<>
										<p className={cn("font-display text-lg tracking-wide", outcome.tone)}>{outcome.title}</p>
										<p className="text-xs leading-snug text-(--color-text-secondary)">{outcome.text}</p>
									</>
								)}
							</div>
						</div>
					);
				})}
			</div>
			<div className="mt-3 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
				<p className="text-left font-agent text-xs text-(--color-text-muted)">{g.endTurn}</p>
				<button
					type="button"
					onClick={() => setRevealed([])}
					disabled={revealed.length === 0}
					className="shrink-0 !rounded-full border border-white/15 !bg-white/5 px-4 py-1.5 font-agent text-xs uppercase tracking-widest transition hover:border-(--color-accent-gold) hover:text-(--color-accent-gold) disabled:opacity-30"
				>
					{g.reset}
				</button>
			</div>
		</div>
	);
}

/* 05 · Victory */
function WinVisual() {
	const { t } = useLanguage();
	const w = t.tutorial.win;
	const items = [
		{ title: w.all, text: w.allText, accent: "from-(--color-brand-blue)/30", icon: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Zm10 1h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" },
		{ title: w.assassin, text: w.assassinText, accent: "from-black/60", icon: "M12 2a8 8 0 0 0-8 8c0 3 1.5 4.5 3 5.5V19a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3.5c1.5-1 3-2.5 3-5.5a8 8 0 0 0-8-8Zm-3 9h.01M15 11h.01M10 20v-3m4 3v-3" },
		{ title: w.forfeit, text: w.forfeitText, accent: "from-(--color-brand-red)/30", icon: "M4 22V4m0 0s1.5-1 5-1 5 2 8 2 3-1 3-1v11s-1 1-3 1-5-2-8-2-5 1-5 1" },
	];
	return (
		<div className="grid gap-4">
			{items.map((item) => (
				<article key={item.title} className={cn(panelClass, "flex items-center gap-5 bg-linear-to-r to-transparent text-left sm:p-6", item.accent)}>
					<span className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-black/30 text-(--color-accent-gold)">
						<Icon path={item.icon} className="size-7" />
					</span>
					<div>
						<h3 className="font-display text-3xl tracking-wide">{item.title}</h3>
						<p className="text-sm leading-relaxed text-(--color-text-secondary)">{item.text}</p>
					</div>
				</article>
			))}
		</div>
	);
}

/* 06 · Agent Fmotte */
function Radar() {
	const { t } = useLanguage();
	const a = t.tutorial.ai;
	const words = t.tutorial.words;
	// [word index, distance from the clue, angle in degrees]
	const points: [number, number, number][] = [
		[0, 62, -35], [1, 74, 145], [12, 150, 70], [2, 135, -125], [6, 168, 15], [9, 112, 215], [7, 172, -75], [21, 125, 105],
	];
	const fill: Record<CardColor, string> = { blue: "var(--color-brand-blue)", red: "var(--color-brand-red)", neutral: "#d9a54a", assassin: "#000" };
	return (
		<figure className={cn(panelClass, "flex flex-col items-center")}>
			<svg viewBox="0 0 400 400" className="w-full max-w-sm" role="img" aria-label={a.caption}>
				{[60, 110, 160, 190].map((r) => (
					<circle key={r} cx="200" cy="200" r={r} fill="none" stroke="white" strokeOpacity={r === 190 ? 0.15 : 0.07} strokeDasharray={r === 190 ? "2 8" : undefined} />
				))}
				<circle cx="200" cy="200" r="100" fill="url(#halo)" />
				<defs>
					<radialGradient id="halo">
						<stop offset="0%" stopColor="rgb(244 201 93)" stopOpacity="0.25" />
						<stop offset="100%" stopColor="rgb(244 201 93)" stopOpacity="0" />
					</radialGradient>
				</defs>
				{points.map(([i, d, deg]) => {
					const x = 200 + d * Math.cos((deg * Math.PI) / 180);
					const y = 200 + d * Math.sin((deg * Math.PI) / 180);
					const color = colorAt(i);
					return (
						<g key={i}>
							{color === "blue" && d < 100 && <line x1="200" y1="200" x2={x} y2={y} stroke="var(--color-accent-gold)" strokeOpacity="0.6" strokeDasharray="3 4" />}
							{color === "assassin" && <circle cx={x} cy={y} r="18" fill="none" stroke="var(--color-brand-red)" strokeDasharray="3 3" />}
							<circle cx={x} cy={y} r="7" fill={fill[color]} stroke={color === "assassin" ? "var(--color-brand-red)" : "white"} strokeOpacity="0.6" strokeWidth="1.5" />
							<text x={x} y={y + 24} textAnchor="middle" className="fill-(--color-text-secondary) font-agent text-[11px] uppercase">{words[i]}</text>
						</g>
					);
				})}
				<circle cx="200" cy="200" r="9" fill="var(--color-accent-gold)" />
				<text x="200" y="182" textAnchor="middle" className="fill-(--color-accent-gold) font-display text-[22px] tracking-[0.15em]">{t.tutorial.clue.word}</text>
			</svg>
			<figcaption className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1 font-agent text-[0.65rem] uppercase tracking-widest text-(--color-text-muted)">
				<span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-(--color-brand-blue)" />{a.team}</span>
				<span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-(--color-brand-red)" />{a.enemy}</span>
				<span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-black ring-1 ring-(--color-brand-red)" />{a.assassin}</span>
			</figcaption>
			<p className="mt-3 text-center text-sm text-(--color-text-secondary)">{a.caption}</p>
		</figure>
	);
}

function AiCopy() {
	const { t } = useLanguage();
	const a = t.tutorial.ai;
	const wr = t.waitingRoom;
	return (
		<>
			<div className="flex items-center gap-5">
				<div className="relative shrink-0">
					<div aria-hidden className="absolute -inset-3 rounded-full bg-(--color-accent-gold)/25 blur-xl" />
					<Image src="/assets/images/agent_fmotte.png" alt={AI_PLAYER} width={112} height={112} className="relative size-24 rounded-full object-cover ring-2 ring-(--color-accent-gold) sm:size-28" />
				</div>
				<p className={bodyClass}>{a.text}</p>
			</div>

			<div>
				<h3 className="font-display text-3xl tracking-wide">{a.how}</h3>
				<ol className="mt-3 flex flex-col gap-3">
					{a.steps.map((step, i) => (
						<li key={step} className="flex gap-3 text-sm leading-relaxed text-(--color-text-secondary)">
							<span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-(--color-accent-gold)/50 font-display text-sm text-(--color-accent-gold)">{i + 1}</span>
							{step}
						</li>
					))}
				</ol>
			</div>

			<div className="rounded-2xl border border-white/10 bg-black/25 p-4">
				<h3 className="font-display text-2xl tracking-wide">{a.recruit}</h3>
				<p className="mt-1 text-sm text-(--color-text-secondary)">{a.recruitText}</p>
				<div aria-hidden className="mt-4 flex w-fit items-center gap-1 rounded-full bg-amber-100 p-1 shadow-sm">
					<span className="px-3 font-agent text-xs uppercase tracking-widest text-amber-900/60">{AI_PLAYER}</span>
					<span className="flex h-8 w-20 items-center justify-center rounded-full font-display text-base capitalize tracking-widest text-(--color-brand-red)">{wr.red}</span>
					<span className="flex h-8 w-20 items-center justify-center rounded-full bg-(--color-brand-blue) font-display text-base capitalize tracking-widest text-white shadow">{wr.blue}</span>
				</div>
			</div>
		</>
	);
}

/* 07 · Start */
function StartSteps() {
	const { t } = useLanguage();
	const s = t.tutorial.start;
	return (
		<div className={panelClass}>
			<ol className="relative flex flex-col gap-6">
				<span aria-hidden className="absolute top-4 bottom-4 left-[1.1rem] w-px bg-linear-to-b from-(--color-brand-red) via-(--color-accent-gold) to-(--color-brand-blue)" />
				{s.steps.map((step, i) => (
					<li key={step} className="relative flex items-start gap-4 text-left">
						<span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-(--color-accent-gold)/60 bg-(--color-bg-canvas) font-display text-xl text-(--color-accent-gold)">{i + 1}</span>
						<p className="pt-1.5 text-sm leading-relaxed text-(--color-text-primary)">{step}</p>
					</li>
				))}
			</ol>
			<p className="mt-6 border-t border-white/10 pt-4 text-left font-agent text-xs text-(--color-text-muted)">{s.note}</p>
		</div>
	);
}

export default function Tutorial() {
	const { t } = useLanguage();
	const tu = t.tutorial;
	const ids = ["mission", "board", "clue", "guess", "victory", "agent-fmotte", "start"];

	return (
		<div className="page-wide">
			<div className="flex flex-col items-center pt-16 pb-6 text-center sm:pt-24">
				<p className="font-agent text-xs uppercase tracking-[0.45em] text-(--color-accent-gold) motion-safe:animate-rise">{tu.kicker}</p>
				<h1 className="mt-4 bg-linear-to-b from-white to-(--color-text-secondary) bg-clip-text font-display text-[clamp(3.5rem,11vw,7.5rem)] leading-[0.9] tracking-[0.06em] text-transparent motion-safe:animate-rise">
					{tu.title}
				</h1>
				<div aria-hidden className="mt-6 flex w-full max-w-xs items-center gap-3">
					<span className="h-px flex-1 bg-linear-to-r from-transparent to-(--color-brand-red)" />
					<span className="size-1.5 rotate-45 bg-(--color-accent-gold)" />
					<span className="h-px flex-1 bg-linear-to-l from-transparent to-(--color-brand-blue)" />
				</div>
				<p className={cn(bodyClass, "mt-6 max-w-2xl text-balance")}>{tu.intro}</p>
				<nav aria-label={tu.title} className="mt-8 flex flex-wrap justify-center gap-2">
					{tu.toc.map((label, i) => (
						<a
							key={label}
							href={`#${ids[i]}`}
							className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 font-agent text-xs uppercase tracking-widest text-(--color-text-secondary) transition hover:border-(--color-accent-gold)/60 hover:text-(--color-accent-gold)"
						>
							<span className="mr-2 text-(--color-accent-gold)">{String(i + 1).padStart(2, "0")}</span>
							{label}
						</a>
					))}
				</nav>
			</div>

			<div className="divide-y divide-white/5">
				<Chapter id={ids[0]} index={1} title={tu.mission.title} visual={<MissionVisual />}>
					<p className={bodyClass}>{tu.mission.text}</p>
				</Chapter>

				<Chapter id={ids[1]} index={2} title={tu.board.title} visual={<BoardVisual />} reverse>
					<p className={bodyClass}>{tu.board.text}</p>
					<p className="font-agent text-sm text-(--color-accent-gold)">{tu.board.note}</p>
				</Chapter>

				<Chapter id={ids[2]} index={3} title={tu.clue.title} visual={<ClueVisual />}>
					<p className={bodyClass}>{tu.clue.text}</p>
					<ul className="flex flex-col gap-2">
						{tu.clue.rules.map((rule) => (
							<li key={rule} className="flex items-center gap-3 text-sm text-(--color-text-primary)">
								<Icon path={CHECK} className="size-4 shrink-0 text-(--color-accent-gold)" />
								{rule}
							</li>
						))}
					</ul>
				</Chapter>

				<Chapter id={ids[3]} index={4} title={tu.guess.title} visual={<GuessVisual />} reverse>
					<p className={bodyClass}>{tu.guess.text}</p>
				</Chapter>

				<Chapter id={ids[4]} index={5} title={tu.win.title} visual={<WinVisual />}>
					<p className={bodyClass}>{tu.win.allText}</p>
				</Chapter>

				<Chapter id={ids[5]} index={6} title={tu.ai.title} visual={<Radar />} reverse>
					<AiCopy />
				</Chapter>

				<Chapter id={ids[6]} index={7} title={tu.start.title} visual={<StartSteps />}>
					<p className={bodyClass}>{tu.start.note}</p>
				</Chapter>
			</div>

			<section className="relative my-16 overflow-hidden rounded-3xl border border-white/10 px-6 py-14 text-center sm:py-20">
				<div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-(--color-brand-red)/20 via-transparent to-(--color-brand-blue)/20" />
				<h2 className="font-display text-5xl tracking-wide sm:text-6xl">{tu.cta}</h2>
				<Link
					href="/play"
					className="group mt-8 inline-flex h-14 items-center justify-center gap-3 rounded-full bg-(--color-accent-gold) px-10 font-display text-2xl tracking-[0.18em] text-(--color-bg-canvas) shadow-[0_10px_40px_-10px_rgb(var(--rgb-accent-gold)/0.8)] transition hover:-translate-y-0.5"
				>
					{tu.play}
					<Icon path="M5 12h14M13 6l6 6-6 6" className="transition-transform group-hover:translate-x-1" />
				</Link>
			</section>
		</div>
	);
}
