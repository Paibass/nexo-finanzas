import { $, uid, esc, fmt, r, today, pretty, sum } from '../core/utils.js';
import { S, save } from '../core/store.js';
import { acc, liquid, currency, currencies, balance, cardRows } from '../domain/accounts.js';
import { firstDue } from '../domain/schedule.js';
import { purchase, replaceMovement, payCard } from '../domain/transactions.js';
import { opt } from './components.js';
import { render } from './render.js';
let mode='', editing='', chosen='', original;
const form=$('form'), fields=$('fields');
const field=(name,label,type='text',value='',attrs='')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
const select=(name,label,items,v)=>`<label>${label}<select name="${name}">${opt(items,v)}</select></label>`;
const moneyField=(v='',label='Importe')=>field('amount',label,'number',v,'required min="0.01" step="0.01" inputmode="decimal"');
const dateField=(v=today,max='')=>field('date','Fecha','date',v,`required ${max?'max="'+max+'"':''}`);
const typeField=v=>select('type','Tipo',[['out','Gasto'],['in','Ingreso']],v);
const currencyField=v=>select('currency','Moneda',[['ARS','ARS · Pesos argentinos'],['USD','USD · Dólares']],v||'ARS');
const noncard=a=>a.type!=='card';
const accounts=(test=()=>true)=>S.accounts.filter(test).map(a=>[a.id,a.name+(a.type==='card'?' · Crédito':'')]);
const catsField=()=>'<div class="muted">Categoría</div><div id="catGrid" class="category-grid"></div>';
const desc=v=>field('name','Descripción','text',v||'','required maxlength="100"');
const details=x=>field('note','Comentario','text',x?.note||'')+field('tags','Etiquetas (separadas por coma)','text',x?.tags||'');
function refreshCats(){if(!$('catGrid'))return;const type=form.elements.type?.value||'out',cats=S.cats.filter(c=>c.type===type);if(!cats.some(c=>c.id===chosen))chosen='';$('catGrid').innerHTML=cats.map(c=>`<button type="button" data-choose="${esc(c.id)}" class="${c.id===chosen?'selected':''}"><b style="background:${esc(c.color)}">${esc(c.icon)}</b>${esc(c.name)}</button>`).join('')||'<small>Creá una categoría en Ajustes.</small>';}
function enable(id,yes){let box=$(id);if(!box)return;box.hidden=!yes;box.querySelectorAll('input,select').forEach(e=>e.disabled=!yes);}
function refreshAccounts(){let f=form.elements;if(!f.account||!['entry','edit','repeat'].includes(mode))return;let old=f.account.value;f.account.innerHTML=opt([['','Seleccioná una cuenta'],...accounts(a=>f.type.value==='out'||noncard(a))],old);}
function paymentInfo(){let f=form.elements, [id,end,cur]=editing.split('|'), old=mode==='editpay'?original:null;return {id:old?.cardId||id,cur:old?currency(old):f.currency.value,end:old?'2099-12-31':end||'2099-12-31',exact:!!end&&!old,source:f.account.value,date:f.date.value,oldId:old?.id};}
function dynamic(e){let f=form.elements;
 if(['entry','edit','repeat'].includes(mode)){
  if(e?.target.name==='type'){refreshAccounts();refreshCats();}
  let card=acc(f.account.value)?.type==='card'&&f.type.value==='out';
  enable('regularFields',f.type.value==='in');enable('creditFields',card&&mode!=='repeat');
  if($('repeatCardNote'))$('repeatCardNote').hidden=!card;
  if(card&&mode!=='repeat'){
   if(e&&['account','date'].includes(e.target.name)&&f.date.value)f.dueDate.value=firstDue(f.date.value,acc(f.account.value));
   if(!f.dueDate.value)f.dueDate.value=firstDue(f.date.value||today,acc(f.account.value));
   const t=f.interest.value,cost=Number(f.amount.value),n=Number(f.count.value)||1,v=Number(f.extra.value),total=t==='none'?cost:t==='percent'?cost*(1+v/100):v;
   enable('interestFields',t!=='none');f.extra.closest('label').firstChild.textContent=t==='total'?'Monto final financiado':'Recargo total (%)';
   $('preview').innerHTML=`<small>Total financiado</small><div class="metric">${fmt(total||0,f.currency.value)}</div><small>${n} cuota(s) de aprox. ${fmt(total/n||0,f.currency.value)} · Interés: ${fmt(total-cost||0,f.currency.value)}</small>`;
  }
 }
 if(mode==='account'){const card=f.type.value==='card';enable('cardFields',card);enable('noncardFields',!card);}
 if(['paycard','editpay'].includes(mode)){const p=paymentInfo(), rows=cardRows(p.id,p.cur,p.end).filter(x=>!p.exact||x.date===p.end),amount=original?.cardPay?original.amount:sum(rows.map(x=>x.amount));$('payPreview').innerHTML=`<small>${esc(acc(p.id)?.name||'Tarjeta')} · ${p.exact?pretty(p.end):'Deuda total registrada'}</small><div class="metric">${fmt(amount,p.cur)}</div><small>Saldo de origen: ${fmt(balance(acc(p.source),p.cur),p.cur)}</small>`;}
}
export function open(m,id=''){
 if(m==='purchase')m='entry';
 if(m==='edit'){const x=S.moves.find(x=>x.id===id);if(x?.cardPay)m='editpay';else if(x?.type==='transfer')m='transfer';}
 mode=m;editing=id;chosen='';original=S.moves.find(x=>x.id===id)||S.plans.find(x=>x.id===id);let x=original,a=acc(id),c=S.cats.find(x=>x.id===id),title='',html='';
 $('error').textContent='';$('submit').textContent='Guardar';
 if(['entry','edit','repeat','transfer','paycard'].includes(m)&&!S.accounts.length){alert('Primero creá una cuenta.');return open('account');}
 if(m==='entry'||m==='edit'){
  if(x?.kind==='purchase'&&S.done.some(k=>k.startsWith(id+':'))){alert('Esta compra ya tiene pagos registrados. Anulá esos pagos antes de editarla.');return;}
  title=x?'Editar movimiento':'Nuevo movimiento';chosen=x?.cat||'';const purchased=x?.kind==='purchase';const date=x?.purchaseDate||x?.date||today;
  html=typeField(x?.type||'out')+`<div class="grid money-input">${moneyField(purchased?x.cash??x.amount:x?.amount)}${currencyField(currency(x))}</div>`+select('account','Cuenta',[['','Seleccioná una cuenta'],...accounts(a=>x?.type!=='in'||noncard(a))],x?.account||'')+catsField()+dateField(date,today)+desc(x?.name)+`<div id="regularFields"><label class="inline-check"><input type="checkbox" name="regular" ${x?.regular?'checked':''}>Ingreso habitual para la proyección</label></div><div id="creditFields" class="panel credit-fields"><h2>Financiación</h2>${field('count','Cantidad de cuotas','number',purchased?x.count:1,'required min="1" max="60" step="1"')}${select('interest','Interés',[['none','Sin interés'],['percent','Con interés · recargo total %'],['total','Con interés · monto final']],purchased?x.interest:'none')}<div id="interestFields">${field('extra','Recargo total (%)','number',purchased?(x.interest==='percent'?(x.amount/(x.cash||x.amount)-1)*100:x.amount):0,'min="0" step="any" required')}</div>${field('dueDate','Primer vencimiento','date',purchased?x.date:'','required')}<div id="preview"></div></div>`+details(x);
 }else if(m==='account'){
  title=a?'Editar cuenta':'Nueva cuenta';html=desc(a?.name)+select('type','Tipo',[['bank','Banco'],['cash','Efectivo'],['wallet','Billetera virtual'],['fund','Fondo reservado'],['card','Tarjeta de crédito']],a?.type||'bank')+`<div id="noncardFields">${currencyField(currency(a))}${field('initial','Saldo inicial','number',a?.initial||0,'step=".01" required')}<small>Podés registrar movimientos en ambas monedas. El saldo inicial corresponde a la moneda elegida.</small></div><div id="cardFields">${field('last','Últimos 4 dígitos (opcional)','text',a?.last||'','maxlength="4" pattern="[0-9]{4}"')}${field('limit','Límite de compra ARS','number',a?.limit||0,'min="0" step=".01" required')}${field('close','Día de cierre','number',a?.close||25,'min="1" max="31" required')}${field('due','Día de vencimiento','number',a?.due||5,'min="1" max="31" required')}<small>No ingreses números completos ni códigos de seguridad.</small></div>`;
 }else if(m==='category'){
  title=c?'Editar categoría':'Nueva categoría';html=typeField(c?.type||'out')+desc(c?.name)+field('icon','Emoji o símbolo','text',c?.icon||'⭐','required maxlength="12"')+field('color','Color','color',c?.color||'#78ba70');
 }else if(m==='repeat'){
  title='Programar movimiento';html=typeField('out')+desc('')+`<div class="grid money-input">${moneyField()}${currencyField()}</div>`+select('account','Cuenta o tarjeta',[['','Seleccioná una cuenta'],...accounts()],'')+catsField()+dateField()+select('freq','Frecuencia',[['monthly','Mensual'],['weekly','Semanal'],['yearly','Anual'],['once','Una vez']],'monthly')+'<small id="repeatCardNote">Al confirmar cada cargo, se agregará a la deuda de la tarjeta con su vencimiento, sin descontar efectivo.</small>';
 }else if(m==='transfer'){
  title=x?'Editar transferencia':'Transferencia';if(accounts(noncard).length<2){alert('Necesitás dos cuentas.');return open('account');}html=select('account','Desde',accounts(noncard),x?.account)+select('to','Hacia',accounts(noncard),x?.to)+`<div class="grid money-input">${moneyField(x?.amount)}${currencyField(currency(x))}</div>`+dateField(x?.date||today,today)+desc(x?.name||'Transferencia');
 }else if(m==='paycard'||m==='editpay'){
  if(m==='editpay'&&!x.cardId){let key=x.keys?.[0]?.split(':')[0];let p=S.plans.find(p=>p.id===key);if(!p){alert('No se pudo identificar la tarjeta de este pago anterior.');return;}original={...x,cardId:p.account};}
  if(!accounts(liquid).length){alert('Primero creá una cuenta líquida.');return open('account');}
  const [cid,end,cur]=id.split('|'),cardId=m==='editpay'?original.cardId:cid;
  title=m==='editpay'?'Editar pago de tarjeta':end?'Pagar resumen':'Pagar tarjeta';
  const available=currencies.filter(c=>cardRows(cardId,c).length);const chosenCur=m==='editpay'?currency(x):cur||available[0]||'ARS';
  html=`<div id="payPreview" class="panel"></div>`+select('currency','Moneda', (m==='editpay'||end?[chosenCur]:currencies).map(c=>[c,c]),chosenCur)+select('account','Pagar desde',accounts(liquid),x?.account)+dateField(x?.date||today,today)+`<p class="note">${end?'Cancela este resumen.':m==='editpay'?'Se conserva el importe y las cuotas canceladas.':'Cancela toda la deuda registrada en la moneda elegida, incluidas cuotas futuras. Usalo solo si el banco confirmó la cancelación total.'} No realiza pagos bancarios reales.</p>`; $('submit').textContent=m==='editpay'?'Guardar':'Registrar pago';
 }else return;
 $('modalTitle').textContent=title;fields.innerHTML=html;refreshCats();form.oninput=dynamic;dynamic();$('modal').showModal();$('modal').scrollTop=0;
}
function fail(msg){$('error').textContent=msg;}
form.onsubmit=e=>{e.preventDefault();let f=Object.fromEntries(new FormData(form)),a=acc(f.account),amount=r(Number(f.amount)),name=(f.name||'').trim();try{
 if(['entry','edit','repeat','transfer'].includes(mode)&&(!a||!name||!Number.isFinite(amount)||amount<=0))throw Error('Verificá cuenta, importe y descripción.');
 if(['entry','edit','repeat'].includes(mode)&&!chosen)throw Error('Elegí una categoría.');
 if(['entry','edit'].includes(mode)){
  if(f.type==='in'&&a.type==='card')throw Error('Elegí una cuenta que no sea tarjeta.');
  const x={id:editing||uid(),type:f.type,name,amount,currency:f.currency,account:f.account,cat:chosen,date:f.date,regular:f.type==='in'&&!!f.regular,note:f.note,tags:f.tags,...(original?.planKey?{planKey:original.planKey}:{})};
  replaceMovement(x.id,a.type==='card'?purchase(x,f):x,a.type==='card');
 }else if(mode==='repeat'){
  if(f.type==='in'&&a.type==='card')throw Error('Elegí una cuenta que no sea tarjeta.');S.plans.push({id:uid(),kind:'repeat',type:f.type,name,amount,currency:f.currency,account:f.account,cat:chosen,date:f.date,freq:f.freq});
 }else if(mode==='transfer'){
  if(f.account===f.to||!acc(f.to)||!noncard(a)||!noncard(acc(f.to)))throw Error('Elegí dos cuentas diferentes.');
  const x={id:editing||uid(),type:'transfer',name,amount,currency:f.currency,account:f.account,to:f.to,date:f.date};replaceMovement(x.id,x);
 }else if(mode==='account'){
  if(!name)throw Error('Ingresá un nombre.');const old=acc(editing),used=S.moves.some(x=>x.account===editing||x.to===editing||x.cardId===editing)||S.plans.some(x=>x.account===editing);
  if(old&&used&&old.type!==f.type)throw Error('No se puede cambiar el tipo de una cuenta con movimientos.');
  const x={id:editing||uid(),name,type:f.type,initial:f.type==='card'?0:Number(f.initial),currency:f.currency||'ARS',last:f.last,limit:Number(f.limit)||0,close:Number(f.close)||25,due:Number(f.due)||5};if(old)S.accounts=S.accounts.map(y=>y.id===editing?x:y);else S.accounts.push(x);
 }else if(mode==='category'){
  if(!name||!f.icon.trim())throw Error('Ingresá nombre e ícono.');const old=S.cats.find(c=>c.id===editing);if(old&&old.type!==f.type&&(S.moves.some(x=>x.cat===editing)||S.plans.some(x=>x.cat===editing)))throw Error('La categoría tiene movimientos asociados.');const x={id:editing||uid(),type:f.type,name,icon:f.icon,color:f.color};if(old)S.cats=S.cats.map(y=>y.id===editing?x:y);else S.cats.push(x);
 }else if(['paycard','editpay'].includes(mode)){
  if(mode==='paycard'&&!confirm('¿Registrar este pago en Nexo? Verificá que el banco haya aplicado el importe.'))return;payCard(paymentInfo());
 }
 save();$('modal').close();render();
 }catch(err){fail(err.message||'No se pudo guardar.');}};
export function chooseCategory(id){chosen=id;refreshCats();}
