'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function Navbar() {
    const pathname = usePathname()

    const links = [
        { href: '/', label: 'Home' },
        { href: '/season', label: '2024 Season' },
        { href: '/race/1', label: 'Bahrain GP' },
        { href: '/drivers', label: 'Drivers' },
        { href: '/compare', label: 'Compare' },
    ]

    return (
        <nav style={{
            position: 'sticky',
            top: 0,
            zIndex: 100,
            background: 'rgba(8, 8, 8, 0.95)',
            borderBottom: '0.5px solid #1a1a1a',
            padding: '0 32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: '52px',
            backdropFilter: 'blur(10px)',
        }}>
            <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ width: '8px', height: '8px', background: '#E24B4A', borderRadius: '50%' }} />
                <span style={{ fontSize: '14px', fontWeight: 500, color: '#fff', letterSpacing: '2px' }}>PITWALL</span>
            </Link>

            <div style={{ display: 'flex', gap: '4px' }}>
                {links.map(link => (
                    <Link
                        key={link.href}
                        href={link.href}
                        style={{
                            textDecoration: 'none',
                            padding: '6px 14px',
                            borderRadius: '4px',
                            fontSize: '12px',
                            color: pathname === link.href ? '#E24B4A' : '#666',
                            background: pathname === link.href ? '#1a0505' : 'transparent',
                            border: pathname === link.href ? '0.5px solid #E24B4A' : '0.5px solid transparent',
                            transition: 'all 0.2s',
                        }}
                    >
                        {link.label}
                    </Link>
                ))}
            </div>

            <div style={{ fontSize: '11px', color: '#333', letterSpacing: '1px' }}>
                2024 SEASON
            </div>
        </nav>
    )
}