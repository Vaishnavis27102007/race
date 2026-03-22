'use client'
import DriverAvatar from '@/components/DriverAvatar'
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer as RC } from 'recharts'

const TEAM_COLORS: Record<string, string> = {
    VER: '#ea1212', PER: '#ea1212',
    HAM: '#27F4D2', RUS: '#27F4D2',
    LEC: '#E8002D', SAI: '#E8002D',
    NOR: '#FF8000', PIA: '#FF8000',
    ALO: '#358C75', STR: '#358C75',
    MAG: '#B6BABD', BOT: '#B6BABD',
    ZHO: '#B6BABD', TSU: '#354B98',
    ALB: '#1868DB', OCO: '#FF87BC',
    GAS: '#FF87BC', HUL: '#B6BABD',
}

const TEAM_NAMES: Record<string, string> = {
    VER: 'Red Bull', PER: 'Red Bull',
    HAM: 'Mercedes', RUS: 'Mercedes',
    LEC: 'Ferrari', SAI: 'Ferrari',
    NOR: 'McLaren', PIA: 'McLaren',
    ALO: 'Aston Martin', STR: 'Aston Martin',
    MAG: 'Haas', BOT: 'Kick Sauber',
    ZHO: 'Kick Sauber', TSU: 'RB',
    ALB: 'Williams', OCO: 'Alpine',
    GAS: 'Alpine', HUL: 'Haas',
}
const DRIVER_SLUGS: Record<string, string> = {
    VER: 'MAXVER01_Max_Verstappen/maxver01',
    HAM: 'LEWHAM01_Lewis_Hamilton/lewham01',
    LEC: 'CHALEC01_Charles_Leclerc/chalec01',
    NOR: 'LANNOR01_Lando_Norris/lannor01',
    SAI: 'CARSAI01_Carlos_Sainz/carsai01',
    RUS: 'GEORUS01_George_Russell/georus01',
    PER: 'SERPER01_Sergio_Perez/serper01',
    ALO: 'FERALO01_Fernando_Alonso/feralo01',
    PIA: 'OSCPIA01_Oscar_Piastri/oscpia01',
    STR: 'LANSTR01_Lance_Stroll/lanstr01',
    TSU: 'YUKTSU01_Yuki_Tsunoda/yuktsu01',
    MAG: 'KEVMAG01_Kevin_Magnussen/kevmag01',
    BOT: 'VALBOT01_Valtteri_Bottas/valbot01',
    ZHO: 'GUAZHO01_Zhou_Guanyu/guazho01',
    ALB: 'ALEXAL01_Alexander_Albon/alexal01',
    OCO: 'ESTOCO01_Esteban_Ocon/estoco01',
    GAS: 'PIEGAS01_Pierre_Gasly/piegas01',
    HUL: 'NICHUL01_Nico_Hulkenberg/nichul01',
    SAR: 'LOGSAR01_Logan_Sargeant/logsar01',
    RIC: 'DANRIC01_Daniel_Ricciardo/danric01',
}

const getDriverSlug = (abbr: string) => DRIVER_SLUGS[abbr] || abbr

