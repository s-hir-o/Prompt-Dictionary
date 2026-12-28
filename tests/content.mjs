// Checks the entries and the maths in the live demos. Run: npm run check
import fs from 'node:fs';
import path from 'node:path';
const root=import.meta.dirname;const dir=path.join(root,'..','src','content');
const cats=fs.readdirSync(dir).filter(f=>/^\d/.test(f)).sort().map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')));
const all=cats.flatMap(c=>c.items.map(i=>({...i,c:c.name,kind:c.kind})));const T=new Map(all.map(i=>[i.term,i]));let bad=0;const e=m=>{bad++;console.log('!',m)};
const labs=new Set(['interp:ease','interp:follow','interp:path','interp:colour','proc:terrain','proc:cave','proc:dungeon','proc:wfc','proc:points','opt:budget','opt:cull','opt:grid']);
const NATIVE={ee:/^(lt|ng|ps|sm|ki|al|cd|ez)$/,arch:/^(cad|bc|rv|ac|lo|rh|sk|bl)$/};
if(T.size!==all.length)e('duplicate terms');const slugs=new Set();
const am=/\b(color|optimiz|behavior|normaliz|modeling|gray|center|organiz|recogniz|serializ|labeled|favorite|artifact)\w*/i;
for(const i of all){const t=i.term;for(const k of ['meaning','prompt','shortcut','studio','pitfall'])if(!i[k]||!i[k].trim())e(t+': no '+k);
 const s=t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');if(slugs.has(s))e('slug '+s);slugs.add(s);
 if(i.words.length<4)e(t+': few words '+i.words.length);
 for(const p of [i.prompt,...Object.values(i.alt||{})]){let d=0;for(const ch of p){if(ch==='[')d++;if(ch===']')d--;if(d<0||d>1){e(t+': brackets');break}}if(d)e(t+': unbalanced');if(!/\[/.test(p))e(t+': no blank');for(const m of p.matchAll(/\{(\w+)\}/g))if(!'ESGDUAPFCBQTMLN'.includes(m[1]))e(t+': token '+m[0]);}
 // a prompt must not ask a database for syntax it lacks
 if(/\{D\}/.test(i.prompt)){const o=i.alt?.O||i.prompt,q=i.alt?.S||i.prompt;if(/\bSELECT\b|\bthe SQL\b|\bcolumns?\b.*JSON/.test(o))e(t+': SQL wording for MongoDB');if(/\bLIMIT \d/.test(q))e(t+': LIMIT for SQL Server')}
 for(const r of i.see||[])if(!T.has(r))e(t+': see '+r);if(i.lab&&!labs.has(i.lab))e(t+': lab '+i.lab);
 for(const k in i.native||{})if(!(NATIVE[i.kind]||/^[UYGTCPMLSO]$/).test(k))e(t+': native '+k);
 for(const k of ['meaning','shortcut','studio','pitfall']){if(!/[.?!"]$/.test(i[k]))e(t+': punctuation '+k);if(i[k].length>175)e(t+': long '+k+' '+i[k].length)}
 const txt=[t,i.meaning,i.shortcut,i.studio,i.pitfall,i.prompt].join(' ');const m=txt.match(am);if(m)console.log('~ spelling',t,m[0]);
 if(/—/.test(txt))console.log('~ dash',t);}
console.log(all.length,'terms;',cats.map(c=>c.name+' '+c.items.length).join(' | '));console.log('with native',all.filter(i=>i.native).length,'formula',all.filter(i=>i.formula).length,'lab',all.filter(i=>i.lab).length);
// ---- lab maths ----
const L=new Function(fs.readFileSync(path.join(root,'..','src','lib','labs.js'),'utf8').replace(/^export\{.*$/m,'')+';return{EASE,FOLLOW,spread,follow,pathAt,PATH,arcTable,evenness,toOk,fromOk,MIXC,hex,cave,dungeon,wfc,pointSets,closest,brute,gridPairs,budget,makeNoise,heightAt,crosses,LABS,rng}')();
const ok=(n,c,x='')=>{if(!c)e('LAB '+n+' '+x)};
for(const l of L.LABS)for(const t of l.terms)ok('term link',T.has(t),t);
for(const [n,f] of Object.entries(L.EASE))ok('ease ends '+n,Math.abs(f(0))<1e-6&&Math.abs(f(1)-1)<1e-6,f(0)+' '+f(1));
console.log('spread 15 vs 144 fps:',Object.keys(L.FOLLOW).map(m=>m+' '+(L.spread(m,10)*100).toFixed(1)+'%').join(', '));
ok('exp decay is frame independent',L.spread('Exponential decay',10)<.01);ok('spring is frame independent',L.spread('Critically damped spring',10)<.01);ok('naive is not',L.spread('Fixed fraction each frame',10)>.2);
const P=[[0,0],[10,5],[12,6],[30,-4],[40,9],[55,2],[60,8]];
for(const m of ['Straight lines','Uniform Catmull-Rom','Centripetal Catmull-Rom'])P.forEach((p,i)=>{const q=L.pathAt(m,P,i/6);ok(m+' hits point',Math.hypot(q[0]-p[0],q[1]-p[1])<1e-6,i+' '+q)});
for(const m of Object.keys(L.PATH)){const f=u=>L.pathAt(m,P,u),a=L.arcTable(f),d=L.evenness(u=>f(a(u)));ok('arc length even '+m,Math.max(...d)/Math.min(...d)<1.2,Math.max(...d)/Math.min(...d))}
for(const h of ['#1e4bff','#ffe100','#808080','#000000','#ffffff']){const c=L.hex(h),r=L.fromOk(L.toOk(c));ok('oklab round trip '+h,c.every((v,i)=>Math.abs(v-r[i])<2e-3),r);for(const [n,f] of Object.entries(L.MIXC)){const b=L.hex('#ff5500');ok('mix ends '+n,f(c,b,0).every((v,i)=>Math.abs(v-c[i])<5e-3)&&f(c,b,1).every((v,i)=>Math.abs(v-b[i])<5e-3),h)}}
let fails=0,maxd=0;for(let s=1;s<=60;s++){
 const d=L.dungeon(s,5+s%22,(s%5)/4);ok('dungeon reachable',d.reached===d.R.length,s);ok('path valid',d.path[0]===d.start&&d.path.at(-1)===d.boss&&d.start!==d.boss,s);
 const c=L.cave(s,80,50,.45,4,true);{const g=c.g,i=g.indexOf(0);if(i>=0){const q=[i],v=new Set(q);while(q.length){const p=q.pop();for(const o of [p-1,p+1,p-80,p+80])if(g[o]===0&&!v.has(o)){v.add(o);q.push(o)}}ok('cave connected',v.size===g.filter(x=>!x).length,s)}}
 for(const den of [0,.4,1]){const w=L.wfc(s,26,14,den,1);if(w.fail){fails++;continue}for(let i=0;i<w.cell.length;i++){const t=w.cell[i][0],x=i%26;ok('one tile',w.cell[i].length===1);if(x<25)ok('wfc x',!!(t&2)===!!(w.cell[i+1][0]&8),s);if(i+26<w.cell.length)ok('wfc y',!!(t&4)===!!(w.cell[i+26][0]&1),s)}maxd=Math.max(maxd,w.dead)}
 const S=L.pointSets(s,300,200,16);ok('poisson gap',L.closest(S['Poisson-disk'])>=16,L.closest(S['Poisson-disk']));ok('same counts',S['Pure random'].length===S['Poisson-disk'].length&&S['Jittered grid'].length===S['Poisson-disk'].length);ok('jitter in bounds',S['Jittered grid'].every(p=>p[0]<=300.01&&p[1]<=200.01),s);
 const r=L.rng(s),Q=[...Array(600)].map(()=>[r()*500,r()*300]),a=L.brute(Q,30),b=L.gridPairs(Q,30,500,300);ok('grid = brute',a.h===b.h&&b.c<a.c,a.h+' '+b.h);
 const n=L.makeNoise(s);for(let i=0;i<300;i++){const h=n(r()*50-25,r()*50-25);ok('noise range',Math.abs(h)<=1.2,h)}}
console.log('wfc contradictions',fails,'max dead ends',maxd);
ok('budget',L.budget(60,9,12,21).limit==='GPU'&&L.budget(60,9,12,21).over&&!L.budget(60,9,12,15).over);
{const w={x:10,y:-5,w:5,h:10};ok('ray hits wall',L.crosses(0,0,20,0,w)&&!L.crosses(0,0,5,0,w)&&!L.crosses(0,0,20,30,w))}
console.log(bad?bad+' problems':'all clean');process.exit(bad?1:0);
