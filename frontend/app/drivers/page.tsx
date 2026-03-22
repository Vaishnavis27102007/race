'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const TEAM_COLORS: Record<string, string> = {
    VER: '#3671C6', PER: '#3671C6',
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

const DRIVER_NUMBERS: Record<string, string> = {
    VER: '1', PER: '11', HAM: '44', RUS: '63',
    LEC: '16', SAI: '55', NOR: '4', PIA: '81',
    ALO: '14', STR: '18', MAG: '20', HUL: '27',
    BOT: '77', ZHO: '24', TSU: '22', RIC: '3',
    ALB: '23', SAR: '2', OCO: '31', GAS: '10',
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

const NATIONALITIES: Record<string, string> = {
    VER: 'Dutch', PER: 'Mexican', HAM: 'British', RUS: 'British',
    LEC: 'Monégasque', SAI: 'Spanish', NOR: 'British', PIA: 'Australian',
    ALO: 'Spanish', STR: 'Canadian', MAG: 'Danish', HUL: 'German',
    BOT: 'Finnish', ZHO: 'Chinese', TSU: 'Japanese', RIC: 'Australian',
    ALB: 'Thai', SAR: 'American', OCO: 'French', GAS: 'French',
}

const TEAMS = ['All', 'Red Bull', 'Mercedes', 'Ferrari', 'McLaren', 'Aston Martin', 'Alpine', 'Williams', 'RB', 'Haas', 'Kick Sauber']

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

export default function DriversPage() {
    const [drivers, setDrivers] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedTeam, setSelectedTeam] = useState('All')
    const [driverStats, setDriverStats] = useState<Record<string, any>>({})
    const [driverPhotos, setDriverPhotos] = useState<Record<string, string>>({})
    const [expandedDriver, setExpandedDriver] = useState<string | null>(null)

    useEffect(() => {
        Promise.all([
            fetch('http://127.0.0.1:8000/api/races/1/drivers').then(r => r.json()),
            fetch('http://127.0.0.1:8000/api/races/1/laps').then(r => r.json()),
        ]).then(async ([driversData, lapsData]) => {
            setDrivers(driversData)

            const stats: Record<string, any> = {}
            driversData.forEach((d: any) => {
                const abbr = d.abbreviation
                const driverLaps = lapsData.filter((l: any) => l.abbreviation === abbr && l.lap_time_ms)
                if (driverLaps.length > 0) {
                    const times = driverLaps.map((l: any) => l.lap_time_ms)
                    const best = Math.min(...times)
                    const avg = times.reduce((a: number, b: number) => a + b, 0) / times.length
                    const variance = Math.sqrt(times.reduce((a: number, b: number) => a + Math.pow(b - avg, 2), 0) / times.length)
                    const s1 = lapsData.filter((l: any) => l.abbreviation === abbr && l.sector1_ms)
                    const s2 = lapsData.filter((l: any) => l.abbreviation === abbr && l.sector2_ms)
                    const s3 = lapsData.filter((l: any) => l.abbreviation === abbr && l.sector3_ms)
                    stats[abbr] = {
                        bestLap: (best / 1000).toFixed(3),
                        avgLap: (avg / 1000).toFixed(3),
                        laps: driverLaps.length,
                        consistency: Math.max(0, 100 - variance / 1000 * 8).toFixed(1),
                        bestS1: s1.length ? (Math.min(...s1.map((l: any) => l.sector1_ms)) / 1000).toFixed(3) : 'N/A',
                        bestS2: s2.length ? (Math.min(...s2.map((l: any) => l.sector2_ms)) / 1000).toFixed(3) : 'N/A',
                        bestS3: s3.length ? (Math.min(...s3.map((l: any) => l.sector3_ms)) / 1000).toFixed(3) : 'N/A',
                        avgS1: s1.length ? (s1.reduce((a: number, l: any) => a + l.sector1_ms, 0) / s1.length / 1000).toFixed(3) : 'N/A',
                        avgS2: s2.length ? (s2.reduce((a: number, l: any) => a + l.sector2_ms, 0) / s2.length / 1000).toFixed(3) : 'N/A',
                        avgS3: s3.length ? (s3.reduce((a: number, l: any) => a + l.sector3_ms, 0) / s3.length / 1000).toFixed(3) : 'N/A',
                    }
                }
            })
            setDriverStats(stats)
            setLoading(false)

            // Fetch Wikipedia photos
            const photos: Record<string, string> = {}
            await Promise.all(
                driversData.map(async (d: any) => {
                    const abbr = d.abbreviation
                    const wikiTitle = WIKI_TITLES[abbr]
                    if (wikiTitle) {
                        const photo = await fetchWikiPhoto(wikiTitle)
                        if (photo) photos[abbr] = photo
                    }
                })
            )
            setDriverPhotos(photos)
        })
    }, [])

    const filteredDrivers = drivers.filter(d =>
        selectedTeam === 'All' || TEAM_NAMES[d.abbreviation] === selectedTeam
    )

    if (loading) return (
        <div style={{ background: '#080808', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#555', fontSize: '12px', letterSpacing: '2px' }}>
            LOADING DRIVERS...
        </div>
    )

    return (
        <div style={{ background: '#080808', minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif' }}>

            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ padding: '40px 32px 24px', borderBottom: '0.5px solid #1a1a1a' }}
            >
                <div style={{ fontSize: '10px', color: '#E24B4A', letterSpacing: '3px', marginBottom: '8px' }}>BAHRAIN GP 2024</div>
                <div style={{ fontSize: '36px', fontWeight: 500, marginBottom: '6px' }}>Drivers</div>
                <div style={{ fontSize: '13px', color: '#555' }}>{drivers.length} drivers · Click a card to expand stats</div>
            </motion.div>

            {/* Team filter */}
            <div style={{ padding: '16px 32px', borderBottom: '0.5px solid #1a1a1a', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {TEAMS.map(team => (
                    <button
                        key={team}
                        onClick={() => setSelectedTeam(team)}
                        style={{
                            background: selectedTeam === team ? '#E24B4A' : '#111',
                            border: `0.5px solid ${selectedTeam === team ? '#E24B4A' : '#222'}`,
                            color: selectedTeam === team ? '#fff' : '#666',
                            padding: '6px 14px', borderRadius: '4px',
                            fontSize: '11px', cursor: 'pointer',
                            whiteSpace: 'nowrap', transition: 'all 0.2s',
                        }}
                    >
                        {team}
                    </button>
                ))}
            </div>

            {/* Driver grid */}
            <div style={{ padding: '24px 32px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
                {filteredDrivers.map((driver, i) => {
                    const abbr = driver.abbreviation
                    const color = TEAM_COLORS[abbr] || '#555'
                    const stats = driverStats[abbr]
                    const photo = driverPhotos[abbr]
                    const isExpanded = expandedDriver === abbr

                    return (
                        <motion.div
                            key={abbr}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.04 }}
                            layout
                            onClick={() => setExpandedDriver(isExpanded ? null : abbr)}
                            style={{
                                background: isExpanded ? '#111' : '#0d0d0d',
                                border: `0.5px solid ${isExpanded ? color : '#1e1e1e'}`,
                                borderTop: `2px solid ${color}`,
                                borderRadius: '8px',
                                cursor: 'pointer',
                                overflow: 'hidden',
                                transition: 'border-color 0.2s, background 0.2s',
                            }}
                        >
                            {/* Card top */}
                            <div style={{ padding: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                                {/* Photo */}
                                <div style={{
                                    width: '64px', height: '64px', borderRadius: '50%',
                                    overflow: 'hidden', border: `1.5px solid ${color}`,
                                    background: '#1a1a1a', flexShrink: 0,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                }}>
                                    {photo ? (
                                        <img src={photo} alt={abbr} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    ) : (
                                        <span style={{ fontSize: '14px', fontWeight: 500, color, fontFamily: 'monospace' }}>{abbr}</span>
                                    )}
                                </div>

                                {/* Info */}
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: '10px', color, letterSpacing: '1px', marginBottom: '2px' }}>
                                        #{DRIVER_NUMBERS[abbr]} · {TEAM_NAMES[abbr]}
                                    </div>
                                    <div style={{ fontSize: '13px', fontWeight: 500, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {FULL_NAMES[abbr] || abbr}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>
                                        {NATIONALITIES[abbr] || ''}
                                    </div>
                                </div>

                                {/* Expand arrow */}
                                <div style={{ color: '#444', fontSize: '12px', transition: 'transform 0.2s', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                                    ▼
                                </div>
                            </div>

                            {/* Quick stats always visible */}
                            {stats && (
                                <div style={{ padding: '8px 16px 12px', borderTop: '0.5px solid #1a1a1a', display: 'flex', gap: '16px' }}>
                                    <div>
                                        <div style={{ fontSize: '9px', color: '#555', letterSpacing: '1px' }}>BEST LAP</div>
                                        <div style={{ fontSize: '12px', fontFamily: 'monospace', color: '#fff', marginTop: '2px' }}>{stats.bestLap}s</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '9px', color: '#555', letterSpacing: '1px' }}>LAPS</div>
                                        <div style={{ fontSize: '12px', fontFamily: 'monospace', color: '#fff', marginTop: '2px' }}>{stats.laps}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '9px', color: '#555', letterSpacing: '1px' }}>CONSISTENCY</div>
                                        <div style={{ fontSize: '12px', fontFamily: 'monospace', color: '#fff', marginTop: '2px' }}>{stats.consistency}</div>
                                    </div>
                                </div>
                            )}

                            {/* Expanded stats */}
                            <AnimatePresence>
                                {isExpanded && stats && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.3 }}
                                        style={{ overflow: 'hidden' }}
                                    >
                                        <div style={{ padding: '12px 16px', borderTop: `0.5px solid ${color}22`, background: '#080808' }}>
                                            <div style={{ fontSize: '9px', color: '#E24B4A', letterSpacing: '2px', marginBottom: '12px' }}>RACE PERFORMANCE</div>

                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                                                {[
                                                    { label: 'AVG LAP', value: stats.avgLap + 's' },
                                                    { label: 'BEST LAP', value: stats.bestLap + 's' },
                                                    { label: 'CONSISTENCY', value: stats.consistency + '/100' },
                                                    { label: 'TOTAL LAPS', value: stats.laps },
                                                ].map((s, i) => (
                                                    <div key={i} style={{ background: '#111', borderRadius: '4px', padding: '8px 10px' }}>
                                                        <div style={{ fontSize: '9px', color: '#555', letterSpacing: '1px' }}>{s.label}</div>
                                                        <div style={{ fontSize: '13px', fontFamily: 'monospace', color: '#fff', marginTop: '2px' }}>{s.value}</div>
                                                    </div>
                                                ))}
                                            </div>

                                            <div style={{ fontSize: '9px', color: '#555', letterSpacing: '2px', marginBottom: '8px' }}>SECTOR TIMES</div>
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                                                {[
                                                    { label: 'S1 BEST', value: stats.bestS1 + 's' },
                                                    { label: 'S2 BEST', value: stats.bestS2 + 's' },
                                                    { label: 'S3 BEST', value: stats.bestS3 + 's' },
                                                    { label: 'S1 AVG', value: stats.avgS1 + 's' },
                                                    { label: 'S2 AVG', value: stats.avgS2 + 's' },
                                                    { label: 'S3 AVG', value: stats.avgS3 + 's' },
                                                ].map((s, i) => (
                                                    <div key={i} style={{ background: '#111', borderRadius: '4px', padding: '6px 8px', textAlign: 'center' }}>
                                                        <div style={{ fontSize: '8px', color: '#555', letterSpacing: '1px' }}>{s.label}</div>
                                                        <div style={{ fontSize: '11px', fontFamily: 'monospace', color: i < 3 ? '#9B59B6' : '#fff', marginTop: '2px' }}>{s.value}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    )
                })}
            </div>

        </div>
    )
}