import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('dist'),output='qa/evidence';await mkdir(output,{recursive:true});
const data={schemaVersion:1,cards:[
 {id:'rm-000001',type:'word',front:'reluctant',back:'気が進まない',note:'be reluctant to do',tags:['英語'],reversible:true,revision:1},
 {id:'rm-000002',type:'usage',front:'prevent A (　) doing',back:'from',note:'Aが〜するのを妨げる',tags:['英語'],reversible:false,revision:1},
 {id:'rm-000003',type:'phrase',front:'in terms of',back:'〜の観点から',tags:['英語'],reversible:true,revision:1}
].map(c=>({...c,createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-01T00:00:00Z'}))};
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname;if(p==='/data/cards.json'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));return}const path=resolve(root,'.'+(p==='/'?'/index.html':p));if(!path.startsWith(root+'/')){res.writeHead(403).end();return}res.setHeader('Content-Type',mime[extname(path)]||'text/plain');res.end(await readFile(path))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});const report=[];
try{
for(const width of [320,390,768,1280]){
 const context=await browser.newContext({viewport:{width,height:850}});const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.getByRole('heading',{name:'復習',exact:true}).waitFor();
 const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+width);
 await noOverflow();await page.screenshot({path:output+'/home-'+width+'.png'});
 await page.getByRole('navigation').getByRole('button',{name:'一覧暗記'}).click();await page.locator('[data-card]').first().waitFor();
 const cell=page.locator('[data-card="rm-000001"] .cell').nth(1);assert.ok(await cell.getByRole('button',{name:'答えを表示'}).isVisible());await cell.getByRole('button',{name:'答えを表示'}).click();await cell.getByRole('button',{name:'覚えていなかった'}).click();await page.waitForFunction(()=>document.querySelector('[data-card="rm-000001"] button[aria-label="覚えていなかった"]').getAttribute('aria-pressed')==='true');
 await noOverflow();await page.screenshot({path:output+'/list-'+width+'.png'});
 await page.getByRole('button',{name:'左を隠す'}).click();await page.waitForFunction(()=>document.querySelectorAll('[data-card]').length===2);assert.equal(await page.locator('[data-card="rm-000002"]').count(),0);
 await page.getByRole('button',{name:'右を隠す'}).click();await page.waitForFunction(()=>document.querySelectorAll('[data-card]').length===3);
 await page.getByRole('navigation').getByRole('button',{name:'カード',exact:true}).click();await page.getByRole('button',{name:'復習を始める'}).click();await page.locator('.flash').waitFor();assert.ok(await page.getByRole('button',{name:'○ 覚えていた'}).isDisabled());await page.locator('.flash').click();await page.getByRole('button',{name:'○ 覚えていた'}).click();await page.waitForFunction(()=>document.querySelector('.study')?.textContent.includes('○ 1'));
 await noOverflow();await page.screenshot({path:output+'/card-'+width+'.png'});
 await page.reload();await page.getByRole('heading',{name:'復習',exact:true}).waitFor();await page.getByRole('navigation').getByRole('button',{name:'カード',exact:true}).click();await page.locator('.flash').waitFor();assert.ok(await page.getByRole('button',{name:'○ 覚えていた'}).isDisabled());await page.getByRole('button',{name:'取り消し'}).click();await page.waitForFunction(()=>document.querySelector('.study')?.textContent.includes('○ 0'));
 await page.getByRole('button',{name:'終了',exact:true}).click();await page.getByRole('heading',{name:'復習完了'}).waitFor();
 await page.getByRole('navigation').getByRole('button',{name:'教材'}).click();await page.getByText('8 pt',{exact:true}).waitFor();await noOverflow();
 await page.evaluate(()=>navigator.serviceWorker.ready);await context.setOffline(true);await page.reload();await page.getByRole('heading',{name:'復習',exact:true}).waitFor();await page.getByRole('navigation').getByRole('button',{name:'一覧暗記'}).click();await page.locator('[data-card]').first().waitFor();assert.equal(await page.locator('[data-card]').count(),3);
 assert.deepEqual(errors,[]);report.push({width,status:'PASS',checks:['home','list reveal and rating','reverse filter','card reveal and rating','session reload','undo','shared points','offline','no horizontal overflow','no pageerror']});await context.close();
}
}finally{await writeFile(output+'/report.json',JSON.stringify(report,null,2));await browser.close();server.close()}
