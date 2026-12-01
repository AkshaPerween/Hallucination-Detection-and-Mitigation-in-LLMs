import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaSearch, FaSlidersH, FaKeyboard } from 'react-icons/fa';
import ExampleChips from './ExampleChips';

const InputSection = ({ question, setQuestion, threshold, setThreshold, onAnalyze, loading }) => {
    const [focused, setFocused] = useState(false);
    const charLimit = 300;

    return (
        <motion.div
            className="is-card"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
            {/* Top accent line */}
            <div className="is-card-topline" />

            {/* Question textarea */}
            <div className="is-field">
                <label className="is-label" htmlFor="question">
                    <FaKeyboard className="is-label-icon" /> Your Question
                </label>
                <div className={`is-textarea-wrap ${focused ? 'is-textarea-wrap--focused' : ''}`}>
                    <textarea
                        id="question"
                        className="is-textarea"
                        value={question}
                        onChange={e => setQuestion(e.target.value.slice(0, charLimit))}
                        placeholder="Ask anything — facts, history, science, technology…"
                        rows={3}
                        disabled={loading}
                        onFocus={() => setFocused(true)}
                        onBlur={() => setFocused(false)}
                        onKeyDown={e => {
                            if (e.key === 'Enter' && !e.shiftKey && !loading) {
                                e.preventDefault();
                                onAnalyze();
                            }
                        }}
                    />
                    <AnimatePresence>
                        {focused && (
                            <motion.div
                                className="is-textarea-glow"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                            />
                        )}
                    </AnimatePresence>
                    <div className="is-char-count">
                        <motion.span
                            animate={{ color: question.length > charLimit * 0.85 ? '#ef4444' : '#94a3b8' }}
                        >
                            {question.length}/{charLimit}
                        </motion.span>
                        <span className="is-hint">↵ Enter to analyze</span>
                    </div>
                </div>
            </div>

            {/* Controls row */}
            <div className="is-controls">
                {/* Sensitivity slider */}
                <div className="is-slider-block">
                    <div className="is-slider-header">
                        <label className="is-label">
                            <FaSlidersH className="is-label-icon" /> Detection Sensitivity
                        </label>
                        <motion.span
                            className="is-slider-val"
                            key={threshold}
                            initial={{ scale: 0.8, opacity: 0.6 }}
                            animate={{ scale: 1, opacity: 1 }}
                        >
                            {threshold.toFixed(2)}
                        </motion.span>
                    </div>
                    <div className="is-slider-track-outer">
                        <div
                            className="is-slider-fill"
                            style={{ width: `${threshold * 100}%` }}
                        />
                        <input
                            type="range"
                            className="is-slider"
                            min="0" max="1" step="0.05"
                            value={threshold}
                            onChange={e => setThreshold(parseFloat(e.target.value))}
                            disabled={loading}
                        />
                    </div>
                    <div className="is-slider-ends">
                        <span>Lenient</span>
                        <span>Balanced</span>
                        <span>Strict</span>
                    </div>
                </div>

                {/* Analyze button */}
                <motion.button
                    className="is-btn"
                    onClick={onAnalyze}
                    disabled={loading || !question.trim()}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                >
                    <span className="is-btn-bg" />
                    <span className="is-btn-content">
                        <FaSearch className="is-btn-icon" />
                        {loading ? 'Analyzing…' : 'Analyze'}
                    </span>
                    {!loading && (
                        <motion.span
                            className="is-btn-shine"
                            animate={{ x: ['-100%', '200%'] }}
                            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1 }}
                        />
                    )}
                </motion.button>
            </div>

            {/* Divider */}
            <div className="is-divider" />

            <ExampleChips setQuestion={setQuestion} disabled={loading} />
        </motion.div>
    );
};

export default InputSection;