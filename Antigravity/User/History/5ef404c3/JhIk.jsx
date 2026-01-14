import React, { useState, useEffect, useRef } from 'react'
import { io } from 'socket.io-client'

const MODULES = [
    { id: 'subfinder', name: 'Subdomain Discovery', icon: '🔍', enabled: true },
    { id: 'httpx', name: 'HTTP Probing', icon: '✅', enabled: true },
    { id: 'katana', name: 'Web Crawling', icon: '🕷️', enabled: true },
    { id: 'ffuf', name: 'Directory Fuzzing', icon: '🎯', enabled: true }
]

function App() {
    const [domain, setDomain] = useState('')
    const [isScanning, setIsScanning] = useState(false)
    const [logs, setLogs] = useState([])
    const [stats, setStats] = useState({
        subdomains: 0,
        liveHosts: 0,
        urls: 0,
        endpoints: 0
    })
    const [scanResults, setScanResults] = useState(null)
    const [modules, setModules] = useState(MODULES)
    const [socket, setSocket] = useState(null)
    const [showResults, setShowResults] = useState(false)
    const logsEndRef = useRef(null)

    const scrollToBottom = () => {
        logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }

    useEffect(() => {
        scrollToBottom()
    }, [logs])

    useEffect(() => {
        // Initial welcome message
        addLog('━'.repeat(70), 'separator')
        addLog('🎯 ReconHub - Native Python Reconnaissance Tool', 'info')
        addLog('   Self-contained • No external dependencies • Pure Python', 'info')
        addLog('━'.repeat(70), 'separator')
        addLog('', 'separator')
        addLog('Ready. Enter a domain and click START to begin reconnaissance.', 'info')
        addLog('', 'separator')
    }, [])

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

    const toggleModule = (moduleId) => {
        setModules(prev => prev.map(m =>
            m.id === moduleId ? { ...m, enabled: !m.enabled } : m
        ))
    }

    const toggleAll = () => {
        const allEnabled = modules.every(m => m.enabled)
        setModules(prev => prev.map(m => ({ ...m, enabled: !allEnabled })))
    }

    const downloadResults = (type, data) => {
        let content = ''
        let filename = ''

        switch (type) {
            case 'subdomains':
                content = scanResults.subdomains.join('\n')
                filename = `${domain}_subdomains.txt`
                break
            case 'liveHosts':
                content = scanResults.liveHosts.join('\n')
                filename = `${domain}_live_hosts.txt`
                break
            case 'urls':
                content = scanResults.urls.join('\n')
                filename = `${domain}_urls.txt`
                break
            case 'endpoints':
                content = JSON.stringify(scanResults.endpoints, null, 2)
                filename = `${domain}_endpoints.json`
                break
            case 'all':
                content = JSON.stringify(scanResults, null, 2)
                filename = `${domain}_full_results.json`
                break
        }

        const blob = new Blob([content], { type: 'text/plain' })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = filename
        a.click()
        window.URL.revokeObjectURL(url)
    }

    const handleStartScan = () => {
        if (!domain.trim()) {
            addLog('❌ Error: Please enter a domain', 'error')
            return
        }

        const enabledModules = modules.filter(m => m.enabled).map(m => m.id)
        if (enabledModules.length === 0) {
            addLog('❌ Error: Please enable at least one module', 'error')
            return
        }

        setIsScanning(true)
        setShowResults(false)
        setScanResults(null)
        setStats({ subdomains: 0, liveHosts: 0, urls: 0, endpoints: 0 })

        addLog('', 'separator')
        addLog('━'.repeat(70), 'separator')
        addLog(`🚀 Starting reconnaissance for: ${domain}`, 'info')
        addLog(`📋 Enabled modules: ${enabledModules.join(', ')}`, 'info')
        addLog('━'.repeat(70), 'separator')

        // Initialize WebSocket
        const newSocket = io('http://localhost:5000')
        setSocket(newSocket)

        newSocket.on('connect', () => {
            addLog('🔌 Connected to ReconHub server', 'success')
            newSocket.emit('start_scan', { domain, modules: enabledModules })
        })

        newSocket.on('scan_progress', (data) => {
            if (data.stats) {
                setStats(data.stats)
            }
            addLog(data.message, data.type || 'info')
        })

        newSocket.on('scan_complete', (results) => {
            addLog('━'.repeat(70), 'separator')
            addLog('✅ Reconnaissance completed successfully!', 'success')
            addLog('━'.repeat(70), 'separator')
            setScanResults(results)
            setShowResults(true)
            setIsScanning(false)
            newSocket.close()
        })

        newSocket.on('scan_error', (error) => {
            addLog('━'.repeat(70), 'separator')
            addLog(`❌ Scan failed: ${error.message}`, 'error')
            addLog('━'.repeat(70), 'separator')
            setIsScanning(false)
            newSocket.close()
        })
    }

    const handleNewScan = () => {
        setShowResults(false)
        setScanResults(null)
        setLogs([])
        setDomain('')
        addLog('━'.repeat(70), 'separator')
        addLog('🎯 Ready for new scan', 'info')
        addLog('━'.repeat(70), 'separator')
    }

    return (
        <div className="app" style={{
            minHeight: '100vh',
            background: 'var(--bg-primary)',
            display: 'flex',
            flexDirection: 'column'
        }}>
            {/* Header */}
            <header style={{
                background: 'var(--bg-secondary)',
                borderBottom: '1px solid var(--border-color)',
                padding: 'var(--spacing-md) var(--spacing-xl)'
            }}>
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-bold" style={{
                        background: 'var(--accent-gradient)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text'
                    }}>
                        🎯 ReconHub
                    </h1>
                    <span className="badge badge-info">Native Python</span>
                </div>
            </header>

            {/* Main Content */}
            <main style={{
                flex: 1,
                padding: 'var(--spacing-lg)',
                maxWidth: '1400px',
                width: '100%',
                margin: '0 auto'
            }}>
                {/* Controls Row */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: showResults ? '1fr' : '2fr 1fr',
                    gap: 'var(--spacing-md)',
                    marginBottom: 'var(--spacing-md)'
                }}>
                    {/* Input Section */}
                    <div className="card">
                        <div className="flex gap-md items-center">
                            <input
                                type="text"
                                className="input"
                                placeholder="Target domain (e.g., example.com)"
                                value={domain}
                                onChange={(e) => setDomain(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && !isScanning && !showResults && handleStartScan()}
                                disabled={isScanning || showResults}
                                style={{ flex: 1 }}
                            />
                            {showResults ? (
                                <button onClick={handleNewScan} className="btn btn-primary">
                                    🔄 New Scan
                                </button>
                            ) : (
                                <button
                                    onClick={handleStartScan}
                                    disabled={isScanning}
                                    className="btn btn-primary"
                                >
                                    {isScanning ? '⏳ Running...' : '🚀 START'}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Module Selection - Hidden when showing results */}
                    {!showResults && (
                        <div className="card">
                            <div className="flex items-center gap-sm">
                                <span className="text-sm" style={{ color: '#94a3b8', minWidth: '60px' }}>Modules:</span>
                                <div className="flex gap-xs" style={{ flex: 1 }}>
                                    {modules.map((module) => (
                                        <label
                                            key={module.id}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '4px',
                                                padding: '4px 8px',
                                                background: module.enabled ? 'rgba(0, 217, 255, 0.15)' : 'var(--bg-tertiary)',
                                                border: `1px solid ${module.enabled ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                                                borderRadius: 'var(--radius-sm)',
                                                cursor: isScanning ? 'not-allowed' : 'pointer',
                                                fontSize: '0.75rem',
                                                opacity: isScanning ? 0.6 : 1
                                            }}
                                            title={module.name}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={module.enabled}
                                                onChange={() => toggleModule(module.id)}
                                                disabled={isScanning}
                                                style={{ cursor: isScanning ? 'not-allowed' : 'pointer', width: '14px', height: '14px' }}
                                            />
                                            <span>{module.icon}</span>
                                        </label>
                                    ))}
                                </div>
                                <button
                                    onClick={toggleAll}
                                    disabled={isScanning}
                                    className="btn btn-secondary"
                                    style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                                >
                                    All
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Stats Bar - Compact horizontal */}
                <div className="card mb-md" style={{ padding: 'var(--spacing-sm) var(--spacing-md)' }}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-lg">
                            <span className="text-xs" style={{ color: '#64748b', fontWeight: 500 }}>LIVE STATS</span>
                            {[
                                { label: 'Subdomains', value: stats.subdomains, color: '#00d9ff', icon: '🔍' },
                                { label: 'Live', value: stats.liveHosts, color: '#10b981', icon: '✅' },
                                { label: 'URLs', value: stats.urls, color: '#f59e0b', icon: '🕷️' },
                                { label: 'Endpoints', value: stats.endpoints, color: '#ef4444', icon: '🎯' }
                            ].map((stat, idx) => (
                                <div key={idx} className="flex items-center gap-xs">
                                    <span style={{ fontSize: '0.875rem' }}>{stat.icon}</span>
                                    <span className="text-xs" style={{ color: '#94a3b8' }}>{stat.label}:</span>
                                    <span className="text-sm font-bold" style={{ color: stat.color }}>
                                        {stat.value}
                                    </span>
                                </div>
                            ))}
                        </div>
                        {isScanning && <span className="pulse" style={{ color: 'var(--accent-primary)' }}>● RUNNING</span>}
                    </div>
                </div>

                {/* Terminal / Results Container */}
                <div className="card" style={{
                    display: 'flex',
                    flexDirection: 'column',
                    height: 'calc(100vh - 320px)',
                    minHeight: '500px'
                }}>
                    {/* Terminal Header */}
                    <div className="flex items-center justify-between mb-md" style={{
                        paddingBottom: 'var(--spacing-sm)',
                        borderBottom: '1px solid var(--border-color)'
                    }}>
                        <div className="flex items-center gap-md">
                            <h3 className="text-lg font-semibold">{showResults ? '📊 Results' : '📟 Terminal Output'}</h3>
                        </div>
                        <div className="flex gap-xs">
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ef4444' }}></div>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#f59e0b' }}></div>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#10b981' }}></div>
                        </div>
                    </div>

                    {/* Content */}
                    {showResults && scanResults ? (
                        // Results View
                        <div style={{ flex: 1, overflowY: 'auto' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 'var(--spacing-md)' }}>
                                {/* Subdomains */}
                                <div className="card" style={{ background: 'var(--bg-tertiary)' }}>
                                    <div className="flex items-center justify-between mb-sm">
                                        <h4 className="font-semibold">🔍 Subdomains ({scanResults.subdomains?.length || 0})</h4>
                                        {scanResults.subdomains?.length > 0 && (
                                            <button
                                                onClick={() => downloadResults('subdomains')}
                                                className="btn btn-primary"
                                                style={{ fontSize: '0.75rem', padding: '4px 12px' }}
                                            >
                                                📥 Download
                                            </button>
                                        )}
                                    </div>
                                    <div style={{
                                        maxHeight: '200px',
                                        overflowY: 'auto',
                                        fontFamily: 'monospace',
                                        fontSize: '0.75rem',
                                        background: '#0a0e1a',
                                        padding: 'var(--spacing-sm)',
                                        borderRadius: 'var(--radius-sm)'
                                    }}>
                                        {scanResults.subdomains?.slice(0, 50).map((sub, idx) => (
                                            <div key={idx} style={{ color: '#00d9ff', marginBottom: '2px' }}>{sub}</div>
                                        ))}
                                        {scanResults.subdomains?.length > 50 && (
                                            <div style={{ color: '#64748b', marginTop: '8px' }}>
                                                ... and {scanResults.subdomains.length - 50} more
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Live Hosts */}
                                <div className="card" style={{ background: 'var(--bg-tertiary)' }}>
                                    <div className="flex items-center justify-between mb-sm">
                                        <h4 className="font-semibold">✅ Live Hosts ({scanResults.liveHosts?.length || 0})</h4>
                                        {scanResults.liveHosts?.length > 0 && (
                                            <button
                                                onClick={() => downloadResults('liveHosts')}
                                                className="btn btn-primary"
                                                style={{ fontSize: '0.75rem', padding: '4px 12px' }}
                                            >
                                                📥 Download
                                            </button>
                                        )}
                                    </div>
                                    <div style={{
                                        maxHeight: '200px',
                                        overflowY: 'auto',
                                        fontFamily: 'monospace',
                                        fontSize: '0.75rem',
                                        background: '#0a0e1a',
                                        padding: 'var(--spacing-sm)',
                                        borderRadius: 'var(--radius-sm)'
                                    }}>
                                        {scanResults.liveHosts?.slice(0, 50).map((host, idx) => (
                                            <div key={idx} style={{ color: '#10b981', marginBottom: '2px' }}>{host}</div>
                                        ))}
                                        {scanResults.liveHosts?.length > 50 && (
                                            <div style={{ color: '#64748b', marginTop: '8px' }}>
                                                ... and {scanResults.liveHosts.length - 50} more
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* URLs */}
                                <div className="card" style={{ background: 'var(--bg-tertiary)' }}>
                                    <div className="flex items-center justify-between mb-sm">
                                        <h4 className="font-semibold">🕷️ Discovered URLs ({scanResults.urls?.length || 0})</h4>
                                        {scanResults.urls?.length > 0 && (
                                            <button
                                                onClick={() => downloadResults('urls')}
                                                className="btn btn-primary"
                                                style={{ fontSize: '0.75rem', padding: '4px 12px' }}
                                            >
                                                📥 Download
                                            </button>
                                        )}
                                    </div>
                                    <div style={{
                                        maxHeight: '200px',
                                        overflowY: 'auto',
                                        fontFamily: 'monospace',
                                        fontSize: '0.75rem',
                                        background: '#0a0e1a',
                                        padding: 'var(--spacing-sm)',
                                        borderRadius: 'var(--radius-sm)'
                                    }}>
                                        {scanResults.urls?.slice(0, 50).map((url, idx) => (
                                            <div key={idx} style={{ color: '#f59e0b', marginBottom: '2px' }}>{url}</div>
                                        ))}
                                        {scanResults.urls?.length > 50 && (
                                            <div style={{ color: '#64748b', marginTop: '8px' }}>
                                                ... and {scanResults.urls.length - 50} more
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Endpoints */}
                                <div className="card" style={{ background: 'var(--bg-tertiary)' }}>
                                    <div className="flex items-center justify-between mb-sm">
                                        <h4 className="font-semibold">🎯 Active Endpoints ({scanResults.endpoints?.length || 0})</h4>
                                        {scanResults.endpoints?.length > 0 && (
                                            <button
                                                onClick={() => downloadResults('endpoints')}
                                                className="btn btn-primary"
                                                style={{ fontSize: '0.75rem', padding: '4px 12px' }}
                                            >
                                                📥 Download
                                            </button>
                                        )}
                                    </div>
                                    <div style={{
                                        maxHeight: '200px',
                                        overflowY: 'auto',
                                        fontFamily: 'monospace',
                                        fontSize: '0.75rem',
                                        background: '#0a0e1a',
                                        padding: 'var(--spacing-sm)',
                                        borderRadius: 'var(--radius-sm)'
                                    }}>
                                        {scanResults.endpoints?.slice(0, 50).map((ep, idx) => (
                                            <div key={idx} style={{ color: '#ef4444', marginBottom: '2px' }}>
                                                [{ep.status}] {ep.url}
                                            </div>
                                        ))}
                                        {scanResults.endpoints?.length > 50 && (
                                            <div style={{ color: '#64748b', marginTop: '8px' }}>
                                                ... and {scanResults.endpoints.length - 50} more
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Download All Button */}
                            <div className="text-center mt-lg">
                                <button
                                    onClick={() => downloadResults('all')}
                                    className="btn btn-primary"
                                >
                                    📦 Download Complete Results (JSON)
                                </button>
                            </div>
                        </div>
                    ) : (
                        // Terminal View
                        <div style={{
                            flex: 1,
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
                                    style={{
                                        marginBottom: '2px',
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
                    )}
                </div>
            </main>
        </div>
    )
}

export default App
