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
 const data=validate(JSON.parse(src)), root=add(el,'div','tr2'+(data.every(s=>!s.rows)?' trsummary':''));
 const top=add(root,'div','trtop');add(top,'span','','認識の変化・概要');const count=add(top,'strong');
 const stage=add(root,'div','trstage');stage.setAttribute('role','region');stage.setAttribute('aria-label','現在の思考段階');stage.tabIndex=0;
 const caption=add(stage,'div','trref'),title=add(stage,'h3'),plot=add(stage,'div','trplot'),desc=add(stage,'div'),change=add(stage,'div','trdiff');
 const ctrl=add(root,'div','trctrl'),prev=add(ctrl,'button','','戻る'),bar=add(ctrl,'input'),next=add(ctrl,'button','','進む');
 prev.type=next.type='button';Object.assign(bar,{type:'range',min:'1',max:String(data.length),step:'1',value:'1'});
 bar.setAttribute('aria-label','思考の段階');
 const history=add(stage,'details');add(history,'summary','','ここまでの認識と本文番号');const list=add(history,'ol');
 count.setAttribute('aria-live','polite');
 function draw(rows){
 plot.replaceChildren();
 if(!rows)return;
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
const statuses={active:'検討中',held:'保留',rejected:'棄却',accepted:'納得'};
function validateGrowth(a){
 if(!Array.isArray(a)||!a.length||a.length>120)throw Error('段階数は1〜120です');
 const ids=new Set();
 a.forEach((s,i)=>{
  const bad=()=>{throw Error('思考ツリー第'+(i+1)+'段階のID・接続・状態を確認してください')};
  if(!s||['title','ref','desc','change'].some(k=>typeof s[k]!=='string'||!s[k].trim())||!/^T\d{3}/.test(s.ref)||!Array.isArray(s.add)||s.add.length>4||!Array.isArray(s.update))bad();
  for(const n of s.add){
   if(!n||typeof n.id!=='string'||!/^N\d{3,4}$/.test(n.id)||ids.has(n.id)||typeof n.label!=='string'||n.label.split('/').length>2||n.label.split('/').some(l=>!l||[...l].length>12)||!Number.isInteger(n.color)||!colors[n.color]||!Array.isArray(n.parents)||new Set(n.parents).size!==n.parents.length||n.parents.some(p=>!ids.has(p)))bad();
   ids.add(n.id);
  }
  const changed=new Set();
  for(const u of s.update){
   if(!u||!ids.has(u.id)||!Object.hasOwn(statuses,u.status)||changed.has(u.id))bad();
   changed.add(u.id);
  }
  if(i===0&&!s.add.length)bad();
 });
 if(ids.size>240)throw Error('ノード数は240までです');
 return a;
}
function growthLayout(data){
 const nodes=new Map(), stages=[];let row=0;
 for(const s of data){
  const fresh=[];
  for(let i=0;i<s.add.length;){
   const first=s.add[i],second=s.add[i+1];
   // Parent references in the same step are allowed, but never share a row.
   const pair=second&&!second.parents.includes(first.id);
   const group=pair?[first,second]:[first];
   group.forEach((n,j)=>{
    const parent=nodes.get(n.parents[0]);
    const x=group.length===2?(j===0?91:249):parent?parent.x:170;
    const v={...n,x,y:10+row*88,w:group.length===2?146:(x===170?156:146)};
    nodes.set(n.id,v);fresh.push(v);
   });
   row++;i+=group.length;
  }
  stages.push({fresh,update:s.update,height:Math.max(90,row*88+3)});
 }
 return {nodes,stages};
}
function mountGrowth(src,el){
 const d=el.ownerDocument;
 function add(parent,tag,cls='',txt=''){const e=d.createElement(tag);e.className=cls;e.textContent=txt;parent.append(e);return e}
 function shape(parent,tag,attrs){const e=d.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e}
 try{
  const data=validateGrowth(JSON.parse(src)),layout=growthLayout(data);
  const root=add(el,'div','tr2 trgrowth');
  const top=add(root,'div','trtop');add(top,'span','','思考の形成過程');const count=add(top,'strong');count.setAttribute('aria-live','polite');
  const stage=add(root,'div','trgstage');
  const info=add(stage,'div','trginfo'),caption=add(info,'div','trref'),title=add(info,'h3'),desc=add(info,'div'),change=add(info,'div','trdiff');
  const plot=add(stage,'div','trgplot');plot.setAttribute('role','region');plot.setAttribute('aria-label','思考ツリー（縦にスクロールできます）');plot.tabIndex=0;
  const svg=shape(plot,'svg',{viewBox:'0 0 340 90',width:'340',height:'90',role:'img'});
  const edgeLayer=shape(svg,'g',{}),nodeLayer=shape(svg,'g',{});
  const options=add(root,'div','trgoptions'),label=add(options,'label'),follow=add(label,'input');follow.type='checkbox';follow.checked=true;add(label,'span','','変化を自動追従');
  const all=add(options,'button','','最初の枝へ');all.type='button';
  const ctrl=add(root,'div','trctrl'),prev=add(ctrl,'button','','戻る'),bar=add(ctrl,'input'),next=add(ctrl,'button','','進む');
  prev.type=next.type='button';Object.assign(bar,{type:'range',min:'1',max:String(data.length),step:'1',value:'1'});bar.setAttribute('aria-label','思考の段階');
  const reduced=()=>d.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const rendered=new Map(),edges=new Map();let current=-1;
  function scrollToNode(node,smooth=true){
   if(!node)return;
   const scale=svg.getBoundingClientRect().width/340||1;
   const target=Math.max(0,(node.y+31)*scale-plot.clientHeight*.55);
   plot.scrollTo({top:target,behavior:smooth&&!reduced()?'smooth':'instant'});
  }
  function show(index,animate=true){
   const i=Math.min(data.length-1,Math.max(0,index));if(i===current)return;
   current=i;const s=data[i];bar.value=String(i+1);count.textContent=(i+1)+' / '+data.length;prev.disabled=i===0;next.disabled=i===data.length-1;
   caption.textContent='本文 '+s.ref;title.textContent=s.title;desc.textContent=s.desc;change.textContent='変化　'+s.change;info.scrollTop=0;
   const visible=new Map(),state=new Map();
   for(let k=0;k<=i;k++){for(const n of layout.stages[k].fresh)visible.set(n.id,n);for(const u of layout.stages[k].update)state.set(u.id,u.status)}
   const recent=new Set([...layout.stages[i].fresh.map(n=>n.id),...s.update.map(u=>u.id)]);
   for(const [id,g] of rendered)if(!visible.has(id)){g.remove();rendered.delete(id)}
   const activeEdges=new Set();
   for(const n of visible.values()){
    for(const p of n.parents){
     const key=p+'>'+n.id;activeEdges.add(key);
     if(edges.has(key))continue;
     const parent=visible.get(p),dy=n.y-parent.y, color=colors[n.color];
     const x=parent.x,y=parent.y+61;
     const path=dy<=88?'M'+x+' '+y+' C'+x+' '+(y+15)+' '+n.x+' '+(n.y-15)+' '+n.x+' '+n.y:
     'M'+x+' '+y+' C'+x+' '+(y+12)+' '+(x<170?5:335)+' '+(y+12)+' '+(x<170?5:335)+' '+(y+22)+' L'+(x<170?5:335)+' '+(n.y-12)+' Q'+n.x+' '+(n.y-12)+' '+n.x+' '+n.y;
     const e=shape(edgeLayer,'path',{d:path,stroke:color,'stroke-width':1.6,'stroke-dasharray':n.color===1||n.color===2?'4 4':'none',fill:'none','data-edge':key});if(animate&&recent.has(n.id))e.classList.add('trnew');edges.set(key,e);
    }
    let g=rendered.get(n.id);
    if(!g){
     g=shape(nodeLayer,'g',{'data-node':n.id,transform:'translate('+n.x+' '+n.y+')'});
     const color=colors[n.color];shape(g,'rect',{x:-n.w/2,y:0,width:n.w,height:61,rx:9,stroke:color,fill:color,'fill-opacity':.14});
     const lines=n.label.split('/');lines.forEach((l,j)=>shape(g,'text',{x:0,y:24+(j-(lines.length-1)/2)*15,'font-size':12,fill:'currentColor','text-anchor':'middle'}).textContent=l);
     shape(g,'text',{x:0,y:51,'font-size':10,fill:'currentColor','text-anchor':'middle',class:'trstatus'});
     rendered.set(n.id,g);
     if(animate&&recent.has(n.id))g.classList.add('trnew');
    }
    g.classList.toggle('trrecent',recent.has(n.id));g.classList.toggle('trrejected',state.get(n.id)==='rejected');
    g.querySelector('.trstatus').textContent=statuses[state.get(n.id)]||'';
   }
   for(const [key,e] of edges)if(!activeEdges.has(key)){e.remove();edges.delete(key)}
   const h=layout.stages[i].height;svg.setAttribute('viewBox','0 0 340 '+h);svg.setAttribute('height',String(h));
   svg.setAttribute('aria-label',[...visible.values()].map(n=>n.label.replace('/',' ')+' '+(statuses[state.get(n.id)]||'')).join('、'));
   const focus=[...recent].map(id=>visible.get(id)).filter(Boolean).sort((a,b)=>b.y-a.y)[0];
   if(follow.checked)scrollToNode(focus,animate);
  }
  prev.onclick=()=>show(current-1);next.onclick=()=>show(current+1);
  bar.addEventListener('input',()=>show(+bar.value-1));bar.addEventListener('change',()=>show(+bar.value-1));
  all.onclick=()=>plot.scrollTo({top:0,behavior:reduced()?'instant':'smooth'});
  follow.addEventListener('change',()=>{if(follow.checked){const s=layout.stages[current];scrollToNode(layout.nodes.get(s.update[s.update.length-1]?.id)||s.fresh[s.fresh.length-1])}});
  for(const event of ['pointerdown','touchstart','touchmove','mousedown','click'])ctrl.addEventListener(event,e=>e.stopPropagation(),{passive:true});
  show(0,false);
 }catch(err){add(el,'p','trerror','Thought Replay — '+err.message)}
}

module.exports=class extends Plugin{onload(){this.registerMarkdownCodeBlockProcessor('thought-replay',mount);this.registerMarkdownCodeBlockProcessor('thought-growth',mountGrowth)}};
module.exports.validateGrowth=validateGrowth;
module.exports.growthLayout=growthLayout;
module.exports.validate=validate;
