const $ = s=>document.querySelector(s);
const apiBase = location.hostname==='neirisgreenbrain-oss.github.io'
  ? 'https://cm.153-80-40-82.sslip.io:2083/sql-trainer/api/' : '/api/';
const sessionKey='sql.session.v3', migrated='sql.imported.v3';
let token=sessionStorage.getItem(sessionKey), revision, uid, pending, writing, timer, baseline;
async function api(action,body={}) {
  const response=await fetch(apiBase+action,{method:'POST',headers:{'Content-Type':'application/json',
    ...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
  if(response.status===413) throw Error('Черновики слишком большие. Сократи SQL.');
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw Error(data.error||'Сервер недоступен. Повтори попытку.');
  return data;
}
function read(key) {
  try {return JSON.parse(localStorage.getItem(key)) || {}} catch {return {}}
}
export function merge(a,b,base={}) {
  const progress={...a.progress}, drafts={...a.drafts};
  for(const [id,item] of Object.entries(b.progress||{})) {
    const prev=progress[id];
    progress[id]={attempted:prev?.attempted||item.attempted,solved:prev?.solved||item.solved,
      independent:prev?.independent||item.independent};
  }
  for(const [id,sql] of Object.entries(b.drafts||{}))
    if(sql!==base.drafts?.[id] || !(id in drafts)) drafts[id]=sql;
  const best=Math.max(a.quizBest??-1,b.quizBest??-1);
  const state={...a,...b,progress,drafts,quizBest:best<0?null:best};
  if(JSON.stringify(b.quizAnswers)===JSON.stringify(base.quizAnswers) && a.quizAnswers){
    state.quizAnswers=a.quizAnswers; state.quizSubmitted=a.quizSubmitted;
  }
  return state;
}
const localKey=()=> 'sql.pending.'+uid;
async function drain() {
  while(pending) {
    const snapshot=pending;
    const r=await api('save',{revision,state:snapshot});
    revision=r.revision;
    if(r.conflict) {
      baseline=merge(r.state,pending,baseline);
      pending=baseline;
      continue;
    }
    baseline=snapshot;
    if(snapshot===pending) {
      pending=null;
      if(localStorage.getItem(localKey())===JSON.stringify(snapshot)) localStorage.removeItem(localKey());
    }
  }
  $('#sync').textContent='Сохранено';
}
function flush(){
  clearTimeout(timer);
  if(!writing) writing=drain().catch(e=>{
    $('#sync').textContent='Повторить сохранение';
    $('#sync').title=e.message;
  }).finally(()=>{writing=null});
  return writing;
}
export function persist(state,immediate=false) {
  const next=merge(baseline,structuredClone(state),baseline);
  pending=next;
  try {localStorage.setItem(localKey(),JSON.stringify(next))} catch {}
  $('#sync').textContent='Сохраняю…';
  clearTimeout(timer);
  if(immediate) flush(); else timer=setTimeout(flush,450);
}
export async function connect(){
  const old=read('sql-course-v2');
  const legacy=!localStorage.getItem(migrated)&&Object.keys(old).length>0;
  $('#legacy').hidden=!legacy;
  $('#legacy-count').textContent=Object.values(old.progress||{}).filter(x=>x.solved).length;
  let user;
  if(token) try {user=await api('me')} catch {token=null}
  if(!user) {
    $('#gate').hidden=false;
    const form=$('#auth');
    let register=legacy;
    function mode(){
      $('#login').setAttribute('aria-pressed',!register);
      $('#register').setAttribute('aria-pressed',register);
      $('#password').autocomplete=register?'new-password':'current-password';
      $('#submit').textContent=register?'Создать кабинет':'Войти';
      $('#problem').textContent='';
    }
    $('#login').onclick=()=>{register=false;mode()};
    $('#register').onclick=()=>{register=true;mode()};
    mode();
    user=await new Promise(resolve=>{
      form.onsubmit=async e=>{
        e.preventDefault();
        $('#submit').disabled=true;
        $('#problem').textContent='Подключаюсь…';
        try{
          const data=await api(register?'register':'login',{name:$('#nickname').value,password:$('#password').value});
          $('#password').value='';
          resolve(data);
        } catch(e){$('#problem').textContent=e.message}
        finally{$('#submit').disabled=false}
      };
    });
  }
  ({token,revision,uid}=user);
  sessionStorage.setItem(sessionKey,token);
  baseline=user.state;
  const cached=read(localKey());
  let state=merge(baseline,cached);
  if(legacy && $('#import').checked && !$('#gate').hidden){
    state=merge(old,state);
    if (!Object.keys(user.state).length) {
      state.chapterNo=12; state.taskNo=0; state.currentView='course';
    }
    persist(state,true);
    await flush();
    if(!pending) localStorage.setItem(migrated,String(uid));
  }
  $('#gate').remove();
  $('#workspace').hidden=false;
  $('#account').textContent=user.name;
  $('#sync').onclick=flush;
  window.addEventListener('online',flush);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending) flush()});
  $('#logout').onclick=async()=>{
    await flush();
    if(pending&&!confirm('Есть несохранённые изменения. Они останутся в этом браузере до следующего входа. Выйти?')) return;
    try{await api('logout')}catch{}
    sessionStorage.removeItem(sessionKey);
    location.reload();
  };
  return state;
}
