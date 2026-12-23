"""Đếm chỗ lệch giao diện trong web/src. Chạy ở gốc kho: python -I -X utf8 docs/superpowers/specs/2026-12-23-dong-bo-giao-dien/dem.py [--tep]
--tep: in thêm từng nút tự viết (tệp:dòng). Chỉ đọc mã, không mở trình duyệt."""
import collections, glob, re, sys

CHUNG = re.compile(r'\b(btn|link|link-nho|nut-[\w-]+|NUT\w*|LINK\w*|btnChan)\b')

def the(s, i):
    """Thuộc tính của thẻ mở bắt đầu ở i, tới dấu > ngoài mọi ngoặc nhọn và nháy (bỏ qua => trong onClick)."""
    sau, nhay, j = 0, '', i
    while j < len(s):
        c = s[j]
        if nhay:
            if c == nhay and s[j - 1] != '\\': nhay = ''
        elif c in '"`' or (c == "'" and sau): nhay = c
        elif c == '{': sau += 1
        elif c == '}': sau -= 1
        elif c == '>' and sau == 0: return s[i:j]
        j += 1
    return s[i:]

def nhom(p):
    return p.split('/')[3] if '/modules/' in p else 'ui' if '/ui/' in p else 'khung app'

COT = ['tệp', 'nút', 'nút tự viết', 'tự viết, không focus', 'KhungPanel', 'Modal', 'HopNeo', 'NoiTren', 'MenuDong', 'table trần', 'select trần', 'hover tự viết', 'title']
bang, tuviet = collections.defaultdict(collections.Counter), []
for p in sorted(glob.glob('web/src/**/*.tsx', recursive=True)):
    p = p.replace('\\', '/')
    if '/modules/dev/' in p or '.test.' in p: continue
    s, b = open(p, encoding='utf8').read(), bang[nhom(p)]
    b['tệp'] += 1
    for m in re.finditer(r'<button\b', s):
        t = the(s, m.end())
        b['nút'] += 1
        k = t.find('className=')
        lop = t[k:] if k >= 0 else ''
        if not CHUNG.search(lop):
            b['nút tự viết'] += 1
            if 'focus' not in lop: b['tự viết, không focus'] += 1
            tuviet.append(f"{p}:{s.count(chr(10), 0, m.start()) + 1}  {lop[:90].splitlines()[0] if lop else '(không class)'}")
    for ten in ('KhungPanel', 'Modal', 'HopNeo', 'NoiTren', 'MenuDong'): b[ten] += len(re.findall(rf'<{ten}\b', s))
    b['table trần'] += len(re.findall(r'<table\b', s)); b['select trần'] += len(re.findall(r'<select\b', s))
    b['hover tự viết'] += len(re.findall(r'(?<![\w-])hover:', s)); b['title'] += len(re.findall(r'\btitle=[{"]', s))

print('| nhóm | ' + ' | '.join(COT) + ' |\n|' + '---|' * (len(COT) + 1))
tong = collections.Counter()
for k in sorted(bang, key=lambda k: -bang[k]['nút']):
    tong.update(bang[k]); print(f'| {k} | ' + ' | '.join(str(bang[k][c]) for c in COT) + ' |')
print('| **tổng** | ' + ' | '.join(str(tong[c]) for c in COT) + ' |')
css = open('web/src/index.css', encoding='utf8').read()
print('\nBo góc trong index.css:', ', '.join(f'{v} ×{n}' for v, n in collections.Counter(re.findall(r'border-radius:\s*([\d.]+(?:px|rem))\s*;', css)).most_common()))
print('Cỡ chữ lẻ trong tsx:', ', '.join(f'{v} ×{n}' for v, n in collections.Counter(x for p in glob.glob('web/src/**/*.tsx', recursive=True) for x in re.findall(r'text-\[(\d+(?:\.\d+)?px)\]', open(p, encoding='utf8').read())).most_common()))
if '--tep' in sys.argv: print('\n'.join(tuviet))

assert the('<button onClick={() => a > b} className="btn">x', 7) == ' onClick={() => a > b} className="btn"'
