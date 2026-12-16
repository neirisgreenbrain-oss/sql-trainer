import { createEngine } from './engine.mjs';
let engine;
const seeds = new Map();
const seedFiles = {
  air: ['air.sql'],
  notary: ['notary.sql'],
  defense: ['air.sql', 'defense.sql'],
  library: ['library.sql'],
  lab27: ['air.sql', 'defense.sql', 'lab27.sql'],
};

function readSeed(schema) {
  if (!seeds.has(schema)) {
    const files = seedFiles[schema] ?? seedFiles.air;
    seeds.set(schema, Promise.all(files.map(async file => {
      const response = await fetch(file);
      if (!response.ok) throw new Error('Не удалось загрузить учебную базу.');
      return response.text();
    })).then(parts => parts.join('\n')).catch(error => {
      seeds.delete(schema);
      throw error;
    }));
  }
  return seeds.get(schema);
}
self.onmessage = async ({data}) => {
  const {id, sql, answer, check, schema, action} = data;
  try {
    engine ??= createEngine();
    if (action === 'version') {
      const v = await engine.db.query('SHOW server_version');
      self.postMessage({id,version:v.rows[0].server_version});
      return;
    }
    const seed = await readSeed(schema);
    const actual = await engine.attempt(sql, seed, check);
    let matches;
    let expectedTables;
    if (answer) {
      const expected = await engine.attempt(answer, seed, check);
      matches = actual.hasObservableResult && JSON.stringify(actual.fingerprint) === JSON.stringify(expected.fingerprint);
      if (check !== 'notice') expectedTables = expected.fingerprint.map(([columns, rows]) => [columns, rows.length]);
    }
    self.postMessage({id,actual,matches,expectedTables});
  } catch (e) {
    self.postMessage({id,error:e.message,detail:e.detail,hint:e.hint});
  }
};
