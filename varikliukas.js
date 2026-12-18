const DEGIMO_TRUKME = 90_000;
const UZDEGIMO_LAIKAS = 1_000;
const PRILAIKYMO_LAIKAS = 1_500;
const DEGTUKO_DEGIMO_LAIKAS = 10_000;
const REIKALINGI_BRUKSTELEJIMAI = 3;
const BRUKSTELEJIMO_ILGIS = 38;
const PAKURA = { x: 254, y: 185, width: 132, height: 89 };
const POPIERIAUS_ZONA = { x: 280, y: 232, width: 82, height: 40 };
const BRIAUNA = { x: 229, y: 188, width: 189, height: 42 };
const STORAGE_KEY = 'kaledinis-pastas-v1';
const VISIBLE_STOCKING_LIMIT = 5;
const STOCKING_SPACING = 35;

const byId = (id) => document.getElementById(id);
const scene = document.querySelector('.scene');
const fireState = byId('fire-state');
const hearth = byId('hearth');
const notice = byId('notice');
const stockings = byId('stockings');
const dialog = byId('dialog');
const dialogContent = byId('dialog-content');
const composeButton = byId('compose');
const settingsButton = byId('settings');
const previousStockings = byId('previous-stockings');
const nextStockings = byId('next-stockings');
const roomInteractions = byId('room-interactions');
const sceneMatch = byId('scene-match');
const matchbox = byId('matchbox');
const boxMatch = byId('box-match');
const strikeButton = byId('strike');
const strikeCount = byId('strike-count');
const canvas = byId('room');
const sources = {
    paper: { target: byId('scene-paper'), area: { x: 86, y: 204, width: 51, height: 19 } },
    wood: { target: byId('scene-wood'), area: { x: 179, y: 248, width: 29, height: 33 } },
};
let held = null;
const dragVisual = document.createElement('span');
dragVisual.className = 'drag-visual';
dragVisual.setAttribute('aria-hidden', 'true');

let saved = { keepFire: false, letters: [] };
let visibleStockings = [];
let stockingPage = 0;
let noticeTimeout;
let draft = { recipient: '', sender: '', message: '' };
const fire = {
    phase: 'cold',
    paper: false,
    wood: false,
    matchHeld: false,
    contact: 0,
    power: 0,
    lightingEnds: 0,
    remaining: DEGIMO_TRUKME,
    lastUpdate: performance.now(),
    burnStart: 0,
};

try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (data && Array.isArray(data.letters)) {
        saved = { keepFire: data.keepFire === true, letters: data.letters };
    }
} catch {
    byId('storage-warning').hidden = false;
}

function persist() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
        byId('storage-warning').hidden = true;
    } catch {
        byId('storage-warning').hidden = false;
    }
}

function announce(text) {
    notice.textContent = text;
    notice.dataset.visible = 'true';
    clearTimeout(noticeTimeout);
    noticeTimeout = setTimeout(() => { notice.dataset.visible = 'false'; }, 6500);
}

function canBurn() {
    return fire.phase === 'lit';
}

function positionTarget(target, area) {
    Object.assign(target.style, {
        left: (area.x / 640 * 100) + '%',
        top: (area.y / 360 * 100) + '%',
        width: (area.width / 640 * 100) + '%',
        height: (area.height / 360 * 100) + '%',
    });
}

function renderFireControls() {
    const cold = fire.phase === 'cold';
    for (const [kind, { target }] of Object.entries(sources)) {
        target.setAttribute('aria-pressed', String(held?.kind === kind));
        target.disabled = !cold || fire[kind];
    }
    sceneMatch.disabled = !cold || firedMatchInHand();
    const canStrike = !!(held?.keyboard && held.kind === 'match' && !held.litUntil);
    strikeButton.disabled = !canStrike;
    scene.dataset.striking = String(held?.kind === 'match' && !held.litUntil);
    hearth.setAttribute('aria-label', held?.kind === 'match' && held.litUntil ? 'Palaikyti degtuką prie popieriaus' : 'Židinys');
    const overTarget = !!(held && (held.keyboard
        ? held.kind !== 'match' || held.litUntil
        : within(held.point, held.kind === 'match' ? POPIERIAUS_ZONA : PAKURA)));
    hearth.dataset.ready = String(overTarget);
}

