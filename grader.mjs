// Separate the learner's own output from checks run against fresh data.
const mutations={
 cinema:`INSERT INTO film(title,original_title,release_year,studio,genre,director_id) VALUES('Космос','Space',2025,'Север','Драма',3);
 INSERT INTO purchase VALUES(8,3,7,'2026-03-04','Разовый'),(9,4,9,'2026-03-11','Безлимит');
 INSERT INTO viewing(purchase_id,watched_on) VALUES(8,'2026-03-05'),(8,'2026-03-06'),(9,'2026-03-15');`,
 airline:`
 UPDATE ticket SET price=price+ticket_id%11+0.25;
 UPDATE ticket SET price=33000.25 WHERE ticket_id=10081;
 UPDATE ticket SET base_rate=25000 WHERE ticket_id=10051;
 UPDATE ticket SET days_before_flight=CASE ticket_id WHEN 10011 THEN 30 WHEN 10191 THEN 29 ELSE 60 END WHERE ticket_id IN (10011,10191,10071);
 UPDATE ticket SET price=30000 WHERE ticket_id IN (10021,10022,10071);
 UPDATE ticket SET service_price=0 WHERE ticket_id=10171;
 UPDATE ticket SET service_price=NULL WHERE ticket_id=10061;
 UPDATE passenger SET full_name='Мария Полевая',category_name='Студент',birth_date=CURRENT_DATE-INTERVAL '20 years'+INTERVAL '1 day' WHERE passenger_id=103;
 INSERT INTO history VALUES(21,26071001,'Задержан','2026-07-10 14:01');
 INSERT INTO ticket VALUES
 (50001,1004,102,26091001,'2026-09-01',9,12000,15000,NULL,NULL,0,15000),
 (50002,1005,102,26082401,'2026-06-01',84,8000,9000,NULL,NULL,0,9000),
 (50003,1001,104,26110301,'2026-08-15',80,8000,9000,NULL,NULL,0,9000),
 (50004,1005,102,26072501,'2026-06-01',54,9000,9000,NULL,NULL,0,9000);
 INSERT INTO boarding VALUES
 (27,50002,111101,4,'2026-08-24 06:12'),
 (28,50003,333203,3,'2026-11-03 18:25'),
 (29,50004,333204,3,'2026-07-25 17:33');
 UPDATE route SET duration_min=171 WHERE route_id=11231101;
 INSERT INTO seat VALUES(222207,2222,'10A','Эконом');
 INSERT INTO flight VALUES(26101201,11241101,2222,'2026-10-12 03:00');
 UPDATE booking SET total_amount=750 WHERE booking_id=1020;`,
 notary:`
 INSERT INTO estate_case VALUES ('У-26-10','2026-03-01','Учебное дело','2026-02-25','Открыто',3);
 INSERT INTO notarial_act(registry_no,act_date,act_time,act_status,notary_id,type_id)
 VALUES (10,'2026-03-31','08:50','Совершено',3,2),(11,'2026-04-01','09:00','Совершено',3,2);
 INSERT INTO payment(federal_fee,regional_fee,paid_on,payment_method,act_id)
 VALUES(0,0,'2026-03-31','Наличные',15),(50,20,'2026-04-01','Наличные',16);
 INSERT INTO act_party VALUES(15,8,'Продавец');
 UPDATE payment SET paid_on=DATE '2026-01-02',federal_fee=9000 WHERE act_id=1;
 -- Equal yearly totals for two notaries and a lower total after the tie.
 UPDATE payment SET regional_fee=1100 WHERE act_id=11;
 UPDATE notarial_act SET act_status='Отменено' WHERE act_id=9;`
};
export function secondSeed(schema,task){
  return (mutations[schema]||'')+(task.change||'');
}
const cell=v=>{
  if(v instanceof Date)return v.toISOString();
  if(typeof v==='bigint')return v.toString();
  if(typeof v==='string' && /^-?\d+(\.\d+)?$/.test(v)&&Number.isSafeInteger(Math.trunc(Number(v))))return Number(v);
  return v;
};
// Keep decimal points and the boundaries between values significant.
const simple=x=>x.toLowerCase().replace(/ё/g,'е')
  .replace(/(\d)\s+(?=\d\d\d\b)/g,'$1')
  .replace(/\d+(?:[.,]\d+)?/g,m=>'#'+String(Number(m.replace(',','.'))).replace('.','·')+'#')
  .replace(/[\s.№:|,]/g,'');
