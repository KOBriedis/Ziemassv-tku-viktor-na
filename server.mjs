import http from 'node:http';
import { networkInterfaces } from 'node:os';
import { randomBytes, randomInt } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { generalQuestions, familyQuestions } from './questions.mjs';
import { characterById } from './public/characters.mjs';

const port = Number(process.env.QUIZ_PORT || process.env.PORT || 8787);
const bindAddress = process.env.QUIZ_BIND || '0.0.0.0';
const publicDir = new URL('./public/', import.meta.url);
const rooms = new Map();
const roomLifetime = 12 * 60 * 60 * 1000;
const drawingPrize = 1000;
const revealSheets = ['family', 'traditions', 'stories', 'latvia', 'movies'].map(name => `/reveal-${name}.jpg`);
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/app.mjs', ['app.mjs', 'text/javascript; charset=utf-8']],
  ['/characters.mjs', ['characters.mjs', 'text/javascript; charset=utf-8']],
  ['/qr.mjs', ['qr.mjs', 'text/javascript; charset=utf-8']],
  ['/icon.svg', ['icon.svg', 'image/svg+xml']],
  ['/cover.jpg', ['cover.jpg', 'image/jpeg']]
]);
for (const { image, audio } of generalQuestions) {
  if (image) assets.set(image, [image.slice(1), 'image/jpeg']);
  if (audio) assets.set(audio, [audio.slice(1), 'audio/wav']);
}
for (const image of revealSheets) assets.set(image, [image.slice(1), 'image/jpeg']);

const token = () => randomBytes(24).toString('base64url');

function webAddresses() {
  const local = server.address()?.port || port;
  return Object.values(networkInterfaces()).flat()
    .filter(address => address.family === 'IPv4' && !address.internal)
    .map(address => `http://${address.address}:${local}`);
}

function fail(status, lv, en) {
  throw Object.assign(new Error(lv), { status, en });
}

function send(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

async function bodyOf(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) {
    fail(415, 'Nepieciešami JSON dati.', 'JSON data required.');
  }
  let body = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 72_000) fail(413, 'Dati ir pārāk apjomīgi.', 'Request is too large.');
  }
  try {
    const data = JSON.parse(body);
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {
    // All invalid payloads get the same response.
  }
  fail(400, 'Neizdevās nolasīt datus.', 'Could not read the request.');
}

function settingsOf(body) {
  const seconds = Number(body.seconds);
  if (![15, 25, 30, 40, 60].includes(seconds)) fail(400, 'Izvēlies jautājuma laiku.', 'Choose a question time.');
  const includeGeneral = (body.includeGeneral ?? body.includeHoliday) === true;
  if (!Array.isArray(body.family) || body.family.length > 30) {
    fail(400, 'Var pievienot līdz 30 ģimenes jautājumiem.', 'Add up to 30 family questions.');
  }
  const clean = (value, limit) => {
    if (typeof value !== 'string' || !value.trim() || value.trim().length > limit) {
      fail(400, 'Aizpildi jautājumu un visas atbildes abās valodās, ievērojot lauku garumu.', 'Fill in each question and answer in both languages within the field limits.');
    }
    return value.trim();
  };
  const family = body.family.map(question => {
    if (!Array.isArray(question?.answers) || question.answers.length !== 4 ||
      !Number.isInteger(question.correct) || question.correct < 0 || question.correct > 3) {
      fail(400, 'Katram jautājumam norādi četras atbildes un vienu pareizo.', 'Provide four answers and mark the correct one.');
    }
    return {
      lv: clean(question.lv, 200), en: clean(question.en, 200), correct: question.correct,
      answers: question.answers.map(answer => ({ lv: clean(answer?.lv, 100), en: clean(answer?.en, 100) }))
    };
  });
  const quiz = [...family, ...(includeGeneral ? generalQuestions : [])];
  if (!quiz.length) fail(400, 'Spēlei vajag vismaz vienu jautājumu.', 'The game needs at least one question.');
  return { seconds, includeGeneral, family, quiz };
}

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function mixedQuiz(room) {
  const family = shuffled(room.family.map(question => {
    const answer = question.answers[question.correct];
    const original = familyQuestions.find(candidate => candidate.lv === question.lv && candidate.en === question.en
      && candidate.answers[candidate.correct].lv === answer.lv && candidate.answers[candidate.correct].en === answer.en);
    return { ...question, kind: 'choice', category: 'family', answerScene: original?.answerScene ?? 'stories-8' };
  }));
  if (!room.includeGeneral) return family;

  const pool = shuffled(generalQuestions.filter(question => question.kind === 'choice'));
  const standard = [];
  while (pool.length) {
    const different = pool.findIndex(question => question.category !== standard.at(-1)?.category);
    standard.push(pool.splice(Math.max(0, different), 1)[0]);
  }
  const standardCount = standard.length;
  if (family.length > standardCount) {
    return shuffled([...family, ...generalQuestions]);
  }
  for (let i = family.length - 1; i >= 0; i--) {
    const start = Math.floor(i * standardCount / family.length);
    const end = Math.floor((i + 1) * standardCount / family.length);
    standard.splice(randomInt(start, end), 0, family[i]);
  }
  const drawings = shuffled(generalQuestions.filter(question => question.kind === 'draw'));
  const sectionSize = standard.length / drawings.length;
  drawings.forEach((question, i) => {
    const start = Math.floor((i + .35) * sectionSize) + i;
    const end = Math.ceil((i + .8) * sectionSize) + i;
    standard.splice(randomInt(start, end), 0, question);
  });
  return standard;
}

