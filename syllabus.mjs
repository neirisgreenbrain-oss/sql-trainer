import {lab26} from './lab26.mjs';
import {lab27} from './lab27.mjs';
import {rgz} from './rgz.mjs';
import {final26,final27,finalRgz,defensePeriod} from './defense.mjs';
import {basics,baseTests,joins,joinTests,totals,totalTests,sets,setTests,changes,changeTests,windows,windowTests} from './basics.mjs';
import {cinema,cinemaTests} from './cinema.mjs';

function section(id,short,title,learn,finals,schema='airline'){
  return {id,short,title,learn,finals,schema};
}
// The photographed question and lab 2.7 № 5 ask for the same report under two names.
const procedures=final27.map(t=>t.id!=='fn_get_flights_in_period'?t:{
  ...t,source:'ЛР 2.7 · № 5 и задание с фото',alternative:defensePeriod,
  prompt:t.prompt.replace('fn_get_flights_in_period на SQL.', 'на SQL. Используй имя fn_get_flights_in_period из лабораторной или fn_exam_flights_between с фото. Достаточно одного варианта.')
});
export const sections=[
 section('lab-26','ЛР 2.6','Представления и PL/pgSQL',lab26,final26),
 section('lab-27','ЛР 2.7','Функции и процедуры',lab27,procedures),
 section('express-rgz','РГЗ','Нотариальная контора',rgz,finalRgz,'notary'),
 section('start','','Первые запросы',basics,baseTests),
 section('totals','','Группы и расчёты',totals,totalTests),
 section('joins','','Связи и подзапросы',joins,joinTests),
 section('sets','','Множества и CTE',sets,setTests),
 section('changes','','Изменение данных',changes,changeTests),
 section('windows','','Оконные функции',windows,windowTests),
 section('cinema','Билеты','Кинотеатр',cinema,cinemaTests,'cinema')
];
// Express keeps its own drafts and marks. Reuse the tested SQL and grading rules.
const sprint=[];
function block(unit,minutes,steps){
  const source=sections[unit];
  for(const [number,limit,question,reply] of steps){
    const lesson=source.learn[number-1];
    sprint.push({...lesson,schema:source.schema,group:source.short+' · '+minutes+' мин',limit,oral:[question,reply]});
  }
}
block(0,14,[
  [7,3,'Что хранит обычное представление?','Определение запроса. При чтении VIEW запрос выполняется по текущим данным.'],
  [14,4,'Зачем в этом блоке INTO и %TYPE?','INTO кладёт результат в переменную. %TYPE берёт тип указанного столбца. DO запускает блок один раз, RAISE NOTICE печатает сообщение.'],
  [20,3,'Сколько веток IF может сработать?','Только первая истинная. Если таких нет, выполнится ELSE, если он задан.'],
  [29,4,'Что находится в r на каждом проходе?','Одна очередная строка запроса. r.price — цена из этой строки.']
]);
block(1,21,[
  [4,2,'Как вызвать функцию?','В выражении SELECT с аргументами в скобках. RETURNS задаёт тип результата.'],
  [19,4,'Почему здесь SELECT * FROM?','Функция возвращает набор строк. RETURNS TABLE задаёт имена, типы и порядок столбцов, а $1 означает первый аргумент.'],
  [20,3,'Почему нельзя ограничиться <= последняя дата?','Дата без времени означает полночь. Беру строго меньше начала следующих суток, чтобы включить весь вечер.'],
  [21,3,'Когда подставляется DEFAULT?','Когда аргумент пропущен. При именованном вызове имя параметра стоит слева от =>.'],
  [22,6,'Как перенести этот отчёт на вылеты?','Сначала напиши SELECT из flight с JOIN route по route_id. Фильтруй scheduled_departure. Затем оберни в функцию и согласуй столбцы с RETURNS TABLE.'],
  [25,3,'Чем вызывают процедуру и что такое OUT?','Процедуру вызывают командой CALL. OUT — выходной параметр, через него процедура передаёт результат.']
]);
block(2,10,[
  [5,3,'Как связать платёж с действием?','В notarial_act ключ act_id определяет действие. В payment поле act_id ссылается на него. Сумма сборов — federal_fee + regional_fee.'],
  [6,4,'Почему пропадут неоплаченные действия при INNER JOIN?','У них нет пары в payment. LEFT JOIN сохраняет действие слева, а справа будут NULL. Проверяем payment_id IS NULL.'],
  [12,3,'Чем WHERE отличается от HAVING?','WHERE фильтрует действия до группировки, HAVING отбирает группы после подсчёта.']
]);
const trial=[[0,0,5],[1,5,10],[2,0,5]].map(([unit,index,limit])=>{
  const source=sections[unit];
  return {...source.finals[index],schema:source.schema,limit,group:source.short};
});
sections.push(section('express','Экспресс','Защита за 65 минут',sprint,trial));
export const sectionById=id=>sections.find(s=>s.id===id);
export const topicKey=(s,mode,index)=> mode==='test'?'final:'+s.id+':'+s.finals[index].id:'lesson:'+s.id+':'+index;
export const passed=(progress,s,mode,i)=>{
  const item=progress[topicKey(s,mode,i)];
  return mode==='test'?item?.independent===true:item?.solved===true;
};
export function countDone(progress,s,mode){
  return (mode==='test'?s.finals:s.learn).filter((_,i)=>passed(progress,s,mode,i)).length;
}
export function firstOpen(progress,s,mode){
  return Math.max(0,(mode==='test'?s.finals:s.learn).findIndex((_,i)=>!passed(progress,s,mode,i)));
}
export const complete=(progress,s)=>s.finals.length>0&&countDone(progress,s,'test')===s.finals.length;
export const names={
  airline:['ticket','passenger','flight','route','booking','history','airplane','seat','boarding','airport','city','country'],
  notary:['notarial_act','notary','payment','act_type','act_party','client','estate_case','employee','document','contract','appointment'],
  cinema:['film','director','purchase','viewing']
};
export const labels={
  ticket:'Билеты',passenger:'Пассажиры',flight:'Вылеты',route:'Маршруты',booking:'Брони',history:'Статусы',airplane:'Самолёты',seat:'Места',boarding:'Талоны',airport:'Аэропорты',city:'Города',country:'Страны',
  notarial_act:'Действия',notary:'Нотариусы',payment:'Оплаты',act_type:'Виды действий',act_party:'Участники',client:'Клиенты',estate_case:'Дела',employee:'Сотрудники',document:'Документы',contract:'Договоры',appointment:'Приёмы',
  film:'Фильмы',director:'Режиссёры',purchase:'Покупки',viewing:'Просмотры'
};
