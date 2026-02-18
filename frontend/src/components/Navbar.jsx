import { Building2, Shield, Zap, Github } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab }) {
    const tabs = [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'text', label: 'Text Analysis' },
        { id: 'image', label: 'Image Analysis' },
        { id: 'fusion', label: 'Fusion Predict' },
        { id: 'forecast', label: 'Forecast' },
        { id: 'metrics', label: 'Model Metrics' },
    ];

    return (
        <nav className="sticky top-0 z-50 border-b border-white/10 backdrop-blur-xl bg-dark-950/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center shadow-lg"
                                style={{ boxShadow: '0 0 20px rgba(99,102,241,0.5)' }}>
                                <Building2 size={20} className="text-white" />
                            </div>
                            <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-green-400 border-2 border-dark-950 animate-pulse" />
                        </div>
                        <div className="hidden sm:block">
                            <p className="text-sm font-bold text-white leading-tight">FaçadeAI</p>
                            <p className="text-xs text-white/40 leading-tight">Safety Predictor</p>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-200 ${activeTab === tab.id ? 'tab-active' : 'tab-inactive'
                                    }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Right icons */}
                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-500/10 border border-green-500/20">
                            <Shield size={13} className="text-green-400" />
                            <span className="text-xs text-green-400 font-medium hidden sm:block">AI Active</span>
                        </div>
                    </div>
                </div>
            </div>
        </nav>
    );
}
