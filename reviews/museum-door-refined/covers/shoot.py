"""shoot.py jobs.json sheet.jpg cols width: render jobs (split over 3 processes), arch-mask them, tile them"""
import json,sys,subprocess,os
from PIL import Image,ImageDraw
jobs=json.load(open(sys.argv[1])); W=int(sys.argv[4]) if len(sys.argv)>4 else 300; cols=int(sys.argv[3])
D=dict(cw=800,ch=1000,max=1100,height=1.8,x=0,time=3)
rooms={}
for j in jobs: rooms.setdefault(j['room'],[]).append({**D,**j})
groups=[[] for _ in range(3)]
for r in sorted(rooms.values(),key=len,reverse=True): min(groups,key=len).extend(r)
ps=[]
for i,g in enumerate(groups):
    if not g: continue
    json.dump(g,open(f'g{i}.json','w'))
    ps.append(subprocess.Popen(f'node record.mjs g{i}.json g{i} >/dev/null && timeout 250 python3 replay.py g{i} | grep -E "ERR|SHADER|LINK|rror"; rm -f g{i}.bin g{i}.jsonl',shell=True))
for p in ps: p.wait()
H=W*5//4; s=Image.new('RGB',(cols*(W+12),-(-len(jobs)//cols)*(H+26)),(7,26,30)); d=ImageDraw.Draw(s)
for k,j in enumerate(jobs):
    im=Image.open(f"out/{j['name']}.png"); c=j.get('crop'); im=im.crop((int((c[0]-c[2]/2)*im.width),int((c[1]-c[2]/2)*im.height),int((c[0]+c[2]/2)*im.width),int((c[1]+c[2]/2)*im.height))) if c else im; im=im.resize((W,H),3); m=Image.new('L',(W*2,H*2),0); q=ImageDraw.Draw(m); q.ellipse((0,0,W*2,W*2),fill=255); q.rectangle((0,W,W*2,H*2),fill=255)
    x,y=k%cols*(W+12)+6,k//cols*(H+26)+4; s.paste(im,(x,y),m.resize((W,H),3)); d.text((x+4,y+H+4),j['name'],fill=(220,240,240))
s.save(sys.argv[2],quality=90)
