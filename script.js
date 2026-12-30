// ---------- 3D world ----------
let blur=0, burst=()=>{}, grow=()=>{};
try{
const R=new THREE.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,1.5));
const S=new THREE.Scene(), C=new THREE.PerspectiveCamera(55,1,.1,200);
S.fog=new THREE.FogExp2(0xd8737c,.022);
// sky with golden-hour sun
S.add(new THREE.Mesh(new THREE.SphereGeometry(90,32,32),new THREE.ShaderMaterial({side:THREE.BackSide,fog:false,
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 p;void main(){vec3 d=normalize(p);float h=max(d.y,0.);vec3 c=mix(vec3(1.,.72,.46),vec3(.86,.38,.48),smoothstep(0.,.18,h));c=mix(c,vec3(.17,.08,.33),smoothstep(.15,.65,h));float s=max(dot(d,normalize(vec3(.22,.09,-1.))),0.);c+=vec3(1.,.8,.5)*(pow(s,900.)*1.2+pow(s,30.)*.45);gl_FragColor=vec4(c,1.);}'})));
const sun=new THREE.DirectionalLight(0xffb464,1.25);sun.position.set(4,3,-6);S.add(sun);
S.add(new THREE.HemisphereLight(0xffd9c0,0x4a1e55,.75));const pl=new THREE.PointLight(0xfff0dd,.9,20);pl.position.set(-3,4,4);S.add(pl);
// sculpted heart
const h=new THREE.Shape();h.moveTo(0,-1.5);h.bezierCurveTo(-.4,-1,-1.8,-.2,-1.8,.65);h.bezierCurveTo(-1.8,1.7,-.45,1.9,0,.95);h.bezierCurveTo(.45,1.9,1.8,1.7,1.8,.65);h.bezierCurveTo(1.8,-.2,.4,-1,0,-1.5);
const hg=new THREE.ExtrudeGeometry(h,{depth:.25,bevelEnabled:true,bevelThickness:.45,bevelSize:.22,bevelSegments:12,curveSegments:40});hg.center();
const hm=new THREE.MeshStandardMaterial({color:0xe83e64,roughness:.25,metalness:.35,emissive:0x4a0820});
const heart=new THREE.Mesh(hg,hm), mirror=new THREE.Mesh(hg,hm);S.add(heart,mirror);
// soft glow sprite, reused for haze and particles
const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const tex=new THREE.CanvasTexture(cv);
const haze=[];for(let i=0;i<16;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xffb58a,opacity:.13,depthWrite:false,blending:THREE.AdditiveBlending}));
 s.position.set(Math.random()*30-15,Math.random()*2-1.4,-Math.random()*22);s.scale.set(10,3.5,1);S.add(s);haze.push(s);}
// water: displacement-mapped, see-through so the mirrored heart shows as a reflection
const U={t:{value:0}};
const sea=new THREE.Mesh(new THREE.PlaneGeometry(120,120,160,160),new THREE.ShaderMaterial({uniforms:U,transparent:true,
 vertexShader:'uniform float t;varying float w;varying vec3 p;void main(){vec3 q=position;w=sin(q.x*1.3+t)*.07+sin(q.y*2.1+t*1.4)*.05+sin((q.x+q.y)*.6-t*.7)*.09;q.z+=w;p=(modelMatrix*vec4(q,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
 fragmentShader:'varying float w;varying vec3 p;void main(){float d=length(p-cameraPosition);vec3 c=mix(vec3(.2,.07,.27),vec3(.9,.45,.45),smoothstep(5.,45.,d));c+=vec3(1.,.7,.4)*smoothstep(.07,.19,w)*.45*exp(-abs(p.x-p.z*-.22)*.25);gl_FragColor=vec4(c,mix(.68,1.,smoothstep(6.,30.,d)));}'}));
sea.rotation.x=-Math.PI/2;sea.position.y=-1.1;S.add(sea);
// particles: fireflies and bursts
const N=600,pos=new Float32Array(N*3),vel=[];
for(let i=0;i<N;i++){pos.set([Math.random()*24-12,Math.random()*10-2,-Math.random()*18+4],i*3);vel.push([0,.004+Math.random()*.008,0]);}
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));
S.add(new THREE.Points(pg,new THREE.PointsMaterial({map:tex,color:0xffd59a,size:.16,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})));
burst=()=>{for(let i=0;i<220;i++){const a=Math.random()*6.28,b=Math.random()*3.14-1.57,s=.06+Math.random()*.1,y=heart.position.y;pos.set([0,y,0],i*3);vel[i]=[Math.cos(a)*Math.cos(b)*s,Math.sin(b)*s,Math.sin(a)*Math.cos(b)*s];}blur=.86;};
let size=.6;grow=v=>size=.6+v*.06;
// motion blur: blend each frame with the previous one
let A,B,O;const q=new THREE.Scene(),oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mix=new THREE.ShaderMaterial({uniforms:{a:{value:null},b:{value:null},k:{value:0}},vertexShader:V,fragmentShader:'uniform sampler2D a,b;uniform float k;varying vec2 u;void main(){gl_FragColor=mix(texture2D(a,u),texture2D(b,u),k);}'});
const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mix);q.add(quad);
const copy=new THREE.MeshBasicMaterial();
function size_(){const w=innerWidth,ht=innerHeight,p=R.getPixelRatio();R.setSize(w,ht,false);C.aspect=w/ht;C.updateProjectionMatrix();
 [A,B,O].forEach(r=>r&&r.dispose());[A,B,O]=[0,1,2].map(()=>new THREE.WebGLRenderTarget(w*p,ht*p));}
