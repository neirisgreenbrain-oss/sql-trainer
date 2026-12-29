import { createClassroom, navigation } from './classroom.mjs?v=20261229g';
import { sectionById } from './syllabus.mjs?v=20261229g';
import { parseCourse } from './course.mjs';
import { examples, parseTheory, quickVisual, starterCode } from './theory.mjs';
import { questions, scoreQuiz } from './quiz.mjs';

const $ = selector => document.querySelector(selector);
const escape = value => String(value ?? 'NULL').replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[c]);
import {connect,persist,guided} from './account.mjs?v=20261229f';
import {path,names,guide,pretty,calls,intro} from './coach.mjs';
const saved=await connect();
$('#launch')?.remove();
const progress = saved.progress ?? {};
const drafts = saved.drafts ?? {};
let chapterNo = saved.chapterNo ?? 12;
let taskNo = saved.taskNo ?? 0;
const study=saved.study??{};
let currentView=saved.currentView==='quiz' ? 'quiz' :
  guided && !(saved.study && saved.currentView==='course') ? 'study' : 'course';
if(!guided){
  $('#archive').hidden=true;
  $('.side-note').hidden=true;
}
let quizAnswers = Array.isArray(saved.quizAnswers) ? saved.quizAnswers : [];
let quizSubmitted = saved.quizSubmitted === true && questions.every((_,index) => quizAnswers[index]?.length);
let quizBest = saved.quizBest ?? null;
let worker;
let requestId = 0;
let busy = false;

function save(now=false) {
  persist({chapterNo,taskNo,progress,drafts,currentView,study,quizAnswers,quizSubmitted,quizBest},now);
}

