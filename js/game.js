(function () {
    'use strict';

    const NS = (window.SkyPilot = window.SkyPilot || {});
    const PALETTE = NS.PALETTE;

    const WIDTH = 960;
    const HEIGHT = 540;

    const MAX_LIVES = 3;
    const MAX_ENERGY = 100;
    const MAX_SHIELDS = 1;
    const INVULNERABILITY_TIME = 1.5;
    const TURBO_TIME = 5;
    const TURBO_MULTIPLIER = 1.7;
    const PLAYER_SPEED = 300;

    const ABILITIES = {
        heal: { key: '1', code: 'Digit1', cost: 50, label: 'РОСА' },
        shield: { key: '2', code: 'Digit2', cost: 75, label: 'МІСЯЧНИЙ ЩИТ' },
        turbo: { key: '3', code: 'Digit3', cost: 100, label: 'ПОПУТНИЙ ВІТЕР' }
    };

    const BEST_KEY = 'skyPilotBestScore';

    class Game {
        constructor(canvas, ui) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');
            this.canvas.width = WIDTH;
            this.canvas.height = HEIGHT;
            this.ctx.imageSmoothingEnabled = false;

            this.width = WIDTH;
            this.height = HEIGHT;
            this.ui = ui;

            this.sprites = NS.createSprites();
            this.input = new NS.Input();
            this.sound = new NS.Sound();
            this.background = new NS.Background(this);
            this.particles = new NS.Particles(this);
            this.player = new NS.Player(this);
            this.objects = new NS.Objects(this);

            this.state = 'menu';
            this.time = 0;
            this.best = this.loadBest();
            this.resetRun();

            this.lastFrame = 0;
            this.loop = this.loop.bind(this);

            window.addEventListener('keydown', (event) => this.onKeyDown(event));
            document.addEventListener('visibilitychange', () => {
                if (document.hidden && this.state === 'playing') {
                    this.pause();
                }
            });

            this.ui.updateHud(this);
            this.ui.showScreen('menu');
            requestAnimationFrame(this.loop);
        }

        loadBest() {
            try {
                const value = parseInt(localStorage.getItem(BEST_KEY), 10);
                return Number.isFinite(value) && value > 0 ? value : 0;
            } catch (error) {
                return 0;
            }
        }

        saveBest() {
            try {
                localStorage.setItem(BEST_KEY, String(this.best));
            } catch (error) {
                // Сховище недоступне — рекорд просто не збережеться
            }
        }

        resetRun() {
            this.score = 0;
            this.lives = MAX_LIVES;
            this.energy = 0;
            this.shields = 0;
            this.turboTime = 0;
            this.invulnerability = 0;
            this.elapsed = 0;
            this.level = 1;
            this.shake = 0;
            this.flash = 0;
            this.newRecord = false;

            this.particles.reset();
            this.objects.reset();
            this.player.reset();
        }

        // Поступове ускладнення гри
        get objectSpeed() {
            return 200 + Math.min(280, this.elapsed * 3);
        }

        get spawnInterval() {
            return Math.max(0.55, 1.7 - this.elapsed * 0.012);
        }

        get playerSpeed() {
            return this.turboTime > 0 ? PLAYER_SPEED * TURBO_MULTIPLIER : PLAYER_SPEED;
        }

        start() {
            this.sound.init();
            this.resetRun();
            this.state = 'playing';
            this.sound.play('button');
            this.sound.startMusic();
            this.input.reset();
            this.ui.showScreen('game');
            this.ui.updateHud(this);
        }

        pause() {
            if (this.state !== 'playing') return;

            this.state = 'paused';
            this.sound.stopMusic();
            this.ui.showScreen('pause');
        }

        resume() {
            if (this.state !== 'paused') return;

            this.state = 'playing';
            this.sound.play('button');
            this.sound.startMusic();
            this.input.reset();
            this.lastFrame = performance.now();
            this.ui.showScreen('game');
        }

        toMenu() {
            this.sound.stopMusic();
            this.resetRun();
            this.state = 'menu';
            this.ui.updateHud(this);
            this.ui.showScreen('menu');
        }

        gameOver() {
            this.state = 'gameover';
            this.sound.stopMusic();
            this.sound.play('gameOver');

            if (this.score > this.best) {
                this.best = this.score;
                this.newRecord = true;
                this.saveBest();
            }

            this.ui.updateHud(this);
            this.ui.showScreen('gameover');
        }

        onKeyDown(event) {
            if (event.repeat) return;

            if (event.code === 'Escape' || event.code === 'KeyP') {
                if (this.state === 'playing') {
                    this.pause();
                } else if (this.state === 'paused') {
                    this.resume();
                }
                return;
            }

            if (this.state !== 'playing') return;

            for (const name of Object.keys(ABILITIES)) {
                if (event.code === ABILITIES[name].code ||
                    event.code === 'Numpad' + ABILITIES[name].key) {
                    this.useAbility(name);
                    return;
                }
            }
        }

        useAbility(name) {
            if (this.state !== 'playing') return;

            const ability = ABILITIES[name];
            if (!ability) return;

            if (this.energy < ability.cost) {
                this.sound.play('denied');
                this.ui.denyAbility(name);
                return;
            }

            if (name === 'heal') {
                if (this.lives >= MAX_LIVES) {
                    this.sound.play('denied');
                    this.ui.denyAbility(name);
                    return;
                }

                this.lives++;
                this.particles.burst(
                    this.player.x, this.player.y,
                    [PALETTE.mint, PALETTE.white, PALETTE.turquoise],
                    18, 160, 0.6, 6
                );
                this.particles.popup(this.player.x, this.player.y - 40, '+1', PALETTE.mint);
            } else if (name === 'shield') {
                if (this.shields >= MAX_SHIELDS) {
                    this.sound.play('denied');
                    this.ui.denyAbility(name);
                    return;
                }

                this.shields++;
                this.particles.burst(
                    this.player.x, this.player.y,
                    [PALETTE.turquoise, PALETTE.mint],
                    18, 160, 0.6, 6
                );
                this.particles.popup(this.player.x, this.player.y - 40, 'МІСЯЧНИЙ ЩИТ', PALETTE.turquoise);
            } else if (name === 'turbo') {
                this.turboTime = TURBO_TIME;
                this.particles.burst(
                    this.player.x, this.player.y,
                    [PALETTE.yellow, PALETTE.pale, PALETTE.white],
                    24, 220, 0.6, 6
                );
                this.particles.popup(this.player.x, this.player.y - 40, 'ПОПУТНИЙ ВІТЕР', PALETTE.yellow);
            }

            this.energy -= ability.cost;
            this.sound.play(name);
            this.ui.updateHud(this);
        }

        handleCollisions() {
            if (this.invulnerability > 0) return;

            const { collected, hitClouds } = this.objects.collide(this.player);

            for (const star of collected) {
                this.score += star.type.points;
                this.energy = Math.min(MAX_ENERGY, this.energy + star.type.energy);

                this.particles.burst(
                    star.x, star.y, star.type.colors, 10, 150, 0.45, 6
                );
                this.particles.popup(
                    star.x, star.y - 20, '+' + star.type.points, star.type.popup
                );
                this.sound.play(star.type.sound);
            }

            if (hitClouds.length > 0) {
                const cloud = hitClouds[0];

                this.particles.burst(
                    cloud.x, cloud.y,
                    [PALETTE.stormLight, PALETTE.yellow, PALETTE.white],
                    16, 200, 0.5, 6
                );

                if (this.shields > 0) {
                    this.shields--;
                    this.invulnerability = 1;
                    this.sound.play('shieldBlock');
                    this.particles.popup(
                        this.player.x, this.player.y - 40, 'МІСЯЧНИЙ ЩИТ', PALETTE.turquoise
                    );
                } else {
                    this.lives--;
                    this.invulnerability = INVULNERABILITY_TIME;
                    this.shake = 0.35;
                    this.flash = 0.25;
                    this.sound.play('hit');
                    this.particles.popup(
                        this.player.x, this.player.y - 40, '-1', PALETTE.yellow
                    );

                    if (this.lives <= 0) {
                        this.gameOver();
                        return;
                    }
                }
            }

            if (collected.length > 0 || hitClouds.length > 0) {
                this.ui.updateHud(this);
            }
        }

        update(dt) {
            this.time += dt;

            if (this.state !== 'playing') {
                // У меню та на паузі рухається лише тло
                if (this.state !== 'paused') {
                    this.background.update(dt);
                }
                return;
            }

            this.elapsed += dt;
            this.level = 1 + Math.floor(this.elapsed / 20);

            if (this.invulnerability > 0) this.invulnerability = Math.max(0, this.invulnerability - dt);
            if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
            if (this.flash > 0) this.flash = Math.max(0, this.flash - dt);

            if (this.turboTime > 0) {
                this.turboTime = Math.max(0, this.turboTime - dt);
            }

            this.background.update(dt);
            this.player.update(dt, this.input, this.playerSpeed);
            this.objects.update(dt, this.objectSpeed, this.spawnInterval);
            this.handleCollisions();
            this.particles.update(dt);
            this.ui.updateHud(this);
        }

        render() {
            const ctx = this.ctx;
            ctx.save();

            if (this.shake > 0) {
                const power = Math.ceil(this.shake * 20);
                ctx.translate(
                    Math.round((Math.random() - 0.5) * power),
                    Math.round((Math.random() - 0.5) * power)
                );
            }

            this.background.render(ctx);

            if (this.state !== 'menu') {
                this.objects.render(ctx, this.time);
                this.particles.render(ctx);
                this.player.render(ctx, this.time);
                this.particles.renderPopups(ctx);
            } else {
                this.renderMenuPlane(ctx);
            }

            ctx.restore();

            if (this.flash > 0) {
                ctx.globalAlpha = Math.min(0.5, this.flash * 2);
                ctx.fillStyle = PALETTE.white;
                ctx.fillRect(0, 0, this.width, this.height);
                ctx.globalAlpha = 1;
            }

            if (this.turboTime > 0 && this.state === 'playing') {
                // Смуги швидкості на краях екрана
                ctx.globalAlpha = 0.25;
                ctx.fillStyle = PALETTE.pale;

                for (let i = 0; i < 6; i++) {
                    const y = ((this.time * 900 + i * 97) % (this.height + 60)) - 60;
                    ctx.fillRect(0, Math.round(y / 3) * 3, this.width, 3);
                }

                ctx.globalAlpha = 1;
            }
        }

        renderMenuPlane(ctx) {
            const size = this.player.spriteSize;
            const x = this.width / 2;
            const y = this.height / 2 + Math.round(Math.sin(this.time * 2) * 4) * 3;

            ctx.save();
            ctx.translate(Math.round(x), y);
            ctx.rotate(Math.sin(this.time * 1.2) * 0.12);
            ctx.drawImage(this.sprites.plane, -size / 2, -size / 2, size, size);
            ctx.restore();
        }

        loop(timestamp) {
            const dt = Math.min(0.05, Math.max(0, (timestamp - this.lastFrame) / 1000));
            this.lastFrame = timestamp;

            this.update(dt);
            this.render();

            requestAnimationFrame(this.loop);
        }
    }

    NS.Game = Game;
    NS.CONSTANTS = {
        WIDTH,
        HEIGHT,
        MAX_LIVES,
        MAX_ENERGY,
        MAX_SHIELDS,
        TURBO_TIME,
        ABILITIES,
        BEST_KEY
    };
})();
