import { useEffect, useState } from 'react';
import { BarChart2, RefreshCw, Loader, CheckCircle, XCircle, Play } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, Cell,
} from 'recharts';
import { getMetrics, trainModels } from '../services/api';
import { LoadingSpinner, InfoRow } from '../components/UIComponents';

const COLORS = ['#6366f1', '#a855f7', '#ec4899', '#06b6d4', '#10b981', '#f59e0b'];

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) {
        return (
            <div className="glass-card px-3 py-2 text-xs">
                <p className="text-white/60 mb-1">{label}</p>
                {payload.map((p, i) => (
                    <p key={i} style={{ color: p.fill }}>{p.name}: {(p.value * 100).toFixed(2)}%</p>
                ))}
            </div>
        );
    }
    return null;
};

function ConfusionMatrix({ matrix, classes }) {
    if (!matrix || !classes) return null;
    const max = Math.max(...matrix.flat());
    return (
        <div className="overflow-x-auto">
            <table className="text-xs border-collapse">
                <thead>
                    <tr>
                        <th className="p-2 text-white/30">Pred →</th>
                        {classes.map((c) => (
                            <th key={c} className="p-2 text-white/60 font-medium text-center min-w-[60px]">
                                {c.slice(0, 6)}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {matrix.map((row, i) => (
                        <tr key={i}>
                            <td className="p-2 text-white/60 font-medium pr-3">{classes[i]?.slice(0, 6)}</td>
                            {row.map((val, j) => {
                                const intensity = max > 0 ? val / max : 0;
                                const isCorrect = i === j;
                                return (
                                    <td key={j} className="p-1">
                                        <div className="w-12 h-10 rounded flex items-center justify-center text-xs font-bold transition-all"
                                            style={{
                                                background: isCorrect
                                                    ? `rgba(99,102,241,${0.2 + intensity * 0.7})`
                                                    : `rgba(239,68,68,${intensity * 0.5})`,
                                                color: intensity > 0.3 ? 'white' : 'rgba(255,255,255,0.4)',
                                                border: isCorrect ? '1px solid rgba(99,102,241,0.4)' : '1px solid rgba(239,68,68,0.2)',
                                            }}>
                                            {val}
                                        </div>
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default function ModelMetrics() {
    const [metrics, setMetrics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [training, setTraining] = useState(false);

    const fetchMetrics = async () => {
        setLoading(true);
        try {
            const data = await getMetrics();
            setMetrics(data);
        } catch (err) {
            toast.error('Could not fetch metrics: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchMetrics(); }, []);

    const handleTrain = async () => {
        setTraining(true);
        toast.loading('Training all models… this may take several minutes.', { id: 'train' });
        try {
            await trainModels();
            toast.success('All models trained successfully!', { id: 'train' });
            await fetchMetrics();
        } catch (err) {
            toast.error('Training failed: ' + err.message, { id: 'train' });
        } finally {
            setTraining(false);
        }
    };

    const nlp = metrics?.metrics?.nlp;
    const image = metrics?.metrics?.image;
    const fusion = metrics?.metrics?.fusion;
    const forecast = metrics?.metrics?.forecast;

    const barData = nlp && image ? [
        { name: 'NLP Accuracy', value: nlp.defect_accuracy || 0 },
        { name: 'NLP F1', value: nlp.defect_f1 || 0 },
        { name: 'NLP Precision', value: nlp.defect_precision || 0 },
        { name: 'NLP Recall', value: nlp.defect_recall || 0 },
        { name: 'Image Accuracy', value: image.accuracy || 0 },
        { name: 'Image F1', value: image.f1 || 0 },
        { name: 'Image Precision', value: image.precision || 0 },
        { name: 'Image Recall', value: image.recall || 0 },
        { name: 'Early Fusion Acc', value: fusion?.early_fusion_accuracy || 0 },
        { name: 'Attn Fusion Acc', value: fusion?.attention_fusion_accuracy || 0 },
    ] : [];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h2 className="section-title mb-0">
                    <BarChart2 size={18} className="text-primary-400" /> Model Performance Metrics
                </h2>
                <div className="flex gap-3">
                    <button onClick={fetchMetrics} disabled={loading} className="btn-secondary flex items-center gap-2 text-sm">
                        <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
                    </button>
                    <button onClick={handleTrain} disabled={training || loading} className="btn-primary text-sm">
                        {training
                            ? <Loader size={15} className="animate-spin" />
                            : <Play size={15} />}
                        {training ? 'Training…' : 'Train All Models'}
                    </button>
                </div>
            </div>

            {training && (
                <div className="glass-card p-6">
                    <LoadingSpinner size={32} text="Training NLP → Image → Fusion → Forecast models. Please wait…" />
                    <p className="text-xs text-white/30 text-center mt-2">This may take 2–5 minutes depending on hardware.</p>
                </div>
            )}

            {loading && !training && <div className="glass-card p-6"><LoadingSpinner text="Loading metrics…" /></div>}

            {!loading && metrics && (
                <>
                    {/* Model Status Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {[
                            { label: 'NLP Model', trained: metrics.model_status?.nlp_trained, color: '#6366f1' },
                            { label: 'Image Model', trained: metrics.model_status?.image_trained, color: '#a855f7' },
                            { label: 'Fusion Model', trained: metrics.model_status?.fusion_trained, color: '#ec4899' },
                            { label: 'Forecast Model', trained: metrics.model_status?.forecast_trained, color: '#06b6d4' },
                        ].map(({ label, trained, color }) => (
                            <div key={label} className="glass-card p-4 flex items-center gap-3">
                                {trained
                                    ? <CheckCircle size={20} style={{ color }} />
                                    : <XCircle size={20} className="text-red-400" />}
                                <div>
                                    <p className="text-xs font-semibold text-white">{label}</p>
                                    <p className="text-xs" style={{ color: trained ? color : '#f87171' }}>
                                        {trained ? 'Trained ✓' : 'Not trained'}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Bar Chart */}
                    {barData.length > 0 && (
                        <div className="glass-card p-6">
                            <h3 className="text-sm font-bold text-white mb-4">All Model Metrics Overview</h3>
                            <ResponsiveContainer width="100%" height={280}>
                                <BarChart data={barData} layout="vertical" barSize={14}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                                    <XAxis type="number" domain={[0, 1]} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                                        tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} axisLine={false} tickLine={false} />
                                    <YAxis type="category" dataKey="name" width={130}
                                        tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 11 }} axisLine={false} tickLine={false} />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                                        {barData.map((_, i) => (
                                            <Cell key={i} fill={COLORS[Math.floor(i / 4) % COLORS.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}

                    {/* Detailed Metrics */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        {/* NLP */}
                        {nlp && (
                            <div className="glass-card p-6 space-y-3">
                                <h3 className="text-sm font-bold text-indigo-400">NLP Model (TF-IDF + LR)</h3>
                                <InfoRow label="Defect Accuracy" value={`${((nlp.defect_accuracy || 0) * 100).toFixed(2)}%`} valueClass="text-indigo-300 font-mono" />
                                <InfoRow label="Defect F1" value={`${((nlp.defect_f1 || 0) * 100).toFixed(2)}%`} valueClass="text-indigo-300 font-mono" />
                                <InfoRow label="Defect Precision" value={`${((nlp.defect_precision || 0) * 100).toFixed(2)}%`} valueClass="text-indigo-300 font-mono" />
                                <InfoRow label="Defect Recall" value={`${((nlp.defect_recall || 0) * 100).toFixed(2)}%`} valueClass="text-indigo-300 font-mono" />
                                <InfoRow label="Severity Accuracy" value={`${((nlp.severity_accuracy || 0) * 100).toFixed(2)}%`} valueClass="text-indigo-300 font-mono" />
                                {nlp.confusion_matrix && (
                                    <div>
                                        <p className="text-xs text-white/50 mb-2">Confusion Matrix</p>
                                        <ConfusionMatrix matrix={nlp.confusion_matrix} classes={nlp.classes} />
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Image */}
                        {image && (
                            <div className="glass-card p-6 space-y-3">
                                <h3 className="text-sm font-bold text-purple-400">Image Model (ResNet18)</h3>
                                <InfoRow label="Accuracy" value={`${((image.accuracy || 0) * 100).toFixed(2)}%`} valueClass="text-purple-300 font-mono" />
                                <InfoRow label="F1 Score" value={`${((image.f1 || 0) * 100).toFixed(2)}%`} valueClass="text-purple-300 font-mono" />
                                <InfoRow label="Precision" value={`${((image.precision || 0) * 100).toFixed(2)}%`} valueClass="text-purple-300 font-mono" />
                                <InfoRow label="Recall" value={`${((image.recall || 0) * 100).toFixed(2)}%`} valueClass="text-purple-300 font-mono" />
                                <InfoRow label="Classes" value={image.classes?.join(', ')} />
                                {image.confusion_matrix && (
                                    <div>
                                        <p className="text-xs text-white/50 mb-2">Confusion Matrix</p>
                                        <ConfusionMatrix matrix={image.confusion_matrix} classes={image.classes} />
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Fusion */}
                        {fusion && (
                            <div className="glass-card p-6 space-y-3">
                                <h3 className="text-sm font-bold text-pink-400">Fusion Models</h3>
                                <InfoRow label="Early Fusion Accuracy" value={`${((fusion.early_fusion_accuracy || 0) * 100).toFixed(2)}%`} valueClass="text-pink-300 font-mono" />
                                <InfoRow label="Early Fusion F1" value={`${((fusion.early_fusion_f1 || 0) * 100).toFixed(2)}%`} valueClass="text-pink-300 font-mono" />
                                <InfoRow label="Attention Fusion Acc" value={`${((fusion.attention_fusion_accuracy || 0) * 100).toFixed(2)}%`} valueClass="text-pink-300 font-mono" />
                                <InfoRow label="Attention Fusion F1" value={`${((fusion.attention_fusion_f1 || 0) * 100).toFixed(2)}%`} valueClass="text-pink-300 font-mono" />
                            </div>
                        )}

                        {/* Forecast */}
                        {forecast && (
                            <div className="glass-card p-6 space-y-3">
                                <h3 className="text-sm font-bold text-cyan-400">Forecast Models</h3>
                                <InfoRow label="LR MSE (6m)" value={(forecast.lr_mse_6m || 0).toFixed(6)} valueClass="text-cyan-300 font-mono" />
                                <InfoRow label="LR R² (6m)" value={(forecast.lr_r2_6m || 0).toFixed(4)} valueClass="text-cyan-300 font-mono" />
                                <InfoRow label="RF MSE (6m)" value={(forecast.rf_mse_6m || 0).toFixed(6)} valueClass="text-cyan-300 font-mono" />
                                <InfoRow label="RF R² (6m)" value={(forecast.rf_r2_6m || 0).toFixed(4)} valueClass="text-cyan-300 font-mono" />
                            </div>
                        )}
                    </div>

                    {!nlp && !image && (
                        <div className="glass-card p-8 text-center">
                            <p className="text-white/40 text-sm mb-4">No model metrics available. Train the models first.</p>
                            <button onClick={handleTrain} disabled={training} className="btn-primary mx-auto">
                                <Play size={16} /> Train All Models
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
