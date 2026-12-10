import subprocess, os, sys
from PIL import Image, ImageDraw
ts=[int(x) for x in sys.argv[1].split(",")]; os.makedirs("full",exist_ok=True); tiles=[]
for t in ts:
    f=f"full/cap_{os.path.basename(sys.argv[3]) if len(sys.argv)>3 else ""}{t}.png"
    if not os.path.exists(f): subprocess.run(["ffmpeg","-v","error","-ss",str(t),"-i",sys.argv[3] if len(sys.argv)>3 else "clips/intro.mp4","-frames:v","1","-y",f])
    im=Image.open(f).crop((0,780,1920,1080)).resize((960,150)); d=ImageDraw.Draw(im); d.rectangle((0,0,40,14),fill="black"); d.text((2,1),str(t),fill="yellow"); tiles.append(im)
S=Image.new("RGB",(1920,150*((len(tiles)+1)//2)))
for i,im in enumerate(tiles): S.paste(im,((i%2)*960,(i//2)*150))
S.save(sys.argv[2],quality=85)
