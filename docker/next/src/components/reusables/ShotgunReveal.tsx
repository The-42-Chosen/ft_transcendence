"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import CardLabel, { cardShapeClass } from "@/components/reusables/CardLabel";
import { playShotgunSequence } from "@/lib/shotgunSound";

/* TIMELINE (ms) */
const SHOTS = [480, 860, 1240];
const SHATTER = 1420;
const GUN_OUT = 1700;
const TOTAL = 2600;

const PELLETS = 7;
const SHARD_COLS = 6;
const SHARD_ROWS = 3;

type Hole = { x: number; y: number; scale: number; rot: number; shot: number };
type Spark = { x: number; y: number; sx: number; sy: number; shot: number };
type Shard = { clip: string; dx: number; dy: number; rot: number; delay: number };
type Dust = { x: number; y: number; dx: number; dy: number; size: number; delay: number };

type Fx = { holes: Hole[]; sparks: Spark[]; shards: Shard[]; dust: Dust[] };

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function makeFx(): Fx {
	const holes: Hole[] = [];
	const sparks: Spark[] = [];

	SHOTS.forEach((_, shot) => {
		const cx = rand(28, 72);
		const cy = rand(32, 68);
		for (let i = 0; i < PELLETS; i++) {
			const a = rand(0, Math.PI * 2);
			const r = Math.sqrt(Math.random());
			holes.push({
				x: clamp(cx + Math.cos(a) * r * 16, 6, 94),
				y: clamp(cy + Math.sin(a) * r * 38, 10, 90),
				scale: rand(0.7, 1.15),
				rot: rand(0, 360),
				shot,
			});
		}
		for (let i = 0; i < 8; i++) {
			const a = rand(0, Math.PI * 2);
			const d = rand(18, 46);
			sparks.push({ x: cx, y: cy, sx: Math.cos(a) * d, sy: Math.sin(a) * d, shot });
		}
	});

	// Jittered grid, each cell cut into two triangles
	const pts: [number, number][][] = [];
	for (let r = 0; r <= SHARD_ROWS; r++) {
		pts.push([]);
		for (let c = 0; c <= SHARD_COLS; c++) {
			const edgeX = c === 0 || c === SHARD_COLS;
			const edgeY = r === 0 || r === SHARD_ROWS;
			const x = (c / SHARD_COLS) * 100 + (edgeX ? 0 : rand(-6, 6));
			const y = (r / SHARD_ROWS) * 100 + (edgeY ? 0 : rand(-12, 12));
			pts[r].push([x, y]);
		}
	}
	const shards: Shard[] = [];
	for (let r = 0; r < SHARD_ROWS; r++) {
		for (let c = 0; c < SHARD_COLS; c++) {
			const a = pts[r][c], b = pts[r][c + 1], d = pts[r + 1][c], e = pts[r + 1][c + 1];
			const tris = Math.random() < 0.5 ? [[a, b, e], [a, e, d]] : [[a, b, d], [b, e, d]];
			for (const tri of tris) {
				const mx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3;
				const my = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
				const vx = mx - 50;
				const vy = my - 50;
				shards.push({
					clip: `polygon(${tri.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(", ")})`,
					dx: vx * rand(1.6, 3) + rand(-15, 15),
					dy: vy * rand(1.2, 2.4) + rand(60, 160),
					rot: rand(-260, 260),
					delay: Math.hypot(vx, vy * 0.4) * 1.4 + rand(0, 40),
				});
			}
		}
	}

	const dust: Dust[] = Array.from({ length: 26 }, () => ({
		x: rand(5, 95),
		y: rand(10, 90),
		dx: rand(-40, 40),
		dy: rand(-70, -20),
		size: rand(2, 5),
		delay: rand(0, 160),
	}));

	return { holes, sparks, shards, dust };
}

function shotAnimation(name: string, duration: number, offset = 0, easing = "ease-out") {
	// No fill mode: several runs of one keyframe share the element, a held frame would mask the others
	return SHOTS.map((t) => `${name} ${duration}ms ${easing} ${t + offset}ms`).join(", ");
}

/* Same shake as the cover, for the real card beneath */
export const cardShakeAnimation = shotAnimation("spas-shake", 220);

function BulletHole({ hole, animated }: { hole: Hole; animated: boolean }) {
	return (
		<span
			className="spas-hole"
			style={{
				left: `${hole.x}%`,
				top: `${hole.y}%`,
				"--s": hole.scale,
				"--r": `${hole.rot}deg`,
				animation: animated ? `spas-hole 260ms cubic-bezier(.2,1.6,.4,1) ${SHOTS[hole.shot]}ms both` : undefined,
			} as CSSProperties}
		>
			<svg viewBox="-50 -50 100 100" className="spas-crack" aria-hidden>
				<path d="M0 0 L38 -9 M0 0 L-30 -26 M0 0 L-8 42 M0 0 L44 22 M0 0 L-42 12 M18 -4 L26 -20 M-14 -12 L-18 -30" />
			</svg>
		</span>
	);
}

