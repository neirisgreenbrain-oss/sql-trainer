import { parseCourse } from './course.mjs';
import { examples, parseTheory, quickVisual, starterCode } from './theory.mjs';
import { questions, scoreQuiz } from './quiz.mjs';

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
let currentView = saved.currentView === 'quiz' ? 'quiz' : 'course';
let quizAnswers = Array.isArray(saved.quizAnswers) ? saved.quizAnswers : [];
let quizSubmitted = saved.quizSubmitted === true && questions.every((_,index) => quizAnswers[index]?.length);
let quizBest = saved.quizBest ?? null;
let worker;
let requestId = 0;
let busy = false;

function save() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({
      chapterNo,taskNo,progress,drafts,currentView,quizAnswers,quizSubmitted,quizBest
    }));
  }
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
const expressChapter = chapters.findIndex(chapter => chapter.title === 'Экспресс РГЗ');
const lab27Chapter = chapters.findIndex(chapter => chapter.schema === 'lab27');
const total = chapters.reduce((n,chapter) => n + chapter.tasks.length,0);
chapterNo = chapters[chapterNo] ? chapterNo : 0;
taskNo = chapters[chapterNo].tasks[taskNo] ? taskNo : 0;
const key = (c,t) => c + ':' + t;
const activeKey = () => key(chapterNo,taskNo);
function updateProgress(showingQuiz = false) {
  const completed = chapters.reduce((count, chapter, c) =>
    count + chapter.tasks.filter((_, t) => progress[key(c,t)]?.solved).length, 0);
  $('#progress').textContent = 'Решено ' + completed + ' из ' + total;
  $('#open-quiz').setAttribute('aria-pressed', String(showingQuiz));
  $('#open-express').setAttribute('aria-pressed', String(!showingQuiz && chapterNo === expressChapter));
  $('#nav').innerHTML = chapters.map((chapter,c) => {
    const count = chapter.tasks.filter((_,t) => progress[key(c,t)]?.solved).length;
    return `<button data-chapter="${c}" ${c === chapterNo && !showingQuiz ? 'class="active" aria-current="true"' : ''}>
      <span class="num">${String(c+1).padStart(2,'0')}</span>${escape(chapter.title)}
      <small>${count}/${chapter.tasks.length}</small></button>`;
  }).join('');
}
function render() {
  currentView = 'course';
  save();
  updateProgress();
  const chapter = chapters[chapterNo];
  const express = chapterNo === expressChapter;
  const mock = chapter.lab === 'Пробник';
  const lesson = theory.get(chapter.title);
  const walkthrough = examples(chapter);
  const visual = quickVisual(chapter.title);
  const task = chapter.tasks[taskNo];
  const id = activeKey();
  const item = progress[id] ?? {};
  const starter = starterCode(chapter.title, taskNo);
  const level = mock ? 'Задание билета' : express ? 'Шаг ' + (taskNo + 1) + ' из ' + chapter.tasks.length
    : ['Разминка','Тренировка','Самостоятельная практика'][Math.min(taskNo,2)];
  const next = taskNo + 1 < chapter.tasks.length ? 'Следующая задача →' : 'Следующая тема →';
  $('#content').innerHTML = `
    <div class="hero"><div><div class="eyebrow">${escape(chapter.lab)}</div>
    <h1>${escape(chapter.title)}<span>.</span></h1></div>
    <button type="button" class="action" id="jump-practice">К задачам ↓</button></div>
    ${express ? `<p class="note">Если до защиты 5 минут, откройте <a href="#practice" data-task="1">задачу 2</a> и объясните вслух, почему неоплаченные действия остаются в результате.</p>` : ''}
    ${chapterNo === 0 ? `<p class="note">Начните с чтения таблиц и двигайтесь по темам. После базового SQL решите задачи по каталогу, повторите защиту, пройдите тест по теории и решите контрольный билет с пустого редактора.</p>` : ''}
    ${mock ? `<p class="note">${escape(chapter.theory)}</p>` : `<article class="card lesson" aria-labelledby="theory-title">
      <h2 id="theory-title">Сначала пример</h2>
      <p class="lesson-intro">${escape(lesson.intro)}</p>
      ${visual ? visualMarkup(visual) : ''}
      <section class="walkthrough">
        <div class="actions" aria-label="Шаги примера">${walkthrough.map(([label],i) =>
          `<button class="action secondary" data-demo="${i}" aria-pressed="${i === 0}">${escape(label)}</button>`).join('')}</div>
        <div id="demostep"></div>
        <div class="result" id="demo" aria-live="polite"></div>
      </section>
      <details class="reference">
        <summary>Команды и пояснения</summary>
        <div class="command-list">${lesson.commands.map(command => `
          <section class="command">
            <h3><code>${escape(command.name)}</code></h3>
            <pre>${escape(command.syntax)}</pre>
            <p>${escape(command.meaning)}</p>
          </section>`).join('')}</div>
        <p class="note recipe">${escape(lesson.recipe)}</p>
      </details>
    </article>`}
    <div class="grid">
      <article class="card practice" id="practice">
        <h2 tabindex="-1">Задачи</h2>
        <div class="actions" aria-label="Задачи темы">${chapter.tasks.map((_,t) => `<button class="action ${t === taskNo ? '' : 'secondary'}" data-task="${t}" aria-pressed="${t === taskNo}">${t+1}${progress[key(chapterNo,t)]?.solved ? ' ✓' : ''}</button>`).join('')}</div>
        <p class="label">${level}</p><p class="prompt">${escape(task.prompt)}</p>
        <label for="sql">Ваш SQL</label>
        <textarea id="sql" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Напишите запрос…">${escape(drafts[id] ?? '')}</textarea>
        <div class="actions"><button class="action" id="check">Проверить ответ</button><button class="action secondary" id="run">Выполнить</button></div>
        ${starter ? `<button type="button" class="action secondary" id="use-starter" ${drafts[id]?.trim() ? 'hidden' : ''}>Начать с заготовки</button>` : ''}
        <p class="muted">Ctrl + Enter · выполнить запрос</p>
        ${mock ? '' : `<details><summary>Подсказка</summary><p>${escape(task.hint)}</p></details>`}
        <div id="solution">${solutionMarkup(task,item)}</div>
        <div id="feedback" aria-live="polite"></div><div id="result" class="result"></div>
        ${chapterNo === chapters.length-1 && taskNo === chapter.tasks.length-1 ? '' : `<div class="actions advance"><button class="action secondary" id="next">${next}</button></div>`}
      </article>
      <details class="card data-panel"><summary>Таблицы и данные</summary>
        <p>Перед запуском PostgreSQL возвращает учебные таблицы в исходное состояние. Несколько команд можно выполнить одним скриптом.</p>
        <label for="tables">Таблица</label>
        <select id="tables">${tableNames().map(t => `<option>${t}</option>`).join('')}</select>
        <button class="action secondary" id="data">Показать</button><div class="result" id="dataout"></div>
      </details>
    </div>`;
  const editor = $('#sql');
  const starterButton = $('#use-starter');
  $('#jump-practice').onclick = showPractice;
  editor.oninput = () => {
    drafts[id] = editor.value;
    save();
    if (starterButton) starterButton.hidden = Boolean(editor.value.trim());
  };
  if (starterButton) starterButton.onclick = () => {
    if (editor.value.trim()) return;
    editor.value = starter;
    editor.oninput();
    editor.focus();
  };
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
  if (!mock) showStep(0);
  document.querySelectorAll('[data-demo]').forEach(button => {
    button.onclick = () => {
      if (!busy) showStep(Number(button.dataset.demo), true);
    };
  });
  $('#data').onclick = () => inspect('SELECT * FROM ' + $('#tables').value + ' LIMIT 12','#dataout');
  $('#next')?.addEventListener('click', () => {
    if (busy) return;
    const sameChapter = taskNo + 1 < chapter.tasks.length;
    if (sameChapter) taskNo++;
    else { chapterNo++; taskNo = 0; }
    render();
    if (sameChapter) showPractice();
    else window.scrollTo(0,0);
  });
}