function sameMessages(mode,actual,expected){
  if(actual.length!==expected.length)return false;
  if(mode==='promo')return expected.every((e,i)=>{
    const a=actual[i].replace(/(\d)\s+(?=\d\d\d\b)/g,'$1');
    const nums=a.match(/\d+(?:[.,]\d+)?/g)?.map(s=>Number(s.replace(',','.')))||[];
    return e.match(/\d+/g).every(n=>nums.includes(Number(n))) && (!e.startsWith('Пропуск')||/пропу|пропуск|оплачен|уже|пропущ/i.test(a));
  });
  return expected.every((s,i)=>simple(s)===simple(actual[i]));
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function equalTable(actual,expected,{labels=false,ordered=false,sort,registration=false}={}){
  if(!actual || actual.fields.length!==expected.fields.length || actual.rows.length!==expected.rows.length)return false;
  if(labels&&!same(actual.fields.map(f=>f.name),expected.fields.map(f=>f.name)))return false;
  const rows=table=>table.rows.map(row=>row.map(v=>{
    if(registration && typeof v==='string')v=v.replace(/^(Регистрация успешно завершена в )(?=.*\d).+?(\. Посадочный талон № )/,'$1...$2');
    return cell(v);
  }));
  const a=rows(actual),b=rows(expected);
  const key=r=>Array.isArray(sort)?sort.map(i=>r[i]):r[sort];
  if(sort!==undefined && !same(a.map(key),b.map(key)))return false;
  if(ordered)return same(a,b);
  const unordered=rs=>rs.map(r=>JSON.stringify(r)).sort();
  return same(unordered(a),unordered(b));
}
const tables=blocks=>blocks.filter(b=>b.fields?.length);
function matchesTables(actual,expected,opts){
  return actual.length===expected.length && expected.every((table,i)=>equalTable(actual[i],table,opts));
}
function codeOnly(sql){
  return sql.replace(/--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'/g,' ').replace(/"/g,'').replace(/\s+/g,' ').trim();
}
function uses(code,spec){
  const [pattern,num]=spec.split('@');
  const left=/^[%=:]/.test(pattern)?'':'(?:^|[^a-z_0-9])';
  const re=new RegExp(left+'(?:'+pattern+')(?![a-z_0-9])','gi');
  return (code.match(re)||[]).length>=Number(num||1);
}
export function fits(sql,t){
  const code=codeOnly(sql);
  // A report requested from a view must actually read the view after creating it.
  const view=t.source&&!t.ignoreOutput&&t.answer.match(/\bCREATE\s+(?:OR\s+REPLACE\s+)?VIEW\s+(\w+)/i)?.[1];
  if(view&&!uses(code,view+'@2'))return false;
  return (t.must||[]).every(k=>uses(code,k)) && !(t.forbid||[]).some(k=>uses(code,k));
}
export async function capture(db,seed,sql,t={},student=false){
  await db.exec('ROLLBACK; DROP SCHEMA public CASCADE; CREATE SCHEMA public; SET search_path=public;');
  await db.exec(seed+'\n'+(t.before||''));
  const messages=[];
  const opts={rowMode:'array',onNotice:n=>{if(messages.length<150 && !/^rehashing catalog cache/i.test(n.message))messages.push(n.message)}};
  const blocks=await db.exec(sql,opts);
  const own=tables(blocks);
  const result={tables:own,messages,checks:[],affected:blocks.reduce((a,v)=>a+(v.affectedRows||0),0)};
  if(t.probe){
    try{result.checks=tables(await db.exec(t.probe,{rowMode:'array'}));}
    catch(e){
      if(!student)throw e;
      // Don't show the learner a database error produced by a hidden test.
      result.failedProbe=true;
    }
  }
  return result;
}
function difference(a,b,t){
  if(a.failedProbe)return 'state';
  if((t.messages||t.check==='notice')&&!sameMessages(t.messages,a.messages,b.messages))return 'notice';
  if(!matchesTables(a.checks,b.checks,{labels:t.labels}))return 'state';
  if(t.ignoreOutput)return '';
  const shown=xs=>t.registration?xs.slice(0,3):xs;
  if(!matchesTables(shown(a.tables),shown(b.tables),{...t,ordered:t.check==='order'}))return 'rows';
  return '';
}
// Compare the declared PostgreSQL types as well as a few returned values.
// An integer result and a rounded numeric can print exactly the same.
function withSignature(t){
  const name=t.answer.match(/\bCREATE\s+(?:OR\s+REPLACE\s+)?(?:FUNCTION|PROCEDURE)\s+([a-z_]\w*)\s*\(/i)?.[1];
  if(!name)return t;
  const signature="SELECT prokind,proretset,prorettype,proargtypes::text,proallargtypes::text,pronargdefaults "+
    "FROM pg_catalog.pg_proc WHERE pronamespace='public'::regnamespace AND proname='"+name.toLowerCase()+"'";
  return {...t,probe:(t.probe?t.probe+'\n;':'')+signature};
}
export async function grade(db,seed,sql,t,schema){
  if(t.alternative&&uses(codeOnly(sql),'FUNCTION (?:public[.])?'+t.alternative.id))t=t.alternative;
  const strict=!!t.source;
  if(strict)t=withSignature(t);
  let actual;
  for(const changed of [false,true]){
    if(changed&&!strict)break;
    const variant=seed+'\n'+(changed?secondSeed(schema,t):'');
    const expected=await capture(db,variant,t.answer,t);
    if(!expected.tables.length&&!expected.checks.length&&!expected.messages.length)throw Error('Для этой задачи не настроена проверка.');
    let result;
    try{result=await capture(db,variant,sql,t,true)}
    catch(e){
      if(changed)return {matches:false,reason:'variant',actual};
      throw e;
    }
    if(!changed){
      actual={tables:result.tables,messages:result.messages,affected:result.affected};
      if(!fits(sql,t))return {matches:false,reason:'method',actual};
    }
    const reason=difference(result,expected,t);
    if(reason){
      const response={matches:false,reason:changed?'variant':reason,actual};
      if(!strict){
        response.wanted={tables:expected.tables,messages:expected.messages};
        if(!expected.tables.length&&expected.checks.length)response.wanted.tables=expected.checks;
      }
      return response;
    }
  }
  return {actual,matches:true};
}
