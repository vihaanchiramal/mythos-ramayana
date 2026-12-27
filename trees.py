from html import escape as e
# trees use node: id -> (x,y,slug or None,(en,hi) for people without a card)
TREES=[]
def T(*a): TREES.append(a)
T(("Ayodhya and Mithila","अयोध्या और मिथिला"),(1000,540),
 {"das":(580,40,"dasharatha"),"kau":(310,145,"kaushalya"),"sum":(580,145,"sumitra"),"kai":(850,145,"kaikeyi"),
  "ram":(310,265,"shree-rama"),"lak":(490,265,"lakshmana"),"sha":(670,265,"shatrughna"),"bha":(850,265,"bharata"),
  "sit":(310,375,"sita-mata"),"urm":(490,375,"urmila"),"shr":(670,375,"shrutakirti"),"man":(850,375,"mandavi"),
  "jan":(400,495,"janaka"),"kus":(760,495,"kushadhwaja"),"sun":(200,495,"sunayana"),"lav":(100,285,"lava"),"ksh":(100,355,"kusha")},
 [("m","das","kau"),("m","das","sum"),("m","das","kai"),("p","kau","ram"),("p","sum","lak"),("p","sum","sha"),("p","kai","bha"),("m","ram","sit"),("m","lak","urm"),("m","sha","shr"),("m","bha","man"),("p","jan","sit"),("p","jan","urm"),("p","kus","shr"),("p","kus","man"),("s","jan","kus"),("m","sun","jan"),("c","ram","sit","lav"),("c","ram","sit","ksh")],
 ("Four brothers from Ayodhya marry four cousins from Mithila. Sita and Urmila are the daughters of Janaka. Mandavi and Shrutakirti are the daughters of his brother Kushadhwaja. Janaka found Sita in a furrow and raised her. The name Sunayana comes from later tellings.",
  "अयोध्या के चार भाइयों का विवाह मिथिला की चार बहनों से होता है। सीता और उर्मिला जनक की पुत्रियाँ हैं। मांडवी और श्रुतकीर्ति उनके भाई कुशध्वज की पुत्रियाँ हैं। जनक को सीता खेत में मिली थीं और उन्होंने उन्हें पाला। सुनयना नाम बाद की रचनाओं से आया है।"))
T(("Lanka","लंका"),(1000,330),
 {"vis":(480,40,None,("Vishrava","विश्रवा")),"kak":(690,40,None,("Kaikasi","कैकसी")),"kub":(150,40,None,("Kubera","कुबेर")),
  "man":(100,160,"mandodari"),"rav":(320,160,"ravana"),"kum":(510,160,"kumbhakarna"),"vib":(700,160,"vibhishana"),"shu":(890,160,"shurpanakha"),"ind":(210,285,"indrajit-meghanada")},
 [("m","vis","kak"),("p","vis","kub"),("c","vis","kak","rav"),("c","vis","kak","kum"),("c","vis","kak","vib"),("c","vis","kak","shu"),("m","man","rav"),("c","man","rav","ind")],
 ("Kubera is Ravana's half-brother: they share a father. Ravana took Lanka and the Pushpaka from him. Khara is also called Shurpanakha's brother in the forest story.",
  "कुबेर रावण के सौतेले भाई हैं: दोनों के पिता एक हैं। रावण ने लंका और पुष्पक उन्हीं से छीने। वन की कथा में खर को भी शूर्पणखा का भाई कहा गया है।"))
