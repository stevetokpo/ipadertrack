import React, { useState, useEffect, useRef } from 'react';
import { Play, Square, Volume2, VolumeX, Settings } from 'lucide-react';

const FrequencyGenerator = () => {
    const [frequency, setFrequency] = useState(440); // La note A4
    const [volume, setVolume] = useState(0.3);
    const [isPlaying, setIsPlaying] = useState(false);
    const [waveType, setWaveType] = useState('sine');
    const [isMuted, setIsMuted] = useState(false);
    const [showAdvanced, setShowAdvanced] = useState(false);

    const audioContextRef = useRef(null);
    const oscillatorRef = useRef(null);
    const gainNodeRef = useRef(null);

    // Initialiser l'AudioContext
    useEffect(() => {
        if (typeof window !== 'undefined') {
            audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
            gainNodeRef.current = audioContextRef.current.createGain();
            gainNodeRef.current.connect(audioContextRef.current.destination);
        }

        return () => {
            if (audioContextRef.current) {
                audioContextRef.current.close();
            }
        };
    }, []);

    // Fonction pour démarrer l'oscillateur
    const startOscillator = () => {
        if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
            audioContextRef.current.resume();
        }

        oscillatorRef.current = audioContextRef.current.createOscillator();
        oscillatorRef.current.type = waveType;
        oscillatorRef.current.frequency.setValueAtTime(frequency, audioContextRef.current.currentTime);

        oscillatorRef.current.connect(gainNodeRef.current);
        gainNodeRef.current.gain.setValueAtTime(isMuted ? 0 : volume, audioContextRef.current.currentTime);

        oscillatorRef.current.start();
        setIsPlaying(true);
    };

    // Fonction pour arrêter l'oscillateur
    const stopOscillator = () => {
        if (oscillatorRef.current) {
            oscillatorRef.current.stop();
            oscillatorRef.current.disconnect();
            oscillatorRef.current = null;
        }
        setIsPlaying(false);
    };

    // Gérer le play/pause
    const togglePlay = () => {
        if (isPlaying) {
            stopOscillator();
        } else {
            startOscillator();
        }
    };

    // Mettre à jour la fréquence en temps réel
    useEffect(() => {
        if (oscillatorRef.current) {
            oscillatorRef.current.frequency.setValueAtTime(frequency, audioContextRef.current.currentTime);
        }
    }, [frequency]);

    // Mettre à jour le volume en temps réel
    useEffect(() => {
        if (gainNodeRef.current) {
            gainNodeRef.current.gain.setValueAtTime(isMuted ? 0 : volume, audioContextRef.current.currentTime);
        }
    }, [volume, isMuted]);

    // Mettre à jour le type d'onde
    useEffect(() => {
        if (oscillatorRef.current) {
            oscillatorRef.current.type = waveType;
        }
    }, [waveType]);

    // Fréquences prédéfinies
    const presetFrequencies = [
        { name: 'Do (C4)', freq: 261.63 },
        { name: 'Ré (D4)', freq: 293.66 },
        { name: 'Mi (E4)', freq: 329.63 },
        { name: 'Fa (F4)', freq: 349.23 },
        { name: 'Sol (G4)', freq: 392.00 },
        { name: 'La (A4)', freq: 440.00 },
        { name: 'Si (B4)', freq: 493.88 },
        { name: '432 Hz', freq: 432 },
        { name: '528 Hz', freq: 528 },
        { name: '741 Hz', freq: 741 }
    ];

    const waveTypes = [
        { value: 'sine', label: 'Sinusoïdale' },
        { value: 'square', label: 'Carrée' },
        { value: 'sawtooth', label: 'Dent de scie' },
        { value: 'triangle', label: 'Triangulaire' }
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-6">
            <div className="max-w-4xl mx-auto">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-white mb-2">
                        Générateur de Fréquence Audio
                    </h1>
                    <p className="text-blue-200">
                        Créez et personnalisez vos fréquences audio
                    </p>
                </div>

                <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-white/20">
                    {/* Affichage de la fréquence principale */}
                    <div className="text-center mb-8">
                        <div className="text-6xl font-bold text-white mb-2">
                            {frequency.toFixed(1)}
                            <span className="text-2xl text-blue-200 ml-2">Hz</span>
                        </div>
                        <div className="text-blue-200">
                            {presetFrequencies.find(p => Math.abs(p.freq - frequency) < 0.1)?.name || 'Fréquence personnalisée'}
                        </div>
                    </div>

                    {/* Contrôles principaux */}
                    <div className="flex justify-center items-center gap-4 mb-8">
                        <button
                            onClick={togglePlay}
                            className={`flex items-center gap-2 px-6 py-3 rounded-full font-semibold transition-all ${isPlaying
                                    ? 'bg-red-500 hover:bg-red-600 text-white'
                                    : 'bg-green-500 hover:bg-green-600 text-white'
                                }`}
                        >
                            {isPlaying ? <Square size={20} /> : <Play size={20} />}
                            {isPlaying ? 'Arrêter' : 'Jouer'}
                        </button>

                        <button
                            onClick={() => setIsMuted(!isMuted)}
                            className="p-3 rounded-full bg-white/20 hover:bg-white/30 text-white transition-all"
                        >
                            {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                        </button>

                        <button
                            onClick={() => setShowAdvanced(!showAdvanced)}
                            className="p-3 rounded-full bg-white/20 hover:bg-white/30 text-white transition-all"
                        >
                            <Settings size={20} />
                        </button>
                    </div>

                    {/* Slider de fréquence */}
                    <div className="mb-8">
                        <label className="block text-white font-medium mb-2">
                            Fréquence: {frequency.toFixed(1)} Hz
                        </label>
                        <div className="relative">
                            <input
                                type="range"
                                min="20"
                                max="20000"
                                value={frequency}
                                onChange={(e) => setFrequency(parseFloat(e.target.value))}
                                className="w-full h-3 bg-white/20 rounded-lg appearance-none cursor-pointer slider"
                                style={{
                                    background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${((frequency - 20) / (20000 - 20)) * 100}%, rgba(255,255,255,0.2) ${((frequency - 20) / (20000 - 20)) * 100}%, rgba(255,255,255,0.2) 100%)`
                                }}
                            />
                            <div className="flex justify-between text-sm text-blue-200 mt-1">
                                <span>20 Hz</span>
                                <span>20 kHz</span>
                            </div>
                        </div>
                    </div>

                    {/* Input direct de fréquence */}
                    <div className="mb-8">
                        <label className="block text-white font-medium mb-2">
                            Saisie directe
                        </label>
                        <input
                            type="number"
                            min="20"
                            max="20000"
                            value={frequency}
                            onChange={(e) => setFrequency(Math.min(20000, Math.max(20, parseFloat(e.target.value) || 0)))}
                            className="w-full px-4 py-2 bg-white/20 border border-white/30 rounded-lg text-white placeholder-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Entrez une fréquence..."
                        />
                    </div>

                    {/* Fréquences prédéfinies */}
                    <div className="mb-8">
                        <h3 className="text-white font-medium mb-4">Fréquences prédéfinies</h3>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                            {presetFrequencies.map((preset, index) => (
                                <button
                                    key={index}
                                    onClick={() => setFrequency(preset.freq)}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${Math.abs(frequency - preset.freq) < 0.1
                                            ? 'bg-blue-500 text-white'
                                            : 'bg-white/20 text-blue-200 hover:bg-white/30'
                                        }`}
                                >
                                    {preset.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Contrôles avancés */}
                    {showAdvanced && (
                        <div className="space-y-6 pt-6 border-t border-white/20">
                            {/* Contrôle du volume */}
                            <div>
                                <label className="block text-white font-medium mb-2">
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
                                        background: `linear-gradient(to right, #10b981 0%, #10b981 ${volume * 100}%, rgba(255,255,255,0.2) ${volume * 100}%, rgba(255,255,255,0.2) 100%)`
                                    }}
                                />
                            </div>

                            {/* Type d'onde */}
                            <div>
                                <label className="block text-white font-medium mb-2">
                                    Type d'onde
                                </label>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                    {waveTypes.map((type) => (
                                        <button
                                            key={type.value}
                                            onClick={() => setWaveType(type.value)}
                                            className={`px-4 py-2 rounded-lg font-medium transition-all ${waveType === type.value
                                                    ? 'bg-purple-500 text-white'
                                                    : 'bg-white/20 text-blue-200 hover:bg-white/30'
                                                }`}
                                        >
                                            {type.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Avertissement */}
                    <div className="mt-6 p-4 bg-yellow-500/20 border border-yellow-500/30 rounded-lg">
                        <p className="text-yellow-200 text-sm">
                            ⚠️ <strong>Attention:</strong> Utilisez un volume modéré pour protéger votre audition.
                            Les hautes fréquences peuvent être particulièrement agressives.
                        </p>
                    </div>
                </div>
            </div>

            <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          box-shadow: 0 0 10px rgba(59, 130, 246, 0.5);
        }

        .slider::-moz-range-thumb {
          height: 20px;
          width: 20px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          border: none;
          box-shadow: 0 0 10px rgba(59, 130, 246, 0.5);
        }
      `}</style>
        </div>
    );
};

export default FrequencyGenerator;