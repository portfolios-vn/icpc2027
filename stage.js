import * as THREE from './vendor/three.module.min.js'
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,ss=t=>t*t*(3-2*t)
const NOISE=`float h1(float n){return fract(sin(n)*43758.5453);}float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`
const VERT=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`
export function start({secs,ui,view}){
const canvas=document.getElementById('stage'),labels=[...document.querySelectorAll('#labels span')]
const small=Math.min(innerWidth,innerHeight)<700
const R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
R.outputColorSpace=THREE.LinearSRGBColorSpace // photos are shown exactly as stored
let W=0,H=0,dpr=Math.min(devicePixelRatio||1,small?1.6:1.5)
const rt=[0,1].map(()=>new THREE.WebGLRenderTarget(4,4,{samples:small?0:4}))
const quadCam=new THREE.Camera(),geo=new THREE.PlaneGeometry(2,2)
const quad=(frag,uniforms)=>{const m=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:`precision highp float;varying vec2 u;${NOISE}${frag}`,uniforms,depthTest:false,depthWrite:false});const s=new THREE.Scene();s.add(new THREE.Mesh(geo,m));s.children[0].frustumCulled=false;return{s,u:uniforms}}
// ---------- textures ----------
const TL=new THREE.TextureLoader(),tex={}
const load=src=>tex[src]??=(()=>{const o={ok:false,t:null,a:1.6};o.p=TL.loadAsync(src).then(t=>{t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;o.t=t;o.a=t.image.width/t.image.height;o.ok=true;R.initTexture(t)}).catch(()=>{setTimeout(()=>{delete tex[src]},2500)});return o})()
const pic=n=>({c:load(`img/${small?'m/':''}${n}.jpg`),d:load(`dep/${n}.jpg`)})
const vids={},video=n=>vids[n]??=(()=>{const v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.preload='auto';v.src=`img/${n}.mp4`;const t=new THREE.VideoTexture(v);t.generateMipmaps=false;return{v,t}})()
// ---------- photo layer: depth parallax ----------
const photo=quad(`uniform sampler2D c,d;uniform vec2 res;uniform float a,fx,fy,lift,z,on,tall,topf,ts,side;uniform vec2 mv;
void main(){float sa=res.x/res.y;vec2 k=sa>a?vec2(1.,a/sa):vec2(sa/a,1.);vec2 q=(u-.5)*k/z;float lim=.5-.5*k.x/z;q.x+=.5+clamp(fx-.5,-lim,lim);float ly=.5-.5*k.y/z;q.y+=.5+clamp(fy-.5,-ly,ly)-lift;if(topf>0.){float w=min(.5,.5*sa/(a*ts)/z);q.x=.5+clamp(fx-.5,-(.5-w),.5-w)+(u.x-.5)*2.*w;q.y=1.-(1.-u.y-topf)/ts/z;}
q.x+=side*.2;float sx=side<0.?1.-u.x:u.x;vec2 o=vec2(0.);for(int i=0;i<5;i++){float dd=texture2D(d,clamp(q+o,0.,1.)).r;o=mix(o,mv*(dd-.45),.7);}
vec3 col=texture2D(c,clamp(q+o,.001,.999)).rgb;
if(lift+topf>0.)col=mix(vec3(.961,.976,.992),col,smoothstep(0.,.16,q.y));
col=mix(col,vec3(.961,.976,.992),abs(side)*smoothstep(.5,.76,sx));gl_FragColor=vec4(mix(vec3(.961,.976,.992),col,on),1.);}`,{c:{value:null},d:{value:null},res:{value:new THREE.Vector2()},a:{value:1},fx:{value:.5},fy:{value:.5},lift:{value:0},topf:{value:0},side:{value:0},ts:{value:1},z:{value:1.06},on:{value:0},tall:{value:0},mv:{value:new THREE.Vector2()}})
// ---------- sky layer: the light of the real hour ----------
const sky=quad(`uniform vec3 top,low,rid;uniform float sa,sunx,suny,nightk,p,T;
float ridge(float x,float s,float f,float am){return am*(fbm(vec2(x*f+s,s))*1.25+.32*vn(vec2(x*f*4.+s,2.)));}
void main(){vec2 q=vec2((u.x-.5)*sa,u.y);vec3 c=mix(low,top,pow(smoothstep(.12,1.,u.y),.72));
vec2 sp=vec2((sunx-.5)*sa,suny);float r=length(q-sp);vec3 sc=mix(vec3(1.,.86,.6),vec3(.86,.9,1.),nightk);
c+=sc*(.55*exp(-r*5.5)*(1.-nightk*.65)+smoothstep(.046,.043,r)*.85);
vec2 g=floor(vec2(q.x,q.y)*95.);float st=step(.986,h2(g));vec2 gf=fract(q*95.)-.5;c+=nightk*st*smoothstep(.22,.0,length(gf))*smoothstep(.45,.8,u.y)*(.55+.45*sin(T*1.6+h2(g+3.)*40.));
for(int i=0;i<4;i++){float f=float(i);float sh=p*(.05+.09*f);float y=ridge(q.x+sh,3.7+f*5.3,1.1+f*.35,.30-.035*f)+.24-.085*f;
 if(i==1){float tx=.29*sa-sh;float b=ridge(tx+sh,9.,1.45,.265)+.155;float dx=abs(q.x-tx),hy=u.y-b;
  float w=hy<.06?.0052:hy<.085?.0155-.2*abs(hy-.072):hy<.1?.0065:hy<.19?.0022*(1.-(hy-.1)/.1):0.;if(hy>-.03&&hy<.19&&dx<w)y=1.;}
 float e=smoothstep(0.,.0022,y-u.y);vec3 rc=mix(mix(low,rid,.38+.2*f),rid,f/3.4);rc=mix(rc,low,.42*smoothstep(y-.16,y-.34,u.y)*(1.-f*.2));
 if(i>1){vec2 lg=floor(vec2(q.x+sh,u.y)*vec2(120.,150.));vec2 lf=fract(vec2(q.x+sh,u.y)*vec2(120.,150.))-.5;rc+=nightk*vec3(1.,.72,.36)*step(.9-.05*f,h2(lg+f))*smoothstep(.3,.05,length(lf))*smoothstep(y-.012,y-.05,u.y);}
 c=mix(c,rc,e);}
gl_FragColor=vec4(c,1.);}`,{top:{value:new THREE.Color()},low:{value:new THREE.Color()},rid:{value:new THREE.Color()},sa:{value:1},sunx:{value:.5},suny:{value:.5},nightk:{value:1},p:{value:0},T:{value:0}})
const K=[[0,'#b6c8e8','#e6e9f6','#94abd2',0],[6.6,'#bcd2ef','#ffe2cf','#a3b8da',0],[9.2,'#a6d0f3','#eef7fd','#92b8dc',0],[12.5,'#9accf4','#eaf5fd','#8cb5dc',0],[15.5,'#a8cff0','#fdf1de','#98b8da',0],[17.3,'#b6c2ea','#ffd4b0','#a7a6d2',0],[18.5,'#b2b8e2','#fad2c6','#9ea1cd',0],[20.5,'#b1c0e4','#e1e4f3','#92a5cd',0],[24,'#b6c8e8','#e6e9f6','#94abd2',0]].map(k=>[k[0],...k.slice(1,4).map(c=>new THREE.Color().setStyle(c,THREE.LinearSRGBColorSpace)),k[4]])
// ---------- earth layer ----------
const earth=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.01,20)
const ll=(la,lo,r=1)=>{const p=(lo+180)*Math.PI/180,t=(90-la)*Math.PI/180;return new THREE.Vector3(-Math.cos(p)*Math.sin(t)*r,Math.cos(t)*r,Math.sin(p)*Math.sin(t)*r)}
const eu={m:{value:null},on:{value:0},dawn:{value:0},dim:{value:0}}
const eVert=`varying vec2 u;varying vec3 n;varying vec3 v;void main(){u=uv;n=normalize(position);v=normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const eFrag=`varying vec2 u;varying vec3 n;varying vec3 v;uniform sampler2D m;uniform float on,dawn;void main(){vec3 c=pow(texture2D(m,u).rgb,vec3(.62));c=mix(c,vec3(.74,.88,.98),.42);float f=1.-max(dot(n,v),0.);c=mix(c,vec3(.93,.97,1.),pow(f,2.2)*.85);c+=dawn*vec3(.07,.02,-.03);gl_FragColor=vec4(mix(vec3(.78,.88,.96),c,on),1.);}`
const mkE=(g,mat)=>{const e=new THREE.Mesh(g,mat);earth.add(e);return e}
const wm={m:{value:null},on:eu.on,dawn:eu.dawn}
mkE(new THREE.SphereGeometry(1,96,64),new THREE.ShaderMaterial({vertexShader:eVert,fragmentShader:eFrag,uniforms:wm}))
const D2R=Math.PI/180;mkE(new THREE.SphereGeometry(1.0006,96,96,270*D2R,60*D2R,40*D2R,55*D2R),new THREE.ShaderMaterial({vertexShader:eVert,fragmentShader:eFrag,uniforms:eu}))
mkE(new THREE.SphereGeometry(1.055,96,64),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,uniforms:{dawn:eu.dawn},vertexShader:eVert,fragmentShader:`varying vec3 n;varying vec3 v;uniform float dawn;void main(){float f=max(dot(-n,v),0.);gl_FragColor=vec4(vec3(1.),clamp(pow(f*2.3,2.4),0.,1.)*.8);}`}))
earth.background=new THREE.Color().setStyle('#cfe3f5',THREE.LinearSRGBColorSpace)
const HAN=[21.22,105.8],SGN=[10.82,106.65],ICN=[37.46,126.44]
const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})()
const glow=(col,s)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:0xffffff,depthWrite:false,transparent:true}));m.scale.setScalar(s);earth.add(m);return m}
const planeShape=(()=>{const s=new THREE.Shape(),p=[[0,1],[.1,.72],[.1,.28],[.92,-.18],[.92,-.36],[.1,-.12],[.07,-.62],[.36,-.84],[.36,-.98],[0,-.88]];s.moveTo(...p[0]);p.slice(1).forEach(q=>s.lineTo(...q));p.slice(1,-1).reverse().forEach(q=>s.lineTo(-q[0],q[1]));return new THREE.ShapeGeometry(s)})()
const flights=[[HAN,0xf07800,.075],[SGN,0x0f314c,.12]].map(([o,col,alt])=>{
  const a=ll(...o),b=ll(...ICN),w=a.angleTo(b),pts=[];for(let i=0;i<=120;i++){const t=i/120;pts.push(a.clone().multiplyScalar(Math.sin((1-t)*w)/Math.sin(w)).add(b.clone().multiplyScalar(Math.sin(t*w)/Math.sin(w))).multiplyScalar(1.003+alt*Math.sin(Math.PI*t)))}
  const curve=new THREE.CatmullRomCurve3(pts),U={f:{value:0},dir:{value:1},c:{value:new THREE.Color().setHex(col,THREE.LinearSRGBColorSpace)}}
  const line=new THREE.Mesh(new THREE.TubeGeometry(curve,160,.0026,6),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,vertexShader:`varying float x;void main(){x=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying float x;uniform float f,dir;uniform vec3 c;void main(){float b=dir>0.?f-x:x-f;float k=b>0.?1.:.55*step(.5,fract(x*46.));gl_FragColor=vec4(c,k);}`}));earth.add(line)
  const craft=new THREE.Mesh(planeShape,new THREE.MeshBasicMaterial({color:new THREE.Color().setHex(col,THREE.LinearSRGBColorSpace),side:THREE.DoubleSide}));earth.add(craft);const g=glow(col,.035);glow(col,.032).position.copy(ll(...o,1.004))
  return{curve,U,craft,g}})
