/**
 * RiskGauge – animated semi-circle gauge for risk score 0–1
 */
export default function RiskGauge({ score = 0, label = 'Risk Score', size = 160 }) {
    const pct = Math.min(1, Math.max(0, score));
    const angle = pct * 180;                 // 0° → 180°
    const r = 70;
    const cx = size / 2;
    const cy = size / 2 + 10;

    // Arc path (semi-circle, left to right)
    const toRad = (deg) => (deg * Math.PI) / 180;
    const startX = cx - r;
    const startY = cy;
    const endX = cx + r;
    const endY = cy;

    // Needle tip
    const needleAngle = -180 + angle;       // starts at left (-180°)
    const needleX = cx + r * 0.78 * Math.cos(toRad(needleAngle));
    const needleY = cy + r * 0.78 * Math.sin(toRad(needleAngle));

    // Color by risk
    const color =
        pct > 0.75 ? '#ef4444' :
            pct > 0.5 ? '#f97316' :
                pct > 0.25 ? '#eab308' : '#22c55e';

    const label2 =
        pct > 0.75 ? 'CRITICAL' :
            pct > 0.5 ? 'HIGH' :
                pct > 0.25 ? 'MEDIUM' : 'LOW';

    return (
        <div className="flex flex-col items-center gap-1">
            <svg width={size} height={size * 0.65} viewBox={`0 0 ${size} ${size * 0.65}`}>
                {/* Background track */}
                <path
                    d={`M ${startX} ${cy} A ${r} ${r} 0 0 1 ${endX} ${cy}`}
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="12"
                    strokeLinecap="round"
                />
                {/* Colored fill arc */}
                {pct > 0 && (
                    <path
                        d={`M ${startX} ${cy} A ${r} ${r} 0 ${angle > 180 ? 1 : 0} 1 ${needleX} ${needleY}`}
                        fill="none"
                        stroke={color}
                        strokeWidth="12"
                        strokeLinecap="round"
                        style={{ filter: `drop-shadow(0 0 6px ${color})` }}
                    />
                )}
                {/* Needle */}
                <line
                    x1={cx} y1={cy}
                    x2={needleX} y2={needleY}
                    stroke={color}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    style={{ filter: `drop-shadow(0 0 4px ${color})` }}
                />
                {/* Center dot */}
                <circle cx={cx} cy={cy} r="5" fill={color} style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
                {/* Score text */}
                <text x={cx} y={cy - 22} textAnchor="middle" fill="white" fontSize="22" fontWeight="700">
                    {(pct * 100).toFixed(0)}%
                </text>
                {/* Risk label */}
                <text x={cx} y={cy - 6} textAnchor="middle" fill={color} fontSize="10" fontWeight="600">
                    {label2}
                </text>
            </svg>
            <p className="text-xs text-white/50 font-medium">{label}</p>
        </div>
    );
}
