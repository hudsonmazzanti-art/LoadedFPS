import sys
from PIL import Image
out,cols,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); ims=[Image.open(f).convert('RGB') for f in sys.argv[4:]]
ims=[i.resize((int(i.width*h/i.height),h)) for i in ims]; w=max(i.width for i in ims); r=-(-len(ims)//cols)
s=Image.new('RGB',(w*cols,h*r))
for k,i in enumerate(ims): s.paste(i,(k%cols*w,k//cols*h))
s.save(out)
