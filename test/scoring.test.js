const test = require('node:test');
const assert = require('node:assert/strict');
const { parseAliases, parseCaption, planTransfers, scoreSlots } = require('../score/scoring');

const ROSTER = ['Nova', 'Edllexy', 'shytnik', 'G1DraponKa'];

test('alias sends the point to the player who was actually there', () => {
  const result = scoreSlots(
    [['Nova'], ['Edllexy'], ['shytnik'], ['G1DraponKa']],
    parseAliases('Edllexy - Ma3dai\nпросто текст'),
    ROSTER,
  );
  assert.deepEqual(result.credited, ['Nova', 'Ma3dai', 'shytnik', 'G1DraponKa']);
  assert.deepEqual(result.replacements, [['Edllexy', 'Ma3dai']]);
  assert.deepEqual(result.missed, []);
});

test('an unknown alias does not invent a point', () => {
  const result = scoreSlots([['Nova'], ['shytnik']], parseAliases('Edllexy - Ma3dai'), ROSTER);
  assert.deepEqual(result.credited, ['Nova', 'shytnik']);
  assert.deepEqual(result.missed, ['Edllexy']);
});

const PARTY = ['Nova', 'SlaveOfNova', 'G1DraponKa', 'L2026', 'Akita', 'shytnik', 'Edllexy'];

test('misreads from the party screenshot snap to the roster', () => {
  const result = scoreSlots(
    [
      ['Nova'],
      ['SlavelfMova'],
      ['Gllraponka'],
      ['L026'],
      ['Akita'],
      ['shtnik'],
      ['Edllexy'],
      ['Meowa'],
      ['SlavelfMoa'],
    ],
    [],
    PARTY,
  );
  assert.deepEqual(result.credited, ['Nova', 'SlaveOfNova', 'G1DraponKa', 'L2026', 'Akita', 'shytnik', 'Edllexy']);
  assert.deepEqual(result.ignored, []);
});

test('Nova read as Meowa still gets the point', () => {
  const result = scoreSlots(
    [['Meowa'], ['SlaveOfNova'], ['G1DraponKa'], ['L2026'], ['Akita'], ['shytnik'], ['Edllexy']],
    [],
    PARTY,
  );
  assert.deepEqual(result.credited, ['Nova', 'SlaveOfNova', 'G1DraponKa', 'L2026', 'Akita', 'shytnik', 'Edllexy']);
  assert.deepEqual(result.ignored, []);
});

test('a reading far from every roster name is dropped', () => {
  const result = scoreSlots([['Qwertyuiop']], [], PARTY);
  assert.deepEqual(result.credited, []);
  assert.deepEqual(result.ignored, ['Qwertyuiop']);
});

test('a plus line adds someone who was not on the screenshot', () => {
  const caption = parseCaption('l2026 - hades\nshutnik - bookmaker\n+ Happiness');
  const roster = [...PARTY, 'Hades', 'Bookmaker', 'Happiness'];
  const result = scoreSlots(
    [['Nova'], ['Edllexy'], ['SlaveOfNova'], ['G1DraponKa'], ['L2026'], ['Akita'], ['shytnik']],
    caption.aliases,
    roster,
    caption.extras,
  );
  assert.deepEqual(result.replacements, [['L2026', 'Hades'], ['shytnik', 'Bookmaker']]);
  assert.deepEqual(result.added, ['Happiness']);
  assert.deepEqual(result.credited, [
    'Nova', 'Edllexy', 'SlaveOfNova', 'G1DraponKa', 'Hades', 'Akita', 'Bookmaker', 'Happiness',
  ]);
});

test('a bare list gives those people the points', () => {
  const caption = parseCaption('Akito\nHades\nNova');
  const result = scoreSlots([], caption.aliases, ['Akita', 'Hades', 'Nova'], caption.extras);
  assert.deepEqual(caption.extras, ['Akito', 'Hades', 'Nova']);
  assert.deepEqual(result.credited, ['Akita', 'Hades', 'Nova']);
  assert.deepEqual(result.onScreen, []);
});

test('a comma-separated line gives those people the points', () => {
  const line = 'Nova, L2026, shutnik, Bookmaker, Aleph, SlaveOfNova, G1DraponKa, Edllexy';
  const roster = ['Nova', 'L2026', 'shutnik', 'Bookmaker', 'Aleph', 'SlaveOfNova', 'G1DraponKa', 'Edllexy'];
  const caption = parseCaption(line);
  const result = scoreSlots([], caption.aliases, roster, caption.extras);
  assert.deepEqual(caption.extras, roster);
  assert.deepEqual(result.credited, roster);
});

test('an arrow moves one saved point to the other nick', () => {
  const caption = parseCaption('Akito > Hades');
  assert.deepEqual(caption.transfers, [['Akito', 'Hades']]);
  assert.deepEqual(caption.extras, []);
  const planned = planTransfers(
    [{ nick: 'Akita', points: 3 }, { nick: 'Hades', points: 1 }],
    caption.transfers,
    ['Akita', 'Hades'],
  );
  assert.deepEqual(planned.moves, [['Akita', 'Hades']]);
  assert.deepEqual(planned.failed, []);
  assert.deepEqual(planned.rows, [{ nick: 'Akita', points: 2 }, { nick: 'Hades', points: 2 }]);
});

test('an arrow does not invent a point the source never had', () => {
  const planned = planTransfers([{ nick: 'Akita', points: 0 }], [['Akita', 'Hades']], ['Akita', 'Hades']);
  assert.deepEqual(planned.moves, []);
  assert.deepEqual(planned.failed, [['Akita', 'Hades', 'нет очка']]);
  assert.equal(planned.rows[0].points, 0);
});

test('a plus line does not score a person who is already credited', () => {
  const result = scoreSlots([['Nova']], [], ['Nova', 'Happiness'], ['nova', 'Happiness']);
  assert.deepEqual(result.credited, ['Nova', 'Happiness']);
  assert.deepEqual(result.added, ['Happiness']);
});

test('L20zie still counts as L2026', () => {
  const roster = ['Nova', 'shutnik', 'Nota2', 'G1DraponKa', 'Aleph', 'L2026', 'Bookmaker', 'Edllexy'];
  const result = scoreSlots(
    [['Nova'], ['shutnik'], ['Nota2'], ['G1DraponKa'], ['Aleph'], ['L20zie'], ['Bookmaker'], ['Edllexy']],
    [],
    roster,
  );
  assert.deepEqual(result.credited, roster);
  assert.deepEqual(result.ignored, []);
});

test('roster keeps the digit the small reading lost', () => {
  const result = scoreSlots(
    [['Nova'], ['Edllexy', 'Edilesc'], ['shytnik'], ['Gibrapenka', 'GlDraponka']],
    [],
    ROSTER,
  );
  assert.deepEqual(result.onScreen, ['Nova', 'Edllexy', 'shytnik', 'G1DraponKa']);
});
