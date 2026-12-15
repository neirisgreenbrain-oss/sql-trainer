import { createEngine } from './engine.mjs';
let engine;
let seeds;
self.onmessage = async ({data}) => {
  const {id, sql, answer, check, schema, action} = data;
  try {
    engine ??= createEngine();
    if (action === 'version') {
      const v = await engine.db.query('SHOW server_version');
      self.postMessage({id,version:v.rows[0].server_version});
      return;
    }
    seeds ??= Promise.all(['air.sql','notary.sql'].map(async file => {
      const response = await fetch(file);
      if (!response.ok) throw new Error('Не удалось загрузить учебную базу.');
      return response.text();
    }));
    const allSeeds = await seeds;
    const seed = allSeeds[schema === 'notary' ? 1 : 0];
    const actual = await engine.attempt(sql, seed, check);
    let matches;
    let expectedTables;
    if (answer) {
      const expected = await engine.attempt(answer, seed, check);
      matches = actual.hasObservableResult && JSON.stringify(actual.fingerprint) === JSON.stringify(expected.fingerprint);
      expectedTables = expected.fingerprint.map(r => [r[0],r[1].length]);
    }
    self.postMessage({id,actual,matches,expectedTables});
  } catch (e) {
    self.postMessage({id,error:e.message,detail:e.detail,hint:e.hint});
  }
};
