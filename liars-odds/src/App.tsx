import { useState } from "react";
import { CardPanel } from "./components/CardPanel";
import { DicePanel } from "./components/DicePanel";
import { PlayersPanel } from "./components/PlayersPanel";
import type { PlayerRecord } from "./engine";

type Mode = "deck" | "dice";

export default function App() {
  const [mode, setMode] = useState<Mode>("deck");
  const [players, setPlayers] = useState<PlayerRecord[]>([]);

  return (
    <div className="app">
      <header className="masthead">
        <div>
          <h1>
            Liar's Bar <span>Odds Assistant</span>
          </h1>
          <div className="tagline">
            A manual-input probability and strategy calculator. You type in only
            what a fair player already sees — your own hand or dice, the table
            type, what's been revealed, and the bids — and it returns honest
            odds and the higher-EV play. It never reads the game or reveals
            hidden cards or dice.
          </div>
        </div>
      </header>

      <div className="tabs">
        <button
          className={`tab ${mode === "deck" ? "active" : ""}`}
          onClick={() => setMode("deck")}
        >
          Liar's Deck
        </button>
        <button
          className={`tab ${mode === "dice" ? "active" : ""}`}
          onClick={() => setMode("dice")}
        >
          Liar's Dice
        </button>
      </div>

      {mode === "deck" ? <CardPanel players={players} /> : <DicePanel />}

      {mode === "deck" && (
        <div style={{ marginTop: 16 }}>
          <PlayersPanel players={players} setPlayers={setPlayers} />
        </div>
      )}

      <div className="disclaimer">
        Everything above is computed from information you enter by hand — the
        same public information any player at the table can observe (your own
        cards/dice, the declared table type, revealed cards, bids, and outcomes
        of past reveals). This tool does not connect to, read, or modify any
        game, and cannot show you an opponent's hidden cards or dice.
      </div>
    </div>
  );
}
