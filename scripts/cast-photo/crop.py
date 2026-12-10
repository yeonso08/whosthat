OUT=__import__("sys").argv[2]
import subprocess, sys, os, cv2, json
VID=os.environ.get("VID","clips/intro.mp4")
from PIL import Image, ImageDraw
picks=json.loads(sys.argv[1]); os.makedirs("full",exist_ok=True); os.makedirs(OUT,exist_ok=True)
casc=cv2.CascadeClassifier(cv2.data.haarcascades+"haarcascade_frontalface_default.xml")
tiles=[]
for key,t in [(k,t) for k,ts in picks.items() for t in (ts if isinstance(ts,list) else [ts])]:
    cid=key
    f=f"full/{os.path.basename(VID)}_{cid}_{t}.png"
    if not os.path.exists(f):
        subprocess.run(["ffmpeg","-v","error","-ss",str(t),"-i",VID,"-frames:v","1","-y",f])
    img=cv2.imread(f); g=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY)
    faces=sorted([r for r in casc.detectMultiScale(g,1.05,4,minSize=(100,100)) if r[1]<450],key=lambda r:-r[2]*r[3])
    if len(faces)==0: print(cid,t,"no face"); continue
    x,y,w,h=faces[0]; side=int(w*2.7); cx=x+w//2; top=max(0,y-int(h*0.55))
    side=min(side,1080-top); left=max(0,min(1920-side,cx-side//2))
    im=Image.open(f).crop((left,top,left+side,top+side)).resize((600,600),Image.LANCZOS)
    out=f"{OUT}/{cid}_{t}.jpg"; im.convert("RGB").save(out,quality=90); tiles.append((cid,t,out)); print(cid,t,(x,y,w,h),side)
S=Image.new("RGB",(6*300,((len(tiles)+5)//6)*300),"white")
for i,(cid,t,out) in enumerate(tiles):
    im=Image.open(out).resize((300,300)); d=ImageDraw.Draw(im); d.rectangle((0,0,160,14),fill="black"); d.text((2,1),f"{cid} {t}",fill="yellow"); S.paste(im,((i%6)*300,(i//6)*300))
S.save(OUT+"_sheet.jpg",quality=85)
