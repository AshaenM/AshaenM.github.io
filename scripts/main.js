// Page content lives in data.json. This file renders it and runs the playable board in the Quantum Chess project.
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const link = (l, about) => `<a href="${esc(l.url)}" target="_blank" rel="noopener"${about ? ` aria-label="${esc(l.label)}: ${esc(about)}"` : ''}>${esc(l.label)}</a>`;
const points = list => `<ul class="points">${list.map(p => `<li>${esc(p)}</li>`).join('')}</ul>`;
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;

/* ---------- Content ---------- */

function renderProject(p, i) {
    const img = p.playable
        ? '<div class="board" id="board" role="group" aria-label="A small quantum chess board"></div>'
        : `<img src="${esc(p.image)}" alt="${esc(p.alt)}" loading="lazy">`;
    const toy = p.playable ? `<div class="toy">
            <p id="toy-status" role="status"></p>
            <p class="toy-controls"><button type="button" id="toy-split">Split the knight</button><button type="button" id="toy-reset">Reset</button></p>
        </div>` : '';
    const text = `<h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>${p.points ? points(p.points) : ''}
        <p class="tech">${esc(p.tech.join(', '))}</p>
        <p class="links">${p.links.map(l => link(l, p.title)).join('')}</p>${toy}`;
    // The first project in data.json gets the large layout.
    return i === 0
        ? `<article class="project main">${img}<div class="body">${text}</div></article>`
        : `<article class="project">${img}${text}</article>`;
}

function renderSteps(steps) {
    return `<ol class="steps">${steps.map(s =>
        `<li><time>${esc(s.date)}</time>${esc(s.role)}</li>`).join('')}</ol>`;
}

function renderJob(j) {
    const company = j.url ? link({ url: j.url, label: j.company }) : esc(j.company);
    return `<article class="job">
        <div><h3>${esc(j.role)}</h3><p class="co">${company}</p><p class="when">${esc(j.place)}<br>${esc(j.dates)}</p></div>
        <div class="job-body">${j.intro ? `<p>${esc(j.intro)}</p>` : ''}${j.steps ? renderSteps(j.steps) : ''}${points(j.points)}</div>
    </article>`;
}

async function renderContent() {
    try {
        const res = await fetch('data.json');
        if (!res.ok) throw new Error(`data.json: ${res.status}`);
        const d = await res.json();
        $('project-list').innerHTML = d.projects.map(renderProject).join('');
        if ($('board')) startBoard();
        $('more-list').innerHTML = d.moreProjects.map(m =>
            `<li>${m.url ? link({ url: m.url, label: m.title }) : `<strong>${esc(m.title)}</strong>`}<span>${esc(m.summary)}</span><span>${esc(m.tech)}</span></li>`).join('');
        $('experience-list').innerHTML = d.experience.map(renderJob).join('');
        $('skill-list').innerHTML = d.skills.map(s =>
            `<div><h3>${esc(s.group)}</h3><p>${esc(s.items.join(', '))}</p></div>`).join('');
        $('education-list').innerHTML = d.education.map(e =>
            `<li><h3>${esc(e.title)}</h3><p>${esc(e.place)}<br>${esc(e.dates)}</p><p>${esc(e.note)}</p></li>`).join('');
        // Sections just grew, so go back to the one named in the address (the old pages redirect to these).
        const target = location.hash.length > 1 && $(location.hash.slice(1));
        if (target) target.scrollIntoView({ behavior: 'instant' });
    } catch (err) {
        console.error(err);
        const missing = (label, url) => `<p>This part didn't load. Please refresh, or see my ${link({ url, label })}.</p>`;
        $('project-list').innerHTML = missing('GitHub', 'https://github.com/AshaenM');
        $('experience-list').innerHTML = missing('LinkedIn', 'https://www.linkedin.com/in/ashaen-manuel-609b811a9/');
    }
}

/* ---------- Quantum knight ----------
   The knight is a list of places it might be, each with a probability. Splitting sends every copy
   to two squares a knight's move away. Looking at a square either finds the knight or rules that
   square out. As in Quantum Chess, four squares is the most one piece can occupy. */

const MAX_STATES = 4;
const MOVES = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
let board, statusLine, splitBtn;
const square = s => 'abcdefgh'[s.x] + (s.y + 1);
const percent = p => `${Math.round(p * 100)}%`;
let nextId = 0, states = [];

