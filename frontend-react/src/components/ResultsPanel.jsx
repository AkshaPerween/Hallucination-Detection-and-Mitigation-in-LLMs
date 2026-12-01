import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaCheckCircle, FaExclamationTriangle, FaRobot, FaTachometerAlt } from 'react-icons/fa';
import ProgressBar from './ProgressBar';
import ConfidencePills from './ConfidencePills';

/* Animated score number */
const ScoreNumber = ({ value }) => {
    const display = Math.round(value * 100);
    return (
        <motion.span
            key={display}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
            {display}
        </motion.span>
    );
};

const ResultsPanel = ({ results }) => {
    if (!results) return null;
    const isFactual = results.status === 'FACTUAL';

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key={results.answer?.slice(0, 20)}
                className="rp-root"
                initial={{ opacity: 0, y: 32 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            >
                {/* ── Verdict Banner ── */}
                <motion.div
                    className={`rp-verdict ${isFactual ? 'rp-verdict--safe' : 'rp-verdict--danger'}`}
                    initial={{ scaleX: 0.92, opacity: 0 }}
                    animate={{ scaleX: 1, opacity: 1 }}
                    transition={{ delay: 0.1, type: 'spring', stiffness: 220, damping: 22 }}
                >
                    <motion.div
                        className="rp-verdict-icon"
                        initial={{ scale: 0, rotate: -20 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ delay: 0.22, type: 'spring', stiffness: 300 }}
                    >
                        {isFactual ? <FaCheckCircle /> : <FaExclamationTriangle />}
                    </motion.div>

                    <div className="rp-verdict-text">
                        <div className="rp-verdict-title">
                            {isFactual ? 'Verified Factual' : 'Hallucination Detected'}
                        </div>
                        <div className="rp-verdict-sub">
                            {isFactual
                                ? 'This response is grounded in the knowledge base with high confidence.'
                                : 'This response contains information that could not be verified.'}
                        </div>
                    </div>

                    <div className="rp-verdict-score">
                        <div className="rp-vscore-num">
                            <ScoreNumber value={results.score} />
                            <span className="rp-vscore-pct">%</span>
                        </div>
                        <div className="rp-vscore-label">Risk Score</div>
                    </div>
                </motion.div>

                {/* ── Cards Grid ── */}
                <div className="rp-grid">

                    {/* Left — Metrics */}
                    <motion.div
                        className="rp-card"
                        initial={{ opacity: 0, x: -24 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.25, duration: 0.6 }}
                    >
                        <div className="rp-card-header">
                            <FaTachometerAlt className="rp-card-icon" />
                            <span className="rp-card-title">Analysis Metrics</span>
                        </div>

                        <div className="rp-section-label">Hallucination Risk</div>
                        <ProgressBar score={results.score} isFactual={isFactual} />

                        <div className="rp-divider" />

                        <div className="rp-section-label">Confidence Distribution</div>
                        <ConfidencePills score={results.score} />
                    </motion.div>

                    {/* Right — Response */}
                    <motion.div
                        className="rp-card"
                        initial={{ opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.32, duration: 0.6 }}
                    >
                        <div className="rp-card-header">
                            <FaRobot className="rp-card-icon" />
                            <span className="rp-card-title">LLM Response</span>
                            <span className={`rp-status-chip ${isFactual ? 'rp-status-chip--safe' : 'rp-status-chip--danger'}`}>
                                {isFactual ? 'Verified' : 'Unverified'}
                            </span>
                        </div>

                        <motion.div
                            className="rp-answer"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.5 }}
                        >
                            {/* Typewriter feel: staggered word reveal */}
                            {results.answer}
                        </motion.div>

                        {/* Bottom metadata strip */}
                        <div className="rp-meta">
                            <div className="rp-meta-item">
                                <span className="rp-meta-dot rp-meta-dot--blue" />
                                RAG Retrieved
                            </div>
                            <div className="rp-meta-item">
                                <span className="rp-meta-dot rp-meta-dot--purple" />
                                DistilBERT Verified
                            </div>
                        </div>
                    </motion.div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
};

export default ResultsPanel;