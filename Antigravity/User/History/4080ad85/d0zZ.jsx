import React, { useState, useEffect, useRef } from 'react'
import { io } from 'socket.io-client'

const STAGES = [
    { id: 'subfinder', name: 'Subfinder', icon: '🔍', description: 'Discovering subdomains...', color: '#00d9ff' },
    { id: 'httpx', name: 'Httpx', icon: '✅', description: 'Probing live hosts...', color: '#10b981' },
    { id: 'katana', name: 'Katana', icon: '🕷️', description: 'Crawling URLs...', color: '#f59e0b' },
    { id: 'ffuf', name: 'Ffuf', icon: '🎯', description: 'Fuzzing endpoints...', color: '#ef4444' }
]

function ScanProgress({ domain, onComplete }) {
    const [currentStage, setCurrentStage] = useState(0)
    const [progress, setProgress] = useState(0)
    const [logs, setLogs] = useState([])
    const [stats, setStats] = useState({
        subdomains: 0,
        liveHosts: 0,
        urls: 0,
        endpoints: 0
    })
    const [socket, setSocket] = useState(null)
    const [isComplete, setIsComplete] = useState(false)
    const logsEndRef = useRef(null)

    const scrollToBottom = () => {
        logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }

    useEffect(() => {
        scrollToBottom()
    }, [logs])

    useEffect(() => {
        // Initialize WebSocket connection
        const newSocket = io('http://localhost:5000')
        setSocket(newSocket)

        newSocket.on('connect', () => {
            addLog('🔌 Connected to ReconHub server', 'success')
            addLog(`🎯 Starting reconnaissance for: ${domain}`, 'info')
            addLog('━'.repeat(60), 'separator')
            // Start the scan
            newSocket.emit('start_scan', { domain })
        })

        newSocket.on('scan_progress', (data) => {
            setCurrentStage(data.stage)
            setProgress(data.progress)
            if (data.stats) {
                setStats(data.stats)
            }
            addLog(data.message, data.type || 'info')
        })

        newSocket.on('scan_complete', (results) => {
            addLog('━'.repeat(60), 'separator')
            addLog('✅ Scan completed successfully!', 'success')
            addLog(`📊 Final Results:`, 'info')
            addLog(`   • Subdomains: ${results.subdomains?.length || 0}`, 'info')
            addLog(`   • Live Hosts: ${results.liveHosts?.length || 0}`, 'info')
            addLog(`   • URLs Crawled: ${results.urls?.length || 0}`, 'info')
            addLog(`   • Active Endpoints: ${results.endpoints?.length || 0}`, 'info')
            setProgress(100)
            setIsComplete(true)
            setTimeout(() => {
                onComplete(results)
            }, 2000)
        })

        newSocket.on('scan_error', (error) => {
            addLog('━'.repeat(60), 'separator')
            addLog(`❌ Error: ${error.message}`, 'error')
            setIsComplete(true)
        })

        return () => {
            newSocket.close()
        }
    }, [domain])

    const addLog = (message, type = 'info') => {
        const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false })
        setLogs(prev => [...prev, { timestamp, message, type }])
    }

    const getLogColor = (type) => {
        switch (type) {
            case 'success': return '#10b981'
            case 'error': return '#ef4444'
            case 'warning': return '#f59e0b'
            case 'separator': return '#64748b'
            default: return '#94a3b8'
        }
    }

    const getLogPrefix = (type) => {
        switch (type) {
            case 'success': return '[✓]'
            case 'error': return '[✗]'
            case 'warning': return '[⚠]'
            case 'separator': return ''
            default: return '[•]'
        }
    }

    return (
        <div className="scan-progress fade-in">
            {/* Header */}
            <div className="card mb-lg">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold mb-sm">
                            {isComplete ? '✅ Scan Complete' : `⚡ Scanning: ${domain}`}
                        </h2>
                        <p className="text-secondary">
                            {STAGES[currentStage]?.description || 'Initializing...'}
                        </p>
                    </div>
                    <div className="pulse" style={{ fontSize: '3rem' }}>
                        {isComplete ? '✅' : STAGES[currentStage]?.icon || '⏳'}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-lg">
                {/* Terminal Output */}
                <div className="card" style={{ gridColumn: 'span 2' }}>
                    <div className="flex items-center justify-between mb-md">
                        <h3 className="text-lg font-semibold">📟 Terminal Output</h3>
                        <div className="flex gap-xs">
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ef4444' }}></div>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#f59e0b' }}></div>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#10b981' }}></div>
                        </div>
                    </div>

                    <div className="terminal-container" style={{
                        maxHeight: '400px',
                        overflowY: 'auto',
                        background: '#0a0e1a',
                        borderRadius: 'var(--radius-md)',
                        padding: 'var(--spacing-md)',
                        fontFamily: "'Fira Code', 'Courier New', monospace",
                        fontSize: '0.875rem',
                        lineHeight: '1.6',
                        border: '1px solid rgba(0, 217, 255, 0.2)'
                    }}>
                        {logs.map((log, index) => (
                            <div
                                key={index}
                                className="log-entry"
                                style={{
                                    marginBottom: '4px',
                                    color: getLogColor(log.type),
                                    display: 'flex',
                                    gap: '8px'
                                }}
                            >
                                {log.type !== 'separator' && (
                                    <span style={{ color: '#64748b', minWidth: '70px' }}>[{log.timestamp}]</span>
                                )}
                                <span style={{ color: getLogColor(log.type), minWidth: '20px' }}>
                                    {getLogPrefix(log.type)}
                                </span>
                                <span style={{ flex: 1 }}>{log.message}</span>
                            </div>
                        ))}
                        <div ref={logsEndRef} />
                    </div>
                </div>

                {/* Live Statistics */}
                <div className="card">
                    <h3 className="text-lg font-semibold mb-lg">📊 Live Statistics</h3>

                    <div className="stats-grid" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                        {/* Subdomains */}
                        <div className="stat-card">
                            <div className="flex items-center justify-between mb-xs">
                                <span className="text-sm" style={{ color: '#94a3b8' }}>🔍 Subdomains Found</span>
                                <span className="text-2xl font-bold" style={{ color: STAGES[0].color }}>
                                    {stats.subdomains}
                                </span>
                            </div>
                            <div className="progress-bar" style={{ height: '4px' }}>
                                <div className="progress-fill" style={{
                                    width: currentStage > 0 ? '100%' : `${progress * 4}%`,
                                    background: STAGES[0].color
                                }}></div>
                            </div>
                        </div>

                        {/* Live Hosts */}
                        <div className="stat-card">
                            <div className="flex items-center justify-between mb-xs">
                                <span className="text-sm" style={{ color: '#94a3b8' }}>✅ Live Hosts</span>
                                <span className="text-2xl font-bold" style={{ color: STAGES[1].color }}>
                                    {stats.liveHosts}
                                </span>
                            </div>
                            <div className="progress-bar" style={{ height: '4px' }}>
                                <div className="progress-fill" style={{
                                    width: currentStage > 1 ? '100%' : currentStage === 1 ? `${(progress - 25) * 4}%` : '0%',
                                    background: STAGES[1].color
                                }}></div>
                            </div>
                        </div>

                        {/* URLs Crawled */}
                        <div className="stat-card">
                            <div className="flex items-center justify-between mb-xs">
                                <span className="text-sm" style={{ color: '#94a3b8' }}>🕷️ URLs Crawled</span>
                                <span className="text-2xl font-bold" style={{ color: STAGES[2].color }}>
                                    {stats.urls}
                                </span>
                            </div>
                            <div className="progress-bar" style={{ height: '4px' }}>
                                <div className="progress-fill" style={{
                                    width: currentStage > 2 ? '100%' : currentStage === 2 ? `${(progress - 50) * 4}%` : '0%',
                                    background: STAGES[2].color
                                }}></div>
                            </div>
                        </div>

                        {/* Active Endpoints */}
                        <div className="stat-card">
                            <div className="flex items-center justify-between mb-xs">
                                <span className="text-sm" style={{ color: '#94a3b8' }}>🎯 Active Endpoints</span>
                                <span className="text-2xl font-bold" style={{ color: STAGES[3].color }}>
                                    {stats.endpoints}
                                </span>
                            </div>
                            <div className="progress-bar" style={{ height: '4px' }}>
                                <div className="progress-fill" style={{
                                    width: currentStage === 3 ? `${(progress - 75) * 4}%` : '0%',
                                    background: STAGES[3].color
                                }}></div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stage Progress */}
                <div className="card">
                    <h3 className="text-lg font-semibold mb-lg">⚙️ Pipeline Status</h3>

                    <div className="stages-list" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                        {STAGES.map((stage, index) => (
                            <div
                                key={stage.id}
                                className="stage-item"
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 'var(--spacing-md)',
                                    padding: 'var(--spacing-sm)',
                                    background: index === currentStage ? 'rgba(0, 217, 255, 0.1)' :
                                        index < currentStage ? 'rgba(16, 185, 129, 0.1)' :
                                            'var(--bg-tertiary)',
                                    border: `1px solid ${index === currentStage ? stage.color : 'var(--border-color)'}`,
                                    borderRadius: 'var(--radius-md)',
                                    transition: 'all var(--transition-base)'
                                }}
                            >
                                <div style={{
                                    fontSize: '1.5rem',
                                    minWidth: '32px',
                                    textAlign: 'center'
                                }}>
                                    {index < currentStage ? '✅' :
                                        index === currentStage ? <span className="pulse">{stage.icon}</span> :
                                            '⏸️'}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div className="font-medium">{stage.name}</div>
                                    <div className="text-sm" style={{ color: '#94a3b8' }}>
                                        {index < currentStage ? 'Completed' :
                                            index === currentStage ? 'Running...' :
                                                'Pending'}
                                    </div>
                                </div>
                                {index === currentStage && (
                                    <div className="pulse" style={{
                                        width: '8px',
                                        height: '8px',
                                        borderRadius: '50%',
                                        background: stage.color,
                                        boxShadow: `0 0 10px ${stage.color}`
                                    }}></div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Overall Progress Bar */}
            <div className="card mt-lg">
                <div className="flex items-center justify-between mb-sm">
                    <span className="text-sm font-medium">Overall Progress</span>
                    <span className="text-sm font-bold">{Math.round(progress)}%</span>
                </div>
                <div className="progress-bar" style={{ height: '12px' }}>
                    <div className="progress-fill" style={{ width: `${progress}%` }}></div>
                </div>
            </div>
        </div>
    )
}

export default ScanProgress