function place(el, s) {
    el.style.left = `${s.x * 12.5}%`;
    el.style.top = `${(7 - s.y) * 12.5}%`;
}

function drawBoard() {
    const maybe = states.length > 1;
    const hadFocus = board.contains(document.activeElement);
    const live = new Set(states.map(s => String(s.id)));
    for (const s of states) {
        let el = board.querySelector(`[data-id="${s.id}"]`);
        if (!el) {
            el = document.createElement('button');
            el.type = 'button';
            el.dataset.id = s.id;
            el.className = 'piece';
            el.innerHTML = icon('knight') + '<span></span>';
            el.addEventListener('click', () => look(s.id));
            place(el, s.from);
            board.append(el);
            el.getBoundingClientRect(); // start from the parent's square so the move animates
        }
        place(el, s);
        el.classList.toggle('maybe', maybe);
        el.querySelector('svg').style.opacity = maybe ? .45 + s.p * .55 : 1;
        el.querySelector('span').textContent = maybe ? percent(s.p) : '';
        el.setAttribute('aria-label', maybe
            ? `Look at ${square(s)}, ${percent(s.p)} chance the knight is here`
            : `Knight on ${square(s)}. Split it`);
    }
    board.querySelectorAll('.piece').forEach(el => live.has(el.dataset.id) || el.remove());
    if (hadFocus) board.querySelector(`[data-id="${states[0].id}"]`).focus();
    splitBtn.disabled = states.length >= MAX_STATES;
}

function split() {
    const room = MAX_STATES - states.length; // how many copies can become two
    if (room <= 0) return;
    const taken = new Set(states.map(square));
    states = states.flatMap((s, i) => {
        if (i >= room) return [s];
        const open = MOVES.map(([dx, dy]) => ({ x: s.x + dx, y: s.y + dy }))
            .filter(t => t.x >= 0 && t.x < 8 && t.y >= 0 && t.y < 8 && !taken.has(square(t)))
            .sort(() => Math.random() - .5).slice(0, 2);
        if (!open.length) return [s];
        open.forEach(t => taken.add(square(t)));
        return open.map(t => ({ ...t, id: nextId++, p: s.p / open.length, from: s }));
    });
    drawBoard();
    const names = states.map(square);
    statusLine.textContent = `The knight is on ${names.slice(0, -1).join(', ')} and ${names.at(-1)} at the same time. Click one to look.`
        + (states.length >= MAX_STATES ? ' Four squares is the limit.' : '');
}

function look(id) {
    const s = states.find(t => t.id === id);
    if (states.length === 1) return split();
    if (Math.random() < s.p) {
        states = [{ ...s, p: 1 }];
        statusLine.textContent = `Found it. The knight is on ${square(s)}, and every other copy is gone.`;
    } else {
        const left = states.filter(t => t !== s);
        const total = left.reduce((sum, t) => sum + t.p, 0);
        states = left.map(t => ({ ...t, p: t.p / total }));
        statusLine.textContent = states.length === 1
            ? `Nothing on ${square(s)}, so the knight has to be on ${square(states[0])}.`
            : `Nothing on ${square(s)}. The other squares just became more likely.`;
    }
    drawBoard();
}

function reset() {
    const from = { x: 6, y: 0 };
    states = [{ x: 5, y: 2 }, { x: 7, y: 2 }].map(s => ({ ...s, id: nextId++, p: .5, from }));
    drawBoard();
    statusLine.textContent = 'Try it: this knight is on f3 and h3 at the same time. Click one to find out where it really is.';
}

function startBoard() {
    board = $('board'); statusLine = $('toy-status'); splitBtn = $('toy-split');
    for (let i = 0; i < 8; i++) {
        board.insertAdjacentHTML('beforeend',
            `<span class="coord" aria-hidden="true" style="left:${i * 12.5 + 1}%;bottom:1%">${'abcdefgh'[i]}</span>
             <span class="coord" aria-hidden="true" style="left:1%;top:${(7 - i) * 12.5 + 1}%">${i + 1}</span>`);
    }
    splitBtn.addEventListener('click', split);
    $('toy-reset').addEventListener('click', reset);
    reset();
}

renderContent();
