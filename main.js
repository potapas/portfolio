const $ = s=>document.querySelector(s);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const bar=$('.bar'), menu=$('.menu'), hero=$('.hero');
function openMenu(open){
  bar.classList.toggle('opened',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Закрыть меню':'Меню');
}
menu.onclick=()=>openMenu(!bar.classList.contains('opened'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))openMenu(false)});
bar.addEventListener('focusin',()=>bar.classList.remove('away'));
bar.addEventListener('focusout',e=>{if(!bar.contains(e.relatedTarget))openMenu(false)});
let previous=0;
window.addEventListener('scroll',()=>{
  const y=window.scrollY;
  if(Math.abs(y-previous)<7)return;
  bar.classList.toggle('away',y>135&&y>previous&&!bar.classList.contains('opened')&&!bar.matches(':focus-within'));
  previous=y;
},{passive:true});
hero.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||reduced.matches)return;
  hero.style.setProperty('--dx',(e.clientX/innerWidth-.5)*25+'px');
  hero.style.setProperty('--dy',(e.clientY/innerHeight-.5)*21+'px');
});
hero.onpointerleave=()=>{hero.style.removeProperty('--dx');hero.style.removeProperty('--dy')};
if(!reduced.matches&&'IntersectionObserver'in window){
 const show=new IntersectionObserver(records=>records.forEach(e=>{
   if(e.isIntersecting){
    e.target.animate([{opacity:.18,transform:'translateY(25px)'},{opacity:1,transform:'none'}],{duration:680,easing:'ease-out'});
    show.unobserve(e.target);
   }
 }));
 document.querySelectorAll('.reveal').forEach(el=>show.observe(el));
}
const ring=$('#ring'), scene=$('.scene'), current=$('.current'), list=$('#index'),gallery=$('#gallery'), modal=$('#detail');
const slides=projects.flatMap((p,index)=>p.carouselLabels
 ? p.carouselLabels.map((label,j)=>({index,src:p.images[j],title:p.title+' · '+label,fit:j===0}))
 : [{index,src:p.carouselCover||p.images[0],title:p.title}]);