const icn=glow(0xffffff,.045);icn.position.copy(ll(...ICN,1.004))
const spots=[ll(...HAN,1.006),ll(...SGN,1.006),ll(...ICN,1.006)]
let CAMK=[];function camKeys(){const tall=W<H // latitude, longitude, distance, look-at latitude/longitude, vertical shift
  CAMK=tall?[[8,113,2.35,19,115,-.16],[8,114,2.35,22,117,-.2],[12,116,2.15,25,117,-.215]]:[[4,114,1.75,25,113,.03,.25],[6,115,1.72,25,113,.02,.2],[19,120,1.5,30,117,.03,.2]]}
const holdOf=(s,y)=>clamp((y-s.top+view()*.3)/Math.max(1,s.h-view()*.7))
function setEarth(sec,hold,T){const [f0,f1]=sec.d.f.split(',').map(Number),[c0,c1]=sec.d.cam.split(',').map(Number),f=lerp(f0,f1,hold),e=lerp(c0,c1,ss(hold))
  const k=e<.2?[CAMK[0],CAMK[1],e/.2]:[CAMK[1],CAMK[2],(e-.2)/.8],m=k[0].map((v,i)=>lerp(v,k[1][i]??0,k[2]))
  cam.position.copy(ll(m[0],m[1]+Math.sin(T*.12)*.8,m[2]));cam.up.set(0,1,0);cam.lookAt(ll(m[3],m[4],.97));cam.setViewOffset(W,H,-(m[6]||0)*(sec.side??1)*W,-m[5]*H,W,H);cam.updateMatrixWorld()
  eu.dawn.value+=((+(sec.d.dawn||0))*ss(hold)-eu.dawn.value)*.2
  const back=!!sec.d.dawn;for(const F of flights){const t=clamp(f,.002,.998);F.U.f.value=t;F.U.dir.value=back?-1:1;const pos=F.curve.getPointAt(t),tan=F.curve.getTangentAt(t).multiplyScalar(back?-1:1),up=pos.clone().normalize(),side=new THREE.Vector3().crossVectors(tan,up).normalize()
    F.craft.position.copy(pos).addScaledVector(up,.004);F.craft.matrixAutoUpdate=true;F.craft.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side,tan,new THREE.Vector3().crossVectors(side,tan)));const s=cam.position.distanceTo(pos)*(W<H?.034:.027);F.craft.scale.setScalar(s);F.g.position.copy(pos)}
  return sec.d.dim?+sec.d.dim:0}
