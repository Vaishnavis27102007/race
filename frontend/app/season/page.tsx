'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ComposableMap, Geographies, Geography, Marker } from 'react-simple-maps'
import Link from 'next/link'

const GEO_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json'

const RACES = [
    { round: 1, name: 'Bahrain Grand Prix', short: 'Bahrain', date: '2 Mar', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', coordinates: [50.5106, 26.0325] as [number, number], id: 1, available: true },
    { round: 2, name: 'Saudi Arabian Grand Prix', short: 'Saudi Arabia', date: '9 Mar', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', coordinates: [39.1044, 21.6319] as [number, number], id: 2, available: false },
    { round: 3, name: 'Australian Grand Prix', short: 'Australia', date: '24 Mar', winner: 'Sainz', team: 'Ferrari', teamColor: '#E8002D', coordinates: [144.968, -37.8497] as [number, number], id: 3, available: false },
    { round: 4, name: 'Japanese Grand Prix', short: 'Japan', date: '7 Apr', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', coordinates: [136.541, 34.8431] as [number, number], id: 4, available: false },
    { round: 5, name: 'Chinese Grand Prix', short: 'China', date: '21 Apr', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', coordinates: [121.220, 31.3389] as [number, number], id: 5, available: false },
    { round: 6, name: 'Miami Grand Prix', short: 'Miami', date: '5 May', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', coordinates: [-80.2389, 25.9581] as [number, number], id: 6, available: false },
    { round: 7, name: 'Emilia Romagna Grand Prix', short: 'Imola', date: '19 May', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', coordinates: [11.7167, 44.3439] as [number, number], id: 7, available: false },
    { round: 8, name: 'Monaco Grand Prix', short: 'Monaco', date: '26 May', winner: 'Leclerc', team: 'Ferrari', teamColor: '#E8002D', coordinates: [7.4206, 43.7347] as [number, number], id: 8, available: false },
    { round: 9, name: 'Canadian Grand Prix', short: 'Canada', date: '9 Jun', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', coordinates: [-73.5228, 45.5017] as [number, number], id: 9, available: false },
    { round: 10, name: 'Spanish Grand Prix', short: 'Spain', date: '23 Jun', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', coordinates: [2.2611, 41.57] as [number, number], id: 10, available: false },
    { round: 11, name: 'Austrian Grand Prix', short: 'Austria', date: '30 Jun', winner: 'Norris', team: 'McLaren', teamColor: '#FF8000', coordinates: [14.7647, 47.2197] as [number, number], id: 11, available: false },
    { round: 12, name: 'British Grand Prix', short: 'Silverstone', date: '7 Jul', winner: 'Hamilton', team: 'Mercedes', teamColor: '#27F4D2', coordinates: [-1.0169, 52.0786] as [number, number], id: 12, available: false },
    { round: 13, name: 'Hungarian Grand Prix', short: 'Hungary', date: '21 Jul', winner: 'Norris', team: 'McLaren', teamColor: '#FF8000', coordinates: [19.2486, 47.5830] as [number, number], id: 13, available: false },
    { round: 14, name: 'Belgian Grand Prix', short: 'Belgium', date: '28 Jul', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', coordinates: [5.9714, 50.4372] as [number, number], id: 14, available: false },
    { round: 15, name: 'Dutch Grand Prix', short: 'Netherlands', date: '25 Aug', winner: 'Norris', team: 'McLaren', teamColor: '#FF8000', coordinates: [4.5407, 52.3888] as [number, number], id: 15, available: false },
    { round: 16, name: 'Italian Grand Prix', short: 'Monza', date: '1 Sep', winner: 'Leclerc', team: 'Ferrari', teamColor: '#E8002D', coordinates: [9.2890, 45.6156] as [number, number], id: 16, available: false },
    { round: 17, name: 'Azerbaijan Grand Prix', short: 'Baku', date: '15 Sep', winner: 'Piastri', team: 'McLaren', teamColor: '#FF8000', coordinates: [49.8671, 40.3725] as [number, number], id: 17, available: false },
    { round: 18, name: 'Singapore Grand Prix', short: 'Singapore', date: '22 Sep', winner: 'Norris', team: 'McLaren', teamColor: '#FF8000', coordinates: [103.8198, 1.3521] as [number, number], id: 18, available: false },
    { round: 19, name: 'United States Grand Prix', short: 'Austin', date: '20 Oct', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', coordinates: [-97.6414, 30.1328] as [number, number], id: 19, available: false },
    { round: 20, name: 'Mexico City Grand Prix', short: 'Mexico', date: '27 Oct', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', coordinates: [-99.0907, 19.4042] as [number, number], id: 20, available: false },
    { round: 21, name: 'São Paulo Grand Prix', short: 'Brazil', date: '3 Nov', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', coordinates: [-46.6977, -23.7036] as [number, number], id: 21, available: false },
    { round: 22, name: 'Las Vegas Grand Prix', short: 'Las Vegas', date: '23 Nov', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', coordinates: [-115.1728, 36.1699] as [number, number], id: 22, available: false },
    { round: 23, name: 'Qatar Grand Prix', short: 'Qatar', date: '1 Dec', winner: 'Norris', team: 'McLaren', teamColor: '#FF8000', coordinates: [51.4536, 25.4920] as [number, number], id: 23, available: false },
    { round: 24, name: 'Abu Dhabi Grand Prix', short: 'Abu Dhabi', date: '8 Dec', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', coordinates: [54.6031, 24.4672] as [number, number], id: 24, available: false },
]

export default function SeasonPage() {
    const [hoveredRace, setHoveredRace] = useState<typeof RACES[0] | null>(null)
    const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 })

    return (
        <div style={{ background: '#080808', minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif' }}>

            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ padding: '40px 32px 24px', borderBottom: '0.5px solid #1a1a1a' }}
            >
                <div style={{ fontSize: '10px', color: '#E24B4A', letterSpacing: '3px', marginBottom: '8px' }}>FORMULA 1</div>
                <div style={{ fontSize: '36px', fontWeight: 500, marginBottom: '6px' }}>2024 World Championship</div>
                <div style={{ fontSize: '13px', color: '#555' }}>
                    Hover a pin to preview · Click red pins to explore race data · 24 rounds
                </div>

                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                    style={{
                        marginTop: '20px',
                        background: '#0f0505',
                        border: '0.5px solid #2a0a0a',
                        borderLeft: '3px solid #E24B4A',
                        padding: '14px 18px',
                        borderRadius: '0 8px 8px 0',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '14px',
                    }}
                >
                    <div style={{ fontSize: '20px' }}>🏆</div>
                    <div>
                        <div style={{ fontSize: '10px', color: '#E24B4A', letterSpacing: '2px', marginBottom: '2px' }}>2024 WORLD CHAMPION</div>
                        <div style={{ fontSize: '16px', fontWeight: 500 }}>Max Verstappen · Red Bull Racing</div>
                    </div>
                </motion.div>
            </motion.div>

            {/* Map */}
            <div style={{ position: 'relative', padding: '0 16px' }}>
                <ComposableMap
                    projection="geoMercator"
                    projectionConfig={{ scale: 140, center: [20, 10] }}
                    style={{ width: '100%', height: '580px' }}
                >
                    <Geographies geography={GEO_URL}>
                        {({ geographies }) =>
                            geographies.map(geo => (
                                <Geography
                                    key={geo.rsmKey}
                                    geography={geo}
                                    fill="#1e1e1e"
                                    stroke="#2e2e2e"
                                    strokeWidth={0.5}
                                    style={{
                                        default: { outline: 'none' },
                                        hover: { fill: '#222', outline: 'none' },
                                        pressed: { outline: 'none' },
                                    }} />
                            ))
                        }
                    </Geographies>

                    {RACES.map((race, i) => (
                        <Marker
                            key={race.round}
                            coordinates={race.coordinates}
                            onMouseEnter={(e: any) => {
                                setHoveredRace(race)
                                setTooltipPos({ x: e.clientX, y: e.clientY })
                            }}
                            onMouseLeave={() => setHoveredRace(null)}
                            onMouseMove={(e: any) => setTooltipPos({ x: e.clientX, y: e.clientY })}
                            onClick={() => { if (race.available) window.location.href = `/race/${race.id}` }}
                            style={{ cursor: race.available ? 'pointer' : 'default' }}
                        >
                            <motion.g
                                initial={{ scale: 0, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ delay: i * 0.05, duration: 0.3 }}
                            >
                                {race.available ? (
                                    <>
                                        <circle r={6} fill="#E24B4A" />
                                        <motion.circle
                                            r={10}
                                            fill="none"
                                            stroke="#E24B4A"
                                            strokeWidth={1}
                                            animate={{ r: [8, 14], opacity: [0.8, 0] }}
                                            transition={{ duration: 1.5, repeat: Infinity }}
                                        />
                                    </>
                                ) : (
                                    <circle r={4} fill="#444" stroke="#555" strokeWidth={0.5} />
                                )}
                            </motion.g>
                        </Marker>
                    ))}
                </ComposableMap>

                {/* Tooltip */}
                <AnimatePresence>
                    {hoveredRace && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            style={{
                                position: 'fixed',
                                left: tooltipPos.x + 16,
                                top: tooltipPos.y - 80,
                                background: 'rgba(10,10,10,0.98)',
                                border: `0.5px solid ${hoveredRace.available ? '#E24B4A' : '#333'}`,
                                borderRadius: '8px',
                                padding: '12px 16px',
                                minWidth: '200px',
                                pointerEvents: 'none',
                                zIndex: 1000,
                            }}
                        >
                            <div style={{ fontSize: '9px', color: '#E24B4A', letterSpacing: '2px', marginBottom: '4px' }}>
                                ROUND {hoveredRace.round} · {hoveredRace.date}
                            </div>
                            <div style={{ fontSize: '14px', fontWeight: 500, color: '#fff', marginBottom: '8px' }}>
                                {hoveredRace.name}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: hoveredRace.teamColor }} />
                                <span style={{ fontSize: '11px', color: '#aaa' }}>{hoveredRace.winner}</span>
                                <span style={{ fontSize: '11px', color: hoveredRace.teamColor, marginLeft: 'auto' }}>{hoveredRace.team}</span>
                            </div>
                            {hoveredRace.available ? (
                                <div style={{ fontSize: '10px', color: '#39B54A', marginTop: '8px', letterSpacing: '1px' }}>
                                    Click to explore →
                                </div>
                            ) : (
                                <div style={{ fontSize: '10px', color: '#555', marginTop: '8px' }}>Coming soon</div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Legend */}
            <div style={{ padding: '12px 32px', borderTop: '0.5px solid #1a1a1a', display: 'flex', gap: '20px', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#E24B4A' }} />
                    <span style={{ fontSize: '11px', color: '#888' }}>Available</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#444' }} />
                    <span style={{ fontSize: '11px', color: '#555' }}>Coming Soon</span>
                </div>
                <span style={{ fontSize: '11px', color: '#333', marginLeft: 'auto' }}>
                    {RACES.filter(r => r.available).length} of {RACES.length} races available
                </span>
            </div>

        </div>
    )
}