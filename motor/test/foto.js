const { chromium } = require('playwright'); const path=require('path');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1440,height:1400}}); p.on('pageerror',e=>console.error('HATA',e.message)); p.on('console',m=>console.log('log',m.text()));
await p.goto('file://'+path.resolve(process.argv[2]),{waitUntil:'load'}); await p.evaluate(()=>window.calistir());
await (await p.$('#c')).screenshot({path:process.argv[3]}); await b.close();})();
