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
    const [modules, setModules] = useState(MODULES)
    const [socket, setSocket] = useState(null)
    const [currentStage, setCurrentStage] = useState(-1)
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
        setCurrentStage(0)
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
            setCurrentStage(data.stage)
            if (data.stats) {
                setStats(data.stats)
            }
            addLog(data.message, data.type || 'info')
        })

        newSocket.on('scan_complete', (results) => {
            addLog('━'.repeat(70), 'separator')
            addLog('✅ Reconnaissance completed successfully!', 'success')
            addLog('', 'separator')
            addLog('📊 Final Results:', 'info')
            addLog(`   • Subdomains: ${results.subdomains?.length || 0}`, 'info')
            addLog(`   • Live Hosts: ${results.liveHosts?.length || 0}`, 'info')
            addLog(`   • URLs: ${results.urls?.length || 0}`, 'info')
            addLog(`   • Endpoints: ${results.endpoints?.length || 0}`, 'info')
            addLog('', 'separator')
            addLog(`💾 Results saved to: ${results.scan_dir}`, 'info')
            addLog('━'.repeat(70), 'separator')
            setIsScanning(false)
            setCurrentStage(-1)
            newSocket.close()
        })

        newSocket.on('scan_error', (error) => {
            addLog('━'.repeat(70), 'separator')
            addLog(`❌ Scan failed: ${error.message}`, 'error')
            addLog('━'.repeat(70), 'separator')
            setIsScanning(false)
            setCurrentStage(-1)
            newSocket.close()
        })
    }

    const handleClear = () => {
        setLogs([])
        addLog('━'.repeat(70), 'separator')
        addLog('🎯 ReconHub - Terminal Cleared', 'info')
        addLog('━'.repeat(70), 'separator')
        addLog('', 'separator')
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
                    <span className="badge badge-info">Native Python v2.0</span>
                </div>
            </header>

            {/* Main Content */}
            <main style={{
                flex: 1,
                padding: 'var(--spacing-lg)',
                display: 'grid',
                gridTemplateColumns: '300px 1fr',
                gap: 'var(--spacing-lg)',
                maxWidth: '1800px',
                width: '100%',
                margin: '0 auto'
            }}>
                {/* Left Panel - Controls */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
                    {/* Input Card */}
                    <div className="card">
                        <h3 className="text-lg font-semibold mb-md">Target Domain</h3>
                        <input
                            type="text"
                            className="input mb-md"
                            placeholder="example.com"
                            value={domain}
                            onChange={(e) => setDomain(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && !isScanning && handleStartScan()}
                            disabled={isScanning}
                        />
                        <div className="flex gap-sm">
                            <button
                                onClick={handleStartScan}
                                disabled={isScanning}
                                className="btn btn-primary"
                                style={{ flex: 1 }}
                            >
                                {isScanning ? '⏳ Running...' : '🚀 START'}
                            </button>
                            <button
                                onClick={handleClear}
                                disabled={isScanning}
                                className="btn btn-secondary"
                            >
                                🗑️
                            </button>
                        </div>
                    </div>

                    {/* Module Selection */}
                    <div className="card">
                        <div className="flex items-center justify-between mb-md">
                            <h3 className="text-lg font-semibold">Modules</h3>
                            <button
                                onClick={toggleAll}
                                disabled={isScanning}
                                className="btn btn-secondary text-sm"
                            >
                                {modules.every(m => m.enabled) ? 'Disable All' : 'Enable All'}
                            </button>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
                            {modules.map((module) => (
                                <label
                                    key={module.id}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 'var(--spacing-sm)',
                                        padding: 'var(--spacing-sm)',
                                        background: module.enabled ? 'rgba(0, 217, 255, 0.1)' : 'var(--bg-tertiary)',
                                        border: `1px solid ${module.enabled ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                                        borderRadius: 'var(--radius-md)',
                                        cursor: isScanning ? 'not-allowed' : 'pointer',
                                        opacity: isScanning ? 0.6 : 1,
                                        transition: 'all var(--transition-base)'
                                    }}
                                >
                                    <input
                                        type="checkbox"
                                        checked={module.enabled}
                                        onChange={() => toggleModule(module.id)}
                                        disabled={isScanning}
                                        style={{ cursor: isScanning ? 'not-allowed' : 'pointer' }}
                                    />
                                    <span style={{ fontSize: '1.25rem' }}>{module.icon}</span>
                                    <span className="text-sm font-medium" style={{ flex: 1 }}>
                                        {module.name}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Live Stats */}
                    <div className="card">
                        <h3 className="text-lg font-semibold mb-md">Live Stats</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
                            {[
                                { label: 'Subdomains', value: stats.subdomains, color: '#00d9ff' },
                                { label: 'Live Hosts', value: stats.liveHosts, color: '#10b981' },
                                { label: 'URLs', value: stats.urls, color: '#f59e0b' },
                                { label: 'Endpoints', value: stats.endpoints, color: '#ef4444' }
                            ].map((stat, idx) => (
                                <div key={idx} style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: 'var(--spacing-xs) var(--spacing-sm)',
                                    background: 'var(--bg-tertiary)',
                                    borderRadius: 'var(--radius-sm)'
                                }}>
                                    <span className="text-sm" style={{ color: '#94a3b8' }}>{stat.label}</span>
                                    <span className="text-xl font-bold" style={{ color: stat.color }}>
                                        {stat.value}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Right Panel - Terminal */}
                <div className="card" style={{
                    display: 'flex',
                    flexDirection: 'column',
                    height: 'calc(100vh - 180px)'
                }}>
                    {/* Terminal Header */}
                    <div className="flex items-center justify-between mb-md" style={{
                        paddingBottom: 'var(--spacing-sm)',
                        borderBottom: '1px solid var(--border-color)'
                    }}>
                        <div className="flex items-center gap-md">
                            <h3 className="text-lg font-semibold">📟 Terminal Output</h3>
                            {isScanning && <span className="pulse" style={{ color: 'var(--accent-primary)' }}>●</span>}
                        </div>
                        <div className="flex gap-xs">
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ef4444' }}></div>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#f59e0b' }}></div>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#10b981' }}></div>
                        </div>
                    </div>

                    {/* Terminal Content */}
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
                </div>
            </main>
        </div>
    )
}

export default App
