// mapa da rota: usado pelo CRM (index.html) e pela página do representante (rota.html)
// cidade = [nome, x, y, cor, importância (0 é a maior), contorno, estado], com x e y em km
const ROTA_COR=['#a9c232','#5a9df0','#ea80ba','#ffc24a','#35b9a6','#ff9d4a'],ROTA_DIA=['Segunda','Terça','Quarta','Quinta','Sexta'];
const rotaChave=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const rotaEsc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rotaNome=n=>String(n).split('/')[0];
// junta os estados do representante num mapa só; o x dos arquivos vem em km no equador e encolhe conforme a latitude
async function rotaCidades(ufs){const L=(await Promise.all(ufs.split(',').map(u=>fetch('rotas/'+u+'.json?v=3').then(r=>{if(!r.ok)throw 0;return r.json()}).then(l=>l.map(c=>[...c,u]))))).flat(),
 m=L.reduce((s,c)=>s+c[2],0)/L.length/110.9*Math.PI/180,k=Math.cos(m);
 return L.map(c=>[c[0],c[1]*k,c[2],c[3],c[4],c[5].replace(/(-?[\d.]+) (-?[\d.]+)/g,(_,x,y)=>(x*k).toFixed(1)+' '+y),c[6]])}
// a cidade é guardada como Nome/UF; as primeiras rotas têm só o nome
function rotaIndice(C){const m=new Map;C.forEach((c,i)=>{const k=rotaChave(c[0]);m.set(k+'/'+c[6],i);if(!m.has(k))m.set(k,i)});return n=>{const[a,u]=String(n).split('/'),k=rotaChave(a);return m.get(u?(ROTA_OUTRO[k+'/'+u]||k)+'/'+u:k)}}
// nomes escritos de outro jeito na lista de lojas
const ROTA_OUTRO={"brasopolis/MG":"brazopolis","donaeuzebia/MG":"donaeusebia","saotomedasletras/MG":"saothomedasletras","santaisabeldopara/PA":"santaizabeldopara","eldoradodoscarajas/PA":"eldoradodocarajas","saocaitano/PE":"saocaetano","parati/RJ":"paraty","assu/RN":"acu","balneariodepicarras/SC":"balneariopicarras","florinea/SP":"florinia","saovaleriodanatividade/TO":"saovalerio","coutodemagalhaes/TO":"coutomagalhaes"};
document.head.insertAdjacentHTML('beforeend',`<style>.rm{position:relative;background:#0b0b0e;border-radius:14px;overflow:hidden}.rm svg{display:block;width:100%;height:clamp(340px,58vh,560px);touch-action:none;cursor:grab}.rm .zm{position:absolute;right:10px;bottom:10px;display:flex;gap:6px}.rm .zm button{width:44px;height:44px;padding:0;font-size:22px}.rm path.c{stroke:#050506;stroke-width:1;vector-effect:non-scaling-stroke}.rm text{pointer-events:none;text-anchor:middle}.rm .lb{font:600 13px Archivo,sans-serif;fill:#fff;stroke:#050506;stroke-width:3.5px;paint-order:stroke}.rm .lb.f{font-size:15px;font-weight:800}.rm .num{font:800 14px Archivo,sans-serif;fill:#08080a;dominant-baseline:central}.rm .ln{fill:none;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}.rm .pt{fill:#ff3131;stroke:#fff;stroke-width:1.5px;pointer-events:none}.rm .on{fill:none;stroke:#ff3131;stroke-width:3px;pointer-events:none;transform-box:fill-box;transform-origin:center;animation:rping .9s ease-out both}.rm .fio{stroke:#ff3131;stroke-width:2.5px;pointer-events:none;animation:rsome 1.4s ease-in both}@keyframes rsome{40%{opacity:1}to{opacity:0}}@keyframes rping{from{transform:scale(.3);opacity:1}to{transform:scale(3.2);opacity:0}}</style>`);