addEventListener('resize',size_);size_();
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let cur=.6;
(function loop(ms){const t=calm?0:ms/1000||0;U.t.value=t;cur+=(size-cur)*.04;
 const beat=1+Math.pow(Math.max(0,Math.sin(t*3.4)),12)*.08;
 heart.position.set(0,1.25+Math.sin(t*.8)*.15,0);heart.rotation.y=Math.sin(t*.5)*.7;heart.scale.setScalar(cur*beat);
 mirror.position.set(0,-2.2-heart.position.y,0);mirror.rotation.y=heart.rotation.y;mirror.scale.set(cur*beat,-cur*beat,cur*beat);
 C.position.set(Math.sin(t*.15)*1.2,1,8.5);C.lookAt(0,0,0);
 haze.forEach((s,i)=>s.position.x+=Math.sin(t*.2+i)*.004);
 if(!calm){for(let i=0;i<N;i++){const v=vel[i];for(let j=0;j<3;j++)pos[i*3+j]+=v[j];v[0]*=.98;v[2]*=.98;v[1]=v[1]*.98+.00012;if(pos[i*3+1]>9)pos[i*3+1]=-2;}pg.attributes.position.needsUpdate=true;}
 R.setRenderTarget(A);R.render(S,C);
 mix.uniforms.a.value=A.texture;mix.uniforms.b.value=B.texture;mix.uniforms.k.value=calm?0:blur;quad.material=mix;R.setRenderTarget(O);R.render(q,oc);
 copy.map=O.texture;quad.material=copy;R.setRenderTarget(null);R.render(q,oc);
 [B,O]=[O,B];blur*=.95;requestAnimationFrame(loop);})();
}catch(e){console.warn(e)}

// ---------- games ----------
const $=id=>document.getElementById(id),P=$('panel');
let stage=0;
const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function screen(title,text){P.innerHTML='';P.style.animation='none';P.offsetWidth;P.style.animation='';P.append(el('h2','',title),el('p','',text));
 $('dots').textContent=stage>0&&stage<5?[1,2,3,4].map(i=>i<=stage?'♥':'♡').join(''):'';grow(Math.min(stage,5));}
function next(label,fn){const b=el('button','go',label||'Keep going');b.onclick=fn||(()=>{stage++;burst();show()});P.append(b);b.scrollIntoView({block:'nearest'})}

function intro(){screen('Hi Mira','I miss you. So I made you a little world. Win all four games to open what’s inside my heart.');P.querySelector('h2').outerHTML='<h1>Hi Mira</h1>';next('Come in')}

function words(){const W=[['MISS','What I do every hour you’re not here.'],['SMILE','Yours is my favourite thing to look at.'],['HOME','What being with you feels like.'],['ALWAYS','How long I’m choosing you.']];let n=0;
 (function one(){const[w,clue]=W[n];screen('Unscramble us',`Word ${n+1} of ${W.length}`);
  const out=el('div','row'),tiles=el('div','row'),msg=el('p','','Tap the letters in order.');let got='';
  let mixd;do{mixd=shuffle([...w]).join('')}while(mixd===w);
  const reset=()=>{got='';out.textContent='';[...tiles.children].forEach(b=>{b.disabled=false;b.classList.remove('used')})};
  [...mixd].forEach(ch=>{const b=el('button','tile',ch);b.onclick=()=>{b.disabled=true;b.classList.add('used');got+=ch;out.append(el('button','tile',ch));
   if(got.length===w.length){if(got===w){msg.textContent=clue;burst();tiles.remove();clr.remove();next(++n<W.length?'Next word':'Next game',n<W.length?one:null)}else{msg.textContent='Almost, baby. Try again.';setTimeout(reset,600)}}};tiles.append(b)});
  const clr=el('button','tile','↺');clr.setAttribute('aria-label','Clear letters');clr.onclick=reset;
  P.append(out,tiles,msg,clr);clr.style.marginRight='10px';})()}

