// The bow tie's ribbon. Units: 100 = 1em of the title. Used by build.mjs (still picture) and main.js (gentle flutter).
const A=[[-150,92],[-90,30],[-20,52],[50,28],[134,50],[200,26],[248,48],[320,24],[378,46],[440,30],[474,62],[448,100],[400,118],[372,150],[330,190],[279,199]]
const B=[[279,199],[236,204],[196,172],[144,126],[96,146],[48,120],[0,150],[-46,128],[-100,160],[-150,140]]
const wave=(P,t)=>P.map(([x,y],i)=>{const k=P===A?Math.min(1,(P.length-1-i)/4):Math.min(1,i/4);return[x,y+Math.sin(t*1.5+x*.019)*5*k]})
const curve=P=>P.slice(0,-1).reduce((d,p,i)=>{const a=P[i-1]||p,q=P[i+1],b=P[i+2]||q,f=n=>n.toFixed(1);return d+`C${f(p[0]+(q[0]-a[0])/6)} ${f(p[1]+(q[1]-a[1])/6)} ${f(q[0]-(b[0]-p[0])/6)} ${f(q[1]-(b[1]-p[1])/6)} ${f(q[0])} ${f(q[1])}`},`M${P[0][0]} ${P[0][1].toFixed(1)}`)
export const ribbon=t=>[curve(wave(A,t)),curve(wave(B,t))]
