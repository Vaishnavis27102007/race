const TEAM_COLORS: Record<string, string> = {
    VER: '#ee141c', PER: '#ee141c',
    HAM: '#27F4D2', RUS: '#27F4D2',
    LEC: '#E8002D', SAI: '#E8002D',
    NOR: '#FF8000', PIA: '#FF8000',
    ALO: '#358C75', STR: '#358C75',
    MAG: '#B6BABD', BOT: '#B6BABD',
    ZHO: '#B6BABD', TSU: '#354B98',
    ALB: '#1868DB', OCO: '#FF87BC',
    GAS: '#FF87BC', HUL: '#B6BABD',
    RIC: '#354B98', SAR: '#1868DB',
}

const HELMET_COLORS: Record<string, { primary: string; secondary: string }> = {
    VER: { primary: '#1a1a2e', secondary: '#3671C6' },
    HAM: { primary: '#27F4D2', secondary: '#000' },
    LEC: { primary: '#E8002D', secondary: '#fff' },
    NOR: { primary: '#FF8000', secondary: '#000' },
    SAI: { primary: '#E8002D', secondary: '#FFD700' },
    RUS: { primary: '#27F4D2', secondary: '#000' },
    PER: { primary: '#3671C6', secondary: '#FFD700' },
    ALO: { primary: '#358C75', secondary: '#006400' },
    PIA: { primary: '#FF8000', secondary: '#000' },
    STR: { primary: '#358C75', secondary: '#fff' },
    MAG: { primary: '#B6BABD', secondary: '#E8002D' },
    BOT: { primary: '#000', secondary: '#B6BABD' },
    ZHO: { primary: '#B6BABD', secondary: '#000' },
    TSU: { primary: '#354B98', secondary: '#fff' },
    ALB: { primary: '#1868DB', secondary: '#fff' },
    OCO: { primary: '#FF87BC', secondary: '#0033CC' },
    GAS: { primary: '#FF87BC', secondary: '#0033CC' },
    HUL: { primary: '#B6BABD', secondary: '#E8002D' },
    RIC: { primary: '#354B98', secondary: '#FFD700' },
    SAR: { primary: '#1868DB', secondary: '#fff' },
}

export default function DriverAvatar({ abbreviation, size = 120 }: { abbreviation: string; size?: number }) {
    const suitColor = TEAM_COLORS[abbreviation] || '#333'
    const helmet = HELMET_COLORS[abbreviation] || { primary: '#333', secondary: '#fff' }

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 120 120"
            style={{ display: 'block', margin: '0 auto' }}
        >
            {/* Background circle */}
            <circle cx="60" cy="60" r="58" fill="#111" stroke={suitColor} strokeWidth="2" />

            {/* Body / race suit */}
            <ellipse cx="60" cy="95" rx="32" ry="28" fill={suitColor} opacity="0.9" />

            {/* Suit collar */}
            <ellipse cx="60" cy="72" rx="14" ry="8" fill={suitColor} />

            {/* Neck */}
            <rect x="53" y="62" width="14" height="12" rx="4" fill="#c8a882" />

            {/* Helmet base */}
            <ellipse cx="60" cy="52" rx="24" ry="22" fill={helmet.primary} />

            {/* Helmet top */}
            <ellipse cx="60" cy="38" rx="22" ry="16" fill={helmet.primary} />

            {/* Visor */}
            <path
                d="M40,50 Q60,38 80,50 Q80,60 60,62 Q40,60 40,50 Z"
                fill={helmet.secondary}
                opacity="0.85"
            />

            {/* Visor shine */}
            <path
                d="M44,48 Q55,42 70,47"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.5"
                opacity="0.4"
            />

            {/* Helmet stripe */}
            <path
                d="M38,46 Q60,34 82,46"
                fill="none"
                stroke={helmet.secondary}
                strokeWidth="3"
                opacity="0.6"
            />

            {/* Arms */}
            <ellipse cx="28" cy="88" rx="10" ry="18" fill={suitColor} opacity="0.9" transform="rotate(-15 28 88)" />
            <ellipse cx="92" cy="88" rx="10" ry="18" fill={suitColor} opacity="0.9" transform="rotate(15 92 88)" />

            {/* Gloves */}
            <ellipse cx="22" cy="100" rx="8" ry="6" fill="#222" transform="rotate(-15 22 100)" />
            <ellipse cx="98" cy="100" rx="8" ry="6" fill="#222" transform="rotate(15 98 100)" />

            {/* Suit logo area */}
            <rect x="50" y="78" width="20" height="12" rx="2" fill={helmet.secondary} opacity="0.3" />

            {/* Driver abbreviation */}
            <text
                x="60"
                y="108"
                textAnchor="middle"
                fill="#fff"
                fontSize="9"
                fontFamily="monospace"
                fontWeight="bold"
                opacity="0.8"
            >
                {abbreviation}
            </text>
        </svg>
    )
}