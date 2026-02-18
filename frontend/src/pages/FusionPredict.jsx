import { useState } from 'react';
import { Layers, Send, RotateCcw, Brain, Eye, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { predictFusion } from '../services/api';
import ImageDropzone from '../components/ImageDropzone';
import RiskGauge from '../components/RiskGauge';
import {
    ProbabilityBar, SeverityBadge, LoadingSpinner, EmptyState, InfoRow,
} from '../components/UIComponents';

const SAMPLE_TEXT = "Hairline cracks observed on north facade of the concrete surface. Width approximately 2.1mm. Structural cracks detected extending 60cm with significant depth. Pattern suggests thermal expansion and structural settlement. Multiple diagonal cracks visible. URGENT: Immediate structural assessment required. Safety risk identified. Recommend priority maintenance within 30 days.";

export default function FusionPredict() {
    const [text, setText] = useState('');
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [buildingAge, setBuildingAge] = useState(35);
    const [moisture, setMoisture] = useState(70);
    const [maintYears, setMaintYears] = useState(8);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);

    const handleFileSelect = (f) => {
        setFile(f);
        setPreview(f ? URL.createObjectURL(f) : null);
    };

    const handleSubmit = async () => {
        if (!text.trim() || text.length < 10) { toast.error('Please enter inspection text.'); return; }
        if (!file) { toast.error('Please upload a façade image.'); return; }
        setLoading(true);
        setResult(null);
        try {
            const res = await predictFusion({
                text, file,
                building_age: buildingAge,
                moisture_level: moisture,
                maintenance_years: maintYears,
            });
            setResult(res);
            toast.success('Fusion analysis complete!');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setText(''); handleFileSelect(null); setResult(null);
    };

    const riskColor = (score) =>
        score > 0.75 ? '#ef4444' : score > 0.5 ? '#f97316' : score > 0.25 ? '#eab308' : '#22c55e';

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="glass-card p-6">
                <h2 className="section-title mb-2">
                    <Layers size={18} className="text-pink-400" /> Multimodal Fusion Prediction
                </h2>
                <p className="text-sm text-white/50">
                    Combines NLP text analysis + ResNet18 image analysis using Early, Late, and Attention-based fusion strategies.
                </p>
            </div>

            {/* Input Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Text Input */}
                <div className="glass-card p-6 space-y-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Brain size={16} className="text-indigo-400" /> Inspection Report
                    </h3>
                    <button onClick={() => setText(SAMPLE_TEXT)}
                        className="text-xs px-2.5 py-1 rounded-lg bg-primary-600/20 border border-primary-500/30 text-primary-300 hover:bg-primary-600/30 transition-colors">
                        Load Sample Report
                    </button>
                    <textarea
                        value={text} onChange={(e) => setText(e.target.value)}
                        placeholder="Enter façade inspection report…"
                        rows={6}
                        className="input-field resize-none font-mono text-sm"
                    />
                    <div className="grid grid-cols-3 gap-3">
                        {[
                            { label: 'Building Age', val: buildingAge, set: setBuildingAge, max: 200 },
                            { label: 'Moisture %', val: moisture, set: setMoisture, max: 100 },
                            { label: 'Maint. Gap', val: maintYears, set: setMaintYears, max: 50 },
                        ].map(({ label, val, set, max }) => (
                            <div key={label}>
                                <label className="text-xs text-white/50 block mb-1">{label}</label>
                                <input type="number" value={val} min={0} max={max}
                                    onChange={(e) => set(Number(e.target.value))}
                                    className="input-field text-sm py-2" />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Image Input */}
                <div className="glass-card p-6 space-y-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Eye size={16} className="text-purple-400" /> Façade Image
                    </h3>
                    <ImageDropzone onFileSelect={handleFileSelect} file={file} preview={preview} />
                </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
                <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1 justify-center text-base py-4">
                    {loading
                        ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        : <Zap size={18} />}
                    {loading ? 'Running Multimodal Fusion…' : 'Run Fusion Prediction'}
                </button>
                <button onClick={handleReset} className="btn-secondary px-6">
                    <RotateCcw size={18} />
                </button>
            </div>

            {/* Results */}
            {loading && <div className="glass-card p-8"><LoadingSpinner text="Running all three fusion strategies…" /></div>}

            {!loading && !result && (
                <div className="glass-card p-8">
                    <EmptyState icon="⚡" title="No fusion results yet"
                        description="Provide both text and image inputs, then click Run Fusion Prediction." />
                </div>
            )}

            {result && (
                <div className="space-y-6">
                    {/* Three Gauges */}
                    <div className="glass-card p-6">
                        <h3 className="section-title">
                            <Zap size={16} className="text-pink-400" /> Fusion Risk Scores
                        </h3>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            <RiskGauge score={result.text_analysis?.risk_score || 0} label="Text Risk" size={150} />
                            <RiskGauge score={result.image_analysis?.risk_score || 0} label="Image Risk" size={150} />
                            <RiskGauge score={result.late_fusion?.final_risk_score || 0} label="Late Fusion" size={150} />
                            <RiskGauge score={result.ensemble_risk_score || 0} label="Ensemble" size={150} />
                        </div>
                    </div>

                    {/* Fusion Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {/* Early Fusion */}
                        <div className="glass-card p-5 space-y-3">
                            <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Early Fusion</h4>
                            <p className="text-2xl font-black text-white">
                                {((result.early_fusion?.final_risk_score || 0) * 100).toFixed(1)}%
                            </p>
                            <p className="text-xs text-white/50">Concatenated embeddings → MLP</p>
                            <SeverityBadge severity={result.early_fusion?.final_severity} />
                        </div>

                        {/* Late Fusion */}
                        <div className="glass-card p-5 space-y-3">
                            <h4 className="text-xs font-bold text-purple-400 uppercase tracking-wider">Late Fusion</h4>
                            <p className="text-2xl font-black text-white">
                                {((result.late_fusion?.final_risk_score || 0) * 100).toFixed(1)}%
                            </p>
                            <p className="text-xs text-white/50">0.6 × Text + 0.4 × Image</p>
                            <SeverityBadge severity={result.late_fusion?.final_severity} />
                        </div>

                        {/* Attention Fusion */}
                        <div className="glass-card p-5 space-y-3">
                            <h4 className="text-xs font-bold text-pink-400 uppercase tracking-wider">Attention Fusion</h4>
                            <p className="text-2xl font-black text-white">
                                {((result.attention_fusion?.final_risk_score || 0) * 100).toFixed(1)}%
                            </p>
                            <p className="text-xs text-white/50">Dynamic learned weights</p>
                            <div className="flex gap-2 text-xs">
                                <span className="text-indigo-300">Text: {((result.attention_fusion?.text_attention_weight || 0) * 100).toFixed(0)}%</span>
                                <span className="text-purple-300">Img: {((result.attention_fusion?.image_attention_weight || 0) * 100).toFixed(0)}%</span>
                            </div>
                            <SeverityBadge severity={result.attention_fusion?.final_severity} />
                        </div>
                    </div>

                    {/* Final Result */}
                    <div className="glass-card p-6 space-y-4"
                        style={{ border: `1px solid ${riskColor(result.ensemble_risk_score)}44` }}>
                        <h3 className="section-title">
                            <Zap size={16} style={{ color: riskColor(result.ensemble_risk_score) }} />
                            Final Ensemble Result
                        </h3>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            <div className="text-center">
                                <p className="text-xs text-white/50 mb-1">Ensemble Risk</p>
                                <p className="text-3xl font-black" style={{ color: riskColor(result.ensemble_risk_score) }}>
                                    {(result.ensemble_risk_score * 100).toFixed(1)}%
                                </p>
                            </div>
                            <div className="text-center">
                                <p className="text-xs text-white/50 mb-1">Severity</p>
                                <SeverityBadge severity={result.ensemble_severity} />
                            </div>
                            <div className="text-center">
                                <p className="text-xs text-white/50 mb-1">Defect Type</p>
                                <p className="text-sm font-bold text-white">{result.final_defect_type?.replace(/_/g, ' ').toUpperCase()}</p>
                            </div>
                            <div className="text-center">
                                <p className="text-xs text-white/50 mb-1">Text Confidence</p>
                                <p className="text-sm font-bold text-indigo-300">
                                    {((result.confidence_breakdown?.text_confidence || 0) * 100).toFixed(1)}%
                                </p>
                            </div>
                        </div>

                        {/* Recommendation */}
                        <div className={`p-4 rounded-xl text-sm font-medium ${result.ensemble_risk_score > 0.75 ? 'bg-red-500/15 text-red-300 border border-red-500/30' :
                                result.ensemble_risk_score > 0.5 ? 'bg-orange-500/15 text-orange-300 border border-orange-500/30' :
                                    'bg-green-500/15 text-green-300 border border-green-500/30'
                            }`}>
                            {result.recommendation}
                        </div>

                        {/* Confidence Breakdown Bars */}
                        <div className="space-y-2">
                            <p className="text-xs text-white/50 font-medium">Risk Contribution Breakdown</p>
                            <ProbabilityBar label="Text Risk" value={result.confidence_breakdown?.text_risk || 0} color="#6366f1" />
                            <ProbabilityBar label="Image Risk" value={result.confidence_breakdown?.image_risk || 0} color="#a855f7" />
                            <ProbabilityBar label="Late Fusion" value={result.confidence_breakdown?.late_fusion_risk || 0} color="#ec4899" />
                            <ProbabilityBar label="Attention Fusion" value={result.confidence_breakdown?.attention_fusion_risk || 0} color="#f97316" />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
