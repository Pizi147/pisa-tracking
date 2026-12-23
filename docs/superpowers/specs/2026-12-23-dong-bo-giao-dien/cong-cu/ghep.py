# from ghep import ghep; ghep([('Mockup','a.png'),('Web','b.png')],'ra.png'[,rộng mỗi ảnh])
from PIL import Image, ImageDraw, ImageFont
F=ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf',26)
def ghep(ds,ra,w=1200):
    im=[(n,(Image.open(d) if isinstance(d,str) else d).convert('RGB')) for n,d in ds]
    im=[(n,x.resize((w,int(x.size[1]*w/x.size[0])),Image.LANCZOS)) for n,x in im]
    o=Image.new('RGB',((w+16)*len(im)-16,max(x.size[1] for _,x in im)+46),(235,235,240)); X=0; d=ImageDraw.Draw(o)
    for n,x in im: d.text((X+16,6),n,font=F,fill=(20,24,40)); o.paste(x,(X,46)); X+=w+16
    o.save(ra)