function firedMatchInHand() {
    return held?.kind === 'match' && !!held.litUntil;
}

function openMatchbox() {
    if (fire.phase !== 'cold' || firedMatchInHand() || held?.pointerId !== undefined) return;
    if (held) putBack();
    matchbox.hidden = false;
    roomInteractions.inert = true;
    strikeCount.textContent = 'Brauk per briauną pirmyn ir atgal';
    boxMatch.focus();
}

function closeMatchbox(cancel) {
    if (cancel && held?.kind === 'match') putBack();
    matchbox.hidden = true;
    roomInteractions.inert = false;
    if (cancel) sceneMatch.focus();
}

function updateFire(time) {
    const elapsed = time - fire.lastUpdate;
    fire.lastUpdate = time;
    if (fire.phase === 'lighting') {
        fire.power = .08 + .58 * Math.min(1, (time - fire.lightingEnds + UZDEGIMO_LAIKAS) / UZDEGIMO_LAIKAS);
        if (time >= fire.lightingEnds) {
            fire.phase = 'lit';
            fire.power = 1;
            renderFireControls();
            announce('Židinys dega. Dabar į ugnį galima įmesti laišką.');
        }
    } else if (canBurn() && !saved.keepFire) {
        fire.remaining = Math.max(0, fire.remaining - elapsed);
        fire.power = Math.sqrt(fire.remaining / DEGIMO_TRUKME);
        if (fire.remaining === 0) {
            Object.assign(fire, { phase: 'cold', paper: false, wood: false });
            renderFireControls();
            announce('Židinys užgeso. Norėdamas vėl užkurti, įdėk popieriaus ir malkų.');
        }
    } else if (canBurn()) {
        fire.power += Math.min(1, elapsed / 350) * (1 - fire.power);
    }

    let label = 'Židinys užgesęs';
    if (fire.phase === 'lighting') label = 'Židinys įsidega';
    if (canBurn()) {
        label = 'Židinys dega';
        if (saved.keepFire) label = 'Ugnis palaikoma';
        else if (fire.power < .27) label = 'Rusena žarijos';
        else if (fire.power < .6) label = 'Ugnis silpsta';
    }
    if (fireState.textContent !== label) fireState.textContent = label;
    if (scene.dataset.fire !== fire.phase) scene.dataset.fire = fire.phase;
}

function within(point, area) {
    return point && point.x >= area.x && point.x <= area.x + area.width
        && point.y >= area.y && point.y <= area.y + area.height;
}

function trackPointer(event) {
    const box = canvas.getBoundingClientRect();
    held.point = {
        x: (event.clientX - box.left) * 640 / box.width,
        y: (event.clientY - box.top) * 360 / box.height,
    };
    dragVisual.style.left = event.clientX + 'px';
    dragVisual.style.top = event.clientY + 'px';
}

function takeItem(kind, event = null) {
    if (fire.phase !== 'cold' || (kind === 'match' ? matchbox.hidden : fire[kind])) return;
    if (held) putBack();
    held = {
        kind,
        keyboard: !event,
        pointerId: event?.pointerId,
        point: null,
        swipes: 0,
        stroke: null,
        litUntil: 0,
        contactSince: null,
        keyboardContact: false,
    };
    fire.matchHeld = kind === 'match';
    if (event) {
        const icon = document.createElement('i');
        icon.className = 'pixel-icon ' + kind;
        dragVisual.replaceChildren(icon);
        document.body.append(dragVisual);
        document.body.dataset.dragging = kind;
        // The room keeps capturing the drag after the close-up disappears.
        scene.setPointerCapture(event.pointerId);
        trackPointer(event);
    }
    if (kind === 'match') {
        strikeCount.textContent = '0 / ' + REIKALINGI_BRUKSTELEJIMAI;
        announce(event ? 'Brauk degtuką pirmyn ir atgal per dėžutės briauną.' : 'Spausk „Perbraukti degtuką per briauną“ tris kartus.');
    } else {
        const material = kind === 'paper' ? 'popierių' : 'malkas';
        announce(event ? 'Nutempk ' + material + ' į pakurą.' : 'Pasirink židinį, kad įdėtum ' + material + '.');
    }
    renderFireControls();
    if (!event) (kind === 'match' ? strikeButton : hearth).focus();
}

