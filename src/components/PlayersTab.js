"use client";

import { useEffect, useState } from "react";
import LivePlayers from "@/components/LivePlayers";

export default function PlayersTab() {
  const [players, setPlayers] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/presence/", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setPlayers(data.players);
        setError("");
      } catch (e) {
        setError(e.message || "Could not load players.");
      }
    }
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, []);

  if (error) return <p>{error}</p>;
  if (!players) return <p>Loading players...</p>;
  return <LivePlayers players={players} />;
}