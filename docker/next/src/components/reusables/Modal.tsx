"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Parameters = {
	title: string;
	subtitle: string;
	content: string;
	bContent: string;
	onClose?: () => void;
	cancelContent?: string;
	onConfirm?: () => void;
	children?: ReactNode;
}

export default function Modal({title, subtitle, content, bContent, onClose, cancelContent, onConfirm, children}: Parameters) {
	const ref = useRef<HTMLDialogElement>(null);

	useEffect(() => {
		ref.current?.showModal();
	}, []);

	function handleClose() {
		if (ref.current?.returnValue === "confirm") {
			onConfirm?.();
		}
		onClose?.();
	}

	return (
		<dialog className="m-auto w-[min(28rem,calc(100vw-2rem))] text-center p-6 sm:p-10 bg-amber-100 rounded-2xl align-middle" ref={ref} onClose={handleClose} onClick={(e) => e.stopPropagation()}>
			<h2 className="mb-5 font-display text-4xl tracking-wide">{title}</h2>
			<h3 className="mb-2 tracking-wide">{subtitle}</h3>
			{children}
			<p className="mb-2">{content}</p>
			<form method="dialog" className="flex flex-col items-center gap-2">
				<button value="confirm" className=" mt-2 font-medium disabled:opacity-50 rounded-full bg-amber-500 px-10 py-3 font-display text-2xl tracking-widest text-white shadow-lg transition hover:scale-105 hover:bg-amber-600 active:bg-amber-700 disabled:hover:scale-100 disabled:hover:bg-amber-500">{bContent}</button>
				{cancelContent && (
					<button value="cancel" className="bg-transparent font-agent text-sm text-black/60 transition-colors hover:bg-transparent hover:text-black">
						{cancelContent}
					</button>
				)}
			</form>
		</dialog>
	);
}
