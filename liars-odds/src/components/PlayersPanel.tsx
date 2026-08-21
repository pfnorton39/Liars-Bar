import { useState } from "react";
import {
  bluffRate,
  callAccuracy,
  emptyPlayer,
  evidenceStrength,
  type PlayerRecord,
} from "../engine";

interface PlayersPanelProps {
  players: PlayerRecord[];
  setPlayers: (p: PlayerRecord[]) => void;
}

export function PlayersPanel({ players, setPlayers }: PlayersPanelProps) {
  const [name, setName] = useState("");

  function addPlayer() {
    const trimmed = name.trim();
    if (!trimmed) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setPlayers([...players, emptyPlayer(id, trimmed)]);
    setName("");
  }

  function update(id: string, patch: Partial<PlayerRecord>) {
    setPlayers(players.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  function remove(id: string) {
    setPlayers(players.filter((p) => p.id !== id));
  }

  return (
    <div className="panel">
      <h2>Opponents & reads</h2>
      <p className="hint" style={{ marginTop: 0 }}>
        Log only what everyone sees when a challenge is revealed. This builds a
        Bayesian bluff-rate you can fold into the deck analysis.
      </p>
      <div className="row" style={{ marginBottom: 12 }}>
        <div className="field" style={{ flex: 2 }}>
          <label htmlFor="new-player">Add opponent</label>
          <input
            id="new-player"
            value={name}
            placeholder="Name / seat"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addPlayer()}
          />
        </div>
        <div className="field" style={{ flex: 0, justifyContent: "flex-end" }}>
          <label>&nbsp;</label>
          <button className="primary" onClick={addPlayer}>
            Add
          </button>
        </div>
      </div>

      <div className="players">
        {players.length === 0 && (
          <div className="hint">No opponents tracked yet.</div>
        )}
        {players.map((p) => {
          const rate = bluffRate(p);
          const acc = callAccuracy(p);
          return (
            <div className="player" key={p.id}>
              <div className="top">
                <span className="name">{p.name}</span>
                <span className="rate">
                  bluff {(rate * 100).toFixed(0)}% · evidence{" "}
                  {(evidenceStrength(p) * 100).toFixed(0)}%
                  {acc !== null && ` · calls ${(acc * 100).toFixed(0)}%`}
                </span>
              </div>
              <div className="chip-row">
                <button
                  className="chip"
                  onClick={() =>
                    update(p.id, { bluffsRevealed: p.bluffsRevealed + 1 })
                  }
                >
                  + caught bluffing ({p.bluffsRevealed})
                </button>
                <button
                  className="chip"
                  onClick={() =>
                    update(p.id, { truthsRevealed: p.truthsRevealed + 1 })
                  }
                >
                  + shown honest ({p.truthsRevealed})
                </button>
                <button
                  className="chip"
                  onClick={() =>
                    update(p.id, { callsCorrect: p.callsCorrect + 1 })
                  }
                >
                  + good call ({p.callsCorrect})
                </button>
                <button
                  className="chip"
                  onClick={() => update(p.id, { callsWrong: p.callsWrong + 1 })}
                >
                  + bad call ({p.callsWrong})
                </button>
                <button className="ghost" onClick={() => remove(p.id)}>
                  remove
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