T(("Kishkindha","किष्किंधा"),(1000,430),
 {"sus":(110,40,"sushena"),"tar":(110,155,"tara"),"val":(310,155,"vali"),"sug":(510,155,"sugriva"),"rum":(710,155,"ruma"),"ang":(210,275,"angada"),
  "vay":(900,40,None,("Vayu, the wind","पवनदेव वायु")),"han":(900,155,"hanuman"),"vsk":(385,280,None,("Vishvakarma","विश्वकर्मा")),"nal":(385,385,"nala"),"agn":(560,280,None,("Agni, the fire","अग्निदेव")),"nil":(560,385,"nila"),
  "ash":(822,280,None,("The Ashvins","अश्विनीकुमार")),"mai":(735,385,"mainda"),"dvi":(910,385,"dvivida")},
 [("p","sus","tar"),("m","tar","val"),("s","val","sug"),("m","sug","rum"),("c","tar","val","ang"),("p","vay","han"),("p","vsk","nal"),("p","agn","nil"),("p","ash","mai"),("p","ash","dvi")],
 ("Many vanaras are children of gods, which explains their gifts. Nala builds like his father Vishvakarma, and Hanuman flies like his father Vayu. Hanuman's mother is Anjana.",
  "कई वानर देवताओं की संतान हैं, और यही उनके गुणों का कारण है। नल अपने पिता विश्वकर्मा की तरह निर्माण करते हैं और हनुमान अपने पिता वायु की तरह उड़ते हैं। हनुमान की माता अंजना हैं।"))
T(("Sages and forest beings","ऋषि और वन के प्राणी"),(1000,190),
 {"atr":(110,40,"atri"),"ana":(110,145,"anasuya"),"gau":(330,40,"gautama"),"aha":(330,145,"ahalya"),"sam":(550,40,"sampati"),"jat":(550,145,"jatayu"),"tat":(770,40,"tataka"),"mar":(770,145,"maricha")},
 [("m","atr","ana"),("m","gau","aha"),("s","sam","jat"),("p","tat","mar")],
 ("Two hermit couples, two vulture brothers, and a mother and son who both meet Rama's arrows.","दो ऋषि दंपती, दो गिद्ध भाई, और एक माँ तथा पुत्र, जिन दोनों का सामना राम के बाणों से होता है।"))
COL={"p":"#ecd08d","m":"#ff8fb8","s":"#8fc7ff"}
def line(k,d): return f'<path d="{d}" fill="none" stroke="{COL[k]}" stroke-width="3"{" stroke-dasharray=\'8 7\'" if k=="s" else ""}/>'
def svg(t,L,by):
    title,(w,h),N,E,note=t;o=[]
    for x in E:
        if x[0]=="c":
            _,a,b,c=x;ax,ay=N[a][:2];bx,by_=N[b][:2];cx,cy=N[c][:2];mx,my=(ax+bx)/2,(ay+by_)/2
            o.append(line("p",f"M{mx} {my}H{cx+75}V{cy}" if ay!=by_ and cx<mx else f"M{mx} {my}V{(my+cy)/2}H{cx}V{cy}") if ay==by_ else line("p",f"M{mx} {my}H{(mx+cx)/2-20}V{cy}H{cx}"))
        else:
            k,a,b=x;ax,ay=N[a][:2];bx,by_=N[b][:2]
            o.append(line(k,f"M{ax} {ay}H{bx}" if ay==by_ else f"M{ax} {ay}V{(ay+by_)/2}H{bx}V{by_}"))
    for i,n in N.items():
        x,y,s=n[:3];c=by.get(s);nm=c["name"].split(" (")[0] if c else n[3][L];r=f'<rect x="{x-80}" y="{y-24}" width="160" height="48" rx="13" fill="{c["color"] if c else "#000"}" stroke="{"#c4a25c" if c else "#6b6252"}" stroke-width="2"/><text x="{x}" y="{y+7}" text-anchor="middle" font-size="{20 if len(nm)<13 else 17}" font-weight="600" fill="#fff">{e(nm)}</text>'
        o.append(f'<a href="cards/{s}.html">{r}</a>' if c else r)
    return f'<h2>{e(title[L])}</h2><div class="scroll tree" tabindex="0" role="group" aria-label="{e(title[L])}"><svg viewBox="0 0 {w} {h}">{"".join(o)}</svg></div><p>{e(note[L])}</p>'
