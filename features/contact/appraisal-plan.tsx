/** Plano de un lote de ejemplo. Los números son las referencias de la lista que lo acompaña. */
export function AppraisalPlan() {
  const marks = [[430, 452], [68, 210], [262, 262], [160, 348], [414, 132]];
  return (
    <svg className="plan" viewBox="0 0 560 490" role="img" aria-label="Plano de una casa en su lote, con los cinco aspectos que se evalúan en la visita">
      <path className="plan-street" d="M0 424H560V480H0Z" />
      <path className="plan-dash" d="M20 452H400M460 452H540" />
      <rect className="plan-lot" x="68" y="24" width="424" height="376" />
      <rect className="plan-pool" x="372" y="64" width="84" height="136" rx="10" />
      <g className="plan-tree"><circle cx="122" cy="80" r="26" /><circle cx="176" cy="62" r="17" /><circle cx="446" cy="346" r="24" /></g>
      <path className="plan-floor" d="M112 144H330V236H396V364H112Z" />
      <path className="plan-wall" d="M112 144H176M216 144H330V236H396V364H336M296 364H112V144" />
      <path className="plan-wall plan-inner" d="M220 144V196M220 228V262M112 252H150M184 252H220M220 300V364M300 236H330M300 236V250M300 284V364" />
      <path className="plan-door" d="M336 364A40 40 0 0 0 296 324V364M150 252A34 34 0 0 1 184 218V252M220 196A32 32 0 0 1 252 228H220" />
      <path className="plan-path" d="M300 364V400M332 364V400" />
      {marks.map(([x, y], i) => (
        <g key={i} className="plan-mark"><circle cx={x} cy={y} r="17" /><text x={x} y={y + 5.5} textAnchor="middle">{i + 1}</text></g>
      ))}
    </svg>
  );
}
