(function(){
'use strict';
var $=function(id){return document.getElementById(id)},f=$('f');
var DEF=[{n:'Example A (powder)',t:'powder',p:'40',g:'100',c:'',m:'',i:'20'},{n:'Example B (capsules)',t:'caps',p:'30',g:'',c:'60',m:'500',i:'30'},{n:'Example C (powder)',t:'powder',p:'',g:'',c:'',m:'',i:''}];
var q=new URLSearchParams(location.search);
function card(k,d){
  return '<fieldset class="bmx-card bmx-field" data-k="'+k+'"><legend class="bmx-label">Product '+(k+1)+'</legend>'+
  '<label class="bmx-num"><span>Name</span><span class="bmx-inp"><input type="text" maxlength="40" data-f="n" value="'+d.n.replace(/"/g,'&quot;')+'"></span></label>'+
  '<div class="bmx-segs" role="radiogroup" aria-label="Form" style="margin:10px 0">'+
  '<label class="bmx-seg"><input type="radio" name="t'+k+'" value="powder"'+(d.t==='powder'?' checked':'')+'><span>Powder</span></label>'+
  '<label class="bmx-seg"><input type="radio" name="t'+k+'" value="caps"'+(d.t==='caps'?' checked':'')+'><span>Capsules</span></label></div>'+
  '<div class="bmx-nums">'+
  '<label class="bmx-num"><span>Price</span><span class="bmx-inp"><b aria-hidden="true">$</b><input type="number" inputmode="decimal" min="0" step="any" data-f="p" value="'+d.p+'"></span></label>'+
  '<label class="bmx-num" data-show="powder"><span>Net weight</span><span class="bmx-inp"><input type="number" inputmode="decimal" min="0" step="any" data-f="g" value="'+d.g+'"><i>g</i></span></label>'+
  '<label class="bmx-num" data-show="caps"><span>Capsules</span><span class="bmx-inp"><input type="number" inputmode="numeric" min="0" step="1" data-f="c" value="'+d.c+'"></span></label>'+
  '<label class="bmx-num" data-show="caps"><span>Per capsule</span><span class="bmx-inp"><input type="number" inputmode="decimal" min="0" step="any" data-f="m" value="'+d.m+'"><i>mg</i></span></label>'+
  '<label class="bmx-num"><span>IgG on label (optional)</span><span class="bmx-inp"><input type="number" inputmode="decimal" min="0" max="100" step="any" data-f="i" value="'+d.i+'"><i>%</i></span></label>'+
  '</div></fieldset>';
}
var data=DEF.map(function(d,k){var s=q.get('p'+k);if(s){try{var o=JSON.parse(s);return Object.assign({},d,o)}catch(e){}}return d});
if(q.has('daily'))f.elements.daily.value=q.get('daily');
$('prods').innerHTML=data.map(function(d,k){return card(k,d)}).join('');
var money=function(n,d){return '$'+n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})};
var fmt=function(n,d){return n.toLocaleString('en-US',{maximumFractionDigits:d})};
function read(){
  return Array.prototype.map.call(document.querySelectorAll('[data-k]'),function(el){
    var k=el.getAttribute('data-k'),o={t:el.querySelector('input[name=t'+k+']:checked').value};
    el.querySelectorAll('[data-f]').forEach(function(i){o[i.getAttribute('data-f')]=i.value.trim()});
    el.querySelectorAll('[data-show]').forEach(function(l){l.hidden=l.getAttribute('data-show')!==o.t});
    return o;
  });
}
var touched=false;
function calc(){
  var daily=Number(f.elements.daily.value)||0,ps=read(),rows=[];
  ps.forEach(function(o){
    var price=Number(o.p),grams=o.t==='powder'?Number(o.g):Number(o.c)*Number(o.m)/1000,igg=o.i===''?null:Number(o.i);
    if(!(price>0)||!(grams>0)){rows.push({n:o.n||'Unnamed',ok:false});return}
    var r={n:o.n||'Unnamed',ok:true,grams:grams,ppg:price/grams,day:daily>0?price/grams*daily:null,last:daily>0?grams/daily:null};
    if(igg!=null&&igg>0&&igg<=100){r.ig=grams*igg/100;r.ppi=price/r.ig;r.igday=daily*igg/100}
    rows.push(r);
  });
  var ok=rows.filter(function(r){return r.ok});
  var minI=Math.min.apply(null,ok.filter(function(r){return r.ppi}).map(function(r){return r.ppi}));
  var minG=Math.min.apply(null,ok.map(function(r){return r.ppg}));
  var line=function(lbl,fn){return '<tr><th scope="row">'+lbl+'</th>'+rows.map(function(r){return '<td>'+(r.ok?fn(r):'—')+'</td>'}).join('')+'</tr>'};
  var esc=function(s){return s.replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var h='<thead><tr><th scope="col">Per product</th>'+rows.map(function(r){return '<th scope="col">'+esc(r.n)+'</th>'}).join('')+'</tr></thead><tbody>'+
    line('Colostrum in container',function(r){return fmt(r.grams,1)+' g'})+
    line('Price per gram of colostrum',function(r){return money(r.ppg,3)+(r.ppg===minG&&ok.length>1?' <strong>(lowest)</strong>':'')})+
    line('IgG in container',function(r){return r.ig?fmt(r.ig,1)+' g':'not given'})+
    line('Price per gram of IgG',function(r){return r.ppi?money(r.ppi,2)+(r.ppi===minI&&ok.filter(function(x){return x.ppi}).length>1?' <strong>(lowest)</strong>':''):'—'})+
    line('IgG in your daily amount',function(r){return r.igday!=null?fmt(r.igday*1000,0)+' mg':'—'})+
    line('Cost per day',function(r){return r.day!=null?money(r.day,2):'—'})+
    line('Cost per 30 days',function(r){return r.day!=null?money(r.day*30,2):'—'})+
    line('Days one container lasts',function(r){return r.last!=null?fmt(Math.floor(r.last),0):'—'})+'</tbody>';
  $('tbl').innerHTML=h;
  $('pick').textContent=ok.length<2?'Fill in price and size for at least two products to compare them.':'"Lowest" only means lowest among the products you entered. It says nothing about quality.';
  $('live').textContent=ok.length+' products compared.';
  if(!touched)return;
  var p=new URLSearchParams();p.set('daily',f.elements.daily.value);ps.forEach(function(o,k){p.set('p'+k,JSON.stringify(o))});
  history.replaceState(null,'',location.pathname+'?'+p.toString());
}
var go=function(){touched=true;calc()};f.addEventListener('input',go);f.addEventListener('change',go);calc();
})();
