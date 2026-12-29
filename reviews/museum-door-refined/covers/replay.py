"""Plays the recorded drawing commands on software OpenGL ES 3 and saves each finished picture."""
import os,sys,json,ctypes,time,mmap
os.environ.update(PYOPENGL_PLATFORM='egl',EGL_PLATFORM='surfaceless',LIBGL_ALWAYS_SOFTWARE='1',MESA_GLES_VERSION_OVERRIDE='3.2')
import OpenGL; OpenGL.ERROR_CHECKING=False; OpenGL.ERROR_LOGGING=False
from OpenGL import EGL as E
import OpenGL.GLES3 as g, OpenGL.GLES2 as g2
import numpy as np
from PIL import Image
name=sys.argv[1]; C=json.load(open('consts.json'))
d=E.eglGetPlatformDisplay(0x31DD,None,None) if hasattr(E,'eglGetPlatformDisplay') and E.eglGetPlatformDisplay else E.eglGetDisplay(None)
a,b=E.EGLint(),E.EGLint(); assert E.eglInitialize(d,a,b)
cfg=(E.EGLConfig*1)(); n=E.EGLint()
E.eglChooseConfig(d,(E.EGLint*5)(E.EGL_RENDERABLE_TYPE,0x40,E.EGL_SURFACE_TYPE,0,E.EGL_NONE),cfg,1,n)
E.eglBindAPI(E.EGL_OPENGL_ES_API)
ctx=E.eglCreateContext(d,cfg[0] if n.value else None,None,(E.EGLint*3)(0x3098,3,E.EGL_NONE)); assert ctx
assert E.eglMakeCurrent(d,None,None,ctx)
gl=ctypes.CDLL('libGLESv2.so.2')
F=ctypes.c_float; I=ctypes.c_int; V=ctypes.c_void_p; U=ctypes.c_uint
gl.glGetString.restype=ctypes.c_char_p; print(gl.glGetString(0x1F01),gl.glGetString(0x1F02))
blob=open(name+'.bin','rb').read(); base=ctypes.cast(ctypes.c_char_p(blob),V).value
ids={}; prem=False; locs={}
def gen(f):
    x=U(); getattr(gl,f)(1,ctypes.byref(x)); return x.value
GEN={'createBuffer':'glGenBuffers','createTexture':'glGenTextures','createFramebuffer':'glGenFramebuffers','createVertexArray':'glGenVertexArrays','createRenderbuffer':'glGenRenderbuffers'}
DEL={'deleteTexture':'glDeleteTextures','deleteFramebuffer':'glDeleteFramebuffers','deleteBuffer':'glDeleteBuffers','deleteRenderbuffer':'glDeleteRenderbuffers','deleteVertexArray':'glDeleteVertexArrays'}
main=gen('glGenFramebuffers'); rbs=[gen('glGenRenderbuffers') for _ in range(2)]
def screen(w,h):
    gl.glBindFramebuffer(0x8D40,main)
    for r,fmt,at in ((rbs[0],0x8058,0x8CE0),(rbs[1],0x81A6,0x8D00)):
        gl.glBindRenderbuffer(0x8D41,r); gl.glRenderbufferStorage(0x8D41,fmt,w,h); gl.glFramebufferRenderbuffer(0x8D40,at,0x8D41,r)
    assert gl.glCheckFramebufferStatus(0x8D40)==0x8CD5
lines=[json.loads(l) for l in open(name+'.jsonl')]
sizes=[l[2] for l in lines if l[0]=='__save']; k=0; screen(*sizes[0][1:])
def loc(l):
    t=tuple(l)
    if t not in locs: locs[t]=gl.glGetUniformLocation(ids[t[0]],t[1].encode())
    return locs[t]
