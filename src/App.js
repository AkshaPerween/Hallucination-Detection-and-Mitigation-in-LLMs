import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaShieldAlt, FaSearch, FaSlidersH, FaCheckCircle,
  FaExclamationTriangle, FaLightbulb, FaBook, FaChevronDown,
  FaBrain, FaDatabase, FaRocket, FaChartLine,
  FaWikipediaW, FaArrowRight
} from 'react-icons/fa';
import HomePage from './components/HomePage';
import AboutPage from './components/AboutPage';
import './App.css';

/* ════════════════════════════════════════════
   PARTICLE CANVAS — fixed, full viewport
════════════════════════════════════════════ */
const ParticleCanvas = () => {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const N = 55;
    const pts = Array.from({ length: N }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.8 + 0.4,
      dx: (Math.random() - 0.5) * 0.32,
      dy: (Math.random() - 0.5) * 0.32,
      a: Math.random() * 0.38 + 0.07,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      /* connection lines */
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const dx = pts[i].x - pts[j].x;
          const dy = pts[i].y - pts[j].y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 115) {
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.strokeStyle = `rgba(96,165,250,${0.11 * (1 - d / 115)})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      /* particles */
      pts.forEach(p => {
        /* glow halo */
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        g.addColorStop(0, `rgba(147,197,253,${p.a})`);
        g.addColorStop(1, 'rgba(147,197,253,0)');
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
        /* solid core */
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(191,219,254,${p.a + 0.15})`;
        ctx.fill();
        /* move */
        p.x += p.dx; p.y += p.dy;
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

  return <canvas ref={ref} className="particle-canvas" />;
};

/* ════════════════════════════════════════════
   NAVIGATION
════════════════════════════════════════════ */
const Navigation = ({ currentPage, setCurrentPage }) => (
  <nav className="main-nav">
    <div className="nav-container">
      <motion.div
        className="nav-logo"
        onClick={() => setCurrentPage('home')}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
      >
        <div className="nav-logo-icon"><FaShieldAlt /></div>
        <span>Hallucination Detection</span>
      </motion.div>

      <div className="nav-links">
        {['home', 'demo', 'about'].map(page => (
          <motion.button
            key={page}
            className={`nav-link ${currentPage === page ? 'active' : ''}`}
            onClick={() => setCurrentPage(page)}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
          >
            {page.charAt(0).toUpperCase() + page.slice(1)}
            {currentPage === page && (
              <motion.div
                className="nav-link-underline"
                layoutId="nav-underline"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
          </motion.button>
        ))}
      </div>
    </div>
  </nav>
);

/* ════════════════════════════════════════════
   SCORE RING
════════════════════════════════════════════ */
const ScoreRing = ({ score, isFactual }) => {
  const pct = Math.round(score * 100);
  const circ = Math.PI * 2 * 52;
  const color = isFactual ? '#10b981' : '#ef4444';
  const track = isFactual ? '#d1fae5' : '#fee2e2';

  return (
    <div className="dp-score-ring-wrap">
      <svg viewBox="0 0 120 120" className="dp-score-ring-svg">
        <defs>
          <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isFactual ? '#34d399' : '#fbbf24'} />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
          <filter id="ringGlow">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <circle cx="60" cy="60" r="52" fill="none" stroke={track} strokeWidth="10" />
        <motion.circle
          cx="60" cy="60" r="52"
          fill="none"
          stroke="url(#ringGrad)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circ}
          transform="rotate(-90 60 60)"
          filter="url(#ringGlow)"
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - score) }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        />
      </svg>
      <div className="dp-score-ring-center">
        <motion.span
          className="dp-score-num"
          style={{ color }}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.55, type: 'spring', stiffness: 260 }}
        >
          {pct}%
        </motion.span>
        <span className="dp-score-lbl">Risk</span>
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════
   PROGRESS BAR
