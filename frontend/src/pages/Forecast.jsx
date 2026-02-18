import { useState } from 'react';
import { TrendingUp, Send, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, ReferenceLine, Area, AreaChart,
} from 'recharts';
import { forecast } from '../services/api';
import { LoadingSpinner, EmptyState, InfoRow, SeverityBadge } from '../components/UIComponents';

const SEVERITY_IDX = { low: 0, medium: 1, high: 2, critical: 3 };

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) {
        const val = payload[0]?.value;
        const color = val > 0.75 ? '#ef4444' : val > 0.5 ? '#f97316' : val > 0.25 ? '#eab308' : '#22c55e';
        return (
            <div className="glass-card px-3 py-2 text-xs">
                <p className="text-white/60 mb-1">Month {label}</p>
                <p style={{ color }}>Severity: {(val * 100).toFixed(1)}%</p>
                <p className="text-white/40">{payload[0]?.payload?.risk_level?.toUpperCase()}</p>
            </div>
        );
    }
    return null;
};

export default function Forecast() {
    const [buildingAge, setBuildingAge] = useState(30);
    const [currentSev, setCurrentSev] = useState(0.35);
    const [maintYears, setMaintYears] = useState(5);
    const [moisture, setMoisture] = useState(60);
    const [defectSevIdx, setDefectSevIdx] = useState(1);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);

    const handleSubmit = async () => {
        setLoading(true);
        setResult(null);
        try {
            const res = await forecast({
                building_age: buildingAge,
                current_severity: currentSev,
                maintenance_years: maintYears,
                moisture_level: moisture,
                defect_severity_idx: defectSevIdx,
            });
            setResult(res);
            toast.success('Forecast generated!');
        } catch (err) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    const chartData = result?.monthly_trend?.map((d) => ({
        month: d.month,
        severity: d.predicted_severity,
        risk_level: d.risk_level,
    })) || [];

    const trajectoryColor = {
        rapidly_deteriorating: '#ef4444',
        moderately_deteriorating: '#f97316',
        slowly_deteriorating: '#eab308',
        stable: '#22c55e',
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* ── Input Panel ── */}
            <div className="lg:col-span-1 space-y-5">
                <div className="glass-card p-6 space-y-5">
                    <h2 className="section-title">
                        <TrendingUp size={18} className="text-cyan-400" /> Deterioration Forecast
                    </h2>
                    <p className="text-xs text-white/50">
                        Predict façade severity growth over the next 12 months using Linear Regression + Random Forest.
                    </p>

                    {[
                        { label: 'Building Age (yrs)', val: buildingAge, set: setBuildingAge, min: 0, max: 200, step: 1 },
                        { label: 'Current Severity (0–1)', val: currentSev, set: setCurrentSev, min: 0, max: 1, step: 0.01 },
                        { label: 'Maintenance Gap (yrs)', val: maintYears, set: setMaintYears, min: 0, max: 50, step: 1 },
                        { label: 'Moisture Level (%)', val: moisture, set: setMoisture, min: 0, max: 100, step: 1 },
                    ].map(({ label, val, set, min, max, step }) => (
                        <div key={label}>
                            <label className="text-xs text-white/50 block mb-1">{label}</label>
                            <input type="number" value={val} min={min} max={max} step={step}
                                onChange={(e) => set(Number(e.target.value))}
                                className="input-field text-sm" />
                        </div>
                    ))}

                    <div>
                        <label className="text-xs text-white/50 block mb-1">Current Defect Severity</label>
                        <select value={defectSevIdx} onChange={(e) => setDefectSevIdx(Number(e.target.value))}
                            className="input-field text-sm">
                            <option value={0}>Low</option>
                            <option value={1}>Medium</option>
                            <option value={2}>High</option>
                            <option value={3}>Critical</option>
                        </select>
                    </div>

                    <div className="flex gap-3">
                        <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1 justify-center">
                            {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send size={16} />}
                            {loading ? 'Forecasting…' : 'Generate Forecast'}
                        </button>
                        <button onClick={() => setResult(null)} className="btn-secondary px-4">
                            <RotateCcw size={16} />
                        </button>
                    </div>
                </div>
            </div>

            {/* ── Results Panel ── */}
            <div className="lg:col-span-2 space-y-5">
                {loading && <div className="glass-card p-8"><LoadingSpinner text="Running LR + Random Forest forecast…" /></div>}

                {!loading && !result && (
                    <div className="glass-card p-8">
                        <EmptyState icon="📈" title="No forecast yet" description="Configure parameters and click Generate Forecast." />
                    </div>
                )}

                {result && (
                    <>
                        {/* Trend Chart */}
                        <div className="glass-card p-6">
                            <h3 className="text-sm font-bold text-white mb-4">12-Month Severity Trend</h3>
                            <ResponsiveContainer width="100%" height={260}>
                                <AreaChart data={chartData}>
                                    <defs>
                                        <linearGradient id="sevGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                    <XAxis dataKey="month" label={{ value: 'Month', position: 'insideBottom', offset: -2, fill: 'rgba(255,255,255,0.4)', fontSize: 11 }}
                                        tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} axisLine={false} tickLine={false} />
                                    <YAxis domain={[0, 1]} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
                                        tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11 }} axisLine={false} tickLine={false} />
                                    <Tooltip content={<CustomTooltip />} />
                                    <ReferenceLine y={0.75} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'Critical', fill: '#ef4444', fontSize: 10 }} />
                                    <ReferenceLine y={0.5} stroke="#f97316" strokeDasharray="4 4" label={{ value: 'High', fill: '#f97316', fontSize: 10 }} />
                                    <ReferenceLine y={0.25} stroke="#eab308" strokeDasharray="4 4" label={{ value: 'Medium', fill: '#eab308', fontSize: 10 }} />
                                    <Area type="monotone" dataKey="severity" stroke="#6366f1" strokeWidth={2.5}
                                        fill="url(#sevGrad)" dot={{ fill: '#6366f1', r: 3 }} activeDot={{ r: 5 }} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Summary Cards */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            {[
                                { label: 'Current', val: result.current_severity, color: '#6366f1' },
                                { label: '6 Months', val: result.predicted_6_months?.ensemble, color: '#a855f7' },
                                { label: '12 Months', val: result.predicted_12_months?.ensemble, color: '#ec4899' },
                                { label: 'Growth/mo', val: result.growth_rate_per_month, color: '#f97316', suffix: '' },
                            ].map(({ label, val, color, suffix }) => (
                                <div key={label} className="glass-card p-4 text-center">
                                    <p className="text-xs text-white/50 mb-1">{label}</p>
                                    <p className="text-xl font-black" style={{ color }}>
                                        {suffix !== '' ? `${(val * 100).toFixed(1)}%` : (val >= 0 ? '+' : '') + (val * 100).toFixed(2) + '%'}
                                    </p>
                                </div>
                            ))}
                        </div>

                        {/* Model Comparison */}
                        <div className="glass-card p-6 space-y-3">
                            <h3 className="text-sm font-bold text-white">Model Predictions (6 months)</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20">
                                    <p className="text-xs text-indigo-300 font-semibold mb-1">Linear Regression</p>
                                    <p className="text-xl font-black text-white">
                                        {((result.predicted_6_months?.linear_regression || 0) * 100).toFixed(1)}%
                                    </p>
                                    <p className="text-xs text-white/40 mt-1">R² = {result.model_metrics?.lr_r2_6m?.toFixed(3) || '—'}</p>
                                </div>
                                <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20">
                                    <p className="text-xs text-purple-300 font-semibold mb-1">Random Forest</p>
                                    <p className="text-xl font-black text-white">
                                        {((result.predicted_6_months?.random_forest || 0) * 100).toFixed(1)}%
                                    </p>
                                    <p className="text-xs text-white/40 mt-1">R² = {result.model_metrics?.rf_r2_6m?.toFixed(3) || '—'}</p>
                                </div>
                            </div>

                            <InfoRow label="Deterioration Rate" value={result.deterioration_rate?.replace(/_/g, ' ').toUpperCase()} />
                            <div className="flex items-center justify-between py-2">
                                <span className="text-xs text-white/50">Risk Trajectory</span>
                                <span className="text-xs font-bold px-2.5 py-1 rounded-full"
                                    style={{
                                        background: `${trajectoryColor[result.risk_trajectory] || '#6366f1'}22`,
                                        border: `1px solid ${trajectoryColor[result.risk_trajectory] || '#6366f1'}44`,
                                        color: trajectoryColor[result.risk_trajectory] || '#6366f1',
                                    }}>
                                    {result.risk_trajectory?.replace(/_/g, ' ').toUpperCase()}
                                </span>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
