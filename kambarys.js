/* Įrašyk PNG kelią prie piešinio, kurį nori pakeisti. Kambario sluoksnis – 640 × 360 px. */
const PIEŠINIAI = {
    kambarys: '',
    popierius: '',
    malkos: '',
    degtukas: '',
    laiskas: '',
    nustatymai: '',
    kojine: '',
    ugnis: {
        didele: [],
        maza: [],
        zarijos: [],
    },
};

function sukurtiKambarį(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const rect = (color, x, y, width, height) => {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, width, height);
    };
    const shape = (color, points) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(...points[0]);
        for (const point of points.slice(1)) ctx.lineTo(...point);
        ctx.closePath();
        ctx.fill();
    };
    let seed = 193;
    const rnd = (max) => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return Math.floor(seed / 4294967296 * max);
    };
    function bitmap(path) {
        if (!path) return null;
        const img = new Image();
        img.src = path;
        return img;
    }
    const assets = Object.fromEntries(
        Object.entries(PIEŠINIAI).filter(([name]) => name !== 'ugnis').map(([name, path]) => [name, bitmap(path)]),
    );
    const fireFrames = Object.fromEntries(
        Object.entries(PIEŠINIAI.ugnis).map(([name, paths]) => [name, paths.map(bitmap)]),
    );
    function sprite(img, x, y, width, height) {
        if (!img?.complete || !img.naturalWidth) return false;
        ctx.drawImage(img, x, y, width, height);
        return true;
    }

    const stars = Array.from({ length: 48 }, () => ({
        x: 59 + rnd(102), y: 49 + rnd(84), light: rnd(3), size: rnd(7) === 0 ? 2 : 1,
    }));
    const snow = Array.from({ length: 49 }, (_, index) => ({
        x: rnd(102), y: rnd(130), speed: 5 + rnd(12), size: index % 8 === 0 ? 2 : 1,
    }));

    function windowFrame() {
        rect('#221d23', 46, 37, 129, 158);
        rect('#744939', 49, 39, 121, 152);
        rect('#9e6748', 51, 41, 118, 4);
        rect('#3d2c2d', 56, 46, 108, 136);
        rect('#392926', 44, 182, 134, 11);
        rect('#986246', 44, 182, 134, 4);
    }

    function nightSky(seconds) {
        const { sin, cos, floor } = Math;
        rect('#17293c', 59, 49, 102, 130);
        rect('#1f364a', 59, 87, 102, 92);
        rect('#2b4a56', 59, 125, 102, 54);
        const starColors = ['#718b8d', '#a8b7ab', '#4b677b'];
        for (const star of stars) rect(starColors[star.light], star.x, star.y, star.size, 1);

        shape('#d1c9a8', [[135, 62], [139, 62], [139, 65], [135, 65], [135, 69], [133, 69], [133, 75], [136, 75], [136, 80], [141, 80], [141, 82], [147, 82], [147, 85], [142, 85], [142, 87], [132, 87], [132, 85], [128, 85], [128, 82], [125, 82], [125, 69], [128, 69], [128, 65], [132, 65], [132, 63], [135, 63]]);
        rect('#b4b5a2', 128, 78, 3, 5);
        rect('#b4b5a2', 133, 83, 7, 2);

        for (let x = 59; x < 161; x += 2) {
            const wave = x / 15 + seconds * .34;
            const y = floor(79 + 10 * sin(wave) + 6 * cos(x / 30 - seconds * .39));
            const width = floor(21 + 4 * sin(x / 7 - seconds * .53));
            ctx.globalAlpha = .35 + .14 * sin(x / 10 + seconds * .67);
            rect('#39866f', x, y - width + 6, 2, width + 2);
            rect('#59ac83', x, y - 10, 2, 15);
            ctx.globalAlpha = .72;
            rect('#95d6a4', x, y + 3, 2, 2);
            ctx.globalAlpha = .23;
            rect('#9f819e', x, y + 6, 2, 2);
        }
        ctx.globalAlpha = 1;

        for (const [phase, y, length] of [[16, 57, 48], [5, 95, 34]]) {
            const x = Math.floor(12 + ((seconds * 7 + phase * 7) % 247));
            if (x + length < 59 || x > 161) continue;
            ctx.globalAlpha = .76;
            shape('#34455a', [[x, y + 6], [x + 7, y + 6], [x + 7, y + 3], [x + 15, y + 3], [x + 15, y], [x + length - 10, y], [x + length - 10, y + 3], [x + length - 4, y + 3], [x + length - 4, y + 6], [x + length, y + 6], [x + length, y + 9], [x, y + 9]]);
            rect('#536071', x + 12, y + 3, length - 24, 2);
            ctx.globalAlpha = 1;
        }
    }

    function outdoorView(seconds) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(59, 49, 102, 130);
        ctx.clip();
        nightSky(seconds);
        shape('#698384', [[59, 159], [71, 150], [96, 153], [121, 147], [152, 151], [161, 147], [161, 179], [59, 179]]);
        for (const [x, y, h, color] of [[68, 148, 29, '#34515a'], [83, 164, 52, '#253d47'], [99, 164, 35, '#3a5359'], [131, 167, 47, '#2d4951'], [150, 166, 35, '#263e47']]) {
            for (let i = 0; i < 4; i++) {
                const wide = 4 + i * 3;
                shape(color, [[x, y - h + i * h / 5], [x + wide, y - h / 2 + i * h / 7], [x - wide, y - h / 2 + i * h / 7]]);
            }
            rect(color, x - 1, y - 11, 3, 13);
        }
        shape('#8d9d97', [[59, 172], [82, 166], [100, 171], [130, 168], [150, 170], [161, 166], [161, 179], [59, 179]]);
        for (const flake of snow) {
            const x = 59 + Math.floor((flake.x + seconds * flake.speed * .34 + 3 * Math.sin(seconds + flake.y) + 102) % 102);
            const y = 49 + Math.floor((flake.y + seconds * flake.speed) % 130);
            rect(flake.size === 2 ? '#d5ddcf' : '#9eb6b8', x, y, flake.size, flake.size);
        }
        ctx.restore();
    }

    function windowSashes() {
        rect('#3b292a', 107, 46, 6, 136);
        rect('#986345', 108, 46, 3, 136);
        rect('#3b292a', 57, 110, 108, 7);
        rect('#99684b', 57, 110, 108, 3);
    }

    function paperGarlands() {
        const colors = [['#a3504a', '#d48567'], ['#597451', '#849669'], ['#bc925c', '#ebbc7b']];
        for (const [left, right, drop] of [[12, 208, 22], [210, 429, 17], [432, 628, 22]]) {
            const height = (x) => Math.round(13 + drop * Math.sin((x - left) / (right - left) * Math.PI));
            for (let x = left; x < right; x += 2) rect('#c59063', x, height(x), 2, 1);
            for (let x = left + 10, i = 0; x < right - 5; x += 19, i++) {
                const y = height(x);
                const [paper, fold] = colors[i % colors.length];
                shape(paper, [[x - 6, y], [x + 7, y], [x + 5, y + 12], [x - 1, y + 8], [x - 5, y + 11]]);
                rect(fold, x - 5, y + 1, 10, 2);
            }
        }
        for (const [left, right, y, sag] of [[193, 447, 47, 14], [216, 424, 79, 12]]) {
            for (let x = left; x <= right; x++) {
                const height = Math.round(y + sag * Math.sin((x - left) / (right - left) * Math.PI));
                rect('#502b2f', x, height, 1, 2);
                rect('#b36b59', x, height, 1, 1);
            }
            for (const x of [left, right]) {
                rect('#ca8467', x - 1, y - 2, 3, 3);
                shape('#a05d50', [[x - 1, y], [x + 1, y], [x + 2, y + 9], [x, y + 15], [x - 1, y + 9]]);
            }
        }
    }

    function mantel() {
        rect('#332427', 244, 0, 152, 132);
        for (let y = -7, row = 0; y < 131; y += 14, row++) {
            for (let x = 225 + (row % 2) * 13; x < 396; x += 27) {
                const start = Math.max(x, 245);
                const length = Math.min(x + 25, 395) - start;
                if (length <= 0) continue;
                rect(['#503631', '#593b33', '#604035', '#674336'][rnd(4)], start, y, length, 12);
                rect('#78503d', start + 1, y, Math.max(0, length - 2), 1);
            }
        }
        rect('#3a2929', 229, 135, 182, 144);
        for (let y = 141, row = 0; y < 275; y += 15, row++) {
            for (let x = 208 + (row % 2) * 16; x < 412; x += 31) {
                const start = Math.max(x, 229);
                const length = Math.min(x + 29, 412) - start;
                if (length <= 0) continue;
                rect(['#865341', '#754739', '#965d44', '#81503d', '#684235'][rnd(5)], start, y, length, 13);
                rect('#ac7454', start + 1, y, Math.max(0, length - 2), 1);
                if (length > 8) rect('#593b32', start + 4, y + 9, 4 + rnd(5), 1);
            }
        }
        shape('#bd855c', [[248, 279], [248, 196], [254, 196], [254, 184], [266, 184], [266, 174], [284, 174], [284, 168], [356, 168], [356, 174], [374, 174], [374, 184], [386, 184], [386, 196], [392, 196], [392, 279]]);
        shape('#21191b', [[257, 279], [257, 202], [263, 202], [263, 191], [274, 191], [274, 183], [288, 183], [288, 178], [352, 178], [352, 183], [366, 183], [366, 191], [377, 191], [377, 202], [383, 202], [383, 279]]);
        rect('#2d2120', 267, 213, 106, 57);
        for (let y = 218; y < 270; y += 12) {
            rect('#3c2a25', 268, y, 104, 1);
            for (let x = 287 + (y % 5) * 4; x < 368; x += 28) rect('#372724', x, y, 1, 11);
        }
        rect('#452c25', 216, 272, 208, 16);
        rect('#a16b4b', 218, 272, 204, 5);
        rect('#734832', 218, 277, 204, 6);
        rect('#513127', 218, 124, 204, 17);
        rect('#b87f52', 218, 125, 204, 4);
        rect('#966140', 219, 129, 202, 5);
        rect('#6d4231', 226, 138, 188, 5);
        for (const [x, h] of [[239, 18], [250, 12], [387, 14], [396, 21]]) {
            rect('#543e32', x - 2, 122, 11, 3);
            rect('#d9a86c', x, 125 - h, 6, h - 3);
            rect('#f1cf8e', x, 125 - h, 2, h - 3);
            rect('#f4ab5c', x + 2, 120 - h, 2, 4);
            rect('#ffe1a0', x + 2, 121 - h, 1, 2);
        }
        rect('#23362c', 231, 139, 178, 4);
        for (let x = 231; x < 408; x += 5) {
            const y = 139 + Math.floor(4 * Math.sin((x - 231) / 8) ** 2);
            rect(['#374f36', '#536749', '#456044'][rnd(3)], x, y, 7, 3);
            if (rnd(5) === 0) rect('#b77956', x + 1, y + 2, 2, 2);
        }
    }

    function tree() {
        rect('#372725', 528, 218, 17, 72);
        rect('#88563c', 531, 232, 6, 54);
        const tiers = [[184, 273, 69], [146, 235, 57], [108, 197, 45], [73, 155, 32]];
        for (const [top, bottom, width] of tiers) {
            const left = 536 - width;
            const right = 536 + width;
            shape('#20342b', [[536, top], [right - 6, bottom - 12], [right, bottom - 12], [right, bottom - 5], [right - 20, bottom - 5], [right - 20, bottom], [left + 13, bottom], [left + 13, bottom - 6], [left, bottom - 6], [left, bottom - 13]]);
            shape('#2c4837', [[535, top + 8], [right - 8, bottom - 15], [right - 23, bottom - 17], [right - 23, bottom - 10], [left + 10, bottom - 10]]);
            shape('#365741', [[534, top + 8], [533, bottom - 24], [left + 30, bottom - 18], [left + 30, bottom - 14], [left + 7, bottom - 14]]);
            for (let i = 0; i < 39; i++) {
                const y = top + 27 + rnd(bottom - top - 40);
                const span = Math.floor(width * (y - top) / (bottom - top));
                const x = 536 + rnd(span * 2) - span;
                rect(['#49634a', '#294333', '#3c5841', '#547053'][rnd(4)], x, y, 2 + rnd(6), 1 + rnd(2));
            }
        }
        for (const [x, y, w] of [[506, 146, 56], [493, 185, 87], [481, 222, 110], [474, 257, 125]]) {
            for (let dx = 0; dx < w; dx += 2) {
                const dy = Math.round(Math.sin(dx / w * Math.PI) * 9 - dx * .12);
                rect('#a38655', x + dx, y + dy, 2, 1);
                if (dx % 10 === 0) rect('#e3ab61', x + dx, y + dy, 2, 2);
            }
        }
        for (const [x, y, color] of [[532, 125, '#d2685b'], [550, 152, '#d9af66'], [515, 167, '#cf715e'], [567, 185, '#bf6657'], [536, 188, '#91a58a'], [512, 213, '#dfad6c'], [558, 225, '#c18763'], [495, 241, '#ba6656'], [578, 245, '#d7ae6a'], [540, 254, '#d0735b']]) {
            rect('#152a26', x, y, 6, 5);
            rect(color, x + 1, y, 4, 5);
            rect('#efd29a', x + 1, y + 1, 2, 1);
        }
        shape('#f6c471', [[534, 57], [538, 57], [538, 64], [547, 64], [547, 68], [542, 68], [542, 77], [536, 74], [530, 77], [530, 69], [525, 69], [525, 64], [534, 64]]);
        rect('#ffe2a1', 534, 65, 4, 6);
        gift(474, 275, 34, 24, '#8e4745', '#d09067');
        gift(500, 284, 44, 25, '#5e7460', '#daa56d');
        gift(554, 279, 47, 28, '#a35f48', '#edb877');
        gift(581, 266, 32, 24, '#65525e', '#d99476');
    }

    function gift(x, y, w, h, color, ribbon) {
        rect('#312727', x + 3, y + 5, w, h);
        rect(color, x, y, w, h);
        rect('#3c3028', x + w - 4, y + 5, 4, h - 5);
        rect(ribbon, x + Math.floor(w / 2) - 2, y, 4, h);
        rect(ribbon, x, y + 5, w, 2);
        rect(ribbon, x + Math.floor(w / 2) - 7, y - 4, 14, 3);
        rect(ribbon, x + Math.floor(w / 2) - 2, y - 2, 4, 3);
    }

    function desk() {
        rect('#302325', 39, 225, 149, 76);
        rect('#6b4032', 42, 225, 137, 55);
        rect('#57362d', 45, 249, 135, 6);
        rect('#5f3b2e', 42, 275, 9, 32);
        rect('#5f3b2e', 171, 275, 8, 32);
        rect('#a36443', 37, 222, 147, 5);
        rect('#78482f', 37, 227, 147, 5);
        rect('#a16546', 80, 237, 82, 10);
        rect('#cf9b64', 117, 240, 10, 3);
        rect('#b19a70', 89, 217, 46, 5);
        rect('#dec69b', 87, 215, 46, 4);
        rect('#f2deaa', 93, 212, 41, 4);
        rect('#a47d61', 108, 213, 21, 1);
        rect('#342728', 144, 212, 9, 10);
        rect('#526052', 145, 210, 7, 5);
        shape('#a9a58b', [[148, 214], [151, 199], [160, 192], [165, 192], [161, 201], [154, 207]]);
        rect('#9e5e47', 72, 203, 6, 19);
        rect('#ebc389', 72, 204, 4, 13);
        rect('#f1a95e', 73, 198, 3, 5);
        rect('#ffe1a1', 74, 199, 1, 3);
        rect('#4d332c', 183, 270, 21, 32);
        rect('#754832', 185, 267, 16, 31);
        rect('#c1935b', 182, 270, 24, 4);
        for (const [x, y] of [[186, 257], [193, 252], [198, 261]]) {
            rect('#623d2d', x + 1, y + 3, 4, 18);
            rect('#af7c53', x, y, 5, 4);
        }
    }

    function backdrop() {
        if (sprite(assets.kambarys, 0, 0, 640, 360)) return;
        rect('#32292b', 0, 0, 640, 360);
        for (let x = 0; x < 640; x += 16) {
            rect(['#3f3030', '#403232', '#3a2f31', '#443232'][rnd(4)], x + 1, 0, 14, 252);
            rect('#594039', x + 3, 0, 1, 252);
            for (let y = 10; y < 214; y += 21) {
                rect('#553e36', x + 8, y + rnd(5), 1, 3);
            }
        }
        rect('#2e2328', 0, 0, 640, 13);
        rect('#614132', 0, 13, 640, 3);
        rect('#50372f', 0, 16, 640, 3);
        rect('#392a29', 0, 221, 640, 34);
        rect('#865b43', 0, 220, 640, 3);
        rect('#674632', 0, 249, 640, 5);
        for (let y = 254, i = 0; y < 360; i++) {
            const h = 8 + i * 2;
            rect(['#694a3d', '#73503e', '#7b5541', '#714c3b', '#654337'][i % 5], 0, y, 640, h);
            rect('#482f2b', 0, y + h - 2, 640, 2);
            for (let x = 0; x < 640; x += 29) {
                const offset = rnd(21);
                rect('#866047', x + offset, y + 2 + rnd(h - 4), 4 + rnd(14), 1);
            }
            for (let x = 0; x < 640; x += 123) rect('#50352d', x + (i * 43) % 123, y, 2, h);
            y += h;
        }
        shape('#503331', [[230, 301], [402, 301], [462, 353], [171, 353]]);
        shape('#8b4c42', [[237, 303], [396, 303], [449, 349], [184, 349]]);
        shape('#9b6650', [[243, 306], [391, 306], [435, 344], [197, 344]]);
        shape('#663c39', [[247, 308], [386, 308], [425, 341], [206, 341]]);
        for (let x = 237; x < 405; x += 21) {
            shape('#a76552', [[x, 326], [x + 8, 321], [x + 16, 326], [x + 8, 330]]);
            rect('#db9b6b', x + 7, 325, 3, 2);
        }
        windowFrame();
        mantel();
        desk();
        tree();
        rect('#2a2329', 0, 0, 8, 360);
        rect('#2a2329', 632, 0, 8, 360);
        rect('#4c302d', 8, 345, 3, 15);
        rect('#4c302d', 629, 345, 3, 15);
    }

    function drawStocking(x, index) {
        if (sprite(assets.kojine, x - 16, 137, 32, 55)) return;
        const y = 144;
        const colors = ['#b6554e', '#587e66', '#a15e70', '#a76b4e', '#677d91'];
        rect('#43302a', x - 1, y - 4, 3, 9);
        shape('#392424', [[x - 11, y + 5], [x + 9, y + 5], [x + 9, y + 32], [x + 5, y + 39], [x - 14, y + 39], [x - 18, y + 35], [x - 18, y + 26], [x - 11, y + 24]]);
        shape(colors[index % colors.length], [[x - 9, y + 8], [x + 7, y + 8], [x + 7, y + 31], [x + 3, y + 37], [x - 13, y + 37], [x - 16, y + 33], [x - 16, y + 27], [x - 9, y + 25]]);
        rect('#e6c699', x - 7, y - 1, 12, 9);
        rect('#fff0c8', x - 6, y - 1, 10, 1);
        rect('#cf9d76', x - 1, y + 2, 3, 2);
        rect('#d0b38b', x - 11, y + 7, 20, 7);
        rect('#f3d9ae', x - 11, y + 7, 20, 3);
        rect('#e7c596', x - 8, y + 28, 4, 2);
        rect('#e7c596', x - 7, y + 27, 2, 4);
    }

    function drawRoomObjects() {
        if (!sprite(assets.laiskas, 41, 198, 34, 24)) {
            rect('#624236', 45, 207, 25, 16);
            rect('#bb946d', 42, 206, 26, 15);
            rect('#f1d4a0', 42, 206, 26, 13);
            shape('#a77b54', [[43, 207], [55, 215], [67, 207], [55, 217]]);
            rect('#a64943', 53, 213, 5, 5);
            rect('#d38368', 54, 213, 2, 1);
        }
        if (!sprite(assets.nustatymai, 580, 28, 30, 30)) {
            rect('#2f2425', 581, 30, 28, 27);
            rect('#835c43', 581, 30, 26, 25);
            rect('#a0764f', 582, 31, 24, 2);
            rect('#604336', 583, 34, 22, 19);
            rect('#d1a26d', 592, 35, 5, 17);
            rect('#d1a26d', 586, 41, 17, 5);
            rect('#bc8d5d', 588, 37, 13, 13);
            rect('#e3b985', 590, 39, 9, 9);
            rect('#614438', 592, 41, 5, 5);
        }
    }

    function contents(fire, time, still) {
        rect('#4d332c', 157, 215, 51, 10);
        rect('#936044', 158, 214, 49, 5);
        rect('#733e36', 161, 206, 44, 9);
        rect(fire.matchHeld ? '#d79568' : '#aa7558', 162, 206, 42, 3);
        for (let x = 164; x < 203; x += 3) {
            rect('#59372e', x, 210, 1, 3);
        }
        if (!fire.matchHeld && fire.phase === 'cold') {
            rect('#5b4034', 162, 194, 31, 10);
            rect('#997255', 162, 194, 31, 2);
            rect('#dbc18a', 168, 198, 16, 2);
            rect('#e48260', 184, 197, 4, 3);
        }
        const power = fire.power;
        if (power > 0) {
            ctx.globalAlpha = Math.min(.38, power * .47);
            shape('#ba6d37', [[257, 258], [268, 219], [285, 200], [354, 200], [374, 222], [383, 259], [383, 273], [257, 273]]);
            shape('#d58b48', [[258, 284], [382, 284], [405, 304], [234, 304]]);
            ctx.globalAlpha = 1;
        }
        if (fire.paper && !sprite(assets.popierius, 293, 254, 52, 16)) {
            shape('#c5a783', [[294, 263], [304, 255], [311, 261], [324, 254], [345, 263], [339, 269], [294, 268]]);
            rect('#f3d9a5', 305, 259, 8, 2);
            rect('#efd4a5', 323, 259, 10, 2);
        }
        if (fire.wood && !sprite(assets.malkos, 279, 241, 82, 31)) {
            shape('#51342b', [[279, 258], [338, 243], [351, 247], [352, 258], [291, 272], [279, 267]]);
            shape('#9b6041', [[280, 258], [338, 243], [349, 246], [291, 263]]);
            shape('#704530', [[293, 248], [305, 241], [360, 257], [361, 266], [351, 271], [294, 255]]);
            shape('#b6794c', [[295, 247], [305, 242], [359, 257], [351, 261]]);
            rect('#d49a62', 353, 260, 8, 7);
            rect('#93603e', 355, 261, 3, 4);
        }
        if (fire.paper && fire.wood && fire.phase === 'cold') {
            if (!assets.popierius?.naturalWidth) {
                shape('#e8cd9e', [[291, 268], [308, 263], [321, 267], [343, 268], [337, 272], [291, 272]]);
            }
            if (fire.contact > 0) {
                rect('#5d382c', 288, 228, 64, 5);
                rect('#ffbd6d', 289, 229, Math.floor(fire.contact * 62), 3);
            }
        }
        if (fire.phase === 'lighting' && !sprite(assets.degtukas, 360, 233, 27, 28)) {
            shape('#e6bf85', [[362, 252], [385, 237], [387, 240], [365, 256]]);
            rect('#e88154', 360, 250, 6, 6);
            rect('#ffb655', 360, 245, 5, 7);
            rect('#fff0a0', 361, 248, 3, 4);
        }
        if (power > 0) {
            const frames = fireFrames[power > .6 ? 'didele' : power > .26 ? 'maza' : 'zarijos'];
            const frameIndex = still ? 0 : Math.floor(time / 160);
            const frame = frames.length ? frames[frameIndex % frames.length] : null;
            if (!sprite(frame, 270, 180, 100, 92)) drawFire(power, still ? 0 : time);
        }
        if (fire.burnStart && !still) {
            const age = (time - fire.burnStart) / 1050;
            if (age >= 0 && age < 1) {
                const x = 351 - Math.floor(age * 32);
                const y = 189 + Math.floor(age * 71);
                const size = 1 - age * .7;
                rect(age > .7 ? '#ff8b49' : '#f7d8a1', x, y, Math.ceil(19 * size), Math.ceil(12 * size));
                rect('#b66746', x + 2, y + 2, Math.ceil(12 * size), 1);
            }
        }
    }

    function drawFire(power, time) {
        const frame = Math.floor(time / 140);
        const palette = ['#c14c35', '#f9813c', '#ffc460', '#fff0a8'];
        const columns = [3, 8, 13, 25, 36, 20, 33, 54, 70, 52, 38, 29, 37, 24, 12, 8, 3];
        for (let layer = 0; layer < palette.length; layer++) {
            for (let i = layer * 2; i < columns.length - layer * 2; i++) {
                const wave = ((frame * (i % 3 + 1) + i * 7) % 9) - 4;
                const height = Math.max(2, Math.round((columns[i] + wave * 2 - layer * 8) * power * (1 - layer * .16)));
                rect(palette[layer], 286 + i * 4, 265 - layer * 3 - height, 4, height);
            }
        }
        for (let i = 0; i < 12; i++) {
            const age = (frame * (i % 2 + 1) + i * 11) % 46;
            const x = 294 + (i * 17) % 54 + Math.round(age / 7);
            const y = Math.floor(255 - age * 1.65 * power - (i % 3) * 3);
            if (age < 26 || power > .4) rect(age < 15 ? '#ffce79' : '#a95b46', x, y, 2, 2);
        }
    }

    seed = 193;
    backdrop();
    const base = document.createElement('canvas');
    base.width = 640;
    base.height = 360;
    base.getContext('2d').drawImage(canvas, 0, 0);

    return (fire, stockingPositions, time, still = false) => {
        ctx.drawImage(base, 0, 0);
        outdoorView(still ? 0 : time / 1000);
        if (!sprite(assets.kambarys, 0, 0, 640, 360)) windowSashes();
        paperGarlands();
        drawRoomObjects();
        stockingPositions.forEach(drawStocking);
        contents(fire, time, still);
    };
}
