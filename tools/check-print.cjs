const assert=require('node:assert/strict');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const puppeteer=require('puppeteer-core');
(async()=>{
 const browser=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files']});
 try{
 const page=await browser.newPage();
 await page.goto('file://'+process.cwd()+'/app/src/main/assets/writing_test_android.html');
 const value=await page.$eval('#bookChoice',s=>[...s.options].find(o=>o.textContent.includes('9급')).value);
 await page.select('#bookChoice',value);await page.click('#openSheet');
 assert.equal(await page.$$eval('#sheetLines li',r=>r.length),10);
 const ear=await page.$('#sheetLines li:nth-child(8) .sheetSentence');await ear.click();
 assert.equal(await page.$eval('#sheetLines li:nth-child(8) .spaceCue',e=>e.previousSibling.textContent),'귀');
 assert.match(await page.$eval('#sheetLines li:nth-child(8) .sheetTip',e=>e.textContent),/‘귀’ 뒤는 띄어요/);
 await page.evaluate(()=>{window.AndroidApp={printWorksheet:html=>{window.worksheet=html}}});
 for(const many of [false,true]){
 if(many)await page.evaluate(()=>{const l=document.querySelector('#sheetLines'),rows=[...l.children];for(let i=0;i<6;i++)for(const row of rows)l.append(row.cloneNode(true))});
 await page.click('#sheetPrint');
 const html=await page.evaluate(()=>window.worksheet);
 const print=await browser.newPage();await print.setContent(html);
 assert.equal(await print.$$eval('li',l=>l.length),many?70:10);assert.equal(await print.$('button'),null);
 const path='/tmp/worksheet.pdf';await print.pdf({path,preferCSSPageSize:true,printBackground:true});
 const pages=Number(execFileSync('pdfinfo',[path],{encoding:'utf8'}).match(/Pages:\s+(\d+)/)[1]);
 assert.ok(many?pages>1:pages===1);
 const content=execFileSync('pdftotext',['-layout',path,'-'],{encoding:'utf8'}).replace(/\s+/g,'');
 assert.ok(content.includes((many?'70':'10')+'.잊어버렸습니다.'),content);await print.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