function request(payload) {
  worker ??= new Worker('./worker.mjs?v=20261229c', {type:'module'});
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
const classicChapters=new Map([
  ['lab-26',path[0]],['lab-27',path[2]],['express-rgz',path[3]],
  ['start',0],['totals',4],['joins',5],['sets',9],['changes',8],['windows',10],['cinema',17]
]);
function selectClassic(id){
  const index=classicChapters.get(id);
  if(index!==undefined && index!==chapterNo && !(id==='lab-26' && chapterNo===path[1])){
    chapterNo=index;
    taskNo=Math.max(0,chapters[index].tasks.findIndex((_,t)=>!progress[key(index,t)]?.solved));
  }
}
if(!guided && saved.currentView==='study')selectClassic(study.id);

function classicNavigation(showingQuiz) {
  const completed = chapters.reduce((count, chapter, c) =>
    count + chapter.tasks.filter((_, t) => progress[key(c,t)]?.solved).length, 0);
  $('#progress').textContent = 'Решено ' + completed + ' из ' + total;
  const done=path.reduce((n,c)=>n+chapters[c].tasks.filter((_,t)=>progress[key(c,t)]?.solved).length,0);
  $('#sidebar h2').textContent='К защите · '+done+' из '+path.reduce((n,c)=>n+chapters[c].tasks.length,0);
  $('#open-quiz').setAttribute('aria-pressed', String(showingQuiz));
  const count=c=>chapters[c].tasks.filter((_,t)=>progress[key(c,t)]?.solved).length;
  $('#route').innerHTML=path.map((c,i)=>`<button data-chapter="${c}" class="${!showingQuiz&&c===chapterNo?'active':''}"><span>${names[i]}</span><small>${count(c)}/${chapters[c].tasks.length}</small></button>`).join('');
  $('#stats').innerHTML=chapters.map((ch,c)=>`<button data-chapter="${c}">${escape(ch.title)} <small>${count(c)}/${ch.tasks.length}</small></button>`).join('');
  $('#nav').innerHTML = chapters.map((chapter,c) => {
    const count = chapter.tasks.filter((_,t) => progress[key(c,t)]?.solved).length;
    if(path.includes(c)) return ""; return `<button data-chapter="${c}" ${c === chapterNo && !showingQuiz ? 'class="active" aria-current="true"' : ''}>
      <span class="num">${String(c+1).padStart(2,'0')}</span>${escape(chapter.title)}
      <small>${count}/${chapter.tasks.length}</small></button>`;
  }).join('');
}
function updateProgress() {
  if(!guided)return classicNavigation(currentView==='quiz');
  const count=chapters.reduce((n,ch,c)=>n+ch.tasks.filter((_,t)=>progress[key(c,t)]?.solved).length,0);
  navigation(progress,study,currentView,count,total);
}
let queue=Promise.resolve();
function runLesson(payload,stillHere){
  const operation=queue.then(async()=>{
    if(!stillHere())return {};
    busy=true;
    try{
      const data=await request(payload);
      if(data.error)throw Error(data.error);
      return data;
    }finally{busy=false;}
  });
  queue=operation.catch(()=>{});
  return operation;
}
const showStudy=guided && createClassroom({
  state:study,progress,drafts,save,run:runLesson,output,update:updateProgress,
  activate(){
    currentView='study';save();updateProgress();
    closeMenu();$('#profile').close();
  }
});
function render() {
  currentView = 'course';
  save();
  updateProgress();
  const chapter = chapters[chapterNo];

  const mock = chapter.lab === 'Пробник';
  const lesson = theory.get(chapter.title);
  const walkthrough = examples(chapter);
  const visual = quickVisual(chapter.title);
  const task = chapter.tasks[taskNo];
  const id = activeKey();
  const item = progress[id] ?? {};
  const starter = starterCode(chapter.title, taskNo);
  const routeIndex=path.indexOf(chapterNo);
  const nextChapter=routeIndex<0 ? chapters.findIndex((_,i)=>i>chapterNo&&!path.includes(i)) : path[routeIndex+1];
  const next = taskNo + 1 < chapter.tasks.length ? 'Следующая задача →' : 'Следующая тема →';
  $('#content').innerHTML = `
    ${guided ? `<div class="archive-tools"><button class="action secondary" id="to-lessons">К обучению</button>
    <select aria-label="Дополнительные задачи" id="archive-select">${chapters.map((ch,c)=>`<option value="${c}" ${c===chapterNo?'selected':''}>${escape(ch.title)} · ${ch.tasks.filter((_,t)=>progress[key(c,t)]?.solved).length}/${ch.tasks.length}</option>`).join('')}</select></div>` : ''}
    <div class="hero"><div class="eyebrow">${routeIndex<0?escape(chapter.lab):'К защите &nbsp; / &nbsp; '+names[routeIndex]}</div>
    <h1>${escape(chapter.title.replace('PL/pgSQL: ','').replace('ЛР 2.7 — ','').replace(/^./,x=>x.toUpperCase()))}</h1></div>
    <div class="actions numbers" aria-label="Задачи темы">${chapter.tasks.map((_,t)=>`<button class="action ${t===taskNo?'':'secondary'}" data-task="${t}" aria-pressed="${t===taskNo}">${t+1}${progress[key(chapterNo,t)]?.solved?' ✓':''}</button>`).join('')}</div>
    <div class="grid">
      <article class="card practice" id="practice">
        <h2 tabindex="-1">Задача ${taskNo+1} из ${chapter.tasks.length}</h2>
        <p class="prompt">${escape(task.prompt)}</p>
        ${mock?'':`<div class="tabs"><button id="guided">По шагам</button><button id="alone">Самостоятельно</button></div><div id="coach"></div>`}
        <div id="desk">
        <label for="sql">Твой SQL</label>
        <textarea id="sql" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Напиши запрос или выбери «По шагам»">${escape(drafts[id]??'')}</textarea>
        <div class="actions"><button class="action" id="check">Проверить</button><button class="action secondary" id="run">Выполнить</button></div>
        ${starter?`<button class="action secondary" id="use-starter" ${drafts[id]?.trim()?'hidden':''}>Начать с заготовки</button>`:''}
        </div>
        <div id="feedback" aria-live="polite"></div><div id="result" class="result"></div>
        <div class="actions advance"><button class="action secondary" id="next">${!(nextChapter>=0)&&taskNo===chapter.tasks.length-1?'Итоги подготовки':next}</button></div>
      </article>
      <div class="tools">
      ${mock?'':`<details class="tool"><summary>Подсказка к задаче</summary><p>${escape(task.hint)}</p></details>
        ${routeIndex>=0?`<details class="tool"><summary>Что сказать на защите</summary><p>Объясни, какие данные нужны на входе и что получится на выходе. Затем ответь вслух.</p>${guide(id,task).map(x=>`<details><summary>${escape(x.question)}</summary><p>${escape(x.why)}</p></details>`).join('')}
        ${chapterNo===24?`<p>Вставь вызов после определения в том же редакторе и нажми «Выполнить».</p><pre>${escape(calls[taskNo])}</pre><button class="action secondary" id="append">Добавить вызов в редактор</button>`:''}</details>`:''}`}
    ${mock ? `<p class="note">${escape(chapter.theory)}</p>` : `<details class="tool lesson"><summary>Примеры и теория</summary>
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
    </details>`}
      <div id="solution">${solutionMarkup(task,item)}</div>
      <details class="tool data-panel"><summary>Таблицы и данные</summary>
        <p>Перед запуском PostgreSQL возвращает учебные таблицы в исходное состояние. Несколько команд можно выполнить одним скриптом.</p>
        <label for="tables">Таблица</label>
        <select id="tables">${tableNames().map(t => `<option>${t}</option>`).join('')}</select>
        <button class="action secondary" id="data">Показать</button><div class="result" id="dataout"></div>
      </details>
    </div></div>`;
  if(guided){
    $('#to-lessons').onclick=()=>showStudy();
    $('#archive-select').onchange=e=>openArchive(Number(e.target.value));
  }
  const editor = $('#sql');
  const starterButton = $('#use-starter');
  let assisted=false;
  if(!mock){
    const steps=guide(id,task), answer=pretty(task.answer);
    let step=0;
    function switchMode(on){
      assisted=on;
      $('#guided').setAttribute('aria-pressed',on);
      $('#alone').setAttribute('aria-pressed',!on);
      $('#coach').hidden=!on;
      $('#desk').hidden=on;
      $('#feedback').innerHTML=$('#result').innerHTML='';
      if(on) draw();
    }
    function draw(){
      const x=steps[step];
      const choices=x&&[x.right,x.wrong];
      if(x&&Math.random()<0.5)choices.reverse();
      let code=escape(answer);
      for(let i=step;i<steps.length;i++){
        const token=escape(steps[i].right);
        code=code.replace(token,i===step?'<mark> ___ </mark>':'···');
      }
      $('#coach').innerHTML=(step?`<p class="explain"><b>✓ ${escape(steps[step-1].right)}</b> · ${escape(steps[step-1].why)}</p>`:'')+
        (x?`${step===0&&intro[id]?`<p class="note">${escape(intro[id])}</p>`:""}<div class="label">Шаг ${step+1} из ${steps.length}</div><h3>${escape(x.question)}</h3>
        <div class="actions">${choices.map(word=>`<button class="action secondary" data-pick>${escape(word)}</button>`).join('')}</div><div id="reason" role="status"></div>`:
        '<h3>Запрос собран. Проверь результат.</h3><button class="action" id="test-guide">Проверить в PostgreSQL</button>')+
        `<pre id="preview">${code}</pre>`;
      const mark=$('#preview mark');
      if(mark) $('#preview').scrollTop=Math.max(0,mark.getBoundingClientRect().top-$('#preview').getBoundingClientRect().top-90);
      $('#coach').querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
        if(b.textContent!==x.right){
          b.disabled=true;
          $('#reason').textContent='Попробуй ещё раз. '+x.why;
        }else{step++;draw()}
      });
      if(!x) $('#test-guide').onclick=()=>execute(true,answer);
    }
    $('#guided').onclick=()=>{if(!busy){step=0;switchMode(true)}};
    $('#alone').onclick=()=>{if(!busy){switchMode(false);editor.focus()}};
    $('#append')?.addEventListener('click',()=>{
      if(busy)return;
      if(assisted&&step===steps.length&&!editor.value.trim())editor.value=answer;
      switchMode(false);
      if(!editor.value.trim())feedback('#feedback','Сначала напиши определение или собери его по шагам.','error');
      else if(!editor.value.includes(calls[taskNo])){editor.value+='\n'+calls[taskNo];editor.oninput()}
      editor.focus();
    });
    switchMode(!drafts[id]?.trim()&&!item.solved);
  }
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
    else if(nextChapter>=0) { chapterNo=nextChapter;taskNo=0; } else {$('#account').click();return}
    render();
    if (sameChapter) window.scrollTo(0,0);
    else window.scrollTo(0,0);
  });
}

