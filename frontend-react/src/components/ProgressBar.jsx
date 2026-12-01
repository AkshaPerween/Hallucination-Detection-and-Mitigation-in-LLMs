import React, { useEffect } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

const ProgressBar = ({ score, isFactual }) => {
    const pct = Math.round(score * 100);
    const spring = useSpring(0, { stiffness: 70, damping: 18 });
    const widthPct = useTransform(spring, v => `${v}%`);

    useEffect(() => { spring.set(pct); }, [pct]);

    const colorClass = isFactual ? 'pb-fill--safe' : 'pb-fill--danger';

    return (
        <div className="pb-root">
            {/* Track */}
            <div className="pb-track">
                {/* Segment ticks */}
                {[25, 50, 75].map(p => (
                    <div key={p} className="pb-tick" style={{ left: `${p}%` }} />
                ))}

                {/* Animated fill */}
                <motion.div
                    className={`pb-fill ${colorClass}`}
                    style={{ width: widthPct }}
                >
                    <span className="pb-shimmer" />
                </motion.div>

                {/* Threshold marker at 50% */}
                <motion.div
                    className="pb-threshold"
                    style={{ left: '50%' }}
                    initial={{ opacity: 0, scaleY: 0 }}
                    animate={{ opacity: 1, scaleY: 1 }}
                    transition={{ delay: 0.7, duration: 0.3 }}
                >
                    <div className="pb-threshold-needle" />
                    <div className="pb-threshold-tag">Threshold</div>
                </motion.div>

                {/* Cursor dot at current value */}
                <motion.div
                    className={`pb-cursor ${colorClass.replace('pb-fill', 'pb-cursor')}`}
                    style={{ left: widthPct }}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.4, type: 'spring', stiffness: 300 }}
                >
                    <motion.div
                        className="pb-cursor-ring"
                        animate={{ scale: [1, 1.6, 1], opacity: [0.7, 0, 0.7] }}
                        transition={{ duration: 2, repeat: Infinity }}
                    />
                </motion.div>
            </div>

            {/* Labels */}
            <div className="pb-labels">
                <span className="pb-label-safe">✓ Low Risk</span>
                <motion.span
                    className={`pb-label-score ${isFactual ? 'pb-label-score--safe' : 'pb-label-score--danger'}`}
                    key={pct}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                >
                    {pct}% Risk
                </motion.span>
                <span className="pb-label-danger">⚠ High Risk</span>
            </div>
        </div>
    );
};

export default ProgressBar;