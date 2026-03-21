'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { useEffect, useState } from 'react'

export default function Home() {
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
    }, [])

    return (
        <div style={{ background: '#080808', minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif', overflow: 'hidden' }}>

            {/* Animated circuit background */}
            <div style={{ position: 'fixed', inset: 0, zIndex: 0, opacity: 0.04 }}>
                <svg width="100%" height="100%" viewBox="0 0 1400 800">
                    <motion.path
                        d="M100,400 L200,200 L350,150 L500,200 L650,180 L800,120 L1000,200 L1150,350 L1200,500 L1100,600 L900,580 L700,600 L500,580 L300,600 L150,520 Z"
                        fill="none"
                        stroke="#E24B4A"
                        strokeWidth="3"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 4, ease: 'easeInOut' }}
                    />
                </svg>
            </div>

            {/* Hero */}
            {/* Hero */}
            <div style={{ position: 'relative', zIndex: 1, minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 80px' }}>

                {/* Video background */}
                <div style={{ position: 'absolute', inset: 0, zIndex: -1, overflow: 'hidden' }}>
                    <video
                        autoPlay
                        muted
                        loop
                        playsInline
                        style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            opacity: 0.6,
                            filter: 'brightness(0.7)',
                        }}
                    >
                        <source src="/videos/f1car.mp4" type="video/mp4" />
                    </video>
                    {/* Dark gradient overlay so text stays readable */}
                    <div style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'linear-gradient(to right, rgba(8,8,8,0.92) 30%, rgba(8,8,8,0.2) 100%)',
                    }} />
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.5 }}
                >
                    <div style={{ fontSize: '11px', color: '#E24B4A', letterSpacing: '4px', marginBottom: '20px' }}>
                        MOTORSPORT RACE INTELLIGENCE PLATFORM
                    </div>

                    <div style={{ fontSize: '72px', fontWeight: 500, lineHeight: 1.1, marginBottom: '24px', maxWidth: '800px' }}>
                        Understand
                        <br />
                        <span style={{ color: '#E24B4A' }}>why races</span>
                        <br />
                        unfold
                    </div>

                    <div style={{ fontSize: '16px', color: '#555', maxWidth: '480px', lineHeight: 1.8, marginBottom: '40px' }}>
                        PitWall translates raw F1 data into race intelligence. Strategy decisions, pace advantages, tire management — explained like a race engineer.
                    </div>

                    <div style={{ display: 'flex', gap: '12px' }}>
                        <Link href="/race/1" style={{ textDecoration: 'none' }}>
                            <motion.div
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                style={{
                                    background: '#E24B4A',
                                    color: '#fff',
                                    padding: '14px 28px',
                                    borderRadius: '6px',
                                    fontSize: '13px',
                                    fontWeight: 500,
                                    cursor: 'pointer',
                                    letterSpacing: '1px',
                                }}
                            >
                                EXPLORE BAHRAIN 2024
                            </motion.div>
                        </Link>
                        <Link href="/season" style={{ textDecoration: 'none' }}>
                            <motion.div
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                style={{
                                    background: 'transparent',
                                    color: '#888',
                                    padding: '14px 28px',
                                    borderRadius: '6px',
                                    fontSize: '13px',
                                    cursor: 'pointer',
                                    border: '0.5px solid #333',
                                    letterSpacing: '1px',
                                }}
                            >
                                2024 SEASON
                            </motion.div>
                        </Link>
                    </div>
                </motion.div>

                {/* Scroll indicator */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 2 }}
                    style={{ position: 'absolute', bottom: '40px', left: '80px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <div style={{ width: '1px', height: '40px', background: '#E24B4A', opacity: 0.5 }} />
                    <span style={{ fontSize: '10px', color: '#555', letterSpacing: '2px' }}>SCROLL TO EXPLORE</span>
                </motion.div>
            </div>

            {/* Features section */}
            <div style={{ position: 'relative', zIndex: 1, padding: '80px', borderTop: '0.5px solid #1a1a1a' }}>
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    viewport={{ once: true }}
                    style={{ fontSize: '10px', color: '#555', letterSpacing: '3px', marginBottom: '48px' }}
                >
                    PLATFORM FEATURES
                </motion.div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1px', background: '#1a1a1a' }}>
                    {[
                        {
                            number: '01',
                            title: 'Race Intelligence',
                            desc: 'Understand why a driver won. Sector pace, tire management, strategy — all explained automatically.',
                        },
                        {
                            number: '02',
                            title: 'Strategy Simulator',
                            desc: 'See tire stints, undercut windows, and pit stop timing visualized for every driver.',
                        },
                        {
                            number: '03',
                            title: 'Driver Battle',
                            desc: 'Head to head comparison with lap delta, sector breakdown, and consistency scores.',
                        },
                        {
                            number: '04',
                            title: 'Circuit Replay',
                            desc: 'Watch drivers move around the circuit lap by lap using real telemetry position data.',
                        },
                        {
                            number: '05',
                            title: 'Sector Analysis',
                            desc: 'Purple sector breakdowns showing exactly where time was gained or lost on track.',
                        },
                        {
                            number: '06',
                            title: 'PitWall AI',
                            desc: 'Ask any question about a race. Powered by Llama 3 with real race data as context.',
                        },
                    ].map((feature, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: i * 0.1 }}
                            viewport={{ once: true }}
                            style={{
                                background: '#080808',
                                padding: '40px',
                                cursor: 'pointer',
                            }}
                        >
                            <div style={{ fontSize: '11px', color: '#E24B4A', letterSpacing: '2px', marginBottom: '16px' }}>
                                {feature.number}
                            </div>
                            <div style={{ fontSize: '18px', fontWeight: 500, marginBottom: '12px' }}>{feature.title}</div>
                            <div style={{ fontSize: '13px', color: '#555', lineHeight: '1.8' }}>{feature.desc}</div>
                        </motion.div>
                    ))}
                </div>
            </div>

            {/* Stats bar */}
            <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ duration: 0.8 }}
                viewport={{ once: true }}
                style={{
                    position: 'relative',
                    zIndex: 1,
                    borderTop: '0.5px solid #1a1a1a',
                    padding: '48px 80px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '32px',
                }}
            >
                {[
                    { value: '1,129', label: 'Laps analyzed' },
                    { value: '20', label: 'Drivers tracked' },
                    { value: '57', label: 'Race laps' },
                    { value: '3', label: 'Sectors per lap' },
                ].map((stat, i) => (
                    <div key={i}>
                        <div style={{ fontSize: '36px', fontWeight: 500, color: '#E24B4A', fontFamily: 'monospace' }}>{stat.value}</div>
                        <div style={{ fontSize: '12px', color: '#555', marginTop: '6px', letterSpacing: '1px' }}>{stat.label}</div>
                    </div>
                ))}
            </motion.div>

            {/* CTA */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                viewport={{ once: true }}
                style={{
                    position: 'relative',
                    zIndex: 1,
                    borderTop: '0.5px solid #1a1a1a',
                    padding: '80px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: '24px',
                }}
            >
                <div style={{ fontSize: '10px', color: '#E24B4A', letterSpacing: '4px' }}>START EXPLORING</div>
                <div style={{ fontSize: '48px', fontWeight: 500, maxWidth: '600px', lineHeight: 1.2 }}>
                    The race starts with the data
                </div>
                <div style={{ fontSize: '14px', color: '#555', maxWidth: '400px', lineHeight: 1.8 }}>
                    Dive into Bahrain 2024 and see exactly how Verstappen dominated from lights out to chequered flag.
                </div>
                <Link href="/race/1" style={{ textDecoration: 'none' }}>
                    <motion.div
                        whileHover={{ scale: 1.02 }}
                        style={{
                            background: '#E24B4A',
                            color: '#fff',
                            padding: '16px 40px',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: 500,
                            letterSpacing: '2px',
                            cursor: 'pointer',
                        }}
                    >
                        OPEN RACE ANALYSIS
                    </motion.div>
                </Link>
            </motion.div>

        </div>
    )
}