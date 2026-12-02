// usage: node snap.js page.html out.png W H
const {chromium}=require('playwright');(async()=>{const [,,p,o,w,h]=process.argv;const b=await chromium.launch();const pg=await b.newPage({viewport:{width:+w,height:+h}});await pg.goto('file://'+require('path').resolve(p));await pg.evaluate(()=>document.fonts.ready);await pg.waitForTimeout(300);await pg.screenshot({path:o});await b.close()})();