function putBack() {
    if (!held) return;
    const { pointerId } = held;
    held = null;
    fire.matchHeld = false;
    fire.contact = 0;
    dragVisual.remove();
    dragVisual.removeAttribute('data-lit');
    delete document.body.dataset.dragging;
    if (pointerId !== undefined && scene.hasPointerCapture(pointerId)) scene.releasePointerCapture(pointerId);
    if (!matchbox.hidden) strikeCount.textContent = 'Brauk per briauną pirmyn ir atgal';
    renderFireControls();
}

function addMaterial(kind) {
    if (kind === 'wood' && !fire.paper) {
        announce('Pirmiausia nutempk popierių į pakurą.');
        return;
    }
    fire[kind] = true;
    renderFireControls();
    announce(kind === 'paper' ? 'Popierius pakuroje. Dabar nutempk malkas.' : 'Paimk degtuką ir brauk per dėžutės briauną.');
}

function strikeMatch(time) {
    held.swipes += 1;
    strikeCount.textContent = held.swipes + ' / ' + REIKALINGI_BRUKSTELEJIMAI;
    if (held.swipes < REIKALINGI_BRUKSTELEJIMAI) return;
    held.litUntil = time + DEGTUKO_DEGIMO_LAIKAS;
    dragVisual.setAttribute('data-lit', '');
    closeMatchbox(false);
    renderFireControls();
    announce(held.keyboard ? 'Degtukas užsidegė. Pasirink židinį.' : 'Degtukas užsidegė! Nepaleisdamas tempk prie popieriaus ir palaikyk.');
    if (held.keyboard) hearth.focus();
}

function trackStroke(time) {
    if (!within(held.point, BRIAUNA)) {
        held.stroke = null;
        return;
    }
    const { x } = held.point;
    if (!held.stroke) {
        held.stroke = { start: x, extreme: x, direction: 0 };
        return;
    }
    const stroke = held.stroke;
    if (stroke.direction) {
        if ((x - stroke.extreme) * stroke.direction >= 0) stroke.extreme = x;
        if ((x - stroke.extreme) * stroke.direction > -5) return;
        stroke.start = stroke.extreme;
        stroke.direction = 0;
    }
    const distance = x - stroke.start;
    if (Math.abs(distance) < BRUKSTELEJIMO_ILGIS) return;
    stroke.direction = Math.sign(distance);
    stroke.extreme = x;
    strikeMatch(time);
}

function lightHearth(time) {
    putBack();
    Object.assign(fire, {
        phase: 'lighting',
        lightingEnds: time + UZDEGIMO_LAIKAS,
        remaining: DEGIMO_TRUKME,
        lastUpdate: time,
    });
    renderFireControls();
    announce('Popierius užsidegė. Židinys įsidega.');
}

function updateMatch(time) {
    if (held?.kind !== 'match' || !held.litUntil) return;
    if (time >= held.litUntil) {
        putBack();
        announce('Degtukas užgeso. Paimk kitą ir pabandyk dar kartą.');
        return;
    }
    if (!fire.paper || !fire.wood || !(held.keyboardContact || within(held.point, POPIERIAUS_ZONA))) {
        held.contactSince = null;
        fire.contact = 0;
        return;
    }
    if (held.contactSince === null) {
        held.contactSince = time;
        announce('Palaikyk degtuką prie popieriaus, kol jis užsidegs.');
    }
    fire.contact = Math.min(1, (time - held.contactSince) / PRILAIKYMO_LAIKAS);
    if (fire.contact >= 1) lightHearth(time);
}

function pointerDown(event, kind) {
    if (!event.isPrimary || event.button !== 0 || held?.pointerId !== undefined) return;
    event.preventDefault();
    takeItem(kind, event);
}

