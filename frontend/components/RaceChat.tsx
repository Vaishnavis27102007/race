'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface Message {
    role: 'user' | 'assistant'
    content: string
}

const SUGGESTED_QUESTIONS = [
    "Why did Verstappen win Bahrain 2024?",
    "What was the key strategy decision?",
    "Which driver had the best tire management?",
    "Explain the undercut that changed the race",
]

export default function RaceChat({ raceContext }: { raceContext: string }) {
    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState('')
    const [loading, setLoading] = useState(false)

    const sendMessage = async (text: string) => {
        if (!text.trim() || loading) return
        console.log('API Key:', process.env.NEXT_PUBLIC_GROQ_API_KEY)

        const userMessage: Message = { role: 'user', content: text }
        setMessages(prev => [...prev, userMessage])
        setInput('')
        setLoading(true)

        try {
            const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${process.env.NEXT_PUBLIC_GROQ_API_KEY}`,
                },
                body: JSON.stringify({
                    model: 'llama-3.1-8b-instant',
                    messages: [
                        {
                            role: 'system',
                            content: `You are PitWall AI, an expert F1 race engineer analyst. 
              You have access to the following race data:
              ${raceContext}
              
              Answer questions about this race concisely and technically. 
              Use real F1 engineering terminology. Keep answers under  150 words.
              Focus on data-driven insights.`,
                        },
                        ...messages,
                        userMessage,
                    ],
                    max_tokens: 300,
                    temperature: 0.7,
                }),
            })

            const data = await response.json()
            const assistantMessage: Message = {
                role: 'assistant',
                content: data.choices[0].message.content,
            }
            setMessages(prev => [...prev, assistantMessage])
        } catch (error) {
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: 'Connection error. Please check your API key and try again.',
            }])
        } finally {
            setLoading(false)
        }
    }

    return (
        <div style={{ padding: '24px 32px', borderBottom: '0.5px solid #1a1a1a' }}>
            <div style={{ fontSize: '10px', color: '#E24B4A', letterSpacing: '2px', marginBottom: '4px' }}>PITWALL AI</div>
            <div style={{ fontSize: '12px', color: '#555', marginBottom: '16px' }}>Ask anything about this race</div>

            {/* Suggested questions */}
            {messages.length === 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                    {SUGGESTED_QUESTIONS.map((q, i) => (
                        <button
                            key={i}
                            onClick={() => sendMessage(q)}
                            style={{
                                background: '#111',
                                border: '0.5px solid #2a2a2a',
                                color: '#888',
                                padding: '8px 12px',
                                borderRadius: '4px',
                                fontSize: '11px',
                                cursor: 'pointer',
                                textAlign: 'left',
                            }}
                        >
                            {q}
                        </button>
                    ))}
                </div>
            )}

            {/* Messages */}
            <div style={{
                maxHeight: '320px',
                overflowY: 'auto',
                marginBottom: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
            }}>
                <AnimatePresence>
                    {messages.map((msg, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            style={{
                                display: 'flex',
                                justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                            }}
                        >
                            <div style={{
                                maxWidth: '80%',
                                padding: '12px 16px',
                                borderRadius: msg.role === 'user' ? '12px 12px 0 12px' : '0 12px 12px 12px',
                                background: msg.role === 'user' ? '#1a0505' : '#111',
                                border: `0.5px solid ${msg.role === 'user' ? '#E24B4A' : '#222'}`,
                                borderLeft: msg.role === 'assistant' ? '2px solid #E24B4A' : undefined,
                                fontSize: '13px',
                                lineHeight: '1.7',
                                color: msg.role === 'user' ? '#fff' : '#ccc',
                            }}>
                                {msg.role === 'assistant' && (
                                    <div style={{ fontSize: '9px', color: '#E24B4A', letterSpacing: '2px', marginBottom: '6px' }}>
                                        PITWALL AI
                                    </div>
                                )}
                                {msg.content}
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>

                {loading && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        style={{ display: 'flex', gap: '4px', padding: '12px 16px' }}
                    >
                        {[0, 1, 2].map(i => (
                            <div
                                key={i}
                                style={{
                                    width: '6px',
                                    height: '6px',
                                    background: '#E24B4A',
                                    borderRadius: '50%',
                                    animation: `bounce 0.8s ease ${i * 0.15}s infinite`,
                                }}
                            />
                        ))}
                    </motion.div>
                )}
            </div>

            {/* Input */}
            <div style={{ display: 'flex', gap: '8px' }}>
                <input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
                    placeholder="Ask about strategy, pace, tire management..."
                    style={{
                        flex: 1,
                        background: '#111',
                        border: '0.5px solid #2a2a2a',
                        borderRadius: '6px',
                        padding: '10px 14px',
                        color: '#fff',
                        fontSize: '13px',
                        outline: 'none',
                    }}
                />
                <button
                    onClick={() => sendMessage(input)}
                    disabled={loading}
                    style={{
                        background: '#E24B4A',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '10px 20px',
                        color: '#fff',
                        fontSize: '12px',
                        cursor: 'pointer',
                        fontWeight: 500,
                        opacity: loading ? 0.5 : 1,
                    }}
                >
                    Ask
                </button>
            </div>

            <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
      `}</style>
        </div>
    )
}