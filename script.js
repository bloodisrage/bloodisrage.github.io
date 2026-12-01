'use strict';
let reviews=[];
try {
  reviews=JSON.parse(document.getElementById('review-data').textContent).map(r=>({
    ...r, title:String(r.title||'Untitled'), director:String(r.director||'Unknown'),
    genres:Array.isArray(r.genres)?r.genres.map(String):[],
    rating:Number.isFinite(Number(r.rating))?Math.min(5,Math.max(0,Math.round(Number(r.rating)*2)/2)):0,
    published:String(r.published||''), excerpt:String(r.excerpt||'')
  })).sort((a,b)=>b.published.localeCompare(a.published));
} catch (error) {
  console.error('Review data could not be loaded. Make sure GitHub Pages is building the site with Jekyll.',error);
  document.getElementById('review-grid').textContent='Reviews could not be loaded. Please try again later.';
  throw error;
}
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateLabel=value=>new Date(value+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
const routeFor=r=>'#review/'+encodeURIComponent(r.id);
function rating(r){return `<span class="rating" aria-label="${esc(r.rating)} out of 5 stars">${esc(Number.isInteger(r.rating)?r.rating:r.rating.toFixed(1))}<span aria-hidden="true"> / 5</span></span>`;}
function art(r){return `<div class="art${r.image?' has-image':''}" aria-hidden="true" ${r.image?'data-image="'+esc(r.image)+'"':''}><div class="art-placeholder"><span>${esc(r.year)}</span><span class="art-title">${esc(r.title)}</span></div></div>`;}
function applyImages(root){root.querySelectorAll('[data-image]').forEach(el=>{let url;try{url=new URL(el.dataset.image,document.baseURI);if(!['http:','https:','file:'].includes(url.protocol))throw Error();}catch{el.classList.remove('has-image');return;}const img=new Image();img.alt='';img.decoding='async';img.onload=()=>{el.append(img);el.classList.add('loaded');};img.onerror=()=>el.classList.remove('has-image');img.src=url.href;});}
const search=$('search-input'),genre=$('genre-filter'),sort=$('sort-filter');
[...new Set(reviews.flatMap(r=>r.genres))].sort().forEach(g=>{const opt=document.createElement('option');opt.value=g;opt.textContent=g;genre.append(opt);});
function renderArchive(){const q=search.value.trim().toLowerCase().replace(/[\[\]]/g,'').replace(/\s+/g,' ');const filtered=reviews.filter(r=>(genre.value==='all'||r.genres.includes(genre.value))&&[r.title,r.year,r.director,...r.genres,r.excerpt].join(' ').toLowerCase().includes(q));filtered.sort((a,b)=>sort.value==='highest'?b.rating-a.rating||b.published.localeCompare(a.published):sort.value==='oldest'?a.published.localeCompare(b.published):sort.value==='title'?a.title.localeCompare(b.title):b.published.localeCompare(a.published));$('result-line').classList.toggle('hidden',!q&&genre.value==='all'&&sort.value==='newest');$('result-count').textContent=`${filtered.length} of ${reviews.length} reviews`; $('reset-filters').classList.toggle('hidden',!q&&genre.value==='all'&&sort.value==='newest');$('review-grid').innerHTML=filtered.length?`<ul class="title-list">${filtered.map(r=>`<li><a href="${routeFor(r)}">${esc(r.title)}${r.year?` <span class="release-year">[${esc(r.year)}]</span>`:''}</a></li>`).join('')}</ul>`:'<p class="empty">'+(reviews.length?'No reviews match your search.':'No reviews have been published yet.')+'</p>';}
search.addEventListener('input',renderArchive);genre.addEventListener('change',renderArchive);sort.addEventListener('change',renderArchive);$('reset-filters').addEventListener('click',()=>{search.value='';genre.value='all';sort.value='newest';renderArchive();search.focus();});
function renderRoute(){let hash=location.hash.slice(1)||'home';
if(['entry','menu','main'].includes(hash))hash='home';
// Legacy #reviews and #search links still open the same archive.
renderArchive();
let id='';try{if(hash.startsWith('review/'))id=decodeURIComponent(hash.slice(7));}catch{}const isArticle=hash.startsWith('review/'),isAbout=hash==='about';$('home-view').classList.toggle('hidden',isArticle||isAbout);$('article-view').classList.toggle('hidden',!isArticle);$('about-view').classList.toggle('hidden',!isAbout);document.querySelectorAll('[data-nav]').forEach(a=>{const active=a.dataset.nav===(isArticle?'reviews':hash);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});document.title='BLOODARCHIVE — Film Journal';if(isArticle){const r=reviews.find(r=>r.id===id);if(r){document.title=r.title+' — BLOODARCHIVE';$('article-view').innerHTML=`<a href="#home" class="text-button">← Back to reviews</a><div class="eyebrow accent" style="margin-top:30px">Review · ${esc(dateLabel(r.published))}</div><h1>${esc(r.title)} <span class="muted" style="font-size:.55em">(${esc(r.year)})</span></h1><div class="meta muted">Directed by ${esc(r.director)} · ${esc(r.genres.join(' · '))}</div><div style="margin-top:14px">${rating(r)}</div>${r.image?art(r):''}<p class="lede">${esc(r.excerpt)}</p><div class="article-body">${r.bodyHtml||''}</div>${r.sample?'<p class="demo-note">Sample review and rating for the prototype — replace with your own writing.</p>':''}<div class="article-foot"><a class="button secondary" href="#home">Back to the archive ←</a></div>`;applyImages($('article-view'));}else{$('article-view').innerHTML='<h1>Review not found.</h1><a class="button secondary" href="#home">Back to reviews</a>';}window.scrollTo(0,0);}else{window.scrollTo(0,0);if(hash==='search')search.focus({preventScroll:true});}document.body.classList.toggle('home-mode',hash==='home');}
window.addEventListener('hashchange',renderRoute);$('year').textContent=new Date().getFullYear();$('sample-status').classList.toggle('hidden',!reviews.some(r=>r.sample));$('about-sample-note').classList.toggle('hidden',!reviews.some(r=>r.sample));renderArchive();renderRoute();
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();$('main').focus();});

document.querySelector('.brand').addEventListener('click',()=>{search.value='';genre.value='all';sort.value='newest';renderArchive();});