function placeLabels(on,sy){const v=new THREE.Vector3();labels.forEach((l,i)=>{v.copy(spots[i]);const face=v.clone().normalize().dot(cam.position.clone().sub(v).normalize());v.project(cam);const x=(v.x*.5+.5)*W,y=(-v.y*.5+.5)*H;l.style.opacity=on&&face>.08&&y>70&&y<sy?1:0;l.style.transform=`translate(${x+13}px,${y+5}px)`})}
// ---------- final picture: snowy wipe between layers, snow on top ----------
const comp=quad(`uniform sampler2D A,B;uniform float t,sa,T,snow,vel,dimA,dimB;
float flakes(vec2 q,float s,float sp,float w){q.y+=T*sp;q.x+=sin(T*.35+s)*.12+T*w;vec2 g=q*s,i=floor(g),f=fract(g)-.5;float r=h2(i+s);vec2 o=(vec2(h2(i+2.3),h2(i+5.7))-.5)*.62;vec2 d=f-o;d.y/=1.+vel*2.2;return step(.52,r)*smoothstep(.055+.07*r,.0,length(d))*(.5+.5*r);}
void main(){vec3 a=mix(texture2D(A,u).rgb,vec3(.961,.976,.992),dimA),c=a;if(t>0.){float n=fbm(vec2(u.x*sa,u.y)*vec2(2.6,3.4)+3.);float e=t*1.36-.18-(u.y+(n-.5)*.34);vec3 b=mix(texture2D(B,u).rgb,vec3(.961,.976,.992),dimB);c=mix(a,b,smoothstep(-.02,.035,e));c+=vec3(.92,.95,1.)*.34*exp(-abs(e)*34.)*step(.02,t)*step(t,.98);}
vec2 q=vec2(u.x*sa,u.y);float s=flakes(q,7.,.10,.012)*.95+flakes(q+.37,12.,.075,-.01)*.65+flakes(q+.71,20.,.05,.006)*.42;c+=s*snow;
gl_FragColor=vec4(c,1.);}`,{A:{value:rt[0].texture},B:{value:rt[1].texture},t:{value:0},sa:{value:1},T:{value:0},snow:{value:.8},vel:{value:0},dimA:{value:0},dimB:{value:0}})
// ---------- draw: one scene at a time, a timed snowy wipe whenever the scene changes ----------
const stacked=matchMedia('(max-width:899px) and (orientation:portrait)')
const scenes=new Map(),skyScene={key:'sky',kind:'sky'},marks=[]
for(const s of secs)for(const m of s.marks){const it={key:s.d.day+m.d.img,kind:'photo',m,d:m.d,name:m.d.img,side:s.d.side||1,vid:!!m.d.video,on:0};scenes.set(m,it);marks.push(it)}
const earthSecs=secs.filter(s=>s.d.layer==='earth')
function sceneAt(y){const mid=y+view()*.5;let c=secs[0];for(const s of secs)if(s.top<=mid)c=s
  if(c.d.layer==='earth')return{key:c.d.dawn?'home':'out',kind:'earth',s:c};if(c.d.layer==='day'&&c.mark)return scenes.get(c.mark);return skyScene}
