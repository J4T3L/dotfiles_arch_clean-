from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO, emit
import threading
import os
from pathlib import Path

from recon_engine import ReconEngine

app = Flask(__name__)
app.config['SECRET_KEY'] = 'reconhub-native-secret-2024'
CORS(app, resources={r"/*": {"origins": "*"}})
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')

# Initialize native reconnaissance engine
recon = ReconEngine(output_dir='scans')

# Active scans tracking
active_scans = {}

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'engine': 'native_python',
        'version': '2.0'
    })

@socketio.on('connect')
def handle_connect():
    """Handle client connection"""
    print(f'Client connected: {request.sid}')
    emit('connected', {'message': 'Connected to ReconHub Native server'})

@socketio.on('disconnect')
def handle_disconnect():
    """Handle client disconnection"""
    print(f'Client disconnected: {request.sid}')

@socketio.on('start_scan')
def handle_start_scan(data):
    """Handle scan start request"""
    domain = data.get('domain')
    client_id = request.sid
    
    if not domain:
        emit('scan_error', {'message': 'No domain provided'})
        return
    
    # Sanitize domain: remove protocol, www, and trailing slashes
    domain = domain.strip()
    domain = domain.replace('https://', '').replace('http://', '')
    domain = domain.rstrip('/')
    if domain.startswith('www.'):
        domain = domain[4:]
    
    print(f'Starting native scan for domain: {domain}')
    emit('scan_progress', {
        'stage': 0,
        'progress': 0,
        'message': 'Initializing native Python reconnaissance...',
        'type': 'info',
        'stats': {'subdomains': 0, 'liveHosts': 0, 'urls': 0, 'endpoints': 0}
    })
    
    # Run scan in background thread
    def run_scan_thread():
        def progress_callback(message, msg_type='info', stage=0, progress=0, stats=None):
            """Callback to send progress updates"""
            if stats is None:
                stats = {'subdomains': 0, 'liveHosts': 0, 'urls': 0, 'endpoints': 0}
            
            socketio.emit('scan_progress', {
                'stage': stage,
                'progress': progress,
                'message': message,
                'type': msg_type,
                'stats': stats
            }, room=client_id)
        
        try:
            result = recon.run_full_scan(domain, progress_callback)
            
            if result['success']:
                socketio.emit('scan_complete', result['results'], room=client_id)
            else:
                socketio.emit('scan_error', {
                    'message': result.get('error', 'Unknown error'),
                    'partial_results': result.get('partial_results')
                }, room=client_id)
        except Exception as e:
            socketio.emit('scan_error', {
                'message': f'Scan failed: {str(e)}'
            }, room=client_id)
    
    # Start scan in background thread
    scan_thread = threading.Thread(target=run_scan_thread)
    scan_thread.daemon = True
    scan_thread.start()
    
    active_scans[client_id] = {
        'domain': domain,
        'thread': scan_thread
    }

@app.route('/api/scans', methods=['GET'])
def list_scans():
    """List all scan directories"""
    scans_dir = Path('scans')
    if not scans_dir.exists():
        return jsonify([])
    
    scans = []
    for scan_dir in scans_dir.iterdir():
        if scan_dir.is_dir():
            results_file = scan_dir / 'results.json'
            if results_file.exists():
                import json
                with open(results_file, 'r') as f:
                    results = json.load(f)
                    scans.append({
                        'domain': results.get('domain'),
                        'timestamp': results.get('timestamp'),
                        'scan_dir': str(scan_dir)
                    })
    
    return jsonify(scans)

@app.route('/api/scan/<path:scan_id>', methods=['GET'])
def get_scan_results(scan_id):
    """Get results for a specific scan"""
    scan_dir = Path('scans') / scan_id
    results_file = scan_dir / 'results.json'
    
    if not results_file.exists():
        return jsonify({'error': 'Scan not found'}), 404
    
    import json
    with open(results_file, 'r') as f:
        results = json.load(f)
    
    return jsonify(results)

if __name__ == '__main__':
    print('🚀 ReconHub Native Backend Server Starting...')
    print('📡 WebSocket server running on http://localhost:5000')
    print('🔧 Using Native Python reconnaissance engine')
    print('   ✅ No external tools required!')
    print('   ✅ Pure Python implementation')
    print('\n🎯 Server ready! Waiting for connections...\n')
    
    # Run with threading
    socketio.run(app, host='0.0.0.0', port=5000, debug=True, allow_unsafe_werkzeug=True)