function showPractice() {
  $('#practice').scrollIntoView({block:'start'});
  $('#practice h2').focus({preventScroll:true});
}

function renderQuiz() {
  currentView = 'quiz';
  save();
  updateProgress(true);
  $('#content').innerHTML = `
    <div class="hero"><h1>Тест по теории<span>.</span></h1></div>
    <p>Ответьте на все вопросы. Черновик и результат сохраняются в этом браузере.</p>
    <p id="quiz-best" class="muted">${quizBest === null ? '' : 'Лучший результат — ' + quizBest + ' из ' + questions.length + '.'}</p>
    <form id="quiz">
      ${questions.map(([prompt, options, correct], index) => `
        <fieldset class="card quiz-question" data-question="${index}">
          <legend>${index + 1}. ${escape(prompt)}</legend>
          ${options.map((option, choice) => `
            <label><input type="${correct.length > 1 ? 'checkbox' : 'radio'}" name="q${index}" value="${choice}" ${quizAnswers[index]?.includes(choice) ? 'checked' : ''}>
            <span>${escape(option)}</span></label>`).join('')}
          <div data-review hidden></div>
        </fieldset>`).join('')}
      <p id="quiz-result" role="status" tabindex="-1"></p>
      <div class="actions">
        <button type="submit" class="action">Проверить тест</button>
        <button type="button" class="action secondary" id="retry-quiz" hidden>Пройти заново</button>
        <button type="button" class="action secondary" id="back-to-course">Вернуться к SQL</button>
      </div>
    </form>`;
  const form = $('#quiz');
  const status = $('#quiz-result');
  function readAnswers() {
    const data = new FormData(form);
    return questions.map((_, index) => data.getAll('q' + index).map(Number));
  }
  form.onchange = () => {
    quizAnswers = readAnswers();
    save();
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (quizSubmitted) return;
    quizAnswers = readAnswers();
    save();
    const missing = quizAnswers.findIndex(selected => selected.length === 0);
    if (missing !== -1) {
      status.textContent = 'Ответьте на вопрос ' + (missing + 1) + '.';
      form.querySelector('[data-question="' + missing + '"] input').focus();
      return;
    }
    quizSubmitted = true;
    showQuizResults();
    save();
    status.focus();
  };
  function showQuizResults() {
    const results = scoreQuiz(quizAnswers);
    const score = results.filter(Boolean).length;
    quizBest = Math.max(quizBest ?? 0, score);
    $('#quiz-best').textContent = 'Лучший результат — ' + quizBest + ' из ' + questions.length + '.';
    status.textContent = 'Верных ответов ' + score + ' из ' + questions.length + '.';
    results.forEach((passed, index) => {
      const review = form.querySelector('[data-question="' + index + '"] [data-review]');
      const [, options, correct, explanation] = questions[index];
      review.className = 'feedback ' + (passed ? 'success' : 'error');
      review.textContent = (passed ? 'Верно. ' : 'Правильный выбор — ' +
        correct.map(choice => options[choice]).join(' / ') + '. ') + explanation;
      review.hidden = false;
    });
    form.querySelectorAll('input').forEach(input => { input.disabled = true; });
    form.querySelector('[type="submit"]').hidden = true;
    $('#retry-quiz').hidden = false;
  }
  if (quizSubmitted) showQuizResults();
  $('#retry-quiz').onclick = () => {
    quizSubmitted = false;
    quizAnswers = [];
    renderQuiz();
    window.scrollTo(0,0);
  };
  $('#back-to-course').onclick = () => { render(); window.scrollTo(0,0); };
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
    ? `<details><summary>Разбор решения</summary><pre>${escape(task.answer)}</pre><p>${escape(task.hint)}</p></details>`
    : '<p class="muted">Решение откроется после первой проверки вашего запроса.</p>';
}
function tableNames() {
  const schema = chapters[chapterNo].schema;
  if (schema === 'notary') {
    return ['notary','employee','client','act_type','estate_case','notarial_act','document','payment','contract','appointment','act_party'];
  }
  if (schema === 'library') {
    return ['book','author','loan','reading','reader','narrator','book_narrator'];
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
    const schema = chapters[chapterNo].schema;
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
        document.querySelector(`button[data-task="${taskNo}"]`).textContent = (taskNo+1)+' ✓';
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
  else if (task) {
    event.preventDefault();
    taskNo = Number(task.dataset.task);
  }
  else return;
  render();
  if (chapter) window.scrollTo(0,0);
  else showPractice();
});
$('#open-quiz').onclick = () => {
  if (!busy) { renderQuiz(); window.scrollTo(0,0); }
};
function selectChapter(index) {
  if (chapterNo !== index) {
    chapterNo = index;
    taskNo = 0;
  }
}
$('#open-express').onclick = () => {
  if (busy || expressChapter === -1) return;
  selectChapter(expressChapter);
  render();
  window.scrollTo(0,0);
};
const linkedChapter = {'#express-rgz': expressChapter, '#lab-27': lab27Chapter}[location.hash];
if (Number.isInteger(linkedChapter) && linkedChapter !== -1) {
  selectChapter(linkedChapter);
  currentView = 'course';
  history.replaceState(null, '', location.pathname + location.search);
}
if (currentView === 'quiz') renderQuiz();
else render();
request({action:'version'}).then(({version,error}) => {
  $('#engine').textContent = version ? 'PostgreSQL ' + version + ' · PGlite' : error;
}).catch(e => { $('#engine').textContent=e.message; });

