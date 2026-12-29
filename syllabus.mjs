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
