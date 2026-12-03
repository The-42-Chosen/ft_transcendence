"use client";

import Image from "next/image";
import { useLanguage } from "@/i18n/LanguageContext";
import { cn } from "@/lib/cn";
import { AI_PLAYER } from "@/lib/lobby";

import Avatar, {
  getAvatarColor,
} from "@/app/components/User/Avatar";

type Parameters = {
  userId?: number;
  name: string;
  avatarUrl?: string | null;
  isYou?: boolean;
};

export default function PlayerSlot({
  userId,
  name,
  avatarUrl,
  isYou = false,
}: Parameters) {
  const { t } = useLanguage();
  const isAi = name === AI_PLAYER;

  return (
    <li className="flex w-16 flex-col items-center gap-1.5 transition-transform hover:-translate-y-0.5">
      <div
        className={cn(
          "relative rounded-full shadow-md",
          isYou
            ? "ring-4 ring-amber-500"
            : isAi
              ? "ring-2 ring-cyan-400"
              : "ring-2 ring-white"
        )}
      >
        {isAi ? (
          <div
            className="flex size-14 items-center justify-center rounded-full bg-slate-800 text-3xl"
            aria-hidden
          >
            <Image
              src="/assets/images/agent_fmotte.png"
              width={200}
              height={200}
              className="h-auto w-auto overflow-hidden rounded-full"
              alt={t.game.aiAvatarAlt}
              loading="eager"
            />
          </div>
        ) : userId ? (
          <Avatar
            userId={userId}
            username={name}
            avatarUrl={avatarUrl}
            size={56}
          />
        ) : (
          <div
            className={`flex size-14 items-center justify-center rounded-full font-bold text-white ${getAvatarColor(name)}`}
          >
            {name.slice(0, 2).toUpperCase()}
          </div>
        )}

        {isAi && (
          <span className="absolute -right-1.5 -bottom-1 rounded-full bg-cyan-400 px-1.5 text-[10px] font-bold leading-4 text-slate-900 shadow">
            AI
          </span>
        )}
      </div>

      <span
        className={cn(
          "w-full truncate text-center text-xs",
          isYou
            ? "font-bold text-amber-800"
            : isAi
              ? "font-semibold text-cyan-800"
              : "font-medium text-black/70"
        )}
        title={name}
      >
        {name}
      </span>
    </li>
  );
}