"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useClue } from "@/components/reusables/ClueContext";
import RoomCodeChip from "@/components/reusables/RoomCodeChip";
import { useLanguage } from "@/i18n/LanguageContext";


type ChatChannel = "room" | "spymasters";

type ChatMessage = {
  id: string;
  channel: ChatChannel;
  playerId: string;
  name: string;
  seat: string;
  text: string;
  at: number;
  event?: "left" | "renamed";
  oldName?: string;
};

const CHAT_MAX_LENGTH = 200;
const UNREAD_MAX = 99;
const STICK_DISTANCE = 40;

const EMPTY: Record<ChatChannel, ChatMessage[]> = { room: [], spymasters: [] };

function seatColor(seat: string): string {
  if (seat.startsWith("red")) return "text-(--color-brand-red)";
  if (seat.startsWith("blue")) return "text-(--color-brand-blue)";
  return "text-amber-900/70";
}

// distribute channel according to their role
function channelsFor(isSpymaster: boolean): ChatChannel[] {
  return isSpymaster ? ["spymasters", "room"] : ["room"];
}

function seatAccent(seat: string): string {
  if (seat.startsWith("red")) return "bg-(--color-brand-red)";
  if (seat.startsWith("blue")) return "bg-(--color-brand-blue)";
  return "bg-amber-400";
}

// System notice, set apart from the messages: thin rules on both sides, a light card in the middle
function Notice({ message, icon, title, subtitle }: { message: ChatMessage; icon: ReactNode; title: ReactNode; subtitle: string }) {
  return (
    <li role="status" className="my-2 flex shrink-0 items-center gap-3">
      <span aria-hidden className="h-px flex-1 bg-linear-to-r from-transparent to-amber-400/60" />
      <div className="flex max-w-[85%] items-center gap-2.5 rounded-2xl bg-white px-3 py-2 shadow-sm ring-1 ring-amber-500/20">
        <span aria-hidden className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-white", seatAccent(message.seat))}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
            {icon}
          </svg>
        </span>
        <p className="min-w-0 text-left leading-tight">
          <span className="block break-words text-sm font-semibold text-amber-950">{title}</span>
          <span className="block text-xs text-amber-900/50">
            {subtitle}
          </span>
        </p>
      </div>
      <span aria-hidden className="h-px flex-1 bg-linear-to-l from-transparent to-amber-400/60" />
    </li>
  );
}

// Door with an arrow going out
const LEAVE_ICON = (
  <>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="m16 17 5-5-5-5" />
    <path d="M21 12H9" />
  </>
);

// Pencil
const RENAME_ICON = (
  <>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </>
);

function RoleLabel({ children }: { children: ReactNode }) {
  return <span className="text-[0.65rem] font-bold uppercase tracking-widest text-amber-500">{children}</span>;
}

type ChatProps = {
  className?: string;
  roomCode: string;
};

