import React from 'react';
import { motion } from 'framer-motion';
import {
    FaRobot, FaShieldAlt, FaMicroscope,
    FaUsers, FaGithub, FaEnvelope, FaLinkedin, FaTwitter,
    FaBrain, FaDatabase, FaRocket, FaCode,
    FaEye, FaArrowRight, FaCheckCircle
} from 'react-icons/fa';

/* ── Animation Variants ── */
const fadeUp = (delay = 0) => ({
    hidden: { opacity: 0, y: 36 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] } }
});
const fadeLeft = (delay = 0) => ({
    hidden: { opacity: 0, x: -36 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] } }
});
const scaleIn = (delay = 0) => ({
    hidden: { opacity: 0, scale: 0.88 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] } }
});

/* ── Section Label ── */
const Label = ({ children }) => (
    <div className="ab-label">{children}</div>
);

/* ── Section Header ── */
const SectionHeader = ({ label, title, sub, light }) => (
    <div className={`ab-section-header ${light ? 'ab-section-header--light' : ''}`}>
        <Label>{label}</Label>
        <h2 className="ab-section-title">{title}</h2>
        {sub && <p className="ab-section-sub">{sub}</p>}
    </div>
);

const AboutPage = () => {
    const team = [
        { name: "Aksha Perween", role: "AI/ML Lead & Research Developer", bio: "Led the design of the hallucination detection system by integrating Retrieval-Augmented Generation (RAG) with a DistilBERT-based classifier. Worked on model selection, dataset preprocessing, and evaluation strategies to ensure factual consistency and reliability.", icon: <FaBrain /> },
        { name: "Anshu Kumari", role: "Backend & System Integration Developer", bio: "Developed and integrated backend APIs for real-time response processing. Handled RAG pipeline implementation, vector database interaction, and efficient communication between the LLM, retriever, and verification modules.", icon: <FaCode /> },
        { name: "Asra Yasmeen", role: "ML Engineer & Optimization Specialist", bio: "Focused on fine-tuning the DistilBERT model for hallucination detection and improving model performance. Implemented data augmentation, optimization techniques, and contributed to deployment-ready pipeline design.", icon: <FaMicroscope /> }
    ];


    const technologies = [
        { name: "DistilBERT", description: "Lightweight transformer optimised for fast, accurate hallucination inference.", icon: <FaBrain />, color: "#2563eb" },
        { name: "Gemma 3", description: "Google's state-of-the-art LLM powering grounded response generation.", icon: <FaRobot />, color: "#0ea5e9" },
        { name: "FAISS", description: "Billion-scale vector similarity search for instant knowledge retrieval.", icon: <FaDatabase />, color: "#1d4ed8" },
        { name: "FastAPI", description: "High-performance async Python API framework with sub-millisecond routing.", icon: <FaRocket />, color: "#0284c7" },
        { name: "React", description: "Modern component-driven UI for a seamless user experience.", icon: <FaCode />, color: "#38bdf8" },
        { name: "PyTorch", description: "End-to-end deep learning framework for model training and serving.", icon: <FaMicroscope />, color: "#2563eb" }
    ];


    const values = [
        { icon: <FaShieldAlt />, title: "Trust & Transparency", desc: "We build open, auditable AI systems where every decision is explainable." },
        { icon: <FaRocket />, title: "Innovation First", desc: "Pushing the boundaries of AI safety research with state-of-the-art methods." },
        { icon: <FaUsers />, title: "User-Centric", desc: "Every feature is designed around real user needs and enterprise workflows." }
    ];

    const contacts = [
        { icon: <FaGithub />, label: "GitHub", href: "#" },
        { icon: <FaLinkedin />, label: "LinkedIn", href: "#" },
        { icon: <FaTwitter />, label: "Twitter", href: "#" },
        { icon: <FaEnvelope />, label: "Email", href: "#" }
    ];

    return (
        <div className="ab-root">

            {/* ── HERO ── */}
            <section className="ab-hero">
                <div className="ab-hero-glow ab-hero-glow--1" />
                <div className="ab-hero-glow ab-hero-glow--2" />
                <div className="ab-hero-grid" />

                <motion.div
                    className="ab-hero-inner"
                    variants={fadeUp(0)}
                    initial="hidden"
                    animate="visible"
                >
                    <div className="ab-hero-badge">
                        <FaShieldAlt style={{ color: '#38bdf8' }} /> About Our Mission
                    </div>
                    <h1 className="ab-hero-title">
                        Building Trust in<br />
                        <span className="ab-hero-gradient">Artificial Intelligence</span>
                    </h1>
                    <p className="ab-hero-desc">
                        We're on a mission to make LLMs reliable, trustworthy, and safe for enterprise use.
                        Our hallucination detection system verifies every response against trusted knowledge bases.
                    </p>
                </motion.div>

                <div className="ab-hero-wave">
                    <svg viewBox="0 0 1440 80" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="white" />
                    </svg>
                </div>
            </section>

            {/* ── MISSION ── */}
            <section className="ab-section ab-mission">
                <SectionHeader label="Purpose" title="Why We Exist" sub="Two pillars that anchor everything we build" />
                <div className="ab-mission-grid">
                    {[
                        { icon: <FaRocket />, title: "Our Mission", desc: "To eliminate hallucinations in LLM responses and make AI systems trustworthy for critical, high-stakes applications.", points: ["Real-time fact verification", "Enterprise-grade reliability", "Transparent confidence scoring"] },
                        { icon: <FaEye />, title: "Our Vision", desc: "A future where every AI-generated response is verifiable, accurate, and grounded in trusted knowledge sources.", points: ["Universal AI accountability", "Open verification standards", "Human-AI collaboration"] }
                    ].map((card, i) => (
                        <motion.div
                            key={i}
                            className="ab-mission-card"
                            variants={i === 0 ? fadeLeft(0) : fadeLeft(0.15)}
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, margin: '-60px' }}
                            whileHover={{ y: -6, boxShadow: '0 24px 48px rgba(37,99,235,0.13)' }}
                        >
                            <div className="ab-mission-icon">{card.icon}</div>
                            <h3 className="ab-mission-title">{card.title}</h3>
                            <p className="ab-mission-desc">{card.desc}</p>
                            <ul className="ab-mission-list">
                                {card.points.map((p, j) => (
                                    <li key={j}><FaCheckCircle className="ab-check" />{p}</li>
                                ))}
                            </ul>
                        </motion.div>
                    ))}
                </div>
            </section>


            {/* ── TECH STACK ── */}
            <section className="ab-section ab-tech" style={{ background: '#f0f6ff' }}>
                <SectionHeader label="Stack" title="Technology Stack" sub="Built with cutting-edge technologies for reliable AI" />
                <div className="ab-tech-grid">
                    {technologies.map((tech, i) => (
                        <motion.div
                            key={i}
                            className="ab-tech-card"
                            variants={scaleIn(i * 0.07)}
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true }}
                            whileHover={{ y: -7, boxShadow: '0 20px 40px rgba(37,99,235,0.13)' }}
                        >
                            <div className="ab-tech-icon" style={{ color: tech.color }}>{tech.icon}</div>
                            <h4 className="ab-tech-name">{tech.name}</h4>
                            <p className="ab-tech-desc">{tech.description}</p>
                        </motion.div>
                    ))}
                </div>
            </section>


            {/* ── TEAM ── */}
            <section className="ab-section ab-team" style={{ background: '#f0f6ff' }}>
                <SectionHeader label="People" title="Meet Our Team" sub="Passionate experts in AI and machine learning" />
                <div className="ab-team-grid">
                    {team.map((member, i) => (
                        <motion.div
                            key={i}
                            className="ab-team-card"
                            variants={scaleIn(i * 0.1)}
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true }}
                            whileHover={{ y: -8, boxShadow: '0 24px 48px rgba(37,99,235,0.13)' }}
                        >
                            <div className="ab-team-avatar">{member.icon}</div>
                            <h3 className="ab-team-name">{member.name}</h3>
                            <div className="ab-team-role">{member.role}</div>
                            <p className="ab-team-bio">{member.bio}</p>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* ── VALUES ── */}
            <section className="ab-values-band">
                <div className="ab-values-glow" />
                <SectionHeader label="Principles" title="Our Core Values" sub="Beliefs that guide every line of code we write" light />
                <div className="ab-values-grid">
                    {values.map((v, i) => (
                        <motion.div
                            key={i}
                            className="ab-value-card"
                            variants={fadeUp(i * 0.12)}
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true }}
                            whileHover={{ y: -6 }}
                        >
                            <div className="ab-value-icon">{v.icon}</div>
                            <h3 className="ab-value-title">{v.title}</h3>
                            <p className="ab-value-desc">{v.desc}</p>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* ── CONTACT ── */}
            <section className="ab-section ab-contact">
                <SectionHeader label="Connect" title="Get in Touch" sub="Have questions or want to collaborate? We'd love to hear from you." />
                <div className="ab-contact-links">
                    {contacts.map((c, i) => (
                        <motion.a
                            key={i}
                            href={c.href}
                            className="ab-contact-link"
                            variants={fadeUp(i * 0.08)}
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true }}
                            whileHover={{ y: -4, boxShadow: '0 12px 28px rgba(37,99,235,0.2)' }}
                        >
                            <span className="ab-contact-icon">{c.icon}</span>
                            {c.label}
                            <FaArrowRight className="ab-contact-arrow" />
                        </motion.a>
                    ))}
                </div>
            </section>

        </div>
    );
};

export default AboutPage;