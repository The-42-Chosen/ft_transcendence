"use client";

import Link from "next/link";
import { useLanguage } from "@/i18n/LanguageContext";
import { cn } from "@/lib/cn";

// 5x5 board seen in perspective behind the title: r = red agent, b = blue agent, x = assassin, . = neutral
const BOARD = "r.b.." + ".b.r." + "..x.b" + "r..b." + ".r..b";

const tileClass: Record<string, string> = {
	r: "border-(--color-brand-red)/50 bg-(--color-brand-red)/25 shadow-[0_0_40px_-6px_rgb(var(--rgb-brand-red)/0.7)]",
	b: "border-(--color-brand-blue)/50 bg-(--color-brand-blue)/25 shadow-[0_0_40px_-6px_rgb(var(--rgb-brand-blue)/0.7)]",
	x: "border-(--color-accent-gold)/40 bg-black/70 shadow-[0_0_30px_-8px_rgb(var(--rgb-accent-gold)/0.6)]",
	".": "border-white/10 bg-white/[0.03]",
};

const GRAIN =
	"url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

function Backdrop() {
	return (
		<div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-(--color-bg-canvas)">
			{/* Team glows */}
			<div className="absolute -left-1/4 top-1/4 size-[60vmax] rounded-full bg-(--color-brand-red)/20 blur-[120px]" />
			<div className="absolute -right-1/4 top-0 size-[60vmax] rounded-full bg-(--color-brand-blue)/20 blur-[120px]" />

			{/* Board in perspective */}
			<div className="absolute inset-x-0 -bottom-[4%] flex sm:-bottom-[18%] justify-center [perspective:1100px] [mask-image:linear-gradient(to_top,black_10%,transparent_75%)]">
				<div className="grid w-[min(64rem,150vw)] grid-cols-5 gap-3 [transform:rotateX(62deg)] sm:gap-5">
					{BOARD.split("").map((kind, index) => (
						<div
							key={index}
							className={cn("aspect-[8/5] rounded-xl border motion-safe:animate-drift", tileClass[kind])}
							style={{ animationDelay: `${(index % 7) * -2}s` }}
						/>
					))}
				</div>
			</div>

			{/* Crosshair, echoing the logo */}
			<svg viewBox="0 0 800 800" className="absolute left-1/2 top-[42%] w-[min(56rem,140vw)] -translate-x-1/2 -translate-y-1/2 text-white">
				<circle cx="400" cy="400" r="300" fill="none" stroke="currentColor" strokeOpacity="0.07" />
				<circle cx="400" cy="400" r="230" fill="none" stroke="currentColor" strokeOpacity="0.05" />
				<g className="origin-center motion-safe:animate-[spin_90s_linear_infinite]">
					<circle cx="400" cy="400" r="340" fill="none" stroke="currentColor" strokeOpacity="0.12" strokeDasharray="2 14" />
				</g>
				<g stroke="currentColor" strokeOpacity="0.18">
					<line x1="400" y1="40" x2="400" y2="130" />
					<line x1="400" y1="670" x2="400" y2="760" />
					<line x1="40" y1="400" x2="130" y2="400" />
					<line x1="670" y1="400" x2="760" y2="400" />
				</g>
			</svg>

			{/* Vignette and film grain */}
			<div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,var(--color-bg-canvas)_95%)]" />
			<div className="absolute inset-0 opacity-[0.07] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
		</div>
	);
}

function LogoTitle({ text }: { text: string }) {
	let lights = 0;
	return (
		<span aria-hidden className="bg-linear-to-b from-white via-[#dfe6f3] to-[#8a97b3] bg-clip-text text-transparent">
			{text.split("").map((letter, index) => {
				// Lights under the capitals of the name: SynClues -> S and C
				if (letter === letter.toLowerCase()) {
					return letter;
				}
				const blue = lights++ % 2 === 0;
				return (
					<span key={index} className="relative">
						{letter}
						<span
							className={cn(
								"absolute -bottom-[0.14em] left-1/2 size-[0.09em] -translate-x-1/2 rounded-full",
								blue
									? "bg-(--color-brand-blue) shadow-[0_0_0.25em_0.05em_rgb(var(--rgb-brand-blue))]"
									: "bg-(--color-brand-red) shadow-[0_0_0.25em_0.05em_rgb(var(--rgb-brand-red))]",
							)}
						/>
					</span>
				);
			})}
		</span>
	);
}

