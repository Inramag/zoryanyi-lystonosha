(function () {
    'use strict';

    const NS = (window.SkyPilot = window.SkyPilot || {});
    const PALETTE = NS.PALETTE;

    class Player {
        constructor(game) {
            this.game = game;
            this.radius = 24;
            this.speed = 300;
            this.spriteSize = 24 * NS.SCALE;
            this.reset();
        }

        reset() {
            this.x = 160;
            this.y = this.game.height / 2;
            this.angle = 0;
            this.trailTimer = 0;
        }

        update(dt, input, currentSpeed) {
            let dx = input.horizontal;
            let dy = input.vertical;

            // Нормалізація діагонального руху
            if (dx !== 0 && dy !== 0) {
                dx *= Math.SQRT1_2;
                dy *= Math.SQRT1_2;
            }

            this.x += dx * currentSpeed * dt;
            this.y += dy * currentSpeed * dt;

            // Плавний поворот у напрямку руху
            if (dx !== 0 || dy !== 0) {
                const targetAngle = Math.atan2(dy, dx) + Math.PI / 2;
                let difference = targetAngle - this.angle;

                while (difference > Math.PI) difference -= Math.PI * 2;
                while (difference < -Math.PI) difference += Math.PI * 2;

                this.angle += difference * Math.min(1, dt * 10);
            }

            // Обмеження в межах ігрового поля
            const radius = this.radius;
            this.x = Math.max(radius, Math.min(this.game.width - radius, this.x));
            this.y = Math.max(radius, Math.min(this.game.height - radius, this.y));

            this.emitTrail(dt);
        }

        emitTrail(dt) {
            const turbo = this.game.turboTime > 0;
            this.trailTimer -= dt;

            if (this.trailTimer > 0) return;

            this.trailTimer = turbo ? 0.02 : 0.045;

            const dirX = Math.sin(this.angle);
            const dirY = -Math.cos(this.angle);
            const colors = turbo
                ? [PALETTE.yellow, PALETTE.pale, PALETTE.turquoise]
                : [PALETTE.ice, PALETTE.sky, PALETTE.white];

            this.game.particles.spawn(
                this.x - dirX * 30 + (Math.random() - 0.5) * 8,
                this.y - dirY * 30 + (Math.random() - 0.5) * 8,
                -60 + (Math.random() - 0.5) * 30,
                (Math.random() - 0.5) * 30,
                turbo ? 0.45 : 0.3,
                colors[Math.floor(Math.random() * colors.length)],
                turbo ? 6 : 3
            );
        }

        render(ctx, time) {
            const invulnerable = this.game.invulnerability > 0;
            const blink = invulnerable && Math.floor(time / 0.1) % 2 === 0;

            ctx.save();
            ctx.translate(Math.round(this.x), Math.round(this.y));

            // Кільце активного щита
            if (this.game.shields > 0) {
                this.renderShield(ctx, time);
            }

            ctx.rotate(this.angle);
            ctx.globalAlpha = blink ? 0.3 : 1;
            ctx.drawImage(
                this.game.sprites.plane,
                -this.spriteSize / 2,
                -this.spriteSize / 2,
                this.spriteSize,
                this.spriteSize
            );
            ctx.restore();
            ctx.globalAlpha = 1;
        }

        renderShield(ctx, time) {
            const count = 12;
            const radius = 42;

            for (let i = 0; i < count; i++) {
                // Обертання пунктирного кільця
                if ((i + Math.floor(time * 8)) % 3 === 0) continue;

                const angle = (i / count) * Math.PI * 2 + time * 1.5;
                const x = Math.round((Math.cos(angle) * radius) / 3) * 3;
                const y = Math.round((Math.sin(angle) * radius) / 3) * 3;

                ctx.fillStyle = i % 2 === 0 ? PALETTE.turquoise : PALETTE.mint;
                ctx.fillRect(x - 3, y - 3, 6, 6);
            }
        }
    }

    NS.Player = Player;
})();
