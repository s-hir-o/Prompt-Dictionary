/* Live demonstrations. Each lab: controls, then draw(g) where g has the canvas, size, values and time. */
const GROUPS=['Interpolation','Procedural generation','Optimisation'];
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const C={ink:'#f4eff1',mute:'#b8adb2',line:'#463d43',y:'#ecc97a',t:'#8ed2df',r:'#f0828b',b:'#aaa6dc',g:'#9ed0a4'};
let FAMILY='system-ui,sans-serif';const useFont=f=>{FAMILY=f};

/* interpolation maths */
const EASE={
'Linear':t=>t,'Smoothstep':t=>t*t*(3-2*t),'Smootherstep':t=>t*t*t*(t*(6*t-15)+10),
'Ease-out cubic':t=>1-(1-t)**3,'Ease-in cubic':t=>t**3,'Ease-in-out cubic':t=>t<.5?4*t**3:1-(-2*t+2)**3/2,
'Back (overshoots)':t=>1+2.70158*(t-1)**3+1.70158*(t-1)**2,
'Elastic':t=>t<=0?0:t>=1?1:2**(-10*t)*Math.sin((t*10-.75)*2*Math.PI/3)+1,
'Bounce':t=>{const n=7.5625,d=2.75;return t<1/d?n*t*t:t<2/d?n*(t-=1.5/d)*t+.75:t<2.5/d?n*(t-=2.25/d)*t+.9375:n*(t-=2.625/d)*t+.984375}};
const FOLLOW={
'Fixed fraction each frame':(s,T,k,dt)=>{s.x+=(T-s.x)*k/60},
'Fraction times delta time':(s,T,k,dt)=>{s.x+=(T-s.x)*k*dt},
'Exponential decay':(s,T,k,dt)=>{s.x=T+(s.x-T)*Math.exp(-k*dt)},
'Critically damped spring':(s,T,k,dt)=>{const j=s.v+(s.x-T)*k,e=Math.exp(-k*dt);s.x=T+((s.x-T)+j*dt)*e;s.v=(s.v-j*k*dt)*e}};
function follow(method,k,fps){const s={x:0,v:0},out=[[0,0]],n=fps*3;for(let i=0;i<n;i++){const t=i/fps,T=t>=1/3-1e-9&&t<5/3-1e-9?1:0;FOLLOW[method](s,T,k,1/fps);out.push([(i+1)/fps,s.x])}return out}
function spread(method,k){const a=follow(method,k,15),b=follow(method,k,144);let m=0;for(const [t,x] of a){const i=Math.min(b.length-2,Math.floor(t*144)),f=t*144-i;m=Math.max(m,Math.abs(x-lerp(b[i][1],b[i+1][1],f)))}return m}
const PATH={
'Straight lines':(P,i,t)=>{const a=P[i],b=P[i+1];return[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]},
'Uniform Catmull-Rom':(P,i,t)=>crom(P,i,t,0),
'Centripetal Catmull-Rom':(P,i,t)=>crom(P,i,t,.5),
'B-spline':(P,i,t)=>{const p=ends(P,i),w=[(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6];return[0,1].map(k=>p.reduce((s,q,j)=>s+q[k]*w[j],0))},
'Bézier (every fourth point is a stop)':null};
const ends=(P,i)=>{const b=P[i],c=P[i+1],a=P[i-1]||[2*b[0]-c[0],2*b[1]-c[1]],d=P[i+2]||[2*c[0]-b[0],2*c[1]-b[1]];return[a,b,c,d]};
function crom(P,i,t,al){const p=ends(P,i),k=[0];for(let j=1;j<4;j++)k[j]=k[j-1]+Math.max(1e-4,Math.hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1])**al);const u=lerp(k[1],k[2],t),m=(a,b,x,y)=>[0,1].map(z=>(a[z]*(y-u)+b[z]*(u-x))/(y-x));
  const a1=m(p[0],p[1],k[0],k[1]),a2=m(p[1],p[2],k[1],k[2]),a3=m(p[2],p[3],k[2],k[3]);return m(m(a1,a2,k[0],k[2]),m(a2,a3,k[1],k[3]),k[1],k[2])}
function pathAt(name,P,u){if(name.startsWith('Bézier')){const n=(P.length-1)/3,i=Math.min(n-1,Math.floor(u*n)),t=u*n-i,[a,b,c,d]=P.slice(i*3,i*3+4),s=1-t;return[0,1].map(k=>s**3*a[k]+3*s*s*t*b[k]+3*s*t*t*c[k]+t**3*d[k])}
  const n=P.length-1,i=Math.min(n-1,Math.floor(u*n));return PATH[name](P,i,u*n-i)}
