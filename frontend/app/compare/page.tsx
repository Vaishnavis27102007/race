'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
    LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
    RadarChart, Radar, PolarGrid, PolarAngleAxis, BarChart, Bar, Legend
} from 'recharts'
import DriverAvatar from '@/components/DriverAvatar'

const TEAM_COLORS: Record<string, string> = {
    VER: '#e11313', PER: '#e11313',
    HAM: '#27F4D2', RUS: '#27F4D2',
    LEC: '#E8002D', SAI: '#E8002D',
    NOR: '#FF8000', PIA: '#FF8000',
    ALO: '#358C75', STR: '#358C75',
    MAG: '#B6BABD', HUL: '#B6BABD',
    BOT: '#52E252', ZHO: '#52E252',
    TSU: '#354B98', RIC: '#354B98',
    ALB: '#1868DB', SAR: '#1868DB',
    OCO: '#FF87BC', GAS: '#FF87BC',
}

const TEAM_NAMES: Record<string, string> = {
    VER: 'Red Bull', PER: 'Red Bull',
    HAM: 'Mercedes', RUS: 'Mercedes',
    LEC: 'Ferrari', SAI: 'Ferrari',
    NOR: 'McLaren', PIA: 'McLaren',
    ALO: 'Aston Martin', STR: 'Aston Martin',
    MAG: 'Haas', HUL: 'Haas',
    BOT: 'Kick Sauber', ZHO: 'Kick Sauber',
    TSU: 'RB', RIC: 'RB',
    ALB: 'Williams', SAR: 'Williams',
    OCO: 'Alpine', GAS: 'Alpine',
}

const FULL_NAMES: Record<string, string> = {
    VER: 'Max Verstappen', PER: 'Sergio Perez',
    HAM: 'Lewis Hamilton', RUS: 'George Russell',
    LEC: 'Charles Leclerc', SAI: 'Carlos Sainz',
    NOR: 'Lando Norris', PIA: 'Oscar Piastri',
    ALO: 'Fernando Alonso', STR: 'Lance Stroll',
    MAG: 'Kevin Magnussen', HUL: 'Nico Hulkenberg',
    BOT: 'Valtteri Bottas', ZHO: 'Zhou Guanyu',
    TSU: 'Yuki Tsunoda', RIC: 'Daniel Ricciardo',
    ALB: 'Alexander Albon', SAR: 'Logan Sargeant',
    OCO: 'Esteban Ocon', GAS: 'Pierre Gasly',
}

const WIKI_TITLES: Record<string, string> = {
    VER: 'Max_Verstappen', PER: 'Sergio_Pérez',
    HAM: 'Lewis_Hamilton', RUS: 'George_Russell_(racing_driver)',
    LEC: 'Charles_Leclerc', SAI: 'Carlos_Sainz_Jr.',
    NOR: 'Lando_Norris', PIA: 'Oscar_Piastri',
    ALO: 'Fernando_Alonso', STR: 'Lance_Stroll',
    MAG: 'Kevin_Magnussen', HUL: 'Nico_Hülkenberg',
    BOT: 'Valtteri_Bottas', ZHO: 'Zhou_Guanyu',
    TSU: 'Yuki_Tsunoda', RIC: 'Daniel_Ricciardo',
    ALB: 'Alexander_Albon', SAR: 'Logan_Sargeant',
    OCO: 'Esteban_Ocon', GAS: 'Pierre_Gasly',
}

const TABS = ['Overview', 'Lap Delta', 'Sectors', 'Radar', 'Degradation']

async function fetchWikiPhoto(title: string): Promise<string | null> {
    try {
        const res = await fetch(
            `https://en.wikipedia.org/w/api.php?action=query&titles=${title}&prop=pageimages&format=json&pithumbsize=300&origin=*`
        )
        const data = await res.json()
        const pages = data.query.pages
        const page = Object.values(pages)[0] as any
        return page?.thumbnail?.source || null
    } catch {
        return null
    }
}

