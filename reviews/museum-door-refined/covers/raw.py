from PIL import Image
A='/home/claude/resume/assets/emergence/'
for n in ('murals','moonless','signs'):
    i=Image.open(A+n+'.webp').convert('RGBA'); open(n+'.rgba','wb').write(i.tobytes()); open(n+'.size','w').write('%d %d'%i.size)
