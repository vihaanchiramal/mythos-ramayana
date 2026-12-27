import json,re,os,shutil,html,glob,subprocess
import numpy as np
from PIL import Image
from content import *
import hi1,hi2,extra,trees
from keys import keys
O='dist';shutil.rmtree(O,ignore_errors=True)
for d in ('','cards','hi','hi/cards','img','img/s','fonts','css','js'): os.makedirs(f'{O}/{d}',exist_ok=True)
raw={(r['k'],r['i']):r for r in json.load(open('raw/cards.json'))}
slug=lambda s:re.sub(r'[^a-z0-9]+','-',s.lower().replace("'",'')).strip('-')
e=html.escape
MADE_BY=open('made_by.txt').read().strip() if os.path.exists('made_by.txt') else ''
def art(src,name):
    os.makedirs('raw/web',exist_ok=True)
    if not os.path.exists(f'raw/web/{name}.webp'):
        im=Image.open(f'raw/art/{src}.png');a=np.asarray(im).max(axis=2)
        rows=np.where((a>60).mean(axis=1)>.5)[0];cols=np.where((a>60).mean(axis=0)>.5)[0]
        im=im.crop((cols[0],rows[0],cols[-1]+1,rows[-1]+1)).resize((900,600),Image.LANCZOS)
        im.save(f'raw/web/{name}.webp',quality=80,method=6);im.resize((420,280),Image.LANCZOS).save(f'raw/web/{name}-s.webp',quality=76,method=6)
    shutil.copy(f'raw/web/{name}.webp',f'{O}/img/{name}.webp');shutil.copy(f'raw/web/{name}-s.webp',f'{O}/img/s/{name}.webp')
F={f[0]:dict(id=f[1],name=f[0],color=f[2],need=f[3],intro=f[4]) for f in FAM}
cards=[]
for n,(name,title,where,story) in CH.items():
    r=raw[('c',n)];g=lambda k:FIX.get((n,k),r[k]).replace('’',"'");s=slug(name)
    c=dict(kind='char',slug=s,name=name,title=title,family=F[r['fam']]['id'],copies=1,color=F[r['fam']]['color'],where=where,story=story,bio=g('bio'),known=g('known'),conn=g('conn'),dyk=g('dyk'),art=n not in NOART)
    if c['art']: art(f'c{n:02d}',s)
    cards.append(c)
TC={'Astra':'#004a94','Shastra':'#1f5f78','Vara':'#2f5d0c','Shapa':'#a8420a','Epic Action':'#3a1a0e'}
for s,name,ty,cp,rule,tm,where,story,a in PW:
    if a: art(a,s)
    cards.append(dict(kind='power',slug=s,name=name,type=ty,copies=cp,rule=rule,react=tm=='react',where=where,story=story,color=TC[ty],art=bool(a)))
W={'akshaya-tunira':[f['id'] for f in F.values() if f['id']!='vahanas'],'ramas-signet-ring':[f['id'] for f in F.values()],'shiva-dhanush':['mithila','ayodhya'],'sitas-chudamani':['mithila','lanka']}
for s,name,works,where,story,a in RL:
    art('w%02d'%int(a[1]),s);cards.append(dict(kind='relic',slug=s,name=name,type='Divine Relic',copies=2,rule='Takes the place of one missing character. Use it in: '+works[0].lower()*(works.startswith('Any'))+works[0]*(not works.startswith('Any'))+works[1:]+'.',works=W[s],where=where,story=story,color='#8a6a14',art=True))
SH={'agneyastra':'Opponent discards 2 random cards','brahmastra':'Opponent discards 1 character from hand','varunastra':'Cancel a power used on you','vayavyastra':"Remove 1 character from an opponent's circle",'narayanastra':'Take any discarded card','vajra':'Steal 1 random card','satyavanta':'Take a discarded character','satyakirti':'Take a used power. Draw 1','pratiharataram':"Stop a removal and keep the attacker's card",'kaikeyis-two-boons':'Draw 2. An opponent draws 1','indras-boon-to-hanuman':'Play a used power now, free','suryas-boon-to-hanuman':'Draw 1 card','gautamas-curse-on-indra':'Opponent: only 1 play, no relics. Draw 1','gautamas-curse-on-ahalya':'Opponent cannot play characters. Draw 1','sages-curse-on-hanuman':'Opponent gives up 1 laid character','jatayus-last-stand':'Protect your circles. Draw 1','the-burning-of-lanka':'Every opponent discards 1','rama-setu':'Lay up to 2 characters'}
for c in cards:
    if c['kind']=='power': c['short']=SH[c['slug']]
for s,n,w,*_ in RL: next(c for c in cards if c['slug']==s)['short']=w
assert sum(c['copies'] for c in cards)==102

import copy
ORDER_F=[f[1] for f in FAM];EN=cards
def hindi(c):
    c=copy.deepcopy(c);s=c['slug'];c['en']=c['name']
    if c['kind']=='char':
        n=next(k for k,v in CH.items() if slug(v[0])==s);c['name'],c['title'],c['bio'],c['known'],c['conn'],c['dyk'],c['story']=hi1.CHH[n]
    elif c['kind']=='power': c['name'],c['short'],c['rule'],c['story']=hi2.PWH[s];c['type']=hi2.TYPE[c['type']]
    else: c['name'],c['short'],c['story']=hi2.RLH[s];c['type']=hi2.TYPE['Divine Relic'];c['rule']='एक अनुपस्थित पात्र की जगह लेती है। प्रयोग: '+c['short']+'।'
    c['where']=hi2.where(c['where']);return c
for c in cards: c['en']=c['name'];c['tid']=c.get('family') or slug(c['type'])
HI=[hindi(c) for c in cards];HN={c['slug']:c['name'] for c in HI}
TT=lambda *a:a[L]
def famL(): return [dict(f,name=TT(f['name'],hi2.FAMH[f['id']][0]),intro=TT(f['intro'],hi2.FAMH[f['id']][1])) for f in F.values()]
LOTUS='<svg viewBox="0 0 120 70" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><path d="M60 8c13 14 13 34 0 50-13-16-13-36 0-50Z"/><path d="M60 58c-2-18-12-32-28-38-1 20 10 34 28 38Zm0 0c2-18 12-32 28-38 1 20-10 34-28 38Z"/><path d="M60 58C48 46 28 40 10 42c8 13 28 20 50 16Zm0 0c12-12 32-18 50-16-8 13-28 20-50 16Z"/></g></svg>'
def linker():
    AL={c['name'].split(' (')[0]:c['slug'] for c in cards if c['kind']=='char'}
    if L==0:
        AL.update({'Rama':'shree-rama','Sita':'sita-mata','Indrajit':'indrajit-meghanada','Pushpaka':'pushpaka-vimana'})
        for k in ("Indra's Chariot","Ravana's War Chariot","Meghanad's War Chariot","Shree Rama","Sita Mata","Pushpaka Vimana"): AL.pop(k)
        b=r'\b(%s)\b'
    else:
        for k in ('श्रीराम','सीता माता','पुष्पक विमान','इंद्र का रथ','रावण का युद्ध रथ','मेघनाद का युद्ध रथ'): AL.pop(k)
        AL.update({'राम':'shree-rama','सीता':'sita-mata','पुष्पक':'pushpaka-vimana'});b='(?<![\u0900-\u097f])(%s)(?![\u0900-\u097f])'
    return AL,re.compile(b%'|'.join(sorted(map(re.escape,AL),key=len,reverse=True)))
