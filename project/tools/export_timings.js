// Exports src/timings.js → out/timings.json (used by the audio generator and docs)
const fs=require('fs'),path=require('path');const window={};eval(fs.readFileSync(path.resolve(__dirname,'../src/timings.js'),'utf8'));
fs.mkdirSync(path.resolve(__dirname,'../out'),{recursive:true});
fs.writeFileSync(path.resolve(__dirname,'../out/timings.json'),JSON.stringify({timings:window.TIMINGS,texts:window.TEXTS},null,1));console.log('ok');
