import { useState } from 'react';
import { Camera, Send, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { predictImage, recommend } from '../services/api';
import ImageDropzone from '../components/ImageDropzone';
import RiskGauge from '../components/RiskGauge';
import {
    ProbabilityBar, SeverityBadge, LoadingSpinner, EmptyState, InfoRow,
} from '../components/UIComponents';

const DEFECT_COLORS = {
    crack: '#ef4444',
    corrosion: '#f97316',
    moisture_damage: '#3b82f6',
    healthy: '#22c55e',
};

export default function ImageAnalysis() {
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [recResult, setRecResult] = useState(null);

    const handleFileSelect = (f) => {
        setFile(f);
        setResult(null);
        setRecResult(null);
        if (f) {
            const url = URL.createObjectURL(f);
            setPreview(url);
        } else {
            setPreview(null);
        }
    };

    const handleSubmit = async () => {
        if (!file) { toast.error('Please upload a façade image.'); return; }
        setLoading(true);
        setResult(null);
        setRecResult(null);
        try {
            const res = await predictImage(file);
            setResult(res);
            const rec = await recommend({
                risk_score: res.image_risk_score,
                defect_type: res.predicted_class,
                severity: res.image_risk_score > 0.75 ? 'critical' : res.image_risk_score > 0.5 ? 'high' : 'medium',
            });
            setRecResult(rec);
            toast.success('Image analysis complete!');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => { handleFileSelect(null); };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* ── Input Panel ── */}
            <div className="space-y-5">
                <div className="glass-card p-6 space-y-5">
                    <h2 className="section-title">
                        <Camera size={18} className="text-purple-400" /> Façade Image Upload
                    </h2>

                    <ImageDropzone onFileSelect={handleFileSelect} file={file} preview={preview} />

                    {file && (
                        <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
                            <InfoRow label="File name" value={file.name} />
                            <InfoRow label="File size" value={`${(file.size / 1024).toFixed(1)} KB`} />
                            <InfoRow label="Type" value={file.type} />
                        </div>
                    )}

                    <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20">
                        <p className="text-xs text-purple-300 font-semibold mb-1">What the model detects:</p>
                        <div className="flex flex-wrap gap-2 mt-2">
                            {Object.entries(DEFECT_COLORS).map(([cls, color]) => (
                                <span key={cls} className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full"
                                    style={{ background: `${color}22`, border: `1px solid ${color}44`, color }}>
                                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
                                    {cls.replace(/_/g, ' ')}
                                </span>
                            ))}
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button onClick={handleSubmit} disabled={loading || !file} className="btn-primary flex-1 justify-center">
                            {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send size={16} />}
                            {loading ? 'Analysing…' : 'Analyse Image'}
                        </button>
                        <button onClick={handleReset} className="btn-secondary px-4">
                            <RotateCcw size={16} />
                        </button>
                    </div>
                </div>
            </div>

            {/* ── Results Panel ── */}
            <div className="space-y-5">
                {loading && <div className="glass-card p-6"><LoadingSpinner text="Running ResNet18 inference…" /></div>}

                {!loading && !result && (
                    <div className="glass-card p-6">
                        <EmptyState icon="🖼️" title="No results yet" description="Upload a façade image and click Analyse Image." />
                    </div>
                )}

                {result && (
                    <>
                        {/* Risk Gauge */}
                        <div className="glass-card p-6 flex flex-col items-center gap-4">
                            <RiskGauge score={result.image_risk_score} label="Image Risk Score" size={180} />
                            <div className="flex items-center gap-3">
                                <span className="px-3 py-1 rounded-full text-sm font-bold"
                                    style={{
                                        background: `${DEFECT_COLORS[result.predicted_class] || '#6366f1'}22`,
                                        border: `1px solid ${DEFECT_COLORS[result.predicted_class] || '#6366f1'}44`,
                                        color: DEFECT_COLORS[result.predicted_class] || '#6366f1',
                                    }}>
                                    {result.predicted_class?.replace(/_/g, ' ').toUpperCase()}
                                </span>
                            </div>
                            <div className="w-full space-y-1">
                                <InfoRow label="Confidence" value={`${(result.confidence * 100).toFixed(1)}%`} />
                                <InfoRow label="Image Risk" value={result.image_risk_score.toFixed(4)} valueClass="text-yellow-300 font-mono" />
                            </div>
                        </div>

                        {/* Defect Probabilities */}
                        <div className="glass-card p-6 space-y-4">
                            <h3 className="text-sm font-bold text-white">Detection Probabilities</h3>
                            <ProbabilityBar label="Crack" value={result.crack_probability} color={DEFECT_COLORS.crack} />
                            <ProbabilityBar label="Corrosion" value={result.corrosion_probability} color={DEFECT_COLORS.corrosion} />
                            <ProbabilityBar label="Moisture Damage" value={result.moisture_probability} color={DEFECT_COLORS.moisture_damage} />
                            <ProbabilityBar label="Healthy" value={result.healthy_probability} color={DEFECT_COLORS.healthy} />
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
                                <ul className="space-y-1.5">
                                    {recResult.action_items?.slice(0, 4).map((item, i) => (
                                        <li key={i} className="flex items-start gap-2 text-xs text-white/70">
                                            <span className="text-purple-400 mt-0.5">→</span> {item}
                                        </li>
                                    ))}
                                </ul>
                                <InfoRow label="Urgency" value={recResult.urgency} />
                                <InfoRow label="Est. Cost" value={recResult.estimated_cost_range} />
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
