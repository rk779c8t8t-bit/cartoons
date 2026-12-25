"""boards.py sheetdir framesdir shots.json outdir : labelled character sheet + storyboard"""
import sys,json,glob
from PIL import Image,ImageDraw,ImageFont
sd,fd,sj,od=sys.argv[1:];F=lambda s,b=1:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),s)
def sheet(items,cols,w,title,out,q=88):
    h=w*16//9;P=10;L=34;rows=-(-len(items)//cols);im=Image.new('RGB',(cols*(w+P)+P,80+rows*(h+L+P)),(12,9,11));d=ImageDraw.Draw(im);d.text((P+4,20),title,font=F(34),fill=(222,170,80))
    for i,(p,t) in enumerate(items):
        x=P+i%cols*(w+P);y=80+i//cols*(h+L+P);im.paste(Image.open(p).resize((w,h),Image.LANCZOS),(x,y))
        s=16
        while F(s).getlength(t)>w-4 and s>8:s-=1
        d.text((x+2,y+h+7),t,font=F(s),fill=(233,220,192))
    im.save(out,quality=q)
n=['Спереди','3/4','Сбоку','Сзади','Лицо','Ухмылка','Сон','Кисть'];c=['Фарфоровая кукла','Клоун','Механический','Птица','Маска I (ваше фото)','Маска II (ваше фото)']
sheet([(f'{sd}/hero_{i:03d}.jpg',t) for i,t in enumerate(n)],4,460,'ФИТИЛЬ: лист персонажа',f'{od}/character_sheet.jpg')
sheet([(f'{sd}/cast_{i:03d}.jpg',t) for i,t in enumerate(c)],6,330,'ТРУППА',f'{od}/cast_sheet.jpg')
S=json.loads(open(sj).read().split('\n')[0])[:-1]
sheet([(f'{fd}/f{int((a+(b-a)*.6)*30):05d}.jpg',f'{int(a//60)}:{a%60:04.1f}  {n}') for a,b,n in S],10,250,'SHOW: раскадровка по кадрам фильма',f'{od}/storyboard.jpg',82)
