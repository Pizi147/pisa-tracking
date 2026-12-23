import io
def doc(t): 
    s=io.open(t,encoding='utf-8',newline='').read(); return s.replace('\r\n','\n'),'\r\n' in s
def ghi(t,s,c): io.open(t,'w',encoding='utf-8',newline='').write(s.replace('\n','\r\n') if c else s); print(t,'ok')
def thay(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:100]); return s.replace(a,b)
def cat(s,a,b,ke=False):
    assert s.count(a)==1,(s.count(a),a[:80]); i=s.index(a); j=s.index(b,i)+(len(b) if ke else 0); return i,j
