(function () {
    'use strict';

    const NS = (window.SkyPilot = window.SkyPilot || {});

    const $ = (id) => document.getElementById(id);

    class UI {
        constructor() {
            this.screens = {
                menu: $('menu'),
                game: $('hud'),
                pause: $('pause'),
                gameover: $('gameover')
            };

            this.modal = $('developer-modal');
            this.aboutModal = $('about-modal');
            this.cache = {};
            this.denyTimers = {};

            this.buildIcons();
        }

        // Малює піксельні іконки життів і щита з ігрових спрайтів
        buildIcons() {
            const sprites = NS.createSprites();
            this.heartSlots = Array.from(document.querySelectorAll('.life-icon'));
            this.shieldSlot = $('shield-icon');

            this.heartSlots.forEach((canvas) => {
                canvas.width = sprites.heart.width;
                canvas.height = sprites.heart.height;
            });

            this.shieldSlot.width = sprites.shield.width;
            this.shieldSlot.height = sprites.shield.height;

            this.sprites = sprites;
        }

        drawIcon(canvas, sprite, active) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.imageSmoothingEnabled = false;
            ctx.globalAlpha = active ? 1 : 0.25;
            ctx.drawImage(sprite, 0, 0);
            ctx.globalAlpha = 1;
        }

        setText(id, value) {
            if (this.cache[id] === value) return;

            this.cache[id] = value;
            $(id).textContent = value;
        }

        setScreenVisibility(name, visible) {
            this.screens[name].classList.toggle('hidden', !visible);
        }

        showScreen(name) {
            Object.keys(this.screens).forEach((key) => {
                this.setScreenVisibility(key, key === name);
            });

            if (name === 'menu') {
                this.setText('menu-best', 'Рекорд: ' + this.cache.best);
            }

            if (name === 'gameover') {
                this.setText('over-score', 'Рахунок: ' + this.cache.score);
                this.setText('over-best', 'Рекорд: ' + this.cache.best);
                $('over-record').classList.toggle('hidden', this.cache.newRecord !== 'true');
            }

            if (name === 'game') {
                this.modal.classList.add('hidden');
                this.aboutModal.classList.add('hidden');
            }
        }

        updateHud(game) {
            this.setText('hud-score', String(game.score));
            this.setText('hud-best', String(game.best));
            this.setText('hud-level', String(game.level));
            this.setText('hud-turbo', game.turboTime > 0 ? game.turboTime.toFixed(1) + ' с' : '—');

            this.cache.best = String(game.best);
            this.cache.score = String(game.score);
            this.cache.newRecord = String(game.newRecord);

            const energy = Math.round(game.energy);
            if (this.cache.energy !== energy) {
                this.cache.energy = energy;
                $('energy-fill').style.width = energy + '%';
                $('energy-value').textContent = energy + ' / ' + NS.CONSTANTS.MAX_ENERGY;
            }

            if (this.cache.lives !== game.lives) {
                this.cache.lives = game.lives;
                this.heartSlots.forEach((canvas, index) => {
                    this.drawIcon(canvas, this.sprites.heart, index < game.lives);
                });
            }

            if (this.cache.shields !== game.shields) {
                this.cache.shields = game.shields;
                this.drawIcon(this.shieldSlot, this.sprites.shield, game.shields > 0);
            }

            const abilities = NS.CONSTANTS.ABILITIES;
            Object.keys(abilities).forEach((name) => {
                const button = $('ability-' + name);
                const available = game.energy >= abilities[name].cost;
                const key = 'ability-' + name;

                if (this.cache[key] !== available) {
                    this.cache[key] = available;
                    button.classList.toggle('unavailable', !available);
                }
            });
        }

        denyAbility(name) {
            const button = $('ability-' + name);
            button.classList.add('denied');

            clearTimeout(this.denyTimers[name]);
            this.denyTimers[name] = setTimeout(() => {
                button.classList.remove('denied');
            }, 250);
        }

        openDeveloper() {
            this.modal.classList.remove('hidden');
        }

        closeDeveloper() {
            this.modal.classList.add('hidden');
        }

        openAbout() {
            this.aboutModal.classList.remove('hidden');
        }

        closeAbout() {
            this.aboutModal.classList.add('hidden');
        }
    }

    NS.UI = UI;
})();