════════════════════════════════════════════ */
const ProgressBar = ({ score, isFactual }) => {
  const pct = score * 100;
  return (
    <div className="dp-pbar-wrap">
      <div className="dp-pbar-track">
        {[25, 50, 75].map(p => (
          <div key={p} className="dp-pbar-tick" style={{ left: `${p}%` }} />
        ))}
        <motion.div
          className={`dp-pbar-fill ${isFactual ? 'dp-pbar-fill--safe' : 'dp-pbar-fill--danger'}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="dp-pbar-shimmer" />
        </motion.div>
        <motion.div
          className="dp-pbar-cursor"
          style={{ left: `${pct}%`, borderColor: isFactual ? '#10b981' : '#ef4444' }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.85, type: 'spring', stiffness: 300 }}
        >
          <motion.div
            className="dp-pbar-cursor-ring"
            style={{ borderColor: isFactual ? '#10b981' : '#ef4444' }}
            animate={{ scale: [1, 1.7, 1], opacity: [0.6, 0, 0.6] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </motion.div>
      </div>
      <div className="dp-pbar-labels">
        <span className="dp-pbar-label-safe">✓ Factual</span>
        <span className="dp-pbar-label-danger">⚠ Hallucinated</span>
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════
   SOURCE ACCORDION
════════════════════════════════════════════ */
const SourceAccordion = ({ context }) => {
  const [open, setOpen] = useState(false);
  if (!context) return null;
  return (
    <motion.div
      className="dp-accordion"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
    >
      <button
        className={`dp-accordion-btn ${open ? 'dp-accordion-btn--open' : ''}`}
        onClick={() => setOpen(o => !o)}
      >
        <span className="dp-accordion-left">
          <span className="dp-accordion-icon"><FaBook /></span>
          <span className="dp-accordion-label">Retrieved Knowledge Context</span>
          <span className="dp-accordion-badge">
            <FaWikipediaW style={{ marginRight: 4 }} />Wikipedia
          </span>
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.3 }}
        >
          <FaChevronDown className="dp-accordion-chevron" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            style={{ overflow: 'hidden' }}
          >
            <div className="dp-accordion-body">
              <div className="dp-accordion-header-row">
                <FaWikipediaW className="dp-accordion-wiki" />
                <span>Knowledge Base Excerpt</span>
              </div>
              <div className="dp-accordion-text">{context}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

/* ════════════════════════════════════════════
   LOADING OVERLAY
════════════════════════════════════════════ */
const STEPS = [
  { icon: <FaDatabase />, label: 'Retrieving context from knowledge base…' },
  { icon: <FaBrain />, label: 'Running RAG pipeline with Gemma 3…' },
  { icon: <FaShieldAlt />, label: 'Verifying with DistilBERT classifier…' },
];

const LoadingOverlay = ({ loading }) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!loading) { setStep(0); return; }
    const durations = [900, 1100, 900];
    let s = 0;
    const advance = () => {
      if (s >= STEPS.length - 1) return;
      s++;
      setStep(s);
      setTimeout(advance, durations[s]);
    };
    setTimeout(advance, durations[0]);
  }, [loading]);

  return (
    <AnimatePresence>
      {loading && (
        <motion.div
          className="lo-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="lo-card"
            initial={{ scale: 0.85, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="lo-radar">
              {[0, 1, 2].map(i => (
                <motion.div
                  key={i}
                  className="lo-radar-ring"
                  animate={{ scale: [1, 2.3], opacity: [0.55, 0] }}
                  transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.6, ease: 'easeOut' }}
                />
              ))}
              <motion.div
                className="lo-radar-core"
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
              >
                <div className="lo-radar-sweep" />
              </motion.div>
              <div className="lo-radar-icon"><FaBrain /></div>
            </div>

            <motion.h3
              className="lo-title"
              animate={{ opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 1.8, repeat: Infinity }}
            >
              Analyzing Response
            </motion.h3>
            <p className="lo-sub">Using RAG + DistilBERT pipeline</p>

            <div className="lo-steps">
              {STEPS.map((s, i) => {
                const isDone = i < step;
                const isActive = i === step;
                return (
                  <motion.div
                    key={i}
                    className={`lo-step ${isDone ? 'lo-step--done' : ''} ${isActive ? 'lo-step--active' : ''}`}
                    initial={{ opacity: 0, x: -14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + i * 0.1 }}
                  >
                    <div className="lo-step-icon">
                      {isDone
                        ? <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}><FaCheckCircle /></motion.span>
                        : isActive
                          ? <motion.span animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}>{s.icon}</motion.span>
                          : s.icon
                      }
                    </div>
                    <span className="lo-step-label">{s.label}</span>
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

/* ════════════════════════════════════════════
   DEMO PAGE
════════════════════════════════════════════ */
const EXAMPLES = [
  "What is the capital of France?",
  "Who wrote Romeo and Juliet?",
  "When did World War II end?",
];

const DemoPage = ({ question, setQuestion, answer, loading, status, score, context, onAnalyze }) => {
  const [focused, setFocused] = useState(false);
  const [threshold, setThreshold] = useState(0.5);
  const isFactual = status?.includes('FACTUAL');

  return (
    <div className="dp-root">

      {/* ── Page hero header ── */}
      <motion.div
        className="dp-hero"
        initial={{ opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="dp-hero-icon-wrap">
          <motion.div
            className="dp-hero-icon"
            animate={{
              boxShadow: [
                '0 0 0 0px rgba(37,99,235,0.55)',
                '0 0 0 20px rgba(37,99,235,0)',
              ]
            }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
          >
            <FaShieldAlt />
          </motion.div>
        </div>
        <div>
          <h1 className="dp-hero-title">
            Hallucination <span className="dp-hero-accent">Detection</span>
          </h1>
          <p className="dp-hero-sub">Test the system with your own questions in real-time</p>
        </div>
        {/*<div className="dp-hero-status">
          <span className="dp-status-dot" />
          Backend live on
        </div>*/}
      </motion.div>

      {/* ── Input card ── */}
      <motion.div
        className="dp-card"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.14, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="dp-card-topline" />

        <div className="dp-field">
          <label className="dp-label" htmlFor="dp-question">Your Question</label>
          <div className={`dp-textarea-wrap ${focused ? 'dp-textarea-wrap--focus' : ''}`}>
            <textarea
              id="dp-question"
              className="dp-textarea"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="Ask anything about facts, history, science, technology…"
              rows={3}
              disabled={loading}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey && !loading) {
                  e.preventDefault();
                  onAnalyze(threshold);
                }
              }}
            />
            <span className="dp-textarea-hint">↵ Enter to analyze</span>
          </div>
        </div>

        <div className="dp-controls">
          <div className="dp-slider-block">
            <div className="dp-slider-head">
              <label className="dp-label">
                <FaSlidersH className="dp-label-icon" /> Detection Sensitivity
              </label>
              <motion.span
                className="dp-slider-val"
                key={threshold}
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
              >
                {threshold.toFixed(2)}
              </motion.span>
            </div>
            <div className="dp-slider-track-outer">
              <div className="dp-slider-fill" style={{ width: `${threshold * 100}%` }} />
              <input
                type="range"
                className="dp-slider"
                min="0" max="1" step="0.05"
                value={threshold}
                onChange={e => setThreshold(parseFloat(e.target.value))}
                disabled={loading}
              />
            </div>
            <div className="dp-slider-ends">
              <span>Lenient</span><span>Balanced</span><span>Strict</span>
            </div>
          </div>

          <motion.button
            className="dp-analyze-btn"
            onClick={() => onAnalyze(threshold)}
            disabled={loading || !question.trim()}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
          >
            <span className="dp-btn-bg" />
            <span className="dp-btn-content">
              <FaSearch className="dp-btn-icon" />
              {loading ? 'Analyzing…' : 'Analyze'}
            </span>
            {!loading && (
              <motion.span
                className="dp-btn-shine"
                animate={{ x: ['-100%', '220%'] }}
                transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1 }}
              />
            )}
          </motion.button>
        </div>

        <div className="dp-divider" />

        <div className="dp-chips-header">
          <motion.span
            className="dp-chips-bulb"
            animate={{ rotate: [0, -12, 12, -8, 8, 0] }}
            transition={{ duration: 2, delay: 1.5 }}
          >
            <FaLightbulb />
          </motion.span>
          <span className="dp-chips-label">Try an example question</span>
        </div>
        <div className="dp-chips">
          {EXAMPLES.map((ex, i) => (
            <motion.button
              key={i}
              className="dp-chip"
              onClick={() => setQuestion(ex)}
              disabled={loading}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06 * i }}
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.96 }}
            >
              {ex}
              <FaArrowRight className="dp-chip-arrow" />
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* ── Results ── */}
      <AnimatePresence mode="wait">
        {score !== null && (
          <motion.div
            key={score}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Verdict banner */}
            <motion.div
              className={`dp-verdict ${isFactual ? 'dp-verdict--safe' : 'dp-verdict--danger'}`}
              initial={{ scaleX: 0.92, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 220, damping: 22 }}
            >
              <motion.div
                className="dp-verdict-icon"
                initial={{ scale: 0, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.22, type: 'spring', stiffness: 300 }}
              >
                {isFactual ? <FaCheckCircle /> : <FaExclamationTriangle />}
              </motion.div>
              <div className="dp-verdict-text">
                <div className="dp-verdict-title">
                  {isFactual ? 'Verified Factual' : 'Hallucination Detected'}
                </div>
                <div className="dp-verdict-sub">
                  {isFactual
                    ? 'Response is grounded in the knowledge base with high confidence.'
                    : 'Response contains information that could not be verified.'}
                </div>
              </div>
              <div className="dp-verdict-score-wrap">
                <motion.span
                  className={`dp-verdict-score ${isFactual ? 'dp-verdict-score--safe' : 'dp-verdict-score--danger'}`}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  {Math.round(score * 100)}%
                </motion.span>
                <span className="dp-verdict-score-lbl">Risk Score</span>
              </div>
            </motion.div>

            {/* Metrics + Answer grid */}
            <div className="dp-results-grid">
              <motion.div
                className="dp-result-card"
                initial={{ opacity: 0, x: -22 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 }}
              >
                <div className="dp-result-card-head">
                  <FaChartLine className="dp-rcard-icon" />
                  <span className="dp-rcard-title">Hallucination Risk</span>
                </div>
                <ScoreRing score={score} isFactual={isFactual} />
                <div className="dp-rcard-divider" />
                <div className="dp-rcard-sublabel">Risk Distribution</div>
                <ProgressBar score={score} isFactual={isFactual} />
                <div className="dp-rcard-divider" />
                <div className="dp-pills">
                  {[
                    { label: 'Factual', pct: Math.round((1 - score) * 100), safe: true },
                    { label: 'Hallucinated', pct: Math.round(score * 100), safe: false },
                  ].map(({ label, pct, safe }) => (
                    <motion.div
                      key={label}
                      className={`dp-pill ${safe ? 'dp-pill--safe' : 'dp-pill--danger'}`}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: safe ? 0.5 : 0.62 }}
                      whileHover={{ scale: 1.04 }}
                    >
                      <span className="dp-pill-icon">
                        {safe ? <FaCheckCircle /> : <FaExclamationTriangle />}
                      </span>
                      <span className="dp-pill-pct">{pct}%</span>
                      <span className="dp-pill-label">{label}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              <motion.div
                className="dp-result-card"
                initial={{ opacity: 0, x: 22 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.32 }}
              >
                <div className="dp-result-card-head">
                  <FaRocket className="dp-rcard-icon" />
                  <span className="dp-rcard-title">LLM Response</span>
                  <span className={`dp-rcard-chip ${isFactual ? 'dp-rcard-chip--safe' : 'dp-rcard-chip--danger'}`}>
                    {isFactual ? 'Verified' : 'Unverified'}
                  </span>
                </div>
                <motion.div
                  className="dp-answer"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.48 }}
                >
                  {answer}
                </motion.div>
                <div className="dp-meta">
                  <span className="dp-meta-item">
                    <span className="dp-meta-dot dp-meta-dot--blue" />RAG Retrieved
                  </span>
                  <span className="dp-meta-item">
                    <span className="dp-meta-dot dp-meta-dot--purple" />DistilBERT Verified
                  </span>
                  <span className="dp-meta-item">
                    <span className={`dp-meta-dot ${isFactual ? 'dp-meta-dot--green' : 'dp-meta-dot--red'}`} />
                    Score: {score.toFixed(3)}
                  </span>
                </div>
              </motion.div>
            </div>

            <SourceAccordion context={context} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Error ── */}
      <AnimatePresence>
        {status && status.includes('Error') && (
          <motion.div
            className="dp-error"
            initial={{ opacity: 0, x: -14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
          >
            <FaExclamationTriangle className="dp-error-icon" />
            {status}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ════════════════════════════════════════════
   FOOTER
════════════════════════════════════════════ */
const TECH = ['DistilBERT', 'Gemma 3', 'FAISS', 'Wikipedia RAG', 'FastAPI', 'PyTorch'];

const Footer = () => (
  <motion.footer
    className="app-footer"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ delay: 1.1 }}
  >
    <p className="app-footer-label">Powered by</p>
    <div className="app-footer-pills">
      {TECH.map((t, i) => (
        <motion.span
          key={t}
          className="app-footer-pill"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.2 + i * 0.07, type: 'spring', stiffness: 260 }}
          whileHover={{ scale: 1.08, y: -2 }}
        >
          {t}
        </motion.span>
      ))}
    </div>
    <p className="app-footer-copy">© {new Date().getFullYear()} Hallucination Detection System</p>
  </motion.footer>
);

/* ════════════════════════════════════════════
   ROOT APP
════════════════════════════════════════════ */
function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [score, setScore] = useState(null);
  const [context, setContext] = useState('');

  const handleAnalyze = async (threshold = 0.5) => {
    if (!question.trim()) return;
    setLoading(true);
    setStatus('Analyzing...');
    setAnswer('');
    setScore(null);
    setContext('');
    try {
      const res = await fetch('http://127.0.0.1:8000/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, threshold }),
      });
      if (!res.ok) throw new Error('Network error');
      const data = await res.json();
      setAnswer(data.answer);
      setScore(data.score);
      setContext(data.context);
      setStatus(`Result: ${data.status}`);
    } catch {
      setStatus('Error: Could not connect to backend. Make sure it\'s running on port 8000.');
    } finally {
      setLoading(false);
    }
  };

  const isDemo = currentPage === 'demo';

  return (
    <div className="app">
      {/* ── Dark navy background — always rendered, opacity transitions by page ── */}
      <motion.div
        className="app-dark-bg"
        animate={{ opacity: isDemo ? 1 : 0 }}
        transition={{ duration: 0.5 }}
      />

      {/* ── Particle canvas — only visible on demo ── */}
      <motion.div
        className="app-canvas-wrap"
        animate={{ opacity: isDemo ? 1 : 0 }}
        transition={{ duration: 0.5 }}
      >
        <ParticleCanvas />
      </motion.div>

      {/* ── Navigation ── */}
      <Navigation currentPage={currentPage} setCurrentPage={setCurrentPage} />

      {/* ── Pages ── */}
      <AnimatePresence mode="wait">
        {currentPage === 'home' && (
          <motion.div
            key="home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <HomePage onGetStarted={() => setCurrentPage('demo')} />
          </motion.div>
        )}

        {currentPage === 'demo' && (
          <motion.div
            key="demo"
            className="demo-page-wrap"
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="container">
              <DemoPage
                question={question} setQuestion={setQuestion}
                answer={answer} loading={loading}
                status={status} score={score}
                context={context} onAnalyze={handleAnalyze}
              />
              <Footer />
            </div>
          </motion.div>
        )}

        {currentPage === 'about' && (
          <motion.div
            key="about"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <AboutPage />
          </motion.div>
        )}
      </AnimatePresence>

      <LoadingOverlay loading={loading} />
    </div>
  );
}

export default App;