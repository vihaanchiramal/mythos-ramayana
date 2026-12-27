import subprocess,time
from playwright.sync_api import sync_playwright as P
sv=subprocess.Popen(['python3','-m','http.server','8131','-d','dist'],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL);time.sleep(1)
B='http://localhost:8131/'
with P() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':390,'height':800});g=c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)))
    g.goto(B+'index.html');g.evaluate('navigator.serviceWorker.ready.then(()=>1)');g.wait_for_timeout(500)
    g.locator('#app').screenshot(path='/tmp/a0.png')
    d=c.new_cdp_session(g);m=d.send('Page.getAppManifest');print('manifest errors',m['errors'],'installability',d.send('Page.getInstallabilityErrors'))
    sv.kill();sv.wait()
    for u in ('','index.html','play','play.html?teach&fast','hi/','hi/play.html','cards/nila.html','hi/quiz.html','rules.html','cards.html'):
        g.goto(B+u);g.wait_for_timeout(400);bad=g.evaluate("[...document.images].filter(i=>i.loading!='lazy'&&!i.naturalWidth).length");print('OFFLINE',u or '/',g.title(),'broken imgs',bad)
    g.goto(B+'hi/index.html');g.locator('#app').screenshot(path='/tmp/a1.png')
    # full offline game
    g.goto(B+'play.html');g.wait_for_timeout(500);g.screenshot(path='/tmp/a2.png');print('page errors',er)