function renderQuiz() {
  currentView = 'quiz';
  save();
  updateProgress(true);
  $('#content').innerHTML = `
    <div class="hero"><h1>Тест по теории</h1></div>
    <p>Ответь на все вопросы. Черновик и результат сохраняются автоматически.</p>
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
  $('#back-to-course').onclick = () => guided ? showStudy() : openArchive();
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
    ? `<details><summary>Разбор решения</summary><pre>${escape(pretty(task.answer))}</pre><p>${escape(task.hint)}</p></details>`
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
function output(result,label='Результат') {
  const messages = result.messages.length
    ? '<h3>Сообщения</h3><pre>' + escape(result.messages.join('\n')) + '</pre>'
    : '';
  const tables = result.tables.map(table => {
    const columns = table.fields.map(field => field.name);
    const head = columns.map(col => '<th>'+escape(col)+'</th>').join('');
    const rows = table.rows.slice(0,100).map(row =>
      '<tr>'+columns.map((col,i) => {
        const value = Array.isArray(row)?row[i]:row[col];
        return '<td>'+escape(value instanceof Date ? value.toISOString().replace('T',' ').slice(0,table.fields[i].dataTypeID===1082?10:19) : Array.isArray(value)?'{'+value.join(', ')+'}':value)+'</td>';
      }).join('')+'</tr>'
    ).join('');
    return '<table><thead><tr>'+head+'</tr></thead><tbody>'+rows+'</tbody></table><p class="muted">Строк: '+table.rows.length+(table.rows.length>100?' (показаны первые 100)':'')+'</p>';
  }).join('');
  return (tables ? '<h3>'+escape(label)+'</h3>' + tables : '') + messages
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
      const tip = /syntax error/i.test(result.error)?'Проверь скобки, запятые и точки с запятой перед указанным местом.':
        /column .*does not exist/i.test(result.error)?'Сверь название столбца в разделе «Таблицы и данные».':
        /relation .*does not exist/i.test(result.error)?'Проверь название таблицы. Временные объекты нужно создать в этом же запуске.':
        /function .*does not exist/i.test(result.error)?'Проверь имя и типы аргументов. Добавь определение функции перед вызовом.':'';
      feedback(target,[tip,result.error,result.detail,result.hint].filter(Boolean).join(' · '),'error');
      return;
    }
    display(result);
  } catch (error) { feedback(target,error.message,'error'); }
  finally { busy = false; }
}
async function inspect(sql,target) {
  await run({sql},target,({actual}) => { $(target).innerHTML = output(actual); });
}
async function execute(checkAnswer,assembled) {
  if (busy) return;
  const sql = assembled ?? $('#sql').value.trim();
  if (!sql) { feedback('#feedback','Сначала напиши запрос или открой режим «По шагам».','error'); return; }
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
        progress[id].solved = true; save(true);updateProgress();
        document.querySelector(`button[data-task="${taskNo}"]`).textContent = (taskNo+1)+' ✓';
        feedback('#feedback',assembled?'Верно! Теперь попробуй написать запрос самостоятельно.':'Верно! Результат совпал с эталоном.','success');
        if(assembled){
          const retry=document.createElement('button');
          retry.className='action secondary';retry.textContent='Повторить без подсказок';
          retry.onclick=()=>$('#alone').click();
          $('#feedback').append(retry);
        }
        $('#feedback').scrollIntoView({block:'nearest'});
      } else {
        const shape = task.check !== 'notice' && expectedTables?.[0]
          ? ' Ожидалось строк: '+expectedTables[0][1]+'. Поля: '+expectedTables[0][0].join(', ')+'.' : '';
        feedback('#feedback','Результат отличается от эталона.'+shape,'error');
      }
    });
}
function openArchive(index=chapterNo) {
  if(busy)return;
  if(index!==chapterNo){
    chapterNo=index;
    taskNo=Math.max(0,chapters[index].tasks.findIndex((_,t)=>!progress[key(index,t)]?.solved));
  }
  $('#profile').close();closeMenu();render();window.scrollTo(0,0);
}
document.addEventListener('click', event => {
  const unit=event.target.closest('[data-unit]');
  const chapter=event.target.closest('[data-chapter]');
  if(chapter)return openArchive(Number(chapter.dataset.chapter));
  if(guided&&unit&&(!busy||currentView==='study'))return showStudy(unit.dataset.unit);
  if(busy)return;
  if(event.target.closest('[data-archive]'))return openArchive();
  const task=event.target.closest('[data-task]');
  if(!task)return;
  event.preventDefault();
  taskNo=Number(task.dataset.task);
  render();window.scrollTo(0,0);
});
$('#archive').onclick=()=>openArchive();
$('#open-quiz').onclick = () => {
  if (!busy) { closeMenu(); renderQuiz(); window.scrollTo(0,0); }
};
function closeMenu(){
  $('#sidebar').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');
}
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('#sidebar').classList.toggle('open'));
$('#account').onclick=()=>{
  $('#who').textContent=$('#account').textContent;
  $('#profile').showModal();
};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
function openLink(){
  const target=sectionById(location.hash.slice(1));
  if(!target || (target.id==='express'&&!guided))return false;
  history.replaceState(null,'',location.pathname+location.search);
  if(guided)showStudy(target.id);
  else {
    selectClassic(target.id);
    openArchive();
  }
  return true;
}
window.addEventListener('hashchange',openLink);
if(!openLink()){
  if(currentView==='quiz')renderQuiz();
  else if(currentView==='course')render();
  else showStudy();
}
request({action:'version'}).then(({version,error}) => {
  $('#engine').textContent = version ? 'PostgreSQL ' + version + ' · PGlite' : error;
}).catch(e => { $('#engine').textContent=e.message; });