function pointerMove(event) {
    if (held?.pointerId !== event.pointerId) return;
    trackPointer(event);
    if (held.kind === 'match' && !held.litUntil) trackStroke(performance.now());
    updateMatch(performance.now());
    renderFireControls();
}

function pointerUp(event) {
    if (held?.pointerId !== event.pointerId) return;
    trackPointer(event);
    updateMatch(performance.now());
    if (!held) return;
    const { kind, point, litUntil } = held;
    putBack();
    if (kind === 'match') {
        announce(litUntil ? 'Paleistas degtukas užgeso. Paimk kitą ir palaikyk prie popieriaus.' : 'Tempk degtuką ir tris kartus perbrauk per dėžutės briauną jo nepaleisdamas.');
    } else if (within(point, PAKURA)) {
        addMaterial(kind);
    } else {
        announce(kind === 'paper' ? 'Nutempk popierių į pakurą.' : 'Nutempk malkas į pakurą.');
    }
}

function cancelPointer(event) {
    if (held?.pointerId !== event.pointerId) return;
    putBack();
    announce('Daiktas grįžo į vietą.');
}

for (const [kind, { target, area }] of Object.entries(sources)) {
    positionTarget(target, area);
    target.addEventListener('click', (event) => {
        if (event.detail === 0) takeItem(kind);
    });
    target.addEventListener('pointerdown', (event) => pointerDown(event, kind));
}

scene.addEventListener('pointermove', pointerMove);
scene.addEventListener('pointerup', pointerUp);
scene.addEventListener('pointercancel', cancelPointer);
scene.addEventListener('lostpointercapture', cancelPointer);
sceneMatch.addEventListener('click', openMatchbox);
byId('close-matchbox').addEventListener('click', () => closeMatchbox(true));
boxMatch.addEventListener('pointerdown', (event) => pointerDown(event, 'match'));
boxMatch.addEventListener('click', (event) => {
    if (event.detail === 0) takeItem('match');
});

positionTarget(sceneMatch, { x: 156, y: 190, width: 49, height: 35 });
positionTarget(boxMatch, { x: 258, y: 144, width: 112, height: 33 });
positionTarget(strikeButton, BRIAUNA);
positionTarget(hearth, PAKURA);
positionTarget(composeButton, { x: 41, y: 198, width: 34, height: 24 });
positionTarget(settingsButton, { x: 580, y: 28, width: 30, height: 30 });
positionTarget(previousStockings, { x: 214, y: 149, width: 18, height: 20 });
positionTarget(nextStockings, { x: 408, y: 149, width: 18, height: 20 });
strikeButton.addEventListener('click', () => {
    if (held?.keyboard && held.kind === 'match' && !held.litUntil) strikeMatch(performance.now());
});

hearth.addEventListener('click', () => {
    if (canBurn()) {
        announce('Norėdamas sudeginti laišką, atverk laišką ir pasirink „Mesti į ugnį“.');
        return;
    }
    if (!held?.keyboard) return;
    if (held.kind !== 'match') {
        const { kind } = held;
        putBack();
        addMaterial(kind);
    } else if (held.litUntil && fire.paper && fire.wood) {
        held.keyboardContact = true;
        updateMatch(performance.now());
    } else {
        announce(held.litUntil ? 'Pirmiausia paruošk popierių ir malkas.' : 'Pirma uždek degtuką perbraukdamas per briauną.');
    }
});

document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || dialog.open) return;
    if (!matchbox.hidden) {
        closeMatchbox(true);
    } else if (held) {
        putBack();
        announce('Daiktas grįžo į vietą.');
    }
});

function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
}

function actionButton(text, handler, variant = '') {
    const button = element('button', text, ('button ' + variant).trim());
    button.type = 'button';
    button.addEventListener('click', handler);
    return button;
}

function showDialog(title, ...nodes) {
    byId('dialog-title').textContent = title;
    dialogContent.replaceChildren(...nodes);
    if (dialog.open) byId('close').focus();
    else dialog.showModal();
}

byId('close').addEventListener('click', () => dialog.close());

