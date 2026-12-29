import {explainSQL,recall} from './syntax.mjs';
import {sections,sectionById,topicKey,passed,countDone,firstOpen,complete,names,labels} from './syllabus.mjs?v=20261229g';

const $=s=>document.querySelector(s);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyphs={
  prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',close:'M6 6l12 12M6 18L18 6',
  book:'M12 6C8 3 4 4 2 5v14c3-1 6-1 10 1 4-2 7-2 10-1V5c-2-1-6-2-10 1Zm0 0v14',
  test:'M9 5H5v16h14V5h-4M9 3h6v4H9zM8 14l3 3 5-6',done:'M4 13l5 5L20 6',
  list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',play:'M7 4l13 8-13 8Z',
  table:'M3 5h18v14H3zM3 10h18M3 15h18M10 10v9',nextStep:'M4 12h16M14 6l6 6-6 6',
  light:'M9 21h6M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9Z',
  reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',pencil:'M4 16L17 3l4 4L8 20l-5 1Z M14 6l4 4'
};
const icon=key=>`<svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[key]}"/></svg>`;
const tick=()=>`<span class="passed" aria-label="Пройдено">${icon('done')}</span>`;
const shortTitle=t=>t.title.replace(/^Практика · /,'');
const fullName=s=>(s.short?s.short+' · ':'')+s.title;
const listFor=(s,mode)=>mode==='test'?s.finals:s.learn;

// Escape every text fragment before adding just the formatting we control.
function mark(text,pattern,render){
  const source=String(text);let start=0,html='';
  for(const match of source.matchAll(pattern)){
    html+=escape(source.slice(start,match.index))+render(escape(match[0]),match[0]);
    start=match.index+match[0].length;
  }
  return html+escape(source.slice(start));
}
const rich=text=>mark(text,/[A-Za-z_][A-Za-z_\d]*(?:\.[A-Za-z_\d]+)*(?:%TYPE)?|\$\$|:=|=>|%TYPE/g,word=>`<code>${word}</code>`);
const sqlCode=text=>mark(text,/--[^\n]*|'(?:''|[^'])*'|\b[A-Z][A-Z_]+\b|\$\$|\b\d+(?:\.\d+)?\b/g,
  (word,raw)=>`<span class="${raw[0]==="'"?'literal':/^\d/.test(raw)?'number':raw.startsWith('--')?'comment':'keyword'}">${word}</span>`);

