import { useMemo, useState } from "react";
import { analyzeDiceBid } from "../engine";
import { ResultCard, type Metric } from "./ResultCard";
import { pct } from "../format";

export function DicePanel() {
  const [alivePlayers, setAlivePlayers] = useState(4);
  const [dicePerPlayer, setDicePerPlayer] = useState(5);
  const [myDice, setMyDice] = useState<number[]>([3, 3, 5, 2, 6]);
  const [onesWild, setOnesWild] = useState(false);
  const [bidQty, setBidQty] = useState(6);
  const [bidFace, setBidFace] = useState(3);
  const [myPoison, setMyPoison] = useState(0);

  function setDie(index: number, value: number) {
    setMyDice((prev) => prev.map((d, i) => (i === index ? value : d)));
  }

  function resizeDice(n: number) {
    setDicePerPlayer(n);
    setMyDice((prev) => {
      const next = prev.slice(0, n);
      while (next.length < n) next.push(1);
      return next;
    });
  }

  const result = useMemo(
    () =>
      analyzeDiceBid({
        alivePlayers,
        dicePerPlayer,
        myDice,
        onesWild,
        currentBid: { quantity: bidQty, face: bidFace },
        myPoison,
      }),
    [alivePlayers, dicePerPlayer, myDice, onesWild, bidQty, bidFace, myPoison],
  );

  const verdictText =
    result.recommendation === "call"
      ? "CALL LIAR"
      : result.recommendation === "raise"
        ? "SAFE TO RAISE"
        : "BORDERLINE";

  const metrics: Metric[] = [
    {
      label: "Bid is true",
      value: pct(result.pBidTrue),
      tone: result.pBidTrue < 0.45 ? "bad" : result.pBidTrue > 0.55 ? "good" : "warn",
    },
    { label: "Exactly right (spot on)", value: pct(result.pSpotOn) },
    { label: "Expected total of face", value: result.expectedTotal.toFixed(1) },
    {
      label: "Suggested raise",
      value: result.suggestedRaise
        ? `${result.suggestedRaise.quantity}×${result.suggestedRaise.face}`
        : "—",
    },
  ];

  return (
    <div className="grid">
      <div className="panel">
        <h2>Liar's Dice — the situation</h2>
        <div className="row">
          <NumField label="Players still alive" value={alivePlayers} min={2} max={6} onChange={setAlivePlayers} />
          <NumField label="Dice per player" value={dicePerPlayer} min={1} max={6} onChange={resizeDice} />
        </div>

        <div className="field">
          <label>Your dice</label>
          <div className="dice-input">
            {myDice.map((d, i) => (
              <select
                key={i}
                value={d}
                onChange={(e) => setDie(i, Number(e.target.value))}
              >
                {[1, 2, 3, 4, 5, 6].map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            ))}
          </div>
        </div>

        <label className="checkbox">
          <input
            type="checkbox"
            checked={onesWild}
            onChange={(e) => setOnesWild(e.target.checked)}
          />
          Traditional rules — 1s are wild
        </label>

        <div className="row" style={{ marginTop: 12 }}>
          <NumField label="Current bid quantity" value={bidQty} min={1} max={alivePlayers * dicePerPlayer} onChange={setBidQty} />
          <div className="field">
            <label>Current bid face</label>
            <select value={bidFace} onChange={(e) => setBidFace(Number(e.target.value))}>
              {[1, 2, 3, 4, 5, 6].map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>

        <NumField label="Poison you've already drunk (2 = out)" value={myPoison} min={0} max={2} onChange={setMyPoison} />
      </div>

      <ResultCard
        verdictText={verdictText}
        verdictClass={result.recommendation}
        confidence={result.confidence}
        metrics={metrics}
        reasons={result.reasons}
      />
    </div>
  );
}

function NumField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="field">
      <label>{label}</label>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isNaN(n)) return;
          onChange(Math.max(min, Math.min(max, n)));
        }}
      />
    </div>
  );
}