// cidades até km de cada lado do caminho; nas pontas, só o entorno de 12 km. Devolve índice -> {km, d: dia, p: para nela, s: posição no caminho}
function rotaFaixa(C,R,K){const o=new Map,P=R.map(([c])=>C[c]);if(!P.length)return o;const ac=[0];for(let j=1;j<P.length;j++)ac[j]=ac[j-1]+Math.hypot(P[j][1]-P[j-1][1],P[j][2]-P[j-1][2]);
 C.forEach((c,i)=>{let m=null;const t=(km,d,s)=>{if(!m||km<m.km)m={km,d,p:false,s}};
  R.forEach(([,d],j)=>{const q=Math.hypot(c[1]-P[j][1],c[2]-P[j][2]),pt=j===0||j===P.length-1;if(q<=(pt?Math.min(12,K):K))t(q,d,ac[j])});
  for(let j=0;j<P.length-1;j++){const[,ax,ay]=P[j],[,bx,by]=P[j+1],dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;if(!l)continue;const u=((c[1]-ax)*dx+(c[2]-ay)*dy)/l;if(u<0||u>1)continue;const q=Math.hypot(c[1]-ax-u*dx,c[2]-ay-u*dy);if(q<=K)t(q,Math.round(R[j][1]+u*(R[j+1][1]-R[j][1])),ac[j]+u*(ac[j+1]-ac[j]))}
  const e=R.findIndex(r=>r[0]===i);if(e>=0)m={km:0,d:R[e][1],p:true,s:ac[e]};if(m)o.set(i,m)});return o}

