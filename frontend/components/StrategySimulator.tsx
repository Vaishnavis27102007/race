'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

type LapRow = {
    abbreviation: string
    lap_number: number
    lap_time_ms: number | null
    compound?: string | null
}

type DriverRow = {
    abbreviation: string
}

type SimulationResponse = {
    driver: string
    rival: string
    current_position: number
    projected_position: number
    current_compound: string
    target_compound: string
    pit_call_lap: number
    expected_gain_ms: number
    expected_gain_s: number
    projected_gap_to_rival_ms: number
    confidence_interval_ms: { p10: number; p90: number }
    probabilities: {
        undercut_success_pct: number
        race_win_pct: number
    }
    model_inputs: {
        aero_balance: number
        engine_mode: number
        ers_deploy: number
        risk_mode: number
        iterations: number
    }
    lap_breakdown: Array<{
        lap: number
        baseline_ms: number
        simulated_ms: number
        delta_ms: number
    }>
    error?: string
}

const TEAM_COLORS: Record<string, string> = {
    VER: '#3671C6', PER: '#3671C6',
    HAM: '#27F4D2', RUS: '#27F4D2',
    LEC: '#E8002D', SAI: '#E8002D',
    NOR: '#FF8000', PIA: '#FF8000',
    ALO: '#358C75', STR: '#358C75',
    MAG: '#B6BABD', BOT: '#B6BABD',
    ZHO: '#B6BABD', TSU: '#354B98',
    RIC: '#354B98', ALB: '#1868DB',
    SAR: '#1868DB', OCO: '#FF87BC',
    GAS: '#FF87BC', HUL: '#B6BABD',
}

const COMPOUND_COLORS: Record<string, { bg: string; text: string }> = {
    SOFT: { bg: '#E8002D', text: '#fff' },
    MEDIUM: { bg: '#FFF200', text: '#000' },
    HARD: { bg: '#FFFFFF', text: '#000' },
    INTERMEDIATE: { bg: '#39B54A', text: '#fff' },
    WET: { bg: '#0067FF', text: '#fff' },
}

function getPositionAtLap(laps: LapRow[], lapNumber: number) {
    const grouped: Record<string, number> = {}
    laps
        .filter(l => l.lap_number <= lapNumber && l.lap_time_ms)
        .forEach(l => {
            grouped[l.abbreviation] = (grouped[l.abbreviation] || 0) + (l.lap_time_ms || 0)
        })

    return Object.entries(grouped)
        .sort((a, b) => a[1] - b[1])
        .map(([abbr], idx) => ({ abbr, pos: idx + 1 }))
}

function msToGapString(ms: number) {
    const sec = Math.abs(ms) / 1000
    const sign = ms >= 0 ? '+' : '-'
    return `${sign}${sec.toFixed(1)}s`
}

type Point = { x: number; y: number }

const TRACK_POINTS: Point[] = [
    { x: 80, y: 166 },
    { x: 130, y: 88 },
    { x: 240, y: 70 },
    { x: 355, y: 108 },
    { x: 430, y: 85 },
    { x: 560, y: 130 },
    { x: 628, y: 192 },
    { x: 592, y: 236 },
    { x: 470, y: 244 },
    { x: 332, y: 224 },
    { x: 220, y: 250 },
    { x: 125, y: 228 },
]

function getPointAtProgress(points: Point[], progress: number): Point {
    const total = points.length
    const normalized = ((progress % 1) + 1) % 1
    const scaled = normalized * total
    const i = Math.floor(scaled) % total
    const next = (i + 1) % total
    const t = scaled - i
    return {
        x: points[i].x + (points[next].x - points[i].x) * t,
        y: points[i].y + (points[next].y - points[i].y) * t,
    }
}

function playPitWallTone(pattern: 'start' | 'result') {
    if (typeof window === 'undefined' || !window.AudioContext) return
    const ctx = new window.AudioContext()
    const now = ctx.currentTime
    const config =
        pattern === 'start'
            ? [
                { f: 760, t: 0, d: 0.08, g: 0.08 },
                { f: 650, t: 0.1, d: 0.12, g: 0.07 },
            ]
            : [
                { f: 620, t: 0, d: 0.07, g: 0.07 },
                { f: 820, t: 0.1, d: 0.07, g: 0.08 },
                { f: 980, t: 0.2, d: 0.1, g: 0.09 },
            ]

    config.forEach(step => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'square'
        osc.frequency.value = step.f
        gain.gain.value = 0.0001
        osc.connect(gain)
        gain.connect(ctx.destination)
        gain.gain.exponentialRampToValueAtTime(step.g, now + step.t + 0.01)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + step.t + step.d)
        osc.start(now + step.t)
        osc.stop(now + step.t + step.d + 0.02)
    })

    window.setTimeout(() => {
        void ctx.close()
    }, 450)
}