function arcTable(f,n=240){const L=[0];let a=f(0);for(let i=1;i<=n;i++){const b=f(i/n);L[i]=L[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]);a=b}return s=>{const d=clamp(s)*L[n];let lo=0,hi=n;while(hi-lo>1){const m=lo+hi>>1;L[m]<=d?lo=m:hi=m}return(lo+(d-L[lo])/((L[hi]-L[lo])||1))/n}}
/* length travelled in each of 48 equal steps, measured finely so sharp bends count properly */
function evenness(f,n=48,m=12){const g=[];let a=f(0);for(let i=0;i<n;i++){let L=0;for(let j=1;j<=m;j++){const b=f((i+j/m)/n);L+=Math.hypot(b[0]-a[0],b[1]-a[1]);a=b}g.push(L)}return g}
/* colour */
const toLin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4,toS=c=>c<=.0031308?c*12.92:1.055*c**(1/2.4)-.055;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function toOk(rgb){const [r,g,b]=rgb.map(toLin),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]}
function fromOk([L,a,b]){const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(c=>toS(clamp(c)))}
const MIXC={
'sRGB values':(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t)),
'Linear light':(a,b,t)=>a.map((x,i)=>toS(lerp(toLin(x),toLin(b[i]),t))),
'OKLab':(a,b,t)=>{const p=toOk(a),q=toOk(b);return fromOk(p.map((x,i)=>lerp(x,q[i],t)))},
'OKLCH (turns through hue)':(a,b,t)=>{const p=toOk(a),q=toOk(b),c=o=>Math.hypot(o[1],o[2]),h=o=>Math.atan2(o[2],o[1]);let h1=h(p),h2=h(q);if(c(p)<.02)h1=h2;if(c(q)<.02)h2=h1;let d=h2-h1;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;const k=lerp(c(p),c(q),t),r=h1+d*t;return fromOk([lerp(p[0],q[0],t),k*Math.cos(r),k*Math.sin(r)])}};
const css=c=>`rgb(${c.map(x=>Math.round(clamp(x)*255))})`;

/* procedural generation */
function makeNoise(seed){const r=rng(seed),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=r()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}const G=[...Array(16)].map((_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)]);
  return(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,g=(i,j)=>{const q=G[p[(p[X+i&255]+Y+j)&255]&15];return q[0]*(u-i)+q[1]*(v-j)},f=EASE.Smootherstep;return lerp(lerp(g(0,0),g(1,0),f(u)),lerp(g(0,1),g(1,1),f(u)),f(v))*1.41}}
function heightAt(n,x,y,oct,warp,shape){if(warp){const a=n(x*.9+5.2,y*.9+1.3),b=n(x*.9-3.7,y*.9+8.1);x+=a*warp;y+=b*warp}let s=0,a=1,w=0,f=1;for(let i=0;i<oct;i++){let v=n(x*f+i*17.3,y*f-i*9.1);v=shape==='Ridged mountains'?(1-Math.abs(v)*1.7)*2-1:v*1.5;s+=v*a;w+=a;a*=.5;f*=1.97}let h=clamp(s/w*.5+.5);
  if(shape==='Plateaus from a curve'){const k=[[0,.05],[.36,.24],[.44,.42],[.56,.46],[.62,.7],[.72,.74],[1,1]];for(let i=1;i<k.length;i++)if(h<=k[i][0]){h=lerp(k[i-1][1],k[i][1],EASE.Smoothstep((h-k[i-1][0])/(k[i][0]-k[i-1][0])));break}}return h}
const LAND=[[0,[16,34,92]],[.36,[45,95,190]],[.41,[120,200,215]],[.43,[236,214,150]],[.5,[120,180,90]],[.62,[60,125,75]],[.74,[120,110,105]],[.86,[225,230,240]],[1,[255,255,255]]];
const land=h=>{for(let i=1;i<LAND.length;i++)if(h<=LAND[i][0]){const t=(h-LAND[i-1][0])/(LAND[i][0]-LAND[i-1][0]);return LAND[i-1][1].map((c,k)=>lerp(c,LAND[i][1][k],t))}return[255,255,255]};
function cave(seed,W,H,fill,steps,keep){const r=rng(seed);let g=new Uint8Array(W*H);for(let i=0;i<g.length;i++){const x=i%W,y=i/W|0;g[i]=x<1||y<1||x>W-2||y>H-2||r()<fill?1:0}
  for(let s=0;s<steps;s++){const n=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let c=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const a=x+i,b=y+j;c+=a<0||b<0||a>=W||b>=H?1:g[b*W+a]}n[y*W+x]=c>=5?1:0}g=n}
  const id=new Int32Array(W*H),size=[0];for(let i=0;i<g.length;i++)if(!g[i]&&!id[i]){const k=size.length,q=[i];id[i]=k;let c=0;while(q.length){const p=q.pop();c++;const x=p%W;for(const o of [x>0?p-1:-1,x<W-1?p+1:-1,p-W,p+W])if(o>=0&&o<g.length&&!g[o]&&!id[o]){id[o]=k;q.push(o)}}size.push(c)}
  let big=0;for(let i=1;i<size.length;i++)if(size[i]>(size[big]||0))big=i;const open=size.reduce((a,b)=>a+b,0);if(keep)for(let i=0;i<g.length;i++)if(!g[i]&&id[i]!==big)g[i]=1;
  return{g,id,big,count:size.length-1,share:open?size[big]/open:0}}
