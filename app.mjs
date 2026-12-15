import { parseCourse } from './course.mjs';
import { examples, parseTheory, quickVisual } from './theory.mjs';

const $ = selector => document.querySelector(selector);
const escape = value => String(value ?? 'NULL').replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[c]);
const stateKey = 'sql-course-v2';
function loadState() {
  try { return JSON.parse(localStorage.getItem(stateKey)) ?? {}; }
  catch { return {}; }
}
const saved = loadState();
const progress = saved.progress ?? {};
const drafts = saved.drafts ?? {};
let chapterNo = saved.chapterNo ?? 0;
let taskNo = saved.taskNo ?? 0;
let worker;
let requestId = 0;
let busy = false;

function save() {
  try { localStorage.setItem(stateKey, JSON.stringify({chapterNo,taskNo,progress,drafts})); }
  catch {}
}

function request(payload) {
  worker ??= new Worker('./worker.mjs', {type:'module'});
  const target = worker;
  const id = ++requestId;
  return new Promise((resolve,reject) => {
    function cleanup() {
      clearTimeout(timer);
      target.removeEventListener('message', receive);
      target.removeEventListener('error', failed);
    }
    function failed() {
      cleanup();
      target.terminate();
      worker = undefined;
      reject(new Error('Не удалось запустить PostgreSQL. Перезагрузите страницу.'));
    }
    function receive({data}) {
      if (data.id !== id) return;
      cleanup();
      resolve(data);
    }
    const timer = setTimeout(() => {
      cleanup();
      target.terminate();
      worker = undefined;
      reject(new Error('Запрос остановлен по времени. Проверьте условия и выход из циклов.'));
    }, 25000);
    target.addEventListener('message', receive);
    target.addEventListener('error', failed);
    target.postMessage({id,...payload});
  });
}

