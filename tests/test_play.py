# Checks saving, leaving, continuing in the other language, and that no card is lost on the way.
import subprocess,time,os
from playwright.sync_api import sync_playwright as P
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
STEP=open('tests/test_site.py').read().split("STEP='''")[1].split("'''")[0]
COUNT="()=>{const g=mythosGame;const s=new Set([...g.deck,...g.discard].map(c=>c.id));g.players.forEach(p=>{p.hand.forEach(c=>s.add(c.id));Object.values(p.circles).forEach(o=>{o.chars.forEach(c=>s.add(c.id));if(o.relic)s.add(o.relic.id)})});return s.size}"
sv=subprocess.Popen(['python3','-m','http.server','8154','-d','dist'],stderr=-3,stdout=-3);time.sleep(1);B='http://localhost:8154/'
try:
  with P() as p:
    b=p.chromium.launch();er=[]
    for t in range(6):
        c=b.new_context(viewport={'width':390,'height':844});g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)))
        g.goto(B+'play.html?fast');g.click('.num button:nth-child(2)');g.click('.setup .acts .btn:first-child');res="";jumps=seen=0
        for k in range(6000):
            if k-seen>6 and g.locator('.status .btn').count() and not g.locator('dialog').count():
                before=g.evaluate("[mythosGame.round,mythosGame.players[0].hand.map(c=>c.id).join()]")
                if jumps%2: g.goto(B+('hi/' if jumps%4==1 else '')+'play.html?fast')
                else: g.click('.bar .btn:last-child');g.locator('dialog .opts button').last.click()
                g.click('.resume .btn');g.wait_for_timeout(50);jumps+=1;seen=k
                assert before==g.evaluate("[mythosGame.round,mythosGame.players[0].hand.map(c=>c.id).join()]"),'changed on resume'
                assert g.evaluate(COUNT)==102,g.evaluate(COUNT)
            r=g.evaluate(STEP)
            if r.startswith(('WIN','STUCK')):res=r;break
            if r=='wait':g.wait_for_timeout(5)
        print('game',t,res or 'HUNG','resumed',jumps,'save cleared',g.evaluate("localStorage.getItem('mythos-game')===null"));c.close()
    # leave while the computer is moving, at normal speed
    g=b.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.goto(B+'play.html');g.click('.setup .acts .btn:first-child');g.wait_for_timeout(900)
    if g.locator('.status .btn').count(): g.click('.status .btn')
    g.wait_for_timeout(500);g.click('.bar .btn:last-child');g.click('dialog .speeds button:last-child');g.locator('dialog .opts button').last.click();g.wait_for_timeout(3000);print('left game, still on set-up:',g.locator('.setup h1').count()==1,'speed',g.evaluate("localStorage.getItem('mythos-pace')"))
    print('errors',er)
finally: sv.kill()