function dungeon(seed,want,loops){const r=rng(seed),W=72,H=42,R=[];for(let k=0;k<900&&R.length<want;k++){const w=4+(r()*7|0),h=3+(r()*5|0),x=1+(r()*(W-w-2)|0),y=1+(r()*(H-h-2)|0);if(R.every(o=>x+w+1<o.x||o.x+o.w+1<x||y+h+1<o.y||o.y+o.h+1<y))R.push({x,y,w,h,cx:x+w/2,cy:y+h/2})}
  const n=R.length,d=(a,b)=>Math.hypot(R[a].cx-R[b].cx,R[a].cy-R[b].cy),E=[],inn=new Set([0]);while(inn.size<n){let best=null;for(const a of inn)for(let b=0;b<n;b++)if(!inn.has(b)&&(!best||d(a,b)<best[2]))best=[a,b,d(a,b)];inn.add(best[1]);E.push([best[0],best[1],0])}
  const has=(a,b)=>E.some(e=>e[0]===a&&e[1]===b||e[0]===b&&e[1]===a),X=[];for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)if(!has(a,b)){const mx=(R[a].cx+R[b].cx)/2,my=(R[a].cy+R[b].cy)/2,q=d(a,b)/2;if(R.every((o,i)=>i===a||i===b||Math.hypot(o.cx-mx,o.cy-my)>=q-1e-6))X.push([a,b,1])}
  for(let i=X.length-1;i>0;i--){const j=r()*(i+1)|0;[X[i],X[j]]=[X[j],X[i]]}E.push(...X.slice(0,Math.round(X.length*loops)));
  const walk=s=>{const D=Array(n).fill(-1),F=[];D[s]=0;const q=[s];while(q.length){const a=q.shift();for(const [u,v] of E){const o=u===a?v:v===a?u:-1;if(o>=0&&D[o]<0){D[o]=D[a]+1;F[o]=a;q.push(o)}}}return{D,F}};
  const far=D=>D.indexOf(Math.max(...D)),start=far(walk(0).D),w=walk(start),boss=far(w.D),path=[boss];while(path[0]!==start)path.unshift(w.F[path[0]]);return{W,H,R,E,start,boss,path,reached:w.D.filter(x=>x>=0).length,loops:E.length-(n-1)}}
/* tiles are 4-bit masks of open sides: up 1, right 2, down 4, left 8 */
function wfc(seed,W,H,dense,upTo){const r=rng(seed),bits=t=>(t&1)+(t>>1&1)+(t>>2&1)+(t>>3&1),wt=[...Array(16)].map((_,t)=>[2.4*(1-dense)+.05,.012,1.1,.55*dense+.05,.3*dense+.01][bits(t)]),cell=[...Array(W*H)].map((_,i)=>{const x=i%W,y=i/W|0;return[...Array(16).keys()].filter(t=>!(y===0&&t&1)&&!(x===W-1&&t&2)&&!(y===H-1&&t&4)&&!(x===0&&t&8))});
  const DIR=[[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]],goal=Math.round(W*H*upTo);let done=0;
  while(done<goal){let best=-1,be=1e9;for(let i=0;i<cell.length;i++){if(cell[i].set)continue;const o=cell[i];let s=0,l=0;for(const t of o){s+=wt[t];l+=wt[t]*Math.log(wt[t])}const e=o.length===1?-1:Math.log(s)-l/s+r()*1e-3;if(e<be){be=e;best=i}}
    const o=cell[best];let s=0;for(const t of o)s+=wt[t];let k=r()*s,p=o[o.length-1];for(const t of o){k-=wt[t];if(k<=0){p=t;break}}cell[best]=[p];cell[best].set=true;done++;
    const q=[best];while(q.length){const i=q.pop(),x=i%W,y=i/W|0;for(const [dx,dy,a,b] of DIR){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const j=Y*W+X,c=cell[j];if(c.set)continue;const on=cell[i].some(t=>t&a),off=cell[i].some(t=>!(t&a)),f=c.filter(t=>t&b?on:off);if(!f.length)return{cell,fail:true};if(f.length<c.length){cell[j]=f;q.push(j)}}}}
  return{cell,dead:cell.filter(c=>c.set&&bits(c[0])===1).length,left:W*H-done}}
function pointSets(seed,W,H,R){const r=rng(seed),cell=R/Math.SQRT2,gw=Math.ceil(W/cell),gh=Math.ceil(H/cell),g=Array(gw*gh).fill(null),P=[],act=[],add=p=>{P.push(p);act.push(p);g[(p[1]/cell|0)*gw+(p[0]/cell|0)]=p};add([W/2,H/2]);
  while(act.length){const i=r()*act.length|0,p=act[i];let ok=false;for(let k=0;k<30;k++){const a=r()*2*Math.PI,d=R*Math.sqrt(1+3*r()),x=p[0]+Math.cos(a)*d,y=p[1]+Math.sin(a)*d;if(x<0||y<0||x>=W||y>=H)continue;const cx=x/cell|0,cy=y/cell|0;let free=true;for(let j=-2;j<3&&free;j++)for(let m=-2;m<3;m++){const X=cx+m,Y=cy+j,o=X<0||Y<0||X>=gw||Y>=gh?null:g[Y*gw+X];if(o&&(o[0]-x)**2+(o[1]-y)**2<R*R){free=false;break}}if(free){add([x,y]);ok=true;break}}if(!ok)act.splice(i,1)}
  const n=P.length,c=Math.max(1,Math.round(Math.sqrt(n*W/H))),q=Math.ceil(n/c),J=[];for(let i=0;i<n;i++)J.push([((i%c)+r())*W/c,((i/c|0)+r())*H/q]);return{'Pure random':P.map(()=>[r()*W,r()*H]),'Jittered grid':J,'Poisson-disk':P}}
