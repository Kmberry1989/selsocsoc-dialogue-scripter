const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}), headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
    await page.route(/^https?:/, route => route.abort());
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    // Serve the real entry document in memory on browsers that disable file URLs.
    const entry = 'http://127.0.0.1/index.html';
    await page.route(entry, route => route.fulfill({path: path.resolve(__dirname, '../index.html')}));
    await page.goto(entry);
    const visibleText = (sel)=>page.locator(sel).innerText();
    await page.locator('#previewBtn').click();
    for(let i=0;i<4;i++)await page.locator('#previewNext').click();
    assert.equal(await page.locator('#previewNext').isDisabled(),true);
    await page.locator('#previewChoices button').nth(1).click();
    assert.match(await visibleText('#previewLine'),/keys, kettle/);
    await page.locator('#previewBack').click();
    assert.match(await visibleText('#previewLine'),/neighbors make the place/);
    await page.locator('#previewChoices button').first().click();
    assert.match(await visibleText('#previewLine'),/scenic route/);
    await page.locator('#previewNext').click();
    assert.equal(await visibleText('#previewSpeaker'),'Scene complete');
    await page.locator('#previewBack').click();
    assert.match(await visibleText('#previewLine'),/scenic route/);
    await page.locator('#previewRestart').click();
    assert.match(await visibleText('#previewLine'),/Right on time/);
    await page.locator('[data-close="previewModal"]').click();
    const scene = {id:'qa',title:'QA fixture',category:'Daily life',location:'Town',trigger:'',summary:'',nodes:[
      {id:'a',line:'Hello :)',speaker:'Gideon',advance:'choice',next:'b',choices:[{label:'Finish',next:''},{label:'Missing',next:'ghost'}]},
      {id:'b',line:'Unreachable',speaker:'Gideon',advance:'tap',next:'b',choices:[]}
    ]};
    async function importPack(scenes){await page.locator('#fileInput').setInputFiles({ name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,scenes}))});}
    await importPack([scene]);
    await page.waitForFunction(()=>document.querySelector('#sceneTitle').value==='QA fixture');
    await page.locator('#statusText').click();
    assert.match(await visibleText('#validationList'),/missing choice 2 destination ghost/);
    assert.match(await visibleText('#validationList'),/unreachable beats: b/);
    await page.locator('[data-close="checksModal"]').click();
    await page.locator('#downloadBtn').click();
    assert.equal(await page.locator('#checksModal').isVisible(),true);
    await page.locator('[data-close="checksModal"]').click();
    await page.locator('#previewBtn').click();
    assert.equal(await visibleText('#previewLine'),'Hello');
    await page.locator('#previewChoices button').first().click();
    assert.equal(await visibleText('#previewSpeaker'),'Scene complete');
    await page.locator('#previewBack').click();
    await page.locator('#previewChoices button').nth(1).click();
    assert.equal(await visibleText('#previewSpeaker'),'Broken branch');
    await page.locator('[data-close="previewModal"]').click();
    await importPack([scene,scene]);
    await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Duplicate or invalid scene ID'));
    assert.equal(await page.locator('#sceneTitle').inputValue(),'QA fixture');
    await page.locator('.choice-next').nth(1).selectOption('b');
    await page.locator('#statusText').click();assert.match(await visibleText('#validationList'),/no route to an ending from b/);
    await page.locator('[data-close="checksModal"]').click();
    const download=page.waitForEvent('download');
    await page.locator('#downloadBtn').click();const dl=await download;
    const f=await dl.path(),pack=JSON.parse(require('fs').readFileSync(f,'utf8'));
    assert.equal(pack.scenes[0].nodes[0].choices[1].next,'b');
    assert.equal(pack.scenes[0].nodes[0].line,'Hello :)');
    assert.equal(errors.length,0,errors.join('\n'));
    console.log('PASS: explicit branch choices, reverse history, restart, terminal choice, broken link checks, unreachable detection, duplicate import protection, cycle warning and JSON export');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
