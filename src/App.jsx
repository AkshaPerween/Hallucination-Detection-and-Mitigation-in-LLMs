import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Header from './components/Header';
import InputSection from './components/InputSection';
import ResultsPanel from './components/ResultsPanel';
import SourceAccordion from './components/SourceAccordion';
import LoadingOverlay from './components/LoadingOverlay';
import { useAnalysis } from './hooks/useAnalysis';
import './App.css';

/* ── Floating particle canvas (full-page background layer) ── */
const ParticleCanvas = () => {
    const ref = useRef(null);
    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas.getContext('2d');
        let raf;

        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        resize();
        window.addEventListener('resize', resize);

        const COUNT = 55;
        const particles = Array.from({ length: COUNT }, () => ({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            r: Math.random() * 1.8 + 0.4,
            dx: (Math.random() - 0.5) * 0.35,
            dy: (Math.random() - 0.5) * 0.35,
            a: Math.random() * 0.45 + 0.08,
        }));

        const draw = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            /* draw faint connection lines between close neighbours */
            for (let i = 0; i < COUNT; i++) {
                for (let j = i + 1; j < COUNT; j++) {
                    const dx = particles[i].x - particles[j].x;
                    const dy = particles[i].y - particles[j].y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 110) {
                        ctx.beginPath();
                        ctx.moveTo(particles[i].x, particles[i].y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        ctx.strokeStyle = `rgba(96,165,250,${0.12 * (1 - dist / 110)})`;
                        ctx.lineWidth = 0.6;
                        ctx.stroke();
                    }
                }
            }

            /* draw particles */
            particles.forEach(p => {
                /* soft glow halo */
                const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
                grad.addColorStop(0, `rgba(147,197,253,${p.a})`);
                grad.addColorStop(1, 'rgba(147,197,253,0)');
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
                ctx.fillStyle = grad;
                ctx.fill();

                /* solid core */
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(191,219,254,${p.a + 0.15})`;
                ctx.fill();

                /* move */
                p.x += p.dx;
                p.y += p.dy;
                if (p.x < 0 || p.x > canvas.width) p.dx *= -1;
                if (p.y < 0 || p.y > canvas.height) p.dy *= -1;
            });

            raf = requestAnimationFrame(draw);
        };
        draw();

        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', resize);
        };
    }, []);

    return (
        <canvas
            ref={ref}
            style={{
                position: 'fixed',
                inset: 0,
                zIndex: 0,
                pointerEvents: 'none',
            }}
        />
    );
};

/* ── Tech stack pills shown in the footer ── */
const TECH = ['DistilBERT', 'Gemma 3', 'FAISS', 'Wikipedia RAG', 'FastAPI', 'PyTorch'];

function App() {
    const [question, setQuestion] = useState('');
    const [threshold, setThreshold] = useState(0.5);
    const { loading, results, analyze, error } = useAnalysis();

    const handleAnalyze = async () => {
        if (!question.trim()) return;
        await analyze(question, threshold);
    };

    return (
        <div className="app">

            {/* ── Deep navy gradient background ── */}
            <div className="animated-bg" />

            {/* ── Particle / connection-line layer ── */}
            <ParticleCanvas />

            {/* ── Main content ── */}
            <motion.div
                className="container"
                style={{ position: 'relative', zIndex: 1 }}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            >
                <Header />

                <InputSection
                    question={question}
                    setQuestion={setQuestion}
                    threshold={threshold}
                    setThreshold={setThreshold}
                    onAnalyze={handleAnalyze}
                    loading={loading}
                />

                {/* ── Error message ── */}
                <AnimatePresence>
                    {error && (
                        <motion.div
                            className="app-error"
                            initial={{ opacity: 0, x: -16, height: 0 }}
                            animate={{ opacity: 1, x: 0, height: 'auto' }}
                            exit={{ opacity: 0, x: 16, height: 0 }}
                            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <span className="app-error-icon">⚠</span>
                            <span>{error}</span>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* ── Results ── */}
                <AnimatePresence mode="wait">
                    {results && (
                        <motion.div
                            key={results.answer?.slice(0, 24)}
                            initial={{ opacity: 0, y: 28 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -16 }}
                            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        >
                            <ResultsPanel results={results} />
                            <SourceAccordion context={results.context} latency={results.latency} />
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* ── Footer ── */}
                <motion.footer
                    className="app-footer"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.9 }}
                >
                    <p className="app-footer-label">Powered by</p>
                    <div className="app-footer-pills">
                        {TECH.map((t, i) => (
                            <motion.span
                                key={t}
                                className="app-footer-pill"
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 1 + i * 0.07, type: 'spring', stiffness: 260 }}
                                whileHover={{ scale: 1.08, y: -2 }}
                            >
                                {t}
                            </motion.span>
                        ))}
                    </div>
                    <p className="app-footer-copy">
                        © {new Date().getFullYear()} Hallucination Detection System
                    </p>
                </motion.footer>
            </motion.div>

            {/* ── Loading overlay (always on top) ── */}
            <LoadingOverlay loading={loading} />
        </div>
    );
}

export default App;