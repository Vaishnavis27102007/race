'use client'

import { useRef, useState, Suspense } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { OrbitControls, Html } from '@react-three/drei'
import * as THREE from 'three'

const RACES = [
    { round: 1, name: 'Bahrain GP', date: '2 Mar', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', lat: 26.0325, lon: 50.5106, id: 1, available: true },
    { round: 2, name: 'Saudi Arabian GP', date: '9 Mar', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', lat: 21.6319, lon: 39.1044, id: 2, available: false },
    { round: 3, name: 'Australian GP', date: '24 Mar', winner: 'Sainz', team: 'Ferrari', teamColor: '#E8002D', lat: -37.8497, lon: 144.968, id: 3, available: false },
    { round: 4, name: 'Japanese GP', date: '7 Apr', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', lat: 34.8431, lon: 136.541, id: 4, available: false },
    { round: 5, name: 'Chinese GP', date: '21 Apr', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', lat: 31.3389, lon: 121.220, id: 5, available: false },
    { round: 6, name: 'Miami GP', date: '5 May', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', lat: 25.9581, lon: -80.2389, id: 6, available: false },
    { round: 7, name: 'Emilia Romagna GP', date: '19 May', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', lat: 44.3439, lon: 11.7167, id: 7, available: false },
    { round: 8, name: 'Monaco GP', date: '26 May', winner: 'Leclerc', team: 'Ferrari', teamColor: '#E8002D', lat: 43.7347, lon: 7.4206, id: 8, available: false },
    { round: 9, name: 'Canadian GP', date: '9 Jun', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', lat: 45.5017, lon: -73.5228, id: 9, available: false },
    { round: 10, name: 'Spanish GP', date: '23 Jun', winner: 'Verstappen', team: 'Red Bull', teamColor: '#3671C6', lat: 41.57, lon: 2.2611, id: 10, available: false },
    { round: 11, name: 'Austrian GP', date: '30 Jun', winner: 'Norris', team: 'McLaren', teamColor: '#FF8000', lat: 47.2197, lon: 14.7647, id: 11, available: false },
    { round: 12, name: 'British GP', date: '7 Jul', winner: 'Hamilton', team: 'Mercedes', teamColor: '#27F4D2', lat: 52.0786, lon: -1.0169, id: 12, available: false },
]

function latLonToVector3(lat: number, lon: number, radius: number) {
    const phi = (90 - lat) * (Math.PI / 180)
    const theta = (lon + 180) * (Math.PI / 180)
    return new THREE.Vector3(
        -radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta)
    )
}

function Globe() {
    const meshRef = useRef<THREE.Mesh>(null)
    const texture = useLoader(THREE.TextureLoader, 'https://unpkg.com/three-globe@2.24.4/example/img/earth-dark.jpg')
    const bumpMap = useLoader(THREE.TextureLoader, 'https://unpkg.com/three-globe@2.24.4/example/img/earth-topology.png')

    useFrame((_, delta) => {
        if (meshRef.current) {
            meshRef.current.rotation.y += delta * 0.05
        }
    })

    return (
        <mesh ref={meshRef}>
            <sphereGeometry args={[2, 64, 64]} />
            <meshPhongMaterial map={texture} bumpMap={bumpMap} bumpScale={0.05} />
        </mesh>
    )
}

function RacePin({ race, onHover, onLeave, onClick }: {
    race: typeof RACES[0]
    onHover: (race: typeof RACES[0]) => void
    onLeave: () => void
    onClick: (race: typeof RACES[0]) => void
}) {
    const pos = latLonToVector3(race.lat, race.lon, 2.05)
    const meshRef = useRef<THREE.Mesh>(null)

    return (
        <mesh
            ref={meshRef}
            position={pos}
            onPointerEnter={() => onHover(race)}
            onPointerLeave={onLeave}
            onClick={() => onClick(race)}
        >
            <sphereGeometry args={[0.04, 16, 16]} />
            <meshBasicMaterial color={race.available ? '#E24B4A' : '#555'} />
        </mesh>
    )
}

function PinRing({ race }: { race: typeof RACES[0] }) {
    const pos = latLonToVector3(race.lat, race.lon, 2.06)
    const ref = useRef<THREE.Mesh>(null)

    useFrame(({ clock }) => {
        if (ref.current && race.available) {
            const scale = 1 + Math.sin(clock.getElapsedTime() * 3) * 0.3
            ref.current.scale.setScalar(scale)
        }
    })

    if (!race.available) return null

    return (
        <mesh ref={ref} position={pos}>
            <ringGeometry args={[0.05, 0.07, 32]} />
            <meshBasicMaterial color="#E24B4A" transparent opacity={0.6} side={THREE.DoubleSide} />
        </mesh>
    )
}

function Scene({ onRaceClick }: { onRaceClick: (race: typeof RACES[0]) => void }) {
    const [hoveredRace, setHoveredRace] = useState<typeof RACES[0] | null>(null)

    return (
        <>
            <ambientLight intensity={0.4} />
            <directionalLight position={[5, 3, 5]} intensity={1.2} />
            <pointLight position={[-5, -3, -5]} intensity={0.3} />

            <Globe />

            {RACES.map(race => (
                <group key={race.round}>
                    <RacePin
                        race={race}
                        onHover={setHoveredRace}
                        onLeave={() => setHoveredRace(null)}
                        onClick={onRaceClick}
                    />
                    <PinRing race={race} />
                </group>
            ))}

            {hoveredRace && (
                <Html position={latLonToVector3(hoveredRace.lat, hoveredRace.lon, 2.3)} center>
                    <div style={{
                        background: 'rgba(10,10,10,0.95)',
                        border: `0.5px solid ${hoveredRace.available ? '#E24B4A' : '#333'}`,
                        borderRadius: '8px',
                        padding: '12px 16px',
                        minWidth: '180px',
                        pointerEvents: 'none',
                    }}>
                        <div style={{ fontSize: '9px', color: '#E24B4A', letterSpacing: '2px', marginBottom: '4px' }}>
                            ROUND {hoveredRace.round} · {hoveredRace.date}
                        </div>
                        <div style={{ fontSize: '14px', fontWeight: 500, color: '#fff', marginBottom: '6px' }}>
                            {hoveredRace.name}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: hoveredRace.teamColor }} />
                            <span style={{ fontSize: '11px', color: '#aaa' }}>{hoveredRace.winner}</span>
                            <span style={{ fontSize: '11px', color: hoveredRace.teamColor, marginLeft: 'auto' }}>{hoveredRace.team}</span>
                        </div>
                        {hoveredRace.available && (
                            <div style={{ fontSize: '10px', color: '#39B54A', marginTop: '8px', letterSpacing: '1px' }}>
                                Click to explore →
                            </div>
                        )}
                    </div>
                </Html>
            )}

            <OrbitControls
                enableZoom={true}
                enablePan={false}
                minDistance={3}
                maxDistance={8}
                autoRotate={true}
                autoRotateSpeed={0.5}
            />
        </>
    )
}

export default function RaceGlobe() {
    const [selectedRace, setSelectedRace] = useState<typeof RACES[0] | null>(null)

    const handleRaceClick = (race: typeof RACES[0]) => {
        if (race.available) {
            window.location.href = `/race/${race.id}`
        }
    }

    return (
        <div style={{ width: '100%', height: '600px', position: 'relative' }}>
            <Canvas camera={{ position: [0, 0, 5], fov: 45 }}>
                <Suspense fallback={null}>
                    <Scene onRaceClick={handleRaceClick} />
                </Suspense>
            </Canvas>

            <div style={{
                position: 'absolute',
                bottom: '20px',
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                gap: '16px',
                fontSize: '11px',
                color: '#555',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#E24B4A' }} />
                    Available
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#555' }} />
                    Coming Soon
                </div>
            </div>
        </div>
    )
}