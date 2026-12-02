"use client";

import { useEffect } from "react";

const HEARTBEAT_INTERVAL = 10_000;

type PresenceHeartbeatProps = {
  userId: number;
};

export default function PresenceHeartbeat({
  userId,
}: PresenceHeartbeatProps) {
  useEffect(() => {
    async function updatePresence() {
      await fetch(`/api/users/${userId}/presence`, {
        method: "POST",
      });
    }

    updatePresence();

    const interval = setInterval(updatePresence, HEARTBEAT_INTERVAL);

    return () => {
      clearInterval(interval);
    };
  }, [userId]);

  return null;
}