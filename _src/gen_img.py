from PIL import Image, ImageDraw, ImageFilter
import os
E='/home/claude/ihsan/etsy/'; C='/mnt/user-data/outputs/cadres/'
O='dist/assets/img/'; os.makedirs(O,exist_ok=True)
def save(im,name,widths=(1200,600)):
    for w in widths:
        h=int(im.height*w/im.width); im.resize((w,h),Image.LANCZOS).save(f'{O}{name}-{w}.webp','WEBP',quality=80,method=6)
    im.resize((1200,int(im.height*1200/im.width)),Image.LANCZOS).convert('RGB').save(f'{O}{name}-1200.jpg','JPEG',quality=82,optimize=True,progressive=True)
FR={'bois':((200,160,112),(170,128,82)),'blanc':((246,244,240),(226,222,215)),'noir':((40,38,36),(18,17,16))}
def framed(design,frame,H):
    d=Image.open(design).convert('RGB'); w=int(H/1.414); d=d.resize((w,H),Image.LANCZOS)
    b=max(14,int(H*0.035)); out=Image.new('RGB',(w+2*b,H+2*b),FR[frame][0]); dr=ImageDraw.Draw(out)
    for i in range(b):  # bevel
        t=i/b; c=tuple(int(FR[frame][1][k]*(1-t)+FR[frame][0][k]*t) for k in range(3))
        dr.rectangle([i,i,out.width-1-i,out.height-1-i],outline=c)
    out.paste(d,(b,b)); dr.rectangle([b,b,b+w-1,b+H-1],outline=(0,0,0)); return out
def scene(items,W=1600,Hh=1280):
    bg=Image.new('RGB',(W,Hh)); px=ImageDraw.Draw(bg)
    for y in range(Hh):
        t=y/Hh; c=(int(244-14*t),int(238-16*t),int(228-20*t)); px.line([(0,y),(W,y)],fill=c)
    sy=int(Hh*0.8); px.rectangle([0,sy,W,Hh],fill=(222,206,182)); px.rectangle([0,sy,W,sy+10],fill=(205,186,158))
    tot=sum(i.width for i in items)+60*(len(items)-1); x=(W-tot)//2
    for im in items:
        y=sy-40-im.height
        sh=Image.new('L',(im.width+80,im.height+80),0); ImageDraw.Draw(sh).rectangle([40,48,im.width+40,im.height+48],fill=110)
        sh=sh.filter(ImageFilter.GaussianBlur(22)); bg.paste((120,100,80),(x-40,y-40),sh)
        bg.paste(im,(x,y)); x+=im.width+60
    return bg
CAD={'bismillah':'cadre-bismillah-emeraude.jpg','alhamdulillah':'cadre-alhamdulillah-sauge.jpg','ma-sha-allah':'cadre-ma-sha-allah-rose.jpg','salam':'cadre-salam-sauge.jpg','hubb':'cadre-hob-rose.jpg','sabr':'cadre-sabr-emeraude.jpg','amal':'cadre-amal-ivoire.jpg'}
for k,f in CAD.items():
    save(scene([framed(C+f,'bois',820)]),f'cadre-{k}-1')
    save(scene([framed(C+f,fr,600) for fr in ('blanc','bois','noir')]),f'cadre-{k}-2')
    d=Image.open(C+f).convert('RGB'); save(d.resize((1000,1414),Image.LANCZOS),f'cadre-{k}-3',(1000,500))
    print('cadre',k)
DIG={'bismillah':'bismillah','alhamdulillah':'alhamdulillah','ma-sha-allah':'ma-sha-allah','lot-de-3':'lot-de-3','salam':'salam','hubb':'hob','sabr':'sabr','amal':'amal','mots-lot-de-4':'mots-lot-de-4','prenom':'prenom','ramadan':'ramadan'}
for k,dname in DIG.items():
    for i in (1,2,3):
        p=f'{E}{dname}/photo-{i}.jpg'
        if os.path.exists(p): save(Image.open(p).convert('RGB'),f'pdf-{k}-{i}')
    print('pdf',k)
# OG / logo
lg=Image.open('/home/claude/ihsan/boutique/logo-500.png').convert('RGBA'); lg.resize((180,180),Image.LANCZOS).save('dist/assets/img/logo-180.png'); lg.resize((512,512),Image.LANCZOS).save('dist/assets/img/logo-512.png'); lg.resize((32,32),Image.LANCZOS).save('dist/favicon.png')
lg.resize((180,180),Image.LANCZOS).convert('RGB').save('dist/apple-touch-icon.png')
bn=Image.open('/home/claude/ihsan/boutique/banniere-3360x840.jpg').convert('RGB'); bn.resize((1200,300),Image.LANCZOS)
og=scene([framed(C+CAD['bismillah'],'bois',500),framed(C+CAD['salam'],'bois',500),framed(C+CAD['hubb'],'bois',500)],1200,630); og.save('dist/assets/img/og.jpg','JPEG',quality=82)
hero=scene([framed(C+CAD['alhamdulillah'],'bois',640),framed(C+CAD['bismillah'],'bois',760),framed(C+CAD['ma-sha-allah'],'bois',640)],1800,1200); save(hero,'hero',(1600,800))
