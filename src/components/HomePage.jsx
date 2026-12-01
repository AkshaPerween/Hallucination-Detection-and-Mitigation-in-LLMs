import React, { useEffect, useRef } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import {
    FaShieldAlt,
    FaBrain,
    FaChartLine,
    FaDatabase,
    FaRocket,
    FaMicrochip,
    FaPython,
    FaReact,
    FaArrowRight
} from 'react-icons/fa';

/* ─────────── Floating Particle Background ─────────── */
const ParticleField = () => {
    const canvasRef = useRef(null);
    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        const particles = Array.from({ length: 60 }, () => ({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            r: Math.random() * 2.5 + 0.5,
            dx: (Math.random() - 0.5) * 0.4,
            dy: (Math.random() - 0.5) * 0.4,
            alpha: Math.random() * 0.5 + 0.1,
        }));
        let raf;
        const draw = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach(p => {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(147,197,253,${p.alpha})`;
                ctx.fill();
                p.x += p.dx; p.y += p.dy;
                if (p.x < 0 || p.x > canvas.width) p.dx *= -1;
                if (p.y < 0 || p.y > canvas.height) p.dy *= -1;
            });
            raf = requestAnimationFrame(draw);
        };
        draw();
        const onResize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
        window.addEventListener('resize', onResize);
        return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); };
    }, []);
    return <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }} />;
};

/* ─────────── Animated Counter ─────────── */
const Counter = ({ target, suffix = '' }) => {
    const ref = useRef(null);
    useEffect(() => {
        const el = ref.current;
        const numeric = parseFloat(target.replace(/[^0-9.]/g, ''));
        const prefix = target.replace(/[0-9.<]/g, '').replace(suffix, '');
        let start = 0; const duration = 1800;
        const step = timestamp => {
            if (!start) start = timestamp;
            const progress = Math.min((timestamp - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const val = (eased * numeric).toFixed(numeric % 1 !== 0 ? 1 : 0);
            el.textContent = prefix + val + suffix;
            if (progress < 1) requestAnimationFrame(step);
        };
        const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { requestAnimationFrame(step); obs.disconnect(); } });
        obs.observe(el);
        return () => obs.disconnect();
    }, [target, suffix]);
    return <span ref={ref}>{target}</span>;
};

/* ─────────── Main Component ─────────── */
const HomePage = ({ onGetStarted }) => {
    const { scrollY } = useScroll();
    const heroY = useTransform(scrollY, [0, 500], [0, -80]);
    const heroOpacity = useTransform(scrollY, [0, 400], [1, 0.3]);
    const springY = useSpring(heroY, { stiffness: 80, damping: 20 });

    const features = [
        { icon: <FaShieldAlt />, title: "Hallucination Detection", description: "Advanced ML model detects and prevents LLM hallucinations in real-time.", color: "#2563eb", bg: "#eff6ff" },
        { icon: <FaBrain />, title: "RAG Architecture", description: "Retrieval-Augmented Generation with a curated Wikipedia knowledge base for accurate responses.", color: "#0ea5e9", bg: "#f0f9ff" },
        { icon: <FaChartLine />, title: "Real-time Analysis", description: "Instant verification of LLM responses with granular confidence scoring and detailed reports.", color: "#0284c7", bg: "#e0f2fe" },
        { icon: <FaDatabase />, title: "Knowledge Base", description: "19+ vectors of curated knowledge powering enterprise-grade fact-checking capabilities.", color: "#1d4ed8", bg: "#dbeafe" }
    ];

    const stats = [
        /*{ value: "99.9%", label: "Detection Accuracy", suffix: '' },
        { value: "19+", label: "Knowledge Vectors", suffix: '' },
        { value: "< 1s", label: "Response Time", suffix: '' },
        { value: "4+", label: "LLM Models", suffix: '' }*/
    ];

    const howItWorks = [
        { step: "01", title: "Ask a Question", description: "Enter any question about facts, history, science, or general knowledge." },
        { step: "02", title: "RAG Retrieval", description: "The system searches the knowledge base for the most relevant context." },
        { step: "03", title: "Generate Response", description: "The LLM generates a precise answer grounded in retrieved context." },
        { step: "04", title: "Hallucination Check", description: "Our DistilBERT model verifies factual accuracy with a confidence score." }
    ];

    const technologies = [
        { name: "PyTorch", icon: <FaMicrochip />, color: "#ee4c2c" },
        { name: "Transformers", icon: <FaPython />, color: "#2563eb" },
        { name: "FastAPI", icon: <FaPython />, color: "#0ea5e9" },
        { name: "React", icon: <FaReact />, color: "#38bdf8" },
        { name: "FAISS", icon: <FaDatabase />, color: "#1d4ed8" },
        { name: "Gemma 3", icon: <FaBrain />, color: "#0284c7" }
    ];

    const cardVariants = {
        hidden: { opacity: 0, y: 40 },
        visible: i => ({ opacity: 1, y: 0, transition: { delay: i * 0.12, duration: 0.55, ease: [0.22, 1, 0.36, 1] } })
    };

    return (
        <div className="hp-root">

            {/* ── HERO ── */}
            <section className="hp-hero">
                <ParticleField />
                <div className="hp-hero-glow hp-hero-glow--1" />
                <div className="hp-hero-glow hp-hero-glow--2" />

                <motion.div className="hp-hero-inner" style={{ y: springY, opacity: heroOpacity }}>
                    <motion.div
                        className="hp-badge"
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                    >
                        <FaRocket className="hp-badge-icon" />
                        Hallucination Detection
                    </motion.div>

                    <motion.h1
                        className="hp-hero-title"
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, delay: 0.1 }}
                    >
                        Trust Your LLM<br />
                        <span className="hp-hero-gradient">Every Response</span>
                    </motion.h1>

                    <motion.p
                        className="hp-hero-desc"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, delay: 0.2 }}
                    >
                        Advanced hallucination detection powered by DistilBERT and RAG architecture.
                        Verify LLM responses in real-time.
                    </motion.p>

                    <motion.div
                        className="hp-hero-btns"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, delay: 0.3 }}
                    >
                        <motion.button
                            className="hp-btn-primary"
                            onClick={onGetStarted}
                            whileHover={{ scale: 1.04, boxShadow: '0 8px 32px rgba(37,99,235,0.45)' }}
                            whileTap={{ scale: 0.97 }}
                        >
                            Get Started <FaArrowRight style={{ marginLeft: 8 }} />
                        </motion.button>
                    </motion.div>
                </motion.div>

                {/* Stats Row */}
                <motion.div
                    className="hp-stats"
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.45 }}
                >
                    {stats.map((s, i) => (
                        <div key={i} className="hp-stat-card">
                            <div className="hp-stat-value">
                                <Counter target={s.value} />
                            </div>
                            <div className="hp-stat-label">{s.label}</div>
                        </div>
                    ))}
                </motion.div>

                <div className="hp-hero-wave">
                    <svg viewBox="0 0 1440 80" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="white" />
                    </svg>
                </div>
            </section>

            {/* ── FEATURES ── */}
            <section className="hp-section hp-features">
                <div className="hp-section-label">What We Offer</div>
                <h2 className="hp-section-title">Powerful Features</h2>
                <p className="hp-section-sub">Everything you need to ensure LLM reliability at scale</p>

                <div className="hp-features-grid">
                    {features.map((f, i) => (
                        <motion.div
                            key={i}
                            className="hp-feature-card"
                            custom={i}
                            variants={cardVariants}
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, margin: '-60px' }}
                            whileHover={{ y: -8, boxShadow: '0 24px 48px rgba(37,99,235,0.12)' }}
                        >
                            <div className="hp-feature-icon-wrap" style={{ background: f.bg, color: f.color }}>
                                {f.icon}
                            </div>
                            <h3 className="hp-feature-title">{f.title}</h3>
                            <p className="hp-feature-desc">{f.description}</p>
                            <div className="hp-feature-arrow" style={{ color: f.color }}>
                                <FaArrowRight />
                            </div>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* ── HOW IT WORKS ── */}
            <section className="hp-section hp-how" style={{ background: '#f0f6ff' }}>
                <div className="hp-section-label">The Process</div>
                <h2 className="hp-section-title">How It Works</h2>
                <p className="hp-section-sub">Four precise steps from question to verified answer</p>

                <div className="hp-steps">
                    {howItWorks.map((step, i) => (
                        <motion.div
                            key={i}
                            className="hp-step"
                            custom={i}
                            variants={cardVariants}
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, margin: '-60px' }}
                        >
                            <div className="hp-step-line" />
                            <div className="hp-step-num">{step.step}</div>
                            <h3 className="hp-step-title">{step.title}</h3>
                            <p className="hp-step-desc">{step.description}</p>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* ── TECH ── */}
            <section className="hp-section hp-tech" style={{ background: '#f0f6ff' }}>
                <div className="hp-section-label">Stack</div>
                <h2 className="hp-section-title">Powered By</h2>
                <p className="hp-section-sub">Cutting-edge technologies for reliable AI</p>
                <div className="hp-tech-grid">
                    {technologies.map((t, i) => (
                        <motion.div
                            key={i}
                            className="hp-tech-card"
                            custom={i}
                            variants={cardVariants}
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true }}
                            whileHover={{ y: -6, boxShadow: '0 16px 32px rgba(37,99,235,0.13)' }}
                        >
                            <div className="hp-tech-icon" style={{ color: t.color }}>{t.icon}</div>
                            <span className="hp-tech-name">{t.name}</span>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* ── CTA ── */}
            <section className="hp-cta">
                <div className="hp-cta-glow" />
                <motion.div
                    className="hp-cta-inner"
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.7 }}
                >
                    <h2 className="hp-cta-title">Ready to Trust Your LLM?</h2>
                    <p className="hp-cta-sub">Start detecting hallucinations in real-time — no setup required.</p>
                    <motion.button
                        className="hp-btn-primary hp-btn-lg"
                        onClick={onGetStarted}
                        whileHover={{ scale: 1.05, boxShadow: '0 12px 40px rgba(37,99,235,0.5)' }}
                        whileTap={{ scale: 0.97 }}
                    >
                        Try It Now <FaArrowRight style={{ marginLeft: 10 }} />
                    </motion.button>
                </motion.div>
            </section>
        </div>
    );
};

export default HomePage;