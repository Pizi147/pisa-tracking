"""Hai tệp: so trước / sau từng đường. Một tệp: xếp câu đọc nhiều nhất. Cách dùng ở đầu chay.mjs."""
import json, sys, re, collections
ds = [json.load(open(x, encoding='utf-8')) for x in sys.argv[1:3]]
if len(ds) == 2:
    a, b = ds; A = B = 0; khac = []
    for k in a:
        if k not in b: continue
        x, y = a[k], b[k]; A += x['doc']; B += y['doc']
        if (x['status'], x['body']) != (y['status'], y['body']): khac.append(k)
        print('%8d → %7d (%4.0f%%) · câu %3d → %3d · %4.0f → %4.0f ms %s%s' % (x['doc'], y['doc'], 100 * y['doc'] / max(1, x['doc']), x['n'], y['n'], x['ms'], y['ms'], k, '  KHÁC' if k in khac else ''))
    print('TỔNG', A, '→', B, '%.0f%%' % (100 * B / max(1, A)), 'khác nội dung:', khac)
    sys.exit(bool(khac))
g = collections.defaultdict(lambda: [0, 0, 0, 0, ''])
for k, v in ds[0].items():
    for d in v['ds']:
        x = g[re.sub(r'\s+', ' ', d['sql']).strip()]; doc = d.get('doc') or 0
        if doc > x[3]: x[3], x[4] = doc, k
        x[0] += 1; x[1] += doc; x[2] += d.get('tra') or 0
for s, x in sorted(g.items(), key=lambda i: -i[1][1])[:30]:
    print('%8d đọc %6d trả ×%-3d nhiều nhất %d ở %s | %s' % (x[1], x[2], x[0], x[3], x[4], s[:170]))
