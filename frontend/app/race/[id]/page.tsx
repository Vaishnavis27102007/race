'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import F1Loader from '@/components/f1loader'
import RaceChat from '@/components/RaceChat'
import CircuitMap from '@/components/CircuitMap'


const TEAM_COLORS: Record<string, string> = {
    VER: '#f7163f', PER: '#f7163f',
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

const TABS = ['Overview', 'Lap Times', 'Strategy', 'Replay', 'AI Chat']

export default function RacePage() {
    const [analysis, setAnalysis] = useState<any>(null)
    const params = useParams()
    const [laps, setLaps] = useState<any[]>([])
    const [drivers, setDrivers] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState('Overview')
    const [selectedDrivers, setSelectedDrivers] = useState<string[]>(['VER', 'HAM', 'LEC', 'NOR', 'SAI'])
    const [chartData, setChartData] = useState<any[]>([])

    useEffect(() => {
        const id = params.id
        const controller = new AbortController()
        const timeoutId = window.setTimeout(() => controller.abort(), 12000)

        async function loadRace() {
            setLoading(true)
            setLoadError(null)
            try {
                const [lapsRes, driversRes, analysisRes] = await Promise.all([
                    fetch(`http://127.0.0.1:8000/api/races/${id}/laps`, { signal: controller.signal }),
                    fetch(`http://127.0.0.1:8000/api/races/${id}/drivers`, { signal: controller.signal }),
                    fetch(`http://127.0.0.1:8000/api/analysis/race/${id}`, { signal: controller.signal }),
                ])

                if (!lapsRes.ok || !driversRes.ok || !analysisRes.ok) {
                    throw new Error('Failed to load race data from API')
                }

                const [lapsData, driversData, analysisData] = await Promise.all([
                    lapsRes.json(),
                    driversRes.json(),
                    analysisRes.json(),
                ])

                setAnalysis(analysisData)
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
            } catch (error) {
                setLoadError(error instanceof Error ? error.message : 'Unable to load race data')
            } finally {
                window.clearTimeout(timeoutId)
                setLoading(false)
            }
        }

        loadRace()

        return () => {
            window.clearTimeout(timeoutId)
            controller.abort()
        }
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
    if (loadError) {
        return (
            <div style={{ background: '#080808', minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif', padding: '40px' }}>
                <div style={{ maxWidth: '720px', margin: '80px auto', background: '#0f0505', border: '0.5px solid #3a1515', borderRadius: '10px', padding: '20px' }}>
                    <div style={{ color: '#E24B4A', fontSize: '12px', letterSpacing: '2px', marginBottom: '10px' }}>LOAD ERROR</div>
                    <div style={{ color: '#ddd', fontSize: '14px', marginBottom: '12px' }}>
                        Could not fetch race data. Check backend server and refresh.
                    </div>
                    <div style={{ color: '#ffb0b0', fontSize: '12px', fontFamily: 'monospace', marginBottom: '16px' }}>{loadError}</div>
                    <button
                        onClick={() => window.location.reload()}
                        style={{ background: '#E24B4A', border: 'none', color: '#fff', padding: '10px 14px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}
                    >
                        Retry
                    </button>
                </div>
            </div>
        )
    }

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
                style={{ position: 'relative', padding: '32px 32px 24px', borderBottom: '0.5px solid #1a1a1a', overflow: 'hidden' }}
            >
                <svg style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '400px', opacity: 0.04 }} viewBox="0 0 400 200">
                    <path d="M20,100 L50,50 L90,40 L130,55 L170,45 L210,30 L260,60 L300,100 L320,130 L290,145 L250,138 L210,128 L170,140 L130,135 L90,142 L55,130 Z" fill="none" stroke="#E24B4A" strokeWidth="4" />
                </svg>

                <div style={{ fontSize: '10px', color: '#E24B4A', letterSpacing: '3px', marginBottom: '8px' }}>
                    ROUND 1 · BAHRAIN INTERNATIONAL CIRCUIT
                </div>
                <div style={{ fontSize: '28px', fontWeight: 500, marginBottom: '6px' }}>Bahrain Grand Prix</div>
                <div style={{ fontSize: '13px', color: '#555', marginBottom: '20px' }}>2 March 2024 · Sakhir, Bahrain · {totalLaps} Laps</div>

                <Link
                    href={`/race/${params.id}/simulator`}
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        border: '0.5px solid #E24B4A',
                        color: '#fff',
                        textDecoration: 'none',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        letterSpacing: '1px',
                        marginBottom: '20px',
                        background: 'rgba(226,75,74,0.12)',
                    }}
                >
                    OPEN VIRTUAL PIT WALL
                </Link>

                {/* Winner + stats */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <img
                            src="https://media.formula1.com/d_driver_fallback_image.png/content/dam/fom-website/drivers/M/MAXVER01_Max_Verstappen/maxver01.png"
                            alt="VER"
                            style={{ width: '60px', height: '60px', borderRadius: '50%', border: '2px solid #3671C6', objectFit: 'cover', background: '#111' }}
                            onError={(e) => { (e.target as HTMLImageElement).src = 'https://placehold.co/60x60/111111/3671C6?text=VER' }}
                        />
                        <div>
                            <div style={{ fontSize: '10px', color: '#555', letterSpacing: '1px' }}>RACE WINNER</div>
                            <div style={{ fontSize: '18px', fontWeight: 500, marginTop: '2px' }}>Max Verstappen</div>
                            <div style={{ fontSize: '11px', color: '#3671C6', marginTop: '2px' }}>Red Bull Racing</div>
                        </div>
                    </div>

                    <div style={{ width: '0.5px', height: '50px', background: '#1e1e1e' }} />

                    {[
                        { label: 'FASTEST LAP', value: '1:32.608', mono: true },
                        { label: 'TOTAL LAPS', value: String(totalLaps), mono: false },
                        { label: 'WEATHER', value: '28°C Dry', mono: false },
                    ].map((stat, i) => (
                        <div key={i}>
                            <div style={{ fontSize: '10px', color: '#555', letterSpacing: '1px' }}>{stat.label}</div>
                            <div style={{ fontSize: '16px', fontWeight: 500, marginTop: '4px', fontFamily: stat.mono ? 'monospace' : 'sans-serif' }}>
                                {stat.value}
                            </div>
                        </div>
                    ))}
                </div>
            </motion.div>

            {/* Tabs */}
            <div style={{ borderBottom: '0.5px solid #1a1a1a', padding: '0 32px', display: 'flex', gap: '4px', overflowX: 'auto' }}>
                {TABS.map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            borderBottom: activeTab === tab ? '2px solid #E24B4A' : '2px solid transparent',
                            color: activeTab === tab ? '#fff' : '#555',
                            padding: '14px 20px',
                            fontSize: '12px',
                            cursor: 'pointer',
                            letterSpacing: '1px',
                            whiteSpace: 'nowrap',
                            transition: 'all 0.2s',
                        }}
                    >
                        {tab.toUpperCase()}
                    </button>
                ))}
            </div>

            {/* Tab content */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                >
                    {activeTab === 'Overview' && (
                        <div style={{ padding: '24px 32px' }}>
                            {/* Race Intelligence */}

                            <div style={{ fontSize: '10px', color: '#E24B4A', letterSpacing: '2px', marginBottom: '12px' }}>RACE INTELLIGENCE</div>
                            <div style={{ background: '#0f0505', border: '0.5px solid #2a0a0a', borderLeft: '2px solid #E24B4A', padding: '16px 20px', borderRadius: '0 6px 6px 0', marginBottom: '20px' }}>
                                <div style={{ fontSize: '13px', color: '#aaa', lineHeight: '1.8' }}>
                                    {analysis?.winner} dominated with a
                                    <span style={{ color: '#fff' }}> +{analysis?.pace_advantage_s}s/lap pace advantage </span>
                                    over the field average. Fastest in
                                    <span style={{ color: '#fff' }}> {Object.entries(analysis?.sector_winners || {}).filter(([, v]: any) => v.driver === analysis?.winner).map(([s]) => s).join(', ')} </span>
                                    with
                                    <span style={{ color: '#fff' }}> {analysis?.deg_advantage_pct}% lower tire degradation </span>
                                    than the field.
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '24px' }}>
                                {analysis?.key_factors?.map((factor: any, i: number) => (
                                    <div key={i} style={{ background: '#111', border: '0.5px solid #1e1e1e', borderRadius: '6px', padding: '14px' }}>
                                        <div style={{ fontSize: '10px', color: '#555', letterSpacing: '1px' }}>{factor.factor.toUpperCase()}</div>
                                        <div style={{ fontSize: '22px', fontWeight: 500, color: '#E24B4A', margin: '6px 0 4px' }}>{factor.value}</div>
                                        <div style={{ fontSize: '11px', color: '#444' }}>{factor.detail}</div>
                                    </div>
                                ))}
                            </div>

                            {/* Sector Analysis */}
                            <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px', marginBottom: '12px' }}>SECTOR ANALYSIS · FASTEST</div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                                {[
                                    { label: 'SECTOR 1', data: s1 },
                                    { label: 'SECTOR 2', data: s2 },
                                    { label: 'SECTOR 3', data: s3 },
                                ].map((sector, i) => (
                                    <div key={i} style={{ background: '#0a0a14', border: '0.5px solid #9B59B6', borderRadius: '8px', padding: '16px', textAlign: 'center' }}>
                                        <div style={{ fontSize: '10px', color: '#9B59B6', letterSpacing: '1px', marginBottom: '8px' }}>{sector.label}</div>
                                        <div style={{ fontSize: '20px', fontWeight: 500, fontFamily: 'monospace' }}>
                                            {sector.data.time !== Infinity ? (sector.data.time / 1000).toFixed(3) + 's' : 'N/A'}
                                        </div>
                                        <div style={{ fontSize: '12px', color: TEAM_COLORS[sector.data.driver] || '#9B59B6', marginTop: '6px' }}>
                                            {sector.data.driver}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    {/* LAP TIMES TAB */}
                    {activeTab === 'Lap Times' && (
                        <div style={{ padding: '24px 32px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px' }}>LAP TIME CHART</div>
                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                    {drivers.slice(0, 12).map((d: any) => (
                                        <button
                                            key={d.abbreviation}
                                            onClick={() => toggleDriver(d.abbreviation)}
                                            style={{
                                                background: selectedDrivers.includes(d.abbreviation) ? (TEAM_COLORS[d.abbreviation] || '#555') : '#111',
                                                border: `0.5px solid ${TEAM_COLORS[d.abbreviation] || '#333'}`,
                                                color: selectedDrivers.includes(d.abbreviation) ? '#000' : '#555',
                                                padding: '3px 8px', borderRadius: '3px', fontSize: '10px',
                                                cursor: 'pointer', fontWeight: 500,
                                            }}
                                        >
                                            {d.abbreviation}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div style={{ height: '400px' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={chartData}>
                                        <XAxis dataKey="lap" stroke="#333" tick={{ fill: '#555', fontSize: 11 }} label={{ value: 'Lap', position: 'insideBottom', fill: '#555', fontSize: 11 }} />
                                        <YAxis stroke="#333" tick={{ fill: '#555', fontSize: 11 }} domain={['auto', 'auto']} tickFormatter={(v) => `${v}s`} />
                                        <Tooltip
                                            contentStyle={{ background: '#111', border: '0.5px solid #333', borderRadius: '6px', fontSize: '12px' }}
                                            labelStyle={{ color: '#E24B4A' }}
                                            formatter={(v: any) => [`${v}s`]}
                                            labelFormatter={(l) => `Lap ${l}`}
                                        />
                                        {selectedDrivers.map(abbr => (
                                            <Line key={abbr} type="monotone" dataKey={abbr} stroke={TEAM_COLORS[abbr] || '#555'} dot={false} strokeWidth={1.5} connectNulls={false} />
                                        ))}
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                    {/* STRATEGY TAB */}
                    {activeTab === 'Strategy' && (
                        <div style={{ padding: '24px 32px' }}>
                            <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px', marginBottom: '20px' }}>TIRE STRATEGY · ALL DRIVERS</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {topDrivers.map(abbr => {
                                    const stints = getTireStints(abbr)
                                    return (
                                        <div key={abbr} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{ fontSize: '11px', color: TEAM_COLORS[abbr] || '#888', width: '32px', fontWeight: 500 }}>{abbr}</div>
                                            <div style={{ flex: 1, display: 'flex', gap: '2px', height: '28px' }}>
                                                {stints.map((stint, i) => {
                                                    const width = ((stint.end - stint.start + 1) / totalLaps) * 100
                                                    const compound = COMPOUND_COLORS[stint.compound] || { bg: '#333', text: '#fff' }
                                                    return (
                                                        <motion.div
                                                            key={i}
                                                            initial={{ scaleX: 0 }}
                                                            animate={{ scaleX: 1 }}
                                                            transition={{ delay: i * 0.1, duration: 0.5 }}
                                                            style={{
                                                                width: `${width}%`,
                                                                background: compound.bg,
                                                                borderRadius: '2px',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                paddingLeft: '8px',
                                                                fontSize: '10px',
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
                            <div style={{ display: 'flex', gap: '16px', marginTop: '16px' }}>
                                {Object.entries(COMPOUND_COLORS).slice(0, 3).map(([compound, colors]) => (
                                    <div key={compound} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <div style={{ width: '10px', height: '10px', background: colors.bg, borderRadius: '2px', border: compound === 'HARD' ? '0.5px solid #333' : 'none' }} />
                                        <span style={{ fontSize: '10px', color: '#555' }}>{compound}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* REPLAY TAB */}
                    {activeTab === 'Replay' && (
                        <div style={{ padding: '24px 32px' }}>
                            <CircuitMap raceId={Number(params.id)} />
                        </div>
                    )}

                    {/* AI CHAT TAB */}
                    {activeTab === 'AI Chat' && (
                        <RaceChat raceContext={`
              Race: Bahrain Grand Prix 2024
              Winner: Max Verstappen (Red Bull)
              Total Laps: ${totalLaps}
              Drivers: ${drivers.slice(0, 5).map((d: any) => d.abbreviation).join(', ')}
              Fastest S1: ${s1.driver} - ${s1.time !== Infinity ? (s1.time / 1000).toFixed(3) + 's' : 'N/A'}
              Fastest S2: ${s2.driver} - ${s2.time !== Infinity ? (s2.time / 1000).toFixed(3) + 's' : 'N/A'}
              Fastest S3: ${s3.driver} - ${s3.time !== Infinity ? (s3.time / 1000).toFixed(3) + 's' : 'N/A'}
            `} />
                    )}

                </motion.div>
            </AnimatePresence>

        </div >
    )
}