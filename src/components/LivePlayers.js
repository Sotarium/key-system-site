"use client";

import { useEffect, useState } from "react";
import s from "./LivePlayers.module.css";

const PAGE_SIZE = 12;

function timeLeft(expiresAt) {
  if (expiresAt === "Lifetime") return "Lifetime"; if (!expiresAt) return "Unknown";
  const mins = Math.floor((new Date(expiresAt) - Date.now()) / 60000);
  if (Number.isNaN(mins)) return "Unknown";
  if (mins < 0) return "Expired";
  if (mins < 1) return "Under 1 min";
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${mins % 60}m` : `${mins}m`;
}

function Avatar({ player, className }) {
  return player.avatarUrl ? (
    <img className={className} src={player.avatarUrl} alt="" />
  ) : (
    <span className={className}>{player.username[0]?.toUpperCase()}</span>
  );
}

function Panel({ player, onClose }) {
  const [, setTick] = useState(0);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const timer = setInterval(() => setTick((n) => n + 1), 30000);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearInterval(timer);
    };
  }, [onClose]);

  return (
    <div className={s.backdrop} onClick={onClose}>
      <aside className={s.panel} role="dialog" aria-modal="true" aria-label={player.username} onClick={(e) => e.stopPropagation()}>
        <button className={s.close} onClick={onClose} autoFocus>Close</button>
        <Avatar player={player} className={s.big} />
        <h2>{player.username}</h2>
        <div className={s.gameCard}>
          {player.gameIconUrl ? (
            <img src={player.gameIconUrl} alt="" />
          ) : (
            <span>{player.game[0]?.toUpperCase()}</span>
          )}
          <strong>{player.game}</strong>
        </div>
        <dl className={s.facts}>
          <div><dt>Active for</dt><dd>{player.startedAt ? `${Math.floor((Date.now() - new Date(player.startedAt)) / 3600000)}h ${Math.floor((Date.now() - new Date(player.startedAt)) / 60000) % 60}m` : "Unknown"}</dd></div>
          <div><dt>Key time left</dt><dd>{timeLeft(player.keyExpiresAt)}</dd></div>
          <div><dt>Executor</dt><dd>{player.executor}</dd></div>
          {player.userId && <div><dt>User ID</dt><dd>{player.userId}</dd></div>}
        </dl>
        {player.userId && (
          <a className={s.profile} href={`https://www.roblox.com/users/${player.userId}/profile`} target="_blank" rel="noreferrer">
            Open Roblox profile
          </a>
        )}
      </aside>
    </div>
  );
}

// players: [{ username, executor, game, avatarUrl, keyExpiresAt, userId, gameIconUrl }]
export default function LivePlayers({ players = [] }) {
  const [query, setQuery] = useState("");
  const [executor, setExecutor] = useState("All");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  // One row per player per game, so reconnects don't show twice
  const unique = [...new Map(players.map((p) => [`${p.username}|${p.game}`, p])).values()];
  const counts = unique.reduce((acc, p) => ({ ...acc, [p.executor]: (acc[p.executor] || 0) + 1 }), {});
  const filters = [["All", unique.length], ...Object.entries(counts).sort((a, b) => b[1] - a[1])];

  const q = query.trim().toLowerCase();
  const shown = unique.filter(
    (p) =>
      (executor === "All" || p.executor === executor) &&
      (p.username.toLowerCase().includes(q) || p.game.toLowerCase().includes(q))
  );
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <section className={s.wrap}>
      <header className={s.head}>
        <h1 className={s.title}>
          {unique.length} {unique.length === 1 ? "player" : "players"} online
        </h1>
        <input
          className={s.search}
          type="search"
          aria-label="Search by player or game"
          placeholder="Search player or game"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setPage(1); }}
        />
      </header>

      <div className={s.filters}>
        {filters.map(([name, count]) => (
          <button
            key={name}
            className={s.chip}
            aria-pressed={executor === name}
            onClick={() => { setExecutor(name); setPage(1); }}
          >
            {name} <span>{count}</span>
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className={s.empty}>
          {unique.length ? "No players match. Clear the search or pick All." : "Nobody is running the script right now."}
        </p>
      ) : (
        <ul className={s.list}>
          {rows.map((p) => (
            <li key={`${p.username}|${p.game}`}>
              <button className={s.row} onClick={() => setSelected(p)}>
                <Avatar player={p} className={s.avatar} />
                <span className={s.who}>
                  <strong>{p.username}</strong>
                  <small>{p.game}</small>
                </span>
                <span className={s.tag}>{p.executor}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav className={s.pager}>
          <button className={s.chip} disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
          <span>Page {current} of {pages}</span>
          <button className={s.chip} disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
        </nav>
      )}

      {selected && <Panel player={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}