function speakRadioMessage(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1.02
    utterance.pitch = 0.82
    utterance.volume = 0.95
    const englishVoice = window.speechSynthesis
        .getVoices()
        .find(v => v.lang.toLowerCase().startsWith('en'))
    if (englishVoice) utterance.voice = englishVoice
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
    return true
}

export default function StrategySimulator({ raceId }: { raceId: number }) {
    const [laps, setLaps] = useState<LapRow[]>([])
    const [drivers, setDrivers] = useState<DriverRow[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedDriver, setSelectedDriver] = useState('HAM')
    const [pitDeltaLaps, setPitDeltaLaps] = useState(0)
    const [currentLap, setCurrentLap] = useState(18)
    const [isSimulating, setIsSimulating] = useState(false)
    const [showResult, setShowResult] = useState(false)
    const [audioEnabled, setAudioEnabled] = useState(true)
    const [raceProgress, setRaceProgress] = useState(0)
    const [targetCompound, setTargetCompound] = useState('MEDIUM')
    const [aeroBalance, setAeroBalance] = useState(0)
    const [engineMode, setEngineMode] = useState(6)
    const [ersDeploy, setErsDeploy] = useState(6)
    const [riskMode, setRiskMode] = useState(5)
    const [iterations, setIterations] = useState(300)
    const [simResult, setSimResult] = useState<SimulationResponse | null>(null)
    const [simError, setSimError] = useState<string | null>(null)
    const animationFrameRef = useRef<number | null>(null)

    useEffect(() => {
        Promise.all([
            fetch(`http://127.0.0.1:8000/api/races/${raceId}/laps`).then(r => r.json()),
            fetch(`http://127.0.0.1:8000/api/races/${raceId}/drivers`).then(r => r.json()),
        ]).then(([lapsData, driversData]) => {
            const safeLaps = Array.isArray(lapsData) ? lapsData : []
            const safeDrivers = Array.isArray(driversData) ? driversData : []
            setLaps(safeLaps)
            setDrivers(safeDrivers)
            const maxLap = Math.max(...safeLaps.map((l: LapRow) => l.lap_number), 1)
            setCurrentLap(Math.min(18, maxLap))
            if (safeDrivers.length && !safeDrivers.find((d: DriverRow) => d.abbreviation === 'HAM')) {
                setSelectedDriver(safeDrivers[0].abbreviation)
            }
            setLoading(false)
        })
    }, [raceId])

    const maxLap = useMemo(
        () => Math.max(...laps.map(l => l.lap_number), 1),
        [laps]
    )

    const positions = useMemo(() => getPositionAtLap(laps, currentLap), [laps, currentLap])
    const selectedPos = positions.find(p => p.abbr === selectedDriver)?.pos || 10
    const rival = positions.find(p => p.pos === Math.max(1, selectedPos - 1))?.abbr || positions[0]?.abbr || 'VER'

    const selectedCumulativeMs = useMemo(() => {
        return laps
            .filter(l => l.abbreviation === selectedDriver && l.lap_number <= currentLap && l.lap_time_ms)
            .reduce((sum, l) => sum + (l.lap_time_ms || 0), 0)
    }, [laps, selectedDriver, currentLap])

    const rivalCumulativeMs = useMemo(() => {
        return laps
            .filter(l => l.abbreviation === rival && l.lap_number <= currentLap && l.lap_time_ms)
            .reduce((sum, l) => sum + (l.lap_time_ms || 0), 0)
    }, [laps, rival, currentLap])

    const currentGapMs = selectedCumulativeMs - rivalCumulativeMs
    const currentTyre = laps
        .filter(l => l.abbreviation === selectedDriver && l.lap_number <= currentLap && l.compound)
        .sort((a, b) => b.lap_number - a.lap_number)[0]?.compound || 'MEDIUM'
    const lapsOnTyre = laps
        .filter(l => l.abbreviation === selectedDriver && l.compound === currentTyre && l.lap_number <= currentLap)
        .length

    const handleSimulate = async () => {
        setIsSimulating(true)
        setShowResult(false)
        setSimError(null)
        setSimResult(null)
        if (audioEnabled) {
            const startedVoice = speakRadioMessage('Box now, box now.')
            if (!startedVoice) playPitWallTone('start')
        }
        await new Promise(resolve => setTimeout(resolve, 800))
        try {
            const response = await fetch(`http://127.0.0.1:8000/api/simulation/race/${raceId}/run`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    driver: selectedDriver,
                    current_lap: currentLap,
                    pit_in_laps: pitDeltaLaps,
                    target_compound: targetCompound,
                    aero_balance: aeroBalance,
                    engine_mode: engineMode,
                    ers_deploy: ersDeploy,
                    risk_mode: riskMode,
                    iterations,
                }),
            })
            const data: SimulationResponse = await response.json()
            if (!response.ok || data.error) {
                throw new Error(data.error || 'Simulation failed')
            }
            setSimResult(data)
            setShowResult(true)
            if (audioEnabled) {
                const resultVoice = speakRadioMessage('This could win us the race.')
                if (!resultVoice) playPitWallTone('result')
            }
        } catch (error) {
            setSimError(error instanceof Error ? error.message : 'Simulation request failed')
        } finally {
            setIsSimulating(false)
        }
    }

    useEffect(() => {
        let last = performance.now()
        const tick = (now: number) => {
            const delta = now - last
            last = now
            setRaceProgress(prev => (prev + delta * 0.00008) % 1)
            animationFrameRef.current = requestAnimationFrame(tick)
        }
        animationFrameRef.current = requestAnimationFrame(tick)
        return () => {
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
            if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel()
            }
        }
    }, [])

    const selectedCarPoint = useMemo(() => {
        const anchor = selectedPos / 20
        return getPointAtProgress(TRACK_POINTS, raceProgress + anchor)
    }, [raceProgress, selectedPos])

    const rivalCarPoint = useMemo(() => {
        const rivalPos = positions.find(p => p.abbr === rival)?.pos || 1
        return getPointAtProgress(TRACK_POINTS, raceProgress + rivalPos / 20)
    }, [raceProgress, rival, positions])

    const fieldCars = useMemo(() => {
        return [0, 1, 2, 3, 4, 5].map((idx) => {
            const point = getPointAtProgress(TRACK_POINTS, raceProgress + idx * 0.12)
            return { ...point, idx }
        })
    }, [raceProgress])

    if (loading) {
        return <div style={{ color: '#666', padding: '40px', textAlign: 'center', fontSize: '12px' }}>Loading virtual pit wall...</div>
    }

    return (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px', padding: '20px 24px 28px' }}>
            <div style={{ background: '#0a0a0a', border: '0.5px solid #1f1f1f', borderRadius: '10px', overflow: 'hidden' }}>
                <div style={{ padding: '14px 16px', borderBottom: '0.5px solid #1b1b1b' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <div style={{ color: '#E24B4A', fontSize: '10px', letterSpacing: '2px' }}>VIRTUAL PIT WALL</div>
                        <button
                            onClick={() => setAudioEnabled(v => !v)}
                            style={{
                                border: '0.5px solid #2f2f2f',
                                background: audioEnabled ? 'rgba(34,197,94,0.12)' : '#101010',
                                color: audioEnabled ? '#22C55E' : '#777',
                                fontSize: '10px',
                                borderRadius: '5px',
                                padding: '4px 8px',
                                cursor: 'pointer',
                            }}
                        >
                            {audioEnabled ? 'AUDIO ON' : 'AUDIO OFF'}
                        </button>
                    </div>
                    <div style={{ color: '#9a9a9a', fontSize: '12px', marginTop: '4px' }}>Pause the race and simulate an undercut decision.</div>
                </div>

                <div style={{ position: 'relative', height: '320px', background: 'radial-gradient(circle at 20% 20%, #101010 0%, #080808 60%, #050505 100%)' }}>
                    <svg viewBox="0 0 700 320" width="100%" height="100%" style={{ display: 'block' }}>
                        <path d="M80,166 L130,88 L240,70 L355,108 L430,85 L560,130 L628,192 L592,236 L470,244 L332,224 L220,250 L125,228 Z" fill="none" stroke="#252525" strokeWidth="16" />
                        <path d="M80,166 L130,88 L240,70 L355,108 L430,85 L560,130 L628,192 L592,236 L470,244 L332,224 L220,250 L125,228 Z" fill="none" stroke="#171717" strokeWidth="10" />

                        <motion.path
                            d="M80,166 L130,88 L240,70 L355,108 L430,85 L560,130 L628,192 L592,236 L470,244 L332,224 L220,250 L125,228 Z"
                            fill="none"
                            stroke="#A81C1C"
                            strokeWidth="3"
                            strokeDasharray="8 8"
                            initial={{ pathLength: 0.2, opacity: 0.5 }}
                            animate={{ pathLength: 1, opacity: 0.95 }}
                            transition={{ duration: 1.2 }}
                        />
                        {showResult && (
                            <motion.path
                                d="M80,166 L130,88 L240,70 L355,108 L430,85 L560,130 L628,192 L592,236 L470,244 L332,224 L220,250 L125,228 Z"
                                fill="none"
                                stroke="#22C55E"
                                strokeWidth="3"
                                strokeDasharray="8 8"
                                initial={{ pathLength: 0.12, opacity: 0.25 }}
                                animate={{ pathLength: 1, opacity: 1 }}
                                transition={{ duration: 1.0 }}
                            />
                        )}

                        {fieldCars.map(car => (
                            <motion.circle
                                key={car.idx}
                                cx={car.x}
                                cy={car.y}
                                r="3.5"
                                fill="#707070"
                                opacity="0.55"
                                animate={{ opacity: [0.35, 0.6, 0.35] }}
                                transition={{ duration: 1.4, repeat: Infinity, delay: car.idx * 0.1 }}
                            />
                        ))}

                        <motion.circle
                            cx={rivalCarPoint.x}
                            cy={rivalCarPoint.y}
                            r="5"
                            fill={TEAM_COLORS[rival] || '#E24B4A'}
                            animate={{ r: [4.8, 5.6, 4.8] }}
                            transition={{ duration: 1.0, repeat: Infinity }}
                        />
                        <text x={rivalCarPoint.x + 8} y={rivalCarPoint.y + 3} fill={TEAM_COLORS[rival] || '#fff'} fontSize="8" fontFamily="monospace">
                            {rival}
                        </text>

                        <motion.circle
                            cx={selectedCarPoint.x}
                            cy={selectedCarPoint.y}
                            r="6"
                            fill={TEAM_COLORS[selectedDriver] || '#E24B4A'}
                            animate={{ r: [5.5, 6.5, 5.5] }}
                            transition={{ duration: 0.8, repeat: Infinity }}
                        />
                        <text x={selectedCarPoint.x + 8} y={selectedCarPoint.y + 3} fill={TEAM_COLORS[selectedDriver] || '#fff'} fontSize="9" fontFamily="monospace" fontWeight="bold">
                            {selectedDriver}
                        </text>

                        {showResult && (
                            <motion.circle
                                cx={selectedCarPoint.x - 24}
                                cy={selectedCarPoint.y - 12}
                                r="6"
                                fill="#22C55E"
                                initial={{ opacity: 0.3 }}
                                animate={{ opacity: [0.4, 1, 0.4] }}
                                transition={{ duration: 1, repeat: Infinity }}
                            />
                        )}
                    </svg>

                    <AnimatePresence>
                        {isSimulating && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                style={{
                                    position: 'absolute',
                                    inset: 0,
                                    background: 'rgba(0,0,0,0.72)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#fff',
                                    letterSpacing: '2px',
                                    fontSize: '12px',
                                }}
                            >
                                SIMULATION RUNNING...
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <div style={{ padding: '16px' }}>
                    <div style={{ fontSize: '10px', color: '#666', letterSpacing: '1px', marginBottom: '8px' }}>
                        LAP TIMELINE
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '10px', color: '#555' }}>LAP 1</span>
                        <input
                            type="range"
                            min={1}
                            max={maxLap}
                            value={currentLap}
                            onChange={(e) => {
                                setCurrentLap(Number(e.target.value))
                                setShowResult(false)
                            }}
                            style={{ flex: 1, accentColor: '#E24B4A' }}
                        />
                        <span style={{ fontSize: '10px', color: '#555' }}>LAP {maxLap}</span>
                    </div>
                    <div style={{ marginTop: '8px', fontSize: '11px', color: '#b0b0b0' }}>
                        Paused at lap <span style={{ color: '#fff', fontFamily: 'monospace' }}>{currentLap}</span>
                    </div>
                    {simResult?.lap_breakdown?.length ? (
                        <div style={{ marginTop: '10px', borderTop: '0.5px solid #1f1f1f', paddingTop: '10px' }}>
                            <div style={{ fontSize: '10px', color: '#777', letterSpacing: '1px', marginBottom: '6px' }}>SIM TRACE (NEXT 6 LAPS)</div>
                            <div style={{ display: 'grid', gap: '4px' }}>
                                {simResult.lap_breakdown.slice(0, 3).map((l) => (
                                    <div key={l.lap} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#aaa' }}>
                                        <span>L{l.lap}</span>
                                        <span style={{ color: l.delta_ms < 0 ? '#22C55E' : '#D76868' }}>
                                            {l.delta_ms < 0 ? '' : '+'}{(l.delta_ms / 1000).toFixed(3)}s
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ background: '#0a0a0a', border: '0.5px solid #1f1f1f', borderRadius: '10px', padding: '14px' }}>
                    <div style={{ fontSize: '10px', color: '#E24B4A', letterSpacing: '2px', marginBottom: '8px' }}>
                        STRATEGY PANEL
                    </div>
                    <div style={{ marginBottom: '10px' }}>
                        <div style={{ fontSize: '10px', color: '#777', marginBottom: '4px' }}>DRIVER</div>
                        <select
                            value={selectedDriver}
                            onChange={(e) => {
                                setSelectedDriver(e.target.value)
                                setShowResult(false)
                            }}
                            style={{ width: '100%', background: '#111', color: '#fff', border: '0.5px solid #333', padding: '8px', borderRadius: '6px' }}
                        >
                            {drivers.map(d => (
                                <option key={d.abbreviation} value={d.abbreviation}>
                                    {d.abbreviation}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div style={{ fontSize: '12px', color: '#b8b8b8', lineHeight: 1.8 }}>
                        <div>POSITION: <span style={{ color: '#fff' }}>P{selectedPos}</span></div>
                        <div>GAP TO {rival}: <span style={{ color: '#fff', fontFamily: 'monospace' }}>{msToGapString(currentGapMs)}</span></div>
                        <div>CURRENT TYRE: <span style={{ color: COMPOUND_COLORS[currentTyre]?.bg || '#fff' }}>{currentTyre}</span></div>
                        <div>LAPS ON TYRE: <span style={{ color: '#fff' }}>{lapsOnTyre}</span></div>
                    </div>

                    <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '0.5px solid #1f1f1f' }}>
                        <div style={{ fontSize: '10px', color: '#777', marginBottom: '6px' }}>TARGET TYRE</div>
                        <div style={{ display: 'flex', gap: '6px', marginBottom: '10px' }}>
                            {['SOFT', 'MEDIUM', 'HARD'].map(c => (
                                <button
                                    key={c}
                                    onClick={() => setTargetCompound(c)}
                                    style={{
                                        background: targetCompound === c ? '#1b0b0b' : '#101010',
                                        border: `0.5px solid ${targetCompound === c ? '#E24B4A' : '#2f2f2f'}`,
                                        color: targetCompound === c ? '#fff' : '#999',
                                        borderRadius: '6px',
                                        fontSize: '10px',
                                        padding: '6px 8px',
                                        cursor: 'pointer',
                                    }}
                                >
                                    {c}
                                </button>
                            ))}
                        </div>
                        {[
                            { label: 'AERO BALANCE', min: -5, max: 5, value: aeroBalance, set: setAeroBalance },
                            { label: 'ENGINE MODE', min: 0, max: 10, value: engineMode, set: setEngineMode },
                            { label: 'ERS DEPLOY', min: 0, max: 10, value: ersDeploy, set: setErsDeploy },
                            { label: 'RISK MODE', min: 0, max: 10, value: riskMode, set: setRiskMode },
                        ].map(ctrl => (
                            <div key={ctrl.label} style={{ marginBottom: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#777', marginBottom: '3px' }}>
                                    <span>{ctrl.label}</span>
                                    <span style={{ color: '#ddd' }}>{ctrl.value}</span>
                                </div>
                                <input
                                    type="range"
                                    min={ctrl.min}
                                    max={ctrl.max}
                                    value={ctrl.value}
                                    onChange={(e) => ctrl.set(Number(e.target.value))}
                                    style={{ width: '100%', accentColor: '#E24B4A' }}
                                />
                            </div>
                        ))}
                        <div style={{ marginTop: '6px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#777', marginBottom: '3px' }}>
                                <span>SIM ITERATIONS</span>
                                <span style={{ color: '#ddd' }}>{iterations}</span>
                            </div>
                            <input
                                type="range"
                                min={100}
                                max={1000}
                                step={50}
                                value={iterations}
                                onChange={(e) => setIterations(Number(e.target.value))}
                                style={{ width: '100%', accentColor: '#E24B4A' }}
                            />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gap: '6px', marginTop: '12px' }}>
                        {[0, 1, 3].map(delta => (
                            <button
                                key={delta}
                                onClick={() => {
                                    setPitDeltaLaps(delta)
                                    setShowResult(false)
                                }}
                                style={{
                                    textAlign: 'left',
                                    background: pitDeltaLaps === delta ? '#1b0b0b' : '#101010',
                                    color: pitDeltaLaps === delta ? '#fff' : '#9e9e9e',
                                    border: `0.5px solid ${pitDeltaLaps === delta ? '#E24B4A' : '#2f2f2f'}`,
                                    padding: '8px 10px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontSize: '11px',
                                }}
                            >
                                {delta === 0 ? 'PIT NOW' : `PIT IN +${delta} LAP${delta > 1 ? 'S' : ''}`}
                            </button>
                        ))}
                    </div>

                    <button
                        onClick={handleSimulate}
                        disabled={isSimulating}
                        style={{
                            width: '100%',
                            marginTop: '10px',
                            background: '#E24B4A',
                            color: '#fff',
                            border: 'none',
                            padding: '10px 12px',
                            borderRadius: '6px',
                            cursor: isSimulating ? 'not-allowed' : 'pointer',
                            fontSize: '11px',
                            letterSpacing: '1px',
                            fontWeight: 600,
                        }}
                    >
                        SIMULATE UNDERCUT
                    </button>
                </div>

                <AnimatePresence>
                    {showResult && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            style={{ background: '#0a0a0a', border: '0.5px solid #1f1f1f', borderRadius: '10px', padding: '14px' }}
                        >
                            <div style={{ fontSize: '10px', color: '#777', letterSpacing: '2px', marginBottom: '10px' }}>
                                STRATEGY IMPACT
                            </div>
                            <div style={{ fontSize: '11px', color: '#D76868', marginBottom: '4px' }}>
                                BEFORE: {selectedDriver} - P{selectedPos} ({msToGapString(currentGapMs)})
                            </div>
                            <div style={{ fontSize: '11px', color: '#22C55E', marginBottom: '8px' }}>
                                AFTER: {selectedDriver} - P{simResult?.projected_position ?? selectedPos} ({msToGapString(simResult?.projected_gap_to_rival_ms ?? currentGapMs)})
                            </div>

                            <motion.div
                                initial={{ scale: 0.95, opacity: 0.6 }}
                                animate={{ scale: 1, opacity: 1 }}
                                style={{
                                    background: 'rgba(34,197,94,0.1)',
                                    color: '#22C55E',
                                    border: '0.5px solid rgba(34,197,94,0.35)',
                                    borderRadius: '6px',
                                    padding: '8px',
                                    fontSize: '12px',
                                    fontFamily: 'monospace',
                                }}
                            >
                                +{(simResult?.expected_gain_s ?? 0).toFixed(1)}s GAIN
                            </motion.div>

                            <div style={{ marginTop: '10px', fontSize: '11px', color: '#b8b8b8', lineHeight: 1.7 }}>
                                <div>✓ Undercut {((simResult?.projected_position ?? selectedPos) < selectedPos) ? 'successful' : 'partial'}</div>
                                <div>✓ Gains {((simResult?.projected_position ?? selectedPos) < selectedPos) ? `position on ${simResult?.rival ?? rival}` : 'track time'}</div>
                                <div>✓ Confidence window: {((simResult?.confidence_interval_ms?.p10 ?? 0) / 1000).toFixed(2)}s to {((simResult?.confidence_interval_ms?.p90 ?? 0) / 1000).toFixed(2)}s</div>
                                <div>✓ Undercut success probability: {(simResult?.probabilities?.undercut_success_pct ?? 0).toFixed(1)}%</div>
                                <div>✓ Win probability impact: {(simResult?.probabilities?.race_win_pct ?? 0).toFixed(1)}%</div>
                            </div>
                            <div style={{ marginTop: '10px', fontSize: '11px', color: '#E24B4A', fontStyle: 'italic' }}>
                                &quot;Box now, box now. This could win us the race.&quot;
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
                {simError ? (
                    <div style={{ background: '#170707', border: '0.5px solid #4a1a1a', borderRadius: '8px', padding: '10px', color: '#ff9e9e', fontSize: '11px' }}>
                        Simulation error: {simError}
                    </div>
                ) : null}
            </div>
        </div>
    )
}
