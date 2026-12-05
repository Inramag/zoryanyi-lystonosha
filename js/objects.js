(function () {
    'use strict';

    const NS = (window.SkyPilot = window.SkyPilot || {});
    const PALETTE = NS.PALETTE;

    const STAR_TYPES = [
        {
            id: 'common',
            chance: 0.7,
            points: 5,
            energy: 5,
            radius: 14,
            sprite: 'starCommon',
            colors: [PALETTE.yellow, PALETTE.pale, PALETTE.gold],
            popup: PALETTE.yellow,
            sound: 'star'
        },
        {
            id: 'improved',
            chance: 0.25,
            points: 10,
            energy: 10,
            radius: 16,
            sprite: 'starImproved',
            colors: [PALETTE.turquoise, PALETTE.mint, PALETTE.white],
            popup: PALETTE.mint,
            sound: 'starImproved'
        },
        {
            id: 'rare',
            chance: 0.05,
            points: 15,
            energy: 15,
            radius: 22,
            sprite: 'starRare',
            colors: [PALETTE.violet, PALETTE.lilac, PALETTE.white],
            popup: PALETTE.lilac,
            sound: 'starRare'
        }
    ];

    const STAR_INTERVAL = 0.9;
    const FIRST_CLOUD_DELAY = 2;
    const FIRST_STAR_DELAY = 0.5;
    const SAFE_GAP = 70;

    class Objects {
        constructor(game) {
            this.game = game;
            this.reset();
        }

        reset() {
            this.stars = [];
            this.clouds = [];
            this.starTimer = FIRST_STAR_DELAY;
            this.cloudTimer = FIRST_CLOUD_DELAY;
        }

        update(dt, objectSpeed, spawnInterval) {
            this.starTimer -= dt;
            this.cloudTimer -= dt;

            if (this.starTimer <= 0) {
                this.spawnStar(objectSpeed);
                this.starTimer = STAR_INTERVAL;
            }

            if (this.cloudTimer <= 0) {
                this.spawnCloud(objectSpeed);
                this.cloudTimer = spawnInterval;
            }

            this.moveList(this.stars, dt);
            this.moveList(this.clouds, dt);
        }

        moveList(list, dt) {
            for (const object of list) {
                object.x -= object.speed * dt;
            }

            // Об'єкти, що вийшли за ліву межу, видаляються
            for (let i = list.length - 1; i >= 0; i--) {
                if (list[i].x < -list[i].radius * 2) {
                    list.splice(i, 1);
                }
            }
        }

        pickStarType() {
            const roll = Math.random();
            let accumulated = 0;

            for (const type of STAR_TYPES) {
                accumulated += type.chance;

                if (roll < accumulated) {
                    return type;
                }
            }

            return STAR_TYPES[0];
        }

        // Випадкова Y із перевіркою, що новий об'єкт не перекриває наявні
        findSpawnY(radius) {
            const x = this.game.width + radius;

            for (let attempt = 0; attempt < 25; attempt++) {
                const y = radius + Math.random() * (this.game.height - radius * 2);

                if (this.isFree(x, y, radius)) {
                    return y;
                }
            }

            return null;
        }

        isFree(x, y, radius) {
            const lists = [this.stars, this.clouds];

            for (const list of lists) {
                for (const object of list) {
                    const distance = Math.hypot(x - object.x, y - object.y);

                    if (distance < radius + object.radius + SAFE_GAP) {
                        return false;
                    }
                }
            }

            return true;
        }

        spawnStar(objectSpeed) {
            const type = this.pickStarType();
            const y = this.findSpawnY(type.radius);

            if (y === null) return;

            this.stars.push({
                type,
                radius: type.radius,
                x: this.game.width + type.radius,
                y,
                speed: objectSpeed,
                phase: Math.random() * Math.PI * 2,
                age: 0
            });
        }

        spawnCloud(objectSpeed) {
            const radius = 34;
            const y = this.findSpawnY(radius);

            if (y === null) return;

            this.clouds.push({
                radius,
                x: this.game.width + radius,
                y,
                speed: objectSpeed,
                phase: Math.random() * Math.PI * 2
            });
        }

        // Перевірка зіткнень. Об'єкт, з яким відбулося зіткнення, видаляється
        // одразу, тому повторне нарахування очок або шкоди неможливе.
        collide(player) {
            const collected = [];
            const hitClouds = [];

            for (let i = this.stars.length - 1; i >= 0; i--) {
                const star = this.stars[i];
                const distance = Math.hypot(player.x - star.x, player.y - star.y);

                if (distance < player.radius + star.radius) {
                    collected.push(star);
                    this.stars.splice(i, 1);
                }
            }

            for (let i = this.clouds.length - 1; i >= 0; i--) {
                const cloud = this.clouds[i];
                const distance = Math.hypot(player.x - cloud.x, player.y - cloud.y);

                if (distance < player.radius + cloud.radius) {
                    hitClouds.push(cloud);
                    this.clouds.splice(i, 1);
                }
            }

            return { collected, hitClouds };
        }

        render(ctx, time) {
            const sprites = this.game.sprites;
            const scale = NS.SCALE;

            for (const cloud of this.clouds) {
                const frame = Math.floor(time / 0.14 + cloud.phase) % 2;
                const sprite = frame === 0 ? sprites.stormA : sprites.stormB;
                const size = 32 * scale;
                const bob = Math.round(Math.sin(time * 2 + cloud.phase) * 1) * 3;

                ctx.drawImage(
                    sprite,
                    Math.round(cloud.x - size / 2),
                    Math.round(cloud.y - size / 2) + bob,
                    size,
                    size
                );
            }

            for (const star of this.stars) {
                const sprite = sprites[star.type.sprite];
                const size = sprite.width * scale;
                const bob = Math.round(Math.sin(time * 3 + star.phase)) * 3;

                ctx.drawImage(
                    sprite,
                    Math.round(star.x - size / 2),
                    Math.round(star.y - size / 2) + bob,
                    size,
                    size
                );

                this.renderSparkle(ctx, star, time);
            }
        }

        // Іскри для покращеної та рідкісної зірки
        renderSparkle(ctx, star, time) {
            if (star.type.id === 'common') return;

            const dots = star.type.id === 'rare' ? 4 : 2;
            const orbit = star.type.id === 'rare' ? 40 : 30;

            for (let i = 0; i < dots; i++) {
                const angle = time * 2.4 + star.phase + (i / dots) * Math.PI * 2;
                const x = star.x + Math.cos(angle) * orbit;
                const y = star.y + Math.sin(angle) * orbit;

                ctx.fillStyle = star.type.id === 'rare' ? PALETTE.white : PALETTE.mint;
                ctx.fillRect(
                    Math.round(x / 3) * 3 - 3,
                    Math.round(y / 3) * 3 - 3,
                    6,
                    6
                );
            }
        }
    }

    NS.Objects = Objects;
    NS.STAR_TYPES = STAR_TYPES;
})();
