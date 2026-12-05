(function () {
    'use strict';

    const NS = (window.SkyPilot = window.SkyPilot || {});

    // Єдина палітра гри
    const PALETTE = {
        outline: '#070b1c',
        navy: '#16224f',
        blue: '#2f6fe0',
        sky: '#6fb7ff',
        ice: '#cfe8ff',
        white: '#ffffff',
        turquoise: '#22d6c3',
        mint: '#8ff5e6',
        yellow: '#ffd93b',
        gold: '#f2a51d',
        pale: '#fff6b8',
        violet: '#7c4fe0',
        lilac: '#b99bff',
        plum: '#3d2c73',
        storm: '#2a2452',
        stormLight: '#4d4688',
        stormDark: '#1b1738'
    };

    NS.PALETTE = PALETTE;
    NS.SCALE = 3; // єдиний масштаб ігрових текстур

    function makeCanvas(width, height) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        return canvas;
    }

    // Перетворює рядки символів у піксельну текстуру й автоматично додає контур
    function fromRows(rows, colors, outlineColor) {
        const height = rows.length;
        const width = rows[0].length;

        for (let y = 0; y < height; y++) {
            if (rows[y].length !== width) {
                throw new Error('Некоректний рядок спрайта: ' + rows[y]);
            }
        }

        const grid = rows.map((row) => row.split(''));
        const canvas = makeCanvas(width, height);
        const ctx = canvas.getContext('2d');

        const solid = (x, y) =>
            x >= 0 && y >= 0 && x < width && y < height && grid[y][x] !== '.';

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const key = grid[y][x];

                if (key !== '.') {
                    ctx.fillStyle = colors[key];
                    ctx.fillRect(x, y, 1, 1);
                } else if (
                    outlineColor &&
                    (solid(x - 1, y) || solid(x + 1, y) ||
                        solid(x, y - 1) || solid(x, y + 1))
                ) {
                    ctx.fillStyle = outlineColor;
                    ctx.fillRect(x, y, 1, 1);
                }
            }
        }

        return canvas;
    }

    function pad(rows) {
        const width = rows[0].length + 2;
        const result = ['.'.repeat(width)];

        for (const row of rows) {
            result.push('.' + row + '.');
        }

        result.push('.'.repeat(width));
        return result;
    }

    function emptyRows(width, height) {
        return Array.from({ length: height }, () => '.'.repeat(width).split(''));
    }

    function fillEllipse(grid, cx, cy, rx, ry, key) {
        for (let y = 0; y < grid.length; y++) {
            for (let x = 0; x < grid[y].length; x++) {
                const nx = (x - cx) / rx;
                const ny = (y - cy) / ry;

                if (nx * nx + ny * ny <= 1) {
                    grid[y][x] = key;
                }
            }
        }
    }

    // Літак (24×24), дивиться вгору
    function makePlane() {
        const rows = [
            '........................',
            '...........ww...........',
            '...........ww...........',
            '..........wwww..........',
            '..........wwww..........',
            '..........wttw..........',
            '..........wttw..........',
            '..........wttw..........',
            '..........wwww..........',
            '..........wwww..........',
            '..bbttttttwwwwttttttbb..',
            '..bbttttttwwwwttttttbb..',
            '..bbttttttwwwwttttttbb..',
            '...bbbbbbwwwwwwbbbbbb...',
            '....nnnn..wwww..nnnn....',
            '..........wwww..........',
            '..........wwww..........',
            '..........wwww..........',
            '.........bwwwwb.........',
            '........bbwwwwbb........',
            '........bb.ww.bb........',
            '...........ww...........',
            '........................',
            '........................'
        ];

        return fromRows(rows, {
            w: PALETTE.white,
            t: PALETTE.turquoise,
            b: PALETTE.sky,
            n: PALETTE.blue
        }, PALETTE.outline);
    }

    function makeCommonStar() {
        const rows = [
            '.......yy.......',
            '.......yy.......',
            '......yyyy......',
            '......yyyy......',
            '.....yyyyyy.....',
            'yyyyyyyyyyyyyyyy',
            '.yyyyyyppyyyyyy.',
            '..yyyyyppyyyyy..',
            '...yyyypppyyy...',
            '....yyyyyyyy....',
            '....yyyyyyyy....',
            '...yyyyyyyyyy...',
            '..yyyyy..yyyyy..',
            '..yyyy....yyyy..',
            '..yy........yy..',
            '................'
        ];

        return fromRows(rows, {
            y: PALETTE.yellow,
            p: PALETTE.pale
        }, PALETTE.gold);
    }

    function makeImprovedStar() {
        const rows = [
            '.......tt.......',
            '.......tt.......',
            '.......tt.......',
            '......tttt......',
            '......tttt......',
            '.....ttmmtt.....',
            '....tttmmttt....',
            '..ttttmmmmtttt..',
            '..tttmmmmmmttt..',
            '..tttmmmmmmttt..',
            '..ttttmmmmtttt..',
            '....tttmmttt....',
            '.....ttmmtt.....',
            '......tttt......',
            '......tttt......',
            '.......tt.......'
        ];

        return fromRows(rows, {
            t: PALETTE.turquoise,
            m: PALETTE.white
        }, PALETTE.blue);
    }

    function makeRareStar() {
        const rows = [
            '...........ww...........',
            '...........ww...........',
            '..........wwww..........',
            '..........wwww..........',
            '.........wwwwww.........',
            '.........wwwwww.........',
            '........wwwwwwww........',
            'wwwwwwwwwwwwwwwwwwwwwwww',
            '.wwwwwwwwwwwwwwwwwwwwww.',
            '..wwwwwwwwwwwwwwwwwwww..',
            '...wwwwwwwwwwwwwwwwww...',
            '....wwwwwwwwwwwwwwww....',
            '.....wwwwwwwwwwwwww.....',
            '......wwwwwwwwwwww......',
            '......wwwwwwwwwwww......',
            '.....wwwwwwwwwwwwww.....',
            '.....wwwwwww..wwwwwww...',
            '....wwwwwww....wwwwwww..',
            '...wwwwww......wwwwww...',
            '...wwwww........wwwww...',
            '..wwwww..........wwwww..',
            '..www..............www..',
            '........................',
            '........................'
        ];

        const grid = rows.map((row) => row.split(''));

        // Світле ядро рідкісної зірки
        for (let y = 7; y <= 15; y++) {
            for (let x = 8; x <= 15; x++) {
                if (grid[y][x] === 'w') {
                    grid[y][x] = 'l';
                }
            }
        }

        for (let y = 9; y <= 13; y++) {
            for (let x = 10; x <= 13; x++) {
                if (grid[y][x] === 'l') {
                    grid[y][x] = 'w';
                }
            }
        }

        return fromRows(grid.map((row) => row.join('')), {
            w: PALETTE.white,
            l: PALETTE.lilac
        }, PALETTE.violet);
    }

    // Грозова хмара (32×32) із блискавкою
    function makeStormCloud(boltColor) {
        const grid = emptyRows(32, 32);

        fillEllipse(grid, 10, 13, 8, 6, 's');
        fillEllipse(grid, 17, 10, 9, 8, 's');
        fillEllipse(grid, 23, 14, 7, 6, 's');
        fillEllipse(grid, 16, 15, 12, 5, 's');

        for (let y = 20; y < 32; y++) {
            for (let x = 0; x < 32; x++) {
                grid[y][x] = '.';
            }
        }

        // Світлий верх і темний низ
        for (let y = 1; y < 20; y++) {
            for (let x = 0; x < 32; x++) {
                if (grid[y][x] !== 's') continue;

                if (grid[y - 1][x] === '.' || grid[y - 2][x] === '.') {
                    grid[y][x] = 'h';
                } else if (y >= 17) {
                    grid[y][x] = 'd';
                }
            }
        }

        // Блискавка
        const bolt = [
            [18, 17, 19], [19, 17, 19],
            [17, 20, 21], [18, 20, 21],
            [16, 22, 23], [17, 22, 23],
            [15, 24, 25], [16, 24, 25], [17, 24, 25], [18, 24, 25],
            [17, 26, 27], [18, 26, 27],
            [16, 28, 29], [17, 28, 29],
            [15, 30, 30]
        ];

        for (const [x, from, to] of bolt) {
            for (let y = from; y <= to; y++) {
                grid[y][x] = 'b';
            }
        }

        return fromRows(grid.map((row) => row.join('')), {
            s: PALETTE.storm,
            h: PALETTE.stormLight,
            d: PALETTE.stormDark,
            b: boltColor
        }, PALETTE.outline);
    }

    // Фонова хмара (32×16)
    function makeBackgroundCloud() {
        const grid = emptyRows(32, 16);

        fillEllipse(grid, 9, 10, 7, 5, 'w');
        fillEllipse(grid, 16, 7, 8, 6, 'w');
        fillEllipse(grid, 23, 10, 7, 5, 'w');
        fillEllipse(grid, 16, 11, 13, 4, 'w');

        for (let x = 0; x < 32; x++) {
            grid[14][x] = '.';
            grid[15][x] = '.';
        }

        for (let y = 1; y < 14; y++) {
            for (let x = 0; x < 32; x++) {
                if (grid[y][x] === 'w' && y >= 11) {
                    grid[y][x] = 'i';
                }
            }
        }

        return fromRows(grid.map((row) => row.join('')), {
            w: PALETTE.white,
            i: PALETTE.ice
        }, null);
    }

    function makeHeart() {
        const rows = pad([
            '.yy...yy.',
            'yyyy.yyyy',
            'yyyyyyyyy',
            'yyyyyyyyy',
            '.yyyyyyy.',
            '..yyyyy..',
            '...yyy...',
            '....y....'
        ]);

        return fromRows(rows, {
            y: PALETTE.yellow
        }, PALETTE.outline);
    }

    function makeShieldIcon() {
        const rows = pad([
            '..tttttt..',
            '.tmmttttt.',
            'ttmmtttttt',
            'tttttttttt',
            'tttttttttt',
            'tttttttttt',
            '.tttttttt.',
            '.tttttttt.',
            '..tttttt..',
            '...tttt...',
            '....tt....'
        ]);

        return fromRows(rows, {
            t: PALETTE.turquoise,
            m: PALETTE.white
        }, PALETTE.outline);
    }

    NS.createSprites = function () {
        return {
            plane: makePlane(),
            starCommon: makeCommonStar(),
            starImproved: makeImprovedStar(),
            starRare: makeRareStar(),
            stormA: makeStormCloud(PALETTE.yellow),
            stormB: makeStormCloud(PALETTE.pale),
            cloud: makeBackgroundCloud(),
            heart: makeHeart(),
            shield: makeShieldIcon()
        };
    };
})();
