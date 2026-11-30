"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Parameters = {
	title: string;
	subtitle: string;
	content: string;
	bContent: string;
	onClose?: () => void;
	cancelContent?: string;
	onConfirm?: () => void;
	tone?: "default" | "danger";
	children?: ReactNode;
}

const mainButtonClass = "rounded-full font-display tracking-widest text-white shadow-lg transition hover:scale-105 disabled:opacity-50 disabled:hover:scale-100";
const toneClass = {
	default: "bg-amber-500 hover:bg-amber-600 active:bg-amber-700",
	danger: "bg-(--color-brand-red) hover:bg-(--color-brand-red-dark) active:bg-(--color-brand-red-dark)",
};

export default function Modal({ title, subtitle, content, bContent, onClose, cancelContent, onConfirm, tone = "default", children }: Parameters) {
	const ref = useRef<HTMLDialogElement>(null);

	useEffect(() => {
		ref.current?.showModal();
	}, []);

	// Escape or the cancel button close the dialog without "confirm" as return value
	function handleClose() {
		if (ref.current?.returnValue === "confirm") {
			onConfirm?.();
		}
		onClose?.();
	}

	return (
		<dialog
			ref={ref}
			onClose={handleClose}
			onClick={(e) => e.stopPropagation()}
			className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl bg-amber-100 p-6 text-center text-amber-950 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm sm:p-10"
		>
			<h2 className="font-display text-4xl tracking-wide">{title}</h2>
			{subtitle && (
				<p className="mt-3 whitespace-pre-line text-balance font-agent text-base leading-relaxed text-amber-900/80">{subtitle}</p>
			)}
			{children}
			{content && (
				<p className="mt-3 whitespace-pre-line text-balance font-agent text-sm leading-relaxed text-amber-900/70">{content}</p>
			)}
			<form method="dialog" className="mt-8">
				{cancelContent ? (
					<div className="flex flex-col-reverse items-center justify-center gap-3 sm:flex-row">
						<button
							value="cancel"
							className="h-11 min-w-32 rounded-full border border-amber-400 bg-white/70 px-6 font-agent text-sm text-amber-900 shadow-sm transition-colors hover:bg-amber-200 active:bg-amber-300"
						>
							{cancelContent}
						</button>
						<button value="confirm" className={cn(mainButtonClass, toneClass[tone], "h-11 min-w-32 px-8 text-xl")}>
							{bContent}
						</button>
					</div>
				) : (
					<button value="confirm" className={cn(mainButtonClass, toneClass[tone], "px-10 py-3 text-2xl")}>
						{bContent}
					</button>
				)}
			</form>
		</dialog>
	);
}
