import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBrain, FaDatabase, FaShieldAlt, FaCheck } from 'react-icons/fa';

const STEPS = [
    { icon: <FaDatabase />, label: 'Retrieving context from knowledge base…', duration: 900 },
    { icon: <FaBrain />, label: 'Running RAG pipeline with Gemma 3…', duration: 1100 },
    { icon: <FaShieldAlt />, label: 'Verifying with DistilBERT classifier…', duration: 900 },
];

const LoadingOverlay = ({ loading }) => {
    const [activeStep, setActiveStep] = useState(0);
    const [doneSteps, setDoneSteps] = useState([]);

    useEffect(() => {
        if (!loading) { setActiveStep(0); setDoneSteps([]); return; }
        let step = 0;
        const advance = () => {
            if (step >= STEPS.length - 1) return;
            setDoneSteps(d => [...d, step]);
            step++;
            setActiveStep(step);
            setTimeout(advance, STEPS[step].duration);
        };
        setTimeout(advance, STEPS[0].duration);
    }, [loading]);

    return (
        <AnimatePresence>
            {loading && (
                <motion.div
                    className="lo-overlay"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                >
                    <motion.div
                        className="lo-card"
                        initial={{ scale: 0.85, opacity: 0, y: 24 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: -12 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    >
                        {/* Animated radar */}
                        <div className="lo-radar">
                            {[0, 1, 2].map(i => (
                                <motion.div
                                    key={i}
                                    className="lo-radar-ring"
                                    animate={{ scale: [1, 2.2], opacity: [0.6, 0] }}
                                    transition={{
                                        duration: 1.8,
                                        repeat: Infinity,
                                        delay: i * 0.6,
                                        ease: 'easeOut'
                                    }}
                                />
                            ))}
                            <motion.div
                                className="lo-radar-core"
                                animate={{ rotate: 360 }}
                                transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                            >
                                <div className="lo-radar-sweep" />
                            </motion.div>
                            <div className="lo-radar-icon">
                                <FaBrain />
                            </div>
                        </div>

                        <motion.h3
                            className="lo-title"
                            animate={{ opacity: [0.7, 1, 0.7] }}
                            transition={{ duration: 1.8, repeat: Infinity }}
                        >
                            Analyzing Response
                        </motion.h3>
                        <p className="lo-subtitle">Using RAG + DistilBERT pipeline</p>

                        {/* Step list */}
                        <div className="lo-steps">
                            {STEPS.map((s, i) => {
                                const isDone = doneSteps.includes(i);
                                const isActive = activeStep === i;
                                return (
                                    <motion.div
                                        key={i}
                                        className={`lo-step ${isDone ? 'lo-step--done' : ''} ${isActive ? 'lo-step--active' : ''}`}
                                        initial={{ opacity: 0, x: -16 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.1 + i * 0.12 }}
                                    >
                                        <div className="lo-step-icon-wrap">
                                            {isDone
                                                ? <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}><FaCheck /></motion.span>
                                                : isActive
                                                    ? <motion.span animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}>{s.icon}</motion.span>
                                                    : <span className="lo-step-idle">{s.icon}</span>
                                            }
                                        </div>
                                        <span className="lo-step-label">{s.label}</span>
                                        {isActive && (
                                            <motion.div
                                                className="lo-step-bar"
                                                initial={{ width: 0 }}
                                                animate={{ width: '100%' }}
                                                transition={{ duration: s.duration / 1000, ease: 'linear' }}
                                            />
                                        )}
                                    </motion.div>
                                );
                            })}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default LoadingOverlay;