function Cover({ text, className, holes, animated }: { text: string; className: string; holes: Hole[]; animated: boolean }) {
	return (
		// Opaque board-colored backing: the spymaster's hidden colors are translucent and must not show the real card
		<div className={cn(cardShapeClass, "absolute inset-0 h-full! min-h-0! w-full overflow-hidden bg-amber-100 px-0!")}>
			<div className={cn(cardShapeClass, className, "flex h-full! min-h-0! w-full items-center justify-center")}>
				<CardLabel text={text} />
			</div>
			{holes.map((hole, i) => <BulletHole key={i} hole={hole} animated={animated} />)}
		</div>
	);
}

function Spas12() {
	return (
		<svg viewBox="0 0 320 100" className="spas-svg" aria-hidden>
			<defs>
				<linearGradient id="spas-metal" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#5b6170" />
					<stop offset="0.45" stopColor="#2a2e38" />
					<stop offset="1" stopColor="#12141a" />
				</linearGradient>
				<linearGradient id="spas-poly" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#3a3d44" />
					<stop offset="1" stopColor="#0c0d10" />
				</linearGradient>
			</defs>

			{/* folding stock */}
			<g fill="none" stroke="#2a2e38" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
				<path d="M246 36 L306 32 L312 68 L250 58" />
				<path d="M250 58 L306 32" strokeWidth="3" />
				<path d="M306 32 Q296 16 280 22" strokeWidth="3.5" />
			</g>
			<rect x="306" y="28" width="11" height="46" rx="4" fill="url(#spas-poly)" />

			{/* receiver */}
			<path d="M168 24 H246 L250 30 V58 H168 Z" fill="url(#spas-metal)" stroke="#0a0b0e" strokeWidth="1.5" />
			<rect x="186" y="30" width="26" height="9" rx="2" fill="#07080a" />
			<rect x="190" y="32" width="18" height="5" rx="1" fill="#b48a3c" />
			<path d="M170 28 H244" stroke="#8a91a3" strokeWidth="1" opacity="0.6" />

			{/* pistol grip + trigger */}
			<path d="M222 58 L246 58 L252 96 Q244 100 234 98 L226 72 Z" fill="url(#spas-poly)" stroke="#0a0b0e" strokeWidth="1.5" />
			<path d="M200 58 Q200 80 222 78" fill="none" stroke="#1f232b" strokeWidth="4" />
			<path d="M212 58 Q214 68 210 72" fill="none" stroke="#5b6170" strokeWidth="3" strokeLinecap="round" />

			{/* magazine tube */}
			<rect x="26" y="44" width="144" height="10" rx="3" fill="url(#spas-metal)" stroke="#0a0b0e" strokeWidth="1" />

			{/* barrel */}
			<rect x="2" y="30" width="170" height="9" rx="2" fill="url(#spas-metal)" stroke="#0a0b0e" strokeWidth="1" />
			<rect x="0" y="29" width="6" height="11" rx="1.5" fill="#0d0e12" />
			<rect x="7" y="22" width="4" height="8" fill="#1d2027" />

			{/* perforated heat shield */}
			<rect x="18" y="24" width="140" height="17" rx="4" fill="url(#spas-metal)" stroke="#0a0b0e" strokeWidth="1.2" />
			<g fill="#07080a">
				{Array.from({ length: 11 }, (_, i) => (
					<circle key={i} cx={28 + i * 12} cy={32.5} r={3.4} />
				))}
			</g>

			{/* pump fore-end */}
			<g className="spas-pump" style={{ animation: shotAnimation("spas-pump", 300, 150, "ease-in-out") }}>
				<rect x="58" y="40" width="74" height="21" rx="7" fill="url(#spas-poly)" stroke="#0a0b0e" strokeWidth="1.5" />
				<g stroke="#4a4e57" strokeWidth="2" strokeLinecap="round">
					{Array.from({ length: 8 }, (_, i) => (
						<path key={i} d={`M${66 + i * 8} 45 V56`} />
					))}
				</g>
			</g>
		</svg>
	);
}

/* True from the moment a card gets found (not when it was already found on load) until the sequence ends */
export function useShotgunBlast(found: boolean) {
	const [previous, setPrevious] = useState(found);
	const [blasting, setBlasting] = useState(false);
	if (previous !== found) {
		setPrevious(found);
		setBlasting(found);
	}
	const done = useCallback(() => setBlasting(false), []);
	return [blasting, done] as const;
}

type ShotgunRevealProps = {
	anchorRef: RefObject<HTMLElement | null>;
	text: string;
	coverClassName: string;
	onDone: () => void;
};

