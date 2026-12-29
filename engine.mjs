import { PGlite } from './vendor/index.js';

const refundCheck = `
SELECT column_name,data_type,is_nullable FROM information_schema.columns
WHERE table_schema='public' AND table_name='refund';
SELECT conname IS NOT NULL AS present, pg_get_constraintdef(oid) AS rule
FROM pg_constraint WHERE conrelid='public.refund'::regclass ORDER BY contype;
`;

const registrationCheck = `
CREATE TABLE lab27_registration_result (
  test text PRIMARY KEY,
  result text
);
DO $$
DECLARE
  message text;
BEGIN
  CALL sp_register_passenger(10011, message);
  INSERT INTO lab27_registration_result VALUES ('Повторная регистрация', message);
  CALL sp_register_passenger(10041, message);
  INSERT INTO lab27_registration_result VALUES ('Отменённый вылет', message);
  CALL sp_register_passenger(10191, message);
  INSERT INTO lab27_registration_result VALUES (
    'Свободное место',
    regexp_replace(message, '^(Регистрация успешно завершена в ).+([.] Посадочный талон № .+)$', '\\1[время]\\2')
  );
  CALL sp_register_passenger(10191, message);
  INSERT INTO lab27_registration_result VALUES ('Повтор после успеха', message);
  CALL sp_register_passenger(10192, message);
  INSERT INTO lab27_registration_result VALUES ('Нет свободных мест', message);
END $$;
SELECT test,result FROM lab27_registration_result;
SELECT boarding_id,ticket_id,seat_id,boarding_no,
       CASE WHEN ticket_id=10191 THEN
         boarding_time BETWEEN LOCALTIMESTAMP - INTERVAL '2 minutes' AND LOCALTIMESTAMP + INTERVAL '2 minutes'
       ELSE boarding_time IS NOT NULL END AS registration_time_ok
FROM boarding;
`;

const namedChecks = {
  '@refund': refundCheck,
  '@lab27-registration': registrationCheck,
};

export function createEngine() {
  const db = new PGlite();
  async function attempt(sql, seed, check) {
    await db.exec('ROLLBACK; DROP SCHEMA public CASCADE; CREATE SCHEMA public; SET search_path=public;');
    await db.exec(seed);
    const messages = [];
    const output = await db.exec(sql, { onNotice: notice => { if(messages.length<150 && !/^rehashing catalog cache/i.test(notice.message)) messages.push(notice.message); } });
    const orderedCheck = check?.startsWith('@ordered ');
    const lastResultCheck = check?.startsWith('@last ');
    const probe = orderedCheck || lastResultCheck ? check.slice(check.indexOf(' ') + 1) : check;
    let evaluated = output;
    if (probe && !['order', 'notice'].includes(probe)) {
      evaluated = await db.exec(namedChecks[probe] ?? probe);
    }
    if (lastResultCheck) {
      const last = output.filter(block => block.fields.length > 0).at(-1);
      evaluated = last ? [last, ...evaluated] : [];
    }
    const display = lastResultCheck || evaluated === output ? output : [...output, ...evaluated];
    return {
      tables: display.filter(block => block.fields.length > 0),
      affected: output.reduce((sum, block) => sum + (block.affectedRows ?? 0), 0),
      messages,
      fingerprint: check === 'notice' ? messages : fingerprint(evaluated, check === 'order' || orderedCheck || lastResultCheck),
      hasObservableResult: check === 'notice' ? messages.length > 0 : evaluated.some(r => r.fields.length > 0)
    };
  }
  return { db, attempt };
}

function fingerprint(results, ordered) {
  return results.filter(block => block.fields.length).map(block => {
    const keys = block.fields.map(field => field.name);
    const rows = block.rows.map(row => JSON.stringify(keys.map(key => normalize(row[key]))));
    return [keys, ordered ? rows : rows.sort()];
  });
}

function normalize(value) {
  if (typeof value === 'string' && /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value)) {
    const number = Number(value);
    if (Math.abs(number) < Number.MAX_SAFE_INTEGER) return number;
  }
  return value;
}