export default function ComparePage() {
    const [drivers, setDrivers] = useState<any[]>([])
    const [driver1, setDriver1] = useState('VER')
    const [driver2, setDriver2] = useState('HAM')
    const [laps, setLaps] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [chartData, setChartData] = useState<any[]>([])
    const [stats, setStats] = useState<any>({})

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
        if (laps.length === 0) return

        const d1Laps = laps.filter(l => l.abbreviation === driver1 && l.lap_time_ms)
        const d2Laps = laps.filter(l => l.abbreviation === driver2 && l.lap_time_ms)

        // Chart data — lap delta
        const lapMap: Record<number, any> = {}
        d1Laps.forEach(lap => {
            lapMap[lap.lap_number] = { lap: lap.lap_number, [driver1]: parseFloat((lap.lap_time_ms / 1000).toFixed(3)) }
        })
        d2Laps.forEach(lap => {
            if (lapMap[lap.lap_number]) lapMap[lap.lap_number][driver2] = parseFloat((lap.lap_time_ms / 1000).toFixed(3))
        })
        setChartData(Object.values(lapMap).sort((a: any, b: any) => a.lap - b.lap))

        // Stats
        const avgLap = (arr: any[]) => arr.reduce((s, l) => s + l.lap_time_ms, 0) / arr.length / 1000
        const bestLap = (arr: any[]) => Math.min(...arr.map(l => l.lap_time_ms)) / 1000
        const variance = (arr: any[]) => {
            const avg = arr.reduce((s, l) => s + l.lap_time_ms, 0) / arr.length
            return Math.sqrt(arr.reduce((s, l) => s + Math.pow(l.lap_time_ms - avg, 2), 0) / arr.length) / 1000
        }

        const d1S1 = laps.filter(l => l.abbreviation === driver1 && l.sector1_ms)
        const d2S1 = laps.filter(l => l.abbreviation === driver2 && l.sector1_ms)
        const d1S2 = laps.filter(l => l.abbreviation === driver1 && l.sector2_ms)
        const d2S2 = laps.filter(l => l.abbreviation === driver2 && l.sector2_ms)
        const d1S3 = laps.filter(l => l.abbreviation === driver1 && l.sector3_ms)
        const d2S3 = laps.filter(l => l.abbreviation === driver2 && l.sector3_ms)

        setStats({
            d1: {
                avgLap: avgLap(d1Laps).toFixed(3),
                bestLap: bestLap(d1Laps).toFixed(3),
                consistency: (100 - variance(d1Laps) * 10).toFixed(1),
                s1: d1S1.length ? (Math.min(...d1S1.map(l => l.sector1_ms)) / 1000).toFixed(3) : 'N/A',
                s2: d1S2.length ? (Math.min(...d1S2.map(l => l.sector2_ms)) / 1000).toFixed(3) : 'N/A',
                s3: d1S3.length ? (Math.min(...d1S3.map(l => l.sector3_ms)) / 1000).toFixed(3) : 'N/A',
            },
            d2: {
                avgLap: avgLap(d2Laps).toFixed(3),
                bestLap: bestLap(d2Laps).toFixed(3),
                consistency: (100 - variance(d2Laps) * 10).toFixed(1),
                s1: d2S1.length ? (Math.min(...d2S1.map(l => l.sector1_ms)) / 1000).toFixed(3) : 'N/A',
                s2: d2S2.length ? (Math.min(...d2S2.map(l => l.sector2_ms)) / 1000).toFixed(3) : 'N/A',
                s3: d2S3.length ? (Math.min(...d2S3.map(l => l.sector3_ms)) / 1000).toFixed(3) : 'N/A',
            }
        })
    }, [driver1, driver2, laps])

    const isBetter = (val1: string, val2: string, lowerIsBetter = true) => {
        const v1 = parseFloat(val1)
        const v2 = parseFloat(val2)
        if (lowerIsBetter) return v1 < v2 ? 'driver1' : v2 < v1 ? 'driver2' : 'equal'
        return v1 > v2 ? 'driver1' : v2 > v1 ? 'driver2' : 'equal'
    }

    return (
        <div style={{ background: '#080808', minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif' }}>

            {/* Header */}
            <div style={{ padding: '32px 32px 24px', borderBottom: '0.5px solid #1a1a1a' }}>
                <div style={{ fontSize: '10px', color: '#E24B4A', letterSpacing: '3px', marginBottom: '8px' }}>DRIVER BATTLE</div>
                <div style={{ fontSize: '28px', fontWeight: 500, marginBottom: '6px' }}>Head to Head Comparison</div>
                <div style={{ fontSize: '13px', color: '#555' }}>Bahrain Grand Prix 2024 · Select two drivers to compare</div>
            </div>

            {/* Driver selectors + VS animation */}
            <div style={{ padding: '32px', borderBottom: '0.5px solid #1a1a1a' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '24px', alignItems: 'center' }}>

                    {/* Driver 1 */}
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={driver1}
                            initial={{ x: -60, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -60, opacity: 0 }}
                            transition={{ duration: 0.4 }}
                            style={{
                                background: '#111',
                                border: `1.5px solid ${TEAM_COLORS[driver1] || '#333'}`,
                                borderRadius: '12px',
                                padding: '24px',
                                textAlign: 'center',
                            }}
                        >
                            <DriverAvatar abbreviation={driver1} size={120} />
                            <div style={{ fontSize: '18px', fontWeight: 500, marginBottom: '4px' }}>{driver1}</div>
                            <div style={{ fontSize: '12px', color: TEAM_COLORS[driver1] || '#555', marginBottom: '16px' }}>
                                {TEAM_NAMES[driver1] || 'Unknown'}
                            </div>
                            <select
                                value={driver1}
                                onChange={e => setDriver1(e.target.value)}
                                style={{
                                    background: '#0a0a0a', border: '0.5px solid #333', color: '#fff',
                                    padding: '8px 12px', borderRadius: '4px', fontSize: '12px',
                                    cursor: 'pointer', width: '100%',
                                }}
                            >
                                {drivers.map((d: any) => (
                                    <option key={d.abbreviation} value={d.abbreviation}>{d.abbreviation}</option>
                                ))}
                            </select>
                        </motion.div>
                    </AnimatePresence>

                    {/* VS */}
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '32px', fontWeight: 500, color: '#333' }}>VS</div>
                        <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px', marginTop: '4px' }}>BAHRAIN 2024</div>
                    </div>

                    {/* Driver 2 */}
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={driver2}
                            initial={{ x: 60, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: 60, opacity: 0 }}
                            transition={{ duration: 0.4 }}
                            style={{
                                background: '#111',
                                border: `1.5px solid ${TEAM_COLORS[driver2] || '#333'}`,
                                borderRadius: '12px',
                                padding: '24px',
                                textAlign: 'center',
                            }}
                        >
                            <DriverAvatar abbreviation={driver2} size={120} />
                            <div style={{ fontSize: '18px', fontWeight: 500, marginBottom: '4px' }}>{driver2}</div>
                            <div style={{ fontSize: '12px', color: TEAM_COLORS[driver2] || '#555', marginBottom: '16px' }}>
                                {TEAM_NAMES[driver2] || 'Unknown'}
                            </div>
                            <select
                                value={driver2}
                                onChange={e => setDriver2(e.target.value)}
                                style={{
                                    background: '#0a0a0a', border: '0.5px solid #333', color: '#fff',
                                    padding: '8px 12px', borderRadius: '4px', fontSize: '12px',
                                    cursor: 'pointer', width: '100%',
                                }}
                            >
                                {drivers.map((d: any) => (
                                    <option key={d.abbreviation} value={d.abbreviation}>{d.abbreviation}</option>
                                ))}
                            </select>
                        </motion.div>
                    </AnimatePresence>

                </div>
            </div>

            {/* Stats comparison */}
            {
                stats.d1 && stats.d2 && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        style={{ padding: '24px 32px', borderBottom: '0.5px solid #1a1a1a' }}
                    >
                        <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px', marginBottom: '16px' }}>PERFORMANCE COMPARISON</div>

                        {[
                            { label: 'Average Lap Time', d1: stats.d1.avgLap, d2: stats.d2.avgLap, unit: 's', lower: true },
                            { label: 'Best Lap Time', d1: stats.d1.bestLap, d2: stats.d2.bestLap, unit: 's', lower: true },
                            { label: 'Consistency Score', d1: stats.d1.consistency, d2: stats.d2.consistency, unit: '', lower: false },
                            { label: 'Best Sector 1', d1: stats.d1.s1, d2: stats.d2.s1, unit: 's', lower: true },
                            { label: 'Best Sector 2', d1: stats.d1.s2, d2: stats.d2.s2, unit: 's', lower: true },
                            { label: 'Best Sector 3', d1: stats.d1.s3, d2: stats.d2.s3, unit: 's', lower: true },
                        ].map((stat, i) => {
                            const winner = isBetter(stat.d1, stat.d2, stat.lower)
                            return (
                                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 160px 1fr', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                                    <div style={{ textAlign: 'right' }}>
                                        <span style={{
                                            fontSize: '14px', fontFamily: 'monospace',
                                            color: winner === 'driver1' ? TEAM_COLORS[driver1] || '#fff' : '#666',
                                            fontWeight: winner === 'driver1' ? 500 : 400,
                                        }}>
                                            {stat.d1}{stat.unit}
                                        </span>
                                    </div>
                                    <div style={{ textAlign: 'center', fontSize: '10px', color: '#555', letterSpacing: '1px' }}>
                                        {stat.label}
                                    </div>
                                    <div style={{ textAlign: 'left' }}>
                                        <span style={{
                                            fontSize: '14px', fontFamily: 'monospace',
                                            color: winner === 'driver2' ? TEAM_COLORS[driver2] || '#fff' : '#666',
                                            fontWeight: winner === 'driver2' ? 500 : 400,
                                        }}>
                                            {stat.d2}{stat.unit}
                                        </span>
                                    </div>
                                </div>
                            )
                        })}
                    </motion.div>
                )
            }

            {/* Lap time chart */}
            <div style={{ padding: '24px 32px', borderBottom: '0.5px solid #1a1a1a' }}>
                <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px', marginBottom: '16px' }}>LAP TIME COMPARISON</div>
                <div style={{ height: '300px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                            <XAxis dataKey="lap" stroke="#333" tick={{ fill: '#555', fontSize: 11 }} />
                            <YAxis stroke="#333" tick={{ fill: '#555', fontSize: 11 }} domain={['auto', 'auto']} tickFormatter={v => `${v}s`} />
                            <Tooltip
                                contentStyle={{ background: '#111', border: '0.5px solid #333', borderRadius: '6px', fontSize: '12px' }}
                                labelStyle={{ color: '#E24B4A' }}
                                formatter={(v: any) => [`${v}s`]}
                                labelFormatter={l => `Lap ${l}`}
                            />
                            <Line type="monotone" dataKey={driver1} stroke={TEAM_COLORS[driver1] || '#E24B4A'} dot={false} strokeWidth={2} />
                            <Line type="monotone" dataKey={driver2} stroke={TEAM_COLORS[driver2] || '#888'} dot={false} strokeWidth={2} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

        </div >
    )
}