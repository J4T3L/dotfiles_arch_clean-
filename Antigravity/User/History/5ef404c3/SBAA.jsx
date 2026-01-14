import React, { useState } from 'react'
import Dashboard from './components/Dashboard'
import ScanProgress from './components/ScanProgress'
import ResultsViewer from './components/ResultsViewer'

function App() {
    const [currentView, setCurrentView] = useState('dashboard') // dashboard, scanning, results
    const [scanData, setScanData] = useState(null)
    const [scanResults, setScanResults] = useState(null)

    const handleStartScan = (domain) => {
        setScanData({ domain, startTime: new Date() })
        setCurrentView('scanning')
    }

    const handleScanComplete = (results) => {
        setScanResults(results)
        setCurrentView('results')
    }

    const handleBackToDashboard = () => {
        setCurrentView('dashboard')
        setScanData(null)
        setScanResults(null)
    }

    return (
        <div className="app">
            {/* Header */}
            <header className="header">
                <div className="container">
                    <div className="flex items-center justify-between" style={{ padding: 'var(--spacing-lg) 0' }}>
                        <div className="flex items-center gap-md">
                            <div className="logo">
                                <h1 className="text-2xl font-bold" style={{
                                    background: 'var(--accent-gradient)',
                                    WebkitBackgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent',
                                    backgroundClip: 'text'
                                }}>
                                    🎯 ReconHub
                                </h1>
                            </div>
                            <span className="badge badge-info">v1.0</span>
                        </div>
                        <nav className="flex gap-md">
                            {currentView !== 'dashboard' && (
                                <button onClick={handleBackToDashboard} className="btn btn-secondary">
                                    ← Back to Dashboard
                                </button>
                            )}
                        </nav>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="container" style={{ paddingTop: 'var(--spacing-xl)', paddingBottom: 'var(--spacing-2xl)' }}>
                {currentView === 'dashboard' && (
                    <Dashboard onStartScan={handleStartScan} />
                )}

                {currentView === 'scanning' && (
                    <ScanProgress
                        domain={scanData.domain}
                        onComplete={handleScanComplete}
                    />
                )}

                {currentView === 'results' && (
                    <ResultsViewer
                        results={scanResults}
                        domain={scanData.domain}
                        onNewScan={handleBackToDashboard}
                    />
                )}
            </main>

            {/* Footer */}
            <footer style={{
                textAlign: 'center',
                padding: 'var(--spacing-xl) 0',
                color: 'var(--text-tertiary)',
                fontSize: '0.875rem'
            }}>
                <div className="container">
                    <p>ReconHub - Powered by Subfinder, Httpx, Katana & Ffuf</p>
                </div>
            </footer>

            <style jsx>{`
        .app {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }

        .header {
          background: var(--bg-secondary);
          border-bottom: 1px solid var(--border-color);
          position: sticky;
          top: 0;
          z-index: 100;
          backdrop-filter: blur(10px);
        }

        main {
          flex: 1;
        }
      `}</style>
        </div>
    )
}

export default App
