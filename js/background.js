(function () {
    'use strict';

    const NS = (window.SkyPilot = window.SkyPilot || {});

    const SKY_BANDS = [
        '#060a1d', '#090f29', '#0d1637', '#121f48',
        '#17295a', '#1c346c', '#22407f'
    ];

    const AURORA_WIDTH = 160;
    const AURORA_HEIGHT = 45;
    const AURORA_SCALE = 8;

    class Background {
        constructor(game) {
            this.game = game;
            this.time = 0;

            // Паралакс-зорі
            this.starLayers = [
                { speed: 8, size: 2, stars: this.makeStars(46) },
                { speed: 16, size: 3, stars: this.makeStars(32) },
                { speed: 28, size: 4, stars: this.makeStars(20) }
            ];

            // Паралакс-хмари
            this.cloudLayers = [
                { speed: 20, scale: 3, alpha: 0.16, clouds: this.makeClouds(5) },
                { speed: 40, scale: 4, alpha: 0.24, clouds: this.makeClouds(4) },
                { speed: 70, scale: 6, alpha: 0.34, clouds: this.makeClouds(3) }
            ];

            // Аврора у низькій роздільній здатності
            this.auroraCanvas = document.createElement('canvas');
            this.auroraCanvas.width = AURORA_WIDTH;
            this.auroraCanvas.height = AURORA_HEIGHT;
            this.auroraCtx = this.auroraCanvas.getContext('2d');
            this.auroraImage = this.auroraCtx.createImageData(AURORA_WIDTH, AURORA_HEIGHT);
            this.auroraPhase = 0;

            // Декоративна далека блискавка
            this.lightningTimer = 5;
            this.lightning = null;
        }

        makeStars(count) {
            const stars = [];

            for (let i = 0; i < count; i++) {
                stars.push({
                    x: Math.random() * this.game.width,
                    y: Math.random() * this.game.height,
                    phase: Math.random() * Math.PI * 2,
                    speed: 1.5 + Math.random() * 2.5
                });
            }

            return stars;
        }

        makeClouds(count) {
            const clouds = [];

            for (let i = 0; i < count; i++) {
                clouds.push({
                    x: Math.random() * (this.game.width + 300) - 150,
                    y: 40 + Math.random() * (this.game.height - 180)
                });
            }

            return clouds;
        }

        update(dt) {
            const width = this.game.width;
            this.time += dt;
            this.auroraPhase += dt * 0.5;

            for (const layer of this.starLayers) {
                for (const star of layer.stars) {
                    star.x -= layer.speed * dt;

                    if (star.x < -4) {
                        star.x = width + 4;
                        star.y = Math.random() * this.game.height;
                    }
                }
            }

            for (const layer of this.cloudLayers) {
                const cloudWidth = 32 * layer.scale;

                for (const cloud of layer.clouds) {
                    cloud.x -= layer.speed * dt;

                    if (cloud.x < -cloudWidth) {
                        cloud.x = width + cloudWidth + Math.random() * 200;
                        cloud.y = 40 + Math.random() * (this.game.height - 180);
                    }
                }
            }

            this.updateAurora();
            this.updateLightning(dt);
        }

        updateAurora() {
            const data = this.auroraImage.data;
            const phase = this.auroraPhase;

            for (let x = 0; x < AURORA_WIDTH; x++) {
                const wave =
                    Math.sin(x * 0.08 + phase) * 0.5 +
                    Math.sin(x * 0.031 - phase * 0.7) * 0.5;
                const height = Math.round(10 + wave * 10);
                const mix = Math.sin(x * 0.02 + phase * 0.5) * 0.5 + 0.5;

                const r = Math.round(34 + (124 - 34) * mix);
                const g = Math.round(214 + (79 - 214) * mix);
                const b = Math.round(195 + (224 - 195) * mix);

                for (let y = 0; y < AURORA_HEIGHT; y++) {
                    const index = (y * AURORA_WIDTH + x) * 4;

                    if (y < height) {
                        // Смугастий піксельний градієнт
                        const alpha = Math.round((1 - y / height) * 110);
                        data[index] = r;
                        data[index + 1] = g;
                        data[index + 2] = b;
                        data[index + 3] = alpha;
                    } else {
                        data[index + 3] = 0;
                    }
                }
            }

            this.auroraCtx.putImageData(this.auroraImage, 0, 0);
        }

        updateLightning(dt) {
            if (this.lightning) {
                this.lightning.time += dt;

                if (this.lightning.time > this.lightning.duration) {
                    this.lightning = null;
                }

                return;
            }

            this.lightningTimer -= dt;

            if (this.lightningTimer <= 0) {
                this.lightningTimer = 4 + Math.random() * 6;
                this.makeLightning();
            }
        }

        makeLightning() {
            const segments = [];
            let x = 200 + Math.random() * (this.game.width - 400);
            let y = 20 + Math.random() * 80;
            const steps = 8 + Math.floor(Math.random() * 6);

            for (let i = 0; i < steps; i++) {
                const nextX = x + (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 14);
                const nextY = y + 12 + Math.random() * 14;
                segments.push({ x1: x, y1: y, x2: nextX, y2: nextY });
                x = nextX;
                y = nextY;
            }

            this.lightning = {
                segments,
                time: 0,
                duration: 0.24
            };
        }

        render(ctx) {
            const width = this.game.width;
            const height = this.game.height;

            // Смугасте нічне небо
            const bandHeight = Math.ceil(height / SKY_BANDS.length);

            for (let i = 0; i < SKY_BANDS.length; i++) {
                ctx.fillStyle = SKY_BANDS[i];
                ctx.fillRect(0, i * bandHeight, width, bandHeight);
            }

            // Аврора
            ctx.drawImage(
                this.auroraCanvas,
                0, 0, AURORA_WIDTH, AURORA_HEIGHT,
                0, 0, AURORA_WIDTH * AURORA_SCALE, AURORA_HEIGHT * AURORA_SCALE
            );

            // Зорі
            for (const layer of this.starLayers) {
                for (const star of layer.stars) {
                    const twinkle = Math.sin(this.time * star.speed + star.phase);
                    ctx.globalAlpha = 0.45 + twinkle * 0.35;
                    ctx.fillStyle = twinkle > 0.6 ? '#8ff5e6' : '#cfe8ff';
                    ctx.fillRect(
                        Math.round(star.x / 2) * 2,
                        Math.round(star.y / 2) * 2,
                        layer.size,
                        layer.size
                    );
                }
            }

            ctx.globalAlpha = 1;

            // Далека блискавка
            if (this.lightning) {
                const flash = Math.floor(this.lightning.time / 0.06) % 2 === 0;

                if (flash) {
                    ctx.globalAlpha = 0.55;
                    ctx.fillStyle = '#cfe8ff';

                    for (const segment of this.lightning.segments) {
                        this.renderSegment(ctx, segment);
                    }

                    ctx.globalAlpha = 0.07;
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, width, height);
                    ctx.globalAlpha = 1;
                }
            }

            // Хмари
            for (const layer of this.cloudLayers) {
                ctx.globalAlpha = layer.alpha;

                for (const cloud of layer.clouds) {
                    ctx.drawImage(
                        this.game.sprites.cloud,
                        Math.round(cloud.x),
                        Math.round(cloud.y),
                        32 * layer.scale,
                        16 * layer.scale
                    );
                }
            }

            ctx.globalAlpha = 1;
        }

        renderSegment(ctx, segment) {
            const steps = Math.max(
                Math.abs(segment.x2 - segment.x1),
                Math.abs(segment.y2 - segment.y1)
            ) / 3;

            for (let i = 0; i <= steps; i++) {
                const t = steps === 0 ? 0 : i / steps;
                const x = segment.x1 + (segment.x2 - segment.x1) * t;
                const y = segment.y1 + (segment.y2 - segment.y1) * t;
                ctx.fillRect(Math.round(x / 3) * 3, Math.round(y / 3) * 3, 3, 6);
            }
        }
    }

    NS.Background = Background;
})();
