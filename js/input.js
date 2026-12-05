(function () {
    'use strict';

    const NS = (window.SkyPilot = window.SkyPilot || {});

    const MOVE_KEYS = new Set([
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
        'KeyW', 'KeyA', 'KeyS', 'KeyD'
    ]);

    class Input {
        constructor() {
            this.keys = new Set();

            window.addEventListener('keydown', (event) => {
                if (MOVE_KEYS.has(event.code)) {
                    event.preventDefault();
                }
                this.keys.add(event.code);
            });

            window.addEventListener('keyup', (event) => {
                this.keys.delete(event.code);
            });

            // Під час втрати фокусу не має залишатися «затиснутих» клавіш
            window.addEventListener('blur', () => this.reset());
        }

        isDown(code) {
            return this.keys.has(code);
        }

        get horizontal() {
            const right = this.isDown('ArrowRight') || this.isDown('KeyD');
            const left = this.isDown('ArrowLeft') || this.isDown('KeyA');
            return (right ? 1 : 0) - (left ? 1 : 0);
        }

        get vertical() {
            const down = this.isDown('ArrowDown') || this.isDown('KeyS');
            const up = this.isDown('ArrowUp') || this.isDown('KeyW');
            return (down ? 1 : 0) - (up ? 1 : 0);
        }

        reset() {
            this.keys.clear();
        }
    }

    NS.Input = Input;
})();
