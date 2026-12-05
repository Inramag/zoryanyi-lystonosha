(function () {
    'use strict';

    const NS = (window.SkyPilot = window.SkyPilot || {});
    const PALETTE = NS.PALETTE;

    // Піксельний шрифт 3×5 / 5×5 для спливаючих написів
    const GLYPHS = {
        '0': ['XXX', 'X.X', 'X.X', 'X.X', 'XXX'],
        '1': ['.X.', 'XX.', '.X.', '.X.', 'XXX'],
        '2': ['XXX', '..X', 'XXX', 'X..', 'XXX'],
        '3': ['XXX', '..X', '.XX', '..X', 'XXX'],
        '4': ['X.X', 'X.X', 'XXX', '..X', '..X'],
        '5': ['XXX', 'X..', 'XXX', '..X', 'XXX'],
        '6': ['XXX', 'X..', 'XXX', 'X.X', 'XXX'],
        '7': ['XXX', '..X', '..X', '..X', '..X'],
        '8': ['XXX', 'X.X', 'XXX', 'X.X', 'XXX'],
        '9': ['XXX', 'X.X', 'XXX', '..X', 'XXX'],
        '+': ['...', '.X.', 'XXX', '.X.', '...'],
        '-': ['...', '...', 'XXX', '...', '...'],
        'Щ': ['X...X', 'X...X', 'X...X', 'X...X', 'XXXXX'],
        'И': ['X...X', 'X..XX', 'X.X.X', 'XX..X', 'X...X'],
        'Т': ['XXXXX', '..X..', '..X..', '..X..', '..X..']
    };

    class Particles {
        constructor(game) {
            this.game = game;
            this.items = [];
            this.popups = [];
        }

        reset() {
            this.items.length = 0;
            this.popups.length = 0;
        }

        spawn(x, y, vx, vy, life, color, size) {
            this.items.push({
                x, y, vx, vy,
                life,
                maxLife: life,
                color,
                size
            });
        }

        burst(x, y, colors, count, speed, life, size) {
            for (let i = 0; i < count; i++) {
                const angle = Math.random() * Math.PI * 2;
                const velocity = speed * (0.4 + Math.random() * 0.6);

                this.spawn(
                    x,
                    y,
                    Math.cos(angle) * velocity,
                    Math.sin(angle) * velocity,
                    life * (0.6 + Math.random() * 0.4),
                    colors[i % colors.length],
                    size
                );
            }
        }

        popup(x, y, text, color) {
            this.popups.push({
                x, y,
                text,
                color,
                life: 0.8,
                maxLife: 0.8
            });
        }

        update(dt) {
            for (const item of this.items) {
                item.x += item.vx * dt;
                item.y += item.vy * dt;
                item.life -= dt;
            }

            this.items = this.items.filter((item) => item.life > 0);

            for (const popup of this.popups) {
                popup.y -= 50 * dt;
                popup.life -= dt;
            }

            this.popups = this.popups.filter((popup) => popup.life > 0);
        }

        render(ctx) {
            for (const item of this.items) {
                ctx.globalAlpha = Math.max(0.15, item.life / item.maxLife);
                ctx.fillStyle = item.color;
                ctx.fillRect(
                    Math.round(item.x / 3) * 3,
                    Math.round(item.y / 3) * 3,
                    item.size,
                    item.size
                );
            }

            ctx.globalAlpha = 1;
        }

        renderPopups(ctx) {
            for (const popup of this.popups) {
                ctx.globalAlpha = Math.min(1, popup.life / 0.3);
                this.drawText(ctx, popup.text, popup.x, popup.y, popup.color);
            }

            ctx.globalAlpha = 1;
        }

        measureText(text) {
            let width = 0;

            for (const char of text) {
                const glyph = GLYPHS[char];
                width += (glyph ? glyph[0].length : 3) + 1;
            }

            return (width - 1) * 3;
        }

        drawText(ctx, text, x, y, color) {
            const startX = Math.round((x - this.measureText(text) / 2) / 3) * 3;
            const startY = Math.round(y / 3) * 3;
            let offset = 0;

            for (const char of text) {
                const glyph = GLYPHS[char];

                if (!glyph) {
                    offset += 4;
                    continue;
                }

                for (let row = 0; row < glyph.length; row++) {
                    for (let col = 0; col < glyph[row].length; col++) {
                        if (glyph[row][col] !== 'X') continue;

                        // Тінь
                        ctx.fillStyle = PALETTE.outline;
                        ctx.fillRect(
                            startX + (offset + col) * 3 + 3,
                            startY + row * 3 + 3,
                            3, 3
                        );

                        ctx.fillStyle = color;
                        ctx.fillRect(
                            startX + (offset + col) * 3,
                            startY + row * 3,
                            3, 3
                        );
                    }
                }

                offset += glyph[0].length + 1;
            }
        }
    }

    NS.Particles = Particles;
})();