// o = {rota(): [[índice, dia]], faixa(): Map ou null, sel(): índice ou null, toque(índice), passo(cidades, fim)}
function rotaMapa(cx,C,o){cx.classList.add('rm');cx.innerHTML='<svg role="group" aria-label="Mapa da rota"></svg><div class="zm"><button type="button" aria-label="Aproximar">+</button><button type="button" aria-label="Afastar">−</button></div>';
 const sv=cx.firstChild,v={x:0,y:0,k:1},pt=new Map,NS='http://www.w3.org/2000/svg',W=()=>sv.clientWidth||340,H=()=>sv.clientHeight||340;let mov=0,ult=null,qd=0,kt=0;
 sv.innerHTML='<g>'+C.map((c,i)=>`<path class="c" data-c="${i}" d="${c[5]}" fill="${ROTA_COR[c[3]]}"><title>${rotaEsc(c[0])}</title></path>`).join('')+'</g><g></g>';
 const [g,t]=sv.children,cs=g.children;
 const pinta=()=>{cancelAnimationFrame(qd);const px=c=>v.x+c[1]*v.k,py=c=>v.y+c[2]*v.k,R=o.rota(),P=R.map(([c])=>C[c]),ps=P.map(c=>[px(c),py(c)]),est=new Set(R.map(r=>r[0])),F=o.faixa(),sel=o.sel?.()??null;
  g.setAttribute('transform',`translate(${v.x} ${v.y}) scale(${v.k})`);
  for(let i=0;i<C.length;i++){const on=!F||F.has(i);cs[i].style.fill=on?'':'#26262c';cs[i].style.opacity=on&&F&&!est.has(i)&&sel!==i?(sel===null?.85:.4):1}
  let h='';if(ps.length>1)h+=`<polyline class="ln" points="${ps.join(' ')}" stroke="#050506" stroke-width="9"/><polyline class="ln vm" points="${ps.join(' ')}" stroke="#ff3131" stroke-width="5"/>`;
  if(F&&ps.length>1)h+=[...F.keys()].filter(i=>!est.has(i)).map(i=>`<circle class="pt" data-p="${i}" cx="${px(C[i])}" cy="${py(C[i])}" r="4"/>`).join('');
  const oc=ps.map(([x,y])=>[x-15,y-15,x+15,y+15]),cabe=(x,y,w)=>{const r=[x-w/2,y-13,x+w/2,y+5];if(r[0]<2||r[2]>W()-2||r[1]<2||r[3]>H()-2||oc.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]))return false;oc.push(r);return true};
  oc.push([W()-110,H()-60,W(),H()]);
  ps.forEach(([x,y],i)=>{h+=`<circle cx="${x}" cy="${y}" r="14" fill="#fff" stroke="#050506" stroke-width="3" pointer-events="none"/><text class="num" x="${x}" y="${y}">${i+1}</text>`;const n=P[i][0],w=n.length*8.6;for(const yy of[y-21,y+31])if(cabe(x,yy,w)){h+=`<text class="lb f" x="${x}" y="${yy}">${rotaEsc(n)}</text>`;break}});
  [...C.keys()].filter(i=>!est.has(i)&&C[i][4]<Math.max(14,25*v.k)).sort((a,b)=>C[a][4]-C[b][4]).forEach(i=>{const x=px(C[i]),y=py(C[i])-8,n=C[i][0];if(cabe(x,y,n.length*7.6+6))h+=`<text class="lb" x="${x}" y="${y}">${rotaEsc(n)}</text>`});
  t.innerHTML=h};
 const foca=(m=45)=>{const bb=g.getBBox();kt=Math.min(W()/(bb.width*1.04||1),H()/(bb.height*1.04||1));if(o.todo||o.rota().length<2){v.k=kt;v.x=W()/2-kt*(bb.x+bb.width/2);v.y=H()/2-kt*(bb.y+bb.height/2);return pinta()}let A=o.rota().map(r=>C[r[0]]);const xs=A.map(c=>c[1]),ys=A.map(c=>c[2]),n=m,a=Math.min(...xs)-n,b=Math.max(...xs)+n,c=Math.min(...ys)-n,d=Math.max(...ys)+n;v.k=Math.min(W()/(b-a),H()/(d-c));v.x=W()/2-v.k*(a+b)/2;v.y=H()/2-v.k*(c+d)/2;pinta()};
 const zoom=(f,x=W()/2,y=H()/2)=>{const k=Math.max(kt*.7,Math.min(9,v.k*f));f=k/v.k;v.x=x-(x-v.x)*f;v.y=y-(y-v.y)*f;v.k=k;pinta()};
 // a linha anda da saída ao destino, busca cada cidade e pinga quando chega
 const anda=()=>{pinta();const F=o.faixa(),ln=t.querySelector('.vm');if(!F||!ln)return;if(matchMedia('(prefers-reduced-motion:reduce)').matches){o.passo?.([...F.keys()],true);return}
  const T=ln.getTotalLength(),fila=[...F].sort((a,b)=>a[1].s-b[1].s),fim=fila.at(-1)[1].s,ms=Math.min(5000,1800+fila.length*55),el=(n,a)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);return e};
  const cab=el('circle',{class:'pt',r:8});ln.after(cab);ln.style.strokeDasharray=T;F.forEach((_,i)=>cs[i].style.fill='#26262c');t.querySelectorAll('[data-p]').forEach(e=>e.style.visibility='hidden');
  let ini,n=0;const passo=now=>{if(!ln.isConnected)return;ini??=now;const u=Math.min(1,(now-ini)/ms),p=ln.getPointAtLength(T*u);ln.style.strokeDashoffset=T*(1-u);cab.setAttribute('cx',p.x);cab.setAttribute('cy',p.y);
   while(n<fila.length&&(u===1||fila[n][1].s<=fim*u)){const i=fila[n++][0],x=v.x+C[i][1]*v.k,y=v.y+C[i][2]*v.k;cs[i].style.fill='';const d=t.querySelector(`[data-p="${i}"]`);if(d)d.style.visibility='';ln.before(el('line',{class:'fio',x1:p.x,y1:p.y,x2:x,y2:y}));t.append(el('circle',{class:'on',cx:x,cy:y,r:9}))}
   o.passo?.(fila.slice(0,n).map(f=>f[0]),u===1);if(u<1)qd=requestAnimationFrame(passo);else cab.remove()};qd=requestAnimationFrame(passo)};
 const loc=e=>{const r=sv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 sv.onpointerdown=e=>{pt.set(e.pointerId,loc(e));mov=pt.size>1?99:0;ult=null};
 sv.onpointermove=e=>{if(!pt.has(e.pointerId))return;const n=loc(e),a=pt.get(e.pointerId);pt.set(e.pointerId,n);if(pt.size===1){mov+=Math.hypot(n[0]-a[0],n[1]-a[1]);if(mov>8){try{sv.setPointerCapture(e.pointerId)}catch{}v.x+=n[0]-a[0];v.y+=n[1]-a[1];pinta()}}else{const[p,q]=[...pt.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(ult)zoom(d/ult,(p[0]+q[0])/2,(p[1]+q[1])/2);ult=d}};
 sv.onpointerup=sv.onpointercancel=e=>{if(!pt.delete(e.pointerId))return;ult=null;if(e.type==='pointerup'&&mov<=8&&!pt.size){const a=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('[data-c]');if(a&&sv.contains(a))o.toque(+a.dataset.c)}};
 sv.onpointerleave=e=>{if(mov<=8)pt.delete(e.pointerId)};
 sv.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom(e.deltaY<0?1.15:.87,...loc(e))},{passive:false});
 cx.querySelector('.zm').onclick=e=>{const b=e.target.closest('button');if(b)zoom(b.previousElementSibling?.667:1.5)};
 let lg=0;const ro=new ResizeObserver(([e])=>{const w=e.contentRect.width;if(!w||w===lg)return;const p=!lg;lg=w;if(!p)foca()});ro.observe(sv);
 return{pinta,foca,anda}}
