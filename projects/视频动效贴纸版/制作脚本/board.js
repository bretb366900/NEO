const {chromium}=require('playwright');const fs=require('fs');
const DUR=+process.argv[2]||4.58, mode=process.argv[3]||'frames';
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1440,height:1080}});pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('file://'+__dirname+'/board.html');await pg.evaluate(()=>Promise.all([document.fonts.load('900 30px NSC','小罗'),document.fonts.load('700 20px NSC','罗'),document.fonts.load('800 20px BC','9')]));
fs.mkdirSync(__dirname+'/bf',{recursive:true});
const times=mode==='preview'?[0.4,1.2,2.4,2.95,3.6,4.4]:Array.from({length:Math.round(DUR*30)},(_,i)=>i/30);
for(const [i,t] of times.entries()){const d=await pg.evaluate(t=>{draw(t);return document.getElementById('c').toDataURL('image/png')},t);fs.writeFileSync(`${__dirname}/bf/${mode==='preview'?'p':'f'}${String(i).padStart(4,'0')}.png`,Buffer.from(d.split(',')[1],'base64'))}
await b.close()})();