let mx=0,my=0,cx=0,cy=0,vel=0,ly=scrollY,minute=0,snowNow=0,prev=null,cur=null,t=1
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5}},{passive:true})
function drawLayer(it,target,T,y){let dim=0
  if(it.kind==='photo'){const tx=pic(it.name),U=photo.u,ok=tx.c.ok&&tx.d.ok,m=it.m,p=clamp((y+view()-m.top)/(m.h+view()));it.on=clamp(it.on+(ok?.07:0));if(ok){U.c.value=tx.c.t;U.d.value=tx.d.t;U.a.value=tx.c.a;if(it.vid){const v=video(it.name);if(v.v.paused&&!document.hidden)v.v.play().catch(()=>{});if(v.v.readyState>1&&v.v.currentTime>0)U.c.value=v.t}}
    const [x0,x1]=it.d.fx.split(',').map(Number),st=stacked.matches,a=tx.c.ok?tx.c.a:1.5,bar=innerWidth<900?60:76;U.on.value=ok?it.on:0;U.tall.value=st?1:0;U.side.value=st?0:+it.side;U.fx.value=st?lerp(x0,x1,ss(p)):.5;U.fy.value=+(it.d.fy||.5);U.z.value=1.05+.06*p+.012*Math.sin(T*.2)
    U.lift.value=st?0:+(it.d.lift||0)*(W/H>2?.25:1);U.topf.value=st||(it.d.top&&a>W/H)?bar/H:0;U.ts.value=st?Math.max((view()*.44-bar-54)/H,W/H/a):W/H/a
    if(it.vid)U.mv.value.set(0,0);else U.mv.value.set(-cx*.03+Math.sin(T*.4)*.009,(p-.5)*-.05+cy*.02);R.setRenderTarget(target);R.render(photo.s,quadCam)}
  else if(it.kind==='earth'){dim=drawEarth(it,T,y);R.setRenderTarget(target);R.render(earth,cam)}
  else{const h=((minute%1440)+1440)%1440/60,U=sky.u;let i=K.findIndex(k=>k[0]>=h);i=Math.max(1,i);const a=K[i-1],b=K[i],k=(h-a[0])/(b[0]-a[0]);U.top.value.lerpColors(a[1],b[1],k);U.low.value.lerpColors(a[2],b[2],k);U.rid.value.lerpColors(a[3],b[3],k);U.nightk.value=lerp(a[4],b[4],k)
    const day=h>7.3&&h<18.1,g=day?(h-7.3)/10.8:((h+24-18.1)%24)/13.2;U.sunx.value=.08+.84*g;U.suny.value=.3+.52*Math.sin(Math.PI*g);U.p.value=(y/view())*.12;U.T.value=T;U.sa.value=W/H;R.setRenderTarget(target);R.render(sky.s,quadCam)}
  return dim}
