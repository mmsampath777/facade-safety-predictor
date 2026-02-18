import { useEffect, useState } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';
import { Activity, Brain, Eye, Layers, TrendingUp, Zap, AlertTriangle, CheckCircle } from 'lucide-react';
import { getMetrics, healthCheck } from '../services/api';
import { MetricCard, LoadingSpinner } from '../components/UIComponents';

const STAT_CARDS = [
    { label: 'NLP Model', icon: <Brain size={20} />, key: 'nlp', color: 'text-indigo-400' },
    { label: 'Vision Model', icon: <Eye size={20} />, key: 'image', color: 'text-purple-400' },
    { label: 'Fusion Model', icon: <Layers size={20} />, key: 'fusion', color: 'text-pink-400' },
    { label: 'Forecast', icon: <TrendingUp size={20} />, key: 'forecast', color: 'text-cyan-400' },
];

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) {
        return (
            <div className="glass-card px-3 py-2 text-xs">
                <p className="text-white/60 mb-1">{label}</p>
                {payload.map((p, i) => (
                    <p key={i} style={{ color: p.color }}>{p.name}: {(p.value * 100).toFixed(1)}%</p>
                ))}
            </div>
        );
    }
    return null;
};

export default function Dashboard() {
    const [metrics, setMetrics] = useState(null);
    const [health, setHealth] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([getMetrics(), healthCheck()])
            .then(([m, h]) => { setMetrics(m); setHealth(h); })
            .catch(() => { })
            .finally(() => setLoading(false));
    }, []);

    // Build bar chart data from metrics
    const barData = metrics?.metrics
        ? [
            {
                name: 'NLP',
                Accuracy: metrics.metrics.nlp?.defect_accuracy || 0,
                F1: metrics.metrics.nlp?.defect_f1 || 0,
                Precision: metrics.metrics.nlp?.defect_precision || 0,
                Recall: metrics.metrics.nlp?.defect_recall || 0,
            },
            {
                name: 'Image',
                Accuracy: metrics.metrics.image?.accuracy || 0,
                F1: metrics.metrics.image?.f1 || 0,
                Precision: metrics.metrics.image?.precision || 0,
                Recall: metrics.metrics.image?.recall || 0,
            },
            {
                name: 'Early Fusion',
                Accuracy: metrics.metrics.fusion?.early_fusion_accuracy || 0,
                F1: metrics.metrics.fusion?.early_fusion_f1 || 0,
                Precision: 0, Recall: 0,
            },
            {
                name: 'Attn Fusion',
                Accuracy: metrics.metrics.fusion?.attention_fusion_accuracy || 0,
                F1: metrics.metrics.fusion?.attention_fusion_f1 || 0,
                Precision: 0, Recall: 0,
            },
        ]
        : [];

    const radarData = metrics?.metrics?.nlp
        ? [
            { metric: 'Accuracy', value: metrics.metrics.nlp.defect_accuracy || 0 },
            { metric: 'Precision', value: metrics.metrics.nlp.defect_precision || 0 },
            { metric: 'Recall', value: metrics.metrics.nlp.defect_recall || 0 },
            { metric: 'F1 Score', value: metrics.metrics.nlp.defect_f1 || 0 },
            { metric: 'Img Acc', value: metrics.metrics.image?.accuracy || 0 },
            { metric: 'Img F1', value: metrics.metrics.image?.f1 || 0 },
        ]
        : [];

    const allReady = metrics?.all_models_ready;

    return (
        <div className="space-y-8">
            {/* Hero */}
            <div className="relative overflow-hidden rounded-3xl p-8 sm:p-12"
                style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e1b4b 100%)' }}>
                <div className="absolute inset-0 opacity-20"
                    style={{ backgroundImage: 'radial-gradient(circle at 30% 50%, #6366f1 0%, transparent 60%), radial-gradient(circle at 70% 20%, #a855f7 0%, transparent 50%)' }} />
                <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-4">
                        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                        <span className="text-xs text-green-400 font-medium uppercase tracking-widest">AI System Online</span>
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-black text-white mb-3 leading-tight">
                        AI-Powered Façade &<br />
                        <span className="gradient-text">Construction Safety Predictor</span>
                    </h1>
                    <p className="text-white/60 max-w-xl text-sm sm:text-base leading-relaxed">
                        Multimodal AI combining <strong className="text-white">NLP inspection reports</strong> and{' '}
                        <strong className="text-white">computer vision</strong> to predict defects, assess risk,
                        and forecast deterioration trends.
                    </p>
                    <div className="flex flex-wrap gap-3 mt-6">
                        {['ResNet18 CV', 'TF-IDF NLP', 'Attention Fusion', 'RF Forecasting'].map((tag) => (
                            <span key={tag} className="px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs text-white/80 font-medium">
                                {tag}
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            {/* Model Status */}
            <div>
                <h2 className="section-title"><Activity size={18} className="text-primary-400" /> Model Status</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {STAT_CARDS.map(({ label, icon, key, color }) => {
                        const trained = metrics?.model_status?.[`${key}_trained`];
                        return (
                            <div key={key} className="glass-card p-4 flex flex-col gap-3">
                                <div className="flex items-center justify-between">
                                    <span className={color}>{icon}</span>
                                    {trained === undefined
                                        ? <div className="w-4 h-4 rounded-full border-2 border-white/20 border-t-primary-400 animate-spin" />
                                        : trained
                                            ? <CheckCircle size={16} className="text-green-400" />
                                            : <AlertTriangle size={16} className="text-yellow-400" />
                                    }
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-white">{label}</p>
                                    <p className={`text-xs font-medium ${trained ? 'text-green-400' : 'text-yellow-400'}`}>
                                        {trained === undefined ? 'Checking…' : trained ? 'Ready' : 'Not trained'}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
                {!allReady && metrics && (
                    <div className="mt-4 p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-start gap-3">
                        <AlertTriangle size={18} className="text-yellow-400 shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-semibold text-yellow-300">Models Not Trained</p>
                            <p className="text-xs text-yellow-400/80 mt-1">
                                Run <code className="bg-yellow-500/20 px-1 rounded">python training/train_all.py</code> in the backend directory,
                                or use the <strong>POST /train</strong> endpoint to train all models before making predictions.
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* Charts */}
            {loading ? (
                <LoadingSpinner text="Loading metrics…" />
            ) : barData.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Bar Chart */}
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                            <BarChart size={16} className="text-primary-400" /> Model Performance Comparison
                        </h3>
                        <ResponsiveContainer width="100%" height={240}>
                            <BarChart data={barData} barGap={4}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="name" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} axisLine={false} tickLine={false} />
                                <YAxis domain={[0, 1]} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} axisLine={false} tickLine={false} />
                                <Tooltip content={<CustomTooltip />} />
                                <Bar dataKey="Accuracy" fill="#6366f1" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="F1" fill="#a855f7" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="Precision" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="Recall" fill="#10b981" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                        <div className="flex flex-wrap gap-3 mt-3">
                            {[['Accuracy', '#6366f1'], ['F1', '#a855f7'], ['Precision', '#06b6d4'], ['Recall', '#10b981']].map(([n, c]) => (
                                <div key={n} className="flex items-center gap-1.5">
                                    <div className="w-2.5 h-2.5 rounded-sm" style={{ background: c }} />
                                    <span className="text-xs text-white/50">{n}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Radar Chart */}
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                            <Zap size={16} className="text-purple-400" /> NLP + Vision Radar
                        </h3>
                        <ResponsiveContainer width="100%" height={240}>
                            <RadarChart data={radarData}>
                                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                                <PolarAngleAxis dataKey="metric" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} />
                                <PolarRadiusAxis domain={[0, 1]} tick={false} axisLine={false} />
                                <Radar name="Score" dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} strokeWidth={2} />
                            </RadarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            ) : (
                <div className="glass-card p-8 text-center">
                    <p className="text-white/40 text-sm">Train models to see performance charts here.</p>
                </div>
            )}

            {/* Pipeline overview */}
            <div>
                <h2 className="section-title"><Layers size={18} className="text-primary-400" /> AI Pipeline Overview</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                        { title: 'Text Module', color: '#6366f1', steps: ['Lowercase & Tokenize', 'Stopword Removal', 'Lemmatization', 'TF-IDF Vectorizer', 'Logistic Regression / SVM'] },
                        { title: 'Image Module', color: '#a855f7', steps: ['Resize 224×224', 'Gaussian Noise Removal', 'Data Augmentation', 'ResNet18 Backbone', 'Custom Classifier Head'] },
                        { title: 'Fusion Layer', color: '#ec4899', steps: ['Early Fusion (MLP)', 'Late Fusion (0.6T + 0.4I)', 'Attention Fusion (dynamic)', 'Ensemble Risk Score', 'Final Recommendation'] },
                    ].map(({ title, color, steps }) => (
                        <div key={title} className="glass-card p-5">
                            <h3 className="text-sm font-bold mb-3" style={{ color }}>{title}</h3>
                            <ol className="space-y-2">
                                {steps.map((s, i) => (
                                    <li key={i} className="flex items-center gap-2 text-xs text-white/60">
                                        <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                                            style={{ background: `${color}22`, color }}>
                                            {i + 1}
                                        </span>
                                        {s}
                                    </li>
                                ))}
                            </ol>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
