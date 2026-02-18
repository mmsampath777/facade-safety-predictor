/**
 * ProbabilityBar – horizontal bar showing a probability value
 */
export function ProbabilityBar({ label, value, color = '#6366f1', icon }) {
    const pct = Math.min(100, Math.max(0, value * 100));
    return (
        <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
                <span className="text-white/70 flex items-center gap-1.5">
                    {icon && <span>{icon}</span>}
                    {label}
                </span>
                <span className="font-mono font-semibold" style={{ color }}>
                    {pct.toFixed(1)}%
                </span>
            </div>
            <div className="progress-bar">
                <div
                    className="progress-fill"
                    style={{
                        width: `${pct}%`,
                        background: `linear-gradient(90deg, ${color}88, ${color})`,
                        boxShadow: `0 0 8px ${color}66`,
                    }}
                />
            </div>
        </div>
    );
}

/**
 * MetricCard – small stat card
 */
export function MetricCard({ label, value, sub, color = 'text-primary-400', icon }) {
    return (
        <div className="metric-card">
            <div className="flex items-center justify-between">
                <span className="text-xs text-white/50 font-medium">{label}</span>
                {icon && <span className="text-lg">{icon}</span>}
            </div>
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
            {sub && <p className="text-xs text-white/40">{sub}</p>}
        </div>
    );
}

/**
 * SeverityBadge
 */
export function SeverityBadge({ severity }) {
    const map = {
        critical: 'risk-badge-critical',
        high: 'risk-badge-high',
        medium: 'risk-badge-medium',
        low: 'risk-badge-low',
    };
    return (
        <span className={map[severity?.toLowerCase()] || 'risk-badge-low'}>
            {severity?.toUpperCase() || 'UNKNOWN'}
        </span>
    );
}

/**
 * LoadingSpinner
 */
export function LoadingSpinner({ size = 24, text = 'Processing...' }) {
    return (
        <div className="flex flex-col items-center gap-3 py-8">
            <div
                className="rounded-full border-2 border-primary-600/30 border-t-primary-400 animate-spin"
                style={{ width: size, height: size }}
            />
            <p className="text-sm text-white/50">{text}</p>
        </div>
    );
}

/**
 * EmptyState
 */
export function EmptyState({ icon, title, description }) {
    return (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="text-5xl opacity-30">{icon}</div>
            <p className="text-white/60 font-medium">{title}</p>
            {description && <p className="text-sm text-white/30 max-w-xs">{description}</p>}
        </div>
    );
}

/**
 * InfoRow – key/value display row
 */
export function InfoRow({ label, value, valueClass = 'text-white' }) {
    return (
        <div className="flex items-start justify-between gap-4 py-2 border-b border-white/5 last:border-0">
            <span className="text-xs text-white/50 shrink-0">{label}</span>
            <span className={`text-xs font-medium text-right ${valueClass}`}>{value}</span>
        </div>
    );
}
