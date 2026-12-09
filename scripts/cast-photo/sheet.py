import subprocess, sys, os
from PIL import Image, ImageDraw
src, start, end, step, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
FD="frames_"+os.path.basename(src).split(".")[0]; os.makedirs(FD, exist_ok=True)
ts=list(range(start,end,step)); cols=8; w,h=240,135
sheet=Image.new("RGB",(cols*w,((len(ts)+cols-1)//cols)*h))
for i,t in enumerate(ts):
    f=f"{FD}/{t}.jpg"
    if not os.path.exists(f):
        subprocess.run(["ffmpeg","-v","error","-ss",str(t),"-i",src,"-frames:v","1","-vf","scale=480:-1","-y",f])
    im=Image.open(f).resize((w,h)); d=ImageDraw.Draw(im); d.rectangle((0,0,44,14),fill="black"); d.text((2,1),str(t),fill="yellow")
    sheet.paste(im,((i%cols)*w,(i//cols)*h))
sheet.save(out,quality=80)
