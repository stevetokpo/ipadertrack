import React, { useState, useRef, useEffect } from 'react';
import { Upload, Play, Pause, Square, Volume2, Activity, BarChart3, Download, Camera, FileJson } from 'lucide-react';
import * as Tone from 'tone';

const ToneAudioAnalyzer = () => {
    const [file, setFile] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [volume, setVolume] = useState(0.8);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [dominantFrequency, setDominantFrequency] = useState(0);
    const [frequencyData, setFrequencyData] = useState([]);

    const fileInputRef = useRef(null);
    const canvasRef = useRef(null);
    const spectrumCanvasRef = useRef(null);
    const playerRef = useRef(null);
    const analyserRef = useRef(null);
    const waveformRef = useRef(null);
    const fftRef = useRef(null);
    const animationRef = useRef(null);

    const handleFileUpload = async (event) => {
        const uploadedFile = event.target.files[0];
        if (!uploadedFile) return;

        try {
            // Stop any existing playback
            if (playerRef.current) {
                playerRef.current.stop();
                playerRef.current.dispose();
            }

            // Create URL for file
            const url = URL.createObjectURL(uploadedFile);

            // Create Tone.js player
            playerRef.current = new Tone.Player({
                url: url,
                loop: false,
                volume: Tone.gainToDb(volume)
            }).toDestination();

            // Wait for buffer to load
            await Tone.loaded();

            setFile({ file: uploadedFile, url, name: uploadedFile.name });

            // Setup analyzers
            setupAnalyzers();

        } catch (error) {
            console.error('Error loading file:', error);
            alert('Erreur lors du chargement du fichier');
        }
    };

    const setupAnalyzers = () => {
        try {
            // Clean up existing analyzers
            if (analyserRef.current) analyserRef.current.dispose();
            if (waveformRef.current) waveformRef.current.dispose();
            if (fftRef.current) fftRef.current.dispose();

            // Create waveform analyzer
            waveformRef.current = new Tone.Waveform(1024);

            // Create FFT analyzer
            fftRef.current = new Tone.FFT(2048);

            // Connect player to analyzers
            if (playerRef.current) {
                playerRef.current.connect(waveformRef.current);
                playerRef.current.connect(fftRef.current);
            }

        } catch (error) {
            console.error('Error setting up analyzers:', error);
        }
    };

    const findDominantFrequency = (fftData) => {
        const sampleRate = Tone.context.sampleRate;
        const nyquist = sampleRate / 2;
        let maxMagnitude = -Infinity;
        let maxIndex = 0;

        // Find the frequency bin with maximum magnitude (excluding DC component)
        for (let i = 1; i < fftData.length; i++) {
            if (fftData[i] > maxMagnitude) {
                maxMagnitude = fftData[i];
                maxIndex = i;
            }
        }

        // Convert bin index to frequency
        const frequency = (maxIndex * nyquist) / fftData.length;
        return Math.round(frequency * 10) / 10; // Round to 1 decimal place
    };

    const startVisualization = () => {
        if (!isAnalyzing) return;

        const draw = () => {
            drawWaveform();
            drawSpectrum();

            if (isAnalyzing) {
                animationRef.current = requestAnimationFrame(draw);
            }
        };

        draw();
    };

    const drawWaveform = () => {
        if (!waveformRef.current || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const waveformData = waveformRef.current.getValue();

        // Clear canvas
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw grid
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;

        // Horizontal grid lines
        for (let i = 0; i <= 8; i++) {
            const y = (i / 8) * canvas.height;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
        }

        // Vertical grid lines
        for (let i = 0; i <= 10; i++) {
            const x = (i / 10) * canvas.width;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
        }

        // Center line (0V)
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, canvas.height / 2);
        ctx.lineTo(canvas.width, canvas.height / 2);
        ctx.stroke();

        // Draw waveform
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 5;

        ctx.beginPath();

        const sliceWidth = canvas.width / waveformData.length;
        let x = 0;

        // Calculate RMS while drawing
        let rmsSum = 0;
        let peak = 0;

        for (let i = 0; i < waveformData.length; i++) {
            const sample = waveformData[i];
            const y = ((sample + 1) / 2) * canvas.height; // Convert from [-1, 1] to canvas coordinates

            // Calculate RMS and peak
            rmsSum += sample * sample;
            peak = Math.max(peak, Math.abs(sample));

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }

            x += sliceWidth;
        }

        ctx.stroke();
        ctx.shadowBlur = 0;

        // Calculate and display RMS
        const rms = Math.sqrt(rmsSum / waveformData.length);

        // Display measurements
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px monospace';
        ctx.shadowColor = '#000000';
        ctx.shadowOffsetX = 1;
        ctx.shadowOffsetY = 1;

        ctx.fillText(`RMS: ${(rms * 100).toFixed(1)}%`, 15, 30);
        ctx.fillText(`Peak: ${(peak * 100).toFixed(1)}%`, 15, 50);
        ctx.fillText(`Samples: ${waveformData.length}`, 15, 70);

        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    };

    const drawSpectrum = () => {
        if (!fftRef.current || !spectrumCanvasRef.current) return;

        const canvas = spectrumCanvasRef.current;
        const ctx = canvas.getContext('2d');
        const fftData = fftRef.current.getValue();

        // Find dominant frequency
        const dominant = findDominantFrequency(fftData);
        setDominantFrequency(dominant);

        // Store frequency data for export
        const sampleRate = Tone.context.sampleRate;
        const nyquist = sampleRate / 2;
        const currentFreqData = fftData.map((magnitude, index) => ({
            frequency: (index * nyquist) / fftData.length,
            magnitude: magnitude,
            amplitude: Math.pow(10, magnitude / 20) // Convert dB to linear
        }));
        setFrequencyData(currentFreqData);

        // Clear canvas
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw frequency bars
        const barWidth = canvas.width / fftData.length;
        let dominantBinIndex = -1;

        for (let i = 0; i < fftData.length; i++) {
            // Convert dB to normalized value (0-1)
            const normalizedValue = (fftData[i] + 100) / 100; // Assuming -100dB to 0dB range
            const barHeight = Math.max(0, normalizedValue * canvas.height);

            // Check if this is the dominant frequency bin
            const binFreq = (i * nyquist) / fftData.length;
            const isDominant = Math.abs(binFreq - dominant) < (nyquist / fftData.length);

            if (isDominant) {
                dominantBinIndex = i;
            }

            // Color gradient from red (low freq) to blue (high freq)
            let hue = (i / fftData.length) * 240;
            let saturation = 100;
            let lightness = 30 + (normalizedValue * 40);

            // Highlight dominant frequency
            if (isDominant) {
                hue = 0; // Red
                saturation = 100;
                lightness = 60 + (normalizedValue * 30);
            }

            ctx.fillStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
            ctx.fillRect(i * barWidth, canvas.height - barHeight, barWidth - 1, barHeight);
        }

        // Draw frequency markers
        ctx.fillStyle = '#ffffff';
        ctx.font = '12px monospace';
        ctx.shadowColor = '#000000';
        ctx.shadowOffsetX = 1;
        ctx.shadowOffsetY = 1;

        const frequencies = [100, 500, 1000, 2000, 5000, 10000];
        frequencies.forEach(freq => {
            if (freq <= nyquist) {
                const binIndex = Math.round((freq / nyquist) * fftData.length);
                const x = binIndex * barWidth;

                // Draw frequency line
                ctx.strokeStyle = '#64748b';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, canvas.height);
                ctx.stroke();

                // Draw frequency label
                const label = freq >= 1000 ? `${freq / 1000}k` : freq.toString();
                ctx.fillText(label, x - 15, canvas.height - 10);
            }
        });

        // Highlight dominant frequency
        if (dominantBinIndex >= 0 && dominant > 0) {
            const x = dominantBinIndex * barWidth;

            // Draw dominant frequency marker
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();

            // Label for dominant frequency
            ctx.fillStyle = '#ef4444';
            ctx.font = 'bold 14px monospace';
            ctx.fillText(`${dominant.toFixed(1)}Hz`, x - 30, 25);

            // Display the amplitude at dominant frequency
            const amplitude = fftData[dominantBinIndex];
            if (amplitude !== undefined) {
                ctx.fillText(`${amplitude.toFixed(1)}dB`, x - 30, 45);
            }
        }

        // Display technical info
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px monospace';
        ctx.fillText(`FFT Size: ${fftData.length}`, 15, canvas.height - 55);
        ctx.fillText(`Sample Rate: ${sampleRate}Hz`, 15, canvas.height - 40);
        ctx.fillText(`Resolution: ${(nyquist / fftData.length).toFixed(1)}Hz/bin`, 15, canvas.height - 25);
        ctx.fillText(`Dominant: ${dominant.toFixed(1)}Hz`, 15, canvas.height - 10);

        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    };

    const exportCanvasAsImage = (canvas, filename) => {
        const link = document.createElement('a');
        link.download = filename;
        link.href = canvas.toDataURL('image/png');
        link.click();
    };

    const exportWaveformImage = () => {
        if (canvasRef.current) {
            exportCanvasAsImage(canvasRef.current, `waveform_${Date.now()}.png`);
        }
    };

    const exportSpectrumImage = () => {
        if (spectrumCanvasRef.current) {
            exportCanvasAsImage(spectrumCanvasRef.current, `spectrum_${Date.now()}.png`);
        }
    };

    const exportFrequencyData = () => {
        if (frequencyData.length === 0) return;

        const exportData = {
            timestamp: new Date().toISOString(),
            filename: file?.name || 'unknown',
            dominantFrequency: dominantFrequency,
            sampleRate: Tone.context.sampleRate,
            fftSize: frequencyData.length,
            data: frequencyData
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], {
            type: 'application/json'
        });

        const link = document.createElement('a');
        link.download = `frequency_analysis_${Date.now()}.json`;
        link.href = URL.createObjectURL(blob);
        link.click();
    };

    const togglePlayback = async () => {
        try {
            if (Tone.context.state !== 'running') {
                await Tone.start();
            }

            if (isPlaying) {
                playerRef.current?.stop();
                setIsPlaying(false);
                setIsAnalyzing(false);
                if (animationRef.current) {
                    cancelAnimationFrame(animationRef.current);
                }
            } else {
                if (playerRef.current) {
                    playerRef.current.start();
                    setIsPlaying(true);
                    setIsAnalyzing(true);
                }
            }
        } catch (error) {
            console.error('Playback error:', error);
        }
    };

    const stopPlayback = () => {
        if (playerRef.current) {
            playerRef.current.stop();
        }
        setIsPlaying(false);
        setIsAnalyzing(false);
        if (animationRef.current) {
            cancelAnimationFrame(animationRef.current);
        }
    };

    // Handle volume changes
    useEffect(() => {
        if (playerRef.current) {
            playerRef.current.volume.value = Tone.gainToDb(volume);
        }
    }, [volume]);

    // Start visualization when analyzing
    useEffect(() => {
        if (isAnalyzing) {
            startVisualization();
        }
    }, [isAnalyzing]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
            if (playerRef.current) playerRef.current.dispose();
            if (waveformRef.current) waveformRef.current.dispose();
            if (fftRef.current) fftRef.current.dispose();
        };
    }, []);

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-indigo-900 p-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
                        <Activity className="text-green-400" />
                        Analyseur Audio avec Détection de Fréquence
                    </h1>
                    <p className="text-blue-200">
                        Analyse professionnelle des fréquences audio en temps réel avec export des données
                    </p>
                </div>

                {/* Upload Zone */}
                <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6 shadow-2xl border border-white/20">
                    <div
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-white/40 rounded-lg p-8 text-center cursor-pointer hover:border-white/60 transition-all hover:bg-white/5"
                    >
                        <Upload className="mx-auto mb-4 text-white" size={48} />
                        <h3 className="text-white text-xl font-semibold mb-2">
                            {file ? `📁 ${file.name}` : 'Uploadez votre fichier audio'}
                        </h3>
                        <p className="text-blue-200">
                            Formats supportés: MP3, WAV, OGG, M4A, FLAC
                        </p>
                    </div>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="audio/*"
                        onChange={handleFileUpload}
                        className="hidden"
                    />
                </div>

                {file && (
                    <>
                        {/* Frequency Display */}
                        <div className="bg-gradient-to-r from-red-500/20 to-orange-500/20 border border-red-500/30 rounded-2xl p-6 mb-6">
                            <div className="text-center">
                                <h3 className="text-white font-bold text-lg mb-2">Fréquence Dominante</h3>
                                <div className="text-4xl font-bold text-red-400 mb-2">
                                    {dominantFrequency.toFixed(1)} Hz
                                </div>
                                <p className="text-red-200 text-sm">Fréquence la plus forte détectée en temps réel</p>
                            </div>
                        </div>

                        {/* Controls */}
                        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 mb-6 shadow-2xl border border-white/20">
                            <div className="flex items-center justify-center gap-6 mb-8">
                                <button
                                    onClick={togglePlayback}
                                    disabled={!playerRef.current}
                                    className={`flex items-center gap-3 px-10 py-4 rounded-full font-bold text-lg transition-all transform hover:scale-105 ${isPlaying
                                            ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/25'
                                            : 'bg-green-500 hover:bg-green-600 text-white shadow-lg shadow-green-500/25'
                                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                                >
                                    {isPlaying ? <Pause size={24} /> : <Play size={24} />}
                                    {isPlaying ? 'Pause Analyse' : 'Démarrer Analyse'}
                                </button>

                                <button
                                    onClick={stopPlayback}
                                    disabled={!playerRef.current}
                                    className="flex items-center gap-2 px-6 py-4 rounded-full bg-red-500 hover:bg-red-600 text-white font-bold transition-all transform hover:scale-105 shadow-lg shadow-red-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Square size={20} />
                                    Stop
                                </button>
                            </div>

                            {/* Export Controls */}
                            <div className="flex flex-wrap items-center justify-center gap-4 mb-6">
                                <button
                                    onClick={exportWaveformImage}
                                    disabled={!isAnalyzing}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Camera size={18} />
                                    Export Oscilloscope
                                </button>

                                <button
                                    onClick={exportSpectrumImage}
                                    disabled={!isAnalyzing}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-500 hover:bg-purple-600 text-white font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Camera size={18} />
                                    Export Spectre
                                </button>

                                <button
                                    onClick={exportFrequencyData}
                                    disabled={!isAnalyzing || frequencyData.length === 0}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <FileJson size={18} />
                                    Export JSON
                                </button>
                            </div>

                            {/* Volume Control */}
                            <div className="max-w-md mx-auto">
                                <label className="flex items-center gap-3 text-white font-medium mb-3">
                                    <Volume2 size={20} className="text-blue-400" />
                                    Volume: {Math.round(volume * 100)}%
                                </label>
                                <input
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.01"
                                    value={volume}
                                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                                    className="w-full h-3 bg-white/20 rounded-lg appearance-none cursor-pointer"
                                    style={{
                                        background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${volume * 100}%, rgba(255,255,255,0.2) ${volume * 100}%, rgba(255,255,255,0.2) 100%)`
                                    }}
                                />
                            </div>
                        </div>

                        {/* Status Indicator */}
                        {isAnalyzing && (
                            <div className="bg-green-500/20 border border-green-500/30 rounded-lg p-4 mb-6 text-center">
                                <div className="flex items-center justify-center gap-2 text-green-200">
                                    <Activity className="animate-pulse" size={20} />
                                    <span className="font-medium">Analyse en cours - Fréquence dominante: {dominantFrequency.toFixed(1)} Hz</span>
                                </div>
                            </div>
                        )}

                        {/* Visualizations */}
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                            {/* Oscilloscope */}
                            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20">
                                <h3 className="text-white font-bold mb-4 flex items-center gap-3 text-lg">
                                    <Activity className="text-green-400" />
                                    Oscilloscope - Forme d'onde
                                </h3>
                                <canvas
                                    ref={canvasRef}
                                    width={600}
                                    height={350}
                                    className="w-full border border-white/20 rounded-lg bg-slate-800"
                                />
                                <p className="text-blue-200 text-sm mt-3">
                                    Visualisation temporelle de l'amplitude du signal audio
                                </p>
                            </div>

                            {/* Spectrum Analyzer */}
                            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-2xl border border-white/20">
                                <h3 className="text-white font-bold mb-4 flex items-center gap-3 text-lg">
                                    <BarChart3 className="text-blue-400" />
                                    Analyseur de spectre FFT
                                </h3>
                                <canvas
                                    ref={spectrumCanvasRef}
                                    width={600}
                                    height={350}
                                    className="w-full border border-white/20 rounded-lg bg-slate-800"
                                />
                                <p className="text-blue-200 text-sm mt-3">
                                    Analyse fréquentielle en temps réel - Ligne rouge = Fréquence dominante
                                </p>
                            </div>
                        </div>

                        {/* Instructions */}
                        <div className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-blue-500/30 rounded-2xl p-6 mt-6">
                            <h4 className="text-white font-bold mb-4 flex items-center gap-2">
                                💡 Mode d'emploi
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-blue-200">
                                <ul className="space-y-2">
                                    <li>• Uploadez votre fichier audio</li>
                                    <li>• Cliquez "Démarrer Analyse"</li>
                                    <li>• Observez la fréquence dominante en temps réel</li>
                                    <li>• La ligne rouge indique la fréquence la plus forte</li>
                                </ul>
                                <ul className="space-y-2">
                                    <li>• Exportez les graphiques en PNG</li>
                                    <li>• Sauvegardez les données en JSON</li>
                                    <li>• L'oscilloscope montre la forme temporelle</li>
                                    <li>• Le spectre affiche toutes les fréquences</li>
                                </ul>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default ToneAudioAnalyzer;