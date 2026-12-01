import { useState } from 'react';
import axios from 'axios';

const API_URL = 'http://127.0.0.1:8000/api';

export const useAnalysis = () => {
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState(null);
    const [error, setError] = useState(null);

    const analyze = async (question, threshold) => {
        setLoading(true);
        setError(null);

        try {
            const response = await axios.post(`${API_URL}/analyze`, {
                question,
                threshold
            });

            setResults(response.data);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to analyze. Please check if the backend is running.');
            console.error('Analysis error:', err);
        } finally {
            setLoading(false);
        }
    };

    return { loading, results, error, analyze };
};