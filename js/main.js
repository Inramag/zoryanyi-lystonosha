(function () {
    'use strict';

    const NS = window.SkyPilot;

    function init() {
        const ui = new NS.UI();
        const game = new NS.Game(document.getElementById('game'), ui);

        const click = (id, handler) => {
            document.getElementById(id).addEventListener('click', () => {
                game.sound.init();
                handler();
            });
        };

        click('btn-start', () => game.start());
        click('btn-resume', () => game.resume());
        click('btn-restart', () => game.start());
        click('btn-restart-over', () => game.start());
        click('btn-menu-pause', () => game.toMenu());
        click('btn-menu-over', () => game.toMenu());
        click('btn-pause', () => game.pause());

        click('btn-developer', () => {
            game.sound.play('button');
            ui.openDeveloper();
        });

        click('btn-developer-close', () => {
            game.sound.play('button');
            ui.closeDeveloper();
        });

        click('btn-about', () => {
            game.sound.play('button');
            ui.openAbout();
        });

        click('btn-about-close', () => {
            game.sound.play('button');
            ui.closeAbout();
        });

        click('btn-mute', () => {
            const muted = !game.sound.muted;
            game.sound.setMuted(muted);
            document.getElementById('btn-mute').textContent = muted ? 'Звук: вимк' : 'Звук: увімк';
        });

        Object.keys(NS.CONSTANTS.ABILITIES).forEach((name) => {
            click('ability-' + name, () => game.useAbility(name));
        });

        // Клік по затемненому тлу закриває вікно розробника або вікно про гру
        document.getElementById('developer-modal').addEventListener('click', (event) => {
            if (event.target.id === 'developer-modal') {
                ui.closeDeveloper();
            }
        });

        document.getElementById('about-modal').addEventListener('click', (event) => {
            if (event.target.id === 'about-modal') {
                ui.closeAbout();
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
