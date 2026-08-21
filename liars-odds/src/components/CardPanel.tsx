import { useMemo, useState } from "react";
import {
  analyzeCardClaim,
  bluffRate,
  DECK_PRESETS,
  evidenceStrength,
  suggestClaimSize,
  type PlayerRecord,
} from "../engine";
import { ResultCard, type Metric } from "./ResultCard";
import { pct } from "../format";

interface CardPanelProps {
  players: PlayerRecord[];
}

export function CardPanel({ players }: CardPanelProps) {
  const [presetId, setPresetId] = useState(DECK_PRESETS[0].id);
  const preset = DECK_PRESETS.find((p) => p.id === presetId) ?? DECK_PRESETS[0];

  const [myValidCards, setMyValidCards] = useState(2);
  const [myHandSize, setMyHandSize] = useState(preset.handSize);
  const [revealedTotal, setRevealedTotal] = useState(0);
  const [revealedValid, setRevealedValid] = useState(0);
  const [claimCount, setClaimCount] = useState(2);
  const [myPulls, setMyPulls] = useState(0);
  const [opponentPulls, setOpponentPulls] = useState(0);
  const [opponentId, setOpponentId] = useState("");
  const [useHistory, setUseHistory] = useState(true);

  const opponent = players.find((p) => p.id === opponentId);

  const result = useMemo(() => {
    const behavioural =
      useHistory && opponent
        ? {
            opponentBluffRate: bluffRate(opponent),
            behaviouralWeight: Math.min(0.6, evidenceStrength(opponent)),
          }
        : {};
    return analyzeCardClaim({
      deck: preset,
      myValidCards,
      myHandSize,
      revealedTotal,
      revealedValid,
      claimCount,
      myPulls,
      opponentPulls,
      ...behavioural,
    });
  }, [
    preset,
    myValidCards,
    myHandSize,
    revealedTotal,
    revealedValid,
    claimCount,
    myPulls,
    opponentPulls,
    useHistory,
    opponent,
  ]);

  const claimHelp = suggestClaimSize(myValidCards);

  const verdictText =
    result.recommendation === "call"
      ? "CALL LIAR"
      : result.recommendation === "trust"
        ? "TRUST & PLAY ON"
        : "BORDERLINE";

  const metrics: Metric[] = [
    {
      label: "Bluff probability",
      value: pct(result.pBluff),
      tone: result.pBluff > 0.55 ? "bad" : result.pBluff < 0.45 ? "good" : "warn",
    },
    { label: "Truth by counting", value: pct(result.pClaimTrueByCounting) },
    {
      label: "Shot risk if you call",
      value: pct(result.myShotRiskIfCall),
      tone: "bad",
    },
    {
      label: "Shot risk on them",
      value: pct(result.opponentShotRiskIfCall),
      tone: "good",
    },
  ];

  return (
    <div className="grid">
      <div className="panel">
        <h2>Liar's Deck — the situation</h2>
        <div className="field">
          <label htmlFor="deck">Deck variant</label>
          <select
            id="deck"
            value={presetId}
            onChange={(e) => {
              const next =
                DECK_PRESETS.find((p) => p.id === e.target.value) ??
                DECK_PRESETS[0];
              setPresetId(next.id);
              setMyHandSize(next.handSize);
            }}
          >
            {DECK_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <span className="hint">{preset.note}</span>
        </div>

        <div className="row">
          <NumField label="Valid cards in YOUR hand" value={myValidCards} min={0} max={myHandSize} onChange={setMyValidCards} />
          <NumField label="Your hand size" value={myHandSize} min={0} max={preset.totalCards} onChange={setMyHandSize} />
        </div>

        <div className="row">
          <NumField label="Cards revealed this round" value={revealedTotal} min={0} max={preset.totalCards} onChange={setRevealedTotal} />
          <NumField label="…of which were valid" value={revealedValid} min={0} max={revealedTotal} onChange={setRevealedValid} />
        </div>

        <div className="field">
          <label htmlFor="claim">Opponent just claimed (cards played)</label>
          <select id="claim" value={claimCount} onChange={(e) => setClaimCount(Number(e.target.value))}>
            {[1, 2, 3].map((n) => (
              <option key={n} value={n}>
                {n} card{n > 1 ? "s" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="row">
          <NumField label="Trigger pulls YOU survived" value={myPulls} min={0} max={5} onChange={setMyPulls} />
          <NumField label="Trigger pulls THEY survived" value={opponentPulls} min={0} max={5} onChange={setOpponentPulls} />
        </div>

        <div className="field">
          <label htmlFor="opp">Opponent making the claim</label>
          <select id="opp" value={opponentId} onChange={(e) => setOpponentId(e.target.value)}>
            <option value="">— none / no read —</option>
            {players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (bluff {(bluffRate(p) * 100).toFixed(0)}%)
              </option>
            ))}
          </select>
          <label className="checkbox" style={{ marginTop: 6 }}>
            <input
              type="checkbox"
              checked={useHistory}
              onChange={(e) => setUseHistory(e.target.checked)}
            />
            Fold this opponent's track record into the estimate
          </label>
        </div>

        <p className="hint">
          Your play: {claimHelp.note}
        </p>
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