settingsButton.addEventListener('click', () => {
    const content = byId('settings-template').content.cloneNode(true);
    const toggle = content.querySelector('input');
    toggle.checked = saved.keepFire;
    toggle.addEventListener('change', () => {
        updateFire(performance.now());
        saved.keepFire = toggle.checked;
        persist();
        if (canBurn()) {
            announce(toggle.checked ? 'Ugnies palaikymas įjungtas.' : 'Ugnis vėl po truputį silps.');
        }
    });
    showDialog('Nustatymai', content);
});

function recipientKey(name) {
    return name.normalize('NFC').toLocaleLowerCase('lt').replace(/\s+/g, ' ');
}

function getGroups() {
    const groups = new Map();
    for (const letter of saved.letters) {
        const key = recipientKey(letter.recipient);
        if (!groups.has(key)) groups.set(key, { key, name: letter.recipient, letters: [] });
        groups.get(key).letters.push(letter);
    }
    return [...groups.values()];
}

function renderMail(recipient = '') {
    const groups = getGroups();
    const lastPage = Math.max(0, Math.ceil(groups.length / VISIBLE_STOCKING_LIMIT) - 1);
    if (recipient) {
        const addedTo = groups.findIndex((group) => group.key === recipientKey(recipient));
        if (addedTo !== -1) stockingPage = Math.floor(addedTo / VISIBLE_STOCKING_LIMIT);
    }
    stockingPage = Math.min(stockingPage, lastPage);
    const first = stockingPage * VISIBLE_STOCKING_LIMIT;
    const displayed = groups.slice(first, first + VISIBLE_STOCKING_LIMIT);
    const start = 320 - (displayed.length - 1) * STOCKING_SPACING / 2;
    visibleStockings = displayed.map((_, index) => Math.round(start + index * STOCKING_SPACING));

    const focused = document.activeElement?.dataset.recipient;
    const buttons = displayed.map((group, index) => {
        const button = element('button', '', 'room-object stocking-target');
        button.type = 'button';
        positionTarget(button, { x: visibleStockings[index], y: 137, width: 34, height: 49 });
        button.dataset.recipient = group.key;
        button.title = group.name;
        button.setAttribute('aria-label', 'Kojinė gavėjui ' + group.name + ' (' + group.letters.length + ')');
        button.append(element('span', group.name, 'stocking-name'));
        button.addEventListener('click', () => showGroup(group));
        return button;
    });
    stockings.replaceChildren(...buttons);
    previousStockings.hidden = nextStockings.hidden = lastPage === 0;
    previousStockings.disabled = stockingPage === 0;
    nextStockings.disabled = stockingPage === lastPage;
    if (focused || document.activeElement?.disabled) {
        (buttons.find((button) => button.dataset.recipient === focused) || buttons[0] || composeButton).focus();
    }
}

previousStockings.addEventListener('click', () => {
    stockingPage -= 1;
    renderMail();
});
nextStockings.addEventListener('click', () => {
    stockingPage += 1;
    renderMail();
});

function listItem(button) {
    const item = element('li');
    item.append(button);
    return item;
}

function showMailbox() {
    const groups = getGroups();
    if (groups.length === 0) {
        showDialog('Kojinės', element('p', 'Kojinėse dar nėra laiškų.', 'inline-copy'));
        return;
    }
    const list = element('ul', '', 'mail-list');
    for (const group of groups) {
        const button = actionButton('', () => showGroup(group));
        button.append(element('span', group.name), element('span', String(group.letters.length)));
        list.append(listItem(button));
    }
    showDialog('Kojinės', list);
}

function showGroup(group) {
    if (group.letters.length === 1) {
        showLetter(group.letters[0], showMailbox);
        return;
    }
    const list = element('ul', '', 'mail-list');
    group.letters.forEach((letter, index) => {
        const button = actionButton('', () => showLetter(letter, () => showGroup(group)));
        button.append(element('span', letter.sender ? 'Nuo ' + letter.sender : 'Be parašo'), element('span', String(index + 1)));
        list.append(listItem(button));
    });
    const actions = element('div', '', 'dialog-actions');
    actions.append(actionButton('Visos kojinės', showMailbox));
    showDialog('Kojinė · ' + group.name, list, actions);
}

