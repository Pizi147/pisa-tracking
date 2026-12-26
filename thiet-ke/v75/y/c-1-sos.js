/* 1 · Danh sách Học Viên › Đang SOS: một HV một dòng, số liệu đọc từ khung SOS của nhóm A nên khớp với khung mở ra ; không có A thì tính từ việc của nhóm C */
const C = CHUNG.c, TEN_K = { L: 'Listening', R: 'Reading', W: 'Writing', W1: 'Writing Task 1', W2: 'Writing Task 2', S: 'Speaking' };
/* một HV có kết quả phương án quá hạn, để thấy trạng thái "Quá hạn" (GV này không có màn riêng) */
C.VIEC['Đặng Thanh Quân'] ??= [{ muc: 'case-hoc-thuat', nhom: 'Kết quả PA', lops: ['CP FT 05'], ds: ['Trương Gia Huy'], viec: 'Kết quả PA', han: '11/09/26', kn: ['W1'], goi: 'moCase', luot: 'MT1' }];

function doc(h) {
  const A = CHUNG.A, m = C.lich.mtGan(h); let r;
  if (A) {
    A.moi(h.ten); const a = A.HV[h.ten], s = A.ST[h.ten], ks = Object.keys(s.c).filter((k) => s.k[k]);
    r = { tuan: a.tuan, luot: a.luot, ov: +a.ovr || 0, kv: +a.kv || 0, ke: a.ke, keKv: a.keKv, mo: s.mo, ph: A.tienPh(h.ten),
      ca: !s.mo ? [] : ks.map((k) => { const c = s.c[k], v = A.viecCase(h.ten, k), p = c.pa.at(-1); return { k, diem: +a.kn[k][0] || 0, pa: c.tt === 'mota' ? '' : A.dongNd && p.nd ? `<span class="c-pa"><b>${A.tenPa?.(p) || p.loai}</b>${A.dongNd(p.nd)}</span>` : [p.loai, p.nd].filter(Boolean).join(' · '), gv: A.gv(h.ten, k), tt: v[3], viec: v[0], han: v[2] === 'lam' ? v[1] : '' }; }) };
  } else {
    const v = Object.keys(C.VIEC).flatMap((ai) => C.viec(ai).filter((x) => x.kn && x.ds.includes(h.ten)).map((x) => ({ ...x, ai }))), chon = v.some((x) => /^Chọn bước/.test(x.viec));
    r = { tuan: m?.tuan || '', luot: m?.mt || '', ov: m?.ov || 0, kv: m?.kv || 0, ke: C.lop(h.lop).test, keKv: '', mo: !chon, ph: [0, h.sos[0]],
      ca: chon ? [] : h.sos[1].map((k) => { const x = v.find((y) => y.kn.some((z) => z[0] === k)), l = C.lop(h.lop).day; return { k, diem: m?.kn[k === 'W' ? 'W2' : k] || 0, pa: x?.viec === 'Mô tả Case' ? '' : 'Xếp tự học', gv: x?.ai || l[k === 'W' ? 'W2' : k], tt: x?.viec || 'PA đang chạy', viec: x?.viec, han: x?.han || '' }; }) };
  }
  const soPa = r.ca.filter((c) => c.pa).length, qua = r.ca.some((c) => c.pa && c.han && C.qua(c.han)), chua = !r.ca.length || soPa < r.ca.length, cho = r.ca.filter((c) => c.viec === 'Xác nhận PA').length;
  /* MT kế chưa đặt kỳ vọng: 0.5 trên kỳ vọng vừa rồi, không quá Target */
  r.keKv ||= r.kv ? Math.min(+h.target || 9, r.kv + 0.5).toFixed(1) : '';
  return { ...r, soPa, qua, chua, tt: qua ? 'qua' : chua ? 'chua' : cho ? 'cho' : 'lam', chu: qua ? 'Quá hạn' : !chua ? (cho ? `${cho} chờ xác nhận` : 'Đang làm') : soPa ? `${r.ca.length - soPa} chưa có PA` : 'Chưa có PA' };
}
const dongMo = (h) => { const r = doc(h);
  return `<div class="c-mo-sos">${r.ca.length ? `<table><thead><tr><th>Kỹ năng</th><th>Điểm</th><th>Phương án</th><th>GV</th><th>Bước</th><th class="phai">Hạn</th><th></th></tr></thead><tbody>${r.ca.map((c) => `<tr data-case="${h.ten}|${c.k}" tabindex="0" role="button"><td><b>${TEN_K[c.k]}</b></td><td>${c.diem ? C.lich.diem(c.diem, r.kv) : ''}</td><td>${c.pa || '<b class="c-do">Chưa có PA</b>'}</td><td class="c-nhat">${c.gv || ''}</td><td>${c.tt}</td><td class="phai c-han ${c.han ? C.mauHan(c.han) : ''}">${c.han}</td><td class="so c-nhat" aria-hidden="true">›</td></tr>`).join('')}</tbody></table>` : '<p>Chưa chọn bước SOS, chưa mở Case</p>'}<footer><button type="button" class="btn btn-primary h-9" data-hv="${h.ten}">Hồ sơ HV</button><button type="button" class="btn h-9" data-sos="${h.ten}">Tuyến SOS</button><button type="button" class="btn h-9" data-them="${h.ten}">+ Case</button></footer></div>`; };
C.sosDs = { doc, dongMo, TEN_K };