const closest=P=>{let m=1e9;for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)m=Math.min(m,(P[i][0]-P[j][0])**2+(P[i][1]-P[j][1])**2);return Math.sqrt(m)};
/* optimisation */
function brute(P,R){let c=0,h=0;const n=P.length;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){c++;const x=P[i][0]-P[j][0],y=P[i][1]-P[j][1];if(x*x+y*y<R*R)h++}return{c,h}}
function gridPairs(P,R,W,H){const gw=Math.ceil(W/R),gh=Math.ceil(H/R),G=[...Array(gw*gh)].map(()=>[]);let c=0,h=0;P.forEach((p,i)=>{const X=Math.min(gw-1,p[0]/R|0),Y=Math.min(gh-1,p[1]/R|0);for(let y=Math.max(0,Y-1);y<=Math.min(gh-1,Y+1);y++)for(let x=Math.max(0,X-1);x<=Math.min(gw-1,X+1);x++)for(const j of G[y*gw+x]){c++;const q=P[j],a=p[0]-q[0],b=p[1]-q[1];if(a*a+b*b<R*R)h++}G[Y*gw+X].push(i)});return{c,h}}
function budget(fps,game,render,gpu){const ms=1000/fps,parts=[['Game thread',game],['Render thread',render],['GPU',gpu]].sort((a,b)=>b[1]-a[1]),t=parts[0][1];return{ms,frame:t,fps:1000/t,limit:parts[0][0],over:t>ms+1e-9,spare:(ms-t)/ms,all:parts.filter(p=>p[1]>ms+1e-9).map(p=>p[0])}}
const crosses=(ax,ay,bx,by,w)=>{let t0=0,t1=1;const dx=bx-ax,dy=by-ay;for(const [p,q] of [[-dx,ax-w.x],[dx,w.x+w.w-ax],[-dy,ay-w.y],[dy,w.y+w.h-ay]]){if(p===0){if(q<0)return false}else{const r=q/p;if(p<0)t0=Math.max(t0,r);else t1=Math.min(t1,r);if(t0>t1)return false}}return true};

const line=(x,P,col,w=2)=>{x.strokeStyle=col;x.lineWidth=w;x.lineJoin='round';x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke()};
const dot=(x,p,r,col)=>{x.fillStyle=col;x.beginPath();x.arc(p[0],p[1],r,0,7);x.fill()};
const word=(x,t,a,b,col=C.mute,al='left')=>{x.font='14px '+FAMILY;x.fillStyle=col;x.textAlign=al;x.textBaseline='middle';x.fillText(t,a,b)};
const seedCtl={k:'seed',type:'seed',val:7},num=n=>Math.round(n).toLocaleString('en-GB');

