import { drawQr } from './qr.mjs';
import { characters, characterById } from './characters.mjs';

const app = document.querySelector('#app');
const footer = document.querySelector('#footer');
const toast = document.querySelector('#toast');
const clip = document.querySelector('#quiz-clip');
const privateResult = document.querySelector('#private-result');
const letters = ['A', 'B', 'C', 'D'];
const themes = ['ruby', 'blue', 'gold', 'jade'];
const initialPin = new URLSearchParams(location.search).get('pin')?.replace(/\D/g, '').slice(0, 6) ?? '';
const isGitHubPages = location.hostname.endsWith('.github.io');
const appBase = new URL('./', document.baseURI);
const assetUrl = path => new URL(String(path).replace(/^\/+/, ''), appBase).href;
const storageKey = 'christmas-quiz-session-v1';
const icons = {
  star: '<path d="M12 2.5c0 5.3 4.2 9.5 9.5 9.5-5.3 0-9.5 4.2-9.5 9.5 0-5.3-4.2-9.5-9.5-9.5 5.3 0 9.5-4.2 9.5-9.5Z"/>',
  screen: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4M7.5 8.5h9m-9 4h6"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  list: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h4"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 19v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2h-12Zm13-5a4 4 0 0 1 5 4v1m-4-14a3 3 0 0 1 0 6"/>',
  wifi: '<path d="M2.5 8.5a15 15 0 0 1 19 0M6 12a9.5 9.5 0 0 1 12 0m-8.6 3.5a4.3 4.3 0 0 1 5.2 0"/><circle cx="12" cy="19" r="1"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3m-15.4-6.4 2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  trophy: '<path d="M8 3h8v9a4 4 0 0 1-8 0V3Zm0 2H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 4v4m-4 1h8"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  crossed: '<path d="m6 6 12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pencil: '<path d="m4 20 1-5L16 4l4 4L9 19l-5 1ZM13.5 6.5l4 4"/>',
  fullscreen: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3V9Zm13 0c1.7 1.6 1.7 4.4 0 6m3-8c3 2.8 3 7.2 0 10"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3V9Zm13 0 5 6m0-6-5 6"/>'
};
const categories = {
  family: ['Ģimene', 'Family'], latvia: ['Latvijas Ziemassvētki', 'Christmas in Latvia'],
  world: ['Ziemassvētki pasaulē', 'Christmas around the world'], riddle: ['Āķīgais jautājums', 'Trick question'],
  story: ['Filmu minēšana', 'Guess the film'], picture: ['Attēlu jautājums', 'Picture question'],
  audio: ['Skaņu jautājums', 'Audio question'], draw: ['Zīmēšana', 'Drawing round']
};
const maxInkPoints = 1500;
const maxInkStrokes = 100;

let view = initialPin && !isGitHubPages ? 'join' : 'home';
let connection;
let state;
let stream;
let network = { addresses: [], generalCount: 24, familyCount: 6, images: [] };
let draft;
let busy = false;
let reconnecting = false;
let clockOffset = 0;
let toastTimer;
let chosen = null;
let ink = [];
let projectorMode = false;
let nativeFullscreen = false;
let joinDraft = { pin: initialPin, name: '' };
let takenCharacters = new Set();
let characterLimit = 16;
let refreshingCharacters = false;
let audioContext;
let personalResult;
let personalResultTimer;
let effectsOn = readStored('localStorage', 'christmas-quiz-effects') !== 'off';

function readStored(scope, key) {
  try { return window[scope].getItem(key); }
  catch { return null; }
}