def ptr(a): return V(base+a['b']) if a else V(0)
bad={}; t0=time.time()
for ln,(f,r,A) in enumerate(lines):
    G=lambda i:(0 if A[i] is None else ids[A[i]['o']] if isinstance(A[i],dict) else int(A[i]))
    if f in GEN: ids[r]=gen(GEN[f])
    elif f in DEL:
        if A[0]: gl[DEL[f]](1,ctypes.byref(U(G(0))))
    elif f=='createShader': ids[r]=gl.glCreateShader(A[0])
    elif f=='createProgram': ids[r]=gl.glCreateProgram()
    elif f=='shaderSource':
        s=A[1].encode(); gl.glShaderSource(G(0),1,ctypes.byref(ctypes.c_char_p(s)),None)
    elif f=='compileShader':
        gl.glCompileShader(G(0)); x=I(); gl.glGetShaderiv(G(0),0x8B81,ctypes.byref(x))
        if not x.value:
            q=ctypes.create_string_buffer(3000); gl.glGetShaderInfoLog(G(0),3000,None,q); print('SHADER',q.value.decode()); sys.exit(1)
    elif f=='linkProgram':
        gl.glLinkProgram(G(0)); x=I(); gl.glGetProgramiv(G(0),0x8B82,ctypes.byref(x))
        if not x.value:
            q=ctypes.create_string_buffer(3000); gl.glGetProgramInfoLog(G(0),3000,None,q); print('LINK',q.value.decode()); sys.exit(1)
    elif f.startswith('uniform'):
        L=loc(A[0]['l']) if A[0] else -1; v=f[7:]
        if v.endswith('v'):
            a=A[1]; arr=np.frombuffer(blob,np.float32 if v[1]=='f' else np.int32,a['n']//4,a['b']).copy() if 'b' in a else np.array(a['f'],np.float32 if v[1]=='f' else np.int32)
            gl['glUniform'+v](L,len(arr)//int(v[0]),arr.ctypes.data_as(V))
        else: gl['glUniform'+v](L,*[(F(x) if v[1]=='f' else I(int(x))) for x in A[1:]])
    elif f=='pixelStorei':
        if A[0]==0x9241: prem=bool(A[1])
        elif A[0]<0x9240 or A[0]>0x9243: gl.glPixelStorei(A[0],int(A[1]))
    elif f=='texImage2D':
        if len(A)==6:
            t,l,i,fm,ty,s=A; w,h=s['w'],s['h']; p=ptr(s)
            if prem:
                x=np.frombuffer(blob,np.uint8,w*h*4,s['b']).reshape(-1,4).astype(np.float32); x[:,:3]*=x[:,3:]/255; x=np.rint(x).astype(np.uint8); p=x.ctypes.data_as(V)
            gl.glTexImage2D(t,l,i,w,h,0,fm,ty,p)
        else: gl.glTexImage2D(*[int(x) for x in A[:8]],ptr(A[8]))
    elif f=='texImage3D': gl.glTexImage3D(*[int(x) for x in A[:9]],ptr(A[9]))
    elif f=='bufferData':
        if isinstance(A[1],dict): gl.glBufferData(A[0],ctypes.c_ssize_t(A[1]['n']),ptr(A[1]),A[2])
        else: gl.glBufferData(A[0],ctypes.c_ssize_t(int(A[1])),V(0),A[2])
    elif f=='bufferSubData': gl.glBufferSubData(A[0],ctypes.c_ssize_t(int(A[1])),ctypes.c_ssize_t(A[2]['n']),ptr(A[2]))
    elif f=='vertexAttribPointer': gl.glVertexAttribPointer(*[int(x) for x in A[:5]],V(int(A[5])))
    elif f=='vertexAttrib4f': gl.glVertexAttrib4f(int(A[0]),*map(F,A[1:]))
    elif f=='drawElements': gl.glDrawElements(A[0],int(A[1]),A[2],V(int(A[3])))
    elif f=='drawElementsInstanced': gl.glDrawElementsInstanced(A[0],int(A[1]),A[2],V(int(A[3])),int(A[4]))
    elif f=='bindFramebuffer': gl.glBindFramebuffer(A[0],G(1) or main)
    elif f in('drawBuffers','readBuffer') :
        if f=='readBuffer': gl.glReadBuffer(A[0])
        else:
            q=[int(x) for x in A[0]['f']]; gl.glDrawBuffers(len(q),(U*len(q))(*q))
    elif f in('clearColor','polygonOffset'): gl['gl'+f[0].upper()+f[1:]](*map(F,A))
    elif f=='texParameterf': gl.glTexParameterf(A[0],A[1],F(A[2]))
    elif f=='__save':
        w,h=A[1:]; gl.glFinish(); gl.glBindFramebuffer(0x8CA8,main); o=np.empty((h,w,4),np.uint8); gl.glPixelStorei(0x0D05,1)
        gl.glReadPixels(0,0,w,h,0x1908,0x1401,o.ctypes.data_as(V)); Image.fromarray(o[::-1,:,:3]).save(f'out/{A[0]}.png'); print(A[0],w,h,round(time.time()-t0,1),flush=True)
        k+=1
        if k<len(sizes) and sizes[k][1:]!=sizes[k-1][1:]: screen(*sizes[k][1:])
    else: gl['gl'+f[0].upper()+f[1:]](*[G(i) for i in range(len(A))])
    e=gl.glGetError()
    if e and (f,e) not in bad: bad[(f,e)]=1; print('ERR',ln,f,hex(e),str(A)[:160])