const LABS=[
{id:'interp:follow',group:'Interpolation',name:'Smoothing at any frame rate',note:'Four games follow the same target at 15, 30, 60 and 144 fps. If the method is sound, all four lines sit on top of each other.',terms:['Frame-rate independent smoothing','Damped spring','Linear interpolation (lerp)'],
 ctl:[{k:'m',label:'Method',type:'pick',opts:Object.keys(FOLLOW),val:'Fixed fraction each frame'},{k:'s',label:'Speed',type:'range',min:2,max:30,step:1,val:10}],
 draw({x,W,H,v}){const L=20,R=W-20,T=34,B=H-34,X=t=>lerp(L,R,t/3),Y=a=>lerp(B-H*.12,T+H*.12,a);line(x,[[X(0),Y(0)],[X(1/3),Y(0)],[X(1/3),Y(1)],[X(5/3),Y(1)],[X(5/3),Y(0)],[X(3),Y(0)]],'#7f7178',2);
  const F=[[15,C.r],[30,C.y],[60,C.g],[144,C.t]];x.save();x.beginPath();x.rect(0,0,W,H);x.clip();for(const [f,c] of F)line(x,follow(v.m,v.s,f).map(p=>[X(p[0]),Y(p[1])]),c,2.5);x.restore();F.forEach(([f,c],i)=>word(x,f+' fps',L+i*72,16,c));word(x,'3 seconds',R,H-14,C.mute,'right');
  const d=spread(v.m,v.s)*100;return d<1?'All four frame rates agree. This is safe to ship.':`At 15 fps and 144 fps the result differs by up to ${Math.round(d)}% of the distance. Players on different machines get a different game.`}},
{id:'interp:ease',group:'Interpolation',name:'Easing curves',note:'The curve shows progress over time. The dot below moves with it.',terms:['Easing functions','Smoothstep and smootherstep','Linear interpolation (lerp)'],anim:true,
 ctl:[{k:'m',label:'Curve',type:'pick',opts:Object.keys(EASE),val:'Ease-out cubic'},{k:'d',label:'Duration in ms',type:'range',min:150,max:2000,step:50,val:900}],
 draw({x,W,H,v,t}){const f=EASE[v.m],s=Math.min(W*.6,H*.55),L=(W-s)/2,T=H*.13,P=[];x.strokeStyle=C.line;x.lineWidth=1;x.strokeRect(L,T,s,s);for(let i=0;i<=120;i++)P.push([L+s*i/120,T+s*(1-f(i/120))]);line(x,P,C.t,3);const u=clamp((t%(v.d+700))/v.d);dot(x,[L+s*u,T+s*(1-f(u))],7,C.y);word(x,'time',L+s,T+s+16,C.mute,'right');word(x,'progress',L,T-14);
  const a=W*.12,b=W*.88,y=H*.88;line(x,[[a,y],[b,y]],C.line,2);dot(x,[lerp(a,b,f(u)),y],11,C.y);const g=e=>Math.abs(f(e+.001)-f(e))/.001;return`Speed at the start is ${g(0).toFixed(1)} times the average, and at the end ${g(.999).toFixed(1)} times.`}},
{id:'interp:path',group:'Interpolation',name:'Paths through points',note:'Drag the points. The small dots are equal steps of t, so wide gaps mean fast movement.',terms:['Catmull-Rom spline','Constant speed on a curve','Bézier curve','B-spline'],anim:true,
 ctl:[{k:'m',label:'Curve',type:'pick',opts:Object.keys(PATH),val:'Uniform Catmull-Rom'},{k:'c',label:'Constant speed',type:'check',val:false},{k:'n',label:'Shuffle points',type:'button'}],
 init(s){s.P=[[.08,.72],[.31,.2],[.335,.25],[.5,.82],[.62,.3],[.8,.18],[.93,.72]]},press(s){const r=Math.random;s.P=s.P.map((p,i)=>[clamp(.08+i*.142+(r()-.5)*.14,.05,.95),.12+r()*.74])},drag:true,
 draw({x,W,H,v,t,s}){const P=s.P.map(p=>[p[0]*W,p[1]*H]),f=u=>pathAt(v.m,P,u),map=v.c?arcTable(f):u=>u,Q=[];if(v.m.startsWith('Bézier')||v.m==='B-spline')line(x,P,'#5f535a',1);for(let i=0;i<=300;i++)Q.push(f(i/300));line(x,Q,C.t,3);const S=[];for(let i=0;i<=48;i++)S.push(f(map(i/48)));S.forEach(p=>dot(x,p,3,C.ink));P.forEach((p,i)=>{dot(x,p,10,C.b);x.font='700 12px '+FAMILY;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#1b171b';x.fillText(i+1,p[0],p[1]+.5)});dot(x,f(map(t%6000/6000)),8,C.y);
  const g=evenness(u=>f(map(u))),k=Math.max(...g)/Math.max(.01,Math.min(...g));return k<1.35?'Speed is even along the whole path.':`The fastest part moves ${k>50?'over 50':k.toFixed(1)} times as fast as the slowest. Turn on constant speed to fix it.`}},
{id:'interp:colour',group:'Interpolation',name:'Colour blends',note:'The same two colours, blended in four ways. Look at the middle of each strip.',terms:['Colour interpolation','Linear workflow and tone mapping'],
 ctl:[{k:'a',label:'From',type:'colour',val:'#1e4bff'},{k:'b',label:'To',type:'colour',val:'#ffe100'}],
 draw({x,W,H,v}){const a=hex(v.a),b=hex(v.b),K=Object.entries(MIXC),h=(H-20)/K.length,mid=[];K.forEach(([n,f],i)=>{const y=10+i*h;for(let p=0;p<W;p+=2){x.fillStyle=css(f(a,b,p/Math.max(1,W-2)));x.fillRect(p,y+26,2.5,h-36)}word(x,n,14,y+13,C.ink);mid.push([n,toOk(f(a,b,.5))])});const ch=o=>Math.hypot(o[1],o[2]),lo=mid.slice().sort((p,q)=>ch(p[1])-ch(q[1]))[0];return`${lo[0]} gives the greyest middle for this pair.`}},
{id:'proc:terrain',group:'Procedural generation',name:'Terrain from noise',note:'One noise function, layered. Add octaves for detail and warp for swirls, then change the shape.',terms:['Fractal Brownian motion (fBm)','Heightmap terrain','Domain warping','Terrain shaping with splines'],
 ctl:[{k:'m',label:'Shape',type:'pick',opts:['Rolling land','Ridged mountains','Plateaus from a curve'],val:'Rolling land'},{k:'o',label:'Octaves',type:'range',min:1,max:8,step:1,val:6},{k:'w',label:'Warp',type:'range',min:0,max:1.5,step:.1,val:.4},seedCtl],
 draw({x,W,H,v}){const q=2,w=Math.ceil(W/q),h=Math.ceil(H/q),n=makeNoise(v.seed),A=new Float32Array((w+1)*(h+1)),z=5/w;for(let j=0;j<=h;j++)for(let i=0;i<=w;i++)A[j*(w+1)+i]=heightAt(n,i*z,j*z,v.o,v.w,v.m);const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),D=g.createImageData(w,h);let sea=0;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*(w+1)+i,e=A[k],wet=e<.42,s=wet?1:clamp(1+(e-A[k+1]+e-A[k+w+1])*-14,.45,1.35),col=land(e),o=(j*w+i)*4;sea+=wet;D.data[o]=col[0]*s;D.data[o+1]=col[1]*s;D.data[o+2]=col[2]*s;D.data[o+3]=255}g.putImageData(D,0,0);x.imageSmoothingEnabled=true;x.drawImage(c,0,0,W,H);
  return`${Math.round(sea/(w*h)*100)}% is under water. Each point needed ${v.o+(v.w?2:0)} noise lookups, and the last octave adds only ${(100/2**(v.o-1)/(2-2**(1-v.o))).toFixed(1)}% of the height.`}},
{id:'proc:cave',group:'Procedural generation',name:'Caves from random noise',note:'Start with static, then let every cell copy the majority of its neighbours. Set steps to 0 to see the raw noise.',terms:['Cellular automata caves','Random walk tunnels'],
 ctl:[{k:'n',label:'Smoothing steps',type:'range',min:0,max:8,step:1,val:4},{k:'f',label:'Walls at the start, %',type:'range',min:35,max:55,step:1,val:45},{k:'k',label:'Keep only the largest cave',type:'check',val:false},seedCtl],
 draw({x,W,H,v}){const w=Math.max(40,Math.round(W/9)),h=Math.max(30,Math.round(H/9)),c=cave(v.seed,w,h,v.f/100,v.n,v.k),a=W/w,b=H/h;for(let i=0;i<c.g.length;i++){x.fillStyle=c.g[i]?'#3a3137':c.id[i]===c.big?C.g:C.r;x.fillRect((i%w)*a,(i/w|0)*b,a+.6,b+.6)}
  return c.count===0?'No open space at all. Start with fewer walls.':c.count===1||v.k?'One connected cave. A player can reach every open tile.':`${c.count} separate caves. The largest (green) has ${Math.round(c.share*100)}% of the open space, and anyone who spawns in red is trapped.`}},
{id:'proc:dungeon',group:'Procedural generation',name:'Rooms, links and loops',note:'Rooms are joined by the shortest tree, then a few extra links make loops. The bright route is the critical path.',terms:['Dungeon generation','Delaunay and spanning tree links','Critical path first','Cyclic dungeon'],
 ctl:[{k:'n',label:'Rooms',type:'range',min:5,max:26,step:1,val:16},{k:'l',label:'Extra links, %',type:'range',min:0,max:100,step:5,val:25},seedCtl],
 draw({x,W,H,v}){const d=dungeon(v.seed,v.n,v.l/100),s=Math.min(W/d.W,H/d.H),ox=(W-d.W*s)/2,oy=(H-d.H*s)/2,X=a=>ox+a*s,Y=a=>oy+a*s,on=new Set(d.path.slice(1).map((b,i)=>[d.path[i],b].sort((p,q)=>p-q).join())),L=(e,c,w)=>{const a=d.R[e[0]],b=d.R[e[1]];line(x,[[X(a.cx),Y(a.cy)],[X(b.cx),Y(a.cy)],[X(b.cx),Y(b.cy)]],c,w)};
  for(const e of d.E)L(e,e[2]?C.r:'#7f7178',Math.max(2,s*.55));for(const e of d.E)if(on.has([e[0],e[1]].sort((p,q)=>p-q).join()))L(e,C.y,Math.max(2,s*.55));d.R.forEach((r,i)=>{x.fillStyle=i===d.start?C.g:i===d.boss?C.r:d.path.includes(i)?C.y:C.b;x.fillRect(X(r.x),Y(r.y),r.w*s,r.h*s)});
  for(const [i,t] of [[d.start,'Start'],[d.boss,'Boss']]){const r=d.R[i];x.font='700 13px '+FAMILY;x.textAlign='center';x.textBaseline='middle';const m=x.measureText(t).width+12,cx=clamp(X(r.cx),m/2+2,W-m/2-2);x.fillStyle='#1b171b';x.fillRect(cx-m/2,Y(r.cy)-10,m,20);x.fillStyle=C.ink;x.fillText(t,cx,Y(r.cy)+1)}
  return`${d.R.length} rooms, all ${d.reached===d.R.length?'reachable':'checked: '+d.reached+' reachable'}. The boss is ${d.path.length-1} ${d.path.length===2?'room':'rooms'} from the start, with ${d.loops?d.loops+(d.loops===1?' loop':' loops')+' (red)':'no loops, so every wrong turn means walking back'}.`}},
{id:'proc:wfc',group:'Procedural generation',name:'Wave function collapse',note:'Every empty cell shows how many tiles still fit. The most limited one is always filled next.',terms:['Wave function collapse','Autotiling','Constraint solving'],
 ctl:[{k:'p',label:'Solved, %',type:'range',min:0,max:100,step:1,val:62},{k:'d',label:'Pipe density',type:'range',min:0,max:1,step:.1,val:.4},seedCtl],
 draw({x,W,H,v}){const s=Math.max(26,Math.round(W/26)),w=Math.floor(W/s),h=Math.floor(H/s),ox=(W-w*s)/2,oy=(H-h*s)/2,r=wfc(v.seed,w,h,v.d,v.p/100);r.cell.forEach((c,i)=>{const X=ox+(i%w)*s,Y=oy+(i/w|0)*s,m=s/2;if(c.set){x.fillStyle='#2d262b';x.fillRect(X,Y,s+.5,s+.5);const t=c[0];x.strokeStyle=C.y;x.lineWidth=s*.24;x.lineCap='round';x.beginPath();for(const [b,a,d] of [[1,0,-m],[2,m,0],[4,0,m],[8,-m,0]])if(t&b){x.moveTo(X+m,Y+m);x.lineTo(X+m+a,Y+m+d)}x.stroke();x.lineCap='butt'}else word(x,c.length,X+m,Y+m,c.length<5?C.t:'#978a91','center')});
  return r.fail?'A contradiction: no tile fits. A real generator would step back or start again.':r.left?`${r.left} cells left. Blue numbers have few options, so they are next.`:`Solved with every edge matching${r.dead?` and ${r.dead} dead ${r.dead===1?'end':'ends'}`:' and no dead ends'}. Matching neighbours doesn't make it one connected network.`}},
{id:'proc:points',group:'Procedural generation',name:'Three ways to scatter',note:'The same number of points each time. Only the last one guarantees a minimum gap.',terms:['Poisson-disk sampling','Foliage scattering','Blue noise'],
 ctl:[{k:'r',label:'Minimum gap, px',type:'range',min:10,max:32,step:1,val:16},seedCtl],
 draw({x,W,H,v}){const tall=W<560,n=3,w=tall?W:(W-24)/3,h=(tall?(H-16)/3:H)-26,S=pointSets(v.seed,w,h,v.r),K=Object.keys(S),min=[];K.forEach((k,i)=>{const ox=tall?0:i*(w+12),oy=tall?i*(h+34):0;word(x,k,ox+8,oy+13,C.ink);x.fillStyle='#272126';x.fillRect(ox,oy+26,w,h);S[k].forEach(p=>dot(x,[ox+p[0],oy+26+p[1]],3,[C.r,C.y,C.g][i]));min.push(closest(S[k]))});return`Closest pair: ${K.map((k,i)=>`${k.toLowerCase()} ${min[i].toFixed(1)} px`).join(', ')}.`}},
{id:'opt:budget',group:'Optimisation',name:'Frame budget',note:'The slowest of the three decides your frame rate. Speeding up the others changes nothing.',terms:['Frame budget','CPU bound or GPU bound','Performance profiling','Optimisation plan'],
 ctl:[{k:'f',label:'Target',type:'pick',opts:['30 fps','60 fps','90 fps','120 fps'],val:'60 fps'},{k:'g',label:'Game thread, ms',type:'range',min:1,max:40,step:.5,val:9},{k:'r',label:'Render thread, ms',type:'range',min:1,max:40,step:.5,val:12},{k:'p',label:'GPU, ms',type:'range',min:1,max:40,step:.5,val:21}],
 draw({x,W,H,v}){const b=budget(parseInt(v.f),v.g,v.r,v.p),m=Math.max(b.ms*1.25,b.frame*1.08),L=16,R=W-16,X=t=>lerp(L,R,t/m),h=(H-50)/3;[['Game thread',v.g],['Render thread',v.r],['GPU',v.p]].forEach(([n,t],i)=>{const y=40+i*h;word(x,`${n}  ${t.toFixed(1)} ms`,L,y+10,C.ink);x.fillStyle=t>b.ms+1e-9?C.r:t>b.ms*.85?C.y:C.g;x.fillRect(L,y+24,X(t)-L,h-40)});const e=X(b.ms);line(x,[[e,30],[e,H-6]],C.ink,2);word(x,`budget ${b.ms.toFixed(1)} ms`,e,16,C.ink,e>W-70?'right':'center');
  const tip={'GPU':'Lower the resolution to confirm, then look at overdraw, shadows and effects.','Game thread':'Look at scripts, AI, physics and anything that ticks every frame.','Render thread':'Cut draw calls, materials and visible objects.'}[b.limit];
  return b.over?`About ${Math.floor(b.fps)} fps. ${b.limit==='GPU'?'You are GPU bound.':'You are CPU bound on the '+b.limit.toLowerCase()+'.'} ${tip}${b.all.length>1?` After that, the ${b.all[1]==='GPU'?'GPU':b.all[1].toLowerCase()} is over budget too.`:''}`:b.spare<.1?`On target, but only ${Math.round(b.spare*100)}% is spare. One busy fight will break it.`:`On target with ${Math.round(b.spare*100)}% spare for busy moments.`}},
{id:'opt:grid',group:'Optimisation',name:'Neighbour search',note:'Every unit looks for others nearby. Checking all pairs grows with the square of the crowd. A grid only looks next door.',terms:['Spatial partitioning','Broad and narrow phase','Boids and steering'],
 ctl:[{k:'n',label:'Units',type:'range',min:100,max:5000,step:100,val:1500},{k:'r',label:'Search radius, px',type:'range',min:12,max:80,step:2,val:36},seedCtl],
 draw({x,W,H,v}){const r=rng(v.seed),P=[...Array(v.n)].map(()=>[r()*W,r()*H]),t0=performance.now(),a=brute(P,v.r),t1=performance.now(),b=gridPairs(P,v.r,W,H),t2=performance.now(),R=v.r,m=P.reduce((q,p)=>Math.hypot(p[0]-W/2,p[1]-H/2)<Math.hypot(q[0]-W/2,q[1]-H/2)?p:q),cx=m[0]/R|0,cy=m[1]/R|0;x.fillStyle='#4d3c45';x.fillRect((cx-1)*R,(cy-1)*R,R*3,R*3);x.strokeStyle='#3a3137';x.lineWidth=1;x.beginPath();for(let i=0;i<W;i+=R){x.moveTo(i,0);x.lineTo(i,H)}for(let i=0;i<H;i+=R){x.moveTo(0,i);x.lineTo(W,i)}x.stroke();
  for(const p of P)dot(x,p,2,p!==m&&Math.hypot(p[0]-m[0],p[1]-m[1])<R?C.y:'#aaa6dc');x.strokeStyle=C.y;x.lineWidth=2;x.beginPath();x.arc(m[0],m[1],R,0,7);x.stroke();dot(x,m,5,C.y);
  return`All pairs: ${num(a.c)} checks in ${(t1-t0).toFixed(1)} ms. Grid: ${num(b.c)} checks in ${(t2-t1).toFixed(1)} ms, ${Math.round(a.c/Math.max(1,b.c))} times fewer. ${a.h===b.h?`Both found the same ${num(a.h)} pairs.`:'The results differ, which is a bug.'}`}},
{id:'opt:cull',group:'Optimisation',name:'Culling and detail levels',note:'A view from above. The camera is the yellow dot, and the blocks are walls that hide what is behind them.',terms:['Instancing and culling','Two-pass occlusion culling','Level of detail (LOD)','Draw call batching'],
 ctl:[{k:'a',label:'Camera direction',type:'range',min:0,max:359,step:1,val:330},{k:'v',label:'Field of view',type:'range',min:40,max:120,step:5,val:75},{k:'d',label:'Draw distance, %',type:'range',min:20,max:100,step:5,val:80},{k:'o',label:'Skip hidden objects',type:'check',val:true},{k:'l',label:'Use detail levels',type:'check',val:true},seedCtl],
 draw({x,W,H,v}){const r=rng(v.seed),c=[W/2,H*.55],far=Math.hypot(W,H)*.62*v.d/100,A=(v.a-90)*Math.PI/180,f=v.v*Math.PI/360,B=[...Array(9)].map((_,i)=>{const a=i/9*2*Math.PI+r()*.5,d=(.2+r()*.16)*Math.min(W,H*1.4),w=40+r()*70,h=16+r()*26;return{x:c[0]+Math.cos(a)*d-w/2,y:c[1]+Math.sin(a)*d-h/2,w,h}});
  x.fillStyle='#2d262b';x.beginPath();x.moveTo(...c);x.arc(c[0],c[1],far,A-f,A+f);x.fill();const n={all:0,view:0,hid:0,draw:0,tri:0,full:0};
  for(let i=0;i<1500;i++){const p=[r()*W,r()*H];if(B.some(b=>p[0]>b.x-3&&p[0]<b.x+b.w+3&&p[1]>b.y-3&&p[1]<b.y+b.h+3))continue;n.all++;const dx=p[0]-c[0],dy=p[1]-c[1],d=Math.hypot(dx,dy);let q=Math.atan2(dy,dx)-A;q=Math.atan2(Math.sin(q),Math.cos(q));if(d>far||Math.abs(q)>f){dot(x,p,2,'#5f535a');continue}n.view++;if(v.o&&B.some(b=>crosses(c[0],c[1],p[0],p[1],b))){n.hid++;dot(x,p,2.4,C.r);continue}const lv=v.l?(d<far*.33?0:d<far*.66?1:2):0;n.draw++;n.tri+=[2000,500,120][lv];dot(x,p,[4,3.2,2.4][lv],[C.g,C.t,C.b][lv])}
  x.fillStyle='#efe6e9';for(const b of B)x.fillRect(b.x,b.y,b.w,b.h);dot(x,c,8,C.y);const full=n.all*2000;
  return`${n.draw} of ${num(n.all)} objects drawn${n.hid?`, ${n.hid} hidden behind walls (red)`:''}. Triangles: ${num(n.tri/1000)}k in place of ${num(full/1000)}k, ${(100-n.tri/full*100).toFixed(0)}% saved.`}},
];

export{LABS,GROUPS,useFont,EASE,FOLLOW,spread,follow,pathAt,PATH,arcTable,evenness,toOk,fromOk,MIXC,hex,cave,dungeon,wfc,pointSets,closest,brute,gridPairs,budget,makeNoise,heightAt,crosses,rng};
