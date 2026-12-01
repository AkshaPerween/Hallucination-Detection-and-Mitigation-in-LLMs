import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBook, FaChevronDown, FaWikipediaW, FaExternalLinkAlt } from 'react-icons/fa';

const SourceAccordion = ({ context }) => {
    const [open, setOpen] = useState(false);

    return (
        <motion.div
            className="sa-root"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.5 }}
        >
            <button
                className={`sa-trigger ${open ? 'sa-trigger--open' : ''}`}
                onClick={() => setOpen(o => !o)}
            >
                <span className="sa-trigger-left">
                    <span className="sa-trigger-icon">
                        <FaBook />
                    </span>
                    <span className="sa-trigger-label">Retrieved Knowledge Context</span>
                    <span className="sa-trigger-badge">
                        <FaWikipediaW style={{ marginRight: 4 }} /> Wikipedia
                    </span>
                </span>
                <motion.span
                    className="sa-chevron"
                    animate={{ rotate: open ? 180 : 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                >
                    <FaChevronDown />
                </motion.span>
            </button>

            <AnimatePresence initial={false}>
                {open && (
                    <motion.div
                        className="sa-body"
                        key="body"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                    >
                        <div className="sa-content">
                            <div className="sa-content-header">
                                <FaWikipediaW className="sa-wiki-icon" />
                                <span>Knowledge Base Excerpt</span>
                                <a href="#" className="sa-ext-link">
                                    <FaExternalLinkAlt /> View source
                                </a>
                            </div>
                            <div className="sa-text">
                                {context || 'No context was retrieved for this query.'}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default SourceAccordion;