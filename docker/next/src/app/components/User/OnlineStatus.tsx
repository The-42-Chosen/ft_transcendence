"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/i18n/LanguageContext";

const ONLINE_TIMEOUT = 25_000;
const STATUS_CHECK_INTERVAL = 5_000;

type OnlineStatusProps = {
  userId: number;
};

export default function OnlineStatus({
  userId,
}: OnlineStatusProps) {
  const { t } = useLanguage();
  const [online, setOnline] = useState(false);

  useEffect(() => {
    async function checkStatus() {
      try {
        const response = await fetch(
          `/api/users/${userId}/presence`,
          {
            cache: "no-store",
          }
        );

        if (!response.ok) {
          setOnline(false);
          return;
        }

        const data = await response.json();

        if (!data.lastSeen) {
          setOnline(false);
          return;
        }

        const lastSeenTime = new Date(
          data.lastSeen
        ).getTime();

        const difference =
          Date.now() - lastSeenTime;

        setOnline(difference < ONLINE_TIMEOUT);
      } catch {
        setOnline(false);
      }
    }

    checkStatus();

    const interval = setInterval(checkStatus, STATUS_CHECK_INTERVAL);

    return () => clearInterval(interval);
  }, [userId]);

  return (
    <span
      className={
        online
          ? "text-green-500"
          : "text-gray-500"
      }
    >
      {online ? t.commons.online : t.commons.offline}
    </span>
  );
}