def link(t,me,pre):
    seen={me}
    def f(m):
        s=AL[m[1]]
        if m[1]=='वाली' and re.search(r'[\u0900-\u097f](ने|ों) $',m.string[:m.start()]): return m[0]
        if s in seen: return m[0]
        seen.add(s);return f'<a href="{pre}cards/{s}.html">{m[0]}</a>'
    return RX.sub(f,e(t,quote=False)),[s for s in seen if s!=me]
# pre: path to this language's root. root: path to the site root (images, css)
def pic(c,root,small=True,lazy=True):
    if not c['art']: return f'<div class="art none">{LOTUS}<span>{TT("Artwork coming soon","चित्र जल्द आएगा")}</span></div>'
    return f'<div class="art"><img src="{root}img/{"s/" if small else ""}{c["slug"]}.webp" alt="{e(TT("Illustration for ","चित्र: ")+c["name"])}" width="{420 if small else 900}" height="{280 if small else 600}"{" loading=lazy" if lazy else ""}></div>'
def coll(n): return TT(f'Collect {n}',f'{n} जुटाएँ')
def card(c,pre,lazy=True):
    root=pre+('../' if L else '')
    line=c['title'] if c['kind']=='char' else c['short'];foot=fid[c['family']]['name'] if c['kind']=='char' else c['type']
    col=f'<small>{coll(fid[c["family"]]["need"])}</small>' if c['kind']=='char' else (f'<small>{TT("Reactive","जवाबी")}</small>' if c.get('react') else '')
    hay=e(' '.join([c['name'],c['en'],c.get('title',''),foot,c['tid']]).lower())
    return f'<a class="card" style="--c:{c["color"]}" href="{pre}cards/{c["slug"]}.html" data-s="{hay}"><span class="plate{" long" if len(c["name"])>17 else ""}">{e(c["name"])}</span>{pic(c,root,True,lazy)}<span class="line">{e(line)}</span><span class="foot">{e(foot)}{col}</span></a>'
def page(path,title,desc,body,js='',cls='',sub=None):
    d=path.count('/');pre='../'*d;root=pre+('../' if L else '')
    NAV=[('story.html',TT('Story','कथा')),('cards.html',TT('Cards','पत्ते')),('rules.html',TT('Rules','नियम')),('play.html',TT('Play','खेलें')),('quiz.html',TT('Quiz','प्रश्नोत्तरी')),('making-of.html',TT('Making of','खेल कैसे बना'))]
    SUB=[('story.html',TT('Seven books','सात काण्ड')),('family-tree.html',TT('Family tree','वंशवृक्ष')),('journey.html',TT("Rama's journey",'राम की यात्रा')),('tellings.html',TT('Different tellings','अलग-अलग रूप'))]
    subs=[h for h,_ in SUB]
    cur=lambda h:h==path or (h=='cards.html' and path.startswith('cards/')) or (h=='story.html' and path in subs)
    nav=''.join(f'<a href="{pre}{h}"{" aria-current=page" if cur(h) else ""}>{t}</a>' for h,t in NAV)
    other=(root+path) if L else (pre+'hi/'+path)
    sw=f'<a class="lang" href="{other}" lang="{TT("hi","en")}" hreflang="{TT("hi","en")}">{TT("हिन्दी","English")}</a>'
    if path in subs: body=body.replace('<div class="wrap">','<div class="wrap"><nav class="sub-nav" aria-label="'+TT('About the story','कथा के बारे में')+'">'+''.join(f'<a href="{h}"{" aria-current=page" if h==path else ""}>{t}</a>' for h,t in SUB)+'</nav>',1)
    made=(TT(f' Made by {e(MADE_BY)}.',f' निर्माता: {e({"Vihaan":"विहान"}.get(MADE_BY,MADE_BY))}।')) if MADE_BY else ''
    foot=TT(f'<p>MYTHOS, the Ramayana Edition.{made} A set-collection card game inspired by games like Monopoly Deal, and not connected with them.</p><p>Stories follow Valmiki\'s Ramayana unless a page says that a detail comes from a later telling.</p>',f'<p>MYTHOS, रामायण संस्करण।{made} यह समूह जुटाने वाला पत्तों का खेल है। इसकी प्रेरणा Monopoly Deal जैसे खेलों से मिली है, पर उनसे इसका कोई संबंध नहीं है।</p><p>कथाएँ वाल्मीकि रामायण के अनुसार हैं। जहाँ कोई बात बाद की रचना से आई है, वहाँ यह बताया गया है।</p>')
    foot+=f'<p><a href="{pre}feedback.html">{TT("Tell us what you thought of the game","बताइए, खेल कैसा लगा")}</a></p><p><a href="{pre}privacy.html">{TT("Privacy","निजता")}</a></p>'
    H=f"""<!doctype html><html lang="{TT('en','hi')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(title)} | MYTHOS</title><meta name="description" content="{e(desc)}"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta name="theme-color" content="#000000"><link rel="icon" href="{root}img/icon.svg" type="image/svg+xml"><link rel="manifest" href="{root}{TT('app','app-hi')}.webmanifest"><link rel="apple-touch-icon" href="{root}img/icon-180.png"><meta name="apple-mobile-web-app-title" content="MYTHOS"><link rel="alternate" hreflang="{TT('hi','en')}" href="{other}"><link rel="stylesheet" href="{root}css/style.css"></head><body class="{cls}"><a class="skip" href="#main">{TT('Skip to content','मुख्य सामग्री पर जाएँ')}</a><header class="top"><a class="logo" href="{pre}index.html">MYTHOS</a><nav aria-label="{TT('Main','मुख्य')}">{nav}{sw}</nav></header><main id="main">{body}</main><footer class="end">{foot}</footer>{js}<script src="{root}js/app.js"></script></body></html>"""
    open(f'{O}/{"hi/" if L else ""}{path}','w').write(H)
