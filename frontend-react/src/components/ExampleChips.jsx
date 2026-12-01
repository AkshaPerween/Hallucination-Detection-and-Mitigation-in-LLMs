import React from 'react';
import { motion } from 'framer-motion';
import { FaLightbulb, FaArrowRight } from 'react-icons/fa';

const examples = [
    "What is the capital of France?",
    "Who wrote Romeo and Juliet?",
    "When did World War II end?",
];

const ExampleChips = ({ setQuestion, disabled }) => (
    <div className="ec-root">
        <div className="ec-header">
            <motion.span
                className="ec-bulb"
                animate={{ rotate: [0, -12, 12, -8, 8, 0] }}
                transition={{ duration: 1.8, delay: 1.2, ease: 'easeInOut' }}
            >
                <FaLightbulb />
            </motion.span>
            <span className="ec-label">Try an example question</span>
        </div>
        <div className="ec-chips">
            {examples.map((ex, i) => (
                <motion.button
                    key={i}
                    className="ec-chip"
                    onClick={() => setQuestion(ex)}
                    disabled={disabled}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.06 * i, ease: [0.22, 1, 0.36, 1], duration: 0.45 }}
                    whileHover={{ scale: 1.04, y: -3 }}
                    whileTap={{ scale: 0.96 }}
                >
                    <span className="ec-chip-text">{ex}</span>
                    <span className="ec-chip-arrow"><FaArrowRight /></span>
                </motion.button>
            ))}
        </div>
    </div>
);

export default ExampleChips;