function drawingOf(strokes) {
  if (Array.isArray(strokes) && strokes.length > 0 && strokes.length <= 100) {
    let total = 0;
    const valid = strokes.every(stroke => {
      if (!Array.isArray(stroke) || !stroke.length) return false;
      total += stroke.length;
      return total <= 1500 && stroke.every(point => Array.isArray(point) && point.length === 2
        && point.every(value => Number.isInteger(value) && value >= 0 && value <= 1000));
    });
    if (valid) return strokes;
  }
  fail(400, 'Vispirms uzzīmē kaut ko.', 'Draw something first.');
}

function getRoom(code) {
  const room = rooms.get(code);
  if (!room) fail(404, 'Spēle ar šo PIN nav atrasta.', 'No game found with this PIN.');
  return room;
}

function identity(room, key) {
  if (key === room.hostKey) return { role: 'host' };
  const player = room.players.get(key);
  if (!player) fail(403, 'Pieslēdzies spēlei vēlreiz.', 'Please join the game again.');
  return { role: 'player', player };
}

function ranking(room) {
  const sorted = [...room.players.values()]
    .sort((a, b) => b.score - a.score || b.correct - a.correct || a.name.localeCompare(b.name, 'lv'));
  let place = 1;
  return sorted.map(({ id, name, avatar, score, correct }, index) => {
    if (index && score !== sorted[index - 1].score) place = index + 1;
    return { id, name, avatar, score, correct, place };
  });
}

function leaderboard(room, ranks) {
  const oldRanks = room.previousRanking;
  const oldLeaders = new Set(oldRanks.filter(entry => entry.place === 1 && entry.score > 0).map(entry => entry.id));
  const leaders = ranks.filter(entry => entry.place === 1 && entry.score > 0);
  return {
    leaders: leaders.slice(0, 3),
    leaderCount: leaders.length,
    changed: leaders.some(entry => !oldLeaders.has(entry.id)),
    entries: ranks.map(entry => {
      const old = oldRanks.find(player => player.id === entry.id);
      return { ...entry, movement: old && oldRanks[0].score > 0 ? old.place - entry.place : 0 };
    })
  };
}

