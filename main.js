import {ribbon} from './ribbon.js'
// Clock, day tabs and the active stop run everywhere. The 3D stage loads only when WebGL is available.
const $=(s,r=document)=>[...r.querySelectorAll(s)]
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t
const box=el=>({el,d:el.dataset,t:+el.dataset.t,top:0,h:0})
const secs=$('main>section').map(el=>({...box(el),t2:+(el.dataset.t2||el.dataset.t),ol:el.querySelector('.line'),rows:$('.line>li',el).map(box),marks:$('.rows [data-img]',el).map(box),peek:el.querySelector('.peek'),cv:el.querySelector('.peek canvas'),imgs:$('.peek img',el),mark:null,row:null}))
const clockEl=document.getElementById('clock'),partEl=document.getElementById('part'),nowEl=document.getElementById('now'),tabs=$('.bar nav a'),strips=$('.strip')
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,stacked=matchMedia('(max-width:899px) and (orientation:portrait)')
let vh=innerHeight,shown='',now='',line=0,anchors=[]
function measure(){vh=innerHeight;line=vh*(stacked.matches?.42:.36);const y=scrollY,m=b=>{const r=b.el.getBoundingClientRect();b.top=r.top+y;b.h=r.height};anchors=[]
  const add=(p,t)=>anchors.push([Math.max(p,anchors.length?anchors[anchors.length-1][0]+1:p),t])
  for(const s of secs){m(s);s.rows.forEach(m);s.marks.forEach(m)
    if(s.rows.length)add(s.top-vh*.35,s.t);if(s.rows.length)for(const r of s.rows){add(r.top-line,r.t);add(r.top-line+r.h*.6,r.t)}
    else{add(s.top-vh*.2,s.t);add(Math.max(s.top,s.top+s.h-vh),s.t2)}}}
const part=m=>m<300?'đêm':m<660?'sáng':m<780?'trưa':m<1080?'chiều':m<1320?'tối':'đêm'
function minuteAt(y){let i=0;while(i<anchors.length&&anchors[i][0]<=y)i++;if(!i)return anchors[0][1];if(i===anchors.length)return anchors[i-1][1];const a=anchors[i-1],b=anchors[i];return lerp(a[1],b[1],(y-a[0])/(b[0]-a[0]))}
function ui(y){
  const m=minuteAt(y),h=((Math.round(m)%1440)+1440)%1440,txt=String(h/60|0).padStart(2,'0')+':'+String(h%60).padStart(2,'0')
  if(txt!==shown){clockEl.textContent=shown=txt;partEl.textContent=part(h)}
  let cur=secs[0];for(const s of secs)if(y+vh*.5>=s.top)cur=s
  for(const a of tabs){const id=cur.el.id,on=a.dataset.d?a.dataset.d===cur.d.day&&!['top','lich-trinh','chuan-bi'].includes(id):a.hash==='#'+id;if(on)a.style.setProperty('--p',clamp((y-cur.top+vh*.5)/cur.h).toFixed(3));if(on!==a.classList.contains('on')){a.classList.toggle('on',on);on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')}}
  for(const s of secs){if(s.top>y+vh*1.2||s.top+s.h<y-vh*.2)continue
    if(s.rows.length){let r=s.rows[0],k=null;for(const x of s.rows)if(x.top<=y+line)r=x;for(const x of s.marks)if(x.top<=y+line)k=x;if(!k&&s.marks[0].el===s.rows[0].el)k=s.marks[0]
      if(r!==s.row){s.row?.el.classList.remove('on');r.el.classList.add('on');s.row=r;for(const x of s.rows)x.el.classList.toggle('past',x.top<=r.top)}
      if(!calm){const a=s.rows[0].top,b=s.rows[s.rows.length-1];s.ol.style.setProperty('--f',clamp((y+line-a)/(b.top+b.h-a)).toFixed(4))}
      if(k!==s.mark){s.mark=k;const n=(k||s.marks[0]).d.img;for(const g of s.imgs)g.classList.toggle('on',g.dataset.n===n)}}
    if(!calm&&s.el.classList.contains('wall')){const p=clamp((y+vh-s.top)/(s.h+vh));for(const st of strips){const over=st.scrollWidth-innerWidth*1.2,k=st.dataset.dir>0?p:1-p;st.style.transform=`translateX(${(-over*k).toFixed(1)}px)`}}}
  const t=(cur.row?.el||cur.el).querySelector(cur.row?'h3':'h1,h2,h3'),n=t?.getAttribute('aria-label')||t?.innerText.replace(/\s+/g,' ')||'';if(n!==now)nowEl.textContent=now=n
  return m}
const again=()=>{measure();ui(scrollY)}
again();addEventListener('resize',again);addEventListener('load',again);document.fonts?.ready.then(again)
new ResizeObserver(measure).observe(document.querySelector('main'))
const plain=()=>addEventListener('scroll',()=>ui(scrollY),{passive:true})
if(document.documentElement.classList.contains('gl'))import('./stage.js').then(m=>m.start({secs,ui,view:()=>vh})).catch(e=>{console.error(e);document.documentElement.classList.remove('gl');measure();plain()})
else plain()
// one how-to video at a time
const vids=$('.how video');for(const v of vids)v.addEventListener('play',()=>vids.forEach(o=>o!==v&&o.pause()))
// title: the ribbon flutters and the BKSTAR face looks at the pointer
if(!calm){const ra=$('.ra'),rb=$('.rb'),face=document.querySelector('.face'),hero=document.getElementById('top');let px=0,py=0,x=0,y=0
  addEventListener('pointermove',e=>{const r=face.getBoundingClientRect();px=clamp((e.clientX-r.left-r.width/2)/innerWidth*2,-1,1);py=clamp((e.clientY-r.top-r.height/2)/innerHeight*2,-1,1)},{passive:true})
  const tick=now=>{requestAnimationFrame(tick);if(document.hidden||scrollY>hero.offsetHeight)return
    const t=now/1000,[a,b]=ribbon(t);for(const p of ra)p.setAttribute('d',a);for(const p of rb)p.setAttribute('d',b)
    x+=(px-x)*.1;y+=(py-y)*.1;const s=face.style;s.setProperty('--ry',(x*26+Math.sin(t*.8)*5).toFixed(2)+'deg');s.setProperty('--rx',(-y*20).toFixed(2)+'deg');s.setProperty('--ex',(x*.07).toFixed(3)+'em');s.setProperty('--ey',(y*.07).toFixed(3)+'em')}
  requestAnimationFrame(tick)}
