const {Plugin}=require('obsidian');
const colors=['#739ed6','#d09d51','#aa8bd7','#4dbb91','#919ba8'];
function validate(a){
 if(!Array.isArray(a)||!a.length||a.length>120)throw Error('段階数は1〜120です');
 a.forEach((s,i)=>{
 const bad=()=>{throw Error('第'+(i+1)+'段階の本文参照・文字数・接続先を確認してください')};
 if(!s||['title','desc','change','ref'].some(k=>typeof s[k]!=='string'||!s[k].trim())||!/^T\d{3}/.test(s.ref))bad();
 if(s.rows===undefined)return;
 if(!Array.isArray(s.rows)||!s.rows.length||s.rows.length>9)bad();
 s.rows.forEach((r,j)=>{
 if(!Array.isArray(r)||![1,2].includes(r.length))bad();
 for(const n of r){
 if(!Array.isArray(n)||n.length!==3)bad();
 const [label,c,p]=n;
 if(typeof label!=='string'||label.split('/').length>2||label.split('/').some(l=>!l||[...l].length>(r.length===1?25:12))||!Number.isInteger(c)||!colors[c]||!Array.isArray(p)||p.some(x=>!j||!Number.isInteger(x)||!s.rows[j-1][x]))bad();
 }
 });
 });
 return a;
}
function mount(src,el){
 const d=el.ownerDocument;
 function add(parent,tag,cls='',txt=''){
 const e=d.createElement(tag);e.className=cls;e.textContent=txt;parent.append(e);return e;
 }
 try{
 const data=validate(JSON.parse(src)), root=add(el,'div','tr2');
 const top=add(root,'div','trtop');add(top,'span','','認識の変化をたどる');const count=add(top,'strong');
 const stage=add(root,'div','trstage');stage.setAttribute('role','region');stage.setAttribute('aria-label','現在の思考段階');stage.tabIndex=0;
 const caption=add(stage,'div','trref'),title=add(stage,'h3'),plot=add(stage,'div','trplot'),desc=add(stage,'div'),change=add(stage,'div','trdiff');
 const ctrl=add(root,'div','trctrl'),prev=add(ctrl,'button','','戻る'),bar=add(ctrl,'input'),next=add(ctrl,'button','','進む');
 prev.type=next.type='button';Object.assign(bar,{type:'range',min:'1',max:String(data.length),step:'1',value:'1'});
 bar.setAttribute('aria-label','思考の段階');
 const history=add(root,'details');add(history,'summary','','ここまでの認識と本文番号');const list=add(history,'ol');
 count.setAttribute('aria-live','polite');
 function draw(rows){
 plot.replaceChildren();
 if(!rows){plot.textContent='旧形式のため図は本文を参照';return}
 function shape(parent,tag,attrs){
 const e=d.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e;
 }
 const svg=shape(plot,'svg',{viewBox:'0 0 340 '+(rows.length*75+8),width:'100%',role:'img','aria-label':rows.map(r=>r.map(n=>n[0]).join('、')).join('。')});
 rows.forEach((r,i)=>r.forEach(([label,k,links],j)=>{
 const w=340/r.length,x=(j+.5)*w,y=i*75+6,color=colors[k];
 for(const p of links){
 const start=340*(p+.5)/rows[i-1].length;
 shape(svg,'path',{d:'M'+start+' '+(y-27)+' C'+start+' '+(y-11)+' '+x+' '+(y-17)+' '+x+' '+y,stroke:color,'stroke-width':1.7,'stroke-dasharray':k===1||k===2?'4 4':'none',fill:'none'});
 }
 shape(svg,'rect',{x:x-w/2+6,y,width:w-12,height:48,rx:8,stroke:color,fill:color,'fill-opacity':.15});
 const lines=label.split('/');
 lines.forEach((l,z)=>shape(svg,'text',{x,y:y+29+(z-(lines.length-1)/2)*17,'font-size':12,fill:'currentColor','text-anchor':'middle'}).textContent=l);
 }));
 }
 let current=0;
 function show(n){
 const i=Math.min(data.length,Math.max(1,n)),s=data[i-1];
 if(i===current)return;
 current=i;
 bar.value=String(i);count.textContent=i+' / '+data.length;prev.disabled=i===1;next.disabled=i===data.length;
 title.textContent=s.title;caption.textContent='本文 '+s.ref;desc.textContent=s.desc;change.textContent='変化　'+s.change;
 list.replaceChildren();for(const a of data.slice(0,i))add(list,'li','',a.ref+'　'+a.title);
 draw(s.rows);
 stage.scrollTop=0;
 }
 prev.onclick=()=>show(+bar.value-1);next.onclick=()=>show(+bar.value+1);
 for(const event of ['input','change'])bar.addEventListener(event,()=>show(+bar.value));
 for(const event of ['pointerdown','touchstart','touchmove','mousedown','click'])ctrl.addEventListener(event,e=>e.stopPropagation(),{passive:true});
 show(1);
 }catch(err){add(el,'p','trerror','Thought Replay — '+err.message)}
}
module.exports=class extends Plugin{onload(){this.registerMarkdownCodeBlockProcessor('thought-replay',mount)}};
module.exports.validate=validate;
