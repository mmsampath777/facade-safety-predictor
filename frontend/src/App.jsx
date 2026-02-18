import { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import TextAnalysis from './pages/TextAnalysis';
import ImageAnalysis from './pages/ImageAnalysis';
import FusionPredict from './pages/FusionPredict';
import Forecast from './pages/Forecast';
import ModelMetrics from './pages/ModelMetrics';

const PAGES = {
  dashboard: Dashboard,
  text: TextAnalysis,
  image: ImageAnalysis,
  fusion: FusionPredict,
  forecast: Forecast,
  metrics: ModelMetrics,
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const Page = PAGES[activeTab] || Dashboard;

  return (
    <div className="min-h-screen">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'rgba(30, 27, 75, 0.95)',
            color: '#fff',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            backdropFilter: 'blur(12px)',
            borderRadius: '12px',
            fontSize: '13px',
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />

      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Page />
      </main>

      <footer className="border-t border-white/5 mt-16 py-6 text-center">
        <p className="text-xs text-white/20">
          AI-Powered Façade & Construction Safety Predictor · ResNet18 + TF-IDF + Attention Fusion
        </p>
      </footer>
    </div>
  );
}
