import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
    baseURL: API_BASE,
    timeout: 60000,
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const message = error.response?.data?.detail || error.message || 'An error occurred';
        return Promise.reject(new Error(message));
    }
);

// ── Text Prediction ──────────────────────────────────────────────
export const predictText = async ({ text, building_age, moisture_level, maintenance_years }) => {
    const { data } = await api.post('/predict/text', {
        text,
        building_age: Number(building_age),
        moisture_level: Number(moisture_level),
        maintenance_years: Number(maintenance_years),
    });
    return data;
};

// ── Image Prediction ─────────────────────────────────────────────
export const predictImage = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await api.post('/predict/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
};

// ── Fusion Prediction ────────────────────────────────────────────
export const predictFusion = async ({ text, file, building_age, moisture_level, maintenance_years }) => {
    const formData = new FormData();
    formData.append('text', text);
    formData.append('file', file);
    formData.append('building_age', String(building_age));
    formData.append('moisture_level', String(moisture_level));
    formData.append('maintenance_years', String(maintenance_years));
    const { data } = await api.post('/predict/fusion', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
};

// ── Forecast ─────────────────────────────────────────────────────
export const forecast = async (payload) => {
    const { data } = await api.post('/forecast', payload);
    return data;
};

// ── Recommend ────────────────────────────────────────────────────
export const recommend = async (payload) => {
    const { data } = await api.post('/recommend', payload);
    return data;
};

// ── Metrics ──────────────────────────────────────────────────────
export const getMetrics = async () => {
    const { data } = await api.get('/metrics');
    return data;
};

// ── Train All Models ─────────────────────────────────────────────
export const trainModels = async () => {
    const { data } = await api.post('/train', {}, { timeout: 600000 });
    return data;
};

// ── Health Check ─────────────────────────────────────────────────
export const healthCheck = async () => {
    const { data } = await api.get('/health');
    return data;
};
