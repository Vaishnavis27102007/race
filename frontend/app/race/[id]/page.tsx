'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import F1Loader from '@/components/f1loader'
import RaceChat from '@/components/RaceChat'

const TEAM_COLORS: Record<string, string> = {
    VER: '#ef0911', PER: '#ef0911',
    HAM: '#27F4D2', RUS: '#27F4D2',
    LEC: '#E8002D', SAI: '#E8002D',
    NOR: '#FF8000', PIA: '#FF8000',
    ALO: '#358C75', STR: '#358C75',
    HUL: '#E8002D', MAG: '#B6BABD',
    BOT: '#B6BABD', ZHO: '#B6BABD',
    TSU: '#354B98', RIC: '#354B98',
    ALB: '#1868DB', SAR: '#1868DB',
    OCO: '#FF87BC', GAS: '#FF87BC',
}

const COMPOUND_COLORS: Record<string, { bg: string; text: string }> = {
    SOFT: { bg: '#E8002D', text: '#fff' },
    MEDIUM: { bg: '#FFF200', text: '#000' },
    HARD: { bg: '#FFFFFF', text: '#000' },
    INTERMEDIATE: { bg: '#39B54A', text: '#fff' },
    WET: { bg: '#0067FF', text: '#fff' },
}

export default function RacePage() {
    const params = useParams()
    const [laps, setLaps] = useState<any[]>([])
    const [drivers, setDrivers] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedDrivers, setSelectedDrivers] = useState<string[]>(['VER', 'HAM', 'LEC', 'NOR', 'SAI'])
    const [chartData, setChartData] = useState<any[]>([])

    useEffect(() => {
        const id = params.id
        Promise.all([
            fetch(`http://127.0.0.1:8000/api/races/${id}/laps`).then(r => r.json()),
            fetch(`http://127.0.0.1:8000/api/races/${id}/drivers`).then(r => r.json()),
        ]).then(([lapsData, driversData]) => {
            setLaps(lapsData)
            setDrivers(driversData)
            const lapMap: Record<number, any> = {}
            lapsData.forEach((lap: any) => {
                if (!lapMap[lap.lap_number]) lapMap[lap.lap_number] = { lap: lap.lap_number }
                if (lap.lap_time_ms) {
                    lapMap[lap.lap_number][lap.abbreviation] = parseFloat((lap.lap_time_ms / 1000).toFixed(3))
                }
            })
            setChartData(Object.values(lapMap).sort((a: any, b: any) => a.lap - b.lap))
            setLoading(false)
        })
    }, [params.id])

    const toggleDriver = (abbr: string) => {
        setSelectedDrivers(prev =>
            prev.includes(abbr) ? prev.filter(d => d !== abbr) : [...prev, abbr]
        )
    }

    const getTireStints = (driverAbbr: string) => {
        const driverLaps = laps.filter(l => l.abbreviation === driverAbbr && l.compound)
        const stints: { compound: string; start: number; end: number }[] = []
        let currentCompound = ''
        let stintStart = 1
        driverLaps.sort((a, b) => a.lap_number - b.lap_number).forEach((lap, i) => {
            if (lap.compound !== currentCompound) {
                if (currentCompound) stints.push({ compound: currentCompound, start: stintStart, end: lap.lap_number - 1 })
                currentCompound = lap.compound
                stintStart = lap.lap_number
            }
            if (i === driverLaps.length - 1) stints.push({ compound: currentCompound, start: stintStart, end: lap.lap_number })
        })
        return stints
    }

    const getSectorBest = (sector: 'sector1_ms' | 'sector2_ms' | 'sector3_ms') => {
        let best = { driver: '', time: Infinity }
        laps.forEach(lap => {
            if (lap[sector] && lap[sector] < best.time) best = { driver: lap.abbreviation, time: lap[sector] }
        })
        return best
    }

    if (loading) return <F1Loader text="LOADING RACE DATA" />

    const totalLaps = Math.max(...laps.map(l => l.lap_number))
    const s1 = getSectorBest('sector1_ms')
    const s2 = getSectorBest('sector2_ms')
    const s3 = getSectorBest('sector3_ms')
    const topDrivers = ['VER', 'HAM', 'LEC', 'NOR', 'SAI'].filter(d =>
        drivers.some((dr: any) => dr.abbreviation === d)
    )

    return (
        <div style={{ background: '#080808', minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif' }}>

            {/* Hero */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1 }}
                style={{ position: 'relative', padding: '40px 32px 32px', borderBottom: '0.5px solid #1a1a1a', overflow: 'hidden' }}
            >
                <svg style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '400px', opacity: 0.04 }} viewBox="0 0 400 200">
                    <path d="M20,100 L50,50 L90,40 L130,55 L170,45 L210,30 L260,60 L300,100 L320,130 L290,145 L250,138 L210,128 L170,140 L130,135 L90,142 L55,130 Z" fill="none" stroke="#E24B4A" strokeWidth="4" />
                </svg>

                <motion.div initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3 }}>
                    <div style={{ fontSize: '10px', color: '#E24B4A', letterSpacing: '3px', marginBottom: '8px' }}>
                        ROUND 1 · BAHRAIN INTERNATIONAL CIRCUIT
                    </div>
                    <div style={{ fontSize: '32px', fontWeight: 500, marginBottom: '6px' }}>Bahrain Grand Prix</div>
                    <div style={{ fontSize: '13px', color: '#555' }}>2 March 2024 · Sakhir, Bahrain · {totalLaps} Laps</div>
                </motion.div>

                {/* Winner photo + info */}
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '24px', marginBottom: '24px' }}
                >
                    <img
                        src="https://media.formula1.com/d_driver_fallback_image.png/content/dam/fom-website/drivers/M/MAXVER01_Max_Verstappen/maxver01.png"
                        alt="Verstappen"
                        style={{ width: '72px', height: '72px', borderRadius: '50%', border: '2px solid #3671C6', objectFit: 'cover', background: '#111' }}
                        onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://placehold.co/72x72/111111/E24B4A?text=VER'
                        }}
                    />
                    <div>
                        <div style={{ fontSize: '10px', color: '#555', letterSpacing: '1px' }}>RACE WINNER</div>
                        <div style={{ fontSize: '22px', fontWeight: 500, marginTop: '4px' }}>Max Verstappen</div>
                        <div style={{ fontSize: '12px', color: '#3671C6', marginTop: '2px' }}>Red Bull Racing</div>
                    </div>
                </motion.div>

                {/* Stats row */}
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    style={{ display: 'flex', gap: '32px' }}
                >
                    {[
                        { label: 'FASTEST LAP', value: '1:32.608', sub: 'Lap 39 · VER', mono: true },
                        { label: 'TOTAL LAPS', value: String(totalLaps), sub: '5.412 km circuit', mono: false },
                        { label: 'WEATHER', value: '28°C', sub: 'Dry · Clear', mono: false },
                        { label: 'FASTEST S1', value: s1.time !== Infinity ? (s1.time / 1000).toFixed(3) + 's' : 'N/A', sub: s1.driver, mono: true },
                        { label: 'FASTEST S2', value: s2.time !== Infinity ? (s2.time / 1000).toFixed(3) + 's' : 'N/A', sub: s2.driver, mono: true },
                        { label: 'FASTEST S3', value: s3.time !== Infinity ? (s3.time / 1000).toFixed(3) + 's' : 'N/A', sub: s3.driver, mono: true },
                    ].map((stat, i) => (
                        <div key={i}>
                            <div style={{ fontSize: '10px', color: '#555', letterSpacing: '1px' }}>{stat.label}</div>
                            <div style={{ fontSize: '16px', fontWeight: 500, marginTop: '4px', fontFamily: stat.mono ? 'monospace' : 'sans-serif' }}>
                                {stat.value}
                            </div>
                            <div style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>{stat.sub}</div>
                        </div>
                    ))}
                </motion.div>
            </motion.div>

            {/* Race Intelligence */}
            <motion.div
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.7 }}
                style={{ padding: '24px 32px', borderBottom: '0.5px solid #1a1a1a' }}
            >
                <div style={{ fontSize: '10px', color: '#E24B4A', letterSpacing: '2px', marginBottom: '12px' }}>RACE INTELLIGENCE</div>
                <div style={{ background: '#0f0505', border: '0.5px solid #2a0a0a', borderLeft: '2px solid #E24B4A', padding: '16px 20px', borderRadius: '0 6px 6px 0', marginBottom: '16px' }}>
                    <div style={{ fontSize: '13px', color: '#aaa', lineHeight: '1.8' }}>
                        Verstappen dominated from pole, leveraging Red Bull's
                        <span style={{ color: '#fff' }}> superior Sector 2 pace </span>
                        through the high-speed corners. A textbook
                        <span style={{ color: '#fff' }}> undercut on Lap 21 </span>
                        sealed the race, with tire degradation
                        <span style={{ color: '#fff' }}> 22% lower </span>
                        than the field average.
                    </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                    {[
                        { label: 'CAR PACE', value: '+0.42s', sub: 'per lap vs field' },
                        { label: 'TIRE LIFE', value: '-22%', sub: 'less degradation' },
                        { label: 'STRATEGY GAIN', value: '+2.6s', sub: 'undercut lap 21' },
                        { label: 'CONSISTENCY', value: '96', sub: 'driver score' },
                    ].map((card, i) => (
                        <motion.div
                            key={i}
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: 0.8 + i * 0.1 }}
                            style={{ background: '#111', border: '0.5px solid #1e1e1e', borderRadius: '6px', padding: '14px' }}
                        >
                            <div style={{ fontSize: '10px', color: '#555', letterSpacing: '1px' }}>{card.label}</div>
                            <div style={{ fontSize: '22px', fontWeight: 500, color: '#E24B4A', margin: '6px 0 4px' }}>{card.value}</div>
                            <div style={{ fontSize: '11px', color: '#444' }}>{card.sub}</div>
                        </motion.div>
                    ))}
                </div>
            </motion.div>

            {/* PitWall AI Chatbot */}
            <motion.div
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.9 }}
            >
                <RaceChat raceContext={`
          Race: Bahrain Grand Prix 2024
          Winner: Max Verstappen (Red Bull)
          Total Laps: ${totalLaps}
          Key drivers: ${drivers.slice(0, 5).map((d: any) => d.abbreviation).join(', ')}
          Fastest sector 1: ${s1.driver} - ${s1.time !== Infinity ? (s1.time / 1000).toFixed(3) + 's' : 'N/A'}
          Fastest sector 2: ${s2.driver} - ${s2.time !== Infinity ? (s2.time / 1000).toFixed(3) + 's' : 'N/A'}
          Fastest sector 3: ${s3.driver} - ${s3.time !== Infinity ? (s3.time / 1000).toFixed(3) + 's' : 'N/A'}
        `} />
            </motion.div>

            {/* Lap Time Chart */}
            <motion.div
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1 }}
                style={{ padding: '24px 32px', borderBottom: '0.5px solid #1a1a1a' }}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px' }}>LAP TIME CHART</div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {drivers.slice(0, 10).map((d: any) => (
                            <button
                                key={d.abbreviation}
                                onClick={() => toggleDriver(d.abbreviation)}
                                style={{
                                    background: selectedDrivers.includes(d.abbreviation) ? (TEAM_COLORS[d.abbreviation] || '#555') : '#111',
                                    border: `0.5px solid ${TEAM_COLORS[d.abbreviation] || '#333'}`,
                                    color: selectedDrivers.includes(d.abbreviation) ? '#000' : '#555',
                                    padding: '3px 8px',
                                    borderRadius: '3px',
                                    fontSize: '10px',
                                    cursor: 'pointer',
                                    fontWeight: 500,
                                }}
                            >
                                {d.abbreviation}
                            </button>
                        ))}
                    </div>
                </div>
                <div style={{ height: '280px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                            <XAxis dataKey="lap" stroke="#333" tick={{ fill: '#555', fontSize: 11 }} label={{ value: 'Lap', position: 'insideBottom', fill: '#555', fontSize: 11 }} />
                            <YAxis stroke="#333" tick={{ fill: '#555', fontSize: 11 }} domain={['auto', 'auto']} tickFormatter={(v) => `${v}s`} />
                            <Tooltip
                                contentStyle={{ background: '#111', border: '0.5px solid #333', borderRadius: '6px', fontSize: '12px' }}
                                labelStyle={{ color: '#E24B4A' }}
                                itemStyle={{ color: '#fff' }}
                                formatter={(v: any) => [`${v}s`]}
                                labelFormatter={(l) => `Lap ${l}`}
                            />
                            {selectedDrivers.map(abbr => (
                                <Line
                                    key={abbr}
                                    type="monotone"
                                    dataKey={abbr}
                                    stroke={TEAM_COLORS[abbr] || '#555'}
                                    dot={false}
                                    strokeWidth={1.5}
                                    connectNulls={false}
                                />
                            ))}
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </motion.div>

            {/* Tire Strategy */}
            <motion.div
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1.1 }}
                style={{ padding: '24px 32px', borderBottom: '0.5px solid #1a1a1a' }}
            >
                <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px', marginBottom: '16px' }}>TIRE STRATEGY</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {topDrivers.map(abbr => {
                        const stints = getTireStints(abbr)
                        return (
                            <div key={abbr} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ fontSize: '11px', color: TEAM_COLORS[abbr] || '#888', width: '32px', fontWeight: 500 }}>{abbr}</div>
                                <div style={{ flex: 1, display: 'flex', gap: '2px', height: '24px' }}>
                                    {stints.map((stint, i) => {
                                        const width = ((stint.end - stint.start + 1) / totalLaps) * 100
                                        const compound = COMPOUND_COLORS[stint.compound] || { bg: '#333', text: '#fff' }
                                        return (
                                            <motion.div
                                                key={i}
                                                initial={{ scaleX: 0 }}
                                                animate={{ scaleX: 1 }}
                                                transition={{ delay: 1.2 + i * 0.1, duration: 0.5 }}
                                                style={{
                                                    width: `${width}%`,
                                                    background: compound.bg,
                                                    borderRadius: '2px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    paddingLeft: '6px',
                                                    fontSize: '9px',
                                                    color: compound.text,
                                                    fontWeight: 500,
                                                    transformOrigin: 'left',
                                                    overflow: 'hidden',
                                                    whiteSpace: 'nowrap',
                                                }}
                                            >
                                                {stint.compound[0]} · {stint.end - stint.start + 1}L
                                            </motion.div>
                                        )
                                    })}
                                </div>
                            </div>
                        )
                    })}
                </div>
                <div style={{ display: 'flex', gap: '16px', marginTop: '12px' }}>
                    {Object.entries(COMPOUND_COLORS).slice(0, 3).map(([compound, colors]) => (
                        <div key={compound} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <div style={{ width: '10px', height: '10px', background: colors.bg, borderRadius: '2px', border: compound === 'HARD' ? '0.5px solid #333' : 'none' }} />
                            <span style={{ fontSize: '10px', color: '#555' }}>{compound}</span>
                        </div>
                    ))}
                </div>
            </motion.div>

            {/* Sector Analysis */}
            <motion.div
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1.2 }}
                style={{ padding: '24px 32px', borderBottom: '0.5px solid #1a1a1a' }}
            >
                <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px', marginBottom: '16px' }}>SECTOR ANALYSIS · FASTEST</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                    {[
                        { label: 'SECTOR 1', data: s1 },
                        { label: 'SECTOR 2', data: s2 },
                        { label: 'SECTOR 3', data: s3 },
                    ].map((sector, i) => (
                        <motion.div
                            key={i}
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: 1.3 + i * 0.1 }}
                            style={{ background: '#0a0a14', border: '0.5px solid #9B59B6', borderRadius: '8px', padding: '16px', textAlign: 'center' }}
                        >
                            <div style={{ fontSize: '10px', color: '#9B59B6', letterSpacing: '1px', marginBottom: '8px' }}>{sector.label}</div>
                            <div style={{ fontSize: '20px', fontWeight: 500, fontFamily: 'monospace' }}>
                                {sector.data.time !== Infinity ? (sector.data.time / 1000).toFixed(3) + 's' : 'N/A'}
                            </div>
                            <div style={{ fontSize: '12px', color: TEAM_COLORS[sector.data.driver] || '#9B59B6', marginTop: '6px' }}>
                                {sector.data.driver}
                            </div>
                        </motion.div>
                    ))}
                </div>
            </motion.div>

            {/* Bottom Actions */}
            <motion.div
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1.4 }}
                style={{ padding: '24px 32px', display: 'flex', gap: '12px' }}
            >
                {[
                    { label: 'RACE REPLAY', sub: 'Watch lap by lap' },
                    { label: 'DRIVER BATTLE', sub: 'Compare two drivers' },
                ].map((action, i) => (
                    <div key={i} style={{ flex: 1, background: '#111', border: '0.5px solid #222', borderRadius: '8px', padding: '16px', cursor: 'pointer', textAlign: 'center' }}>
                        <div style={{ fontSize: '11px', color: '#555', letterSpacing: '1px' }}>{action.label}</div>
                        <div style={{ fontSize: '12px', color: '#E24B4A', marginTop: '6px' }}>{action.sub}</div>
                    </div>
                ))}
                <div style={{ flex: 1, background: '#0f0505', border: '0.5px solid #E24B4A', borderRadius: '8px', padding: '16px', cursor: 'pointer', textAlign: 'center' }}>
                    <div style={{ fontSize: '11px', color: '#E24B4A', letterSpacing: '1px' }}>PITWALL AI</div>
                    <div style={{ fontSize: '12px', color: '#E24B4A', marginTop: '6px' }}>Ask the race engineer</div>
                </div>
            </motion.div>

        </div>
    )
}