function removeLetter(letter, message) {
    saved.letters = saved.letters.filter((entry) => entry.id !== letter.id);
    persist();
    dialog.close();
    renderMail();
    announce(message);
}

function showLetter(letter, back) {
    const paper = element('div', '', 'letter-paper');
    paper.append(element('p', letter.message, 'message'));
    if (letter.sender) paper.append(element('p', 'Nuo ' + letter.sender, 'sender'));
    const feedback = element('p', '', 'form-feedback');
    feedback.setAttribute('role', 'status');
    const actions = element('div', '', 'dialog-actions');
    actions.append(
        actionButton('Atgal', back),
        actionButton('Mesti į ugnį', () => {
            if (!canBurn()) {
                feedback.textContent = 'Pirmiausia užkurk židinį.';
                return;
            }
            confirmBurn(() => showLetter(letter, back), () => removeLetter(letter, 'Laiškas sudegė židinyje.'));
        }, 'danger'),
        actionButton('Pažymėti kaip perskaitytą', () => removeLetter(letter, 'Laiškas perskaitytas ir išimtas iš kojinės.'), 'primary'),
    );
    showDialog('Laiškas · ' + letter.recipient, paper, feedback, actions);
}

function confirmBurn(back, onBurn) {
    const feedback = element('p', '', 'form-feedback');
    feedback.setAttribute('role', 'status');
    const actions = element('div', '', 'dialog-actions');
    actions.append(
        actionButton('Atšaukti', back),
        actionButton('Sudeginti', () => {
            updateFire(performance.now());
            if (!canBurn()) {
                feedback.textContent = 'Židinys užgeso. Iš pradžių jį užkurk.';
                return;
            }
            fire.burnStart = performance.now();
            onBurn();
        }, 'danger'),
    );
    showDialog('Sudeginti laišką?', element('p', 'Sudeginus laiškas bus ištrintas.', 'inline-copy'), feedback, actions);
}

function showCompose() {
    const content = byId('compose-template').content.cloneNode(true);
    const form = content.querySelector('form');
    const feedback = content.querySelector('.form-feedback');
    for (const name of Object.keys(draft)) {
        const field = form.elements.namedItem(name);
        field.value = draft[name];
        field.addEventListener('input', () => {
            draft[name] = field.value;
            feedback.textContent = '';
        });
    }
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const recipient = draft.recipient.trim();
        const message = draft.message.trim();
        if (!recipient || !message) {
            feedback.textContent = !recipient ? 'Įrašyk gavėjo vardą.' : 'Įrašyk palinkėjimą.';
            form.elements.namedItem(!recipient ? 'recipient' : 'message').focus();
            return;
        }
        const id = crypto.getRandomValues(new Uint32Array(4)).join('-');
        saved.letters.push({ id, recipient, message, sender: draft.sender.trim() });
        persist();
        draft = { recipient: '', sender: '', message: '' };
        dialog.close();
        renderMail(recipient);
        announce('Laiškas įdėtas į kojinę. Gavėjas: ' + recipient + '.');
    });
    content.querySelector('#burn-draft').addEventListener('click', () => {
        if (!draft.message.trim() || !canBurn()) {
            feedback.textContent = !draft.message.trim() ? 'Pirma parašyk palinkėjimą.' : 'Pirmiausia užkurk židinį.';
            return;
        }
        confirmBurn(showCompose, () => {
            draft = { recipient: '', sender: '', message: '' };
            dialog.close();
            announce('Laiškas sudegė židinyje.');
        });
    });
    showDialog('Rašyti laišką', content);
    form.elements.namedItem('recipient').focus();
}

composeButton.addEventListener('click', showCompose);

const drawRoom = sukurtiKambarį(byId('room'));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let lastFrame = 0;
function animate(time) {
    if (time - lastFrame >= 65) {
        updateMatch(time);
        updateFire(time);
        drawRoom(fire, visibleStockings, time, reducedMotion.matches);
        lastFrame = time;
    }
    requestAnimationFrame(animate);
}

renderMail();
renderFireControls();
drawRoom(fire, visibleStockings, 0);
requestAnimationFrame(animate);
