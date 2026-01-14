import React, { useState } from 'react'

const TABS = [
    { id: 'subdomains', name: 'Subdomains', icon: '🔍' },
    { id: 'hosts', name: 'Live Hosts', icon: '✅' },
    { id: 'urls', name: 'Crawled URLs', icon: '🕷️' },
    { id: 'endpoints', name: 'Active Endpoints', icon: '🎯' }
]

function ResultsViewer({ results, domain, onNewScan }) {
    const [activeTab, setActiveTab] = useState('subdomains')
    const [searchQuery, setSearchQuery] = useState('')
    const [filterStatus, setFilterStatus] = useState('all') // all, 200, 404, etc.

    const exportResults = (format) => {
        let content = ''
        let filename = `reconhub_${domain}_${new Date().getTime()}`

        if (format === 'json') {
            content = JSON.stringify(results, null, 2)
            filename += '.json'
        } else if (format === 'txt') {
            content = Object.entries(results).map(([key, values]) => {
                return `=== ${key.toUpperCase()} ===\n${Array.isArray(values) ? values.join('\n') : JSON.stringify(values, null, 2)}\n`
            }).join('\n')
            filename += '.txt'
        } else if (format === 'csv') {
            // Simple CSV export for endpoints with status codes
            if (results.endpoints) {
                content = 'URL,Status Code\n' + results.endpoints.map(e => `${e.url},${e.status}`).join('\n')
            }
            filename += '.csv'
        }

        const blob = new Blob([content], { type: 'text/plain' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = filename
        a.click()
        URL.revokeObjectURL(url)
    }

    const filterData = (data) => {
        if (!searchQuery) return data

        const query = searchQuery.toLowerCase()
        return data.filter(item => {
            if (typeof item === 'string') {
                return item.toLowerCase().includes(query)
            }
            if (item.url) {
                return item.url.toLowerCase().includes(query)
            }
            return false
        })
    }

    const getTabData = () => {
        switch (activeTab) {
            case 'subdomains':
                return results?.subdomains || []
            case 'hosts':
                return results?.liveHosts || []
            case 'urls':
                return results?.urls || []
            case 'endpoints':
                return results?.endpoints || []
            default:
                return []
        }
    }

    const renderContent = () => {
        const data = filterData(getTabData())

        if (data.length === 0) {
            return (
                <div style={{ textAlign: 'center', padding: 'var(--spacing-2xl)', color: 'var(--text-secondary)' }}>
                    <div style={{ fontSize: '3rem', marginBottom: 'var(--spacing-md)' }}>📭</div>
                    <p>No results found</p>
                </div>
            )
        }

        if (activeTab === 'endpoints' && data[0]?.url) {
            // Special rendering for endpoints with status codes
            return (
                <div className="endpoints-list">
                    {data.map((endpoint, index) => (
                        <div
                            key={index}
                            className="endpoint-item"
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: 'var(--spacing-sm)',
                                background: 'var(--bg-tertiary)',
                                borderRadius: 'var(--radius-sm)',
                                marginBottom: 'var(--spacing-xs)',
                                borderLeft: `3px solid ${getStatusColor(endpoint.status)}`
                            }}
                        >
                            <code style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                                {endpoint.url}
                            </code>
                            <span className={`badge badge-${getStatusBadge(endpoint.status)}`}>
                                {endpoint.status}
                            </span>
                        </div>
                    ))}
                </div>
            )
        }

        // Default list rendering
        return (
            <div className="results-list">
                {data.map((item, index) => (
                    <div
                        key={index}
                        className="result-item"
                        style={{
                            padding: 'var(--spacing-sm)',
                            background: 'var(--bg-tertiary)',
                            borderRadius: 'var(--radius-sm)',
                            marginBottom: 'var(--spacing-xs)',
                            fontFamily: 'monospace',
                            fontSize: '0.875rem'
                        }}
                    >
                        {typeof item === 'string' ? item : item.url || JSON.stringify(item)}
                    </div>
                ))}
            </div>
        )
    }

    const getStatusColor = (status) => {
        if (status >= 200 && status < 300) return 'var(--success)'
        if (status >= 300 && status < 400) return 'var(--info)'
        if (status >= 400 && status < 500) return 'var(--warning)'
        if (status >= 500) return 'var(--error)'
        return 'var(--text-tertiary)'
    }

    const getStatusBadge = (status) => {
        if (status >= 200 && status < 300) return 'success'
        if (status >= 300 && status < 400) return 'info'
        if (status >= 400 && status < 500) return 'warning'
        if (status >= 500) return 'error'
        return 'info'
    }

    const getSummaryStats = () => {
        return {
            subdomains: results?.subdomains?.length || 0,
            liveHosts: results?.liveHosts?.length || 0,
            urls: results?.urls?.length || 0,
            endpoints: results?.endpoints?.length || 0
        }
    }

    const stats = getSummaryStats()

    return (
        <div className="results-viewer fade-in">
            {/* Header with Stats */}
            <div className="card mb-xl">
                <div className="flex items-center justify-between mb-lg">
                    <div>
                        <h2 className="text-2xl font-bold mb-sm">Scan Results: {domain}</h2>
                        <p className="text-secondary">Scan completed successfully</p>
                    </div>
                    <button onClick={onNewScan} className="btn btn-primary">
                        🚀 New Scan
                    </button>
                </div>

                {/* Summary Stats */}
                <div className="grid grid-cols-4">
                    <div style={{ textAlign: 'center', padding: 'var(--spacing-md)' }}>
                        <div className="text-3xl font-bold mb-sm" style={{ color: 'var(--accent-primary)' }}>
                            {stats.subdomains}
                        </div>
                        <div className="text-sm text-secondary">Subdomains</div>
                    </div>
                    <div style={{ textAlign: 'center', padding: 'var(--spacing-md)' }}>
                        <div className="text-3xl font-bold mb-sm" style={{ color: 'var(--success)' }}>
                            {stats.liveHosts}
                        </div>
                        <div className="text-sm text-secondary">Live Hosts</div>
                    </div>
                    <div style={{ textAlign: 'center', padding: 'var(--spacing-md)' }}>
                        <div className="text-3xl font-bold mb-sm" style={{ color: 'var(--warning)' }}>
                            {stats.urls}
                        </div>
                        <div className="text-sm text-secondary">URLs Crawled</div>
                    </div>
                    <div style={{ textAlign: 'center', padding: 'var(--spacing-md)' }}>
                        <div className="text-3xl font-bold mb-sm" style={{ color: 'var(--error)' }}>
                            {stats.endpoints}
                        </div>
                        <div className="text-sm text-secondary">Active Endpoints</div>
                    </div>
                </div>
            </div>

            {/* Tabs and Controls */}
            <div className="card">
                {/* Tabs */}
                <div className="tabs mb-lg" style={{
                    display: 'flex',
                    gap: 'var(--spacing-sm)',
                    borderBottom: '1px solid var(--border-color)',
                    paddingBottom: 'var(--spacing-sm)'
                }}>
                    {TABS.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
                            style={{
                                padding: 'var(--spacing-sm) var(--spacing-md)',
                                background: activeTab === tab.id ? 'var(--accent-gradient)' : 'transparent',
                                color: activeTab === tab.id ? 'white' : 'var(--text-secondary)',
                                border: 'none',
                                borderRadius: 'var(--radius-md)',
                                cursor: 'pointer',
                                transition: 'all var(--transition-base)',
                                fontWeight: activeTab === tab.id ? '600' : '400',
                                fontSize: '0.875rem'
                            }}
                        >
                            {tab.icon} {tab.name}
                        </button>
                    ))}
                </div>

                {/* Controls */}
                <div className="controls mb-lg" style={{
                    display: 'flex',
                    gap: 'var(--spacing-md)',
                    alignItems: 'center'
                }}>
                    <input
                        type="text"
                        className="input"
                        placeholder="Search results..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ flex: 1 }}
                    />

                    <div className="export-buttons" style={{ display: 'flex', gap: 'var(--spacing-xs)' }}>
                        <button onClick={() => exportResults('json')} className="btn btn-secondary text-sm">
                            📄 JSON
                        </button>
                        <button onClick={() => exportResults('txt')} className="btn btn-secondary text-sm">
                            📝 TXT
                        </button>
                        <button onClick={() => exportResults('csv')} className="btn btn-secondary text-sm">
                            📊 CSV
                        </button>
                    </div>
                </div>

                {/* Results Content */}
                <div className="results-content" style={{
                    maxHeight: '600px',
                    overflowY: 'auto',
                    background: 'var(--bg-primary)',
                    padding: 'var(--spacing-md)',
                    borderRadius: 'var(--radius-md)'
                }}>
                    {renderContent()}
                </div>
            </div>
        </div>
    )
}

export default ResultsViewer