function snapshot(room, viewer) {
  const host = viewer.role === 'host';
  const player = viewer.player;
  const question = room.quiz[room.index];
  const drawing = question?.kind === 'draw';
  const reveal = room.phase === 'reveal';
  const explaining = room.phase === 'explanation';
  const playing = room.phase === 'question' || reveal;
  const scorePhase = room.phase === 'scoreboard';
  const ranks = reveal || scorePhase || room.phase === 'finished' ? ranking(room) : null;
  const board = scorePhase ? leaderboard(room, ranks) : undefined;
  const answer = player ? room.answers.get(player.id) : null;
  const players = [...room.players.values()];
  return {
    code: room.code, role: viewer.role, phase: room.phase, total: room.quiz.length,
    choiceTotal: room.quiz.filter(question => question.kind !== 'draw').length,
    number: room.index + 1, seconds: room.seconds, serverTime: Date.now(), revision: room.revision,
    deadline: room.phase === 'question' ? room.deadline : null,
    players: room.phase === 'lobby' ? players.map(({ id, name, avatar }) => ({ id, name, avatar })) : undefined,
    playerCount: players.length, answerCount: room.answers.size,
    settings: host && room.phase === 'lobby' ? { family: room.family, includeGeneral: room.includeGeneral } : undefined,
    question: playing || explaining ? {
      lv: question.lv, en: question.en, kind: question.kind, category: question.category,
      image: question.image, promptScene: question.promptScene, audio: question.audio, answers: question.answers,
      correct: reveal ? question.correct : undefined,
      hasExplanation: reveal ? Boolean(question.fact) : undefined,
      fact: explaining ? question.fact : undefined,
      answerScene: reveal || explaining ? question.answerScene : undefined
    } : undefined,
    distribution: reveal && host && !drawing ? question.answers.map((_, option) => [...room.answers.values()].filter(a => a.option === option).length) : undefined,
    drawings: reveal && host && drawing ? players.flatMap(({ id, name }) => {
      const submission = room.answers.get(id);
      return submission ? [{ id, name, strokes: submission.strokes }] : [];
    }) : undefined,
    drawingPrize: drawing && playing ? drawingPrize : undefined,
    drawingWinner: drawing && reveal ? room.drawingWinner : undefined,
    ranking: room.phase === 'finished' && host ? ranks : undefined,
    board: board && { ...board, entries: board.entries.slice(0, 5) },
    me: player ? {
      id: player.id, name: player.name, avatar: player.avatar, score: player.score, correct: player.correct,
      answer: answer?.option ?? null, earned: reveal ? answer?.earned ?? 0 : undefined,
      verdict: Number.isInteger(answer?.option) ? answer.earned > 0 : undefined,
      drawing: drawing && playing ? answer?.strokes : undefined,
      place: ranks?.find(entry => entry.id === player.id)?.place,
      movement: board?.entries.find(entry => entry.id === player.id)?.movement
    } : undefined
  };
}

function broadcast(room) {
  room.updated = Date.now();
  room.revision++;
  for (const stream of room.streams) {
    stream.res.write(`data: ${JSON.stringify(snapshot(room, stream.viewer))}\n\n`);
  }
}

function reveal(room) {
  if (room.phase !== 'question') return;
  clearTimeout(room.timer);
  room.deadline = null;
  room.phase = 'reveal';
  for (const player of room.players.values()) {
    const answer = room.answers.get(player.id);
    if (answer?.earned > 0) {
      player.score += answer.earned;
      player.correct += 1;
    }
  }
  broadcast(room);
}

function next(room) {
  if (room.index + 1 === room.quiz.length) {
    room.phase = 'finished';
  } else {
    room.previousRanking = room.index < 0 ? [] : ranking(room);
    room.index += 1;
    room.phase = 'question';
    room.answers.clear();
    room.drawingWinner = null;
    room.deadline = Date.now() + room.seconds * 1000;
    room.timer = setTimeout(() => reveal(room), room.seconds * 1000);
  }
  broadcast(room);
}

