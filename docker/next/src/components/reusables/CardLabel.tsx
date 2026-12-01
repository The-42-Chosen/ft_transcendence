import type { CSSProperties } from "react";

type Parameters = {
	text: string;
};

export const cardShapeClass = "@container h-full min-h-10 rounded-lg px-1 sm:h-16 sm:min-h-0 sm:rounded-xl sm:px-2 lg:h-20 xl:h-24 xl:rounded-2xl xl:px-3";

const fitClass = "tracking-normal text-[length:min(1.875rem,calc(250cqi/var(--len)))] sm:tracking-wide sm:text-[length:min(1.875rem,calc(235cqi/var(--len)))]";

export default function CardLabel({text}: Parameters) {
	return (
		<span
			className={`block w-full whitespace-nowrap text-center font-display leading-none ${fitClass}`}
			style={{ "--len": Math.max(text.length, 1) } as CSSProperties}
		>
			{text}
		</span>
	);
}
