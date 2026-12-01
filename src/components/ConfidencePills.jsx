import React from 'react';
import { motion } from 'framer-motion';
import { FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';

const AnimatedRing = ({ pct, color, trackColor }) => (
    <svg viewBox="0 0 80 80" className="cp-ring-svg">
        <circle cx="40" cy="40" r="30" fill="none" stroke={trackColor} strokeWidth="6" />
        <motion.circle
            cx="40" cy="40" r="30"
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${Math.PI * 60}`}
            transform="rotate(-90 40 40)"
            initial={{ strokeDashoffset: Math.PI * 60 }}
            animate={{ strokeDashoffset: Math.PI * 60 * (1 - pct / 100) }}
            transition={{ duration: 1.1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
        />
    </svg>
);

const ConfidencePills = ({ score }) => {
    const factual = Math.round((1 - score) * 100);
    const hallucinated = Math.round(score * 100);

    const items = [
        {
            pct: factual,
            label: 'Factual',
            icon: <FaCheckCircle />,
            color: '#10b981',
            trackColor: '#d1fae5',
            bg: 'linear-gradient(135deg, #ecfdf5, #d1fae5)',
            border: '#a7f3d0',
            textColor: '#065f46',
            delay: 0.3,
        },
        {
            pct: hallucinated,
            label: 'Hallucinated',
            icon: <FaExclamationTriangle />,
            color: '#ef4444',
            trackColor: '#fee2e2',
            bg: 'linear-gradient(135deg, #fff1f2, #fee2e2)',
            border: '#fecaca',
            textColor: '#991b1b',
            delay: 0.42,
        },
    ];

    return (
        <div className="cp-root">
            {items.map(({ pct, label, icon, color, trackColor, bg, border, textColor, delay }) => (
                <motion.div
                    key={label}
                    className="cp-pill"
                    style={{ background: bg, borderColor: border }}
                    initial={{ opacity: 0, scale: 0.82, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ delay, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    whileHover={{ scale: 1.04, y: -3 }}
                >
                    <div className="cp-ring-wrap">
                        <AnimatedRing pct={pct} color={color} trackColor={trackColor} />
                        <div className="cp-ring-center" style={{ color }}>
                            <motion.span
                                className="cp-ring-pct"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: delay + 0.6 }}
                            >
                                {pct}%
                            </motion.span>
                        </div>
                    </div>
                    <div className="cp-info">
                        <span className="cp-icon" style={{ color }}>{icon}</span>
                        <span className="cp-label" style={{ color: textColor }}>{label}</span>
                    </div>
                </motion.div>
            ))}
        </div>
    );
};

export default ConfidencePills;