async function action(req, res, match) {
  const [, code, operation] = match;
  const room = getRoom(code);
  const data = await bodyOf(req);
  if (operation === 'join') {
    if (room.phase !== 'lobby') fail(409, 'Šī spēle jau ir sākusies.', 'This game has already started.');
    const name = typeof data.name === 'string' ? data.name.replace(/\s+/gu, ' ').trim() : '';
    if (!name || name.length > 24) fail(400, 'Ievadi vārdu līdz 24 rakstzīmēm.', 'Enter a name of up to 24 characters.');
    if (room.players.size >= characterById.size) fail(409, 'Spēle ir pilna.', 'This game is full.');
    if ([...room.players.values()].some(player => player.name.toLocaleLowerCase('lv') === name.toLocaleLowerCase('lv'))) {
      fail(409, 'Šis vārds jau ir aizņemts. Pamēģini iesauku.', 'This name is taken. Try a nickname.');
    }
    if (!characterById.has(data.avatar)) fail(400, 'Izvēlies Ziemassvētku tēlu.', 'Choose a Christmas character.');
    if ([...room.players.values()].some(player => player.avatar === data.avatar)) {
      fail(409, 'Šo tēlu tikko paņēma. Izvēlies citu.', 'Someone just took that character. Choose another.');
    }
    const key = token();
    const player = { id: randomBytes(6).toString('hex'), name, avatar: data.avatar, score: 0, correct: 0 };
    room.players.set(key, player);
    broadcast(room);
    return send(res, 201, { code, key, role: 'player', state: snapshot(room, { role: 'player', player }) });
  }

  const viewer = identity(room, data.key);
  if (operation === 'answer' || operation === 'draw') {
    if (viewer.role !== 'player') fail(403, 'Atbildēt var dalībnieki.', 'Only players can answer.');
    if (room.phase !== 'question' || Number(data.number) !== room.index + 1 || Date.now() >= room.deadline) {
      if (room.phase === 'question' && Date.now() >= room.deadline) reveal(room);
      fail(409, 'Šis jautājums ir noslēdzies.', 'This question has closed.');
    }
    const question = room.quiz[room.index];
    if ((operation === 'draw') !== (question.kind === 'draw')) {
      fail(400, 'Nederīgs atbildes veids.', 'Wrong submission type.');
    }
    if (!room.answers.has(viewer.player.id)) {
      if (operation === 'draw') {
        room.answers.set(viewer.player.id, { strokes: drawingOf(data.strokes), earned: 0 });
      } else {
        if (!Number.isInteger(data.option) || data.option < 0 || data.option > 3) fail(400, 'Izvēlies atbildi.', 'Choose an answer.');
        const remaining = Math.max(0, room.deadline - Date.now());
        const earned = data.option === question.correct ? 500 + Math.round(500 * remaining / (room.seconds * 1000)) : 0;
        room.answers.set(viewer.player.id, { option: data.option, earned });
      }
      if (room.answers.size === room.players.size) reveal(room);
      else broadcast(room);
    }
    return send(res, 200, snapshot(room, viewer));
  }

  if (viewer.role !== 'host') fail(403, 'Šo darbību var veikt vadītājs.', 'Only the host can do this.');
  const currentRound = Number(data.number) === room.index + 1;
  const hasExplanation = Boolean(room.quiz[room.index]?.fact);
  if (operation === 'settings') {
    if (room.phase !== 'lobby') fail(409, 'Iestatījumus var mainīt pirms spēles.', 'Change settings before starting the game.');
    Object.assign(room, settingsOf(data));
    broadcast(room);
  } else if (operation === 'start') {
    if (room.phase !== 'lobby') fail(409, 'Spēle jau ir sākusies.', 'The game has already started.');
    if (!room.players.size) fail(409, 'Pievienojies ar vismaz vienu dalībnieku.', 'At least one player must join.');
    room.quiz = mixedQuiz(room);
    next(room);
  } else if (operation === 'award') {
    if (room.phase !== 'reveal' || room.quiz[room.index]?.kind !== 'draw' || !currentRound) {
      fail(409, 'Punktus var piešķirt pēc šīs kārtas.', 'Award points after the current drawing round.');
    }
    if (room.drawingWinner) fail(409, 'Punkti jau piešķirti.', 'Points have already been awarded.');
    const player = [...room.players.values()].find(player => player.id === data.playerId);
    const drawing = player && room.answers.get(player.id);
    if (!drawing) fail(400, 'Izvēlies iesniegtu zīmējumu.', 'Choose a submitted drawing.');
    room.drawingWinner = { id: player.id, name: player.name };
    player.score += drawingPrize;
    drawing.earned = drawingPrize;
    broadcast(room);
  } else if (operation === 'explanation' && room.phase === 'reveal' && hasExplanation && currentRound) {
    room.phase = 'explanation';
    broadcast(room);
  } else if (operation === 'scoreboard' && currentRound
      && (room.phase === 'explanation' || (room.phase === 'reveal' && !hasExplanation))) {
    room.phase = 'scoreboard';
    broadcast(room);
  } else if (operation === 'next' && room.phase === 'scoreboard' && currentRound) {
    next(room);
  }
  send(res, 200, snapshot(room, viewer));
}

function audioRange(header, size) {
  const range = header?.match(/^bytes=(\d*)-(\d*)$/i);
  if (!range || !(range[1] || range[2])) return undefined;
  const [, first, last] = range;
  const start = first ? Number(first) : Math.max(0, size - Number(last));
  const end = first && last ? Math.min(Number(last), size - 1) : size - 1;
  return start <= end ? { start, end } : null;
}