const mixSec={d:{}}
function drawEarth(it,T,y){ // sections of one flight blend into each other
  const g=earthSecs.filter(s=>!!s.d.dawn===(it.key==='home'));let i=0;g.forEach((s,k)=>{if(s.top<=y+1)i=k});const A=g[i],B=g[i+1],u=B?clamp((y+view()-B.top)/view()):0
  const val=s=>{const h=holdOf(s,y),a=s.d.f.split(',').map(Number),c=s.d.cam.split(',').map(Number);return[lerp(a[0],a[1],h),lerp(c[0],c[1],ss(h)),+(s.d.dim||0),+(s.d.side||1)]};const a=val(A),b=B?val(B):a,k=ss(u),f=lerp(a[0],b[0],k),c=lerp(a[1],b[1],k)
  mixSec.d.f=`${f},${f}`;mixSec.d.cam=`${c},${c}`;mixSec.d.dawn=A.d.dawn||'';mixSec.side=lerp(a[3],b[3],k);setEarth(mixSec,A.d.dawn?holdOf(A,y):0,T);return lerp(a[2],b[2],k)}
function resize(){W=canvas.clientWidth;H=canvas.clientHeight;R.setPixelRatio(dpr);R.setSize(W,H,false);const w=Math.round(W*dpr),h=Math.round(H*dpr);rt.forEach(r=>r.setSize(w,h));cam.aspect=W/H;cam.fov=W<H?44:38;cam.updateProjectionMatrix();photo.u.res.value.set(W,H);comp.u.sa.value=W/H;camKeys()}
resize();let rw=innerWidth;addEventListener('resize',()=>{if(innerWidth!==rw||!small){rw=innerWidth;resize()}})
addEventListener('orientationchange',()=>setTimeout(resize,250))
const need=(src,u)=>{const o=load(src);o.p.then(()=>{if(o.ok)u.m.value=o.t;else setTimeout(()=>need(src,u),3000)})};need('earth/world-day.jpg',wm);need('earth/asia-day.jpg',eu)
let slow=0,frames=0,last=performance.now()
let lost=false;canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;document.documentElement.classList.remove('gl')}) // 3D died: plain photos take over
canvas.addEventListener('webglcontextrestored',()=>{try{if(sessionStorage.getItem('gl2'))return;sessionStorage.setItem('gl2','1')}catch(e){return}location.reload()}) // one try only
// fetch the rest quietly so later scenes open at once
setTimeout(async()=>{for(const it of marks)for(const s of [`img/${small?'m/':''}${it.name}.jpg`,`dep/${it.name}.jpg`,...(it.vid?[`img/${it.name}.mp4`]:[])])await fetch(s).then(r=>r.blob()).catch(()=>{})},2500)
function frame(now){requestAnimationFrame(frame);if(document.hidden)return;if(lost){ui(scrollY);return}
  const dt=now-last;last=now;if(++frames>40&&dt<200){slow=slow*.95+(dt>42?.05:0);if(slow>.6&&dpr>.8){dpr=Math.max(.75,dpr*.8);slow=0;frames=0;resize()}} // weaker phones: fewer pixels, same page
  draw(now/1000,scrollY)}
