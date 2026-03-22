'use client'

import { useEffect, useState, useRef } from 'react'

interface TrackPoint { x: number; y: number }
interface DriverPosition { abbreviation: string; x: number; y: number; color: string }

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

export default function CircuitMap({ raceId }: { raceId: number }) {
    const [trackPoints, setTrackPoints] = useState<TrackPoint[]>([])
    const [driverPositions, setDriverPositions] = useState<DriverPosition[]>([])
    const [currentLap, setCurrentLap] = useState(1)
    const [isPlaying, setIsPlaying] = useState(false)
    const [lapData, setLapData] = useState<any[]>([])
    const [maxLap, setMaxLap] = useState(57)
    const intervalRef = useRef<any>(null)

    const SVG_W = 500
    const SVG_H = 340
    const PAD = 30

    useEffect(() => {
        fetch('/bahrain_track.json').then(r => r.json()).then(data => {
            const reduced = data.filter((_: any, i: number) => i % 8 === 0)
            setTrackPoints(reduced)
        })
        fetch(`http://127.0.0.1:8000/api/races/${raceId}/laps`)
            .then(r => r.json())
            .then(data => {
                setLapData(data)
                const max = Math.max(...data.map((l: any) => l.lap_number))
                setMaxLap(max)
            })
    }, [raceId])

    useEffect(() => {
        if (isPlaying) {
            intervalRef.current = setInterval(() => {
                setCurrentLap(prev => {
                    if (prev >= maxLap) { setIsPlaying(false); return prev }
                    return prev + 1
                })
            }, 600)
        } else {
            clearInterval(intervalRef.current)
        }
        return () => clearInterval(intervalRef.current)
    }, [isPlaying, maxLap])

    useEffect(() => {
        if (lapData.length === 0 || trackPoints.length === 0) return
        const lapDrivers = lapData.filter((l: any) => l.lap_number === currentLap)
        const positions: DriverPosition[] = lapDrivers.slice(0, 10).map((driver: any, i: number) => {
            const progress = ((i / 10) + (currentLap / maxLap)) % 1
            const pointIndex = Math.floor(progress * trackPoints.length)
            const point = trackPoints[pointIndex] || trackPoints[0]
            return {
                abbreviation: driver.abbreviation,
                x: point.x,
                y: point.y,
                color: TEAM_COLORS[driver.abbreviation] || '#888',
            }
        })
        setDriverPositions(positions)
    }, [currentLap, lapData, trackPoints, maxLap])

    if (trackPoints.length === 0) return (
        <div style={{ padding: '40px', textAlign: 'center', color: '#555', fontSize: '12px' }}>Loading circuit...</div>
    )

    const xs = trackPoints.map(p => p.x)
    const ys = trackPoints.map(p => p.y)
    const minX = Math.min(...xs), maxX = Math.max(...xs)
    const minY = Math.min(...ys), maxY = Math.max(...ys)

    const norm = (val: number, min: number, max: number, size: number, pad: number) =>
        pad + ((val - min) / (max - min)) * (size - pad * 2)

    // Flip Y axis so track is correct orientation
    const toSvg = (p: TrackPoint) => ({
        x: norm(p.x, minX, maxX, SVG_W, PAD),
        y: SVG_H - norm(p.y, minY, maxY, SVG_H, PAD),
    })

    const svgPoints = trackPoints.map(toSvg)
    const pathD = svgPoints.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') + ' Z'

    const startPoint = svgPoints[0]

    return (
        <div style={{ padding: '20px 32px', borderBottom: '0.5px solid #1a1a1a' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div>
                    <div style={{ fontSize: '10px', color: '#555', letterSpacing: '2px' }}>CIRCUIT REPLAY · BAHRAIN</div>
                    <div style={{ fontSize: '12px', color: '#E24B4A', marginTop: '2px', fontFamily: 'monospace' }}>
                        LAP {currentLap} / {maxLap}
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                        onClick={() => { setCurrentLap(1); setIsPlaying(false) }}
                        style={{ background: '#111', border: '0.5px solid #333', color: '#888', padding: '5px 10px', borderRadius: '4px', fontSize: '11px', cursor: 'pointer' }}
                    >
                        ↩
                    </button>
                    <button
                        onClick={() => setIsPlaying(!isPlaying)}
                        style={{
                            background: isPlaying ? '#1a0505' : '#E24B4A',
                            border: `0.5px solid ${isPlaying ? '#E24B4A' : 'transparent'}`,
                            color: '#fff', padding: '5px 14px', borderRadius: '4px',
                            fontSize: '11px', cursor: 'pointer', fontWeight: 500,
                        }}
                    >
                        {isPlaying ? '⏸ Pause' : '▶ Play'}
                    </button>
                </div>
            </div>

            <input
                type="range" min={1} max={maxLap} value={currentLap}
                onChange={e => setCurrentLap(Number(e.target.value))}
                style={{ width: '100%', marginBottom: '12px', accentColor: '#E24B4A' }}
            />

            <div style={{ background: '#0a0a0a', border: '0.5px solid #1e1e1e', borderRadius: '8px', overflow: 'hidden' }}>
                <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} width="100%" style={{ display: 'block', maxHeight: '320px' }}>
                    <rect width={SVG_W} height={SVG_H} fill="#0a0a0a" />

                    {/* Track outer */}
                    <path d={pathD} fill="none" stroke="#2a2a2a" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
                    {/* Track surface */}
                    <path d={pathD} fill="none" stroke="#1e1e1e" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
                    {/* Track center line */}
                    <path d={pathD} fill="none" stroke="#333" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 6" />

                    {/* Start/Finish checkered marker */}
                    {startPoint && (
                        <g>
                            {[0, 1, 2, 3].map(i => (
                                <rect
                                    key={i}
                                    x={startPoint.x - 6 + (i % 2) * 3}
                                    y={startPoint.y - 8 + Math.floor(i / 2) * 4}
                                    width={3} height={4}
                                    fill={i % 2 === 0 ? '#fff' : '#000'}
                                />
                            ))}
                            {[0, 1, 2, 3].map(i => (
                                <rect
                                    key={i + 4}
                                    x={startPoint.x - 6 + ((i + 1) % 2) * 3}
                                    y={startPoint.y + Math.floor(i / 2) * 4}
                                    width={3} height={4}
                                    fill={i % 2 === 0 ? '#fff' : '#000'}
                                />
                            ))}
                            <text x={startPoint.x + 6} y={startPoint.y + 4} fill="#888" fontSize="7" fontFamily="monospace">S/F</text>
                        </g>
                    )}

                    {/* Driver dots */}
                    {driverPositions.map((driver) => {
                        const pos = toSvg({ x: driver.x, y: driver.y })
                        return (
                            <g key={driver.abbreviation}>
                                <circle cx={pos.x} cy={pos.y} r="5" fill={driver.color} opacity="0.9" />
                                <circle cx={pos.x} cy={pos.y} r="3" fill={driver.color} />
                                <text x={pos.x + 7} y={pos.y + 3} fill={driver.color} fontSize="7" fontFamily="monospace" fontWeight="bold">
                                    {driver.abbreviation}
                                </text>
                            </g>
                        )
                    })}
                </svg>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
                {driverPositions.map(d => (
                    <div key={d.abbreviation} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: d.color }} />
                        <span style={{ fontSize: '10px', color: '#555' }}>{d.abbreviation}</span>
                    </div>
                ))}
            </div>
        </div>
    )
}