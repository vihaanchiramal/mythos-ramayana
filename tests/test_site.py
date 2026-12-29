import subprocess,time,re,os,glob,random
from playwright.sync_api import sync_playwright
sv=subprocess.Popen(['python3','-m','http.server','8125','-d','dist'],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL);time.sleep(1)
B='http://localhost:8125/'
STEP='''()=>{const d=document.querySelector('dialog[open]');const R=a=>a[Math.floor(Math.random()*a.length)];
if(d){if(mythosGame.over&&d.querySelector('.acts')&&!d.querySelector('.show')&&!d.querySelector('.opts'))return 'WIN '+d.querySelector('h2').textContent;
 const ps=[...d.querySelectorAll('.picks button.card')];if(ps.length){const ok=d.querySelector('.acts .btn');let k=0;while(ok.disabled&&k++<60)R(ps.filter(x=>x.getAttribute('aria-pressed')=='false')).click();if(ok.disabled)return 'STUCK';ok.click();return 'pick'}
 const s=d.querySelector('.show');if(s){const b=d.querySelectorAll('.acts .btn');b[0].click();return 'play'}
 const o=[...d.querySelectorAll('.opts .btn')];if(o.length){R(o).click();return 'opt'}const b=[...d.querySelectorAll('.btn')];b[b.length-1].click();return 'close'}
const gl=document.querySelector('.hand .glow');if(gl){const t=document.querySelector('.coach p').textContent;gl.click();return 'glow '+t.slice(0,60)}
const e=document.querySelector('.status .btn');if(!e)return 'wait';
const c=[...document.querySelectorAll('.hand .card:not(.no)')];if(c.length&&Math.random()<.95){R(c).click();return 'open'}e.click();return 'end'}'''
def run(g,maxk=9000):
    w=0;log=[]
    for k in range(maxk):
        r=g.evaluate(STEP)
        if r.startswith('glow'): log.append(r[5:])
        if r.startswith(('WIN','STUCK')): return r,k,log
        w=w+1 if r=='wait' else 0
        if r=='wait': g.wait_for_timeout(5)
        if w>400: return 'HUNG',k,log
    return 'LONG',k,log
try:
  with sync_playwright() as p:
    b=p.chromium.launch();err=[]
    def new(w=1280,h=850):
      g=b.new_page(viewport=dict(width=w,height=h));g.on('pageerror',lambda x:err.append(str(x)));g.on('response',lambda r:err.append(f'{r.status} {r.url}') if r.status>=400 else None);return g
    for pre in ('','hi/'):
      for z in range(3):
        g=new();g.goto(B+pre+'play.html?teach&fast');r=run(g);print(pre,'lesson',r[0],r[1],len(r[2]))
        if z==0: print(r[2])
        g.close()
    for n,hum in ((2,1),(3,2),(4,1),(5,5),(6,2)):
      g=new();g.goto(B+'hi/play.html?fast');g.click(f'.num button:nth-child({n-1})')
      for i in range(n): g.locator('.seat select').nth(i).select_option('p' if i<hum else 'c')
      g.click('.setup .acts .btn:first-child');r=run(g);print('hi',n,hum,r[0],r[1],'missing',g.evaluate('[...(window.MYTHOS_MISSING||[])]'));g.close()
    g=new();g.goto(B+'hi/quiz.html');g.click('#go')
    for i in range(10): g.locator('.ans button').nth(random.randrange(4)).click();g.click('.why .btn')
    print(g.inner_text('.q'),g.evaluate('[...(window.MYTHOS_MISSING||[])]'))
    g.goto(B+'hi/cards.html');g.fill('#find','hanuman');print('search latin in hi',g.locator('.card:visible').count());g.fill('#find','हनुमान');print(g.locator('.card:visible').count())
    g.goto(B+'hi/cards/pratiharataram.html');print('say visible',g.is_visible('.say'));g.click('.say');g.click('.lang');print(g.url)
    g.goto(B+'feedback.html')
    for f in g.locator('fieldset').all(): f.locator('input').first.check()
    print('form valid',g.evaluate("document.querySelector('form').checkValidity()"),g.locator('fieldset').count())
    bad=set()
    for f in glob.glob('dist/**/*.html',recursive=True):
      s=open(f).read();ids=set(re.findall(r'id="([^"]+)"',s))
      for u in re.findall(r'(?:href|src|action)="([^"]+)"',s):
        if u.startswith(('http','mailto:')): continue
        q,_,h=u.partition('#');q=q.split('?')[0]
        if not q: 
          if h and h not in ids: bad.add((f,u))
          continue
        t=('dist'+q) if q.startswith('/') else os.path.normpath(os.path.join(os.path.dirname(f),q))
        if not os.path.exists(t): bad.add((f,u))
        elif h and 'cards.html' in q and f'id="{h}"' not in open(t).read(): bad.add((f,u))
    print('broken',bad)
    for nm,w,h in (('d',1280,850),('m',390,844)):
      g=new(w,h)
      for pre in ('','hi/'):
        for u in ('index','story','cards','family-tree','journey','tellings','rules','play','feedback','making-of','cards/jatayu','cards/varunastra'):
          g.goto(B+pre+u+'.html');g.wait_for_timeout(120);ov=g.evaluate('document.documentElement.scrollWidth-innerWidth')
          if ov>0: err.append(f'{nm} {pre}{u} overflow {ov}')
          g.screenshot(path=f"/tmp/mythos-t-{nm}-{'hi' if pre else 'en'}-{u.replace('/','_')}.png",full_page=u in('family-tree','journey') and nm=='d')
        g.goto(B+pre+'play.html?teach');g.wait_for_selector('.coach');g.screenshot(path=f"/tmp/mythos-t-{nm}-{'hi' if pre else 'en'}-teach.png")
    print('errors',err)
finally: sv.kill()
