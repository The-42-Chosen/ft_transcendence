/* Pump-action shotgun sounds, synthesized with Web Audio (no asset to load) */

let context: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function audio() {
	if (typeof window === "undefined" || !("AudioContext" in window)) {
		return null;
	}
	context ??= new AudioContext();
	if (context.state !== "running") {
		// Blocked until the page gets a user gesture: skip rather than play late
		context.resume().catch(() => {});
		return null;
	}
	if (!noise) {
		noise = context.createBuffer(1, context.sampleRate * 1.5, context.sampleRate);
		const data = noise.getChannelData(0);
		for (let i = 0; i < data.length; i++) {
			data[i] = Math.random() * 2 - 1;
		}
	}
	return { ctx: context, noise };
}

// Browsers only start audio after a user gesture: open the context on the first one,
// so it is already running when a card gets shot (possibly by another player)
if (typeof window !== "undefined") {
	const unlock = () => {
		audio();
		window.removeEventListener("pointerdown", unlock, true);
		window.removeEventListener("keydown", unlock, true);
	};
	window.addEventListener("pointerdown", unlock, true);
	window.addEventListener("keydown", unlock, true);
}

type Kit = { ctx: AudioContext; noise: AudioBuffer; out: GainNode };

function burst({ ctx, noise, out }: Kit, at: number, length: number, filter: BiquadFilterType, from: number, to: number, volume: number) {
	const src = ctx.createBufferSource();
	src.buffer = noise;
	src.playbackRate.value = 0.8 + Math.random() * 0.4;
	const band = ctx.createBiquadFilter();
	band.type = filter;
	band.frequency.setValueAtTime(from, at);
	band.frequency.exponentialRampToValueAtTime(to, at + length);
	const gain = ctx.createGain();
	gain.gain.setValueAtTime(0.0001, at);
	gain.gain.exponentialRampToValueAtTime(volume, at + 0.004);
	gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
	src.connect(band).connect(gain).connect(out);
	src.start(at, Math.random() * 0.5, length + 0.05);
}

function tone(kit: Kit, at: number, length: number, from: number, to: number, volume: number, type: OscillatorType = "sine") {
	const { ctx, out } = kit;
	const osc = ctx.createOscillator();
	osc.type = type;
	osc.frequency.setValueAtTime(from, at);
	osc.frequency.exponentialRampToValueAtTime(to, at + length);
	const gain = ctx.createGain();
	gain.gain.setValueAtTime(0.0001, at);
	gain.gain.exponentialRampToValueAtTime(volume, at + 0.005);
	gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
	osc.connect(gain).connect(out);
	osc.start(at);
	osc.stop(at + length + 0.05);
}

function blast(kit: Kit, at: number) {
	burst(kit, at, 0.05, "highpass", 2500, 1800, 0.9);     // crack
	burst(kit, at, 0.55, "lowpass", 6000, 180, 1.2);       // blast + tail
	burst(kit, at + 0.03, 0.9, "bandpass", 900, 120, 0.25); // room echo
	tone(kit, at, 0.35, 120, 35, 1.4);                     // chest thump
}

function pump(kit: Kit, at: number) {
	for (const [offset, freq] of [[0, 2200], [0.13, 1600]] as const) {
		burst(kit, at + offset, 0.045, "bandpass", freq, freq * 0.7, 0.55);
		tone(kit, at + offset, 0.03, 900, 500, 0.15, "square");
	}
}

function shellDrop(kit: Kit, at: number) {
	tone(kit, at, 0.08, 3200, 2900, 0.06, "triangle");
	tone(kit, at + 0.11, 0.06, 3400, 3100, 0.04, "triangle");
	tone(kit, at + 0.19, 0.05, 3000, 2800, 0.025, "triangle");
}

function shatter(kit: Kit, at: number) {
	burst(kit, at, 0.4, "highpass", 5000, 2500, 0.35);
	for (let i = 0; i < 7; i++) {
		tone(kit, at + 0.03 + Math.random() * 0.35, 0.07, 2500 + Math.random() * 3500, 1800, 0.04, "triangle");
	}
	burst(kit, at, 0.3, "lowpass", 900, 150, 0.4);
}

/* Plays the whole sequence (times in ms), returns a stop function */
export function playShotgunSequence(shots: number[], shatterAt: number, volume = 0.5) {
	const a = audio();
	if (!a) {
		return () => {};
	}
	const out = a.ctx.createGain();
	out.gain.value = volume;
	const comp = a.ctx.createDynamicsCompressor();
	out.connect(comp).connect(a.ctx.destination);
	const kit: Kit = { ...a, out };
	const t0 = a.ctx.currentTime + 0.02;

	for (const ms of shots) {
		blast(kit, t0 + ms / 1000);
		pump(kit, t0 + (ms + 150) / 1000);
		shellDrop(kit, t0 + (ms + 650) / 1000);
	}
	shatter(kit, t0 + shatterAt / 1000);
	const cleanup = setTimeout(() => {
		out.disconnect();
		comp.disconnect();
	}, shatterAt + 1500);

	return () => {
		clearTimeout(cleanup);
		out.gain.cancelScheduledValues(a.ctx.currentTime);
		out.gain.setValueAtTime(0, a.ctx.currentTime);
		setTimeout(() => {
			out.disconnect();
			comp.disconnect();
		}, 100);
	};
}
