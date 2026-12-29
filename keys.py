import re
def keys():
    out={}
    for f in ('engine','play','quiz','fireworks'):
        s=open(f'static/js/{f}.js').read();i=0
        while True:
            i=s.find('tt`',i)
            if i<0: break
            j=i+3;k=''
            while s[j]!='`':
                if s[j:j+2]=='${':
                    d=1;j+=2
                    while d:
                        if s[j]=='`':
                            j=s.index('`',j+1)
                        d+=(s[j]=='{')-(s[j]=='}');j+=1
                    k+='{}'
                else: k+=s[j];j+=1
            out[re.sub(r'\s+',' ',k)]=f;i+=3
    return out
if __name__=='__main__':
    for k in keys(): print(k)