export default function Chat({ className, roomCode }: ChatProps) {
  const { socket, playerId, seat } = useClue();
  const { t } = useLanguage();
  const c = t.game.chat;
  const isSpymaster = seat.endsWith("-spymaster");
  const channels = channelsFor(isSpymaster);

  const [active, setActive] = useState<ChatChannel>(channels[0]);
  const [messages, setMessages] = useState(EMPTY);
  const [unread, setUnread] = useState<Record<ChatChannel, number>>({ room: 0, spymasters: 0 });
  const [text, setText] = useState("");
  const listRef = useRef<HTMLUListElement>(null);
  const activeRef = useRef(active);
  const stickRef = useRef(true);
  const inputId = useId();

  function roleOf(seat: string): string {
    return seat.endsWith("-spymaster") ? c.roleSpymaster : c.roleOperative;
  }

  // "{role} {username}\n…": split around the name so it can take the team color
  function leftParts({ seat }: ChatMessage): [string, string] {
    const [before, after = ""] = c.playerLeft.replace("{role}", roleOf(seat)).split("{username}");
    return [before, after];
  }

  function renderNotice(message: ChatMessage) {
    if (message.event === "renamed") {
      return (
        <Notice
          key={message.id}
          message={message}
          icon={RENAME_ICON}
          subtitle={c.playerRenamed}
          title={
            <>
              <RoleLabel>{roleOf(message.seat)}</RoleLabel>{" "}
              <span className="font-normal text-amber-900/50 line-through decoration-amber-900/30">{message.oldName}</span>
              <span aria-hidden className="mx-1 text-amber-500">→</span>
              <span className="sr-only">{` ${c.renamedTo} `}</span>
              <span className={seatColor(message.seat)}>{message.name}</span>
            </>
          }
        />
      );
    }
    const [role, rest] = leftParts(message);
    return (
      <Notice
        key={message.id}
        message={message}
        icon={LEAVE_ICON}
        subtitle={rest.trim()}
        title={
          <>
            <RoleLabel>{role.trim()}</RoleLabel>{" "}
            <span className={seatColor(message.seat)}>{message.name}</span>
          </>
        }
      />
    );
  }

  const readOnly = active === "room" && isSpymaster;
  const canWrite = Boolean(socket && playerId) && !readOnly;

  useEffect(() => {
    if (!socket) {
      return;
    }
    const loadHistory = () => {
      for (const channel of channelsFor(isSpymaster)) {
        socket.emit("chat:history", channel, (history: ChatMessage[]) =>
          setMessages((current) => ({ ...current, [channel]: history })));
      }
    };
    const onMessage = (message: ChatMessage) => {
      setMessages((current) => ({ ...current, [message.channel]: [...current[message.channel], message] }));
      if (message.channel !== activeRef.current) {
        setUnread((current) => ({ ...current, [message.channel]: current[message.channel] + 1 }));
      }
    };
    socket.on("connect", loadHistory);
    socket.on("chat", onMessage);
    if (socket.connected) {
      loadHistory();
    }
    return () => {
      socket.off("connect", loadHistory);
      socket.off("chat", onMessage);
    };
  }, [socket, isSpymaster]);

  const shown = messages[active];

  useEffect(() => {
    const list = listRef.current;
    if (list && stickRef.current) {
      list.scrollTop = list.scrollHeight;
    }
  }, [shown]);

  function onScroll() {
    const list = listRef.current;
    if (list) {
      stickRef.current = list.scrollHeight - list.scrollTop - list.clientHeight < STICK_DISTANCE;
    }
  }

  function selectTab(channel: ChatChannel) {
    activeRef.current = channel;
    stickRef.current = true;
    setActive(channel);
    setUnread((current) => ({ ...current, [channel]: 0 }));
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !socket?.connected || !canWrite) {
      return;
    }
    socket.emit("chat", { channel: active, text: trimmed });
    setText("");
  }

  const tabLabel: Record<ChatChannel, string> = { room: c.tabRoom, spymasters: c.tabSpymasters };

  return (
    <aside className={cn("flex flex-col rounded-2xl bg-amber-100 p-6 text-left", className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-display text-2xl tracking-widest uppercase text-amber-900">{c.title}</h3>
        <RoomCodeChip code={roomCode} className="shrink-0"/>
      </div>
      {channels.length > 1 && (
        <div role="tablist" className="mb-3 flex gap-2">
          {channels.map((channel) => (
            <button
              key={channel}
              type="button"
              role="tab"
              aria-selected={active === channel}
              onClick={() => selectTab(channel)}
              className={cn(
                "relative flex-1 rounded-full px-3 py-1.5 text-sm font-semibold transition",
                active === channel ? "bg-amber-500 text-white shadow" : "bg-white/70 text-amber-900 hover:bg-white"
              )}
            >
              {tabLabel[channel]}
              {unread[channel] > 0 && (
                <span
                  aria-label={c.unread.replace("{count}", String(unread[channel]))}
                  className="absolute -top-1.5 -right-1 min-w-5 rounded-full bg-(--color-brand-red) px-1.5 text-xs leading-5 text-white"
                >
                  {unread[channel] > UNREAD_MAX ? `${UNREAD_MAX}+` : unread[channel]}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
      <div className="relative mb-3 h-48 md:h-auto md:min-h-16 md:flex-1">
        <ul ref={listRef} onScroll={onScroll} role={channels.length > 1 ? "tabpanel" : undefined} aria-live="polite" className="absolute inset-0 flex flex-col gap-1 overflow-y-auto overscroll-contain rounded-xl bg-white/70 p-3">
          {shown.length === 0 ? (
            <li className="m-auto text-sm text-amber-900/40">{c.empty}</li>
          ) : (
            shown.map((message) =>
              message.event ? (
                renderNotice(message)
              ) : (
                <li key={message.id} className="break-words text-sm text-amber-950">
                  <span className={cn("font-semibold", seatColor(message.seat))}>
                    {message.playerId === playerId ? c.you : message.name}
                  </span>
                  {" : "}
                  {message.text}
                </li>
              )
            )
          )}
        </ul>
      </div>
      {readOnly ? (
        <p className="rounded-full bg-white/50 px-4 py-3 text-center text-xs text-amber-900/60">{c.readOnly}</p>
      ) : (
        <form onSubmit={send}>
          <label htmlFor={inputId} className="sr-only">{c.placeholder}</label>
          <fieldset disabled={!canWrite} className="flex w-full min-w-0 items-center gap-2 rounded-full bg-white p-2 shadow-md ring-1 ring-amber-900/10 focus-within:ring-2 focus-within:ring-amber-500 disabled:opacity-50">
            <input
              id={inputId}
              value={text}
              maxLength={CHAT_MAX_LENGTH}
              autoComplete="off"
              placeholder={c.placeholder}
              onChange={(event) => setText(event.target.value)}
              className="w-full min-w-0 flex-1 bg-transparent px-3 py-2 text-amber-950 placeholder:text-amber-900/40 focus:outline-none"
            />
            <button type="submit" className="shrink-0 rounded-full bg-amber-500 px-4 py-2 font-display tracking-widest text-white hover:bg-amber-600 active:bg-amber-700">
              {c.send}
            </button>
          </fieldset>
        </form>
      )}
    </aside>
  );
}
