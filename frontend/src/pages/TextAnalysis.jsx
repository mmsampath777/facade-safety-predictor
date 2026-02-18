import { useState } from 'react';
import { FileText, Send, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { predictText, recommend } from '../services/api';
import RiskGauge from '../components/RiskGauge';
import {
    ProbabilityBar, SeverityBadge, LoadingSpinner, EmptyState, InfoRow,
} from '../components/UIComponents';

const SAMPLE_REPORTS = [
    "Hairline cracks observed on north facade of the concrete surface. Width approximately 1.2mm. Structural cracks detected extending 45cm. Pattern suggests thermal expansion. URGENT: Immediate structural assessment required. Safety risk identified.",
    "Rust staining visible on east facade. Metal reinforcement corrosion suspected. Corrosion of metal cladding detected. Surface area affected: 35%. Recommend priority maintenance within 30 days.",
    "Routine inspection of south facade shows no significant defects. Surface in good condition. Annual inspection completed. Minor weathering only. Next inspection in 12 months.",
    "Water infiltration detected on west facade. Damp patches covering 28% of surface. Efflorescence and moisture staining present. Active water ingress suspected. Moisture meter readings elevated at 82% relative humidity.",
];

export default function TextAnalysis() {
    const [text, settext] = useState('');
    const [buildingAge, setBuildingAge] = useState(25);
    const [moisture, setMoisture] = useState(55);
    const [maintYears, setMaintYears] = useState(4);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [recResult, setRecResult] = useState(null);
    const [showProbs, setShowProbs] = useState(false);

    const handleSubmit = async () => {
        if (!text.trim() || text.trim().length < 10) {
            toast.error('Please enter at least 10 characters of inspection text.');
            return;
        }
        setLoading(true);
        setResult(null);
        setRecResult(null);
        try {
            const res = await predictText({
                text,
                building_age: buildingAge,
                moisture_level: moisture,
                maintenance_years: maintYears,
            });
            setResult(res);
            // Auto-fetch recommendation
            const rec = await recommend({
                risk_score: res.text_risk_score,
                defect_type: res.defect_type,
                severity: res.severity,
                building_age: buildingAge,
                maintenance_years: maintYears,
            });
            setRecResult(rec);
            toast.success('Text analysis complete!');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => { settext(''); setResult(null); setRecResult(null); };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* ── Input Panel ── */}
            <div className="space-y-5">
                <div className="glass-card p-6 space-y-5">
                    <h2 className="section-title">
                        <FileText size={18} className="text-primary-400" /> Inspection Report
                    </h2>

                    {/* Sample buttons */}
                    <div>
                        <p className="text-xs text-white/40 mb-2">Quick samples:</p>
                        <div className="flex flex-wrap gap-2">
                            {SAMPLE_REPORTS.map((s, i) => (
                                <button key={i} onClick={() => settext(s)}
                                    className="text-xs px-2.5 py-1 rounded-lg bg-primary-600/20 border border-primary-500/30 text-primary-300 hover:bg-primary-600/30 transition-colors">
                                    Sample {i + 1}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Text area */}
                    <textarea
                        value={text}
                        onChange={(e) => settext(e.target.value)}
                        placeholder="Paste or type your façade inspection report here…&#10;&#10;e.g. 'Hairline cracks observed on north facade. Width approximately 1.2mm…'"
                        rows={8}
                        className="input-field resize-none font-mono text-sm leading-relaxed"
                    />
                    <p className="text-xs text-white/30 text-right">{text.length} chars</p>

                    {/* Parameters */}
                    <div className="grid grid-cols-3 gap-4">
                        {[
                            { label: 'Building Age (yrs)', val: buildingAge, set: setBuildingAge, min: 0, max: 200 },
                            { label: 'Moisture Level (%)', val: moisture, set: setMoisture, min: 0, max: 100 },
                            { label: 'Maint. Gap (yrs)', val: maintYears, set: setMaintYears, min: 0, max: 50 },
                        ].map(({ label, val, set, min, max }) => (
                            <div key={label}>
                                <label className="text-xs text-white/50 block mb-1">{label}</label>
                                <input
                                    type="number" value={val} min={min} max={max}
                                    onChange={(e) => set(Number(e.target.value))}
                                    className="input-field text-sm py-2"
                                />
                            </div>
                        ))}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3">
                        <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1 justify-center">
                            {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send size={16} />}
                            {loading ? 'Analysing…' : 'Analyse Text'}
                        </button>
                        <button onClick={handleReset} className="btn-secondary px-4">
                            <RotateCcw size={16} />
                        </button>
                    </div>
                </div>
            </div>

            {/* ── Results Panel ── */}
            <div className="space-y-5">
                {loading && <div className="glass-card p-6"><LoadingSpinner text="Running NLP pipeline…" /></div>}

                {!loading && !result && (
                    <div className="glass-card p-6">
                        <EmptyState icon="📝" title="No results yet" description="Enter an inspection report and click Analyse Text." />
                    </div>
                )}

                {result && (
                    <>
                        {/* Risk Gauge + Severity */}
                        <div className="glass-card p-6 flex flex-col items-center gap-4">
                            <RiskGauge score={result.text_risk_score} label="Text Risk Score" size={180} />
                            <SeverityBadge severity={result.severity} />
                            <div className="w-full space-y-1">
                                <InfoRow label="Detected Defect" value={result.defect_type?.replace(/_/g, ' ').toUpperCase()} valueClass="text-primary-300 font-bold" />
                                <InfoRow label="Defect Confidence" value={`${(result.defect_confidence * 100).toFixed(1)}%`} />
                                <InfoRow label="Severity Confidence" value={`${(result.severity_confidence * 100).toFixed(1)}%`} />
                                <InfoRow label="Risk Score" value={result.text_risk_score.toFixed(4)} valueClass="text-yellow-300 font-mono" />
                            </div>
                        </div>

                        {/* Defect Probabilities */}
                        <div className="glass-card p-6 space-y-3">
                            <button
                                onClick={() => setShowProbs(!showProbs)}
                                className="w-full flex items-center justify-between text-sm font-bold text-white"
                            >
                                <span>Defect Probabilities</span>
                                {showProbs ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </button>
                            {showProbs && (
                                <div className="space-y-3 pt-1">
                                    {Object.entries(result.defect_probabilities || {}).map(([cls, prob]) => (
                                        <ProbabilityBar key={cls} label={cls.replace(/_/g, ' ')} value={prob}
                                            color={cls === result.defect_type ? '#6366f1' : '#ffffff44'} />
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Recommendation */}
                        {recResult && (
                            <div className="glass-card p-6 space-y-4">
                                <h3 className="text-sm font-bold text-white">Maintenance Recommendation</h3>
                                <div className={`p-3 rounded-xl text-sm font-medium ${recResult.risk_level === 'CRITICAL' ? 'bg-red-500/15 text-red-300 border border-red-500/30' :
                                        recResult.risk_level === 'HIGH' ? 'bg-orange-500/15 text-orange-300 border border-orange-500/30' :
                                            'bg-green-500/15 text-green-300 border border-green-500/30'
                                    }`}>
                                    {recResult.primary_recommendation}
                                </div>
                                <div>
                                    <p className="text-xs text-white/50 mb-2">Action Items:</p>
                                    <ul className="space-y-1.5">
                                        {recResult.action_items?.slice(0, 4).map((item, i) => (
                                            <li key={i} className="flex items-start gap-2 text-xs text-white/70">
                                                <span className="text-primary-400 mt-0.5">→</span> {item}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <InfoRow label="Urgency" value={recResult.urgency} />
                                    <InfoRow label="Est. Cost" value={recResult.estimated_cost_range} />
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
