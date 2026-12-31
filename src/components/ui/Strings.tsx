const SAG = [[0, 300], [300, 620], [620, 930], [930, 1260], [1260, 1600]], INK = ["#ffdf4f", "#ff5f8a", "#54c7ff", "#ff9a3d", "#4fe0a8", "#b98bff"];
const at = ([a, b]: number[], t: number) => ({ x: a + (b - a) * t, y: 14 + 4 * 62 * t * (1 - t) });
/** Hung across the top of a birthday page: bunting while they wait, party lights on the day. */
export function Strings({ lit }: { lit: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 1600 130" preserveAspectRatio="xMidYMin slice" className="strings">{SAG.map(([a, b], s) => <g key={a}><path d={`M${a} 14 Q${(a + b) / 2} 138 ${b} 14`} fill="none" stroke={lit ? "#6b2140" : "#3d0319"} strokeWidth="3" />
      {Array.from({ length: lit ? 6 : 5 }, (_, i) => { const n = lit ? 6 : 5, p = at([a, b], (i + 0.5) / n), c = INK[(s * n + i) % 6]; return lit
        ? <g key={i} className="bulb" style={{ "--i": (s * 6 + i) % 7 } as React.CSSProperties}><circle cx={p.x} cy={p.y + 17} r="26" fill={c} opacity=".2" /><rect x={p.x - 4} y={p.y - 2} width="8" height="9" rx="2" fill="#2b0716" /><path d={`M${p.x - 5} ${p.y + 6} Q${p.x - 14} ${p.y + 19} ${p.x} ${p.y + 29} Q${p.x + 14} ${p.y + 19} ${p.x + 5} ${p.y + 6} Z`} fill={c} /><circle cx={p.x - 3} cy={p.y + 14} r="3" fill="#fff" opacity=".85" /></g>
        : <path key={i} d={`M${p.x - 22} ${p.y - 3} H${p.x + 22} L${p.x} ${p.y + 42} Z`} fill={["#d00530", "#2536f0", "#ffdf4f", "#fff5fa", "#7a2bf0"][(s * 5 + i) % 5]} />; })}</g>)}</svg>
  );
}
