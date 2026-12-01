import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { FaShieldAlt, FaBrain, FaChartLine, FaBolt } from 'react-icons/fa';

/* Orbiting particles canvas around the shield */
const OrbitalCanvas = () => {
    const ref = useRef(null);
    useEffect(() => {
        const c = ref.current;
        const ctx = c.getContext('2d');
        const W = 100, H = 100;
        c.width = W; c.height = H;
        let raf, t = 0;
        const dots = [
            { r: 36, speed: 0.022, size: 3, alpha: 0.95, off: 0 },
            { r: 36, speed: 0.022, size: 2, alpha: 0.45, off: Math.PI },
            { r: 45, speed: 0.013, size: 2.5, alpha: 0.75, off: Math.PI / 3 },
            { r: 45, speed: 0.013, size: 1.5, alpha: 0.35, off: Math.PI * 1.5 },
        ];
        const draw = () => {
            ctx.clearRect(0, 0, W, H);
            [36, 45].forEach((r, i) => {
                ctx.beginPath();
                ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(96,165,250,${i === 0 ? 0.2 : 0.12})`;
                ctx.lineWidth = 1;
                ctx.stroke();
            });
            dots.forEach(d => {
                const a = t * d.speed + d.off;
                const x = W / 2 + Math.cos(a) * d.r;
                const y = H / 2 + Math.sin(a) * d.r;
                const grad = ctx.createRadialGradient(x, y, 0, x, y, d.size * 2);
                grad.addColorStop(0, `rgba(147,197,253,${d.alpha})`);
                grad.addColorStop(1, 'rgba(147,197,253,0)');
                ctx.beginPath();
                ctx.arc(x, y, d.size * 2, 0, Math.PI * 2);
                ctx.fillStyle = grad;
                ctx.fill();
                ctx.beginPath();
                ctx.arc(x, y, d.size, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(191,219,254,${d.alpha})`;
                ctx.fill();
            });
            t++;
            raf = requestAnimationFrame(draw);
        };
        draw();
        return () => cancelAnimationFrame(raf);
    }, []);
    return (
        <canvas
            ref={ref}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
        />
    );
};

const badges = [
    { icon: <FaBrain />, text: '99.9% Accuracy', color: '#2563eb' },
    { icon: <FaChartLine />, text: 'Real-time Detection', color: '#0ea5e9' },
    { icon: <FaBolt />, text: 'Sub-second Analysis', color: '#6366f1' },
];

const Header = () => (
    <motion.header
        className="hd-root"
        initial={{ opacity: 0, y: -32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
    >
        <div className="hd-inner">
            {/* Icon */}
            <motion.div
                className="hd-icon-wrap"
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 220, damping: 18 }}
            >
                <OrbitalCanvas />
                <motion.div
                    className="hd-icon-core"
                    animate={{
                        boxShadow: [
                            '0 0 0 0px rgba(37,99,235,0.5)',
                            '0 0 0 20px rgba(37,99,235,0)',
                        ]
                    }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
                >
                    <FaShieldAlt />
                </motion.div>
            </motion.div>

            {/* Text */}
            <div className="hd-text">
                <motion.h1
                    className="hd-title"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2, duration: 0.65 }}
                >
                    Hallucination<span className="hd-accent"> Detection</span>
                </motion.h1>
                <motion.p
                    className="hd-subtitle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.32 }}
                >
                    Advanced LLM Response Validation with RAG Architecture
                </motion.p>
            </div>
        </div>

        {/* Badges */}
        <motion.div
            className="hd-badges"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.42 }}
        >
            {badges.map((b, i) => (
                <motion.span
                    key={i}
                    className="hd-badge"
                    style={{ '--badge-color': b.color }}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.48 + i * 0.09, type: 'spring', stiffness: 260 }}
                    whileHover={{ scale: 1.07, y: -3 }}
                >
                    <span className="hd-badge-icon">{b.icon}</span>
                    {b.text}
                </motion.span>
            ))}
        </motion.div>
    </motion.header>
);

export default Header;