import React, { useState, useEffect } from 'react'
import { io } from 'socket.io-client'

const STAGES = [
    { id: 'subfinder', name: 'Subfinder', icon: '🔍', description: 'Discovering subdomains...' },
    { id: 'httpx', name: 'Httpx', icon: '✅', description: 'Probing live hosts...' },
    { id: 'katana', name: 'Katana', icon: '🕷️', description: 'Crawling URLs...' },
    { id: 'ffuf', name: 'Ffuf', icon: '🎯', description: 'Fuzzing endpoints...' }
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

    useEffect(() => {
        // Initialize WebSocket connection
        const newSocket = io('http://localhost:5000')
        setSocket(newSocket)

        newSocket.on('connect', () => {
            addLog('Connected to server', 'info')
            // Start the scan
            newSocket.emit('start_scan', { domain })
        })

        newSocket.on('scan_progress', (data) => {
            setCurrentStage(data.stage)
            setProgress(data.progress)
            setStats(data.stats)
            addLog(data.message, data.type || 'info')
        })

        newSocket.on('scan_complete', (results) => {
            addLog('Scan completed successfully!', 'success')
            setProgress(100)
            setTimeout(() => {
                onComplete(results)
            }, 1500)
        })

        newSocket.on('scan_error', (error) => {
            addLog(`Error: ${error.message}`, 'error')
        })

        return () => {
            newSocket.close()
        }
    }, [domain])

    const addLog = (message, type = 'info') => {
        const timestamp = new Date().toLocaleTimeString()
        setLogs(prev => [...prev, { timestamp, message, type }])
    }

    const getLogColor = (type) => {
        switch (type) {
            case 'success': return 'var(--success)'
            case 'error': return 'var(--error)'
            case 'warning': return 'var(--warning)'
            default: return 'var(--text-secondary)'
        }
    }

    return (
        <div className="scan-progress fade-in">
            {/* Header */}
            <div className="card mb-xl">
                <div className="flex items-center justify-between mb-lg">
                    <div>
                        <h2 className="text-2xl font-bold mb-sm">Scanning: {domain}</h2>
                        <p className="text-secondary">
                            {STAGES[currentStage]?.description || 'Initializing...'}
                        </p>
                    </div>
                    <div className="pulse" style={{ fontSize: '3rem' }}>
                        {STAGES[currentStage]?.icon || '⏳'}
                    </div>
                </div>

                {/* Overall Progress */}
                <div className="mb-lg">
                    <div className="flex items-center justify-between mb-sm">
                        <span className="text-sm font-medium">Overall Progress</span>
                        <span className="text-sm font-bold">{Math.round(progress)}%</span>
                    </div>
                    <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${progress}%` }}></div>
                    </div>
                </div>

                {/* Stage Progress */}
                <div className="stages-grid" style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: 'var(--spacing-md)'
                }}>
                    {STAGES.map((stage, index) => (
                        <div
                            key={stage.id}
                            className={`stage-card ${index === currentStage ? 'active' : ''} ${index < currentStage ? 'completed' : ''}`}
                            style={{
                                padding: 'var(--spacing-md)',
                                background: index < currentStage ? 'rgba(16, 185, 129, 0.1)' :
                                    index === currentStage ? 'rgba(0, 217, 255, 0.1)' :
                                        'var(--bg-tertiary)',
                                border: `1px solid ${index === currentStage ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                                borderRadius: 'var(--radius-md)',
                                textAlign: 'center',
                                transition: 'all var(--transition-base)'
                            }}
                        >
                            <div style={{ fontSize: '1.5rem', marginBottom: 'var(--spacing-xs)' }}>
                                {index < currentStage ? '✓' : stage.icon}
                            </div>
                            <div className="text-sm font-medium">{stage.name}</div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-2">
                {/* Stats */}
                <div className="card">
                    <h3 className="text-lg font-semibold mb-lg">Live Statistics</h3>
                    <div className="stats-grid" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                        <div className="stat-item" style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: 'var(--spacing-sm)',
                            background: 'var(--bg-tertiary)',
                            borderRadius: 'var(--radius-sm)'
                        }}>
                            <span className="text-sm text-secondary">Subdomains Found</span>
                            <span className="text-xl font-bold" style={{ color: 'var(--accent-primary)' }}>
                                {stats.subdomains}
                            </span>
                        </div>

                        <div className="stat-item" style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: 'var(--spacing-sm)',
                            background: 'var(--bg-tertiary)',
                            borderRadius: 'var(--radius-sm)'
                        }}>
                            <span className="text-sm text-secondary">Live Hosts</span>
                            <span className="text-xl font-bold" style={{ color: 'var(--success)' }}>
                                {stats.liveHosts}
                            </span>
                        </div>

                        <div className="stat-item" style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: 'var(--spacing-sm)',
                            background: 'var(--bg-tertiary)',
                            borderRadius: 'var(--radius-sm)'
                        }}>
                            <span className="text-sm text-secondary">URLs Crawled</span>
                            <span className="text-xl font-bold" style={{ color: 'var(--warning)' }}>
                                {stats.urls}
                            </span>
                        </div>

                        <div className="stat-item" style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: 'var(--spacing-sm)',
                            background: 'var(--bg-tertiary)',
                            borderRadius: 'var(--radius-sm)'
                        }}>
                            <span className="text-sm text-secondary">Active Endpoints</span>
                            <span className="text-xl font-bold" style={{ color: 'var(--error)' }}>
                                {stats.endpoints}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Live Logs */}
                <div className="card">
                    <h3 className="text-lg font-semibold mb-lg">Activity Log</h3>
                    <div className="logs-container" style={{
                        maxHeight: '400px',
                        overflowY: 'auto',
                        background: 'var(--bg-primary)',
                        borderRadius: 'var(--radius-sm)',
                        padding: 'var(--spacing-sm)',
                        fontFamily: 'monospace',
                        fontSize: '0.75rem'
                    }}>
                        {logs.length === 0 ? (
                            <div className="text-secondary">Waiting for scan to start...</div>
                        ) : (
                            logs.map((log, index) => (
                                <div key={index} className="log-entry" style={{
                                    marginBottom: 'var(--spacing-xs)',
                                    color: getLogColor(log.type)
                                }}>
                                    <span style={{ color: 'var(--text-tertiary)' }}>[{log.timestamp}]</span> {log.message}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ScanProgress
