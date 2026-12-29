import json,re
import OpenGL.GLES3 as g
import OpenGL.GLES2 as g2
d={}
for m in (g2,g):
    for k in dir(m):
        if k.startswith('GL_'):
            v=getattr(m,k)
            try: d[k[3:]]=int(v)
            except Exception: pass
d['UNPACK_PREMULTIPLY_ALPHA_WEBGL']=0x9241; d['UNPACK_FLIP_Y_WEBGL']=0x9240; d['UNPACK_COLORSPACE_CONVERSION_WEBGL']=0x9243
json.dump(d,open('consts.json','w')); print(len(d))
