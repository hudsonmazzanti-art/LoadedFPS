const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:390,height:844}});
p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,900)));p.on('console',m=>{if(m.type()!='log')console.log(m.type(),m.text().slice(0,900))});
await p.goto('file:///home/user/jackpot/dist/dev.html');const t=Date.now();try{await p.waitForFunction(()=>window.G,null,{timeout:80000});console.log('ready',Date.now()-t)}catch(e){console.log('no G after 80s')}await b.close()})()