export function navigation(progress,study,view,oldCount,oldTotal){
  const ordered=[sectionById('express'),...sections.filter(s=>s.id!=='express')];
  const rows=ordered.map(s=>{
    const current=view==='study'&&study.id===s.id;
    const done=countDone(progress,s,'test'),total=s.finals.length;
    return `<button data-unit="${s.id}" ${current?'class="active" aria-current="true"':''}>
      <span>${s.short?`<b>${s.short}</b>`:''}${escape(s.title)}</span>
      <small aria-label="Контроль ${done} из ${total}">${complete(progress,s)?tick():done+'/'+total}</small></button>`;
  });
  $('#route').innerHTML=rows.slice(0,4).join('');
  $('#nav').innerHTML=rows.slice(4).join('');
  $('#open-quiz').setAttribute('aria-pressed',String(view==='quiz'));
  $('#archive').setAttribute('aria-pressed',String(view==='course'));
  $('#archive').innerHTML=`Дополнительные задачи <small>${oldCount}/${oldTotal}</small>`;
  const done=sections.filter(s=>complete(progress,s)).length;
  const learned=sections.reduce((n,s)=>n+countDone(progress,s,'learn'),0);
  $('#progress').textContent=`Разделов пройдено — ${done} из ${sections.length}. Учебных шагов выполнено — ${learned}.`;
  $('#stats').innerHTML=sections.map(s=>`<button data-unit="${s.id}">
    <span>${escape(fullName(s))}<span class="details-count">Обучение ${countDone(progress,s,'learn')}/${s.learn.length} · Контроль ${countDone(progress,s,'test')}/${s.finals.length}</span></span>
    ${complete(progress,s)?tick():icon('next')}</button>`).join('')+
    `<button data-archive>Дополнительные задачи <small>${oldCount} из ${oldTotal}</small></button>
    <p class="muted">Старые решения и черновики хранятся в дополнительных задачах. Для галочки у раздела нужно решить все его задачи в режиме «Контроль».</p>`;
}
function traceError(error){
  if(/syntax error at end|unterminated/i.test(error))return 'Проверь, закрыты ли скобки и кавычки. В конце блока нужны END; и вторая пара $$.';
  if(/syntax error/i.test(error))return 'Проверь символ перед указанным местом. Часто там пропущена запятая, скобка или точка с запятой.';
  if(/column .*does not exist/i.test(error))return 'Сверь название поля с таблицей. Текстовое значение должно быть в одинарных кавычках.';
  if(/column .*ambiguous/i.test(error))return 'Одинаковое поле есть в нескольких таблицах. Уточни, из какой его взять, через точку.';
  if(/relation .*does not exist/i.test(error))return 'Такой таблицы или представления пока нет. Если создаёшь его сам, выполни все команды одним запуском.';
  if(/function|procedure/i.test(error))return 'Проверь имя и типы аргументов. Определение и вызов нужно запустить вместе.';
  if(/GROUP BY/i.test(error))return 'Проверь, все ли обычные столбцы из SELECT участвуют в группировке.';
  if(/duplicate key/i.test(error))return 'Строка с таким ключом уже есть. Проверь номер и условия вставки.';
  return '';
}
function mismatch({actual,wanted,reason},t,sql){
  if(reason==='state'&&/\b(function|procedure)\b/i.test(t.answer))
    return 'Проверь имя и параметры, а затем вызови свой код ещё с одним значением. Проверка повторяет вызов с другими данными.';
  if(reason==='notice'&&wanted){
    const got=actual.messages.length,need=wanted.messages.length;
    if(got!==need)return 'Сообщений получено — '+got+', ожидается — '+need+'. Проверь, где стоит RAISE NOTICE и сколько раз до него доходит код.';
    const n=wanted.messages.findIndex((a,i)=>a!==actual.messages[i]);
    if(n>=0)return 'Сравни сообщение № '+(n+1)+' с ожидаемым. Проверь порядок переменных после запятой.';
  }
  if(reason==='rows'&&wanted){
    if(t.bank&&/\bselect\s+ticket_id\s+from\s+ticket\b/i.test(sql))
      return 'Сейчас выбран ticket_id. Это номер билета. Найди поле для цены в объяснении рядом с примером.';
    if(t.bank&&/\bselect\s+passenger_id\s+from/i.test(sql))
      return 'Поле passenger_id хранит номер пассажира. Посмотри, как в объяснении называется цена билета.';
    if(t.bank&&/\bwhere\s+price\s*=/i.test(sql))
      return 'После WHERE ты сравнил цену с номером. Для поиска по номеру билета сравнивай ticket_id.';
    if(t.bank&&/ticket_id\s*=\s*10011\b/i.test(sql))
      return 'Это билет из примера. В твоей задаче нужен другой номер.';
    const first=actual.tables[0],goal=wanted.tables[0];
    if(goal&&/\bselect\s+'[a-z_]\w*'/i.test(sql))
      return 'Сейчас после SELECT указана строка текста. Чтобы взять значения из столбца, напиши его имя без одинарных кавычек.';
    if(actual.tables.length!==wanted.tables.length)
      return 'Получено таблиц с результатом — '+actual.tables.length+', нужно — '+wanted.tables.length+'. Проверь, все ли запросы и вызовы на месте.';
    if(first&&goal){
      if(first.fields.length!==goal.fields.length)
        return 'Получилось столбцов — '+first.fields.length+', нужно — '+goal.fields.length+'. Проверь список после SELECT.';
      const column=goal.fields.findIndex((f,i)=>f.name!==first.fields[i].name);
      if(t.labels&&column>=0)return 'Столбец № '+(column+1)+' должен называться '+goal.fields[column].name+'. Проверь порядок и названия после AS.';
      if(first.rows.length!==goal.rows.length)
        return 'Получилось строк — '+first.rows.length+', нужно — '+goal.rows.length+'. Сравни наборы данных ниже. Внимательно проверь условия отбора.';
      if(t.check==='order')return 'Количество строк совпало. Сравни значения и порядок, особенно когда несколько строк равны по первому признаку.';
    }
  }
  return ({
    method:'Результат получен другим способом. Проверь, какую команду требуется отработать в этом шаге.',
    state:'После запуска состояние базы отличается. Проверь, какие строки изменились, и что будет при другом входном значении.',
    rows:'Сравни названия, порядок столбцов, количество строк и значения с ожидаемым результатом.',
    notice:'Сравни текст и числа в сообщениях. Проверь количество и порядок выводов.'
  })[reason]||'Результат пока отличается от ожидаемого.';
}
function openOutline(s,mode,index,progress,go){
  const dialog=$('#outline'),tasks=listFor(s,mode);
  dialog.innerHTML=`<div class="outline-head"><div><div class="muted">${escape(fullName(s))}</div>
    <h2 id="outline-title">${mode==='test'?'Контрольные задачи':'Содержание обучения'}</h2></div>
    <form method="dialog"><button aria-label="Закрыть">${icon('close')}</button></form></div>
    <div class="outline-body">${tasks.map((t,i)=>{
      const group=t.group&&tasks[i-1]?.group!==t.group?`<h3>${escape(t.group)}</h3>`:'';
      return group+`<button data-index="${i}" ${index===i?'aria-current="step"':''}>
        <span class="line-no">${i+1}</span><span>${escape(t.title)}${t.limit?' · '+t.limit+' мин':''}${t.source?`<span class="details-count">${escape(t.source)}</span>`:''}</span>
        ${passed(progress,s,mode,i)?tick():''}</button>`;
    }).join('')}</div>`;
  dialog.onclick=e=>{
    const item=e.target.closest('[data-index]');
    if(item){dialog.close();go(mode,Number(item.dataset.index));}
    else if(e.target===dialog)dialog.close();
  };
  dialog.showModal();
  dialog.querySelector('[aria-current]').scrollIntoView({block:'center'});
}
function schemaMarkup(s){
  return `<details id="schema-panel">
    <summary>${icon('table')}Таблицы и данные ${icon('down')}</summary>
    <p class="muted">${s.schema==='cinema'?'Учебная схема по экзаменационным билетам. ':''}Перед каждым запуском данные восстанавливаются. Несколько команд можно выполнить вместе.</p>
    <select id="table-name" aria-label="Таблица">${names[s.schema].map(n=>`<option value="${n}">${n} · ${labels[n]}</option>`).join('')}</select>
    <div id="preview" aria-live="polite"></div></details>`;
}