def S(*n): return ''.join(f'<script src="{"../" if L else ""}js/{x}.js"></script>' for x in n)
btn=lambda h,t,q=0:f'<a class="btn{" quiet" if q else ""}" href="{h}">{t}</a>'
for L in (0,1):
    cards=(EN,HI)[L];by={c['slug']:c for c in cards};FL=famL();fid={f['id']:f for f in FL};AL,RX=linker();NC=len(cards)
    row=lambda ss,p='':f'<div class="row">{"".join(card(by[s],p) for s in ss)}</div>'
    # home
    page('index.html',TT('A Ramayana card game','रामायण का पत्तों वाला खेल'),TT('Play MYTHOS, a card game about the Ramayana, and read the story behind every card.','MYTHOS खेलें, रामायण पर बना पत्तों का खेल, और हर पत्ते के पीछे की कथा पढ़ें।'),f"""<section class="hero"><div class="say-h"><h1>{TT('The Ramayana, dealt one card at a time','रामायण, <span style="white-space:nowrap">एक-एक</span> पत्ते में')}</h1><p>{TT('Gather the families of the epic, call on divine weapons, and be the first to complete three Story Circles.','रामायण के परिवार जुटाएँ, दिव्य अस्त्रों को बुलाएँ और सबसे पहले तीन कथा-चक्र पूरे करें।')}</p><p class="acts">{btn('play.html',TT('Play the game','खेल शुरू करें'))}{btn('play.html?teach',TT('Teach me to play','मुझे खेलना सिखाएँ'),1)}</p></div><div class="fan">{"".join(card(by[s],"",False) for s in ['sita-mata','brahmastra','shree-rama','rama-setu','hanuman'])}</div></section>
<section class="wrap"><h2>{TT('Nine families to collect','जुटाने के लिए नौ परिवार')}</h2><p class="lead">{TT('Every character belongs to one family. Open a family to meet its people.','हर पात्र एक परिवार का है। किसी परिवार को खोलकर उसके लोगों से मिलें।')}</p><div class="fams">{"".join(f'<a href="cards.html#{f["id"]}" style="--c:{f["color"]}"><b>{f["name"]}</b><span>{f["intro"]}</span></a>' for f in FL)}</div></section>
<section class="band"><div class="wrap two"><div><h2>{TT('Ready in two minutes','दो मिनट में तैयार')}</h2><p>{TT('Draw 2 cards, play up to 2, and keep no more than 7. Complete 3 families to win. That is most of what you need to know.','2 पत्ते लें, 2 तक चलाएँ और 7 से अधिक न रखें। 3 परिवार पूरे करके जीतें। बस इतना जानना लगभग काफ़ी है।')}</p><p class="acts">{btn('rules.html',TT('Read the rules','नियम पढ़ें'))}{btn('quiz.html',TT('Take the quiz','प्रश्नोत्तरी खेलें'),1)}</p></div><div><h2>{TT('More than fits on a card','पत्ते से कहीं अधिक')}</h2><p>{TT(f'The cards are kept short so that they are easy to read while playing. Here, all {NC} designs have a fuller story. You can also explore the family tree, follow the journey on a map and compare three great tellings.',f'खेलते समय पढ़ने में आसानी हो, इसलिए पत्तों पर कम लिखा है। यहाँ सभी {NC} पत्तों की पूरी कथा है। आप वंशवृक्ष देख सकते हैं, मानचित्र पर यात्रा के साथ चल सकते हैं और तीन महान रचनाओं की तुलना कर सकते हैं।')}</p><p class="acts">{btn('family-tree.html',TT('Family tree','वंशवृक्ष'),1)}{btn('journey.html',TT('Journey map','यात्रा का मानचित्र'),1)}{btn('tellings.html',TT('Different tellings','अलग-अलग रूप'),1)}</p></div></div></section>
<section class="wrap" id="app"><div class="two"><div><h2>{TT('Keep it as an app','इसे ऐप की तरह रखें')}</h2><p>{TT('Put MYTHOS on your phone or computer. After the first visit, the game, the rules and the card stories also work without internet.','MYTHOS को अपने फ़ोन या कंप्यूटर पर रखें। पहली बार खोलने के बाद खेल, नियम और पत्तों की कथाएँ बिना इंटरनेट के भी चलती हैं।')}</p><p><button class="btn" id="install" type="button" hidden>{TT('Install the app','ऐप इंस्टॉल करें')}</button></p></div><div><p><b>{TT('Android:','एंड्रॉइड:')}</b> {TT('open this site in Chrome, tap the three-dot menu, then Install app or Add to Home screen.','यह साइट क्रोम में खोलें, तीन बिंदुओं वाला मेनू दबाएँ, फिर ऐप इंस्टॉल करने या होम स्क्रीन पर जोड़ने का विकल्प चुनें।')}</p><p><b>{TT('iPhone or iPad:','आईफ़ोन या आईपैड:')}</b> {TT('open it in Safari, tap Share, then Add to Home Screen.','इसे सफ़ारी में खोलें, शेयर दबाएँ, फिर होम स्क्रीन पर जोड़ें।')}</p></div></div></section>""",cls='home')
    # story
    ks=[(TT(k[0],h[0]),TT(k[1],h[1]),TT(k[2],h[2]),k[3]) for k,h in zip(KANDA,hi2.KH)]
    page('story.html',TT('The story in seven books','सात काण्डों में कथा'),TT('The Ramayana told briefly in its seven kandas, with links to the characters.','सात काण्डों में संक्षिप्त रामायण, पात्रों के लिंक के साथ।'),f"""<div class="wrap"><h1>{TT('The story in seven books','सात काण्डों में कथा')}</h1><p class="lead">{TT('The Ramayana is divided into seven kandas, or books. Here is each one in short, with some of the cards you will meet there.','रामायण सात काण्डों में बँटी है। यहाँ हर काण्ड संक्षेप में है, और वहाँ मिलने वाले कुछ पत्ते भी।')}</p>{"".join(f'<section class="kanda"><h2>{k}</h2><p class="sub">{t}</p><p>{link(x,"","")[0]}</p>{row(cs)}</section>' for k,t,x,cs in ks)}</div>""")
    # family tree
    key=''.join(f'<li><svg viewBox="0 0 48 16" aria-hidden="true">{trees.line(k,"M0 8H48")}</svg>{t}</li>' for k,t in (('p',TT('parent and child','माता-पिता और संतान')),('m',TT('married','पति-पत्नी')),('s',TT('brothers','भाई'))))
    page('family-tree.html',TT('Family tree','वंशवृक्ष'),TT('Who is married to whom, and who is whose brother, in the Ramayana.','रामायण में कौन किसका जीवनसाथी है और कौन किसका भाई।'),f"""<div class="wrap"><h1>{TT('Who is related to whom?','कौन किसका क्या लगता है?')}</h1><p class="lead">{TT('Choose any coloured name to open its card. Names in black boxes are not in the game.','किसी भी रंगीन नाम को चुनकर उसका पत्ता खोलें। काले डिब्बों वाले नाम खेल में नहीं हैं।')}</p><ul class="key">{key}</ul>{"".join(trees.svg(t,L,by) for t in trees.TREES)}</div>""")
    # journey
    G=json.load(open('raw/land.json'));K=40;Cc=0.9510565;xy=lambda la,lo:((lo-68.5)*K*Cc,(29.6-la)*K)
    P={s[0]:xy(s[3],s[4]) for s in extra.STOPS};pl=lambda ids:'M'+'L'.join('%.1f %.1f'%P[i] for i in ids)
    lab='';off={'t':(0,-20,'middle'),'b':(0,38,'middle'),'l':(-20,9,'end'),'lu':(-20,2,'end'),'ld':(-20,20,'end'),'r':(20,9,'start')}
    for i,s in enumerate(extra.STOPS,1):
        x,y=P[s[0]];dx,dy,an=off[s[-1]];col={1:'#0a6a2a',2:'#7a5600',3:'#8e2434'}[s[5]]
        lab+=f'<a href="#{s[0]}"><circle cx="{x:.1f}" cy="{y:.1f}" r="15" fill="{col}" stroke="#fff" stroke-width="2"/><text x="{x:.1f}" y="{y+6:.1f}" text-anchor="middle" font-size="17" font-weight="600" fill="#fff">{i}</text><text x="{x+dx:.1f}" y="{y+dy:.1f}" text-anchor="{an}" font-size="25" font-weight="600" fill="#fff" stroke="#000" stroke-width="5" paint-order="stroke">{s[1+L]}</text></a>'
    ax,ay=P['ayodhya'];lx,ly=P['lanka']
    m=f"""<svg viewBox="0 0 {G['W']:.0f} {G['H']:.0f}" role="group" aria-label="{TT('Map of the journey','यात्रा का मानचित्र')}" font-family="Mukta,sans-serif"><rect width="100%" height="100%" rx="24" fill="#0a2036"/><path d="{G['d']}" fill="#3b3423" stroke="#c4a25c" stroke-width="2"/><path d="{pl(['ayodhya','siddhashrama','mithila','ayodhya'])}" fill="none" stroke="#8fc7ff" stroke-width="4" stroke-dasharray="3 9" stroke-linecap="round"/><path d="{pl(['ayodhya','shringaverapura','chitrakuta','dandaka','panchavati','kishkindha','setu','lanka'])}" fill="none" stroke="#ecd08d" stroke-width="5" stroke-linejoin="round"/><path d="M{lx:.0f} {ly:.0f}Q{lx+310:.0f} {(ly+ay)/2:.0f} {ax:.0f} {ay:.0f}" fill="none" stroke="#ff8fb8" stroke-width="3" stroke-dasharray="12 9"/>{lab}</svg>"""
    li=''.join(f'<li id="{s[0]}"><h2>{i}. {s[1+L]}</h2><p><span class="sure s{s[5]}">{extra.SURE[s[5]][L]}</span> {s[6+L]}</p><p>{link(s[8+L],"","")[0]}</p>{row(s[10])}</li>' for i,s in enumerate(extra.STOPS,1))
    page('journey.html',TT("Rama's journey",'राम की यात्रा'),TT("A map of Rama's journey from Ayodhya to Lanka, with the places that are still debated.",'अयोध्या से लंका तक राम की यात्रा का मानचित्र, और वे स्थान जिन पर मतभेद है।'),f"""<div class="wrap"><h1>{TT('From Ayodhya to Lanka','अयोध्या से लंका तक')}</h1><p class="lead">{TT('Valmiki names many places but gives no modern map. Each stop below says how sure people are about where it is today.','वाल्मीकि कई स्थानों के नाम लेते हैं, पर आज का मानचित्र नहीं देते। हर पड़ाव के साथ बताया गया है कि उसके आज के स्थान पर कितनी सहमति है।')}</p><ul class="key"><li><svg viewBox="0 0 48 16" aria-hidden="true"><path d="M2 8H48" stroke="#8fc7ff" stroke-width="4" stroke-dasharray="3 9" stroke-linecap="round"/></svg>{TT('first journey, as a boy','पहली यात्रा, किशोर राम')}</li><li><svg viewBox="0 0 48 16" aria-hidden="true"><path d="M0 8H48" stroke="#ecd08d" stroke-width="5"/></svg>{TT('exile and search','वनवास और खोज')}</li><li><svg viewBox="0 0 48 16" aria-hidden="true"><path d="M0 8H48" stroke="#ff8fb8" stroke-width="3" stroke-dasharray="12 9"/></svg>{TT('flight home','विमान से वापसी')}</li></ul><div class="map">{m}<ol>{li}</ol></div><p>{TT('The lines are simple links between stops, not exact roads. The map shows coastlines only.','रेखाएँ केवल पड़ावों को जोड़ती हैं, वे असली मार्ग नहीं हैं। मानचित्र में केवल समुद्र तट दिखाए गए हैं।')}</p></div>""")
    # tellings
    pn=[p[L] for p in extra.POETS];pc=['#8e2434','#0a7a2e','#004a94']
    sc=''.join(f'<section class="tell"><h2>{s[L]}</h2><div class="three">{"".join(f"""<div style="--c:{pc[i]}"><h3>{pn[i]}</h3><p>{e(s[3+i][L],False)}</p></div>""" for i in range(3))}</div><p class="ask"><b>{TT("Think about it:","सोचिए:")}</b> {s[6][L]} <a href="cards/{s[2]}.html">{TT("Open the card for ","पत्ता खोलें: ")}{e(by[s[2]]["name"])}</a></p></section>' for s in extra.SCENES)
    page('tellings.html',TT('Same story, different tellings','एक कथा, अनेक रूप'),TT('Famous scenes of the Ramayana as told by Valmiki, Kamban and Tulsidas.','रामायण के प्रसिद्ध दृश्य वाल्मीकि, कंबन और तुलसीदास की दृष्टि से।'),f"""<div class="wrap"><h1>{TT('Same story, different tellings','एक कथा, अनेक रूप')}</h1><p class="lead">{TT('For more than two thousand years, poets have told the Ramayana in their own way. No version here is the wrong one. Each shows what mattered to its poet.','हज़ारों वर्षों से कवि रामायण को अपने-अपने ढंग से सुनाते आए हैं। यहाँ कोई रूप गलत नहीं है। हर रूप बताता है कि उस कवि के लिए क्या महत्त्वपूर्ण था।')}</p><div class="poets">{"".join(f'<div><h2>{p[L]}</h2><p class="sub">{p[2+L]}</p><p>{p[4+L]}</p></div>' for p in extra.POETS)}</div>{sc}</div>""")
    # cards index
    PI={'Astra':'Divine weapons, called up with a mantra.','Shastra':'Weapons and powers that strike, hold back or restrain.','Vara':'Boons: gifts and promises from gods and kings.','Shapa':'Curses, which in the epic nearly always have an end.','Epic Action':'Moments that changed the course of the story.','Divine Relic':'Objects that can stand in for one missing character.'}
    groups=[(f['id'],f['name'],f['intro'],f['color'],[c for c in cards if c.get('family')==f['id']]) for f in FL]+[(slug(t),TT(t if t!='Divine Relic' else 'Divine Relics',hi2.TYPE[t if t!='Divine Relic' else 'Divine Relics']),TT(PI[t],hi2.PIH[t]),TC.get(t,'#8a6a14'),[c for c in cards if c['tid']==slug(t)]) for t in PI]
    chips=''.join(f'<button type="button" data-f="{g[0]}" style="--c:{g[3]}">{g[1]}</button>' for g in groups)
    page('cards.html',TT('All the cards','सभी पत्ते'),TT(f'All {NC} card designs in MYTHOS, with their stories.',f'MYTHOS के सभी {NC} पत्ते, अपनी कथाओं के साथ।'),f"""<div class="wrap"><h1>{TT('All the cards','सभी पत्ते')}</h1><p class="lead">{TT('66 characters and vahanas, 18 powers and 4 relics. Open any card for its full story.','66 पात्र और वाहन, 18 शक्तियाँ और 4 दिव्य वस्तुएँ। पूरी कथा के लिए कोई भी पत्ता खोलें।')}</p><div class="tools"><label>{TT('Find a card','पत्ता खोजें')}<input id="find" type="search" placeholder="{TT('Try Hanuman or Lanka','जैसे हनुमान या लंका')}" autocomplete="off"></label><div class="chips"><button type="button" data-f="" class="on">{TT('Show all','सभी दिखाएँ')}</button>{chips}</div></div><p id="none" hidden>{TT('No card matches that. Try a shorter word, or choose "Show all".','कोई पत्ता नहीं मिला। छोटा शब्द लिखें या "सभी दिखाएँ" चुनें।')}</p>{"".join(f'<section class="group" id="{g[0]}" style="--c:{g[3]}"><h2>{g[1]}</h2><p>{g[2]}</p><div class="grid">{"".join(card(c,"") for c in g[4])}</div></section>' for g in groups)}</div>""",S('gallery'))
    # card pages
    order=[c for g in groups for c in g[4]];ok=[x['slug'] for x in order]
    for i,c in enumerate(order):
        p='../';txt,rel=link(c['story'],c['slug'],p);gname=fid[c['family']]['name'] if c['kind']=='char' else c['type'];rr=rel[:]
        if c['kind']=='char':
            for k in ('bio','conn','dyk'): rr+=[x for x in link(c[k],c['slug'],p)[1] if x not in rr]
            facts=f'<p class="big">{e(c["bio"],False)}</p><h2>{TT("The fuller story","पूरी कथा")}</h2><p>{txt}</p><div class="facts"><div><h3>{TT("Known for","पहचान")}</h3><p>{e(c["known"],False)}</p></div><div><h3>{TT("Connections","संबंध")}</h3><p>{e(c["conn"],False)}</p></div><div><h3>{TT("Did you know?","क्या आप जानते हैं?")}</h3><p>{e(c["dyk"],False)}</p></div></div>'
            n=fid[c['family']]['need'];use=f'<p class="use">{TT(f"In the game: collect {n} {gname} cards to complete the circle.",f"खेल में: चक्र पूरा करने के लिए {gname} के {n} पत्ते जुटाएँ।")}</p>'
        else:
            facts=f'<h2>{TT("The story behind it","इसके पीछे की कथा")}</h2><p>{txt}</p>';n=c['copies']
            use=f'<p class="use">{e(c["rule"],False)}</p><p class="cp">{TT("Reactive: play it the moment a card is used against you, even when it is not your turn. ","जवाबी: जैसे ही कोई आप पर पत्ता चलाए, इसे तुरंत चलाएँ, चाहे आपकी बारी न हो। ") if c.get("react") else ""}{TT(f"{n} {"copy" if n==1 else "copies"} in the deck.",f"गड्डी में {n} {"प्रति" if n==1 else "प्रतियाँ"}।")}</p>'
        rr=sorted(rr,key=ok.index)[:6];relh=f'<section class="rel"><h2>{TT("Appears with","साथ में")}</h2>{row(rr,p)}</section>' if rr else ''
        a,b=order[i-1],order[(i+1)%len(order)];spk=c['en'].split(' (')[0]
        say=f'<button type="button" class="say" data-hi="{e(HN[c["slug"]].split(" (")[0])}" data-en="{e(spk)}">{TT("Hear the name","नाम सुनें")}</button>'
        alt=f'<span lang="{TT("hi","en")}">{e(TT(HN[c["slug"]],c["en"]))}</span>'
        page(f'cards/{c["slug"]}.html',c['name'],(c.get('bio') or c['story'])[:155],f'<article class="wrap one" style="--c:{c["color"]}"><p class="back"><a href="../cards.html#{c["tid"]}">{TT("Back to ","वापस: ")}{e(gname)}</a></p><div class="cols"><div class="pic">{pic(c,p+("../" if L else ""),False,False)}</div><div class="txt"><h1>{e(c["name"])}</h1><p class="sub">{alt}<br>{e(c.get("title") or c["type"])}</p>{say}{use}<p class="where">{TT("Where to find it: ","कहाँ मिलेगा: ")}{e(c["where"])}</p></div></div><div class="body">{facts}</div>{relh}<nav class="pn" aria-label="{TT("More cards","और पत्ते")}"><a href="{a["slug"]}.html">{TT("Previous: ","पिछला: ")}{e(a["name"])}</a><a href="{b["slug"]}.html">{TT("Next: ","अगला: ")}{e(b["name"])}</a></nav></article>',f'<script src="{p+("../" if L else "")}js/say.js"></script>')
    # rules
    th=f'<th class="n">{TT("Copies","प्रतियाँ")}<th>{TT("What it does","क्या करता है")}</thead>'
    tb=lambda X:''.join(f'<tr><th scope="row"><a href="cards/{c["slug"]}.html">{e(c["name"])}</a></th><td class="n">{c["copies"]}</td><td>{e(c["rule"],False)}</td></tr>' for c in X);get=lambda *s:[by[x] for x in s]
    PG=[(TT('Attack','आक्रमण'),get('agneyastra','brahmastra','vajra','vayavyastra','sages-curse-on-hanuman','the-burning-of-lanka','gautamas-curse-on-indra','gautamas-curse-on-ahalya')),(TT('Defend','बचाव'),get('varunastra','pratiharataram','jatayus-last-stand')),(TT('Help yourself','अपनी सहायता'),get('narayanastra','satyavanta','satyakirti','indras-boon-to-hanuman','suryas-boon-to-hanuman','kaikeyis-two-boons','rama-setu'))]
    ol=lambda *x:'<ol>'+''.join(f'<li>{i}</li>' for i in x)+'</ol>'
    page('rules.html',TT('How to play','कैसे खेलें'),TT('The rules of MYTHOS: set up, turns, Story Circles, Divine Relics and every Power Card.','MYTHOS के नियम: तैयारी, बारी, कथा-चक्र, दिव्य वस्तुएँ और सभी शक्ति पत्ते।'),f"""<div class="wrap rules"><h1>{TT('How to play','कैसे खेलें')}</h1><p class="lead">{TT('2 to 6 players. Be the first to complete 3 different Story Circles.','2 से 6 खिलाड़ी। सबसे पहले 3 अलग-अलग कथा-चक्र पूरे करें।')}</p><p class="acts noprint">{btn('play.html?teach',TT('Teach me by playing','खेलते-खेलते सिखाएँ'))}</p>
<section><h2>{TT('Set up','तैयारी')}</h2>{TT(ol('Shuffle all 102 cards into one face-down draw pile.','Deal 5 cards to each player. Play goes clockwise.','The first player may play only 1 card on their first turn. This makes up for the advantage of going first.'),ol('सभी 102 पत्ते मिलाकर एक उलटी गड्डी बनाएँ।','हर खिलाड़ी को 5 पत्ते दें। बारी घड़ी की दिशा में चलती है।','पहला खिलाड़ी अपनी पहली बारी में केवल 1 पत्ता चला सकता है। इससे पहले खेलने का लाभ संतुलित होता है।'))}</section>
<section><h2>{TT('On your turn','आपकी बारी')}</h2>{TT(ol('<b>Draw</b> 2 cards.','<b>Play</b> up to 2 cards, one at a time.','<b>Discard</b> down to 7 if you have more.'),ol('2 पत्ते <b>लें</b>।','एक-एक करके 2 तक पत्ते <b>चलाएँ</b>।','7 से अधिक पत्ते हों तो अतिरिक्त <b>फेंक दें</b>।'))}<p>{TT('If the draw pile runs out, shuffle the discard pile and use it again.','गड्डी समाप्त हो जाए, तो फेंके हुए पत्ते मिलाकर फिर प्रयोग करें।')}</p></section>
<section><h2>{TT('Story Circles','कथा-चक्र')}</h2><p>{TT('Lay characters face up in front of you, grouped by family. A completed circle is safe from every card. Vahanas count as Character Cards.','पात्रों को परिवार के अनुसार अपने सामने सीधा बिछाएँ। पूरा हुआ चक्र हर पत्ते से सुरक्षित है। वाहन भी पात्र पत्ते माने जाते हैं।')}</p><div class="need">{"".join(f'<div style="--c:{f["color"]}"><b>{f["name"]}</b><span>{coll(f["need"])}</span></div>' for f in FL)}</div></section>
<section><h2>{TT('Divine Relics','दिव्य वस्तुएँ')}</h2><p>{TT('A relic takes the place of one missing character. Use only 1 in each circle, and always have at least 2 real characters. Relics cannot help Forest Helpers or Legacy, and cannot be moved once placed.','दिव्य वस्तु एक अनुपस्थित पात्र की जगह लेती है। हर चक्र में केवल 1 रखें, और कम से कम 2 असली पात्र हों। वन के सहायक और विरासत में ये काम नहीं आतीं, और एक बार रखने पर हटाई नहीं जा सकतीं।')}</p><table><thead><tr><th>{TT('Relic','वस्तु')}{th}<tbody>{tb([c for c in cards if c["kind"]=="relic"])}</tbody></table></section>
<section><h2>{TT('Power Cards','शक्ति पत्ते')}</h2><p>{TT('Each one uses 1 of your 2 plays and is then discarded. Reactive cards are the exception: play them at once when you are attacked. They use no play and cannot be cancelled.','हर शक्ति पत्ता आपकी 2 चालों में से 1 लेता है और फिर फेंक दिया जाता है। जवाबी पत्ते अलग हैं: आक्रमण होते ही इन्हें तुरंत चलाएँ। इनमें चाल नहीं लगती और इन्हें रद्द नहीं किया जा सकता।')}</p>{"".join(f'<h3>{t}</h3><table><thead><tr><th>{TT("Card","पत्ता")}{th}<tbody>{tb(X)}</tbody></table>' for t,X in PG)}</section>
<section><h2>{TT('Small print','छोटी-छोटी बातें')}</h2><ul>{TT("<li>If a card affects several players, cancelling it protects only you.</li><li>Indra's Boon cannot pick a Reactive card, or a card that takes from the discard pile.</li><li>If part of an effect cannot be done, skip that part.</li>",'<li>यदि पत्ता कई खिलाड़ियों पर असर करे, तो रद्द करने से केवल आप बचते हैं।</li><li>इंद्र के वरदान से जवाबी पत्ता या फेंके हुए पत्तों से लेने वाला पत्ता नहीं चुना जा सकता।</li><li>असर का जो भाग पूरा न हो सके, उसे छोड़ दें।</li>')}</ul><p class="acts noprint"><button class="btn quiet" onclick="print()">{TT('Print these rules','नियम छापें')}</button></p></section></div>""")
    # making of
    P2=[(TT('The idea','विचार'),TT('Many Ramayana games are flash cards, memory games or quizzes. The aim here was a game with real choices that is still small enough to carry and quick to learn. The basic shape, collecting sets while blocking your rivals, is inspired by games like Monopoly Deal. The families, characters, powers and stories come from the Ramayana.','रामायण के कई खेल फ़्लैश कार्ड, याददाश्त के खेल या प्रश्नोत्तरी हैं। यहाँ उद्देश्य ऐसा खेल बनाना था जिसमें सचमुच सोचना पड़े, जो साथ ले जाने लायक हो और जल्दी सीखा जा सके। समूह जुटाना और विरोधियों को रोकना, यह ढाँचा Monopoly Deal जैसे खेलों से प्रेरित है। परिवार, पात्र, शक्तियाँ और कथाएँ रामायण से हैं।')),
    (TT('Testing whether it is fair','क्या खेल निष्पक्ष है?'),TT('The rules were turned into a computer simulation, with players that make sensible choices, and it played hundreds of thousands of games. The first version had a clear problem: whoever went first won too often.','नियमों को कंप्यूटर पर चलाया गया, जहाँ समझदारी से खेलने वाले नकली खिलाड़ियों ने लाखों खेल खेले। पहले रूप में एक साफ़ समस्या थी: जो पहले खेलता था, वह बहुत अधिक जीतता था।')+f'</p><table><thead><tr><th>{TT("Players","खिलाड़ी")}<th>{TT("First player wins, 5 cards each","पहले खिलाड़ी की जीत, सबको 5 पत्ते")}<th>{TT("With the new first-turn rule","पहली बारी के नए नियम के साथ")}</thead><tbody><tr><th scope="row">2</th><td>61%</td><td>53%</td></tr><tr><th scope="row">3</th><td>40%</td><td>35%</td></tr><tr><th scope="row">4</th><td>30%</td><td>27%</td></tr></tbody></table><p>'+TT('A perfectly fair result would be 50%, 33% and 25%. Another fix, dealing different numbers of cards, was slightly fairer but harder to remember, so the simpler rule won.','पूरी तरह निष्पक्ष परिणाम 50%, 33% और 25% होता। अलग-अलग संख्या में पत्ते बाँटना थोड़ा अधिक निष्पक्ष था, पर याद रखना कठिन था। इसलिए सरल नियम चुना गया।')),
    (TT('Waking up the sleepy cards','कमज़ोर पत्तों को जगाना'),TT("The simulation also showed that about half of the Power Cards hardly changed who won. They were made stronger, and the strongest one, Kaikeyi's Two Boons, was toned down so that an opponent gains something too.",'यह भी पता चला कि लगभग आधे शक्ति पत्तों से जीत पर बहुत कम असर पड़ता था। उन्हें मज़बूत किया गया। सबसे शक्तिशाली पत्ता, कैकेयी के दो वरदान, थोड़ा कमज़ोर किया गया ताकि एक विरोधी को भी कुछ मिले।')),
    (TT('An idea that was left out','एक विचार जो छोड़ दिया गया'),TT('For a while the plan was to make players collect particular groups of families, called alliances. In testing, one alliance won almost two thirds of the games. It could have been repaired, but the simpler goal of any three families was easier to teach, so it stayed.','कुछ समय तक योजना थी कि खिलाड़ी परिवारों के ख़ास समूह जुटाएँ। जाँच में एक ही समूह ने लगभग दो-तिहाई खेल जीते। इसे सुधारा जा सकता था, पर कोई भी तीन परिवार जुटाने का नियम सिखाना आसान था, इसलिए वही रहा।')),
    (TT('Checking the stories','कथाओं की जाँच'),TT('The Ramayana has been told in many ways, and it is easy to mix them up. While writing this site, several details were checked again and corrected. For example, Urmila is the daughter of Janaka, not of his brother Kushadhwaja.','रामायण कई रूपों में कही गई है, और उन्हें मिला देना आसान है। यह वेबसाइट बनाते समय कई बातें फिर से जाँची और सुधारी गईं। जैसे, उर्मिला जनक की पुत्री हैं, उनके भाई कुशध्वज की नहीं।')),
    (TT('Help from AI','AI की सहायता'),TT('AI tools helped with the simulations, with checking the rules, with the Hindi translation and with building this website.','AI ने खेल की जाँच, नियमों की परख, हिंदी अनुवाद और यह वेबसाइट बनाने में सहायता की।'))]
    page('making-of.html',TT('How it was made','खेल कैसे बना'),TT('How the MYTHOS card game was designed, tested and corrected.','MYTHOS खेल कैसे बनाया, जाँचा और सुधारा गया।'),f"""<div class="wrap prose"><h1>{TT('How MYTHOS was made','MYTHOS कैसे बना')}</h1><p class="lead">{TT('MYTHOS is a card game made so that people can meet the Ramayana by playing, not by memorising.','MYTHOS पत्तों का ऐसा खेल है जिससे लोग रामायण को रटकर नहीं, खेलकर जानें।')}</p>{"".join(f'<section><h2>{h}</h2><p>{t}</p></section>' for h,t in P2)}</div>""")
    # quiz, play, feedback
    di=lambda *n:S(*(('i18n',)+(('hi',) if L else ())+(TT('data','data-hi'),)+n))
    page('quiz.html',TT('Quiz','प्रश्नोत्तरी'),TT('Test how well you know the Ramayana with ten questions.','दस प्रश्नों से जानिए कि आप रामायण को कितना जानते हैं।'),f"""<div class="wrap quiz"><h1>{TT('How well do you know the epic?','आप रामायण को कितना जानते हैं?')}</h1><div id="quiz"><p class="lead">{TT('Ten questions, different every time. You will see the reason after each answer.','दस प्रश्न, हर बार नए। हर उत्तर के बाद कारण भी बताया जाएगा।')}</p><p class="acts"><button class="btn" id="go">{TT('Start the quiz','शुरू करें')}</button></p></div><noscript>{TT('The quiz needs JavaScript.','प्रश्नोत्तरी के लिए JavaScript चाहिए।')}</noscript></div>""",di('quiz'))
    page('play.html',TT('Play','खेलें'),TT('Play MYTHOS in your browser with 2 to 6 players, against the computer or with friends on one device.','2 से 6 खिलाड़ियों के साथ MYTHOS खेलें, कंप्यूटर से या मित्रों के साथ।'),f'<div id="game" class="game"><noscript>{TT("The game needs JavaScript.","खेल के लिए JavaScript चाहिए।")}</noscript></div>',di('engine','play'),'playing')
    def radio(n,lg,o): return f'<fieldset><legend>{lg}</legend><div class="o">'+''.join(f'<label><input type="radio" name="{n}" value="{v}" required> {t}</label>' for v,t in o)+'</div></fieldset>'
    fv=''.join(f'<option value="{e(x["en"])}">{e(x["name"])}</option>' for x in order)
    page('feedback.html',TT('Tell us what you thought','बताइए, खेल कैसा लगा'),TT('A short form for people who have played MYTHOS.','MYTHOS खेल चुके लोगों के लिए छोटा सा फ़ॉर्म।'),f"""<div class="wrap"><h1>{TT('How was the game?','खेल कैसा लगा?')}</h1><p class="lead">{TT('Honest answers help the most, even if you did not like something. Please do not write your name, phone number or school.','सच्चे उत्तर सबसे अधिक सहायता करते हैं, चाहे कुछ अच्छा न लगा हो। कृपया अपना नाम, फ़ोन नंबर या स्कूल न लिखें।')}</p><form class="fb" name="playtest" method="POST" action="thanks.html" data-netlify="true" netlify-honeypot="website"><input type="hidden" name="form-name" value="playtest"><input type="hidden" name="language" value="{TT('English','Hindi')}"><p class="hp"><label>{TT('Leave this empty','इसे खाली छोड़ें')} <input name="website" tabindex="-1" autocomplete="off"></label></p>
{radio('version',TT('What did you play?','आपने क्या खेला?'),[('printed',TT('The printed cards','छपे हुए पत्ते')),('website',TT('The game on this website','इस वेबसाइट का खेल')),('both',TT('Both','दोनों'))])}
{radio('age',TT('How old are you?','आपकी आयु?'),[('under 10',TT('Under 10','10 से कम')),('10 to 13',TT('10 to 13','10 से 13')),('14 to 17',TT('14 to 17','14 से 17')),('18 or over',TT('18 or over','18 या अधिक'))])}
{radio('fun',TT('How much fun was it?','खेल में कितना मज़ा आया?'),[('1',TT('None','बिल्कुल नहीं')),('2',TT('A little','थोड़ा')),('3',TT('Quite a lot','काफ़ी')),('4',TT('A lot','बहुत'))])}
{radio('rules',TT('Were the rules easy to understand?','क्या नियम समझना आसान था?'),[('easy',TT('Yes','हाँ')),('some help',TT('After some help','थोड़ी सहायता के बाद')),('confusing',TT('No, they were confusing','नहीं, उलझन हुई'))])}
{radio('again',TT('Would you play again?','क्या आप फिर खेलेंगे?'),[('yes',TT('Yes','हाँ')),('maybe',TT('Maybe','शायद')),('no',TT('No','नहीं'))])}
{radio('learned',TT('Did you learn something new about the Ramayana?','क्या रामायण के बारे में कुछ नया सीखा?'),[('yes',TT('Yes','हाँ')),('no',TT('No','नहीं'))])}
<label><span class="l">{TT('Favourite card (if you have one)','पसंदीदा पत्ता (यदि कोई हो)')}</span><select name="favourite"><option value="">{TT('No favourite','कोई नहीं')}</option>{fv}</select></label>
<label><span class="l">{TT('What was confusing or boring?','क्या उलझाने वाला या उबाऊ लगा?')}</span><textarea name="confusing" rows="3"></textarea></label>
<label><span class="l">{TT('What is one thing you would change?','आप कौन सी एक चीज़ बदलेंगे?')}</span><textarea name="change" rows="3"></textarea></label>
<p><button class="btn" type="submit">{TT('Send my answers','मेरे उत्तर भेजें')}</button></p></form></div>""")
    page('privacy.html',TT('Privacy','निजता'),TT('What the MYTHOS website and app do and do not collect.','MYTHOS की वेबसाइट और ऐप क्या जानकारी लेते हैं और क्या नहीं।'),'<div class="wrap prose"><h1>'+TT('Privacy','निजता')+'</h1>'+''.join(f'<section><h2>{h}</h2><p>{t}</p></section>' for h,t in (
        (TT('In short','संक्षेप में'),TT('MYTHOS has no accounts, no advertisements and no tracking. You can play without telling us anything about yourself.','MYTHOS में न खाता बनाना पड़ता है, न विज्ञापन हैं और न कोई निगरानी। आप अपने बारे में कुछ बताए बिना खेल सकते हैं।')),
        (TT('The Android app','एंड्रॉइड ऐप'),TT('The whole game is inside the app. The app does not have permission to use the internet, so it cannot collect or send any information. The names you type for players stay on your device and disappear when you close the game. The "Hear the name" button uses the voice already on your phone.','पूरा खेल ऐप के अंदर ही है। ऐप के पास इंटरनेट चलाने की अनुमति नहीं है, इसलिए वह कोई जानकारी न ले सकता है, न भेज सकता है। खिलाड़ियों के जो नाम आप लिखते हैं, वे आपके फ़ोन पर ही रहते हैं और खेल बंद करने पर मिट जाते हैं। "नाम सुनें" बटन आपके फ़ोन की अपनी आवाज़ का उपयोग करता है।')),
        (TT('The website','वेबसाइट'),TT('The website keeps a copy of its own pages in your browser so that it can work without internet. The company that hosts it may keep ordinary technical records, such as IP addresses, to run the service safely.','वेबसाइट बिना इंटरनेट के भी चल सके, इसलिए वह अपने पृष्ठों की एक प्रति आपके ब्राउज़र में रखती है। जो कंपनी वेबसाइट को चलाती है, वह सेवा को सुरक्षित रखने के लिए आईपी पते जैसे सामान्य तकनीकी रिकॉर्ड रख सकती है।')),
        (TT('The feedback form','राय का फ़ॉर्म'),TT('The form on the website is optional. It asks for an age group and opinions about the game, not for a name, contact details or school. The answers are used only to improve the game. If you wrote something personal by mistake, send the form again and ask for it to be deleted.','वेबसाइट का फ़ॉर्म भरना आपकी इच्छा पर है। उसमें आयु वर्ग और खेल के बारे में राय पूछी जाती है, नाम, संपर्क या स्कूल नहीं। उत्तरों का उपयोग केवल खेल को बेहतर बनाने के लिए होता है। यदि गलती से कोई निजी बात लिख दी हो, तो फ़ॉर्म दोबारा भेजकर उसे हटाने को कहें।'))))+'</div>')
    page('thanks.html',TT('Thank you','धन्यवाद'),TT('Your answers were sent.','आपके उत्तर भेज दिए गए।'),f'<div class="wrap"><h1>{TT("Thank you!","धन्यवाद!")}</h1><p class="lead">{TT("Your answers have been sent. They will help make the game better.","आपके उत्तर भेज दिए गए हैं। इनसे खेल और अच्छा बनेगा।")}</p><p class="acts">{btn("play.html",TT("Play again","फिर खेलें"))}{btn("cards.html",TT("Read the cards","पत्ते पढ़ें"),1)}</p></div>')
    # data
    Qz=TT(QUIZ,[(h[0],h[1],h[2],h[3],q[4]) for q,h in zip(QUIZ,hi2.Q)])
    D=dict(base=TT('','../'),families=[{k:f[k] for k in('id','name','color','need')} for f in FL],cards=[{k:v for k,v in c.items() if k in('kind','slug','name','title','family','copies','color','rule','short','react','works','type','art','known')} for c in cards],quiz=Qz)
    open(f'{O}/js/data{TT("","-hi")}.js','w').write('(function(r){var D='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';if(typeof module!=="undefined")module.exports=D;else r.MYTHOS_DATA=D})(this);')