async function serveAsset(req, res, asset) {
  const [filename, mime] = asset;
  const file = fileURLToPath(new URL(filename, publicDir));
  const { size } = await stat(file);
  const headers = {
    'Content-Type': mime,
    'Content-Length': size,
    'Cache-Control': /\.(jpg|wav)$/.test(filename) ? 'public, max-age=3600' : 'no-cache'
  };
  let range;
  if (mime === 'audio/wav') {
    headers['Accept-Ranges'] = 'bytes';
    if (req.method === 'GET' && !req.headers['if-range']) range = audioRange(req.headers.range, size);
  }
  if (range === null) {
    res.writeHead(416, { 'Content-Range': `bytes */${size}` });
    return res.end();
  }
  if (range) {
    headers['Content-Range'] = `bytes ${range.start}-${range.end}/${size}`;
    headers['Content-Length'] = range.end - range.start + 1;
  }
  res.writeHead(range ? 206 : 200, headers);
  if (req.method === 'HEAD') return res.end();
  const reader = createReadStream(file, range);
  res.on('close', () => reader.destroy());
  reader.on('error', () => res.destroy()).pipe(res);
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self'; style-src 'self'; script-src 'self'");
  try {
    const url = new URL(req.url, 'http://localhost');
    const { pathname } = url;
    if (pathname === '/api/info' && req.method === 'GET') {
      return send(res, 200, {
        addresses: webAddresses(), generalCount: generalQuestions.length, familyCount: familyQuestions.length,
        images: generalQuestions.flatMap(({ image }) => image ? [image] : []),
        audio: generalQuestions.flatMap(({ audio }) => audio ? [audio] : []),
        revealSheets
      });
    }
    if (pathname === '/api/rooms' && req.method === 'POST') {
      const body = await bodyOf(req);
      const settings = settingsOf(body.settings ?? { seconds: 60, includeGeneral: true, family: familyQuestions });
      if (rooms.size >= 100) fail(503, 'Pārāk daudz aktīvu spēļu.', 'Too many active games.');
      let code;
      do { code = String(randomInt(100000, 1000000)); } while (rooms.has(code));
      const hostKey = token();
      const room = {
        ...settings, code, hostKey, phase: 'lobby', index: -1, previousRanking: [],
        updated: Date.now(), revision: 0, players: new Map(), streams: new Set(), answers: new Map()
      };
      rooms.set(code, room);
      return send(res, 201, { code, key: hostKey, role: 'host', state: snapshot(room, { role: 'host' }) });
    }
    const availability = pathname.match(/^\/api\/rooms\/(\d{6})\/characters$/);
    if (availability && req.method === 'GET') {
      const room = getRoom(availability[1]);
      if (room.phase !== 'lobby') fail(409, 'Šī spēle jau ir sākusies.', 'This game has already started.');
      return send(res, 200, { taken: [...room.players.values()].map(player => player.avatar) });
    }
    const events = pathname.match(/^\/api\/rooms\/(\d{6})\/(state|events)$/);
    if (events && req.method === 'GET') {
      const room = getRoom(events[1]);
      const viewer = identity(room, url.searchParams.get('key'));
      if (events[2] === 'state') return send(res, 200, snapshot(room, viewer));
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive'
      });
      const stream = { res, viewer };
      room.streams.add(stream);
      res.write(`retry: 1200\ndata: ${JSON.stringify(snapshot(room, viewer))}\n\n`);
      const heartbeat = setInterval(() => res.write(': heartbeat\n\n'), 15_000);
      res.on('close', () => {
        room.streams.delete(stream);
        clearInterval(heartbeat);
      });
      return;
    }
    const match = pathname.match(/^\/api\/rooms\/(\d{6})\/(join|settings|start|answer|draw|award|explanation|scoreboard|next)$/);
    if (match && req.method === 'POST') return await action(req, res, match);

    const asset = assets.get(pathname);
    if (asset && ['GET', 'HEAD'].includes(req.method)) {
      return await serveAsset(req, res, asset);
    }
    fail(404, 'Lapa nav atrasta.', 'Page not found.');
  } catch (error) {
    if (!error.status && error.code !== 'ENOENT') console.error(error);
    if (!res.headersSent) send(res, error.status ?? (error.code === 'ENOENT' ? 404 : 500), {
      lv: error.status ? error.message : 'Radās kļūda. Mēģini vēlreiz.',
      en: error.en ?? 'Something went wrong. Try again.'
    });
    else res.end();
  }
});

setInterval(() => {
  for (const [code, room] of rooms) {
    if (!room.streams.size && Date.now() - room.updated > roomLifetime) rooms.delete(code);
  }
}, 60_000).unref();

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `Ports ${port} jau ir aizņemts. / Port ${port} is already in use.` : error);
  process.exitCode = 1;
});
server.listen(port, bindAddress, () => {
  console.log(`Viktorīna / Quiz: http://localhost:${server.address().port}`);
  for (const address of webAddresses()) console.log(`Vienā Wi-Fi tīklā / On the same Wi-Fi: ${address}`);
  console.log('Apturēt / Stop: Ctrl+C');
});
