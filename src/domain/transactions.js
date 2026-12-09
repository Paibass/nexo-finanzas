import { S } from '../core/store.js';
import { uid, r, sum, today, dt } from '../core/utils.js';
import { acc, liquid, currency, cardRows, balance } from './accounts.js';
import { firstDue } from './schedule.js';
export function purchase(data, options={}) {
 const a=acc(data.account), n=Number(options.count||1), cost=data.amount, interest=options.interest||'none';
 const total=r(interest==='none'?cost:interest==='percent'?cost*(1+Number(options.extra)/100):Number(options.extra));
 const due=options.dueDate||firstDue(data.date,a);
 if(a?.type!=='card'||data.type!=='out'||!Number.isInteger(n)||n<1||n>60||!Number.isFinite(total)||total<cost||Math.round(total*100)<n||due<data.date) throw Error('Revisá cuotas, interés y primer vencimiento.');
 return {...data,kind:'purchase',amount:total,cash:cost,count:n,interest,date:due,dueDay:dt(due).getDate(),purchaseDate:data.date};
}
export function replaceMovement(id,data,isPurchase=false) {
 const old=S.plans.find(p=>p.id===id&&p.kind==='purchase');
 if(old&&S.done.some(k=>k.startsWith(id+':'))) throw Error('Esta compra ya tiene pagos registrados. Anulá esos pagos antes de editarla.');
 S.moves=S.moves.filter(x=>x.id!==id); S.plans=S.plans.filter(x=>x.id!==id);
 (isPurchase?S.plans:S.moves).push(data);
}
export function registerOccurrence(x,date=today) {
 if(S.done.includes(x.key)) throw Error('Ya registrado.');
 const data={id:uid(),name:x.name,type:x.type,amount:x.amount,currency:currency(x),account:x.account,cat:x.cat,date,planKey:x.key,regular:x.type==='in'};
 if(acc(x.account)?.type==='card') S.plans.push(purchase(data)); else S.moves.push(data);
 S.done.push(x.key);
}
export function payCard({id,cur='ARS',end='2099-12-31',exact=false,source,date=today,oldId}) {
 if(!liquid(acc(source)||{})||acc(id)?.type!=='card') throw Error('Elegí una cuenta líquida y una tarjeta.');
 const old=oldId&&S.moves.find(x=>x.id===oldId&&x.cardPay);
 let rows=cardRows(id,cur,end).filter(x=>!exact||x.date===end);
 if(old) { if(currency(old)!==cur) throw Error('No se puede cambiar la moneda de un pago.'); }
 const amount=old?old.amount:sum(rows.map(x=>x.amount));
 if(amount<=0) throw Error('No hay deuda pendiente en esa moneda.');
 const available=balance(acc(source),cur)+(old?.account===source?old.amount:0);
 if(available<amount) throw Error('Saldo insuficiente en la cuenta de origen para esta moneda.');
 const keys=old?old.keys:rows.map(x=>x.key);
 if(!old) S.done.push(...keys);
 const data={id:oldId||uid(),type:'out',name:acc(id).name,amount,currency:cur,account:source,date,cardPay:true,cardId:id,keys};
 S.moves=S.moves.filter(x=>x.id!==data.id);S.moves.push(data);return data;
}