L=0;cards=EN
page('404.html','Page not found','This page does not exist.','<div class="wrap"><h1>This path leads nowhere</h1><p class="lead">The page you wanted has moved or never existed.</p><p lang="hi">यह पृष्ठ नहीं मिला।</p><p class="acts"><a class="btn" href="index.html">Go to the start</a><a class="btn quiet" href="hi/index.html" lang="hi">हिन्दी में देखें</a></p></div>')
s404=open(f'{O}/404.html').read().replace('hi/404.html','hi/index.html');s404=re.sub(r'(href|src)="(?!/|#|http)',r'\1="/',s404);open(f'{O}/404.html','w').write(s404)
JD=dict(l.split('|',1) for l in open('hi_js.txt').read().split('\n') if '|' in l);miss=set(keys())-set(JD);assert not miss,miss
open(f'{O}/js/hi.js','w').write('MYTHOS_DICT='+json.dumps(JD,ensure_ascii=False,separators=(',',':'))+';')
for f in glob.glob('static/js/*.js'): shutil.copy(f,f'{O}/js/')
shutil.copy('static/style.css',f'{O}/css/style.css')
for f in glob.glob('fonts_src/*.woff2'): shutil.copy(f,f'{O}/fonts/')
open(f'{O}/img/icon.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12"/><g fill="none" stroke="#d9b45f" stroke-width="3" stroke-linejoin="round"><path d="M32 12c9 10 9 26 0 38-9-12-9-28 0-38Z"/><path d="M32 50C31 36 24 26 12 22c0 15 7 25 20 28Zm0 0c1-14 8-24 20-28 0 15-7 25-20 28Z"/></g></svg>')
open(f'{O}/_headers','w').write('/img/*\n  Cache-Control: public, max-age=604800\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/sw.js\n  Cache-Control: no-cache\n/*.webmanifest\n  Content-Type: application/manifest+json\n')
# leftover English on Hindi pages
bad={}
for f in glob.glob(f'{O}/hi/**/*.html',recursive=True):
    x=re.sub(r'<script.*?</script>|<a class="lang".*?</a>|<span lang="en">.*?</span>|<title>.*?</title>','',open(f).read(),flags=re.S)
    for seg in re.findall(r'>([^<]+)<',x)+re.findall(r'(?:alt|aria-label|placeholder)="([^"]*)"',x)+re.findall(r'name="description" content="([^"]*)"',x):
        y=re.sub(r'MYTHOS|Monopoly Deal|JavaScript|AI|&\w+;','',seg)
        if re.search('[A-Za-z]{2}',y): bad.setdefault(seg.strip()[:70],f)
