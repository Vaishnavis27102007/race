'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import StrategySimulator from '@/components/StrategySimulator'

export default function RaceSimulatorPage() {
    const params = useParams()
    const raceId = Number(params.id)

    return (
        <div style={{ background: '#080808', minHeight: '100vh', color: '#fff', fontFamily: 'sans-serif' }}>
            <div style={{ padding: '24px 24px 0' }}>
                <Link
                    href={`/race/${raceId}`}
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '11px',
                        color: '#8a8a8a',
                        textDecoration: 'none',
                        border: '0.5px solid #2b2b2b',
                        padding: '8px 10px',
                        borderRadius: '6px',
                    }}
                >
                    ← Back to race page
                </Link>
            </div>

            <div style={{ padding: '16px 24px 0', borderBottom: '0.5px solid #1a1a1a' }}>
                <div style={{ fontSize: '10px', color: '#E24B4A', letterSpacing: '2px', marginBottom: '6px' }}>
                    RACE STRATEGY LAB
                </div>
                <div style={{ fontSize: '28px', fontWeight: 500, marginBottom: '6px' }}>
                    Virtual Pit Wall Simulator
                </div>
                <div style={{ fontSize: '12px', color: '#666', marginBottom: '16px' }}>
                    Pause the timeline, call the pit window, and see an alternate race outcome.
                </div>
            </div>

            <StrategySimulator raceId={raceId} />
        </div>
    )
}