function explainCommands(t){
  const entries=explainSQL(t.demo+'\n'+t.answer);
  if(!entries.length)return '';
  return `<details class="syntax">
    <summary>Разобрать команды</summary>
    <div class="explain-words">${entries.map(([key,syntax,note])=>
      `<details><summary><code>${escape(key)}</code></summary>
        <p>${escape(note)}</p><pre>${sqlCode(syntax)}</pre></details>`).join('')}</div>
  </details>`;
}
function sample(t){
  if(!t.demo)return '';
  return `<section class="sample-sql">
    <h2>Пример</h2>
    <pre>${sqlCode(t.demo)}</pre>
    <div class="demo-actions"><button id="try-demo" class="quiet">${icon('play')}Запустить пример</button><span>${escape(t.predict||'Какой будет результат?')}</span></div>
    <div id="demo-out" aria-live="polite"></div>
  </section>`;
}
function hints(t){
  return `<div class="help">
    <button id="tip" class="plain" aria-expanded="false" aria-controls="help-text">${icon('light')}Подсказка</button>
    ${t.starter?`<button class="plain" id="restart">${icon('reset')}Вернуть заготовку</button>`:''}
    <div id="help-text" hidden>
      <p>${rich(t.hint)}</p>
      <details id="breakdown"><summary>Показать решение</summary>
        <pre>${sqlCode(t.answer)}</pre><p>${rich(t.why)}</p>
        <p class="muted">Закрой разбор и попробуй повторить из памяти.</p>
      </details>
    </div>
  </div>`;
}
function workspace(t,test,draft){
  const text=draft??t.starter??'';
  const lines=Math.max(test||t.combine?10:4,Math.min(18,text.split('\n').length+1));
  return `<article class="work-area" id="practice">
    <div class="work-title"><h2><label for="sql">${test?'Твоё решение':t.combine?'Напиши запрос сам':'Твоя очередь'}</label></h2>
    ${!test&&t.starter?'<button id="gap" class="plain">К пропуску</button>':''}
    ${test?'<button id="reread" class="plain" aria-haspopup="dialog">Условие</button>':''}</div>
    ${test?'':`<p class="task-text">${rich(t.prompt)}</p>`}
    ${!test&&t.bank?`<div id="bank" role="group" aria-label="Варианты для пропуска">${t.bank.map((value,i)=>
      `<button data-choice="${i}" aria-pressed="false">${escape(value)}</button>`).join('')}</div>`:''}
    <textarea id="sql" autocorrect="off" autocapitalize="off" autocomplete="off" spellcheck="false"
      rows="${lines}" aria-describedby="instruction" placeholder="Напиши SQL здесь…">${escape(text)}</textarea>
    <div class="symbols" aria-label="Символы SQL">${["'",';','(',')',',','*','=','$',':=','_','%','<','>'].map(c=>
      `<button type="button" data-sign="${escape(c)}">${escape(c)}</button>`).join('')}</div>
    <div class="work-actions">
      <button id="check" class="action" title="Проверить решение (Ctrl + Enter)">Проверить</button>
      <button id="run" class="outline-button">${icon('play')}Выполнить</button>
      <span class="shortcut" aria-hidden="true">Ctrl + Enter</span>
    </div>
    <div id="answer-feedback" role="status" aria-atomic="true"></div>
    ${test?'':hints(t)}
    <div id="result-box"></div>
  </article>`;
}
function intro(s,mode,t){
  const test=mode==='test';
  return `<article class="lesson-copy">
    <div class="lesson-label">${escape(test?t.source:(t.combine?'Практика · ':'')+t.group)}</div>
    <h1>${escape(shortTitle(t))}</h1>
    <p id="instruction">${rich(test?t.prompt:t.explain)}</p>
    ${test?'':sample(t)+explainCommands(t)}
    ${test?`<p class="honor">Контроль без подсказок. Реши все задачи раздела. Каждую проверим на двух наборах данных.</p>`:''}
    ${schemaMarkup({schema:t.schema??s.schema})}
  </article>`;
}
function focusGap(editor){
  const start=editor.value.indexOf('___',editor.selectionEnd);
  const position=start<0?editor.value.indexOf('___'):start;
  if(position<0)return;
  editor.focus();editor.setSelectionRange(position,position+3);
  const line=editor.value.slice(0,position).split('\n').length;
  editor.scrollTop=Math.max(0,(line-2)*parseFloat(getComputedStyle(editor).lineHeight));
}
function attachEditor(editor,t,id,drafts,save,submit,clear){
  const gap=$('#gap');
  const choices=[...document.querySelectorAll('#bank [data-choice]')];
  function syncChoices(){
    if(!choices.length)return;
    const value=editor.value;
    const selected=t.bank.findIndex(word=>t.starter.replace('___',word)===value);
    for(const [i,choice] of choices.entries()){
      choice.setAttribute('aria-pressed',String(i===selected));
      choice.disabled=selected===-1&&value.trim()!==''&&!value.includes('___');
    }
  }
  function edited(){
    syncChoices();
    if(gap)gap.hidden=!editor.value.includes('___');
    drafts[id]=editor.value;
    clear();save();
  }
  syncChoices();
  for(const [i,choice] of choices.entries()){
    choice.onclick=()=>{
      const base=editor.value.includes('___')?editor.value:t.starter;
      editor.value=base.replace('___',t.bank[i]);
      edited();
    };
  }
  editor.addEventListener('input',edited);
  editor.addEventListener('keydown',e=>{
    if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();submit(true);}
    else if(e.key==='Tab'&&!e.shiftKey&&editor.value.indexOf('___',editor.selectionEnd)>=0){
      e.preventDefault();focusGap(editor);
    }
  });
  document.querySelectorAll('[data-sign]').forEach(button=>{
    button.onpointerdown=e=>e.preventDefault();
    button.onclick=()=>{
      editor.focus();editor.setRangeText(button.dataset.sign,editor.selectionStart,editor.selectionEnd,'end');edited();
    };
  });
  if(gap){
    gap.hidden=!editor.value.includes('___');
    gap.onclick=()=>focusGap(editor);
    editor.addEventListener('click',()=>{
      if(editor.selectionStart!==editor.selectionEnd)return;
      const i=editor.selectionStart;
      const index=editor.value.indexOf('___',Math.max(0,i-3));
      if(index>=0&&i>=index&&i<=index+3)editor.setSelectionRange(index,index+3);
    });
  }
  const restart=$('#restart');
  if(restart)restart.onclick=()=>{
    if(editor.value!==t.starter&&editor.value.trim()&&!confirm('Заменить текущий черновик исходной заготовкой?'))return;
    editor.value=t.starter;edited();focusGap(editor);
  };
  const tip=$('#tip');
  if(tip)tip.onclick=()=>{
    const help=$('#help-text');
    help.hidden=!help.hidden;tip.setAttribute('aria-expanded',String(!help.hidden));
    if(!help.hidden)help.scrollIntoView({block:'nearest'});
  };
}
export function createClassroom({state,progress,drafts,save,activate,update,run,output}){
  state.at??={};
  if(!sectionById(state.id))state.id=sections[0].id;
  function show(id=state.id,mode,index){
    const s=sectionById(id)||sections[0];
    const pos=state.at[s.id]??={};
    mode=mode??pos.mode;
    mode=mode==='test'?'test':'learn';
    const test=mode==='test';
    const tasks=listFor(s,mode);
    index=index??pos[mode];
    if(!Number.isInteger(index)||!tasks[index])index=firstOpen(progress,s,mode);
    const t=tasks[index],key=topicKey(s,mode,index);
    const schema=t.schema??s.schema;
    state.id=s.id;pos.mode=mode;pos[mode]=index;
    const go=(m,i)=>show(s.id,m,i);
    activate();
    const root=$('#content');
    root.innerHTML=`<div class="study ${test?'testing':''}">
      <div class="unit-mark"><span>${escape(fullName(s))}</span><span id="unit-status"></span></div>
      <div class="study-bar">
        <div class="modes" aria-label="Режим занятия">
          <button id="learn" aria-pressed="${!test}">${icon('book')}Обучение <span id="learn-n"></span></button>
          <button id="test" aria-pressed="${test}">${icon('test')}Контроль <span id="test-n"></span></button>
        </div>
        <div class="navigate">
          <button id="prev" aria-label="Назад" ${index===0&&!test?'disabled':''}>${icon('prev')}</button>
          <button id="contents" aria-haspopup="dialog" title="Содержание">${icon('list')}${test?'Задача':'Шаг'} ${index+1} из ${tasks.length}${icon('down')}</button>
          <button id="forward" aria-label="Вперёд" ${test&&index===tasks.length-1?'disabled':''}>${icon('next')}</button>
        </div>
      </div>
      ${t.limit?`<div class="sprint-line"><strong>${test?t.group:t.group.split(' · ')[0]} · ${t.limit} мин на ${test?'задачу':'шаг'}</strong>
        <span>${test?'Реши самостоятельно. Если застрял, переходи дальше и вернись в конце.':'45 мин на практику + 20 мин на контроль. Застрял на 2 минуты? Открой подсказку. После проверки ответь вслух.'}</span></div>`:''}
      <div class="columns">${intro(s,mode,t)}${workspace(t,test,drafts[key])}</div>
    </div>`;
    const editor=$('#sql'),feedback=$('#answer-feedback'),box=$('#result-box');
    const stillHere=()=>editor.isConnected;
    const next=()=>{
      if(test&&complete(progress,s))return $('#account').click();
      if(test){
        const later=tasks.findIndex((_,i)=>i>index&&!passed(progress,s,mode,i));
        return go(mode,later===-1?firstOpen(progress,s,mode):later);
      }
      if(index+1<tasks.length)return go(mode,index+1);
      return go('test',firstOpen(progress,s,'test'));
    };
    function meter(){
      $('#learn-n').textContent=countDone(progress,s,'learn')+'/'+s.learn.length;
      $('#test-n').textContent=countDone(progress,s,'test')+'/'+s.finals.length;
      $('#unit-status').innerHTML=complete(progress,s)?tick()+'Раздел пройден':'';
    }
    function success(revisit=false){
      const ended=test&&complete(progress,s);
      const left=s.finals.length-countDone(progress,s,'test');
      const message=ended?'Все задачи контроля решены.':test?`Осталось решить ${left} из ${s.finals.length}.`:rich(t.why);
      const label=ended?'Мой прогресс':test?'Следующая задача':index+1===tasks.length?'Перейти к контролю':'Дальше';
      const oral=t.oral??(!test&&t.combine?recall[shortTitle(t)]:null);
      feedback.innerHTML=`<div class="correct">
        <strong>${icon('done')}${ended?'Раздел пройден':revisit?'Зачтено ранее':'Верно!'}</strong>
        <p>${message}</p>
        ${oral?`<div class="oral"><span>Объясни вслух</span><p>${rich(oral[0])}</p>
          <details><summary>Сверить ответ</summary><p>${rich(oral[1])}</p></details></div>`:''}
        <button class="action" id="next">${label} ${icon('nextStep')}</button></div>`;
      $('#next').onclick=next;
    }
    meter();
    if(passed(progress,s,mode,index))success(true);
    $('#learn').onclick=()=>go('learn');
    $('#test').onclick=()=>go('test');
    $('#prev').onclick=()=>index===0?go('learn',s.learn.length-1):go(mode,index-1);
    $('#forward').onclick=()=>index+1===tasks.length?go('test'):go(mode,index+1);
    $('#contents').onclick=()=>openOutline(s,mode,index,progress,go);
    if(test)$('#reread').onclick=()=>{
      const dialog=$('#outline');
      dialog.innerHTML=`<div class="outline-head"><h2 id="outline-title">${escape(t.title)}</h2>
        <form method="dialog"><button aria-label="Закрыть">${icon('close')}</button></form></div>
        <div class="outline-body"><p class="copy-task">${rich(t.prompt)}</p></div>`;
      dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
      dialog.showModal();
    };
    $('#check').onclick=()=>submit(true);
    $('#run').onclick=()=>submit(false);
    attachEditor(editor,t,key,drafts,save,submit,()=>{feedback.replaceChildren();box.replaceChildren();});
    window.scrollTo(0,0);
    root.focus({preventScroll:true});


    const query=(sql,check=false)=>run({
      schema,sql,before:t.before,
      action:check?'lesson-check':'lesson-run',task:check?t:undefined
    },stillHere);
    const errBox=(target,error)=>{
      const tip=!test?traceError(error):'';
      target.innerHTML=`<div class="feedback error">${tip?`<p>${escape(tip)}</p>`:''}${escape(error)}</div>`;
    };
    const example=$('#try-demo');
    if(example){
      const demoOut=$('#demo-out');
      example.onclick=async()=>{
        if(example.disabled)return;
        example.disabled=true;
        demoOut.textContent='Запускаю пример…';
        try{
          const {actual}=await query(t.demo);
          if(!stillHere())return;
          demoOut.innerHTML=`<p class="observation">${rich(t.observe)}</p><div class="result">${output(actual)}</div>`;
          example.innerHTML=icon('play')+'Повторить';
          example.nextElementSibling.hidden=true;
          demoOut.querySelector('p').scrollIntoView({block:'nearest'});
        }catch(e){errBox(demoOut,e.message)}
        finally{example.disabled=false;}
      };
    }
    const panel=$('#schema-panel'),select=$('#table-name'),preview=$('#preview');
    async function previewTable(){
      const name=select.value;
      if(!names[schema].includes(name))return;
      preview.textContent='Загружаю таблицу…';
      try{
        const {actual}=await query(`SELECT attname,format_type(atttypid,atttypmod) FROM pg_attribute
          WHERE attrelid='public.${name}'::regclass AND attnum>0 AND NOT attisdropped ORDER BY attnum;
          SELECT * FROM ${name} LIMIT 12;`);
        if(!stillHere()||name!==select.value)return;
        const [fields,rows]=actual.tables;
        preview.innerHTML=`<dl class="field-names">${fields.rows.map(([col,type])=>
          `<dt>${escape(col)}</dt><dd>${escape(type)}</dd>`).join('')}</dl>
          <div class="result">${output({...actual,tables:[rows]},'Пример данных')}</div>`;
      }catch(e){errBox(preview,e.message)}
    }
    select.onchange=previewTable;
    panel.ontoggle=()=>{if(panel.open&&!preview.children.length)previewTable()};
    const buttons=[$('#check'),$('#run')];
    async function submit(check){
      if(buttons[0].disabled)return;
      const sql=editor.value.trim();
      feedback.replaceChildren();box.replaceChildren();
      if(!sql||(!test&&sql.includes('___'))){
        errBox(feedback,!sql?'Сначала напиши SQL в редакторе.':'Замени каждый пропуск ___ своим кодом.');
        if(!sql)editor.focus();else focusGap(editor);
        return;
      }
      if(check){
        progress[key]??={};
        progress[key].attempted=true;
        save();
      }
      buttons.forEach(b=>b.disabled=true);
      feedback.innerHTML=`<p class="muted">${check?'Проверяю решение…':'Выполняю SQL…'}</p>`;
      try{
        const r=await query(sql,check);
        if(!stillHere()||editor.value.trim()!==sql)return;
        feedback.replaceChildren();
        box.innerHTML=`<div class="result">${output(r.actual)}</div>`;
        if(!check){
          box.scrollIntoView({block:'nearest'});
          return;
        }
        if(r.matches){
          progress[key].solved=true;
          if(test)progress[key].independent=true;
          save(true);update();meter();success();
        }else{
          const text=test?'Пока не зачтено. Решение не прошло все проверки.':mismatch(r,t,sql);
          errBox(feedback,text);
          if(!test&&r.wanted){
            box.insertAdjacentHTML('beforeend',`<details class="wanted"><summary>Сравнить с ожидаемым результатом</summary>
              <div class="result">${output(r.wanted,'Ожидаемый результат')}</div></details>`);
          }
        }
        feedback.scrollIntoView({block:'nearest'});
      }catch(e){
        if(!stillHere()||editor.value.trim()!==sql)return;
        errBox(feedback,e.message);
        feedback.scrollIntoView({block:'nearest'});
      }finally{buttons.forEach(b=>b.disabled=false);}
    }
  }
  return show;
}
