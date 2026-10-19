import sys
src = sys.argv[1] if len(sys.argv) > 1 else 'index.html'
out = sys.argv[2] if len(sys.argv) > 2 else 'index.complete.html'
h = open(src, encoding='utf-8').read()
js = open('pro.js', encoding='utf-8').read()
fixes = [
    ('let cameraX = playerX * roadWidth - x;', 'let cameraX = -playerX * roadWidth - x;'),
    ('(p2Scale * (playerX * roadWidth - (x + seg.curve))', '(p2Scale * (-playerX * roadWidth - (x + seg.curve))'),
]
for a, b in fixes:
    if h.count(a) != 1:
        sys.exit('ERÈ: pa jwenn egzakteman yon fwa -> ' + a)
    h = h.replace(a, b)
if 'Cyber Run Pro — pro.js' in h:
    sys.exit('pro.js deja anndan fichye a')
if h.count('</body>') != 1:
    sys.exit('ERÈ: </body> pa jwenn')
h = h.replace('</body>', '<script>\n' + js + '\n</script>\n</body>')
open(out, 'w', encoding='utf-8').write(h)
print('OK ->', out)
