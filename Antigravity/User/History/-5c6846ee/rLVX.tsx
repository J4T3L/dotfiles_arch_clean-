'use client';

import { useEffect, useRef, useState } from 'react';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import '@tensorflow/tfjs';
import { motion } from 'framer-motion';

interface Detection {
    class: string;
    score: number;
    bbox: [number, number, number, number];
}

export default function ObjectDetector() {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [model, setModel] = useState<cocoSsd.ObjectDetection | null>(null);
    const [isDetecting, setIsDetecting] = useState(false);
    const [detections, setDetections] = useState<Detection[]>([]);
    const [fps, setFps] = useState(0);
    const [error, setError] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [history, setHistory] = useState<Array<{ object: string; confidence: number; timestamp: string }>>([]);
    const animationFrameId = useRef<number>();
    const lastFrameTime = useRef<number>(Date.now());
    const frameCount = useRef<number>(0);
    const detectedObjects = useRef<Set<string>>(new Set());

    // Load COCO-SSD Model
    useEffect(() => {
        const loadModel = async () => {
            try {
                setLoading(true);
                const loadedModel = await cocoSsd.load();
                setModel(loadedModel);
                setLoading(false);
            } catch (err) {
                setError('Gagal memuat model deteksi objek');
                setLoading(false);
                console.error(err);
            }
        };

        loadModel();
    }, []);

    // Start Camera
    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'environment',
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                }
            });

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.onloadedmetadata = () => {
                    videoRef.current?.play();
                    setIsDetecting(true);
                };
            }
        } catch (err) {
            setError('Gagal mengakses kamera. Pastikan izin kamera sudah diberikan.');
            console.error(err);
        }
    };

    // Stop Camera
    const stopCamera = () => {
        if (videoRef.current?.srcObject) {
            const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
            tracks.forEach(track => track.stop());
            videoRef.current.srcObject = null;
        }
        setIsDetecting(false);
        setDetections([]);
        if (animationFrameId.current) {
            cancelAnimationFrame(animationFrameId.current);
        }
    };

    // Draw Detection Boxes
    const drawDetections = (predictions: Detection[]) => {
        const canvas = canvasRef.current;
        const video = videoRef.current;

        if (!canvas || !video) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Set canvas size to match video
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        // Clear previous drawings
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Color palette for different object categories
        const getColorForObject = (className: string): { box: string; accent: string; bg: string[] } => {
            const colorMap: { [key: string]: { box: string; accent: string; bg: string[] } } = {
                // People & Animals
                'person': { box: '#3b82f6', accent: '#60a5fa', bg: ['#3b82f6', '#2563eb'] },
                'cat': { box: '#f59e0b', accent: '#fbbf24', bg: ['#f59e0b', '#d97706'] },
                'dog': { box: '#f59e0b', accent: '#fbbf24', bg: ['#f59e0b', '#d97706'] },
                'bird': { box: '#10b981', accent: '#34d399', bg: ['#10b981', '#059669'] },

                // Electronics
                'cell phone': { box: '#8b5cf6', accent: '#a78bfa', bg: ['#8b5cf6', '#7c3aed'] },
                'laptop': { box: '#8b5cf6', accent: '#a78bfa', bg: ['#8b5cf6', '#7c3aed'] },
                'tv': { box: '#6366f1', accent: '#818cf8', bg: ['#6366f1', '#4f46e5'] },
                'keyboard': { box: '#6366f1', accent: '#818cf8', bg: ['#6366f1', '#4f46e5'] },
                'mouse': { box: '#6366f1', accent: '#818cf8', bg: ['#6366f1', '#4f46e5'] },

                // Vehicles
                'car': { box: '#ef4444', accent: '#f87171', bg: ['#ef4444', '#dc2626'] },
                'motorcycle': { box: '#ef4444', accent: '#f87171', bg: ['#ef4444', '#dc2626'] },
                'bicycle': { box: '#14b8a6', accent: '#2dd4bf', bg: ['#14b8a6', '#0d9488'] },
                'bus': { box: '#ef4444', accent: '#f87171', bg: ['#ef4444', '#dc2626'] },
                'truck': { box: '#ef4444', accent: '#f87171', bg: ['#ef4444', '#dc2626'] },

                // Food & Kitchen
                'bottle': { box: '#06b6d4', accent: '#22d3ee', bg: ['#06b6d4', '#0891b2'] },
                'cup': { box: '#06b6d4', accent: '#22d3ee', bg: ['#06b6d4', '#0891b2'] },
                'bowl': { box: '#06b6d4', accent: '#22d3ee', bg: ['#06b6d4', '#0891b2'] },
                'banana': { box: '#eab308', accent: '#facc15', bg: ['#eab308', '#ca8a04'] },
                'apple': { box: '#dc2626', accent: '#f87171', bg: ['#dc2626', '#b91c1c'] },
                'pizza': { box: '#f97316', accent: '#fb923c', bg: ['#f97316', '#ea580c'] },

                // Furniture
                'chair': { box: '#a855f7', accent: '#c084fc', bg: ['#a855f7', '#9333ea'] },
                'couch': { box: '#a855f7', accent: '#c084fc', bg: ['#a855f7', '#9333ea'] },
                'bed': { box: '#a855f7', accent: '#c084fc', bg: ['#a855f7', '#9333ea'] },
                'dining table': { box: '#a855f7', accent: '#c084fc', bg: ['#a855f7', '#9333ea'] },
            };

            return colorMap[className] || { box: '#ec4899', accent: '#f472b6', bg: ['#ec4899', '#db2777'] };
        };

        // Draw each detection
        predictions.forEach((prediction) => {
            const [x, y, width, height] = prediction.bbox;
            const score = (prediction.score * 100).toFixed(1);
            const colors = getColorForObject(prediction.class);

            // Draw shadow for depth
            ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
            ctx.shadowBlur = 10;
            ctx.shadowOffsetX = 3;
            ctx.shadowOffsetY = 3;

            // Draw bounding box with dynamic color
            ctx.strokeStyle = colors.box;
            ctx.lineWidth = 4;
            ctx.strokeRect(x, y, width, height);

            // Reset shadow
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0;

            // Draw label background
            const label = `${prediction.class} ${score}%`;
            ctx.font = 'bold 20px Inter, sans-serif';
            const textWidth = ctx.measureText(label).width;
            const textHeight = 28;
            const padding = 12;

            // Gradient background for label
            const gradient = ctx.createLinearGradient(x, y - textHeight - padding, x + textWidth + padding * 2, y);
            gradient.addColorStop(0, colors.bg[0]);
            gradient.addColorStop(1, colors.bg[1]);

            ctx.fillStyle = gradient;
            ctx.fillRect(x, y - textHeight - padding, textWidth + padding * 2, textHeight + padding);

            // Draw label text with shadow for better readability
            ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
            ctx.shadowBlur = 4;
            ctx.fillStyle = '#ffffff';
            ctx.fillText(label, x + padding, y - 8);

            // Reset shadow
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;

            // Draw corner accents with accent color
            const cornerLength = 20;
            ctx.strokeStyle = colors.accent;
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';

            // Top-left corner
            ctx.beginPath();
            ctx.moveTo(x, y + cornerLength);
            ctx.lineTo(x, y);
            ctx.lineTo(x + cornerLength, y);
            ctx.stroke();

            // Top-right corner
            ctx.beginPath();
            ctx.moveTo(x + width - cornerLength, y);
            ctx.lineTo(x + width, y);
            ctx.lineTo(x + width, y + cornerLength);
            ctx.stroke();

            // Bottom-left corner
            ctx.beginPath();
            ctx.moveTo(x, y + height - cornerLength);
            ctx.lineTo(x, y + height);
            ctx.lineTo(x + cornerLength, y + height);
            ctx.stroke();

            // Bottom-right corner
            ctx.beginPath();
            ctx.moveTo(x + width - cornerLength, y + height);
            ctx.lineTo(x + width, y + height);
            ctx.lineTo(x + width, y + height - cornerLength);
            ctx.stroke();

            // Draw small confidence indicator
            const confidenceBarWidth = 60;
            const confidenceBarHeight = 6;
            const confidenceX = x + width - confidenceBarWidth - 10;
            const confidenceY = y + height - confidenceBarHeight - 10;

            // Background bar
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.fillRect(confidenceX, confidenceY, confidenceBarWidth, confidenceBarHeight);

            // Confidence fill
            const confidenceFill = (prediction.score * confidenceBarWidth);
            const confGradient = ctx.createLinearGradient(confidenceX, 0, confidenceX + confidenceBarWidth, 0);
            confGradient.addColorStop(0, colors.bg[0]);
            confGradient.addColorStop(1, colors.accent);
            ctx.fillStyle = confGradient;
            ctx.fillRect(confidenceX, confidenceY, confidenceFill, confidenceBarHeight);
        });
    };

    // Detection Loop
    const detect = async () => {
        if (!model || !videoRef.current || !isDetecting) return;

        const predictions = await model.detect(videoRef.current);
        setDetections(predictions as Detection[]);
        drawDetections(predictions as Detection[]);

        // Add to history (only new detections)
        predictions.forEach((pred) => {
            const key = `${pred.class}-${Math.floor(pred.score * 100)}`;
            if (!detectedObjects.current.has(key)) {
                detectedObjects.current.add(key);
                const now = new Date();
                const timeStr = now.toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                });

                setHistory(prev => [{
                    object: pred.class,
                    confidence: pred.score,
                    timestamp: timeStr
                }, ...prev].slice(0, 50)); // Keep last 50 detections
            }
        });

        // Calculate FPS
        frameCount.current++;
        const currentTime = Date.now();
        const elapsed = currentTime - lastFrameTime.current;

        if (elapsed >= 1000) {
            setFps(Math.round((frameCount.current * 1000) / elapsed));
            frameCount.current = 0;
            lastFrameTime.current = currentTime;
        }

        animationFrameId.current = requestAnimationFrame(detect);
    };

    // Start/Stop Detection
    useEffect(() => {
        if (isDetecting && model) {
            detect();
        }

        return () => {
            if (animationFrameId.current) {
                cancelAnimationFrame(animationFrameId.current);
            }
        };
    }, [isDetecting, model]);

    return (
        <div className="w-full max-w-7xl mx-auto px-4 py-8">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: -30 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center mb-10"
            >
                <motion.h1
                    className="heading-cyber mb-4"
                    animate={{
                        backgroundPosition: ['0% 50%', '100% 50%', '0% 50%']
                    }}
                    transition={{
                        duration: 5,
                        repeat: Infinity,
                        ease: "linear"
                    }}
                    style={{ backgroundSize: '200% auto' }}
                >
                    AI Object Detector
                </motion.h1>
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="text-lg font-medium"
                    style={{ color: 'var(--color-text-secondary)' }}
                >
                    🚀 Deteksi Objek Real-Time Powered by TensorFlow.js
                </motion.p>
            </motion.div>

            {/* Error Message */}
            {error && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="card-cyber mb-6"
                    style={{
                        borderColor: 'var(--color-error)',
                        backgroundColor: 'rgba(255, 0, 110, 0.1)'
                    }}
                >
                    <div className="flex items-center gap-3">
                        <span className="text-3xl">⚠️</span>
                        <p className="text-red-400 font-semibold">{error}</p>
                    </div>
                </motion.div>
            )}

            {/* Loading State */}
            {loading && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="glass-strong rounded-3xl text-center py-16"
                >
                    <div className="loader-cyber mx-auto mb-6"></div>
                    <h3 className="text-2xl font-bold mb-2 text-cyber">Loading AI Model...</h3>
                    <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                        Initializing TensorFlow.js COCO-SSD • Please wait
                    </p>
                </motion.div>
            )}

            {/* Camera View */}
            {!loading && (
                <div className="grid lg:grid-cols-5 gap-8">
                    {/* Video Container - Left Side */}
                    <div className="lg:col-span-2">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="relative rounded-3xl overflow-hidden neon-border glow-cyber sticky top-4"
                            style={{ aspectRatio: '4/3', backgroundColor: 'var(--color-bg-card)' }}
                        >
                            <video
                                ref={videoRef}
                                className="w-full h-full object-cover"
                                playsInline
                                muted
                            />
                            <canvas
                                ref={canvasRef}
                                className="absolute top-0 left-0 w-full h-full"
                            />

                            {/* FPS Counter */}
                            {isDetecting && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="absolute top-4 right-4 badge-success px-4 py-2"
                                >
                                    <span className="text-cyber font-bold">{fps} FPS</span>
                                </motion.div>
                            )}

                            {/* Status Badge */}
                            <div className={`absolute top-4 left-4 ${isDetecting ? 'badge-success pulse-neon' : 'badge-cyber'} px-4 py-2`}>
                                <div className={`w-2 h-2 rounded-full ${isDetecting ? 'bg-green-400' : 'bg-gray-400'} mr-2 inline-block`} />
                                <span className="font-bold">
                                    {isDetecting ? 'ACTIVE' : 'STANDBY'}
                                </span>
                            </div>
                        </motion.div>
                    </div>

                    {/* Right Panel - Stats & Controls */}
                    <div className="lg:col-span-3">
                        {/* Controls */}
                        <motion.div
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="card-cyber mb-6"
                        >
                            <div className="flex items-center justify-between flex-wrap gap-4">
                                <div className="flex-1">
                                    <h3 className="heading-md mb-2">Control Center</h3>
                                    <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                                        {isDetecting ? '✨ AI is actively scanning for objects' : '⚡ Ready to start detection'}
                                    </p>
                                </div>
                                {!isDetecting ? (
                                    <button
                                        onClick={startCamera}
                                        className="btn-cyber"
                                        disabled={!model}
                                    >
                                        🎥 Start Detection
                                    </button>
                                ) : (
                                    <button
                                        onClick={stopCamera}
                                        className="btn-outline"
                                    >
                                        ⏹️ Stop
                                    </button>
                                )}
                            </div>
                        </motion.div>

                        {/* Objek Terdeteksi Panel */}
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="card-cyber mb-6"
                        >
                            <div className="flex items-center gap-3 mb-4">
                                <span className="text-3xl">🎯</span>
                                <h3 className="heading-md">Detected Objects</h3>
                            </div>

                            {detections.length === 0 ? (
                                <div className="text-center py-8">
                                    <div className="text-5xl mb-3 opacity-30">🔍</div>
                                    <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                                        {isDetecting ? 'Scanning for objects...' : 'Start detection to see results'}
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
                                    {detections.map((detection, index) => (
                                        <motion.div
                                            key={index}
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: index * 0.03 }}
                                            className="glass-modern rounded-xl p-4 hover:scale-105 transition-transform"
                                        >
                                            <div className="flex justify-between items-center mb-2">
                                                <span className="font-bold capitalize text-lg text-cyber">
                                                    {detection.class}
                                                </span>
                                                <span className="text-neon font-bold text-sm">
                                                    {(detection.score * 100).toFixed(1)}%
                                                </span>
                                            </div>
                                            <div className="w-full bg-black/40 rounded-full h-2 overflow-hidden">
                                                <motion.div
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${detection.score * 100}%` }}
                                                    transition={{ duration: 0.5 }}
                                                    className="h-2 rounded-full"
                                                    style={{
                                                        background: 'linear-gradient(90deg, #e94560, #00d9ff)'
                                                    }}
                                                />
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            )}

                            {/* Stats Summary */}
                            <div className="mt-6 pt-4 border-t border-white/10 grid grid-cols-2 gap-4">
                                <div className="stat-card">
                                    <p className="text-xs mb-2 uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                                        Total Objects
                                    </p>
                                    <p className="font-black text-4xl text-cyber">
                                        {detections.length}
                                    </p>
                                </div>
                                <div className="stat-card">
                                    <p className="text-xs mb-2 uppercase tracking-wider" style={{ color: 'var(--color-text-muted)' }}>
                                        Frame Rate
                                    </p>
                                    <p className="font-black text-4xl text-neon">
                                        {fps}
                                    </p>
                                </div>
                            </div>
                        </motion.div>

                        {/* Grid for Description and History */}
                        <div className="grid lg:grid-cols-2 gap-6">
                            {/* Description Card */}
                            <motion.div
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.1 }}
                                className="card-glass"
                            >
                                {/* <h4 className="font-semibold mb-3 flex items-center gap-2">
                                    <span className="text-2xl">📷</span>
                                    <span>Tentang Aplikasi</span>
                                </h4> */}
                                <div className="text-sm space-y-3" style={{ color: 'var(--color-text-secondary)' }}>
                                    <p>
                                        <strong className="text-white">Object Detector AI</strong> adalah aplikasi deteksi objek
                                        yang menggunakan teknologi <span className="text-gradient font-semibold">TensorFlow.js</span> dengan
                                        model <span className="text-gradient font-semibold">COCO-SSD</span>.
                                    </p>
                                    {/* <div className="border-l-4 border-indigo-500 pl-3 py-2" style={{ backgroundColor: 'rgba(99, 102, 241, 0.1)' }}>
                                        <p className="font-medium text-white mb-1">Kemampuan:</p>
                                        <ul className="space-y-1.5 text-xs">
                                            <li>✓ Mendeteksi 90+ jenis objek berbeda</li>
                                            <li>✓ Deteksi real-time dengan FPS tinggi</li>
                                            <li>✓ Akurasi hingga 95% untuk objek umum</li>
                                            <li>✓ Berjalan 100% di browser Anda</li>
                                            <li>✓ Tidak memerlukan koneksi server</li>
                                        </ul>
                                    </div> */}
                                    <div className="border-l-4 border-pink-500 pl-3 py-2" style={{ backgroundColor: 'rgba(236, 72, 153, 0.1)' }}>
                                        <p className="font-medium text-white mb-1">Objek yang dapat dideteksi:</p>
                                        <p className="text-xs">
                                            Manusia, hewan (anjing, kucing, burung), kendaraan (mobil, motor, sepeda),
                                            perabotan (kursi, meja, sofa), elektronik (laptop, HP, TV, keyboard),
                                            makanan, dan masih banyak lagi!
                                        </p>
                                    </div>
                                </div>
                            </motion.div>

                            {/* History Card */}
                            <motion.div
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.2 }}
                                className="card-glass"
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <h4 className="font-semibold flex items-center gap-2">
                                        <span className="text-2xl">📜</span>
                                        <span>Riwayat Deteksi</span>
                                    </h4>
                                    {history.length > 0 && (
                                        <button
                                            onClick={() => {
                                                setHistory([]);
                                                detectedObjects.current.clear();
                                            }}
                                            className="text-xs px-3 py-1 rounded-lg glass-strong hover:bg-red-500/20 transition-colors"
                                            style={{ color: 'var(--color-error)' }}
                                        >
                                            Hapus
                                        </button>
                                    )}
                                </div>

                                {history.length === 0 ? (
                                    <p className="text-sm text-center py-4" style={{ color: 'var(--color-text-tertiary)' }}>
                                        {isDetecting ? '⏳ Menunggu deteksi objek...' : '📭 Belum ada riwayat deteksi'}
                                    </p>
                                ) : (
                                    <div className="space-y-2 max-h-80 overflow-y-auto">
                                        {history.map((item, index) => (
                                            <motion.div
                                                key={index}
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: index * 0.03 }}
                                                className="card p-2.5 flex items-center justify-between hover:border-indigo-500/50 transition-colors"
                                            >
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="font-semibold capitalize text-sm">
                                                            {item.object}
                                                        </span>
                                                        <span className="text-xs font-bold text-gradient">
                                                            {(item.confidence * 100).toFixed(1)}%
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--color-text-tertiary)' }}>
                                                        <span>🕐</span>
                                                        <span>{item.timestamp}</span>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                )}

                                {history.length > 0 && (
                                    <div className="mt-3 pt-3 border-t border-white/10 text-center">
                                        <p className="text-xs" style={{ color: 'var(--color-text-tertiary)' }}>
                                            Total: <span className="font-bold text-gradient">{history.length}</span> objek tercatat
                                        </p>
                                    </div>
                                )}
                            </motion.div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