let lastT=0
function draw(T,y){const dt=Math.min(.1,Math.max(0,T-lastT));lastT=T;vel+=(clamp(Math.abs(y-ly)/60)-vel)*.12;ly=y;cx+=(mx-cx)*.05;cy+=(my-cy)*.05;minute=ui(y)
  if(eu.m.value&&eu.on.value<1)eu.on.value=Math.min(1,eu.on.value+.03)
  const now=sceneAt(y);if(!cur)cur=now;else if(now.key!==cur.key){if(t>=.5||!prev)prev=cur;cur=now;t=0}else cur=now
  t=Math.min(1,t+dt/.85);if(t>=1)prev=null
  let n=marks.findIndex(k=>k.m.top>y);if(n<0)n=marks.length
  marks.forEach((it,k)=>{if(k>=n-2&&k<=n+2){pic(it.name);if(it.vid&&y>view()*.5)video(it.name)}
    else if(Math.abs(k-n)>7&&it.on&&it!==cur&&it!==prev){it.on=0;for(const s of [`img/${small?'m/':''}${it.name}.jpg`,`dep/${it.name}.jpg`])if(tex[s]?.ok){tex[s].t.dispose();delete tex[s]}} // keep memory low on phones
    if(it.vid&&it!==cur&&it!==prev&&vids[it.name]&&!vids[it.name].v.paused)vids[it.name].v.pause()})
  const C=comp.u;if(prev){C.dimA.value=drawLayer(prev,rt[0],T,y);C.dimB.value=drawLayer(cur,rt[1],T,y);C.t.value=Math.max(.001,ss(t))}else{C.dimA.value=drawLayer(cur,rt[0],T,y);C.t.value=0}
  const nt=W<H&&cur.kind==='earth'&&(cur.s.el.querySelector('.ntext')||cur.s.el.querySelector('.herotext'));placeLabels(cur.kind==='earth'&&!prev&&C.dimA.value<.3,nt?nt.getBoundingClientRect().top-24:H*.96)
  const sn=x=>x.kind==='earth'||x.d?.in?0:x.kind==='photo'?.6:.8;snowNow+=(sn(cur)-snowNow)*.06;C.snow.value=snowNow;C.T.value=T%1000;C.vel.value=vel;R.setRenderTarget(null);R.render(comp.s,quadCam)
  // phones: the pinned photo strip is a window onto the same picture
  if(stacked.matches)for(const s of secs)if(s.peek){const r=s.peek.getBoundingClientRect();if(r.bottom<0||r.top>H)continue;const c=s.cv,w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(c.width!==w||c.height!==h){c.width=w;c.height=h}s.cx??=c.getContext('2d');s.cx.clearRect(0,0,w,h);s.cx.drawImage(canvas,0,-Math.round(r.top*dpr))}}
window.__stage={draw}
requestAnimationFrame(frame)}