function storeValue(scope, key, value) {
  try {
    if (value === null) window[scope].removeItem(key);
    else window[scope].setItem(key, value);
  } catch {
    // The active room still works with browser storage disabled.
  }
}

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const icon = (name, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const bilingual = (lv, en) => `<span>${escape(lv)}</span><small lang="en">${escape(en)}</small>`;
const eyebrow = (symbol, title, translation = '') => `<div class="eyebrow">${icon(symbol, 16)} <span>${escape(title)}${translation ? ` <span lang="en">/ ${escape(translation)}</span>` : ''}</span></div>`;
const button = (action, lv, en, kind = 'primary', symbol = 'arrow', unavailable = false) =>
  `<button class="button ${kind}" type="button" data-action="${action}" aria-label="${escape(lv)} / ${escape(en)}" ${unavailable ? 'disabled' : ''}><span class="button-label">${bilingual(lv, en)}</span>${symbol ? icon(symbol, 20) : ''}</button>`;
const projectorButton = (kind = 'secondary') => button('fullscreen', 'Projektora režīms', 'Projector mode', kind, 'fullscreen');
const back = (action = 'home') => `<button type="button" data-action="${action}" class="back">${icon('back', 17)} ${bilingual('Atpakaļ', 'Back')}</button>`;
const countLabel = (n, singular, plural) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? singular : plural}`;
const formatScore = n => new Intl.NumberFormat('lv-LV').format(n);
const soundButton = () => effectsOn
  ? button('sound', 'Spēles skaņas ieslēgtas', 'Game sounds on', 'secondary screen-button', 'sound')
  : button('sound', 'Spēles skaņas izslēgtas', 'Game sounds off', 'secondary screen-button', 'mute');

function avatar(id, size = '') {
  const character = characterById.get(id);
  return character ? `<span class="avatar avatar-${character.colour} ${size}" aria-hidden="true">${character.icon}</span>` : '';
}

function home() {
  const count = network.generalCount + network.familyCount;
  return `${isGitHubPages ? `<section class="panel deployment-note" role="status">
    <strong>Publiskais priekšskatījums ir pieejams</strong>
    <p>GitHub Pages var rādīt spēles saskarni, bet spēļu telpām nepieciešams Node.js serveris. Pilnai spēlei palaiž repozitoriju ar Render vai lokāli.</p>
    <small lang="en">The public interface preview is available. Multiplayer rooms require the Node.js server; run the repository on Render or locally for the full game.</small>
  </section>` : ''}
  <section class="hero" aria-labelledby="hero-title">
    <img class="hero-image" src="${assetUrl('/cover.jpg')}" alt="" fetchpriority="high">
    <div class="hero-shade"></div>
    <div class="hero-copy">
      ${eyebrow('star', 'Svētku spēle', 'Holiday game')}
      <h1 id="hero-title">Ziemassvētku<br><em>viktorīna</em></h1>
      <p class="hero-desc">Ziemassvētku un ģimenes jautājumi vienā spēlē.<br><span lang="en">Christmas trivia and family questions in one game.</span></p>
      <div class="hero-meta"><span>${icon('list', 17)} ${countLabel(count, 'jautājums', 'jautājumi')} <span lang="en">/ ${count} questions</span></span><i></i><span>LV <span lang="en">/ EN</span></span></div>
    </div>
  </section>
  <div class="entry-grid">
    <article class="entry-card">
      <div class="entry-head">
        <span class="tile-icon host-icon">${icon('screen', 24)}</span>
        <div><h2>Vadi spēli</h2><p class="entry-en" lang="en">Host a game</p></div>
      </div>
      <p class="entry-desc">Atver spēli uz lielā ekrāna un uzaicini ģimeni.<br><span lang="en">Open the game on the big screen and invite the family.</span></p>
      ${button('create', 'Izveidot spēli', 'Create a game', 'primary', 'arrow', isGitHubPages)}
    </article>
    <article class="entry-card">
      <div class="entry-head">
        <span class="tile-icon player-icon">${icon('phone', 24)}</span>
        <div><h2>Pievienojies</h2><p class="entry-en" lang="en">Join a game</p></div>
      </div>
      <p class="entry-desc">Ievadi spēles PIN un atbildi savā telefonā.<br><span lang="en">Enter the game PIN and answer on your phone.</span></p>
      ${button('join-view', 'Ievadīt PIN', 'Enter PIN', 'secondary', 'arrow', isGitHubPages)}
    </article>
  </div>`;
}

function joinView() {
  return `<div class="narrow page">
    ${back()}
    <section class="panel join-card">
      <span class="tile-icon player-icon">${icon('phone', 25)}</span>
      <h1>Pievienojies spēlei</h1><p class="subtitle" lang="en">Join the game</p>
      <form data-form="join" novalidate>
        <label for="pin">${bilingual('Spēles PIN', 'Game PIN')}</label>
        <input id="pin" name="pin" type="text" inputmode="numeric" enterkeyhint="next" autocomplete="off" pattern="[0-9]{6}" maxlength="6" placeholder="000000" value="${escape(joinDraft.pin)}" required>
        <label for="player-name">${bilingual('Vārds vai iesauka', 'Name or nickname')}</label>
        <input id="player-name" name="name" type="text" maxlength="24" autocomplete="nickname" autocapitalize="words" enterkeyhint="go" placeholder="Tavs vārds / Your name" value="${escape(joinDraft.name)}" required>
        <p class="form-error" role="alert" hidden></p>
        <button class="button primary full" type="submit"><span class="button-label">${bilingual('Izvēlēties tēlu', 'Choose a character')}</span>${icon('arrow', 20)}</button>
      </form>
    </section>
  </div>`;
}

function characterView() {
  return `<div class="page character-page">
    ${back('join-view')}
    <div class="screen-head">
      <div>${eyebrow('star', 'Spēles tēls', 'Game character')}
        <h1>Izvēlies savu tēlu</h1><p class="subtitle" lang="en">Choose your character</p>
        <p class="character-hint">${bilingual('Pieskaries brīvam tēlam, lai pievienotos spēlei.', 'Tap an available character to join the game.')}</p>
      </div>
      <span class="small-pin">PIN ${escape(joinDraft.pin)}</span>
    </div>
    <div class="character-grid">${characters.slice(0, characterLimit).map(character => {
      const taken = takenCharacters.has(character.id);
      return `<button class="character-choice" type="button" data-action="pick-character" data-character="${character.id}" ${taken ? 'disabled' : ''}>
        ${avatar(character.id, 'avatar-picker')}<span class="character-name">${bilingual(character.lv, character.en)}</span>
        <span class="character-taken" ${taken ? '' : 'hidden'}>${bilingual('Aizņemts', 'Taken')}</span>
      </button>`;
    }).join('')}</div>
    ${characterLimit < characters.length ? button('more-characters', 'Rādīt vēl tēlus', 'Show more characters', 'secondary', 'plus') : ''}
  </div>`;
}

function inviteLink() {
  const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const origin = localHost ? network.addresses[0] ?? location.origin : location.origin;
  const url = new URL(appBase, origin);
  url.searchParams.set('pin', state.code);
  return url.href;
}

function hostLobby() {
  const link = inviteLink();
  const duration = state.seconds === 60 ? '1 min' : `${state.seconds} s`;
  const names = state.players.map(player => `<li>${avatar(player.avatar)}${escape(player.name)}</li>`).join('');
  return `<div class="page lobby">
    ${back()}
    <div class="screen-head">
      <div>${eyebrow('star', 'Spēles telpa', 'Game lobby')}<h1>Gaidām dalībniekus</h1><p class="subtitle" lang="en">Waiting for players</p></div>
      <div class="host-tools">${projectorButton()}${soundButton()}
      ${button('settings', 'Jautājumi un laiks', 'Questions & time', 'secondary', 'gear')}</div>
    </div>
    <div class="lobby-grid">
      <section class="panel invite-card">
        <div class="invite-copy">
          <div class="field-title">${bilingual('Spēles PIN', 'Game PIN')}</div>
          <strong class="pin-code">${state.code.slice(0, 3)} ${state.code.slice(3)}</strong>
          <a class="invite-url" href="${escape(link)}" target="_blank" rel="noopener">${escape(projectorMode ? new URL(link).host : link)}</a>
          ${button('copy', 'Kopēt saiti', 'Copy link', 'secondary', 'copy')}
        </div>
        <div class="qr-wrap"><canvas id="invite-qr" aria-label="Pievienošanās QR kods / Join QR code"></canvas><span>${bilingual('Noskenē ar telefonu', 'Scan with your phone')}</span></div>
      </section>
      <section class="panel roster">
        <div class="section-top"><div>${icon('users')}<h2>${bilingual('Dalībnieki', 'Players')}</h2></div><strong>${state.playerCount}</strong></div>
        ${names ? `<ul class="player-list">${names}</ul>` : `<div class="empty-roster"><p>${bilingual('Dalies ar PIN vai saiti.', 'Share the PIN or invitation link.')}</p></div>`}
      </section>
    </div>
    <div class="gamebar">
      <div class="game-details"><span>${icon('list', 19)} ${bilingual(countLabel(state.total, 'jautājums', 'jautājumi'), `${state.total} questions`)}</span><span>${icon('clock', 19)} ${bilingual(`${duration} jautājumam`, `${duration} per question`)}</span></div>
      ${button('start', 'Sākt spēli', 'Start game', 'primary', 'arrow', !state.playerCount)}
    </div>
  </div>`;
}

function waiting() {
  const character = characterById.get(state.me.avatar);
  return `<div class="narrow page">${back()}
    <section class="panel waiting-card">
      ${avatar(state.me.avatar, 'avatar-large')}
      <h1>Tu esi spēlē!</h1><p class="subtitle" lang="en">You’re in!</p>
      <p class="waiting-name">${escape(state.me.name)}</p>
      ${character ? `<p class="muted character-confirm">${bilingual(character.lv, character.en)}</p>` : ''}
      <p class="muted">${bilingual('Gaidām, kad vadītājs sāks spēli.', 'Waiting for the host to start the game.')}</p>
      <div class="waiting-pin">PIN ${state.code}</div>
    </section>
  </div>`;
}

function scoreList(entries) {
  return `<ol class="scores">${entries.map(entry => `<li${entry.id === state.me?.id ? ' class="own-rank"' : ''}>
    <span class="place">${entry.place}</span><strong class="score-person">${avatar(entry.avatar)}<span>${escape(entry.name)}</span></strong>
    ${entry.movement ? `<span class="movement ${entry.movement > 0 ? 'up' : 'down'}" aria-label="${entry.movement > 0 ? 'Augšup / Up' : 'Lejup / Down'} ${Math.abs(entry.movement)}">${entry.movement > 0 ? '↑' : '↓'} ${Math.abs(entry.movement)}</span>` : '<span></span>'}
    <span class="points">${formatScore(entry.score)}<small> p</small></span>
  </li>`).join('')}</ol>`;
}

function answerTile(answer, index, host, revealed, selection) {
  const correct = revealed && index === state.question.correct;
  const incorrect = revealed && index === selection && !correct;
  const picked = index === selection;
  const mode = `${themes[index]}${correct ? ' is-correct' : ''}${incorrect ? ' is-incorrect' : ''}${picked ? ' selected' : ''}`;
  const content = `<span class="answer-symbol"><i></i><span class="sr-only">${letters[index]}</span></span><span class="answer-copy">${bilingual(answer.lv, answer.en)}</span>
      ${correct || incorrect || picked ? `<span class="answer-result">${icon(incorrect ? 'crossed' : 'check', 22)}</span>` : ''}
      ${revealed && host ? `<span class="answer-votes" aria-label="${state.distribution[index]} votes">${state.distribution[index]}</span>` : ''}`;
  if (host || revealed) return `<div class="answer ${mode}">${content}</div>`;
  return `<button type="button" data-action="answer" data-option="${index}" class="answer ${mode}" ${selection !== null ? 'disabled' : ''}>${content}</button>`;
}

function countdown() {
  return `<div class="clock" aria-label="Atlikušais laiks / Time remaining">${icon('clock', 19)} <span id="seconds">${state.seconds}</span><span>s</span></div>`;
}

function quizHeader(host) {
  const category = categories[state.question.category];
  return `<div class="quiz-line">
      <div class="round-label">${icon(state.question.kind === 'draw' ? 'pencil' : 'list', 19)} <span>${bilingual(`Jautājums ${state.number} / ${state.total}`, `Question ${state.number} / ${state.total}`)}</span></div>
      ${category ? `<span class="round-category">${bilingual(...category)}</span>` : ''}
      ${host ? `<div class="host-tools">${soundButton()}${projectorButton('secondary screen-button')}</div>`
        : `<div class="guest-hud">
          <span class="self-score score-person">${avatar(state.me.avatar)} ${formatScore(state.me.score)} p</span>
          ${state.phase === 'question' ? countdown() : ''}
        </div>`}
    </div>`;
}

function audioClipButton() {
  return `<div class="audio-clue">${button('play-clue', 'Atskaņot fragmentu', 'Play sound clip', 'primary', 'sound')}</div>`;
}

function promptCard(drawingRevealed = false) {
  const { lv, en, image, promptScene, audio } = state.question;
  const picture = sceneVisual(promptScene, 'question-image', 'role="img" aria-label="Attēla pavediens / Picture clue"')
    || (image ? `<img class="question-image" src="${escape(assetUrl(image))}" alt="Attēla pavediens / Picture clue" fetchpriority="high">` : '');
  return `<section class="panel question-card${picture ? ' picture-card' : ''}">
      <div class="question-copy">
        ${drawingRevealed ? `<span class="over-label">${icon('pencil', 16)} ${bilingual('Zīmēšanas kārta', 'Drawing round')}</span>` :
          state.role === 'host' ? countdown() : ''}
        <h1>${escape(lv)}</h1><p class="subtitle" lang="en">${escape(en)}</p>
        ${audio ? audioClipButton() : ''}
      </div>
      ${picture}
      ${drawingRevealed ? '' : `<progress id="timer" max="${state.seconds * 1000}" value="${state.seconds * 1000}"></progress>`}
    </section>`;
}

function sceneVisual(sceneName, className, accessibility) {
  const scene = sceneName?.match(/^(family|traditions|stories|latvia|movies)-([1-9])$/);
  return scene ? `<div class="${className} scene-art sheet-${scene[1]} scene-${scene[2]}" ${accessibility}></div>` : '';
}

function revealVisual({ answerScene, image }) {
  return sceneVisual(answerScene, 'answer-art', 'aria-hidden="true"')
    || (image ? `<img class="answer-art" src="${escape(assetUrl(image))}" alt="">` : '');
}

function answerReveal() {
  const { answers, correct, audio } = state.question;
  const answer = answers[correct];
  const visual = revealVisual(state.question);
  return `<section class="panel question-card answer-reveal${visual ? ' has-art' : ''}">
    <div class="reveal-copy">
      <span class="over-label">${icon('check', 16)} ${bilingual('Pareizā atbilde', 'Correct answer')}</span>
      <h1>${escape(answer.lv)}</h1>
      <p class="subtitle" lang="en">${escape(answer.en)}</p>
      ${audio ? audioClipButton() : ''}
    </div>
    ${visual}
  </section>`;
}

function explanation() {
  const host = state.role === 'host';
  const { fact, category } = state.question;
  const visual = revealVisual(state.question);
  const title = category === 'riddle' ? ['Paskaidrojums', 'Explanation'] : ['Vai zināji?', 'Did you know?'];
  return `<div class="page play-page explanation-page ${host ? 'host-player' : 'guest-player'}">
    ${quizHeader(host)}
    <section class="panel question-card answer-reveal explanation-card${visual ? ' has-art' : ''}">
      <div class="reveal-copy">
        ${eyebrow('star', ...title)}
        <h1>${escape(fact.lv)}</h1>
        <p class="subtitle" lang="en">${escape(fact.en)}</p>
      </div>
      ${visual}
    </section>
    ${host ? `<div class="gamebar explanation-actions">${button('scoreboard', 'Rādīt rezultātu tabulu', 'Show leaderboard', 'primary', 'trophy')}</div>` : ''}
  </div>`;
}

function gameControls(revealed, drawing = false) {
  const { answerCount, playerCount } = state;
  const controls = revealed
    ? state.question.hasExplanation
      ? button('explanation', 'Rādīt paskaidrojumu', 'Show explanation')
      : button('scoreboard', 'Rādīt rezultātu tabulu', 'Show leaderboard', 'primary', 'trophy')
    : `<span class="round-waiting">${drawing ? bilingual('Gaida zīmējumus', 'Waiting for drawings') : bilingual('Gaida atbildes', 'Waiting for answers')}</span>`;
  return `<div class="gamebar${revealed ? '' : ' round-progress'}">
      <div class="game-details"><span>${icon('users', 20)} ${drawing
        ? bilingual(`Zīmējumi ${answerCount} / ${playerCount}`, `Drawings ${answerCount} / ${playerCount}`)
        : bilingual(`Atbildes ${answerCount} / ${playerCount}`, `Answers ${answerCount} / ${playerCount}`)}</span></div>
      ${controls}
    </div>`;
}

function drawingView(host, revealed) {
  const winner = state.drawingWinner;
  const submitted = state.me?.drawing;
  let content = '';
  if (host && !revealed) {
    content = `<div class="panel drawing-note">${icon('pencil', 34)}
      <div>${bilingual('Dalībnieki zīmē savos telefonos.', 'Players are drawing on their phones.')}</div>
    </div>`;
  } else if (host) {
    const instructions = winner
      ? bilingual(`Uzvar ${winner.name} (+${state.drawingPrize} p)`, `${winner.name} wins (+${state.drawingPrize} points)`)
      : projectorMode ? bilingual('Dalībnieku zīmējumi', 'Players’ drawings')
        : bilingual(`Izvēlies zīmējumu, kam piešķirt ${state.drawingPrize} punktus.`, `Pick a drawing to award ${state.drawingPrize} points.`);
    content = state.drawings.length ? `<section class="drawing-review">
        <h2>${instructions}</h2>
        <div class="drawing-gallery">${state.drawings.map(({ id, name }, index) => `<article class="panel drawing-entry${winner?.id === id ? ' drawing-winner' : ''}">
          <canvas width="720" height="432" data-gallery="${index}" aria-label="${escape(name)}"></canvas>
          <div class="drawing-entry-caption"><strong>${escape(name)}</strong>
            ${winner ? (winner.id === id ? `<span class="self-score">${icon('trophy', 18)} +${state.drawingPrize} p</span>` : '')
              : `<button class="button secondary" type="button" data-action="award" data-player-id="${escape(id)}" aria-label="Piešķirt punktus par zīmējumu / Award points for drawing: ${escape(name)}"><span class="button-label">${bilingual('Piešķirt punktus', 'Award points')}</span>${icon('trophy', 18)}</button>`}
          </div>
        </article>`).join('')}</div>
      </section>` : `<div class="panel drawing-note"><div>${bilingual('Šajā kārtā neviens zīmējumu neiesniedza.', 'No drawings were submitted in this round.')}</div></div>`;
  } else if (submitted) {
    content = `<section class="panel drawing-pad">
      <canvas id="submitted-ink" width="720" height="432" aria-label="Tavs zīmējums / Your drawing"></canvas>
      <div class="feedback good">${icon(winner?.id === state.me.id ? 'trophy' : 'check')} <span>${winner?.id === state.me.id
        ? bilingual('Tavs zīmējums uzvarēja!', 'Your drawing won!')
        : bilingual('Zīmējums iesniegts', 'Drawing submitted')}</span>${state.me.earned ? `<strong>+${formatScore(state.me.earned)}</strong>` : ''}</div>
    </section>`;
  } else if (!revealed) {
    content = `<section class="panel drawing-pad drawing-editor">
      <canvas id="ink-pad" width="720" height="432" aria-label="Zīmēšanas laukums / Drawing area"></canvas>
      <div class="drawing-actions">
        ${button('undo-ink', 'Atsaukt', 'Undo', 'secondary', 'back', !ink.length)}
        ${button('draw', 'Iesniegt zīmējumu', 'Submit drawing', 'primary', 'check', !ink.length)}
      </div>
    </section>`;
  } else {
    content = `<div class="feedback">${icon('clock')} <span>${bilingual('Laiks beidzies', 'Time is up')}</span></div>`;
  }
  return `<div class="page play-page ${host ? 'host-player' : 'guest-player'}${revealed ? ' drawing-results-page' : ''}">
    ${quizHeader(host)}
    ${promptCard(revealed)}
    ${host && revealed ? gameControls(true, true) : ''}
    ${content}
    ${host && !revealed ? gameControls(false, true) : ''}
  </div>`;
}

function playing() {
  const host = state.role === 'host';
  const revealed = state.phase === 'reveal';
  if (state.question.kind === 'draw') return drawingView(host, revealed);
  const selection = host ? null : state.me.answer ?? chosen;
  const prompt = state.question;
  const feedback = !host && revealed ? (state.me.earned > 0
    ? `<div class="feedback good">${icon('check')} <span>${bilingual('Pareizi!', 'Correct!')}</span><strong>+${formatScore(state.me.earned)}</strong></div>`
    : `<div class="feedback${state.me.answer === null ? '' : ' wrong'}">${icon(state.me.answer === null ? 'clock' : 'crossed')} <span>${state.me.answer === null ? bilingual('Laiks beidzies', 'Time is up') : bilingual('Šoreiz garām', 'Incorrect this time')}</span></div>`) : '';
  return `<div class="page play-page ${host ? 'host-player' : 'guest-player'}${revealed ? ' answer-reveal-page' : ''}">
    ${quizHeader(host)}
    ${revealed ? answerReveal() : promptCard()}
    ${feedback}
    <div class="answers">${prompt.answers.map((answer, i) => answerTile(answer, i, host, revealed, selection)).join('')}</div>
    ${!host && !revealed && selection !== null ? `<div class="feedback good">${icon('check')}<span>${bilingual(state.me.answer === null ? 'Nosūta atbildi…' : 'Atbilde iesniegta', state.me.answer === null ? 'Sending answer…' : 'Answer submitted')}</span></div>` : ''}
    ${!host && revealed && state.me.place ? `<p class="player-place">${bilingual(`${state.me.place}. vieta no ${state.playerCount}`, `Place ${state.me.place} of ${state.playerCount}`)}</p>` : ''}
    ${host ? gameControls(revealed) : ''}
  </div>`;
}

function scoreboard() {
  const host = state.role === 'host';
  const { leaders, leaderCount, changed, entries } = state.board;
  const leadNames = leaders.map(entry => entry.name).join(', ');
  const extra = leaderCount > leaders.length ? ` +${leaderCount - leaders.length}` : '';
  const leadTitle = leaderCount > 1
    ? bilingual(changed ? 'Jauna dalīta vadība' : 'Dalītā vadībā', changed ? 'New tie for the lead' : 'Tied for the lead')
    : bilingual(changed ? 'Izvirzās vadībā' : 'Vadībā', changed ? 'Takes the lead' : 'In the lead');
  return `<div class="page play-page scoreboard-page ${host ? 'host-player' : 'guest-player'}">
    <div class="quiz-line">
      <div class="round-label">${icon('trophy', 21)} <span>${bilingual(`Pēc ${state.number}. kārtas`, `After round ${state.number}`)}</span></div>
      ${host ? `<div class="host-tools">${soundButton()}${projectorButton('secondary screen-button')}</div>` : ''}
    </div>
    <section class="panel leader-panel">
      <div class="leader-avatars">${leaderCount ? leaders.map(entry => avatar(entry.avatar, 'avatar-leader')).join('') : `<span class="large-icon">${icon('trophy', 32)}</span>`}</div>
      <div><p class="lead-label">${leaderCount ? leadTitle : bilingual('Rezultātu tabula', 'Leaderboard')}</p>
        <h1>${leaderCount ? escape(leadNames + extra) : 'Vēl nav punktu'}</h1>
        ${leaderCount ? `<p class="lead-score">${bilingual(`${formatScore(leaders[0].score)} punkti`, `${formatScore(leaders[0].score)} points`)}</p>` : `<p class="subtitle" lang="en">No points yet</p>`}
      </div>
    </section>
    <section class="panel rank-panel"><h2>${bilingual('Kopvērtējums', 'Standings')}</h2>${scoreList(entries)}</section>
    <div class="gamebar scoreboard-actions">
      ${host ? (state.number === state.total ? button('next', 'Kopējie rezultāti', 'Final results') : button('next', 'Nākamais jautājums', 'Next question')) :
        `<div class="score-person">${avatar(state.me.avatar)}<span>${bilingual(`Tava vieta: ${state.me.place}. · ${formatScore(state.me.score)} p`, `Your place: ${state.me.place} · ${formatScore(state.me.score)} pts`)}</span></div>`}
    </div>
  </div>`;
}

function finished() {
  const host = state.role === 'host';
  const winners = state.ranking?.filter(entry => entry.place === 1 && entry.score > 0) ?? [];
  const winnerNames = winners.slice(0, 3).map(entry => entry.name).join(', ');
  const moreWinners = winners.length > 3 ? ` +${winners.length - 3}` : '';
  return `<div class="narrow page results">
    <section class="panel waiting-card">
      ${host || !state.me?.avatar ? `<span class="large-icon">${icon('trophy', 36)}</span>` : avatar(state.me.avatar, 'avatar-large')}
      <h1>Spēles rezultāti</h1><p class="subtitle" lang="en">Final results</p>
      ${host && winners.length ? `<p class="waiting-name">${escape(winnerNames + moreWinners)}</p><p class="muted">${winners.length > 1 ? bilingual('Dalīta 1. vieta', 'Tied for 1st') : bilingual('1. vieta', '1st place')}</p>` : ''}
      ${!host ? `<p class="waiting-name">${escape(state.me.name)}</p><p class="muted">${bilingual(`${state.me.place}. vieta no ${state.playerCount}`, `Place ${state.me.place} of ${state.playerCount}`)}</p><p class="final-points">${formatScore(state.me.score)} <small>${bilingual('punkti', 'points')}</small></p><p class="muted">${bilingual(`Pareizi ${state.me.correct} no ${state.choiceTotal}`, `${state.me.correct} of ${state.choiceTotal} correct`)}</p>` : ''}
    </section>
    ${host ? `<section class="panel rank-panel"><h2>${bilingual('Dalībnieku rezultāti', 'Leaderboard')}</h2>${scoreList(state.ranking)}</section>` : ''}
    ${button('home', 'Uz sākumu', 'Back to home', 'secondary', 'back')}
  </div>`;
}

function blankQuestion() {
  return { lv: '', en: '', answers: Array.from({ length: 4 }, () => ({ lv: '', en: '' })), correct: 0 };
}

function questionEditor(question, index) {
  const prefix = `q${index}`;
  return `<fieldset class="panel question-editor" data-question>
    <legend>${bilingual(`${index + 1}. ģimenes jautājums`, `Family question ${index + 1}`)}</legend>
    <div class="translation-grid">
      <label>${bilingual('Jautājums latviski', 'Question in Latvian')}<textarea name="${prefix}-lv" maxlength="200" rows="2" required>${escape(question.lv)}</textarea></label>
      <label>${bilingual('Jautājums angliski', 'Question in English')}<textarea name="${prefix}-en" maxlength="200" rows="2" required>${escape(question.en)}</textarea></label>
    </div>
    <div class="correct-label">${bilingual('Atbilžu varianti · atzīmē pareizo', 'Answers · select the correct one')}</div>
    ${question.answers.map((a, i) => `<div class="editor-answer">
      <label class="radio-letter"><input type="radio" name="${prefix}-correct" value="${i}" ${i === question.correct ? 'checked' : ''}><span>${letters[i]}</span></label>
      <input aria-label="${letters[i]} latviski" name="${prefix}-a${i}-lv" maxlength="100" placeholder="Latviski" value="${escape(a.lv)}" required>
      <input aria-label="${letters[i]} in English" name="${prefix}-a${i}-en" maxlength="100" placeholder="In English" value="${escape(a.en)}" required>
    </div>`).join('')}
    <button class="back remove" type="button" data-action="remove" data-index="${index}">${icon('crossed', 17)} ${bilingual('Noņemt jautājumu', 'Remove question')}</button>
  </fieldset>`;
}

function settings() {
  return `<div class="page settings-page">
    ${back('lobby')}
    <div class="screen-head"><div>${eyebrow('gear', 'Spēles iestatījumi', 'Game settings')}<h1>Jautājumi un laiks</h1><p class="subtitle" lang="en">Questions & time</p></div></div>
    <form data-form="settings">
      <section class="panel settings-options">
        <label class="field-title">${bilingual('Laiks katram jautājumam', 'Time per question')}
          <select name="seconds">${[15, 25, 30, 40, 60].map(n => `<option value="${n}" ${n === draft.seconds ? 'selected' : ''}>${n === 60 ? '1 min (60 s)' : `${n} s`}</option>`).join('')}</select>
        </label>
        <label class="checkbox"><input type="checkbox" name="includeGeneral" ${draft.includeGeneral ? 'checked' : ''}>${bilingual(`Iekļaut ${network.generalCount} pārējās kārtas`, `Include the other ${network.generalCount} rounds`)}</label>
      </section>
      ${draft.family.map(questionEditor).join('')}
      <p class="form-error" role="alert" hidden></p>
      <div class="gamebar settings-actions">
        ${button('add', 'Pievienot jautājumu', 'Add a question', 'secondary', 'plus', draft.family.length >= 30)}
        <button class="button primary" type="submit"><span class="button-label">${bilingual('Saglabāt spēlei', 'Save for this game')}</span>${icon('check', 20)}</button>
      </div>
    </form>
  </div>`;
}

function render() {
  if (view === 'home') app.innerHTML = home();
  else if (view === 'join') app.innerHTML = joinView();
  else if (view === 'characters') app.innerHTML = characterView();
  else if (view === 'settings') app.innerHTML = settings();
  else if (!state) app.innerHTML = `<p class="loading-text">${bilingual('Pieslēdzas spēlei…', 'Connecting to the game…')}</p>`;
  else if (state.phase === 'lobby') app.innerHTML = state.role === 'host' ? hostLobby() : waiting();
  else if (state.phase === 'explanation') app.innerHTML = explanation();
  else if (state.phase === 'scoreboard') app.innerHTML = scoreboard();
  else if (state.phase === 'finished') app.innerHTML = finished();
  else app.innerHTML = playing();

  const online = location.protocol === 'https:';
  document.querySelector('.network > span:last-child').innerHTML = isGitHubPages
    ? 'Publisks priekšskatījums <span class="network-en" lang="en">/ Public preview</span>'
    : online
    ? 'Spēle tiešsaistē <span class="network-en" lang="en">/ Online game</span>'
    : 'Lokālā spēle <span class="network-en" lang="en">/ Local game</span>';
  footer.innerHTML = `<span>${icon('wifi', 17)} <span>${isGitHubPages ? 'Piemērs ir pieejams publiski <span lang="en">/ Interface preview is public</span>' : online ? 'Pievienojieties ar spēles saiti <span lang="en">/ Join using the game link</span>' : 'Spēlējiet vienā Wi-Fi tīklā <span lang="en">/ Play on the same Wi-Fi network</span>'}</span></span><span>Latviski <span lang="en">/ English</span></span>`;
  const qr = document.querySelector('#invite-qr');
  if (qr) drawQr(qr, inviteLink());
  attachCanvases();
  updateTimer();
}

function updateCharacters(taken) {
  takenCharacters = new Set(taken);
  for (const control of app.querySelectorAll('[data-character]')) {
    const unavailable = takenCharacters.has(control.dataset.character);
    control.disabled = unavailable;
    control.querySelector('.character-taken').hidden = !unavailable;
  }
}

async function refreshCharacters() {
  if (view !== 'characters' || refreshingCharacters || busy) return;
  const selection = joinDraft;
  refreshingCharacters = true;
  try {
    const { taken } = await request(`/api/rooms/${selection.pin}/characters`);
    if (view === 'characters' && joinDraft === selection && !busy) updateCharacters(taken);
  } catch (error) {
    if (view === 'characters' && joinDraft === selection && [404, 409].includes(error.status)) {
      view = 'join';
      render();
      formError(app.querySelector('form'), error);
    }
  } finally {
    refreshingCharacters = false;
  }
}
setInterval(refreshCharacters, 1400);

function enableEffects() {
  if (!effectsOn) return;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  try {
    audioContext ??= new Context();
    void audioContext.resume().catch(() => {});
  } catch {
    // Audio support can vary. The visual question flow continues.
  }
}

function playCue(phase) {
  if (!effectsOn || audioContext?.state !== 'running') return;
  const notes = { question: [76, 79], reveal: [72], scoreboard: [72, 76, 79, 84], finished: [76, 79, 84, 88] }[phase];
  if (!notes) return;
  for (const [index, note] of notes.entries()) {
    const time = audioContext.currentTime + index * .085;
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
    volume.gain.setValueAtTime(.001, time);
    volume.gain.exponentialRampToValueAtTime(.06, time + .025);
    volume.gain.exponentialRampToValueAtTime(.001, time + .28);
    oscillator.connect(volume).connect(audioContext.destination);
    oscillator.start(time);
    oscillator.stop(time + .29);
  }
}

function stopClip() {
  clip.pause();
}

async function playClip() {
  const path = state.question?.audio;
  if (!path) return;
  const source = assetUrl(path);
  if (clip.getAttribute('src') !== source) clip.src = source;
  else clip.currentTime = 0;
  try {
    await clip.play();
  } catch (error) {
    if (error.name !== 'AbortError') notice('Neizdevās atskaņot skaņu.', 'Could not play the sound clip.');
  }
}

function paintDrawing(canvas, strokes) {
  const context = canvas.getContext('2d');
  const { width, height } = canvas;
  const x = point => point[0] * width / 1000;
  const y = point => point[1] * height / 1000;
  context.clearRect(0, 0, width, height);
  context.lineWidth = 7;
  context.lineCap = context.lineJoin = 'round';
  context.strokeStyle = context.fillStyle = '#214535';
  for (const stroke of strokes) {
    const first = stroke[0];
    context.beginPath();
    if (stroke.length === 1) {
      context.arc(x(first), y(first), 3.5, 0, Math.PI * 2);
      context.fill();
    } else {
      context.moveTo(x(first), y(first));
      for (const point of stroke.slice(1)) context.lineTo(x(point), y(point));
      context.stroke();
    }
  }
}

function refreshInk(pad) {
  paintDrawing(pad, ink);
  for (const control of app.querySelectorAll('[data-action="draw"], [data-action="undo-ink"]')) {
    control.disabled = !ink.length;
  }
}

function attachCanvases() {
  const submitted = document.querySelector('#submitted-ink');
  if (submitted) paintDrawing(submitted, state.me.drawing);
  for (const canvas of document.querySelectorAll('[data-gallery]')) {
    paintDrawing(canvas, state.drawings[Number(canvas.dataset.gallery)].strokes);
  }

  const pad = document.querySelector('#ink-pad');
  if (!pad) return;
  refreshInk(pad);
  let pointer = null;
  let points = ink.reduce((sum, stroke) => sum + stroke.length, 0);
  const coordinate = value => Math.max(0, Math.min(1000, Math.round(1000 * value)));
  const sample = position => {
    const bounds = pad.getBoundingClientRect();
    return [coordinate((position.clientX - bounds.left) / bounds.width), coordinate((position.clientY - bounds.top) / bounds.height)];
  };
  const begin = (id, position) => {
    if (busy || pointer !== null || points >= maxInkPoints || ink.length >= maxInkStrokes) return false;
    pointer = id;
    ink.push([sample(position)]);
    points++;
    refreshInk(pad);
    return true;
  };
  let paintFrame = 0;
  const move = (id, position) => {
    if (busy || pointer !== id || points >= maxInkPoints) return;
    const stroke = ink[ink.length - 1];
    const nextPoint = sample(position);
    const previous = stroke[stroke.length - 1];
    if (Math.hypot(nextPoint[0] - previous[0], nextPoint[1] - previous[1]) < 4) return;
    stroke.push(nextPoint);
    points++;
    if (!paintFrame) paintFrame = requestAnimationFrame(() => {
      paintFrame = 0;
      if (pad.isConnected) paintDrawing(pad, ink);
    });
  };
  const end = id => {
    if (pointer === id) pointer = null;
  };
  pad.addEventListener('contextmenu', event => event.preventDefault());
  if ('PointerEvent' in window) {
    pad.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !begin(event.pointerId, event)) return;
      event.preventDefault();
      pad.setPointerCapture?.(event.pointerId);
    });
    pad.addEventListener('pointermove', event => move(event.pointerId, event));
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      pad.addEventListener(type, event => end(event.pointerId));
    }
  } else {
    pad.addEventListener('touchstart', event => {
      const touch = event.changedTouches[0];
      if (begin(touch.identifier, touch)) event.preventDefault();
    }, { passive: false });
    pad.addEventListener('touchmove', event => {
      event.preventDefault();
      for (const touch of Array.from(event.changedTouches)) move(touch.identifier, touch);
    }, { passive: false });
    for (const type of ['touchend', 'touchcancel']) {
      pad.addEventListener(type, event => {
        for (const touch of Array.from(event.changedTouches)) end(touch.identifier);
      });
    }
  }
}

function updateTimer() {
  const timer = document.querySelector('#timer');
  if (!timer || !state?.deadline) return;
  const remaining = Math.max(0, Math.min(state.seconds * 1000, state.deadline - Date.now() - clockOffset));
  timer.value = remaining;
  const seconds = document.querySelector('#seconds');
  const count = String(Math.ceil(remaining / 1000));
  if (seconds.textContent !== count) seconds.textContent = count;
  seconds.parentElement.classList.toggle('running-out', remaining <= 5000);
}
setInterval(updateTimer, 120);

function notice(lv, en) {
  clearTimeout(toastTimer);
  toast.innerHTML = bilingual(lv, en);
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3900);
}

function closePersonalResult() {
  clearTimeout(personalResultTimer);
  personalResultTimer = undefined;
  personalResult = undefined;
  privateResult.hidden = true;
  privateResult.textContent = '';
  app.inert = false;
  document.body.classList.remove('result-is-visible');
}

function syncPersonalResult(fresh, previous) {
  if (personalResult && (fresh.role !== 'player' || personalResult.number !== fresh.number || fresh.phase === 'finished')) {
    closePersonalResult();
  }
  const answering = fresh.phase === 'question';
  const justRevealed = fresh.phase === 'reveal' && previous?.phase === 'question' && previous.number === fresh.number;
  const verdict = fresh.me?.verdict;
  if (!personalResult && typeof verdict === 'boolean' && (answering || justRevealed)) {
    personalResult = { number: fresh.number, until: performance.now() + 1500, waiting: answering };
    privateResult.classList.toggle('result-correct', verdict);
    privateResult.classList.toggle('result-incorrect', !verdict);
    privateResult.innerHTML = `<div class="private-result-content">
      <span class="private-result-icon">${icon(verdict ? 'check' : 'crossed', 64)}</span>
      <h2>${verdict ? bilingual('Pareizi!', 'Correct!') : bilingual('Šoreiz garām!', 'Incorrect!')}</h2>
      <p>${answering
        ? bilingual('Gaidām pārējos spēlētājus.', 'Waiting for the other players.')
        : bilingual('Tūlīt parādīsies pareizā atbilde.', 'The correct answer is coming up.')}</p>
    </div>`;
    app.inert = true;
    document.body.classList.add('result-is-visible');
    privateResult.hidden = false;
  }
  if (personalResult && !answering && !personalResultTimer) {
    const remaining = personalResult.until - performance.now();
    if (remaining <= 0) {
      closePersonalResult();
      return;
    }
    if (personalResult.waiting) {
      privateResult.querySelector('p').innerHTML = bilingual('Tūlīt parādīsies pareizā atbilde.', 'The correct answer is coming up.');
      personalResult.waiting = false;
    }
    personalResultTimer = setTimeout(closePersonalResult, remaining);
  }
}

function showProjection(on) {
  projectorMode = on;
  document.body.classList.toggle('projector-mode', on);
  render();
}

async function toggleProjection(on) {
  showProjection(on);
  try {
    if (on && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else if (on) document.documentElement.webkitRequestFullscreen?.();
    else if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
  } catch {
    // The projected layout still works in browsers that block native fullscreen.
  }
}

function syncFullscreen() {
  const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  if (nativeFullscreen && !active && projectorMode) showProjection(false);
  nativeFullscreen = active;
}

document.addEventListener('fullscreenchange', syncFullscreen);
document.addEventListener('webkitfullscreenchange', syncFullscreen);
document.addEventListener('keydown', event => {
  if (!projectorMode || event.defaultPrevented || event.isComposing) return;
  if (event.key === 'Escape') {
    void toggleProjection(false);
    return;
  }
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target instanceof Element && event.target.closest('button, a, input, select, textarea, [contenteditable]')) return;
  const control = event.key.toLowerCase() === 'p'
    ? app.querySelector('[data-action="play-clue"]')
    : event.code === 'Space' ? app.querySelector('.gamebar .button.primary') : null;
  if (control && !control.disabled) {
    event.preventDefault();
    control.click();
  }
});

app.addEventListener('dblclick', event => {
  if (projectorMode && event.target.closest('h1')) void toggleProjection(false);
});

async function request(path, data) {
  const response = await fetch(path, data === undefined ? undefined : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.lv), result, { status: response.status });
  return result;
}

function formError(form, error) {
  const message = form.querySelector('.form-error');
  message.innerHTML = bilingual(error.lv ?? 'Neizdevās. Mēģini vēlreiz.', error.en ?? 'Could not continue. Try again.');
  message.hidden = false;
}

function applyState(fresh, renderNow = true) {
  if (state && fresh.revision < state.revision) return;
  const previous = state;
  const changed = !state || state.revision !== fresh.revision;
  const newPhase = state && state.phase !== fresh.phase;
  const newRound = !state || fresh.number !== state.number;
  const keepPad = state?.phase === 'question' && fresh.phase === 'question'
    && state.number === fresh.number && fresh.role === 'player' && fresh.question.kind === 'draw'
    && !fresh.me.drawing;
  if (newRound) ink = [];
  if (newPhase || newRound) stopClip();
  if (newRound || fresh.phase !== 'question' || fresh.me?.answer != null) chosen = null;
  state = fresh;
  clockOffset = fresh.serverTime - Date.now();
  if (renderNow && changed && view !== 'settings' && !keepPad) render();
  syncPersonalResult(fresh, previous);
  if (newPhase && fresh.role === 'host') playCue(fresh.phase);
  if ((newPhase || newRound) && ['question', 'reveal', 'explanation', 'scoreboard', 'finished'].includes(fresh.phase)) window.scrollTo(0, 0);
}

function roomConnectionPath(session, operation) {
  return `/api/rooms/${session.code}/${operation}?key=${encodeURIComponent(session.key)}`;
}

async function refreshRoom(current) {
  if (!current) return;
  try {
    const fresh = await request(roomConnectionPath(current, 'state'));
    if (connection === current) applyState(fresh);
  } catch (error) {
    if (connection === current && [403, 404].includes(error.status)) {
      goHome();
      notice('Spēle ir beigusies vai serveris pārstartēts.', 'The game ended or the server was restarted.');
    }
  }
}

function connect(session) {
  stream?.close();
  connection = { code: session.code, key: session.key, role: session.role };
  storeValue('sessionStorage', storageKey, JSON.stringify(connection));
  view = 'room';
  reconnecting = false;
  state = undefined;
  if (session.state) applyState(session.state, false);
  render();
  const source = new EventSource(roomConnectionPath(session, 'events'));
  stream = source;
  source.onmessage = event => {
    if (source !== stream) return;
    if (reconnecting) {
      reconnecting = false;
      notice('Savienojums atjaunots.', 'Connection restored.');
    }
    applyState(JSON.parse(event.data));
  };
  source.onerror = async () => {
    if (source !== stream || reconnecting) return;
    reconnecting = true;
    await refreshRoom(connection);
    if (source === stream && reconnecting) notice('Atjauno savienojumu…', 'Reconnecting…');
  };
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void refreshRoom(connection);
});
window.addEventListener('pageshow', event => {
  if (event.persisted) void refreshRoom(connection);
});

function goHome() {
  stream?.close();
  stream = null;
  connection = state = draft = null;
  chosen = null;
  ink = [];
  joinDraft = { pin: '', name: '' };
  closePersonalResult();
  stopClip();
  storeValue('sessionStorage', storageKey, null);
  history.replaceState(null, '', appBase);
  view = 'home';
  if (projectorMode) void toggleProjection(false);
  else render();
  window.scrollTo(0, 0);
}

async function roomAction(action, data = {}) {
  const current = connection;
  const result = await request(`/api/rooms/${current.code}/${action}`, { key: current.key, ...data });
  if (connection === current) applyState(result);
}

function collectSettings(form) {
  const data = new FormData(form);
  return {
    seconds: Number(data.get('seconds')), includeGeneral: data.has('includeGeneral'),
    family: Array.from(form.querySelectorAll('[data-question]'), (_, index) => {
      const prefix = `q${index}`;
      return {
        lv: data.get(`${prefix}-lv`), en: data.get(`${prefix}-en`), correct: Number(data.get(`${prefix}-correct`)),
        answers: letters.map((_, i) => ({ lv: data.get(`${prefix}-a${i}-lv`), en: data.get(`${prefix}-a${i}-en`) }))
      };
    })
  };
}

async function copyInvite() {
  const link = inviteLink();
  try {
    if (!navigator.clipboard) throw new Error();
    await navigator.clipboard.writeText(link);
  } catch {
    const input = document.createElement('textarea');
    input.value = link;
    input.className = 'sr-only';
    document.body.append(input);
    input.select();
    const copied = document.execCommand('copy');
    input.remove();
    if (!copied) {
      notice('Saiti vari nokopēt zem PIN.', 'Select the link under the PIN to copy it.');
      return;
    }
  }
  notice('Saite nokopēta.', 'Invitation link copied.');
}

document.addEventListener('click', async event => {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const action = control.dataset.action;
  if (busy) return;

  if (action === 'home') return goHome();
  if (action === 'join-view') {
    view = 'join';
    render();
    document.querySelector('#pin').focus();
    return;
  }
  if (action === 'more-characters') {
    const start = characterLimit;
    characterLimit = Math.min(characterLimit + 16, characters.length);
    render();
    app.querySelector(`.character-choice:nth-child(n + ${start + 1}):not(:disabled)`)?.focus();
    return;
  }
  if (action === 'sound') {
    effectsOn = !effectsOn;
    storeValue('localStorage', 'christmas-quiz-effects', effectsOn ? 'on' : 'off');
    enableEffects();
    render();
    return;
  }
  if (action === 'play-clue') return playClip();
  if (action === 'settings') {
    draft = { seconds: state.seconds, ...state.settings };
    view = 'settings';
    render();
    return;
  }
  if (action === 'lobby') {
    view = 'room';
    render();
    return;
  }
  if (action === 'add' || action === 'remove') {
    draft = collectSettings(app.querySelector('form'));
    if (action === 'add') draft.family.push(blankQuestion());
    else draft.family.splice(Number(control.dataset.index), 1);
    render();
    if (action === 'add') app.querySelector('fieldset:last-of-type textarea')?.focus();
    return;
  }
  if (action === 'copy') return copyInvite();
  if (action === 'undo-ink') {
    ink.pop();
    render();
    return;
  }
  if (action === 'fullscreen') {
    return toggleProjection(true);
  }

  busy = true;
  control.disabled = true;
  try {
    if (action === 'create') {
      enableEffects();
      connect(await request('/api/rooms', {}));
      window.scrollTo(0, 0);
    } else if (action === 'pick-character') {
      const { pin, name } = joinDraft;
      const session = await request(`/api/rooms/${pin}/join`, { name, avatar: control.dataset.character });
      const page = new URL(appBase);
      page.searchParams.set('pin', pin);
      history.replaceState(null, '', page);
      connect(session);
      window.scrollTo(0, 0);
    } else if (action === 'answer') {
      chosen = Number(control.dataset.option);
      render();
      await roomAction('answer', { number: state.number, option: chosen });
    } else if (action === 'draw') {
      await roomAction('draw', { number: state.number, strokes: ink });
    } else if (action === 'award') {
      await roomAction('award', { number: state.number, playerId: control.dataset.playerId });
    } else {
      if (state.role === 'host') enableEffects();
      await roomAction(action, { number: state.number });
    }
  } catch (error) {
    chosen = null;
    render();
    notice(error.lv ?? 'Radās savienojuma kļūda.', error.en ?? 'Could not connect. Try again.');
  } finally {
    busy = false;
    if (control.isConnected) control.disabled = false;
    if (action === 'pick-character' && view === 'characters') void refreshCharacters();
  }
});

document.addEventListener('input', event => {
  if (event.target.id === 'pin') event.target.value = event.target.value.replace(/\D/g, '').slice(0, 6);
});

app.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.isComposing && event.target.id === 'pin' && event.target.value.length === 6) {
    event.preventDefault();
    document.querySelector('#player-name').focus();
  }
});

document.addEventListener('submit', async event => {
  const form = event.target;
  const kind = form.dataset.form;
  if (!kind) return;
  event.preventDefault();
  if (busy) return;
  const submit = form.querySelector('button[type="submit"]');
  busy = true;
  submit.disabled = true;
  const fields = new FormData(form);
  try {
    if (kind === 'join') {
      const pin = fields.get('pin').trim();
      const name = fields.get('name').trim();
      if (!/^\d{6}$/.test(pin)) throw { lv: 'Ievadi sešciparu PIN.', en: 'Enter the six-digit game PIN.' };
      if (!name) throw { lv: 'Ievadi savu vārdu vai iesauku.', en: 'Enter your name or nickname.' };
      const { taken } = await request(`/api/rooms/${pin}/characters`);
      joinDraft = { pin, name };
      takenCharacters = new Set(taken);
      characterLimit = 16;
      view = 'characters';
      render();
      window.scrollTo(0, 0);
    } else {
      await roomAction('settings', collectSettings(form));
      view = 'room';
      render();
      window.scrollTo(0, 0);
      notice('Spēles iestatījumi saglabāti.', 'Game settings saved.');
    }
  } catch (error) {
    formError(form, error);
  } finally {
    busy = false;
    if (submit.isConnected) submit.disabled = false;
  }
});

document.querySelector('.brand').addEventListener('click', event => {
  event.preventDefault();
  if (!busy) goHome();
});

try {
  const previous = JSON.parse(readStored('sessionStorage', storageKey));
  if (previous?.key && (!initialPin || (previous.role === 'player' && previous.code === initialPin))) connect(previous);
  else render();
} catch {
  render();
}
if (!isGitHubPages) {
  request('/api/info').then(info => {
    network = info;
    for (const path of [...info.images, ...(info.revealSheets ?? [])]) {
      const image = new Image();
      image.src = assetUrl(path);
    }
    if (view === 'home' || (view === 'room' && state?.role === 'host' && state.phase === 'lobby')) render();
  }).catch(() => {});
}
