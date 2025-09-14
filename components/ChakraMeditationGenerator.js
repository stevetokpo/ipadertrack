import React, { useState, useEffect, useRef } from 'react';
import * as Tone from 'tone';
import { Play, Pause, Download, Volume2, Sparkles } from 'lucide-react';

const SpiritualSoundGenerator = () => {
    // États de l'interface utilisateur
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentIntention, setCurrentIntention] = useState('healing');
    const [currentSequence, setCurrentSequence] = useState('');
    const [progress, setProgress] = useState(0);
    const [isGenerating, setIsGenerating] = useState(false);

    // Références pour Tone.js
    const synthsRef = useRef([]);
    const sequenceRef = useRef(null);
    const recorderRef = useRef(null);

    // Configuration des fréquences et chakras
    const CHAKRA_FREQUENCIES = {
        root: 396,      // Chakra racine - ancrage, sécurité
        sacral: 417,    // Chakra sacré - créativité, sexualité
        solar: 528,     // Chakra plexus solaire - pouvoir personnel
        heart: 639,     // Chakra cœur - amour, compassion
        throat: 741,    // Chakra gorge - expression, vérité
        third_eye: 852, // Chakra troisième œil - intuition
        crown: 963      // Chakra couronne - connexion divine
    };

    // Configuration des intentions avec leurs paramètres spécifiques
    const INTENTIONS = {
        divine: {
            name: 'Connexion avec le Divin',
            description: 'Élévation spirituelle et transcendance',
            frequencies: [CHAKRA_FREQUENCIES.third_eye, CHAKRA_FREQUENCIES.crown],
            pattern: 'ascending',
            duration: [4, 6], // minutes par fréquence
            reverb: { roomSize: 0.8, decay: 8 },
            modulation: { depth: 0.2, rate: 0.1 },
            volume: -12,
            texture: 'ethereal'
        },
        joy: {
            name: 'État d\'esprit de joie',
            description: 'Énergie positive et vitalité',
            frequencies: [CHAKRA_FREQUENCIES.solar, CHAKRA_FREQUENCIES.heart],
            pattern: 'vibrant',
            duration: [3, 5],
            reverb: { roomSize: 0.4, decay: 4 },
            modulation: { depth: 0.4, rate: 0.3 },
            volume: -8,
            texture: 'warm'
        },
        healing: {
            name: 'Guérison',
            description: 'Régénération et harmonie intérieure',
            frequencies: [CHAKRA_FREQUENCIES.root, CHAKRA_FREQUENCIES.sacral, CHAKRA_FREQUENCIES.solar],
            pattern: 'enveloping',
            duration: [5, 8],
            reverb: { roomSize: 0.9, decay: 12 },
            modulation: { depth: 0.1, rate: 0.05 },
            volume: -15,
            texture: 'deep'
        },
        chakras: {
            name: 'Alignement des chakras',
            description: 'Équilibrage énergétique complet',
            frequencies: Object.values(CHAKRA_FREQUENCIES),
            pattern: 'progressive',
            duration: [3, 4],
            reverb: { roomSize: 0.6, decay: 6 },
            modulation: { depth: 0.15, rate: 0.2 },
            volume: -10,
            texture: 'balanced'
        }
    };

    // Fonction pour créer un synthétiseur adapté à l'intention
    const createSynth = (intention, frequency) => {
        const config = INTENTIONS[intention];

        // Configuration de base selon la texture
        let synthConfig = {
            oscillator: { type: 'sine' },
            envelope: {
                attack: 2,
                decay: 1,
                sustain: 0.8,
                release: 3
            },
            volume: config.volume
        };

        // Adaptation selon la texture souhaitée
        switch (config.texture) {
            case 'ethereal':
                synthConfig.oscillator.type = 'sine4';
                synthConfig.envelope.attack = 4;
                synthConfig.envelope.release = 6;
                break;
            case 'warm':
                synthConfig.oscillator.type = 'triangle';
                synthConfig.envelope.attack = 1;
                break;
            case 'deep':
                synthConfig.oscillator.type = 'sine';
                synthConfig.envelope.attack = 3;
                synthConfig.envelope.release = 8;
                break;
            case 'balanced':
                synthConfig.oscillator.type = 'sine2';
                break;
        }

        const synth = new Tone.Synth(synthConfig);

        // Ajout de la réverbération selon l'intention
        const reverb = new Tone.Reverb({
            roomSize: config.reverb.roomSize,
            decay: config.reverb.decay
        });

        // Ajout de modulation pour créer du mouvement
        const lfo = new Tone.LFO({
            frequency: config.modulation.rate,
            amplitude: config.modulation.depth
        });

        const gain = new Tone.Gain(0.5);

        // Chaînage des effets
        synth.chain(reverb, gain, Tone.Destination);
        lfo.connect(gain.gain);
        lfo.start();

        return { synth, reverb, lfo, gain };
    };

    // Algorithme intelligent pour générer une séquence selon l'intention
    const generateSequence = async (intention) => {
        setIsGenerating(true);
        setCurrentSequence('Génération de la séquence spirituelle...');

        const config = INTENTIONS[intention];
        const sequence = [];

        // Génération des segments selon le pattern de l'intention
        switch (config.pattern) {
            case 'ascending':
                // Progression vers les hautes fréquences (connexion divine)
                config.frequencies.sort((a, b) => a - b);
                for (let freq of config.frequencies) {
                    const duration = config.duration[0] + Math.random() * (config.duration[1] - config.duration[0]);
                    sequence.push({
                        frequency: freq,
                        duration: duration * 60, // conversion en secondes
                        harmony: freq > 700 ? [freq, freq * 1.5] : [freq], // harmoniques pour les hautes fréquences
                        fadeIn: 2,
                        fadeOut: 2
                    });
                }
                break;

            case 'vibrant':
                // Motifs rythmiques pour la joie
                for (let freq of config.frequencies) {
                    const duration = config.duration[0] + Math.random() * (config.duration[1] - config.duration[0]);
                    sequence.push({
                        frequency: freq,
                        duration: duration * 60,
                        harmony: [freq, freq * 1.25], // quinte parfaite pour la joie
                        pulseRate: 0.5, // légère pulsation
                        fadeIn: 1,
                        fadeOut: 1
                    });
                }
                break;

            case 'enveloping':
                // Sons enveloppants pour la guérison
                for (let freq of config.frequencies) {
                    const duration = config.duration[0] + Math.random() * (config.duration[1] - config.duration[0]);
                    sequence.push({
                        frequency: freq,
                        duration: duration * 60,
                        harmony: [freq, freq * 0.5, freq * 2], // octaves pour profondeur
                        fadeIn: 4,
                        fadeOut: 4,
                        overlap: true // superposition avec le segment suivant
                    });
                }
                break;

            case 'progressive':
                // Séquence chakra par chakra
                const chakraOrder = ['root', 'sacral', 'solar', 'heart', 'throat', 'third_eye', 'crown'];
                for (let chakra of chakraOrder) {
                    const freq = CHAKRA_FREQUENCIES[chakra];
                    const duration = config.duration[0] + Math.random() * (config.duration[1] - config.duration[0]);
                    sequence.push({
                        frequency: freq,
                        duration: duration * 60,
                        harmony: [freq],
                        chakra: chakra,
                        fadeIn: 2,
                        fadeOut: 1
                    });
                }
                break;
        }

        setCurrentSequence(`Séquence générée : ${sequence.length} segments - ${Math.round(sequence.reduce((acc, seg) => acc + seg.duration, 0) / 60)} minutes`);
        setIsGenerating(false);

        return sequence;
    };

    // Fonction pour jouer la séquence générée
    const playSequence = async () => {
        if (isPlaying) {
            stopSequence();
            return;
        }

        try {
            // Initialiser Tone.js si nécessaire
            if (Tone.context.state !== 'running') {
                await Tone.start();
            }

            setIsPlaying(true);
            setProgress(0);

            // Nettoyer les synthés précédents
            synthsRef.current.forEach(synthGroup => {
                synthGroup.synth.dispose();
                synthGroup.reverb.dispose();
                synthGroup.lfo.dispose();
                synthGroup.gain.dispose();
            });
            synthsRef.current = [];

            // Générer la séquence selon l'intention
            const sequence = await generateSequence(currentIntention);
            const totalDuration = sequence.reduce((acc, seg) => acc + seg.duration, 0);
            let currentTime = 0;

            // Planifier chaque segment de la séquence
            for (let i = 0; i < sequence.length; i++) {
                const segment = sequence[i];

                // Créer les synthés pour ce segment (fréquence principale + harmoniques)
                const segmentSynths = segment.harmony.map(freq =>
                    createSynth(currentIntention, freq)
                );

                synthsRef.current.push(...segmentSynths);

                // Planifier le démarrage du segment
                Tone.Transport.schedule((time) => {
                    segmentSynths.forEach((synthGroup, idx) => {
                        const freq = segment.harmony[idx];

                        // Fade in
                        synthGroup.gain.gain.setValueAtTime(0, time);
                        synthGroup.gain.gain.linearRampToValueAtTime(0.3, time + segment.fadeIn);

                        // Note principale
                        synthGroup.synth.triggerAttack(freq, time);

                        // Ajout d'une pulsation si spécifiée (pour la joie)
                        if (segment.pulseRate) {
                            const pulseInterval = 1 / segment.pulseRate;
                            for (let t = 0; t < segment.duration; t += pulseInterval) {
                                Tone.Transport.schedule((pulseTime) => {
                                    synthGroup.gain.gain.setTargetAtTime(0.1, pulseTime, 0.1);
                                    synthGroup.gain.gain.setTargetAtTime(0.3, pulseTime + 0.2, 0.1);
                                }, time + t);
                            }
                        }

                        // Fade out
                        synthGroup.gain.gain.setTargetAtTime(0, time + segment.duration - segment.fadeOut, segment.fadeOut / 3);

                        // Arrêt de la note
                        synthGroup.synth.triggerRelease(time + segment.duration);
                    });

                    setCurrentSequence(`Segment ${i + 1}/${sequence.length} - ${segment.chakra ? segment.chakra.toUpperCase() : Math.round(segment.frequency) + 'Hz'}`);
                }, currentTime);

                currentTime += segment.overlap ? segment.duration * 0.8 : segment.duration;
            }

            // Planifier l'arrêt automatique
            Tone.Transport.schedule(() => {
                stopSequence();
            }, totalDuration);

            // Démarrer la progression
            const progressInterval = setInterval(() => {
                const elapsed = Tone.Transport.seconds;
                const progressPercent = Math.min((elapsed / totalDuration) * 100, 100);
                setProgress(progressPercent);

                if (elapsed >= totalDuration) {
                    clearInterval(progressInterval);
                }
            }, 100);

            // Démarrer le transport
            Tone.Transport.start();

        } catch (error) {
            console.error('Erreur lors de la lecture:', error);
            setIsPlaying(false);
        }
    };

    // Fonction pour arrêter la séquence
    const stopSequence = () => {
        Tone.Transport.stop();
        Tone.Transport.cancel();

        synthsRef.current.forEach(synthGroup => {
            try {
                synthGroup.synth.triggerRelease();
                synthGroup.synth.dispose();
                synthGroup.reverb.dispose();
                synthGroup.lfo.dispose();
                synthGroup.gain.dispose();
            } catch (error) {
                console.error('Erreur lors du nettoyage:', error);
            }
        });

        synthsRef.current = [];
        setIsPlaying(false);
        setProgress(0);
        setCurrentSequence('');
    };

    // Fonction pour télécharger l'enregistrement
    const downloadRecording = async () => {
        try {
            if (!recorderRef.current) {
                // Créer un enregistreur
                recorderRef.current = new Tone.Recorder();
                Tone.Destination.connect(recorderRef.current);
            }

            alert('La fonctionnalité d\'enregistrement sera disponible dans une version ultérieure. Pour l\'instant, vous pouvez utiliser l\'enregistreur système de votre ordinateur.');
        } catch (error) {
            console.error('Erreur d\'enregistrement:', error);
        }
    };

    // Nettoyage lors du démontage du composant
    useEffect(() => {
        return () => {
            stopSequence();
        };
    }, []);

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 p-6">
            <div className="max-w-4xl mx-auto">
                {/* En-tête */}
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-white mb-4 flex items-center justify-center gap-3">
                        <Sparkles className="text-yellow-300" />
                        Générateur de Sons Spirituels
                        <Sparkles className="text-yellow-300" />
                    </h1>
                    <p className="text-purple-200 text-lg">
                        Composition intelligente de fréquences thérapeutiques adaptées à vos intentions spirituelles
                    </p>
                </div>

                {/* Sélection d'intention */}
                <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 mb-8 border border-white/20">
                    <h2 className="text-2xl font-semibold text-white mb-6 text-center">
                        Choisissez votre intention spirituelle
                    </h2>

                    <div className="grid md:grid-cols-2 gap-4 mb-6">
                        {Object.entries(INTENTIONS).map(([key, config]) => (
                            <button
                                key={key}
                                onClick={() => setCurrentIntention(key)}
                                className={`p-4 rounded-2xl border-2 transition-all duration-300 text-left ${currentIntention === key
                                        ? 'border-yellow-300 bg-yellow-300/20 text-white'
                                        : 'border-white/30 bg-white/5 text-purple-100 hover:border-white/50 hover:bg-white/10'
                                    }`}
                            >
                                <h3 className="font-semibold text-lg mb-2">{config.name}</h3>
                                <p className="text-sm opacity-80">{config.description}</p>
                                <div className="mt-2 text-xs opacity-60">
                                    {config.frequencies.length} fréquences • {config.duration[0]}-{config.duration[1]} min/fréq
                                </div>
                            </button>
                        ))}
                    </div>

                    {/* Informations sur l'intention sélectionnée */}
                    <div className="bg-black/20 rounded-2xl p-4 border border-white/10">
                        <h4 className="text-white font-medium mb-2">Configuration actuelle :</h4>
                        <div className="text-purple-200 text-sm">
                            <p><strong>Fréquences :</strong> {INTENTIONS[currentIntention].frequencies.join('Hz, ')}Hz</p>
                            <p><strong>Pattern :</strong> {INTENTIONS[currentIntention].pattern}</p>
                            <p><strong>Texture :</strong> {INTENTIONS[currentIntention].texture}</p>
                        </div>
                    </div>
                </div>

                {/* Contrôles de lecture */}
                <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 mb-8 border border-white/20">
                    <div className="flex flex-col items-center">
                        {/* Bouton principal */}
                        <button
                            onClick={playSequence}
                            disabled={isGenerating}
                            className={`w-24 h-24 rounded-full flex items-center justify-center text-white text-3xl transition-all duration-300 mb-6 ${isGenerating
                                    ? 'bg-gray-500 cursor-not-allowed'
                                    : isPlaying
                                        ? 'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/30'
                                        : 'bg-green-500 hover:bg-green-600 shadow-lg shadow-green-500/30'
                                }`}
                        >
                            {isGenerating ? (
                                <div className="animate-spin w-8 h-8 border-4 border-white border-t-transparent rounded-full"></div>
                            ) : isPlaying ? (
                                <Pause size={32} />
                            ) : (
                                <Play size={32} />
                            )}
                        </button>

                        {/* Barre de progression */}
                        {isPlaying && (
                            <div className="w-full max-w-md mb-4">
                                <div className="bg-black/30 rounded-full h-2 overflow-hidden">
                                    <div
                                        className="bg-gradient-to-r from-purple-400 to-pink-400 h-full transition-all duration-300"
                                        style={{ width: `${progress}%` }}
                                    ></div>
                                </div>
                                <p className="text-center text-purple-200 text-sm mt-2">
                                    {Math.round(progress)}% • {currentSequence}
                                </p>
                            </div>
                        )}

                        {/* Boutons secondaires */}
                        <div className="flex gap-4">
                            <button
                                onClick={downloadRecording}
                                className="flex items-center gap-2 px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl transition-colors duration-300"
                            >
                                <Download size={20} />
                                Télécharger
                            </button>

                            <div className="flex items-center gap-2 px-6 py-3 bg-white/10 rounded-xl">
                                <Volume2 size={20} className="text-white" />
                                <span className="text-white text-sm">Ajustez le volume système</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Informations sur les chakras */}
                <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20">
                    <h3 className="text-2xl font-semibold text-white mb-6 text-center">
                        Fréquences des Chakras
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {Object.entries(CHAKRA_FREQUENCIES).map(([chakra, freq]) => {
                            const isActive = INTENTIONS[currentIntention].frequencies.includes(freq);
                            return (
                                <div
                                    key={chakra}
                                    className={`p-4 rounded-xl border transition-all duration-300 ${isActive
                                            ? 'border-yellow-300 bg-yellow-300/20'
                                            : 'border-white/20 bg-white/5'
                                        }`}
                                >
                                    <h4 className={`font-medium ${isActive ? 'text-yellow-300' : 'text-white'}`}>
                                        {chakra.replace('_', ' ').toUpperCase()}
                                    </h4>
                                    <p className={`text-sm ${isActive ? 'text-yellow-200' : 'text-purple-200'}`}>
                                        {freq} Hz
                                    </p>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-6 text-center text-purple-200 text-sm">
                        <p>Les fréquences surlignées seront utilisées dans la séquence actuelle</p>
                    </div>
                </div>

                {/* Instructions d'utilisation */}
                <div className="mt-8 text-center text-purple-300 text-sm">
                    <p className="mb-2">
                        🎧 Utilisez un casque ou des écouteurs de qualité pour une expérience optimale
                    </p>
                    <p className="mb-2">
                        🧘 Installez-vous confortablement dans un environnement calme
                    </p>
                    <p>
                        ✨ L'algorithme génère automatiquement des séquences uniques à chaque session
                    </p>
                </div>
            </div>
        </div>
    );
};

export default SpiritualSoundGenerator;