function lanterns(){screen('10 things I like about you','Here they are, Mira ❤️ Light every lantern.');
 const L=[
 "Your smile – It has a way of brightening my day without you even trying.",
 "Your eyes – I could get lost in them and never complain.",
 "Your caring nature – The little ways you check on me mean more than you realize.",
 "Your personality – I love how you can be sweet, playful and serious all at once.",
 "The way you express your feelings – You make it easy for me to understand what's in your heart.",
 "Your laugh – It's one of those sounds I could listen to all day.",
 "Your patience – Even when I'm not at my best, you still try to understand me.",
 "Your affection – I love the little moments when you remind me that you miss me.",
 "The way you appreciate me – You make me feel like the things I do for you actually matter.",
 "The way you make me feel – Loved, wanted, appreciated and genuinely happy to have you in my life."
];
 const row=el('div','row lamps'),msg=el('p','','Which one first?');let lit=0;
 L.forEach((t,i)=>{const b=el('button','lan',i+1);b.onclick=()=>{msg.textContent=(i+1)+'. '+t;burst();if(!b.classList.contains('lit')){b.classList.add('lit');if(++lit===10)next('Next game')}};row.append(b)});P.append(row,msg)}

function catcher(){screen('Close the distance','Catch 12 hearts to bring me back to you.');
 const msg=el('p','','Distance left: 12 hearts'),f=el('div');f.id='field';P.append(msg,f);let left=12;
 const timer=setInterval(()=>{if(!f.isConnected||!left)return clearInterval(timer);const h=el('button','fall','♥');h.setAttribute('aria-label','Catch heart');h.style.left=Math.random()*82+'%';f.append(h);
  const a=h.animate([{top:'-60px'},{top:'240px'}],{duration:2600,fill:'forwards'});a.onfinish=()=>h.remove();
  h.onpointerdown=h.onclick=()=>{if(h.disabled||!left)return;h.disabled=true;h.remove();left--;blur=.6;msg.textContent=left?`Distance left: ${left} hearts`:'No distance left. I’m right here.';if(!left){clearInterval(timer);f.remove();burst();next('Last game')}}},520)}

function memory(){screen('Our little things','Find the pairs.');
 const g=el('div','grid'),msg=el('p','','');let open=[],found=0;
 const M={'☕':'Slow mornings with you.','🌙':'Late night talks, when neither of us wants to sleep.','🎶':'Every song that makes me think of you.','🌹':'Flowers I still owe you.','🍕':'Sharing food (you take the bigger half).','🤍':'Holding your hand.'};
 shuffle([...Object.keys(M),...Object.keys(M)]).forEach(s=>{const b=el('button','card','✦');b.onclick=()=>{if(open.length>1||b.classList.contains('open'))return;b.textContent=s;b.classList.add('open');open.push([b,s]);
  if(open.length<2)return;if(open[0][1]===s){msg.textContent=M[s];open=[];burst();if(++found===6)next('Open your letter')}else setTimeout(()=>{open.forEach(([c])=>{c.textContent='✦';c.classList.remove('open')});open=[]},800)};g.append(b)});P.append(g,msg);msg.style.marginTop='12px'}

function letter(){screen('Mira,','I miss you in the big ways and in the silly small ones. I miss your voice, your face, and the way ordinary things get better when you’re next to me. Distance can have the days, but it doesn’t get any of my heart. That’s already yours. I love you.');
 P.append(el('p','','Do you miss me too?'));const r=el('div','row'),y=el('button','go','Yes'),n=el('button','go','So much');
 y.onclick=n.onclick=()=>{burst();setTimeout(burst,600);setTimeout(burst,1200);screen('Then come here','Screenshot this and send it to me. It’s good for one very long hug, redeemable the moment I see you. ♥');next('Play again',()=>{stage=0;show()})};r.append(y,n);P.append(r)}

function show(){[intro,words,lanterns,catcher,memory,letter][stage]()}
const boot=d=>{stage=d.stage||0;show()};
window.claude?.hot?.snapshot(()=>({stage}));
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