export default function Cover() {
	const { t } = useLanguage();
	const c = t.cover;
	const stats = [
		{ value: "2", label: c.teams },
		{ value: "25", label: c.words },
		{ value: "1", label: c.assassin },
	];

	return (
		<section className="relative isolate flex flex-1 items-center justify-center overflow-hidden px-4 py-16">
			<Backdrop />

			<div className="flex max-w-3xl flex-col items-center text-center">
				<p className="font-agent text-[0.7rem] uppercase tracking-[0.45em] text-(--color-accent-gold) motion-safe:animate-rise sm:text-xs">
					{c.kicker}
				</p>

				<h1
					aria-label={c.title}
					className="mt-6 pl-[0.06em] font-logo text-[clamp(2rem,7.6vw,6.75rem)] leading-none tracking-[0.06em] uppercase drop-shadow-[0_8px_40px_rgb(0_0_0/0.6)] motion-safe:animate-rise"
					style={{ animationDelay: "120ms" }}
				>
					<LogoTitle text={c.title} />
				</h1>

				{/* Red / gold / blue rule, as under the logo */}
				<div className="mt-6 flex w-full max-w-md items-center gap-3 motion-safe:animate-rise" style={{ animationDelay: "240ms" }}>
					<span className="h-px flex-1 bg-linear-to-r from-transparent to-(--color-brand-red)" />
					<span className="size-1.5 rotate-45 bg-(--color-accent-gold) shadow-[0_0_12px_rgb(var(--rgb-accent-gold))]" />
					<span className="h-px flex-1 bg-linear-to-l from-transparent to-(--color-brand-blue)" />
				</div>

				<p
					className="mt-5 font-display text-[clamp(1.25rem,4vw,2rem)] uppercase tracking-[0.5em] pl-[0.5em] text-(--color-accent-gold) motion-safe:animate-rise"
					style={{ animationDelay: "300ms" }}
				>
					Happy End
				</p>

				<p
					className="mt-3 max-w-xl text-balance font-agent text-sm leading-relaxed text-(--color-text-secondary) motion-safe:animate-rise sm:text-base"
					style={{ animationDelay: "360ms" }}
				>
					{c.pitch}
				</p>

				<dl className="mt-8 flex items-start gap-8 motion-safe:animate-rise sm:gap-14" style={{ animationDelay: "480ms" }}>
					{stats.map(({ value, label }) => (
						<div key={label} className="flex flex-col-reverse items-center gap-1">
							<dt className="font-agent text-[0.65rem] uppercase tracking-[0.3em] text-(--color-text-muted)">{label}</dt>
							<dd className="font-display text-4xl leading-none text-(--color-text-primary) sm:text-5xl">{value}</dd>
						</div>
					))}
				</dl>

				<div
					className="mt-10 flex w-full flex-col items-center gap-3 motion-safe:animate-rise sm:w-auto sm:flex-row sm:gap-4"
					style={{ animationDelay: "600ms" }}
				>
					<Link
						href="/play"
						className="group flex h-14 w-full items-center justify-center gap-3 rounded-full bg-(--color-accent-gold) px-10 font-display text-2xl tracking-[0.18em] text-(--color-bg-canvas) shadow-[0_10px_40px_-10px_rgb(var(--rgb-accent-gold)/0.8)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_50px_-10px_rgb(var(--rgb-accent-gold))] active:translate-y-0 sm:w-auto"
					>
						{c.play}
						<svg aria-hidden viewBox="0 0 24 24" className="size-5 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
							<path d="M5 12h14M13 6l6 6-6 6" />
						</svg>
					</Link>
					<Link
						href="/tutorial"
						className="flex h-14 w-full items-center justify-center rounded-full border border-white/15 bg-white/5 px-10 font-display text-2xl tracking-[0.18em] text-(--color-text-primary) backdrop-blur-md transition hover:border-(--color-accent-gold)/70 hover:text-(--color-accent-gold) sm:w-auto"
					>
						{c.rules}
					</Link>
				</div>
			</div>
		</section>
	);
}