export default function ComparePage() {
    const [drivers, setDrivers] = useState<any[]>([])
    const [driver1, setDriver1] = useState('VER')
    const [driver2, setDriver2] = useState('HAM')
    const [laps, setLaps] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState('Overview')
    const [stats, setStats] = useState<any>({})
    const [lapDeltaData, setLapDeltaData] = useState<any[]>([])
    const [degradationData, setDegradationData] = useState<any[]>([])
    const [sectorData, setSectorData] = useState<any[]>([])
    const [radarData, setRadarData] = useState<any[]>([])
    const [driverPhotos, setDriverPhotos] = useState<Record<string, string>>({})

    useEffect(() => {
        Promise.all([
            fetch('http://127.0.0.1:8000/api/races/1/drivers').then(r => r.json()),
            fetch('http://127.0.0.1:8000/api/races/1/laps').then(r => r.json()),
        ]).then(([driversData, lapsData]) => {
            setDrivers(driversData)
            setLaps(lapsData)
            setLoading(false)
        })
    }, [])

    useEffect(() => {
        const fetchPhotos = async () => {
            const photos: Record<string, string> = {}
            await Promise.all([driver1, driver2].map(async (abbr) => {
                const title = WIKI_TITLES[abbr]
                if (title) {
                    const photo = await fetchWikiPhoto(title)
                    if (photo) photos[abbr] = photo
                }
            }))
            setDriverPhotos(photos)
        }
        fetchPhotos()
    }, [driver1, driver2])

    useEffect(() => {
        if (laps.length === 0) return

        const d1Laps = laps.filter(l => l.abbreviation === driver1 && l.lap_time_ms)
        const d2Laps = laps.filter(l => l.abbreviation === driver2 && l.lap_time_ms)

        const avg = (arr: any[], key: string) => arr.length ? arr.reduce((s, l) => s + l[key], 0) / arr.length : 0
        const best = (arr: any[], key: string) => arr.length ? Math.min(...arr.map(l => l[key])) : 0
        const variance = (arr: any[], key: string) => {
            const a = avg(arr, key)
            return arr.length ? Math.sqrt(arr.reduce((s, l) => s + Math.pow(l[key] - a, 2), 0) / arr.length) : 0
        }

        const d1S1 = laps.filter(l => l.abbreviation === driver1 && l.sector1_ms)
        const d2S1 = laps.filter(l => l.abbreviation === driver2 && l.sector1_ms)
        const d1S2 = laps.filter(l => l.abbreviation === driver1 && l.sector2_ms)
        const d2S2 = laps.filter(l => l.abbreviation === driver2 && l.sector2_ms)
        const d1S3 = laps.filter(l => l.abbreviation === driver1 && l.sector3_ms)
        const d2S3 = laps.filter(l => l.abbreviation === driver2 && l.sector3_ms)

        const d1AvgLap = avg(d1Laps, 'lap_time_ms')
        const d2AvgLap = avg(d2Laps, 'lap_time_ms')
        const d1Consistency = Math.max(0, 100 - variance(d1Laps, 'lap_time_ms') / 1000 * 8)
        const d2Consistency = Math.max(0, 100 - variance(d2Laps, 'lap_time_ms') / 1000 * 8)
        const d1BestLap = best(d1Laps, 'lap_time_ms')
        const d2BestLap = best(d2Laps, 'lap_time_ms')

        setStats({
            d1: {
                avgLap: (d1AvgLap / 1000).toFixed(3),
                bestLap: (d1BestLap / 1000).toFixed(3),
                consistency: d1Consistency.toFixed(1),
                s1Best: d1S1.length ? (best(d1S1, 'sector1_ms') / 1000).toFixed(3) : 'N/A',
                s2Best: d1S2.length ? (best(d1S2, 'sector2_ms') / 1000).toFixed(3) : 'N/A',
                s3Best: d1S3.length ? (best(d1S3, 'sector3_ms') / 1000).toFixed(3) : 'N/A',
                s1Avg: d1S1.length ? (avg(d1S1, 'sector1_ms') / 1000).toFixed(3) : 'N/A',
                s2Avg: d1S2.length ? (avg(d1S2, 'sector2_ms') / 1000).toFixed(3) : 'N/A',
                s3Avg: d1S3.length ? (avg(d1S3, 'sector3_ms') / 1000).toFixed(3) : 'N/A',
            },
            d2: {
                avgLap: (d2AvgLap / 1000).toFixed(3),
                bestLap: (d2BestLap / 1000).toFixed(3),
                consistency: d2Consistency.toFixed(1),
                s1Best: d2S1.length ? (best(d2S1, 'sector1_ms') / 1000).toFixed(3) : 'N/A',
                s2Best: d2S2.length ? (best(d2S2, 'sector2_ms') / 1000).toFixed(3) : 'N/A',
                s3Best: d2S3.length ? (best(d2S3, 'sector3_ms') / 1000).toFixed(3) : 'N/A',
                s1Avg: d2S1.length ? (avg(d2S1, 'sector1_ms') / 1000).toFixed(3) : 'N/A',
                s2Avg: d2S2.length ? (avg(d2S2, 'sector2_ms') / 1000).toFixed(3) : 'N/A',
                s3Avg: d2S3.length ? (avg(d2S3, 'sector3_ms') / 1000).toFixed(3) : 'N/A',
            }
        })

        const lapMap: Record<number, any> = {}
        d1Laps.forEach(lap => { lapMap[lap.lap_number] = { lap: lap.lap_number, [driver1]: lap.lap_time_ms / 1000 } })
        d2Laps.forEach(lap => { if (lapMap[lap.lap_number]) lapMap[lap.lap_number][driver2] = lap.lap_time_ms / 1000 })
        const deltaData = Object.values(lapMap)
            .filter((l: any) => l[driver1] && l[driver2])
            .sort((a: any, b: any) => a.lap - b.lap)
            .map((l: any) => ({ ...l, delta: parseFloat((l[driver1] - l[driver2]).toFixed(3)) }))
        setLapDeltaData(deltaData)

        const degradation: any[] = []
        for (let i = 0; i < 57; i += 5) {
            const d1Stint = d1Laps.filter(l => l.lap_number > i && l.lap_number <= i + 5)
            const d2Stint = d2Laps.filter(l => l.lap_number > i && l.lap_number <= i + 5)
            if (d1Stint.length && d2Stint.length) {
                degradation.push({
                    lap: `L${i + 1}-${i + 5}`,
                    [driver1]: parseFloat((avg(d1Stint, 'lap_time_ms') / 1000).toFixed(3)),
                    [driver2]: parseFloat((avg(d2Stint, 'lap_time_ms') / 1000).toFixed(3)),
                })
            }
        }
        setDegradationData(degradation)

        setSectorData([
            { sector: 'S1 Best', [driver1]: d1S1.length ? best(d1S1, 'sector1_ms') / 1000 : 0, [driver2]: d2S1.length ? best(d2S1, 'sector1_ms') / 1000 : 0 },
            { sector: 'S1 Avg', [driver1]: d1S1.length ? avg(d1S1, 'sector1_ms') / 1000 : 0, [driver2]: d2S1.length ? avg(d2S1, 'sector1_ms') / 1000 : 0 },
            { sector: 'S2 Best', [driver1]: d1S2.length ? best(d1S2, 'sector2_ms') / 1000 : 0, [driver2]: d2S2.length ? best(d2S2, 'sector2_ms') / 1000 : 0 },
            { sector: 'S2 Avg', [driver1]: d1S2.length ? avg(d1S2, 'sector2_ms') / 1000 : 0, [driver2]: d2S2.length ? avg(d2S2, 'sector2_ms') / 1000 : 0 },
            { sector: 'S3 Best', [driver1]: d1S3.length ? best(d1S3, 'sector3_ms') / 1000 : 0, [driver2]: d2S3.length ? best(d2S3, 'sector3_ms') / 1000 : 0 },
            { sector: 'S3 Avg', [driver1]: d1S3.length ? avg(d1S3, 'sector3_ms') / 1000 : 0, [driver2]: d2S3.length ? avg(d2S3, 'sector3_ms') / 1000 : 0 },
        ])

        const maxAvg = Math.max(d1AvgLap, d2AvgLap)
        setRadarData([
            { metric: 'Pace', [driver1]: Math.round((1 - (d1AvgLap - d1BestLap) / maxAvg) * 100), [driver2]: Math.round((1 - (d2AvgLap - d2BestLap) / maxAvg) * 100) },
            { metric: 'Consistency', [driver1]: Math.round(d1Consistency), [driver2]: Math.round(d2Consistency) },
            { metric: 'S1 Speed', [driver1]: d1S1.length ? Math.round(100 - (avg(d1S1, 'sector1_ms') / 1000) * 3) : 50, [driver2]: d2S1.length ? Math.round(100 - (avg(d2S1, 'sector1_ms') / 1000) * 3) : 50 },
            { metric: 'S2 Speed', [driver1]: d1S2.length ? Math.round(100 - (avg(d1S2, 'sector2_ms') / 1000) * 2.5) : 50, [driver2]: d2S2.length ? Math.round(100 - (avg(d2S2, 'sector2_ms') / 1000) * 2.5) : 50 },
            { metric: 'S3 Speed', [driver1]: d1S3.length ? Math.round(100 - (avg(d1S3, 'sector3_ms') / 1000) * 3) : 50, [driver2]: d2S3.length ? Math.round(100 - (avg(d2S3, 'sector3_ms') / 1000) * 3) : 50 },
            { metric: 'Best Lap', [driver1]: Math.round(100 - (d1BestLap / 1000 - 90) * 5), [driver2]: Math.round(100 - (d2BestLap / 1000 - 90) * 5) },
        ])

    }, [driver1, driver2, laps])

    const isBetter = (v1: string, v2: string, lower = true) => {
        const a = parseFloat(v1), b = parseFloat(v2)
        return lower ? (a < b ? 'driver1' : a > b ? 'driver2' : 'equal') : (a > b ? 'driver1' : a < b ? 'driver2' : 'equal')
    }

    if (loading) return (
        <div style={{ background: '#080808', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#555', fontSize: '12px', letterSpacing: '2px' }}>
            LOADING...
        </div>
    )

    const c1 = TEAM_COLORS[driver1] || '#E24B4A'
    const c2 = TEAM_COLORS[driver2] || '#888'

    return (
        <div style={{ background: '#080808', minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif' }}>

            <div style={{ padding: '32px 32px 24px', borderBottom: '0.5px solid #1a1a1a' }}>
                <div style={{ fontSize: '10px', color: '#E24B4A', letterSpacing: '3px', marginBottom: '8px' }}>DRIVER BATTLE</div>
                <div style={{ fontSize: '28px', fontWeight: 500, marginBottom: '6px' }}>Head to Head</div>
                <div style={{ fontSize: '13px', color: '#555' }}>Bahrain Grand Prix 2024</div>
            </div>

            <div style={{ padding: '24px 32px', borderBottom: '0.5px solid #1a1a1a' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '24px', alignItems: 'center' }}>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key={driver1}
                            initial={{ x: -40, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -40, opacity: 0 }}
                            style={{ background: '#111', border: `1.5px solid ${c1}`, borderRadius: '12px', padding: '20px', textAlign: 'center' }}
                        >
                            <div style={{ width: '90px', height: '90px', borderRadius: '50%', overflow: 'hidden', border: `2px solid ${c1}`, background: '#1a1a1a', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {driverPhotos[driver1] ? (
                                    <img src={driverPhotos[driver1]} alt={driver1} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                    <DriverAvatar abbreviation={driver1} size={90} />
                                )}
                            </div>
                            <div style={{ fontSize: '16px', fontWeight: 500, marginTop: '10px' }}>{FULL_NAMES[driver1] || driver1}</div>
                            <div style={{ fontSize: '12px', color: c1, marginBottom: '12px' }}>{TEAM_NAMES[driver1]}</div>
                            <select value={driver1} onChange={e => setDriver1(e.target.value)}
                                style={{ background: '#0a0a0a', border: '0.5px solid #333', color: '#fff', padding: '8px 12px', borderRadius: '4px', fontSize: '12px', width: '100%', cursor: 'pointer' }}>
                                {drivers.map((d: any) => <option key={d.abbreviation} value={d.abbreviation}>{d.abbreviation}</option>)}
                            </select>
                        </motion.div>
                    </AnimatePresence>

                    <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '28px', fontWeight: 500, color: '#333' }}>VS</div>
                        <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px', marginTop: '4px' }}>BAHRAIN 2024</div>
                    </div>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key={driver2}
                            initial={{ x: 40, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: 40, opacity: 0 }}
                            style={{ background: '#111', border: `1.5px solid ${c2}`, borderRadius: '12px', padding: '20px', textAlign: 'center' }}
                        >
                            <div style={{ width: '90px', height: '90px', borderRadius: '50%', overflow: 'hidden', border: `2px solid ${c2}`, background: '#1a1a1a', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {driverPhotos[driver2] ? (
                                    <img src={driverPhotos[driver2]} alt={driver2} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                    <DriverAvatar abbreviation={driver2} size={90} />
                                )}
                            </div>
                            <div style={{ fontSize: '16px', fontWeight: 500, marginTop: '10px' }}>{FULL_NAMES[driver2] || driver2}</div>
                            <div style={{ fontSize: '12px', color: c2, marginBottom: '12px' }}>{TEAM_NAMES[driver2]}</div>
                            <select value={driver2} onChange={e => setDriver2(e.target.value)}
                                style={{ background: '#0a0a0a', border: '0.5px solid #333', color: '#fff', padding: '8px 12px', borderRadius: '4px', fontSize: '12px', width: '100%', cursor: 'pointer' }}>
                                {drivers.map((d: any) => <option key={d.abbreviation} value={d.abbreviation}>{d.abbreviation}</option>)}
                            </select>
                        </motion.div>
                    </AnimatePresence>

                </div>
            </div>

            <div style={{ borderBottom: '0.5px solid #1a1a1a', padding: '0 32px', display: 'flex', gap: '4px' }}>
                {TABS.map(tab => (
                    <button key={tab} onClick={() => setActiveTab(tab)} style={{
                        background: 'transparent', border: 'none',
                        borderBottom: activeTab === tab ? '2px solid #E24B4A' : '2px solid transparent',
                        color: activeTab === tab ? '#fff' : '#555',
                        padding: '14px 20px', fontSize: '12px', cursor: 'pointer',
                        letterSpacing: '1px', transition: 'all 0.2s',
                    }}>
                        {tab.toUpperCase()}
                    </button>
                ))}
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    style={{ padding: '24px 32px' }}
                >

                    {activeTab === 'Overview' && stats.d1 && stats.d2 && (
                        <div>
                            <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px', marginBottom: '16px' }}>PERFORMANCE COMPARISON</div>
                            {[
                                { label: 'Average Lap', d1: stats.d1.avgLap, d2: stats.d2.avgLap, unit: 's', lower: true },
                                { label: 'Best Lap', d1: stats.d1.bestLap, d2: stats.d2.bestLap, unit: 's', lower: true },
                                { label: 'Consistency', d1: stats.d1.consistency, d2: stats.d2.consistency, unit: '/100', lower: false },
                                { label: 'Best S1', d1: stats.d1.s1Best, d2: stats.d2.s1Best, unit: 's', lower: true },
                                { label: 'Best S2', d1: stats.d1.s2Best, d2: stats.d2.s2Best, unit: 's', lower: true },
                                { label: 'Best S3', d1: stats.d1.s3Best, d2: stats.d2.s3Best, unit: 's', lower: true },
                                { label: 'Avg S1', d1: stats.d1.s1Avg, d2: stats.d2.s1Avg, unit: 's', lower: true },
                                { label: 'Avg S2', d1: stats.d1.s2Avg, d2: stats.d2.s2Avg, unit: 's', lower: true },
                                { label: 'Avg S3', d1: stats.d1.s3Avg, d2: stats.d2.s3Avg, unit: 's', lower: true },
                            ].map((stat, i) => {
                                const winner = isBetter(stat.d1, stat.d2, stat.lower)
                                return (
                                    <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 140px 1fr', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
                                        <div style={{ textAlign: 'right', fontSize: '14px', fontFamily: 'monospace', color: winner === 'driver1' ? c1 : '#555', fontWeight: winner === 'driver1' ? 500 : 400 }}>
                                            {stat.d1}{stat.unit}
                                        </div>
                                        <div style={{ textAlign: 'center', fontSize: '10px', color: '#444', letterSpacing: '1px' }}>{stat.label}</div>
                                        <div style={{ textAlign: 'left', fontSize: '14px', fontFamily: 'monospace', color: winner === 'driver2' ? c2 : '#555', fontWeight: winner === 'driver2' ? 500 : 400 }}>
                                            {stat.d2}{stat.unit}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}

                    {activeTab === 'Lap Delta' && (
                        <div>
                            <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px', marginBottom: '4px' }}>LAP TIME GAP · {driver1} vs {driver2}</div>
                            <div style={{ fontSize: '12px', color: '#444', marginBottom: '16px' }}>Positive = {driver1} slower · Negative = {driver1} faster</div>
                            <div style={{ height: '300px', marginBottom: '24px' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={lapDeltaData}>
                                        <XAxis dataKey="lap" stroke="#333" tick={{ fill: '#555', fontSize: 11 }} />
                                        <YAxis stroke="#333" tick={{ fill: '#555', fontSize: 11 }} tickFormatter={v => `${v}s`} />
                                        <Tooltip contentStyle={{ background: '#111', border: '0.5px solid #333', borderRadius: '6px', fontSize: '12px' }} labelFormatter={l => `Lap ${l}`} formatter={(v: any) => [`${v}s`, 'Delta']} />
                                        <Line type="monotone" dataKey="delta" stroke="#E24B4A" dot={false} strokeWidth={1.5} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                            <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px', marginBottom: '16px' }}>LAP TIMES · BOTH DRIVERS</div>
                            <div style={{ height: '300px' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={lapDeltaData}>
                                        <XAxis dataKey="lap" stroke="#333" tick={{ fill: '#555', fontSize: 11 }} />
                                        <YAxis stroke="#333" tick={{ fill: '#555', fontSize: 11 }} domain={['auto', 'auto']} tickFormatter={v => `${v}s`} />
                                        <Tooltip contentStyle={{ background: '#111', border: '0.5px solid #333', borderRadius: '6px', fontSize: '12px' }} labelFormatter={l => `Lap ${l}`} formatter={(v: any) => [`${v}s`]} />
                                        <Line type="monotone" dataKey={driver1} stroke={c1} dot={false} strokeWidth={1.5} />
                                        <Line type="monotone" dataKey={driver2} stroke={c2} dot={false} strokeWidth={1.5} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                    {activeTab === 'Sectors' && (
                        <div>
                            <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px', marginBottom: '16px' }}>SECTOR COMPARISON</div>
                            <div style={{ height: '360px' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={sectorData} layout="vertical">
                                        <XAxis type="number" stroke="#333" tick={{ fill: '#555', fontSize: 11 }} tickFormatter={v => `${v}s`} />
                                        <YAxis type="category" dataKey="sector" stroke="#333" tick={{ fill: '#888', fontSize: 11 }} width={60} />
                                        <Tooltip contentStyle={{ background: '#111', border: '0.5px solid #333', borderRadius: '6px', fontSize: '12px' }} formatter={(v: any) => [`${parseFloat(v).toFixed(3)}s`]} />
                                        <Bar dataKey={driver1} fill={c1} radius={[0, 2, 2, 0]} />
                                        <Bar dataKey={driver2} fill={c2} radius={[0, 2, 2, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>

                            {stats.d1 && stats.d2 && (
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '10px', marginTop: '20px' }}>
                                    {['S1', 'S2', 'S3'].map((s, i) => {
                                        const d1Val = parseFloat(i === 0 ? stats.d1.s1Best : i === 1 ? stats.d1.s2Best : stats.d1.s3Best)
                                        const d2Val = parseFloat(i === 0 ? stats.d2.s1Best : i === 1 ? stats.d2.s2Best : stats.d2.s3Best)
                                        const winner = d1Val < d2Val ? driver1 : driver2
                                        const winColor = d1Val < d2Val ? c1 : c2
                                        return (
                                            <div key={s} style={{ background: '#0a0a14', border: `0.5px solid ${winColor}`, borderRadius: '8px', padding: '14px', textAlign: 'center' }}>
                                                <div style={{ fontSize: '10px', color: '#9B59B6', letterSpacing: '1px', marginBottom: '6px' }}>{s} WINNER</div>
                                                <div style={{ fontSize: '16px', fontWeight: 500, color: winColor }}>{winner}</div>
                                                <div style={{ fontSize: '12px', fontFamily: 'monospace', color: '#888', marginTop: '4px' }}>
                                                    {Math.min(d1Val, d2Val).toFixed(3)}s
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'Radar' && (
                        <div>
                            <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px', marginBottom: '16px' }}>PERFORMANCE RADAR</div>
                            <div style={{ height: '400px' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadarChart data={radarData}>
                                        <PolarGrid stroke="#222" />
                                        <PolarAngleAxis dataKey="metric" tick={{ fill: '#888', fontSize: 12 }} />
                                        <Radar name={driver1} dataKey={driver1} stroke={c1} fill={c1} fillOpacity={0.2} strokeWidth={2} />
                                        <Radar name={driver2} dataKey={driver2} stroke={c2} fill={c2} fillOpacity={0.2} strokeWidth={2} />
                                        <Tooltip contentStyle={{ background: '#111', border: '0.5px solid #333', borderRadius: '6px', fontSize: '12px' }} />
                                        <Legend formatter={(value) => <span style={{ color: value === driver1 ? c1 : c2, fontSize: '12px' }}>{value}</span>} />
                                    </RadarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                    {activeTab === 'Degradation' && (
                        <div>
                            <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px', marginBottom: '4px' }}>TIRE DEGRADATION</div>
                            <div style={{ fontSize: '12px', color: '#444', marginBottom: '16px' }}>Average lap time per 5-lap stint</div>
                            <div style={{ height: '360px' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={degradationData}>
                                        <XAxis dataKey="lap" stroke="#333" tick={{ fill: '#555', fontSize: 11 }} />
                                        <YAxis stroke="#333" tick={{ fill: '#555', fontSize: 11 }} domain={['auto', 'auto']} tickFormatter={v => `${v}s`} />
                                        <Tooltip contentStyle={{ background: '#111', border: '0.5px solid #333', borderRadius: '6px', fontSize: '12px' }} formatter={(v: any) => [`${parseFloat(v).toFixed(3)}s`]} />
                                        <Legend formatter={(value) => <span style={{ color: value === driver1 ? c1 : c2, fontSize: '12px' }}>{value}</span>} />
                                        <Line type="monotone" dataKey={driver1} stroke={c1} strokeWidth={2} dot={{ fill: c1, r: 4 }} />
                                        <Line type="monotone" dataKey={driver2} stroke={c2} strokeWidth={2} dot={{ fill: c2, r: 4 }} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                </motion.div>
            </AnimatePresence>

        </div>
    )
}