print('leftover English:',bad);print(sum(len(f) for _,_,f in os.walk(O)),'files')
# the app: icons, manifests and offline list
for f in glob.glob('static/icons/*.png'): shutil.copy(f,f'{O}/img/')
for n,l,s,d in (('app','en','index.html','A Ramayana card game for 2 to 6 players, with the story behind every card.'),('app-hi','hi','hi/index.html','2 से 6 खिलाड़ियों के लिए रामायण का पत्तों वाला खेल, हर पत्ते की कथा के साथ।')):
    json.dump(dict(id='mythos-ramayana',name='MYTHOS: The Ramayana Edition',short_name='MYTHOS',description=d,lang=l,start_url=s,scope='./',display='standalone',background_color='#000000',theme_color='#000000',icons=[dict(src=f'img/icon-{z}.png',sizes=f'{z}x{z}',type='image/png') for z in (192,512)]+[dict(src='img/icon-maskable-512.png',sizes='512x512',type='image/png',purpose='maskable')]),open(f'{O}/{n}.webmanifest','w'),ensure_ascii=False,indent=1)
import hashlib
allf=sorted(os.path.relpath(os.path.join(d,f),O) for d,_,fs in os.walk(O) for f in fs)
ver=hashlib.sha1(b''.join(f.encode()+open(f'{O}/{f}','rb').read() for f in allf)+open('static/sw.js','rb').read()).hexdigest()[:10]
keep=[f for f in allf if f not in('_headers','404.html','sw.js') and (not f.startswith('img/') or f.startswith('img/s/') or 'icon' in f)]
open(f'{O}/sw.js','w').write(open('static/sw.js').read().replace('__VERSION__',ver).replace('__FILES__',json.dumps(keep)))
print('app version',ver,len(keep),'files offline,',round(sum(os.path.getsize(f'{O}/{f}') for f in keep)/1e6,1),'MB')