const [courseResponse, theoryResponse] = await Promise.all([fetch('course.txt'), fetch('theory.txt')]);
const chapters = parseCourse(await courseResponse.text());
const theory = parseTheory(await theoryResponse.text());
const total = chapters.reduce((n,chapter) => n + chapter.tasks.length,0);
chapterNo = chapters[chapterNo] ? chapterNo : 0;
taskNo = chapters[chapterNo].tasks[taskNo] ? taskNo : 0;
const key = (c,t) => c + ':' + t;
const activeKey = () => key(chapterNo,taskNo);
function updateProgress() {
  const completed = Object.values(progress).filter(value => value.solved).length;
  $('#progress').textContent = 'Решено ' + completed + ' из ' + total;
  $('#nav').innerHTML = chapters.map((chapter,c) => {
    const count = chapter.tasks.filter((_,t) => progress[key(c,t)]?.solved).length;
    return `<button data-chapter="${c}" ${c === chapterNo ? 'class="active" aria-current="true"' : ''}>
      <span class="num">${String(c+1).padStart(2,'0')}</span>${escape(chapter.title)}
      <small>${count}/${chapter.tasks.length}</small></button>`;
  }).join('');
}
function render() {
  updateProgress();
  const chapter = chapters[chapterNo];
  const lesson = theory.get(chapter.title);
  const walkthrough = examples(chapter);
  const visual = quickVisual(chapter.title);
  const task = chapter.tasks[taskNo];
  const id = activeKey();
  const item = progress[id] ?? {};
  const level = ['Разминка','Тренировка','Задача по мотивам лабораторной'][Math.min(taskNo,2)];
  const next = taskNo + 1 < chapter.tasks.length ? 'Следующая задача →' : 'Следующая тема →';
  $('#content').innerHTML = `
    <div class="hero"><div><div class="eyebrow">${escape(chapter.lab)}</div>
    <h1>${escape(chapter.title)}<span>.</span></h1></div></div>
    <article class="card lesson" aria-labelledby="theory-title">
      <h2 id="theory-title">Теория на пальцах</h2>
      <p class="lesson-intro">${escape(lesson.intro)}</p>
      ${visual ? visualMarkup(visual) : ''}
      <div class="command-list">${lesson.commands.map(command => `
        <section class="command">
          <h3><code>${escape(command.name)}</code></h3>
          <pre>${escape(command.syntax)}</pre>
          <p>${escape(command.meaning)}</p>
        </section>`).join('')}</div>
      <p class="note recipe">${escape(lesson.recipe)}</p>
      <section class="walkthrough">
        <h3>Посмотрите, что получается</h3>
        <div class="actions" aria-label="Шаги примера">${walkthrough.map(([label],i) =>
          `<button class="action secondary" data-demo="${i}" aria-pressed="${i === 0}">${escape(label)}</button>`).join('')}</div>
        <div id="demostep"></div>
        <div class="result" id="demo" aria-live="polite"></div>
      </section>
      <a class="practice-link" href="#practice">Перейти к практике ↓</a>
    </article>
    <div class="grid">
      <div>
        <article class="card"><h2>Таблицы и данные</h2>
          <p>Выберите таблицу, чтобы увидеть названия колонок и несколько строк.</p>
          <label for="tables">Таблица</label>
          <select id="tables">${tableNames().map(t => `<option>${t}</option>`).join('')}</select>
          <button class="action secondary" id="data">Показать</button><div class="result" id="dataout"></div>
          <p class="muted">Перед каждым запуском PostgreSQL восстанавливает исходные учебные данные. Несколько команд можно выполнить как один скрипт.</p>
        </article>
      </div>
      <article class="card practice" id="practice">
        <h2>Задачи</h2>
        <div class="actions" aria-label="Задачи темы">${chapter.tasks.map((_,t) => `<button class="action ${t === taskNo ? '' : 'secondary'}" data-task="${t}" aria-pressed="${t === taskNo}">${t+1}${progress[key(chapterNo,t)]?.solved ? ' ✓' : ''}</button>`).join('')}</div>
        <p class="label">${level}</p><p class="prompt">${escape(task.prompt)}</p>
        <label for="sql">Ваш SQL</label>
        <textarea id="sql" spellcheck="false" placeholder="Напишите запрос…">${escape(drafts[id] ?? '')}</textarea>
        <div class="actions"><button class="action" id="check">Проверить ответ</button><button class="action secondary" id="run">Выполнить</button></div>
        <p class="muted">Ctrl + Enter · выполнить запрос</p>
        <details><summary>Подсказка</summary><p>${escape(task.hint)}</p></details>
        <div id="solution">${solutionMarkup(task,item)}</div>
        <div id="feedback" aria-live="polite"></div><div id="result" class="result"></div>
        ${chapterNo === chapters.length-1 && taskNo === chapter.tasks.length-1 ? '' : `<div class="actions advance"><button class="action secondary" id="next">${next}</button></div>`}
      </article>
    </div>`;
  $('#sql').oninput = e => { drafts[id] = e.target.value; save(); };
  $('#sql').onkeydown = event => {
    if (event.ctrlKey && event.key === 'Enter') { event.preventDefault(); execute(false); }
  };
  $('#run').onclick = () => execute(false);
  $('#check').onclick = () => execute(true);
  function showStep(index, runImmediately = false) {
    const [, explanation, example] = walkthrough[index];
    $('#demostep').innerHTML = `<p>${escape(explanation)}</p><pre>${escape(example)}</pre>
      <div class="actions"><button class="action" id="example">Выполнить этот шаг</button></div>`;
    $('#demo').innerHTML = '';
    $('#example').onclick = () => inspect(example, '#demo');
    document.querySelectorAll('[data-demo]').forEach(button => {
      button.setAttribute('aria-pressed', Number(button.dataset.demo) === index);
    });
    if (runImmediately) inspect(example, '#demo');
  }
  showStep(0);
  document.querySelectorAll('[data-demo]').forEach(button => {
    button.onclick = () => {
      if (!busy) showStep(Number(button.dataset.demo), true);
    };
  });
  $('#data').onclick = () => inspect('SELECT * FROM ' + $('#tables').value + ' LIMIT 12','#dataout');
  $('#next')?.addEventListener('click', () => {
    if (busy) return;
    if (taskNo + 1 < chapter.tasks.length) taskNo++;
    else { chapterNo++; taskNo = 0; }
    save();render();window.scrollTo(0,0);
  });
}
function visualMarkup({caption,columns,rows,selectedColumn,selectedRows,note}) {
  const head = columns.map((col,i) => `<th scope="col" ${i === selectedColumn ? 'class="marked"' : ''}>${escape(col)}</th>`).join('');
  const body = rows.map((row,rowIndex) => `<tr ${selectedRows?.includes(rowIndex) ? 'class="marked"' : ''}>${
    row.map((cell,i) => `<td ${i === selectedColumn ? 'class="marked"' : ''}>${escape(cell)}</td>`).join('')
  }</tr>`).join('');
  return `<figure class="quick-visual">
    <div class="result"><table><caption><code>${escape(caption)}</code></caption>
      <thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
    <figcaption>${escape(note)}</figcaption>
  </figure>`;
}
function solutionMarkup(task,item) {
  return item.attempted
    ? `<details><summary>Правильное решение</summary><pre>${escape(task.answer)}</pre><p>${escape(task.hint)}</p></details>`
    : '<p class="muted">Решение откроется после первой проверки вашего запроса.</p>';
}
function tableNames() {
  if (chapters[chapterNo].lab === 'РГЗ') {
    return ['notary','employee','client','act_type','estate_case','notarial_act','document','payment','contract','appointment','act_party'];
  }
  return ['passenger','ticket','flight','booking','route','country','city','airport','airplane','seat','boarding','history'];
}
function feedback(target,message,type='') {
  $(target).innerHTML = `<div class="feedback ${type}">${escape(message)}</div>`;
}
function output(result) {
  const messages = result.messages.length
    ? '<h3>Messages</h3><pre>' + escape(result.messages.join('\n')) + '</pre>'
    : '';
  const tables = result.tables.map(table => {
    const columns = table.fields.map(field => field.name);
    const head = columns.map(col => '<th>'+escape(col)+'</th>').join('');
    const rows = table.rows.slice(0,100).map(row =>
      '<tr>'+columns.map(col => {
        const value = row[col];
        return '<td>'+escape(value instanceof Date ? value.toISOString().replace('T',' ').slice(0,19) : value)+'</td>';
      }).join('')+'</tr>'
    ).join('');
    return '<table><thead><tr>'+head+'</tr></thead><tbody>'+rows+'</tbody></table><p class="muted">Строк: '+table.rows.length+(table.rows.length>100?' (показаны первые 100)':'')+'</p>';
  }).join('');
  return (tables ? '<h3>Data Output</h3>' + tables : '') + messages
    + (!tables && !messages ? '<p class="muted">Команда выполнена. Строк затронуто: '+result.affected+'</p>' : '');
}
async function run(payload,target,display) {
  if (busy) return;
  busy = true;
  feedback(target,'PostgreSQL выполняет запрос…');
  try {
    const schema = chapters[chapterNo].lab === 'РГЗ' ? 'notary' : 'air';
    const result = await request({...payload,schema});
    if (result.error) {
      feedback(target,[result.error,result.detail,result.hint].filter(Boolean).join(' · '),'error');
      return;
    }
    display(result);
  } catch (error) { feedback(target,error.message,'error'); }
  finally { busy = false; }
}
async function inspect(sql,target) {
  await run({sql},target,({actual}) => { $(target).innerHTML = output(actual); });
}
async function execute(checkAnswer) {
  if (busy) return;
  const sql = $('#sql').value.trim();
  if (!sql) { feedback('#feedback','Сначала напишите запрос.','error'); return; }
  const task = chapters[chapterNo].tasks[taskNo];
  const id = activeKey();
  $('#result').innerHTML = '';
  if (checkAnswer) {
    progress[id] ??= {};
    progress[id].attempted = true;
    $('#solution').innerHTML = solutionMarkup(task,progress[id]);
    save();
  }
  await run({sql,answer:checkAnswer ? task.answer : undefined,check:checkAnswer ? task.check : undefined},
    '#feedback', ({actual,matches,expectedTables}) => {
      $('#result').innerHTML = output(actual);
      if (!checkAnswer) { $('#feedback').innerHTML=''; return; }
      if (matches) {
        progress[id].solved = true; save();updateProgress();
        document.querySelector(`[data-task="${taskNo}"]`).textContent = (taskNo+1)+' ✓';
        feedback('#feedback','Верно. Результат совпал с эталоном на учебной базе.','success');
      } else {
        const shape = task.check !== 'notice' && expectedTables?.[0]
          ? ' Ожидалось строк: '+expectedTables[0][1]+'. Поля: '+expectedTables[0][0].join(', ')+'.' : '';
        feedback('#feedback','Результат отличается от эталона.'+shape,'error');
      }
    });
}
document.addEventListener('click', event => {
  if (busy) return;
  const chapter = event.target.closest('[data-chapter]');
  const task = event.target.closest('[data-task]');
  if (chapter) { chapterNo = Number(chapter.dataset.chapter); taskNo=0; }
  else if (task) taskNo = Number(task.dataset.task);
  else return;
  save();render();
  if (chapter) window.scrollTo(0,0);
});
render();
request({action:'version'}).then(({version,error}) => {
  $('#engine').textContent = version ? 'PostgreSQL ' + version + ' · PGlite' : error;
}).catch(e => { $('#engine').textContent=e.message; });