const n=slides.length, slots=n>=8?n:n*Math.ceil(10/n), step=2*Math.PI/slots;
const wrap=i=>((i%n)+n)%n;
let pos=0, target=0, raf=0, dragging=false;
$('#galleryNote').textContent=galleryNote;
function elem(tag,cls='',label=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=label;return e;
}
function picture(path,alt){
 const img=new Image();img.loading='lazy';img.draggable=false;img.alt=alt;img.src=path;return img;
}
const cards=Array.from({length:slots},(_,i)=>{
 const project=slides[i%n], card=elem('button','card');
 card.tabIndex=-1;card.setAttribute('aria-label',project.title);
 card.append(picture(project.src,''));
 if(projects[project.index].slug==='yugra')card.classList.add('yugraCover');
 if(project.fit)card.classList.add('layoutPreview');
 card.onclick=()=>openCase(project.index);
 ring.append(card);return card;
});
projects.forEach((p,i)=>{
 const b=elem('button','listItem');
 b.append(picture(p.listCover||p.images[0],''),elem('span','',p.title),elem('span','small',p.type));
 b.onclick=()=>openCase(i);list.append(b);
});
function draw(){
 const w=ring.offsetWidth,r=w*.57/Math.tan(step/2);
 cards.forEach((el,i)=>{
   const a=(i-pos)*step,cos=Math.cos(a);
   el.style.transform='rotateY('+a+'rad) translateZ('+r+'px)';
   el.style.filter='brightness('+(cos<0?.145: .55+.45*cos)+')';
   el.style.pointerEvents=cos>.01?'auto':'none';
   el.setAttribute('aria-hidden',String(cos<=0));
 });
 const title=slides[wrap(Math.round(pos))].title;
 if(current.textContent!==title)current.textContent=title;
}
function animate(){
 raf=0;
 if(dragging)return;
 pos+=(target-pos)*.135;
 if(Math.abs(target-pos)<.001||reduced.matches)pos=target;
 draw();
 if(pos!==target)raf=requestAnimationFrame(animate);
}
function move(t){target=Math.round(t);if(!raf)raf=requestAnimationFrame(animate)}
$('#prev').onclick=()=>move(target-1);$('#next').onclick=()=>move(target+1);
current.onclick=()=>openCase(slides[wrap(Math.round(pos))].index);
scene.onkeydown=e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(target+(e.key==='ArrowRight'?1:-1))}
 if(e.key==='Enter'||e.key===' '){e.preventDefault();current.click()}
};
let startX,anchor,pointer=null,skipClick=false;
scene.onpointerdown=e=>{
 if(e.button!==0||pointer!==null)return;
 startX=e.clientX;anchor=pos;pointer=e.pointerId;skipClick=false;
};
scene.onpointermove=e=>{
 if(e.pointerId!==pointer)return;
 const dx=e.clientX-startX;
 if(!dragging&&Math.abs(dx)<6)return;
 if(!dragging){scene.setPointerCapture(pointer);dragging=true;skipClick=true;scene.classList.add('drag')}
 pos=anchor-dx/ring.offsetWidth;draw();
};
function finish(e){
 if(pointer!==e.pointerId)return;
 pointer=null;
 if(dragging){dragging=false;scene.classList.remove('drag');move(pos);setTimeout(()=>skipClick=false,70)}
}
window.addEventListener('pointerup',finish);
window.addEventListener('pointercancel',finish);
scene.addEventListener('click',e=>{if(skipClick){e.stopPropagation();e.preventDefault()}},true);
let wheelSum=0,lastWheel=0;
scene.addEventListener('wheel',e=>{
 if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;
 e.preventDefault();wheelSum+=e.deltaX;
 if(Math.abs(wheelSum)>28&&performance.now()-lastWheel>280){move(target+Math.sign(wheelSum));wheelSum=0;lastWheel=performance.now()}
},{passive:false});
function switchView(useList){
 gallery.hidden=useList;list.hidden=!useList;
 $('#galleryMode').setAttribute('aria-pressed',String(!useList));
 $('#listMode').setAttribute('aria-pressed',String(useList));
 if(!useList)draw();
}
$('#galleryMode').onclick=()=>switchView(false);
$('#listMode').onclick=()=>switchView(true);
new ResizeObserver(draw).observe(ring);
draw();
const zoom=$('#zoom');
function inspectable(src,alt){
 const btn=elem('button','inspect');
 btn.setAttribute('aria-label','Увеличить — '+alt);
 const img=picture(src,alt);
 btn.append(img);
 btn.onclick=()=>{
   const large=zoom.querySelector('img');
   large.src=src;large.alt=alt;
   zoom.querySelector('p').textContent=alt;
   zoom.showModal();
 };
 return btn;
}
zoom.onclick=()=>zoom.close();
function showLayouts(on){
 $('#mounted').setAttribute('aria-pressed',String(!on));
 $('#layouts').setAttribute('aria-pressed',String(on));
 modal.classList.toggle('showPlans',on);
}
$('#mounted').onclick=()=>showLayouts(false);
$('#layouts').onclick=()=>showLayouts(true);
function caseSection({title,text,items}){
 const section=elem('section','story');
 if(title){
   const head=elem('div','storyHead');
   head.append(elem('h3','',title),elem('p','',text));
   section.append(head);
 }
 const grid=elem('div','storyGrid count'+items.length);
 items.forEach(([n,name,size,layouts])=>{
   const fig=elem('figure');
   const frame=elem('div','frame');
   const photo=inspectable('bal/photo-'+n+'.webp',name+' после монтажа');
   const plans=elem('div','plans plans'+layouts.length);
   layouts.forEach(([number,label])=>plans.append(inspectable('bal/layout-'+number+'.webp','Макет · '+label)));
   const caption=elem('figcaption');
   caption.append(elem('span','',name),elem('span','',size));
   frame.append(photo,plans);fig.append(frame,caption);grid.append(fig);
 });
 section.append(grid);return section;
}
function openCase(index,replace=false){
 const url='#project/'+projects[index].slug;
 if(replace)history.replaceState(history.state,'',url);
 else history.pushState({fromPage:true},'',url);
 route();
}
const previewResize=new ResizeObserver(entries=>{
 for(const entry of entries){
   const frame=entry.target.querySelector('iframe');
   frame.style.transform='scale('+entry.contentRect.width/Number(frame.width)+')';
 }
});
function route(){
 previewResize.disconnect();
 const key=location.hash.slice(9);
 const i=projects.findIndex(p=>location.hash.startsWith('#project/')&&(p.slug===key||p.aliases?.includes(key)));
 if(i>=0&&projects[i].slug!==key)history.replaceState(history.state,'','#project/'+projects[i].slug);
 if(i===-1){if(modal.open)modal.close();return}
 const p=projects[i];
 const heading=$('#projectTitle');
 if(p.headerLogo){
   const logo=new Image();
   logo.src=p.headerLogo;
   logo.alt=p.title;
   logo.className='caseLogo';
   heading.replaceChildren(logo);
 }else{
   heading.textContent=p.title;
 }
 const description=$('#description');
 description.textContent=p.description;
 if(p.website){
   const link=elem('a','pill projectWebsite','Открыть сайт школы');
   link.href=p.website;
   link.target='_blank';
   link.rel='noopener';
   description.append(document.createElement('br'),link);
 }
 $('#type').textContent=p.type;
 modal.classList.toggle('singleWork',Boolean(p.artwork));
 const full=Boolean(p.sections);
 modal.classList.toggle('feature',full||Boolean(p.comparison||p.captions));
 $('#caseTools').hidden=!full;
 if(full){
   $('.pdfLink').href=p.pdf;
   $('#visuals').replaceChildren(...p.sections.map(caseSection));
   showLayouts(false);
 }else if(p.captions){
   const series=elem('div','photoSeries');
   p.images.forEach((src,j)=>series.append(inspectable(src,p.captions[j])));
   $('#visuals').replaceChildren(series);
   if(p.sitePreview){
     const preview=elem('section','schoolPreview');
     preview.append(elem('h3','','Сайт школы'));
     const views=elem('div','schoolScreens');
     for(const [label,width,height] of [['Десктоп',1440,960],['Мобильная версия',390,844]]){
       const figure=elem('figure');
       const screen=elem('div','schoolScreen');
       screen.style.aspectRatio=width+'/'+height;
       const frame=elem('iframe');
       frame.src=p.sitePreview;
       frame.title=label+' · STEEZ86';
       frame.tabIndex=-1;
       frame.setAttribute('inert','');
       frame.width=width;
       frame.height=height;
       screen.append(frame);
       previewResize.observe(screen);
       figure.append(screen,elem('figcaption','',label));
       views.append(figure);
     }
     preview.append(views);
     $('#visuals').prepend(preview);
   }
 }else if(p.artwork){
   const view=inspectable(p.artwork,p.title+' · '+p.type);
   const original=elem('a','pdfLink','Открыть в полном размере');
   original.href=p.artwork;original.target='_blank';original.rel='noopener';
   $('#visuals').replaceChildren(view,original);
 }else if(p.comparison){
   const pair=elem('div','comparison');
   for(const [src,label] of p.comparison){
     const figure=elem('figure');
     figure.append(inspectable(src,label),elem('figcaption','',label));
     pair.append(figure);
   }
   $('#visuals').replaceChildren(pair);
 }else $('#visuals').replaceChildren(...p.images.map(src=>picture(src,p.title)));
 $('#another').onclick=()=>openCase((i+1)%projects.length,true);
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;$('#close').focus({preventScroll:true});
}
function closeCase(){
 if(history.state?.fromPage)history.back();
 else {modal.close();location.hash='projects'}
}
$('#close').onclick=closeCase;
modal.oncancel=e=>{e.preventDefault();closeCase()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&bar.classList.contains('opened')){openMenu(false);menu.focus()}});
window.addEventListener('hashchange',route);
route();
