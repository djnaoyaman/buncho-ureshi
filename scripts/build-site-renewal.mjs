import {execFileSync} from 'node:child_process';
import {readdir} from 'node:fs/promises';
// Add an isolated editorial layer AFTER the unchanged legacy/game build.
// Never rewrite an existing runtime/asset file: /game keeps its exact document and dependency graph.
import {cp,readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {PAGE_CATALOG,BASE_PATH} from '../src/metadata.js';
import {photos,birdVideo} from '../src/data/photos.js';
import {articles} from '../site/articles.js';
import {quizzes} from '../src/data/quizzes.js';
import {esc} from '../src/visuals.js';
import {renderHome} from '../site/home.js';
import {renderOmochi} from '../site/omochi.js';
import {renderEncyclopedia,renderEncyclopediaChapters,renderArticleBase,renderEditorialArticle} from '../site/encyclopedia.js';
const hash=b=>createHash('sha256').update(b).digest('hex');
const baseline=JSON.parse(await readFile('site/game-protected-baseline.json','utf8'));
async function assertGame(){for(const [path,expected]of Object.entries(baseline.files)){if(hash(await readFile('dist/'+path))!==expected)throw Error('Protected game/shared output changed: '+path);}}
const measurement={changed:{},removed:{},added:{}};
for(const [path,expected] of Object.entries(baseline.files)){
 try{const actual=hash(await readFile('dist/'+path));if(actual!==expected)measurement.changed[path]=actual;}
 catch(error){if(error.code!=='ENOENT')throw error;measurement.removed[path]=expected;}
}
for(const name of await readdir('dist/game-fast/src')){
 const path='game-fast/src/'+name;
 if(/^chunk-.*[.]js$/.test(name)&&!Object.hasOwn(baseline.files,path))measurement.added[path]=hash(await readFile('dist/'+path));
}
console.log('PARENT_TODAY_BYTES '+JSON.stringify(measurement));
console.log('PARENT_TODAY_SOURCE '+JSON.stringify({
 before:hash(execFileSync('git',['show','9a8a25cb98794f998795c72fed715d169850f730:src/game.js'],{maxBuffer:2000000})),
 after:hash(await readFile('src/game.js'))
}));
throw Error('Measurement only. This draft cannot publish.');
await assertGame();
await mkdir('dist/site',{recursive:true});
for(const file of ['articles.js','home.js','renewal.css','hero.webp','feather.svg','brush.svg','encyclopedia.js','encyclopedia.css','omochi.js','omochi.css'])await cp('site/'+file,'dist/site/'+file);
const assetVersions=Object.fromEntries(await Promise.all(['hero.webp','feather.svg','brush.svg'].map(async file=>[file,hash(await readFile('site/'+file)).slice(0,12)])));
const versionAssets=html=>html.replace(/site\/(hero\.webp|feather\.svg|brush\.svg)(?![?\w])/g,(_,file)=>`site/${file}?v=${assetVersions[file]}`);
const css=await readFile('site/renewal.css'),home=await readFile('site/home.js');
const version=hash(Buffer.concat([css,home,await readFile('site/hero.webp')])).slice(0,12);
let app=await readFile('dist/src/app.js','utf8');
// Keep the non-game document's site dependencies in its static graph so
// loading the game graph never delays the start of these requests.
const siteImports = [...app.matchAll(/^  import\("([^"]+)"\),$/gm)];
if (siteImports.length !== 8) throw Error('Review the site dependency list');
app = siteImports.map(([,path]) => `import "${path}";\n`).join('') + app;
const articleVersion=hash(await readFile('site/articles.js')).slice(0,12);
const originalArticlesVersion=hash(await readFile('dist/src/data/articles.js')).slice(0,12);
await writeFile('dist/site/articles.js',(await readFile('site/articles.js','utf8')).replace('../src/data/articles.js',`../src/data/articles.js?v=${originalArticlesVersion}`));
app=app.replace(/from ["']\.\/data\/articles\.js(?:\?[^"']*)?["']/,`from "../site/articles.js?v=${articleVersion}"`);
app=app.replace(/from ["']\.\/home\.js(?:\?[^"']*)?["']/,`from "../site/home.js?v=${version}"`);
const encyclopediaModule=await readFile('site/encyclopedia.js','utf8');
const encyclopediaCSS=await readFile('site/encyclopedia.css','utf8');
const encyclopediaVersion=hash(encyclopediaModule+encyclopediaCSS).slice(0,12);
app=`import {renderEncyclopedia,renderEncyclopediaChapters,renderArticleBase,renderEditorialArticle} from "../site/encyclopedia.js?v=${encyclopediaVersion}";\n`+app;
app=app.replace('view = encyclopedia();','view = renderEncyclopedia({articles,photos,url,esc});');
app=app.replace('view = article(a);','view = renderEditorialArticle(a,renderArticleBase(a,{articles,photos,url,esc,birdVideo,favorites}),{articles,photos,url,esc});');
app=app.replace('filtered.map(articleCard).join("") ||', '(category === "all" && !q.trim() ? renderEncyclopediaChapters({articles,photos,url,esc}) : filtered.map(articleCard).join("")) ||');
app=app.replace('document.querySelector("#article-grid").innerHTML =','document.querySelector("#article-grid").classList.toggle("article-grid", category !== "all" || !!q.trim());\n    document.querySelector("#article-grid").innerHTML =');
const omochiVersion=hash((await readFile('site/omochi.js','utf8'))+(await readFile('site/omochi.css','utf8'))).slice(0,12);
app=`import {renderOmochi} from "../site/omochi.js?v=${omochiVersion}";\n`+app;
app=app.replace('view = omochi();',`view = renderOmochi({url,cssVersion:'${omochiVersion}'});`);
// Site-only: a native TOC history step must not replace its current article DOM.
const articleRender='function render(route) {';
const replaceSiteView='  main.innerHTML = view;';
const handleHistory='window.addEventListener("popstate", () => {';
for(const needle of [articleRender,replaceSiteView,handleHistory]){
 if(app.split(needle).length!==2)throw Error('Site article history insertion point changed: '+needle);
}
app=app.replace(articleRender,'let renderedArticleDocument=null;\n'+articleRender);
app=app.replace(replaceSiteView,replaceSiteView+'\n  renderedArticleDocument = main.querySelector(".encyclopedia-story") ? location.pathname + location.search : null;');
app=app.replace(handleHistory,handleHistory+'\n  if (renderedArticleDocument === location.pathname + location.search) return;');
await writeFile('dist/src/site-app.js',app);
const legacyHomeVersion=hash(await readFile('dist/src/home.js')).slice(0,12);
await writeFile('dist/site/home.js',versionAssets(home.toString().replace('../src/home.js',`../src/home.js?v=${legacyHomeVersion}`)));
const url=(p='')=>BASE_PATH+p;
const image=id=>{const p=photos.find(p=>p.id===id)||photos[0];return `<img src="${url(p.src.replace(/^\//,''))}" alt="${esc(p.alt)}" width="960" height="720" loading="lazy">`;};
const original=await readFile('dist/index.html','utf8');
const atlas=original.match(/<section class="section art-atlas-section"[^>]*>([\s\S]*?)<\/section>/)?.[1]||'';
for(const route of [...PAGE_CATALOG.map(p=>p[0]),'404.html'].filter(p=>p!=='game/')){
 const path='dist/'+(route.endsWith('.html')?route:route+'index.html');let html=await readFile(path,'utf8');
 html=html.replace('<html lang="ja"','<html data-site-renewal="1" lang="ja"').replace('</head>',`<link rel="stylesheet" href="site/renewal.css?v=${version}"><link rel="stylesheet" href="site/encyclopedia.css?v=${encyclopediaVersion}"></head>`).replace(/src="src\/app\.js\?([^\"]*)"/,(_,query)=>`src="src/site-app.js?${query}-${version}-${encyclopediaVersion}-${omochiVersion}-${articleVersion}"`);
 if(route==='')html=html.replace(/(<div class="art-static-home" data-static-content>)[\s\S]*?(<\/div><noscript>)/,`$1${renderHome({photos,articles,quizzes,url,image,atlasDoor:()=>atlas,esc})}$2`);
 if(route==='encyclopedia/'){
  const editorial=renderEncyclopedia({articles,photos,url,esc}).replace('<div id="article-grid"></div>',`<div id="article-grid">${renderEncyclopediaChapters({articles,photos,url,esc})}</div>`);
  html=html.replace(/(<div class="page-content" data-static-content>)[\s\S]*?(<\/div><noscript>)/,`$1${editorial}$2`);
 }
 if(route==='omochi/')html=html.replace(/(<div class="page-content" data-static-content>)[\s\S]*?(<\/div><noscript>)/,`$1${renderOmochi({url,cssVersion:omochiVersion,interactive:false})}$2`);
 const articleData=articles.find(a=>route===`encyclopedia/${a.id}/`);
 if(articleData){const ctx={articles,photos,url,esc,birdVideo};const editorial=renderEditorialArticle(articleData,renderArticleBase(articleData,ctx),ctx);html=html.replace(/(<div class="page-content" data-static-content>)[\s\S]*?(<\/div><noscript>)/,`$1${editorial}$2`);}
 await writeFile(path,versionAssets(html));
}
await assertGame();
console.log(`Renewed ${PAGE_CATALOG.length-1} non-game pages + 404. ${Object.keys(baseline.files).length} protected game/shared files byte-identical.`);
