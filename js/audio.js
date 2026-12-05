(function () {
    'use strict';

    const NS = (window.SkyPilot = window.SkyPilot || {});

    class Sound {
        constructor() {
            this.context = null;
            this.master = null;
            this.musicGain = null;
            this.muted = false;
            this.musicTimer = null;
            this.step = 0;
        }

        // Контекст створюється лише після дії користувача
        init() {
            if (this.context) {
                if (this.context.state === 'suspended') {
                    this.context.resume();
                }
                return;
            }

            const AudioCtx = window.AudioContext || window.webkitAudioContext;

            if (!AudioCtx) return;

            try {
                this.context = new AudioCtx();
            } catch (error) {
                this.context = null;
                return;
            }

            this.master = this.context.createGain();
            this.master.gain.value = this.muted ? 0 : 0.5;
            this.master.connect(this.context.destination);

            this.musicGain = this.context.createGain();
            this.musicGain.gain.value = 0.22;
            this.musicGain.connect(this.master);
        }

        setMuted(muted) {
            this.muted = muted;

            if (this.master) {
                this.master.gain.setValueAtTime(muted ? 0 : 0.5, this.context.currentTime);
            }
        }

        tone(frequency, duration, options) {
            if (!this.context || this.muted) return;

            const settings = options || {};
            const start = this.context.currentTime + (settings.delay || 0);
            const oscillator = this.context.createOscillator();
            const gain = this.context.createGain();

            oscillator.type = settings.type || 'square';
            oscillator.frequency.setValueAtTime(frequency, start);

            if (settings.endFrequency) {
                oscillator.frequency.exponentialRampToValueAtTime(
                    settings.endFrequency,
                    start + duration
                );
            }

            const volume = settings.volume === undefined ? 0.3 : settings.volume;
            gain.gain.setValueAtTime(volume, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

            oscillator.connect(gain);
            gain.connect(settings.music ? this.musicGain : this.master);

            oscillator.start(start);
            oscillator.stop(start + duration + 0.02);
        }

        noise(duration, volume, endFrequency) {
            if (!this.context || this.muted) return;

            const sampleRate = this.context.sampleRate;
            const buffer = this.context.createBuffer(1, sampleRate * duration, sampleRate);
            const data = buffer.getChannelData(0);

            for (let i = 0; i < data.length; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const source = this.context.createBufferSource();
            source.buffer = buffer;

            const filter = this.context.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1800, this.context.currentTime);
            filter.frequency.exponentialRampToValueAtTime(
                endFrequency || 200,
                this.context.currentTime + duration
            );

            const gain = this.context.createGain();
            gain.gain.setValueAtTime(volume, this.context.currentTime);
            gain.gain.exponentialRampToValueAtTime(
                0.001,
                this.context.currentTime + duration
            );

            source.connect(filter);
            filter.connect(gain);
            gain.connect(this.master);

            source.start();
        }

        play(name) {
            if (!this.context || this.muted) return;

            switch (name) {
                case 'star':
                    this.tone(660, 0.09, { type: 'square', volume: 0.2 });
                    this.tone(880, 0.12, { type: 'square', volume: 0.2, delay: 0.07 });
                    break;

                case 'starImproved':
                    this.tone(587, 0.08, { type: 'square', volume: 0.2 });
                    this.tone(784, 0.08, { type: 'square', volume: 0.2, delay: 0.07 });
                    this.tone(1175, 0.16, { type: 'square', volume: 0.2, delay: 0.14 });
                    break;

                case 'starRare':
                    [523, 659, 784, 1047, 1319].forEach((frequency, index) => {
                        this.tone(frequency, 0.12, {
                            type: 'triangle',
                            volume: 0.3,
                            delay: index * 0.06
                        });
                    });
                    break;

                case 'hit':
                    this.noise(0.35, 0.5, 120);
                    this.tone(220, 0.3, {
                        type: 'sawtooth',
                        volume: 0.25,
                        endFrequency: 55
                    });
                    break;

                case 'shieldBlock':
                    this.tone(300, 0.18, {
                        type: 'triangle',
                        volume: 0.3,
                        endFrequency: 900
                    });
                    break;

                case 'heal':
                    [392, 523, 659, 784].forEach((frequency, index) => {
                        this.tone(frequency, 0.14, {
                            type: 'sine',
                            volume: 0.3,
                            delay: index * 0.08
                        });
                    });
                    break;

                case 'shield':
                    [330, 494, 659].forEach((frequency, index) => {
                        this.tone(frequency, 0.16, {
                            type: 'triangle',
                            volume: 0.3,
                            delay: index * 0.07
                        });
                    });
                    break;

                case 'turbo':
                    this.tone(220, 0.45, {
                        type: 'sawtooth',
                        volume: 0.25,
                        endFrequency: 1200
                    });
                    break;

                case 'denied':
                    this.tone(180, 0.12, { type: 'square', volume: 0.2 });
                    this.tone(140, 0.16, { type: 'square', volume: 0.2, delay: 0.1 });
                    break;

                case 'button':
                    this.tone(520, 0.06, { type: 'square', volume: 0.18 });
                    break;

                case 'gameOver':
                    [440, 392, 330, 262, 196].forEach((frequency, index) => {
                        this.tone(frequency, 0.28, {
                            type: 'triangle',
                            volume: 0.3,
                            delay: index * 0.2
                        });
                    });
                    break;

                default:
                    break;
            }
        }

        // Проста фонова мелодія, яка прискорюється разом із грою
        startMusic() {
            if (!this.context || this.musicTimer) return;

            const melody = [392, 494, 587, 494, 523, 659, 587, 494];
            const bass = [196, 196, 147, 147, 175, 175, 147, 196];

            const tick = () => {
                if (!this.context) return;

                const index = this.step % melody.length;
                this.tone(melody[index], 0.22, {
                    type: 'square',
                    volume: 0.16,
                    music: true
                });
                this.tone(bass[index], 0.28, {
                    type: 'triangle',
                    volume: 0.22,
                    music: true
                });
                this.step++;
            };

            this.musicTimer = setInterval(tick, 280);
        }

        stopMusic() {
            if (this.musicTimer) {
                clearInterval(this.musicTimer);
                this.musicTimer = null;
            }
        }
    }

    NS.Sound = Sound;
})();