export default function ShotgunReveal({ anchorRef, text, coverClassName, onDone }: ShotgunRevealProps) {
	const stageRef = useRef<HTMLDivElement>(null);
	const [fx] = useState(makeFx);

	// Follow the card (scroll, resize) for the whole sequence
	useLayoutEffect(() => {
		const stage = stageRef.current;
		const anchor = anchorRef.current;
		if (!stage || !anchor) {
			return;
		}
		const first = anchor.getBoundingClientRect();
		stage.dataset.side = first.left + first.width / 2 > window.innerWidth / 2 ? "left" : "right";
		let frame = 0;
		const tick = () => {
			const r = anchor.getBoundingClientRect();
			stage.style.transform = `translate(${r.left}px, ${r.top}px)`;
			stage.style.width = `${r.width}px`;
			stage.style.height = `${r.height}px`;
			stage.style.setProperty("--w", `${r.width}px`);
			stage.style.setProperty("--h", `${r.height}px`);
			frame = requestAnimationFrame(tick);
		};
		tick();
		return () => cancelAnimationFrame(frame);
	}, [anchorRef]);

	// Sound, in step with the animation; stopped if the card unmounts mid-sequence
	useEffect(() => playShotgunSequence(SHOTS, SHATTER), []);

	useEffect(() => {
		const timer = setTimeout(onDone, TOTAL);
		return () => clearTimeout(timer);
	}, [onDone]);

	return createPortal(
		<div ref={stageRef} className="spas-stage" aria-hidden>
			{/* the target */}
			<div className="absolute inset-0" style={{ animation: shotAnimation("spas-shake", 220) }}>
				<div className="absolute inset-0" style={{ animation: `spas-vanish 1ms linear ${SHATTER}ms both` }}>
					<Cover text={text} className={coverClassName} holes={fx.holes} animated />
				</div>
				{fx.shards.map((s, i) => (
					<div
						key={i}
						className="spas-shard"
						style={{
							clipPath: s.clip,
							"--dx": `${s.dx}%`,
							"--dy": `${s.dy}%`,
							"--rot": `${s.rot}deg`,
							animation: `spas-shard 950ms cubic-bezier(.25,.6,.45,1) ${SHATTER + s.delay}ms both`,
						} as CSSProperties}
					>
						<Cover text={text} className={coverClassName} holes={fx.holes} animated={false} />
					</div>
				))}
				{fx.sparks.map((s, i) => (
					<span
						key={i}
						className="spas-spark"
						style={{
							left: `${s.x}%`,
							top: `${s.y}%`,
							"--sx": `${s.sx}px`,
							"--sy": `${s.sy}px`,
							animation: `spas-spark 380ms ease-out ${SHOTS[s.shot]}ms both`,
						} as CSSProperties}
					/>
				))}
				{fx.dust.map((d, i) => (
					<span
						key={i}
						className={cn("spas-dust", coverClassName)}
						style={{
							left: `${d.x}%`,
							top: `${d.y}%`,
							width: d.size,
							height: d.size,
							"--dx": `${d.dx}px`,
							"--dy": `${d.dy}px`,
							animation: `spas-dust 900ms ease-out ${SHATTER + d.delay}ms both`,
						} as CSSProperties}
					/>
				))}
				<span className="spas-glow" style={{ animation: `spas-glow 650ms ease-out ${SHATTER}ms both` }} />
			</div>

			{/* the shooter */}
			<div className="spas-mirror">
				<div className="spas-mount">
					<div style={{ animation: `spas-in 380ms cubic-bezier(.2,.9,.3,1.15) both, spas-out 450ms ease-in ${GUN_OUT}ms forwards` }}>
						<div className="spas-recoil" style={{ animation: shotAnimation("spas-recoil", 260) }}>
							<Spas12 />
							{SHOTS.map((t, i) => (
								<span key={i} className="spas-flash" style={{ animation: `spas-flash 120ms ease-out ${t}ms both` }}>
									<svg viewBox="-50 -50 100 100">
										<path d="M50 0 L10 -8 L30 -34 L0 -12 L-6 -46 L-14 -10 L-50 0 L-14 10 L-6 46 L0 12 L30 34 L10 8 Z" fill="#ffd86b" />
										<path d="M30 0 L6 -5 L14 -18 L-2 -6 L-24 0 L-2 6 L14 18 L6 5 Z" fill="#fff8d6" />
									</svg>
								</span>
							))}
							{SHOTS.map((t, i) => (
								<span key={i} className="spas-smoke" style={{ animation: `spas-smoke 700ms ease-out ${t + 40}ms both` }} />
							))}
						</div>
						{SHOTS.map((t, i) => (
							<span key={i} className="spas-shell" style={{ animation: `spas-shell 750ms cubic-bezier(.3,.5,.6,1) ${t + 230}ms both` }} />
						))}
					</div>
				</div>
			</div>
		</div>,
		document.body,
	);
}
