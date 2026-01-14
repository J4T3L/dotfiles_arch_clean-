import React, { useState } from 'react'

function Dashboard({ onStartScan }) {
    const [domain, setDomain] = useState('')
    const [error, setError] = useState('')

    const validateDomain = (value) => {
        // Basic domain validation
        const domainRegex = /^([a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/
        return domainRegex.test(value)
    }

    const handleSubmit = (e) => {
        e.preventDefault()
        setError('')

        if (!domain.trim()) {
            setError('Please enter a domain')
            return
        }

        if (!validateDomain(domain.trim())) {
            setError('Please enter a valid domain (e.g., example.com)')
            return
        }

        onStartScan(domain.trim())
    }

    const handleQuickScan = (sampleDomain) => {
        setDomain(sampleDomain)
    }

    return (
        <div className="dashboard fade-in">
            {/* Hero Section */}
            <div className="hero" style={{ textAlign: 'center', marginBottom: 'var(--spacing-2xl)' }}>
                <h2 className="text-3xl font-bold mb-md">
                    Web Reconnaissance Platform
                </h2>
                <p className="text-lg text-secondary" style={{ maxWidth: '600px', margin: '0 auto' }}>
                    Automated reconnaissance workflow combining <strong>Subfinder</strong>, <strong>Httpx</strong>,
                    <strong> Katana</strong>, and <strong>Ffuf</strong> for comprehensive web asset discovery
                </p>
            </div>

            {/* Scan Form */}
            <div className="card" style={{ maxWidth: '700px', margin: '0 auto var(--spacing-2xl)' }}>
                <h3 className="text-xl font-semibold mb-lg">Start New Scan</h3>

                <form onSubmit={handleSubmit}>
                    <div className="form-group mb-lg">
                        <label htmlFor="domain" className="text-sm font-medium mb-sm" style={{ display: 'block' }}>
                            Target Domain
                        </label>
                        <input
                            id="domain"
                            type="text"
                            className="input"
                            placeholder="example.com"
                            value={domain}
                            onChange={(e) => {
                                setDomain(e.target.value)
                                setError('')
                            }}
                            autoFocus
                        />
                        {error && (
                            <p className="text-sm mt-sm" style={{ color: 'var(--error)' }}>
                                ⚠️ {error}
                            </p>
                        )}
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                        🚀 Start Reconnaissance
                    </button>
                </form>

                <div className="quick-actions mt-lg" style={{
                    paddingTop: 'var(--spacing-lg)',
                    borderTop: '1px solid var(--border-color)'
                }}>
                    <p className="text-sm text-secondary mb-sm">Quick Examples:</p>
                    <div className="flex gap-sm" style={{ flexWrap: 'wrap' }}>
                        <button
                            type="button"
                            onClick={() => handleQuickScan('testphp.vulnweb.com')}
                            className="btn btn-secondary text-sm"
                        >
                            testphp.vulnweb.com
                        </button>
                        <button
                            type="button"
                            onClick={() => handleQuickScan('example.com')}
                            className="btn btn-secondary text-sm"
                        >
                            example.com
                        </button>
                    </div>
                </div>
            </div>

            {/* Features Grid */}
            <div className="grid grid-cols-4 mt-xl">
                <div className="card">
                    <div className="icon mb-md" style={{ fontSize: '2rem' }}>🔍</div>
                    <h4 className="font-semibold mb-sm">Subfinder</h4>
                    <p className="text-sm text-secondary">
                        Discover subdomains using passive sources
                    </p>
                </div>

                <div className="card">
                    <div className="icon mb-md" style={{ fontSize: '2rem' }}>✅</div>
                    <h4 className="font-semibold mb-sm">Httpx</h4>
                    <p className="text-sm text-secondary">
                        Probe and validate live hosts
                    </p>
                </div>

                <div className="card">
                    <div className="icon mb-md" style={{ fontSize: '2rem' }}>🕷️</div>
                    <h4 className="font-semibold mb-sm">Katana</h4>
                    <p className="text-sm text-secondary">
                        Crawl websites for endpoints and URLs
                    </p>
                </div>

                <div className="card">
                    <div className="icon mb-md" style={{ fontSize: '2rem' }}>🎯</div>
                    <h4 className="font-semibold mb-sm">Ffuf</h4>
                    <p className="text-sm text-secondary">
                        Fuzz and validate active endpoints
                    </p>
                </div>
            </div>

            {/* Workflow Visualization */}
            <div className="card mt-xl">
                <h3 className="text-xl font-semibold mb-lg">Reconnaissance Workflow</h3>
                <div className="workflow" style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 'var(--spacing-md)',
                    flexWrap: 'wrap'
                }}>
                    <div className="workflow-step" style={{ flex: 1, minWidth: '150px' }}>
                        <div className="badge badge-info mb-sm">Step 1</div>
                        <p className="font-medium">Subfinder</p>
                        <p className="text-sm text-secondary">Subdomain Discovery</p>
                    </div>

                    <div style={{ fontSize: '1.5rem', color: 'var(--accent-primary)' }}>→</div>

                    <div className="workflow-step" style={{ flex: 1, minWidth: '150px' }}>
                        <div className="badge badge-success mb-sm">Step 2</div>
                        <p className="font-medium">Httpx</p>
                        <p className="text-sm text-secondary">Live Host Probing</p>
                    </div>

                    <div style={{ fontSize: '1.5rem', color: 'var(--accent-primary)' }}>→</div>

                    <div className="workflow-step" style={{ flex: 1, minWidth: '150px' }}>
                        <div className="badge badge-warning mb-sm">Step 3</div>
                        <p className="font-medium">Katana</p>
                        <p className="text-sm text-secondary">URL Crawling</p>
                    </div>

                    <div style={{ fontSize: '1.5rem', color: 'var(--accent-primary)' }}>→</div>

                    <div className="workflow-step" style={{ flex: 1, minWidth: '150px' }}>
                        <div className="badge badge-error mb-sm">Step 4</div>
                        <p className="font-medium">Ffuf</p>
                        <p className="text-sm text-secondary">Endpoint Fuzzing</p>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Dashboard
