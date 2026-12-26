/* Mục 5: SOS. GVCN chọn bước và kỹ năng cùng một chỗ → Mở tuyến → Tiếp sang Case của mình. Việc con của TVV, GVCN, BPXL, GĐCN. Đang theo dõi. */
const A = CHUNG.A, VIEC = { ph: 'Trao đổi với PH', gap: 'GVCN gặp HV', lich: 'Xếp lịch họp', hop: 'Kết quả họp' }, HAN = { ph: A.han.viec, gap: A.han.viec, lich: A.han.viec, hop: A.han.hop };
const cnCua = (ten) => A.nguoi(A.HV[ten].lop).gvcn, lam = (ten, b) => (b !== 'ph' && A.ST[ten].ngB?.[b]) || ({ ph: A.tvv(ten), gap: cnCua(ten), lich: XEPLICH, hop: BINH })[b], cha = (b) => (b === 'lich' ? 'hop' : b);
const viecPh = (ten) => A.HV[ten].buoc.filter((b) => A.ST[ten].b[b]).flatMap((b) => (b === 'hop' ? ['lich', 'hop'] : [b]));
A.hanB = (ten, b) => A.ST[ten].hanB?.[b] || HAN[b];
A.tienPh = (ten) => { const d = viecPh(ten); return [d.filter((b) => A.ST[ten].xong[b]).length, d.length]; };
A.hanSos = (ten) => { const s = A.ST[ten], [x, n] = A.tienPh(ten); return !s.mo ? s.hanB?.chon || A.han.chon : s.duyet === 'cho' && !n ? A.han.duyet : x === n ? '' : A.hanB(ten, viecPh(ten).filter((b) => !s.xong[b]).pop()); };
/* bỏ gì thì phải có lý do ; kỹ năng đang chạy PA không bỏ được ở đây */
const chayTruoc = (ten, k) => A.HV[ten].kn[k][2] === 'chay' || !!A.ST[ten].c[k].noi;
const bo = (ten, s = A.ST[ten]) => { const h = A.HV[ten]; return [...h.buoc.filter((b) => !s.b[b]).map((b) => ['b' + b, A.BUOC[b]]), ...Object.keys(h.kn).filter((k) => !s.k[k]).map((k) => ['k' + k, A.KN[k]])]; };
const soTich = (ten, s = A.ST[ten]) => { const h = A.HV[ten]; return h.buoc.filter((b) => s.b[b]).length + Object.keys(h.kn).filter((k) => s.k[k]).length; };
const dongLy = (t) => (t ? `<li class="a-ly"><span>${A.thoat(t)}</span></li>` : '');
const di = (t) => t.replace(/data-bam="/g, 'data-a="di:');
/* Tuyến sau khi mở. BPXL chỉ thấy phần phối hợp. */
A.dsTuyen = (ten, nay, toi, vai) => {
  const h = A.HV[ten], s = A.ST[ten], [x, n] = A.tienPh(ten), kin = vai === 'BPXL', cho = s.duyet === 'cho';
  if (!h.m && !h.mini) return di(tuyen('', Object.keys(h.kn).filter((k) => s.k[k]).map((k) => { const [, hn, tt, chuV] = A.viecCase(ten, k), y = 'case:' + k; return buoc({ tt: tt === 'xong' ? 'xong' : 'dang', ten: A.KN[k], ng: A.la(A.gv(ten, k), toi), ct: chuV, han: tt === 'xong' ? '14/09/26' : hn, bam: nay === y ? '' : y, nay: nay === y }); }).join('')));
  if (!h.m) { const k = Object.keys(h.kn)[0], [, han, tt, chuV] = A.viecCase(ten, k); return di(tuyen('', buoc({ tt: 'xong', ten: 'Chốt cuối khoá', ng: A.la(VY, toi), ct: `${h.luot} ${h.kn[k][0]}`, han: s.moNgay }) + buoc({ tt: tt === 'xong' ? 'xong' : 'dang', con: 1, ten: A.KN[k], ng: A.la(A.gv(ten, k), toi), ct: chuV, han: tt === 'xong' ? '14/09/26' : han, nay: nay === 'case:' + k, bam: nay === 'case:' + k ? '' : 'case:' + k }))); }
  const dau = buoc({ tt: 'xong', ten: `Máy báo SOS ${h.m}`, ng: 'Máy', ct: kin || !h.ovr ? '' : `Overall ${h.ovr}`, han: s.moNgay || '14/09/26' });
  if (!s.mo) return tuyen('', dau + buoc({ tt: 'dang', ten: 'Chọn bước SOS', ng: A.la(cnCua(ten), toi), han: A.hanSos(ten) }));
  const boDong = (tenBuoc, ma) => buoc({ tt: 'bo', con: 1, ten: tenBuoc, ct: cho ? 'Chờ Head duyệt bỏ' : 'Đã bỏ' }) + dongLy(s.ly[ma]);
  const ph = h.buoc.map((b) => (!s.b[b] ? boDong(A.BUOC[b], 'b' + b) : (b === 'hop' ? ['lich', 'hop'] : [b]).map((y) => buoc({ tt: s.xong[y] ? 'xong' : 'dang', con: 1, ten: VIEC[y], ng: lam(ten, y) ? A.la(lam(ten, y), toi) : '<span class="text-soon font-semibold">Chưa có TVV</span>', ct: y === 'hop' && !s.xong.hop && !s.xong.lich ? 'Chờ xếp lịch' : '', han: s.xong[y] || A.hanB(ten, y), bam: nay === y ? '' : y, nay: nay === y })).join(''))).join('');
  const kns = Object.keys(h.kn).map((k) => { if (!s.k[k]) return boDong(A.KN[k], 'k' + k); const [, han, tt, chuV] = A.viecCase(ten, k), y = 'case:' + k; return buoc({ tt: tt === 'xong' ? 'xong' : 'dang', con: 1, ten: A.KN[k], ng: s.c[k].choGv ? 'Chờ phân công GV' : A.la(A.gv(ten, k), toi), ct: chuV, han: tt === 'xong' ? '14/09/26' : han, bam: nay === y ? '' : y, nay: nay === y }); }).join('');
  return di(tuyen(n ? (x === n ? 'Phối hợp xong' : `Phối hợp <b>${x}/${n}</b>`) : cho ? 'Chờ Head duyệt' : '', dau + buoc({ tt: 'xong', ten: 'Chọn bước SOS', ng: A.la(cnCua(ten), toi), han: s.moNgay || '14/09/26' }) + (h.buoc.length ? nhomTn('Phối hợp') + ph : '') + (kin ? '' : nhomTn('Kỹ năng cần PA') + kns)));
};
const oTich = (s, ma, ten, ng, ct, h) => { const on = s[ma[0]][ma.slice(1)], id = 'a-t-' + ma; return `<li class="tb con chon-b ${on ? '' : 'tat'}"><label class="a-o-tich"><input type="checkbox" id="${id}" data-o="t${ma}" data-tich="${ma}" ${on ? 'checked' : ''}></label><label class="tb-ten" for="${id}">${ten}</label><span class="tb-ng">${ng === 'Bạn' ? '<span class="ban">Bạn</span>' : ng}</span><span class="tb-ct">${ct}</span></li>${on ? '' : `<li class="chon-ld"><input class="field w-full" data-o="ly${ma}" data-ly="${ma}" value="${A.thoat(s.ly[ma] || '')}" placeholder="Lý do bỏ" aria-label="Lý do bỏ ${ten}"></li>`}`; };
const vb = (ten, nd) => `<div class="vb muc-pn"><div class="vb-dau"><h3 class="muc-h">${ten}</h3></div><div class="vb-nd">${nd}</div></div>`;
const sosTruoc = (h, kin) => (h.truoc && !kin ? `<details class="ls muc-pn a-truoc"><summary><span class="muc-h">SOS trước</span><span class="muc-phu">SOS ${h.truoc.m} · ${h.truoc.luot} · ${h.truoc.tuan}</span><svg class="ls-chev" viewBox="0 0 12 12"><path d="M3 4.5l3 3 3-3"/></svg></summary><ul class="a-truoc-ds"><li><b>Trao đổi với PH</b><span>PH nhờ GV báo điểm mỗi tháng</span></li><li><b>Reading</b><span>Xếp tự học · Tiến bộ một phần</span></li></ul></details>` : '');
const phu = (h, v) => [A.pill(h.m), h.lop, `${h.luot} · ${h.tuan}`];
A.VE.sos = (v) => {
  const h = A.HV[v.ten], s = A.ST[v.ten], gvcn = cnCua(v.ten), cua = v.toi === gvcn || v.vai === 'Head' || v.vai === 'Admin', chonBuoc = (!s.mo || v.doi) && cua, o = v.doi || s, han = A.hanSos(v.ten), n = soTich(v.ten, o), kin = v.vai === 'BPXL';
  let giua = '';
  if (chonBuoc) { const ds = Object.keys(h.kn);
    giua = di(tuyen(`Chọn <b>${n}/${h.buoc.length + ds.length}</b>`, buoc({ tt: 'xong', ten: `Máy báo SOS ${h.m}`, ng: 'Máy', ct: h.ovr ? `Overall ${h.ovr}` : '', han: '14/09/26' }) + nhomTn('Phối hợp') + h.buoc.map((b) => (s.xong[b] ? buoc({ tt: 'xong', con: 1, ten: A.BUOC[b], ng: A.la(lam(v.ten, b), v.toi), han: s.xong[b] }) : oTich(o, 'b' + b, A.BUOC[b], b === 'hop' ? 'Thu Trang · Bình' : A.la(lam(v.ten, b), v.toi), ''))).join('') + nhomTn('Kỹ năng cần PA') + ds.map((k) => (chayTruoc(v.ten, k) || s.c[k].tt === 'chay' ? buoc({ tt: 'dang', con: 1, ten: A.KN[k], ng: A.la(A.gv(v.ten, k), v.toi), ct: 'PA đang chạy', bam: 'case:' + k }) : oTich(o, 'k' + k, A.KN[k], A.la(A.gv(v.ten, k), v.toi), `<span class="a-diem"><b>${h.kn[k][0]}</b> ${A.lech(h.kn[k][1])}</span>`))).join(''))); }
  else giua = A.dsTuyen(v.ten, '', v.toi, v.vai);
  const than = `${A.nguoiViec(v, gvcn, han || '–')}${s.duyet === 'cho' ? `<div class="a-dong canh"><b>Chờ Head duyệt bỏ</b><span>${bo(v.ten).map((x) => x[1]).join(', ')} · ${A.han.duyet}</span>${cua ? '<button type="button" class="link-nho" data-a="doiBuoc">Sửa</button>' : ''}</div>` : ''}${A.oTvv(v)}${vb('Mô tả', A.moTa(h, !kin))}${sosTruoc(h, kin)}<div>${giua}</div>${A.duoi(v)}`;
  const tiep = s.mo && Object.keys(h.kn).find((k) => s.k[k] && A.gv(v.ten, k) === v.toi && A.viecCase(v.ten, k)[2] === 'lam');
  return { ten: `${v.doi ? 'Đổi bước SOS' : s.mo ? 'SOS' : 'Chọn bước SOS'} · ${v.ten}`, phu: phu(h), menu: cua && s.mo && !v.doi, mucMenu: () => [['Đổi bước', () => A.LAM.doiBuoc(v._pn)]], than, chan: `${v.doi ? '<button type="button" class="btn" data-a="thoiDoi">Không đổi</button>' : '<button type="button" class="btn" data-a="dong" data-dong>Đóng</button>'}${chonBuoc ? `<span class="a-thieu" data-thieu></span><button type="button" class="btn btn-primary" data-a="moTuyen">${!n || (v.doi && bo(v.ten, o).length) ? 'Gửi Head duyệt' : v.doi ? 'Lưu' : 'Mở tuyến'}</button>` : tiep ? `<span class="flex-1"></span><button type="button" class="btn btn-primary" data-a="di:case:${tiep}">Tiếp · ${A.KN[tiep]} ›</button>` : '<span class="flex-1"></span>'}`,
    sau: (pn) => { v._pn = pn; if (chonBuoc) soi(pn, v); }, go: (pn, t) => { if (t.dataset.ly) { (v.doi || A.ST[v.ten]).ly[t.dataset.ly] = t.value; soi(pn, v); } }, doi: (pn, t) => { if ('tvv' in t.dataset) return A.chonTvv(pn, t); const ma = t.dataset.tich; if (!ma) return; (v.doi || A.ST[v.ten])[ma[0]][ma.slice(1)] = t.checked; A.lai(pn); if (!t.checked) $(`[data-ly=${ma}]`, pn)?.focus(); } };
};
/* thiếu lý do thì nút vẫn bấm được: đưa tới đúng ô và nói rõ còn thiếu gì */
const soi = (pn, v) => { const o = v.doi || A.ST[v.ten], chu = (m) => (o.ly[m] || '').trim(), t = bo(v.ten, o).filter(([m]) => chu(m).length < 3), ngan = t.length && t.every(([m]) => chu(m)), e = $('[data-thieu]', pn); e.textContent = t.length ? `${ngan ? 'Lý do cần từ 3 ký tự' : 'Còn thiếu lý do'}: ${t.map((x) => x[1]).join(', ')}` : ''; e.classList.remove('do'); return t; };
/* các việc một tuyến SOS vừa sinh: bốn bước phối hợp, rồi Mô tả Case gộp theo GV ; sửa người, hạn ở khung vừa giao là sửa chính tuyến đó */
const viecSos = (ten, toi, vai) => { const h = A.HV[ten], s = A.ST[ten], sau = `<b>SOS ${h.m}</b> sau <b>${h.luot} · ${h.tuan}</b>`, noi = { ph: `Báo PH của <b>${ten}</b> về ${sau}.`, gap: `Gặp <b>${ten}</b> về ${sau}.`, lich: `Xếp lịch họp CX / GĐCN với <b>${ten}</b> và PH về ${sau}.`, hop: `Họp với <b>${ten}</b> và PH về ${sau}, ghi kết quả.` }, gvs = {};
  Object.keys(h.kn).filter((k) => s.k[k] && A.viecCase(ten, k)[2] === 'lam').forEach((k) => (gvs[A.gv(ten, k)] ??= []).push(k));
  return [...viecPh(ten).filter((b) => !s.xong[b]).map((b) => ({ viec: VIEC[b], dau: 'SOS', ten, lop: h.lop, nguoi: lam(ten, b) || 'Chưa có TVV', han: A.hanB(ten, b), mota: noi[b], tuyen: () => A.dsTuyen(ten, b, toi, vai), luu: (x) => { const t = A.ST[ten]; (t.hanB ||= {})[b] = x.han; if (b === 'ph') t.tvv = x.nguoi; else (t.ngB ||= {})[b] = x.nguoi; A.dongBo(ten); } })),
    ...Object.entries(gvs).map(([gv, ks]) => ({ viec: A.viecCase(ten, ks[0])[0], dau: 'SOS', kn: ks, theoC: A.theoChinh(ten, ks[0]), ten, lop: h.lop, nguoi: gv, han: A.viecCase(ten, ks[0])[1], mota: `Case <b>${ks.map((k) => A.KN[k]).join(', ')}</b> của <b>${ten}</b> sau <b>${h.luot} · ${h.tuan}</b>.`, tuyen: () => A.dsTuyen(ten, 'case:' + ks[0], toi, vai), luu: (x) => { ks.forEach((k) => Object.assign(A.ST[ten].c[k], { gv: x.nguoi, han: x.han })); A.dongBo(ten); } }))]; };
A.LAM.moTuyen = (pn) => { const v = pn._v, t = soi(pn, v); if (t.length) { $('[data-thieu]', pn).classList.add('do'); return $(`[data-ly=${t[0][0]}]`, pn)?.focus(); }
  const { ten, toi, vai } = v, d = v.doi, coBo = bo(ten, d || A.ST[ten]).length, ma = (x) => x.viec + x.nguoi, cu = d ? viecSos(ten, toi, vai).map(ma) : []; let ds = [];
  /* có việc mới thì hiện ngay các việc đó ; Hoàn tác về lại bước đang chọn */
  const f = (s) => { if (d) { Object.assign(s, structuredClone(d)); v.doi = null; } s.mo = true; s.duyet = coBo ? 'cho' : ''; ds = viecSos(ten, toi, vai).filter((x) => !cu.includes(ma(x))); if (!ds.length) return; const k = Object.keys(A.HV[ten].kn).find((y) => s.k[y] && A.gv(ten, y) === toi && A.viecCase(ten, y)[2] === 'lam'); return CHUNG.c.vuaGiao(ds, { them: coBo ? 'Phần bỏ chờ Head duyệt' : '', chinh: (p) => A.sang(p, { loai: 'sos', ten }), tiep: k ? [`Tiếp · ${A.KN[k]} ›`, (p) => A.sang(p, { loai: 'case', ten, kn: k })] : null }); };
  const lui = A.doi(pn, '', f, d ? 'Đổi bước SOS' : 'Mở tuyến'); if (!ds.length) return bao(`✓ ${d ? 'Đã đổi bước' : 'Đã mở tuyến'}${coBo ? ', gửi Head duyệt phần bỏ' : ''}`, lui); pn._v.hoan = () => { lui(); return 1; }; A.lai(pn); A.dongBo(ten); };
/* Đổi bước làm trên bản nháp: chưa bấm lưu thì tuyến đang chạy giữ nguyên */
A.LAM.doiBuoc = (pn) => { const { b, k, ly } = A.ST[pn._v.ten]; pn._v.doi = structuredClone({ b, k, ly }); A.lai(pn); };
A.LAM.thoiDoi = (pn) => { pn._v.doi = null; A.lai(pn); };
/* ---- vi phạm của HV ngoài lớp mẫu: chỉ đọc. hop = bậc xử lý kèm họp, lich = ngày BPXL xếp xong, việc Kết quả họp của GĐCN dùng chung khung với họp SOS ---- */
const VP_NGOAI = {
  'Trương Gia Huy': { gvcn: 'Đặng Thanh Quân', bac: 'RP 2.1 + M', xl: '11/09/26', hop: 1, lich: '14/09/26', ph: '13/09/26', han: '20/09/26', vp: [['10/09/26', 'BTVN', 'Không nộp bài Writing Task 2 ba buổi liền', 'W2', LINH], ['08/09/26', 'Chuyên cần', 'Nghỉ hai buổi liền không báo', '', 'Đặng Thanh Quân']] },
  'Lâm Bảo Ngọc': { gvcn: 'Đặng Thanh Quân', bac: 'RP 2.1 + M', xl: '14/09/26', hop: 1, hanLich: '18/09/26', han: '27/09/26', vp: [['12/09/26', 'Thái độ / hành vi', 'Quay cóp trong bài thi MT1', '', 'Đặng Thanh Quân']] },
  /* hai thẻ đang chờ Head ở màn Duyệt */
  'Mai Hải Long': { gvcn: LINH, bac: 'RP 1.2', dich: 'RP 2.1 + M', xl: '14/09/26', duyet: '17/09/26', vp: [['11/09/26', 'Thái độ / hành vi', 'Đánh bạn trong giờ, bạn phải đi khám', 'R', HA]] },
  'Hồ Minh Quân': { gvcn: 'Lâm Quang Vinh', bac: 'RP 2.2', dich: 'Đình chỉ học tạm thời', xl: '14/09/26', duyet: '17/09/26', vp: [['12/09/26', 'Thái độ / hành vi', 'Mang thuốc lá điện tử vào lớp, lần hai', '', 'Lâm Quang Vinh'], ['09/09/26', 'Thái độ / hành vi', 'Mang thuốc lá điện tử vào lớp', '', 'Lâm Quang Vinh']] },
};
A.vpNgoai = (ten) => VP_NGOAI[ten];
const hopVp = (ten) => (VP_NGOAI[ten]?.hop ? VP_NGOAI[ten] : null);
const dsVp = (ten, toi) => { const x = VP_NGOAI[ten]; return vb('Vi phạm', x ? `<ul class="b-vpk a-vpk">${x.vp.map(([ngay, nhom, nd, k, ai]) => `<li><i>${ngay}</i><div class="min-w-0"><b>${nd}</b><span>${nhom}</span></div>${k ? kn(k) : '<span></span>'}<span class="b-vp-ai">${A.la(ai, toi)}</span></li>`).join('')}</ul>` : 'Chưa có mô tả'); };
const tuyenVp = (v, nay = '') => { const x = VP_NGOAI[v.ten] || {}, xong = A.ST[v.ten].xong.hop, lich = x.lich || A.ST[v.ten].xong.lich, kin = v.vai === 'BPXL', b = (o) => buoc({ ...o, ng: A.la(o.ng, v.toi) }), ghi = [...new Set((x.vp || []).map((y) => y[4]))];
  return di(tuyen('', (x.vp ? b({ tt: 'xong', ten: kin ? 'Ghi vi phạm' : `Ghi ${x.vp.length} vi phạm`, ng: ghi.length > 1 ? `${ghi.length} người` : ghi[0], han: x.vp[0][0] }) : '') + b({ tt: x.xl ? 'xong' : 'dang', ten: 'Xử lý vi phạm', ng: x.gvcn || v.ng, ct: kin ? '' : x.dich || x.bac, han: x.xl || v.han }) + (x.duyet ? b({ tt: 'dang', ten: 'Head duyệt', ng: VY, han: x.duyet }) : '') + (x.hop ? b({ tt: lich ? 'xong' : 'dang', con: 1, ten: 'Xếp lịch họp', ng: XEPLICH, han: lich || x.hanLich, nay: nay === 'lich', bam: nay === 'lich' || x.lich ? '' : 'lich' }) + b({ tt: xong ? 'xong' : 'dang', con: 1, ten: 'Kết quả họp', ng: BINH, han: xong || x.han, nay: nay === 'hop', bam: nay === 'hop' || kin ? '' : 'hop' }) : '') + b({ tt: x.ph ? 'xong' : 'cho', con: x.hop ? 1 : 0, ten: 'Trao đổi với PH', ng: A.tvv(v.ten) || 'TVV', han: x.ph }))); };
/* dòng việc của GĐCN: một nguồn, có ở mọi màn Công việc */
const nhoHop = {}, hopCua = (b, viec, han) => (nhoHop[b] ??= Object.keys(VP_NGOAI).filter((t) => hopVp(t) && !(b === 'lich' && VP_NGOAI[t].lich)).map((t) => ({ v: { muc: 'y-thuc', nhom: 'Vi phạm', lops: [CHUNG.c.hv(t).lop], ds: [t], viec, luot: 'Vi phạm', han: han(VP_NGOAI[t]), goi: 'moHopVp', get xong() { return !!A.ST[t]?.xong[b]; }, set xong(x) {} }, mo: { loai: b, ten: t } })));
A.viecHop = () => hopCua('hop', 'Kết quả họp', (x) => x.han);
A.viecLich = () => hopCua('lich', 'Xếp lịch họp', (x) => x.hanLich);
CHUNG.moHopVp = ({ ten, vai = 'GĐCN / CX', viec = '', toi = TOI[vai] }) => A.moKhung({ loai: /^Xếp lịch/.test(viec) ? 'lich' : 'hop', ten, toi, vai });
/* BPXL chỉ thấy các bước của tuyến: không bậc, không nội dung, không số vi phạm (N298 ⑤, N218) */
A.VE.vp = (v) => { const kin = v.vai === 'BPXL', x = VP_NGOAI[v.ten] || (kin && CHUNG.b?.buocVp?.(v.ten)) || {}; return { ten: `Vi phạm · ${v.ten}`, phu: [v.lop || A.HV[v.ten].lop, kin ? '' : x.bac], than: `${A.nguoiViec(v, v.ng || (x.duyet ? VY : x.gvcn), v.han || x.duyet || x.xl)}${kin ? '' : dsVp(v.ten, v.toi)}${tuyenVp(v)}${A.duoi(v)}`, chan: '<button type="button" class="btn" data-a="dong" data-dong>Đóng</button><span class="flex-1"></span>' }; };
A.LAM.di = (pn, a) => { const [loai, k] = a.split(':'); A.sang(pn, { loai, kn: k, ten: pn._v.ten }); };
/* ---- HV chưa có TVV: Head chọn ngay tại chỗ, chọn là lưu, việc báo PH sang TVV đó (N487 ⑥) ---- */
const CO_TVV = [MAI, 'Lê Thu'];
const chonO = (v, co) => `<select class="field" data-tvv data-o="tvv" aria-label="Chọn TVV"><option value="">Chọn TVV</option>${CO_TVV.map((n) => `<option ${n === co ? 'selected' : ''}>${n}</option>`).join('')}</select>${v.daTvv ? '<span class="a-tvv-luu"><span class="tt-luu da">✓ Đã lưu</span><button type="button" class="link-nho" data-a="hoanTac">Hoàn tác</button></span>' : ''}`;
A.oTvv = (v) => { const h = A.HV[v.ten], co = A.tvv(v.ten); if (!h.koTvv || (v.vai !== 'Head' && v.vai !== 'Admin') || (co && !v.daTvv)) return ''; return `<div class="a-tvv"><b>TVV</b><div>${chonO(v, co)}</div><span>${co ? `${co} báo PH · ${A.hanB(v.ten, 'ph')}` : 'Chưa có ai báo PH'}</span></div>`; };
A.chonTvv = (pn, t) => { const v = pn._v; v.daTvv = !!t.value; A.doi(pn, '', (s) => { s.tvv = t.value; if (s.theo && t.value && !s.theo.includes(t.value)) s.theo.push(t.value); }, t.value ? `Chọn TVV · ${t.value}` : 'Bỏ TVV'); const lui = A.lui; A.lui = () => { v.daTvv = false; lui(); }; };
/* việc báo PH ngoài SOS của HV chưa có TVV: [lớp, về gì, dòng phụ, hạn, việc trước, ngày] */
const KO_TVV = { 'Trương Gia Bảo': ['MB FT 105', 'Chuyển lớp', 'Từ MB FOU 12 lên MB FT 105.', '20/09/26', 'Quyết định chuyển lớp', '11/09/26', VY, 'W3 SEP'] };
Object.entries(KO_TVV).forEach(([t, [lop]]) => { A.HV[t] = { ten: t, lop, koTvv: 1, m: 0, luot: '', tuan: '', ovr: '', ovrL: '', kv: '', ke: '', keKv: '', tg: '', buoc: [], kn: {}, dat: [] }; });
/* "Từ MB FOU 12 lên …" → " từ MB FOU 12" */
const tuLop = (nd) => { const m = nd.match(/^Từ (MB \S+ \S+)/); return m ? ` từ ${m[1]}` : ''; };
A.VE.tvv = (v) => { const [lop, ve, nd, han, truoc, ngay, ng] = KO_TVV[v.ten], s = A.ST[v.ten], co = A.tvv(v.ten); s.theo ||= [...new Set([ng, VY])];
  return { ten: `Gán TVV · ${v.ten}`, phu: [lop, `${ve}${tuLop(nd)}`], than: `${A.nguoiViec(v, VY, han)}<div class="a-tvv"><b>TVV</b><div>${chonO(v, co)}</div><span>${co ? `${co} báo PH · ${han}` : 'Chưa có ai báo PH'}</span></div>${vb('Mô tả', `${nd}<dl class="c-tt"><dt>Vào lớp</dt><dd>${KO_TVV[v.ten][7]}</dd></dl>`)}${tuyen('', buoc({ tt: 'xong', ten: truoc, ng: A.la(ng, v.toi), han: ngay }) + buoc({ tt: co ? 'xong' : 'dang', con: 1, ten: 'Gán TVV', ng: A.la(VY, v.toi), han: co ? '14/09/26' : han, nay: 1 }) + buoc({ tt: co ? 'dang' : 'cho', con: 1, ten: 'Trao đổi với PH', ng: co || '–', han }))}${A.duoi(v)}`, chan: '<button type="button" class="btn" data-a="dong" data-dong>Đóng</button><span class="flex-1"></span>', doi: (pn, t) => { if ('tvv' in t.dataset) A.chonTvv(pn, t); } }; };
/* dòng việc của Head cho các HV chưa có TVV ; dòng nền cùng việc thì bỏ */
A.dsTvv = () => Object.entries(KO_TVV).map(([t, k]) => { return { v: { muc: 'y-thuc', nhom: 'Trao đổi với PH', lops: [k[0]], ds: [t], viec: 'Gán TVV', luot: k[1], them: tuLop(k[2]).trim(), han: k[3], goi: 'moTvv', get xong() { return !!A.tvv(t); }, set xong(x) {} }, mo: { loai: 'tvv', ten: t }, con: () => !A.tvv(t) }; });
CHUNG.moTvv = ({ ten, vai = 'Head' }) => { A.moi(ten); return A.moKhung({ loai: KO_TVV[ten] ? 'tvv' : 'ph', ten, toi: TOI[vai], vai }); };
/* ---- khối Case & phương án cho TVV, GĐCN: chỉ đọc, nói rõ GV đã chọn chưa ---- */
A.khoiPa = (ten) => { const h = A.HV[ten], s = A.ST[ten]; return `<section class="a-khoi muc-pn" aria-label="Case và phương án"><h3 class="muc-h">Case và phương án</h3><ul>${A.dauCot('Kỹ năng', 'Phương án', 'Phụ trách')}${Object.keys(h.kn).map((k) => { const c = s.c[k], p = c.pa.filter((x) => x.tt === 'chay').pop() || c.pa.at(-1); if (!s.k[k]) return `<li class="mo"><b>${A.KN[k]}</b><span>${s.duyet === 'cho' ? 'Chờ Head duyệt bỏ' : 'Không cần PA'}<small>${A.thoat(s.ly['k' + k] || '')}</small></span><i>${A.gv(ten, k)}</i></li>`;
  return `<li><button type="button" class="link" data-a="di:case:${k}">${A.KN[k]}</button><span>${c.noi ? `${p.loai} · chạy tiếp<small>GV chưa xác nhận · hạn ${A.viecCase(ten, k)[1]}</small>` : ['mota', 'pa'].includes(c.tt) ? `GV đang chọn<small>Hạn ${A.viecCase(ten, k)[1]}</small>` : `${p.loai} · đến ${p.den}${A.dongNd(p.nd)}`}</span><i>${A.gv(ten, k)}</i></li>`; }).join('')}</ul></section>`; };
/* ---- một khung cho bốn việc con phối hợp ---- */
const GOI = { ph: 'Đã báo PH gì, PH nói gì, hẹn gì', gap: 'HV nói gì, hẹn gì', lich: 'Họp ngày nào, mấy giờ, phòng nào', hop: 'Họp thống nhất điều gì, ai làm gì' };
Object.keys(VIEC).forEach((b) => { A.VE[b] = (v) => {
  const h = A.HV[v.ten], s = A.ST[v.ten], ng = lam(v.ten, b), cua = v.toi === ng || v.vai === 'Admin', kin = v.vai === 'BPXL', vp = ['hop', 'lich'].includes(b) && hopVp(v.ten), lichChu = s.kq.lichChu || (vp?.lich ? A.LICH_HOP : '');
  const kq = cua ? `<div class="a-o">${A.soan('kq', 'Kết quả', { goiY: GOI[b], html: s.kq[b + 'Chu'] || '' })}<div class="duoi-o" data-tt="kq" aria-live="polite">${v.da ? '<span class="tt-luu da">✓ Đã lưu</span><button type="button" class="link-nho" data-a="hoanTac">Hoàn tác</button>' : ''}</div></div>` : s.kq[b + 'Chu'] || '<span class="text-faint">Chưa có kết quả</span>'; v.da = 0; const tenKq = b === 'hop' ? 'Kết quả họp' : 'Kết quả / ghi chú';
  const than = `${A.nguoiViec(v, ng, vp ? (b === 'lich' ? vp.hanLich : vp.han) : A.hanB(v.ten, b), { ht: cua ? s.xong[b] || '' : null, trong: 'Chưa có TVV' })}${b === 'ph' ? A.oTvv(v) : ''}${b === 'lich' ? vb('Mô tả', `Xếp lịch họp CX / GĐCN với <b>${v.ten}</b> và PH về ${vp ? '<b>vi phạm</b>' : `<b>SOS ${h.m}</b> sau <b>${h.luot} · ${h.tuan}</b>`}.`) : vp ? (kin ? '' : dsVp(v.ten, v.toi)) : vb('Mô tả', A.moTa(h, !kin))}
    ${b === 'hop' ? vb('Lịch họp', lichChu || `<span class="text-faint">${XEPLICH} chưa xếp lịch</span>`) : ''}
    ${(b === 'ph' || b === 'hop') && !kin && !vp ? A.khoiPa(v.ten) : ''}${cua ? `<div class="muc-pn"><h3 class="muc-h a-dau">${tenKq}</h3>${kq}</div>` : vb(tenKq, kq)}${vp ? tuyenVp(v, b) : A.dsTuyen(v.ten, b, v.toi, v.vai)}${A.duoi(v)}`;
  const doi = (pn, t) => { if ('tvv' in t.dataset) A.chonTvv(pn, t); };
  return { ten: `${VIEC[b]} · ${v.ten}`, phu: vp ? [h.lop, kin ? 'Vi phạm' : `Vi phạm · ${vp.bac}`] : phu(h), quay: true, than, chan: `<button type="button" class="btn" data-a="dong" data-dong>Đóng</button><span class="flex-1"></span>${cua && !s.xong[b] ? `<button type="button" class="btn btn-primary" data-a="xong" data-luu ${s.kq[b + 'Chu'] ? '' : 'disabled'}>Lưu · hoàn thành</button>` : ''}`, go: (pn, t) => { if (t.dataset?.soan === 'kq' && $('[data-luu]', pn)) $('[data-luu]', pn).disabled = !t.textContent.trim(); }, doi,
    roi: (pn, t) => { if (t.dataset?.soan !== 'kq') return; const cu = s.kq[b + 'Chu'] || '', m = t.textContent.trim() ? t.innerHTML : ''; if (m === cu) return; const anhCu = structuredClone(A.ST[v.ten]); A.ST[v.ten].kq[b + 'Chu'] = m; A.ST[v.ten].nk.unshift({ luc: '14/09/26', ng: v.toi, chu: 'Ghi kết quả ' + VIEC[b] }); A.lui = () => { A.ST[v.ten] = anhCu; A.lai(pn); }; A.sauBam(() => { if (pn.isConnected && pn._v === v) { v.da = 1; A.lai(pn); } }); },
    lam: { ...(vp ? { chinh: (pn) => A.sang(pn, { loai: 'vp', ten: v.ten }) } : {}), xong: () => { const x = s.xong[b]; A.doi(v._pn, x ? 'Đã mở lại việc' : 'Đã hoàn thành', (t) => { if (x) delete t.xong[b]; else t.xong[b] = '14/09/26'; }, (x ? 'Mở lại ' : 'Hoàn thành ') + VIEC[b]); } }, sau: (pn) => { v._pn = pn; } };
}; });

/* ---- danh sách việc của từng vai ---- */
const HD = ['Trịnh Bảo Ngọc', 'Kiều Thảo Nhi', 'Ngô Bảo Châu', 'Phạm Khánh Linh', 'Lý Thanh Tâm', 'Vũ Ngọc Lan'], NGOC = 'Trịnh Bảo Ngọc', LAN = 'Vũ Ngọc Lan';
/* Trịnh Bảo Ngọc còn chờ chọn bước, các HV khác đã mở tuyến ; noi: kỹ năng của Vũ Ngọc Lan có PA chạy từ trước SOS này */
const batDau = (moNgoc, noi) => { A.datLai(); HD.forEach((t) => A.moi(t)); if (moNgoc) A.ST[NGOC].mo = true; if (noi) { const h = A.HV[LAN]; A.ST[LAN].c[noi] = { ...A.caseMoi('chay', noi, `${h.luot} · ${h.tuan}`), han: A.han.viec, noi: { doi: noi === 'R', nx: '' } }; } };
const manHa = (mo, dau, noi) => (g) => { batDau(mo, noi); A.trangCv(g, HA, 'GVCN'); HD.forEach(A.dongBo); A.cotPhai(g, { ...dau, toi: HA, vai: 'GVCN' }); };

/* ---- Đang theo dõi: việc người khác đang giữ mà mình cần biết. Mỗi dòng đọc từ chính danh sách việc của người đang giữ ; việc của mình thì không lặp ở đây ---- */
const THANG_VP = ['RP 1.1', 'RP 1.2', 'WL1', 'RP 2.1 + M', 'RP 2.2', 'WL2', 'RP 3.1'];
/* bậc đang xử lý tới: đã xử lý thì bậc đã chọn, chưa thì bậc kế tiếp */
const bacXl = (t) => { const x = CHUNG.b?.vpCua?.(t); return !x ? VP_NGOAI[t]?.dich || VP_NGOAI[t]?.bac || '' : x.xong?.dich || THANG_VP[THANG_VP.indexOf(CHUNG.b.bacCua(t)) + 1] || 'WL3'; };
/* nhãn bậc cạnh tên HV như web nay: chưa xử lý thì nét đứt, đã xử lý thì liền ; BPXL không có (N218) */
A.nhanBac = (t, v) => { if (!/vi phạm/i.test(`${v.viec} ${v.luot || ''}`) || manNay().vai === 'BPXL') return ''; const b = bacXl(t); return /^(RP|WL|Đình chỉ)/.test(b) ? `<span class="cv-nhan a-yt ${/^RP/.test(b) ? 'rp' : 'wl'} ${v.xong ? '' : 'dang'}">${b.replace(/^(Đình chỉ).*/, '$1')}</span>` : ''; };
const soNgay = (t) => { const m = String(t).match(/(\d\d)\/(\d\d)\/(\d\d)/); return m ? +(m[3] + m[2] + m[1]) : 999999; };
const nhomTd = (ten, n, dong, on) => `<section class="card cvA-sub overflow-clip p-0 a-td" aria-label="${ten}"><h2 class="relative m-0 flex min-h-[46px] items-center gap-x-2 pl-1.5 pr-5 text-[13px] font-medium leading-snug bg-[color:var(--surface-2)] border-b" style="border-bottom-color:var(--line)"><button type="button" class="a-td-nut" data-gap="${ten}" aria-expanded="${on}"><span class="grid h-7 w-7 shrink-0 place-items-center" aria-hidden="true">${CHUNG.c.muiTen(on)}</span><span>${ten}</span><b class="tabular-nums">${n}</b></button></h2>${on ? `<ul class="cvA-sub">${dong()}</ul>` : ''}</section>`;
const SOS_TD = () => [...Object.keys(CHUNG.b?.HV || {}).filter((t) => CHUNG.b.HV[t].sos), 'Hồ Minh Quân', 'Kiều Thu Trang', 'Đặng Quốc Bảo'];
const maV = new WeakMap(); let demV = 0; const maCua = (v) => { if (!maV.has(v)) maV.set(v, `v${++demV}`); return maV.get(v); };
/* nh: nhóm ; t: HV ; pt: người đang giữ việc ; mo: mở khung */
A.dsTd = (g, toi, vai, veLai) => {
  const C = CHUNG.c, Bn = CHUNG.b, kin = vai === 'BPXL', het = /^(Head|GĐCN|Admin)/.test(vai), ra = [], mo1 = (v) => A.cotPhai(g, { ...v, toi, vai });
  const thuoc = (t, lop) => het || (vai === 'GVCN' ? A.nguoi(lop).gvcn === toi : vai === 'TVV' && C.hv(t)?.tvv === toi), min = (d) => [...d].sort((a, b) => soNgay(a.han) - soNgay(b.han))[0];
  C.daGiao(toi).forEach(({ v, ai }) => ra.push({ nh: 'giao', ma: maCua(v), lop: v.lops[0] || '', ten: v.ds[0] || v.ten, viec: v.viec, chinh: '', han: v.han, pt: ai, mo: () => C.khungViec(v, '', veLai) }));
  SOS_TD().forEach((t) => {
    A.moi(t); const h = A.HV[t], s = A.ST[t], [x, n] = A.tienPh(t); if (kin ? !s.mo || !h.buoc.includes('hop') : vai === 'GV' ? !Object.keys(h.kn).some((k) => s.k[k] && A.gv(t, k) === toi) : !thuoc(t, h.lop)) return;
    const con = A.canLam(t).filter((y) => y.ai !== toi), ph = con.filter((y) => y.mo !== 'case'), ca = kin ? [] : Object.keys(h.kn).filter((k) => s.k[k] && s.c[k].tt !== 'xong' && A.gv(t, k) !== toi), cho = s.duyet === 'cho' && !n; if (!ph.length && ((!ca.length && !cho) || !s.mo)) return;
    const gvs = [...new Set(ca.map((k) => A.gv(t, k)))], sap1 = min(ph.length ? ph : con), o = { ma: 'sos:' + t, t, m: h.m, lop: h.lop, ten: t, nhan: sos(h.m), mo: () => mo1({ loai: 'sos', ten: t }) };
    ra.push(!s.mo ? { ...o, nh: 'ph', viec: 'Chọn bước SOS', chinh: h.luot, han: sap1.han, pt: sap1.ai } : ph.length || cho ? { ...o, nh: 'ph', viec: '', chinh: 'Phối hợp SOS', nhat: h.luot, dem: cho ? 'Chờ Head duyệt' : `${x}/${n}`, han: sap1?.han || A.hanSos(t), pt: cho ? VY : sap1.ai } : { ...o, nh: 'case', viec: '', chinh: 'Case', nhat: h.luot, kns: ca, han: sap1?.han || '', pt: gvs.length === 1 ? gvs[0] : '', ptN: gvs.length });
  });
  if (!kin) {
    /* mỗi HV một dòng: bước vi phạm có hạn gần nhất */
    const vp = {}, them = (t, d) => { if (!vp[t] || soNgay(d.han) < soNgay(vp[t].han)) vp[t] = { nh: 'ph', ma: 'vp:' + t, t, m: 0, ten: t, ...d }; }, xemVp = (t, lop) => thuoc(t, lop) || (vai === 'GV' && Bn?.vpCua(t)?.vp.some((y) => y[4] === toi));
    Object.keys(C.VIEC).filter((ai) => ai !== toi).forEach((ai) => C.viec(ai).filter((v) => /vi phạm/i.test(`${v.viec} ${v.luot || ''}`)).forEach((v) => v.ds.forEach((t) => xemVp(t, v.lops[0]) && them(t, { lop: v.lops[0], nhan: A.nhanBac(t, v), viec: C.tenViec(v, t)[0], chinh: 'Vi phạm', han: v.han, pt: ai === 'Chưa có TVV' ? '' : ai, chua: ai === 'Chưa có TVV', mo: () => C.mo(v, t, veLai) }))));
    if (!/^(Head|GĐCN)/.test(vai)) { Object.entries(VP_NGOAI).filter(([t, x]) => x.duyet && xemVp(t, C.hv(t)?.lop || '')).forEach(([t, x]) => them(t, { lop: C.hv(t)?.lop, nhan: A.nhanBac(t, { viec: 'vi phạm' }), viec: 'Head duyệt', chinh: 'Vi phạm', han: x.duyet, pt: VY, mo: () => mo1({ loai: 'vp', ten: t }) })); Object.keys(Bn?.HV || {}).filter((t) => Bn.vpCua(t)?.xong?.head && xemVp(t, Bn.lopCua(t))).forEach((t) => them(t, { lop: Bn.lopCua(t), nhan: A.nhanBac(t, { viec: 'vi phạm' }), viec: 'Head duyệt', chinh: 'Vi phạm', han: Bn.vpCua(t).han || '17/09/26', pt: VY, mo: () => CHUNG.moVp({ ten: t, vai, toi }) })); }
    ra.push(...Object.values(vp));
  }
  if (vai !== 'GV') A.dsVh().forEach(({ ten, r, cho }) => { const c = cho.filter((y) => y.ai !== toi); if (r.huy || !c.length || (vai === 'GVCN' && r.lop1?.gvcn !== toi && r.lop2?.gvcn !== toi) || (vai === 'TVV' && !r.ds.some((t) => (C.hv(t)?.tvv || MAI) === toi))) return; const d = min(c); ra.push({ nh: 'vh', ma: 'vh:' + ten, m: 0, lop: r.tu, ten: r.ds.length > 1 ? `${r.ds.length} HV` : ten, viec: '', chinh: 'Chuyển lớp', nhat: `→ ${r.sang}`, han: d.han, pt: d.ai, mo: () => A.moPhieuLop(ten, toi, vai) }); });
  if (vai === 'GVCN') A.dsCho(toi).forEach((d) => ra.push({ nh: 'vh', ma: d.khoa, m: 0, lop: d.lop, ten: d.ten, viec: d.viec, chinh: d.luot, han: d.han, pt: d.pt, mo: () => mo1({ loai: 'pc', ten: d.khoa.slice(3) }) }));
  /* người khác vừa làm xong, 7 ngày gần đây */
  const NGOAI7 = 260907, BUOC = { ph: 'Trao đổi với PH', gap: 'GVCN gặp HV', lich: 'Xếp lịch họp', hop: 'Kết quả họp' };
  SOS_TD().forEach((t) => { const h = A.HV[t], s = A.ST[t]; if (kin ? !h.buoc.includes('hop') : !thuoc(t, h.lop)) return; Object.entries(s.xong).forEach(([b, luc]) => { const ai = lam(t, b); if (BUOC[b] && s.b[b === 'lich' ? 'hop' : b] && ai !== toi && soNgay(luc) >= NGOAI7 && soNgay(luc) < 999999 && s.mo) ra.push({ nh: 'da', ma: `da:${t}:${b}`, t, m: h.m, lop: h.lop, ten: t, nhan: sos(h.m), viec: BUOC[b], chinh: 'SOS', nhat: h.luot, han: luc, pt: ai, mo: () => mo1({ loai: b, ten: t }) }); }); });
  Object.keys(C.VIEC).filter((ai) => ai !== toi).forEach((ai) => C.viec(ai, true).filter((v) => soNgay(v.han) >= NGOAI7 && (v.giao === toi || (!kin && v.ds.some((t) => thuoc(t, v.lops[0]))))).forEach((v) => { const [viec, chinh, nhat] = C.tenViec(v), t = v.ds.length === 1 ? v.ds[0] : ''; ra.push({ nh: 'da', ma: maCua(v), t, m: 0, lop: v.lops[0] || '', ten: v.ds.length > 1 ? `${v.ds.length} HV` : t || v.ten, viec, chinh, nhat, kns: C.kyNang(v), han: soNgay(v.han) > 260914 ? '14/09/26' : v.han, pt: ai, mo: () => C.mo(v, t, veLai) }); }));
  return ra;
};
const MUC_TD = [['giao', 'Bạn giao'], ['ph', 'Đang phối hợp'], ['vh', 'Chuyển lớp'], ['case', 'Chỉ còn Case'], ['da', 'Vừa xong 7 ngày']];
A.dsTheoDoi = (g, toi, vai) => {
  const nen = NEN('z-tvv-theodoi'), giu = $('.cv-giua', g); if (!$('.cvA.co-pt', g)) giu.innerHTML = $('.cv-giua', nen).innerHTML;
  const c = $('.cvA', g), C = CHUNG.c, gopLop = /^(Head|GĐCN|Admin)/.test(vai), loc = { tim: '', lop: '' }, mo = { giao: 1, ph: 1, vh: 1 }, moLop = new Set(); let hang = [], dangMo = '', lops = [], dau = 1;
  c.closest('.cv-than, #cv-tab-than')?.classList.add('c-cv-than'); const dem = () => $('.cv-dem', g);
  const chuTd = (d) => `<span class="cv-kt">${d.viec ? `<span class="cv-ten-viec">${d.viec}</span>` : ''}${d.chinh ? `<b class="cv-luot">${d.chinh}</b>` : ''}${d.nhat ? `<span class="c-nhat">${d.nhat}</span>` : ''}${d.dem ? `<span class="cv-them" data-giu>${d.dem}</span>` : ''}${d.kns?.length ? kn(...d.kns) : ''}</span>`;
  const ptTd = (d) => `<span class="cvA-pt">${d.pt ? tenGon(d.pt) : d.chua ? '<span class="text-soon font-semibold">Chưa có TVV</span>' : d.ptN ? `${d.ptN} GV` : ''}</span>`;
  const veDong = (d, con) => { const i = hang.push(d) - 1, l = html(dongCv({ lop: d.lop, ten: d.ten, nhan: d.nhan, viec: '', han: d.nh === 'da' ? `✓ ${d.han}` : d.han || '–', qua: d.nh === 'da' ? '' : C.mauHan(d.han), khoa: 'td' + i })), r = $('.cvA-v', l); $('.cvA-ct', l).innerHTML = chuTd(d); $('.cvA-hn', l).insertAdjacentHTML('beforebegin', ptTd(d)); if (con) r.classList.add('a-con'); if (d.nh === 'da') r.classList.add('c-da'); if (d.ma === dangMo) r.classList.add('dang-chon'); if (d.nh !== 'da' && C.mauHan(d.han) === 'qua') $('.cvA-hn', l).insertAdjacentHTML('afterbegin', '<span class="sr-only">quá hạn </span>'); return l.outerHTML; };
  const theoLop = (ds, nh) => { if (!gopLop) return ds.map((d) => veDong(d)).join(''); const ls = [...new Set(ds.map((d) => d.lop))]; if (dau && nh === 'ph' && ls[0]) moLop.add(`${ls[0]}|ph`); return ls.map((l) => { const x = ds.filter((d) => d.lop === l), k = `${l}|${nh}`; if (x.length === 1) return veDong(x[0]); const on = moLop.has(k) || x.some((d) => d.ma === dangMo), so = [3, 2, 1].map((m) => [m, x.filter((d) => d.m === m).length]).filter((y) => y[1]).map(([m, n]) => `<span class="a-dem">${sos(m)}${n}</span>`).join(''), vp = x.filter((d) => !d.m).length, ai = [...new Set(x.map((d) => d.pt))]; return `<li class="cvA-sub"><div class="cvA-sub"><div class="cvA-v a-lop" role="button" tabindex="0" data-lop="${k}" aria-expanded="${on}"><span class="cvA-lop">${l}</span><span class="cvA-ai"><b class="cvA-ten">${x.length} HV${C.muiTen(on)}</b></span><span class="cvA-ct">${so}${vp ? `<span class="a-dem">Vi phạm ${vp}</span>` : ''}</span><span class="cvA-pt">${ai.length === 1 && ai[0] ? tenGon(ai[0]) : `${ai.filter(Boolean).length} người`}</span><span class="cvA-hn ${C.mauHan(x[0].han)}"><span>${x[0].han || '–'}</span></span></div></div></li>${on ? x.map((d) => veDong(d, 1)).join('') : ''}`; }).join(''); };
  const ve = () => {
    A.cotMuc(g, toi, vai, 'theo-doi'); const tat = A.dsTd(g, toi, vai, () => ve()), q = loc.tim.trim().toLowerCase(), chuD = (d) => [d.lop, d.ten, d.viec, d.chinh, d.nhat, d.pt].join(' ').toLowerCase();
    lops = [...new Set(tat.map((d) => d.lop))].filter(Boolean).sort(); hang = []; const ds = tat.filter((d) => (!loc.lop || d.lop === loc.lop) && (!q || chuD(d).includes(q))).sort((a, b) => soNgay(a.han) - soNgay(b.han) || (b.m || 0) - (a.m || 0));
    $$('section, .a-rong', c).forEach((x) => x.remove());
    c.insertAdjacentHTML('beforeend', MUC_TD.map(([nh, ten]) => { const x = ds.filter((d) => d.nh === nh); if (nh === 'da') x.reverse(); return x.length ? nhomTd(ten, x.length, () => (/ph|case/.test(nh) ? theoLop(x, nh) : x.map((d) => veDong(d)).join('')), mo[nh] ?? !!(q || loc.lop)) : ''; }).join('') || `<div class="a-rong"><b>${q || loc.lop ? 'Không việc nào khớp' : 'Không có việc đang theo dõi'}</b>${q || loc.lop ? '<button type="button" class="btn" data-boloc>Bỏ lọc</button>' : ''}</div>`); dau = 0;
    const dang = (x) => x.filter((d) => d.nh !== 'case' && d.nh !== 'da').length; dem().innerHTML = `<b class="font-semibold tabular-nums text-[color:var(--text)]">${dang(ds)}</b> việc đang theo dõi`; const nut = $('[data-hd=cv-nhom-theo-doi]', g); $('.cv-m-so', nut)?.remove(); nut.insertAdjacentHTML('beforeend', `<span aria-hidden="true" class="cv-m-so">${dang(tat) || ''}</span>`);
  };
  const denDong = () => $('.dang-chon', c)?.scrollIntoView({ block: 'nearest' });
  ve(); A.datVe(() => ve(), () => { dangMo = ''; ve(); });
  const f = (e) => {
    if (e.target.closest('[data-boloc]')) { Object.assign(loc, { tim: '', lop: '' }); if (o) o.value = ''; ghiLoc(); return ve(); }
    const gap = e.target.closest('[data-gap]'); if (gap) { const [nh, ten] = MUC_TD.find((x) => x[1] === gap.dataset.gap); mo[nh] = gap.getAttribute('aria-expanded') !== 'true'; ve(); return $(`[data-gap="${ten}"]`, c)?.focus(); }
    const l = e.target.closest('[data-lop]'); if (l) { const k = l.dataset.lop; moLop.has(k) ? moLop.delete(k) : moLop.add(k); ve(); return $(`[data-lop="${k}"]`, c)?.focus(); }
    const d = e.target.closest('.cvA-v')?.dataset.mo; if (!d) return; const x = hang[d.slice(2)], cu = dangMo; dangMo = x.ma; const pn = x.mo(); if (!$('.k-pn', goc)) { dangMo = cu; return pn; } ve(); denDong();
  };
  /* Tìm, lọc lớp */
  const pv = $('[data-hd=cv-pham-vi]', g) || $('.cv-giua', g), o = $('input[type=search]', pv), nl = $('[aria-label="Lọc theo lớp"]', pv), ghiLoc = () => { if (nl) $('.oc-goi', nl.parentElement).textContent = loc.lop || 'Mọi lớp'; };
  $$('button', pv).find((b) => /^Đã giao/.test(b.textContent.trim()))?.remove();
  o?.addEventListener('input', () => { loc.tim = o.value; ve(); });
  nl?.parentElement.addEventListener('click', () => C.chon(nl.parentElement, 'Lọc theo lớp', [['', 'Mọi lớp'], ...lops.map((x) => [x, x])], loc.lop, (x) => { loc.lop = x; ghiLoc(); ve(); }));
  c.addEventListener('click', f); c.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.cvA-v')) { e.preventDefault(); f(e); } });
};
const tdMau = () => { A.giuB(); batDau(0); };
A.manTheoDoi = (g, toi, vai, dau) => { tdMau(); $('.cv-trang', g).classList.remove('co-ben'); $('.cv-phai', g)?.remove(); A.dsTheoDoi(g, toi, vai); if (dau) A.cotPhai(g, { ...dau, toi, vai }); };
const theoDoi = (vai, toi0) => (g, bu) => A.manTheoDoi(g, bu?.toi || toi0, vai);
MAN('5', [
  { a: 1, id: 'chon', ten: 'Chọn bước SOS', vai: 'GVCN', nen: 'cv-gv-tatca', trang: 'cv', ve: manHa(0, { loai: 'sos', ten: 'Trịnh Bảo Ngọc' }) },
  { a: 1, id: 'tiep', ten: 'Sau khi mở tuyến', vai: 'GVCN', nen: 'cv-gv-tatca', ve: (g) => { manHa(0, { loai: 'sos', ten: 'Trịnh Bảo Ngọc' })(g); A.LAM.moTuyen($('.k-pn [data-pn]', g)); } },
  { a: 1, id: 'noi', ten: 'SOS mới, PA cùng loại', vai: 'GVCN', nen: 'cv-gv-tatca', ve: manHa(1, { loai: 'case', ten: LAN, kn: 'L' }, 'L') },
  { a: 1, id: 'noi2', ten: 'SOS mới, đổi loại PA', vai: 'GVCN', nen: 'cv-gv-tatca', ve: manHa(1, { loai: 'case', ten: LAN, kn: 'R' }, 'R') },
  { a: 1, id: 'theodoi', ten: 'Đang theo dõi', vai: 'GVCN', nen: 'cv-gv-tatca', ve: theoDoi('GVCN', HA) },
  { a: 1, id: 'theodoi-gv', ten: 'Đang theo dõi', vai: 'GV', toi: THUTRANG, nen: 'cv-gv-tatca', ve: theoDoi('GV', THUTRANG) },
  { a: 1, id: 'theodoi-bpxl', ten: 'Đang theo dõi', vai: 'BPXL', nen: 'cv-bpxl', ve: theoDoi('BPXL', XEPLICH) },
  { a: 1, id: 'theodoi-admin', ten: 'Đang theo dõi', vai: 'Admin', nen: 'cv-head', ve: theoDoi('Admin', TOI.Admin) },
  { a: 1, id: 'tvv', ten: 'Trao đổi với PH', vai: 'TVV', nen: 'z-tvv-cv', trang: 'cv', ve: (g) => { batDau(0); A.trangCv(g, MAI, 'TVV'); A.cotPhai(g, { loai: 'ph', ten: 'Kiều Thảo Nhi', toi: MAI, vai: 'TVV' }); } },
  { a: 1, id: 'theodoi-tvv', ten: 'Đang theo dõi', vai: 'TVV', nen: 'z-tvv-theodoi', ve: (g) => { tdMau(); A.dsTheoDoi(g, MAI, 'TVV'); } },
  { a: 1, id: 'theodoi-head', ten: 'Đang theo dõi', vai: 'Head', nen: 'cv-head', ve: (g) => { tdMau(); $('.cv-trang', g).classList.remove('co-ben'); A.dsTheoDoi(g, VY, 'Head'); } },
  { a: 1, id: 'hop', ten: 'Kết quả họp', vai: 'GĐCN / CX', nen: 'cv-bpxl', trang: 'cv', ve: (g) => { A.datLai(); A.trangCv(g, BINH, 'GĐCN / CX', { loai: 'hop', ten: 'Kiều Thu Trang' }); } },
  { a: 1, id: 'theodoi-bod', ten: 'Đang theo dõi', vai: 'GĐCN / CX', nen: 'cv-bpxl', ve: (g) => { tdMau(); $('.cv-trang', g).classList.remove('co-ben'); A.dsTheoDoi(g, BINH, 'GĐCN / CX'); } },
  { a: 1, id: 'lich', ten: 'Xếp lịch họp', vai: 'BPXL', nen: 'cv-bpxl', trang: 'cv', ve: (g) => { A.datLai(); A.trangCv(g, XEPLICH, 'BPXL', { loai: 'lich', ten: 'Kiều Thu Trang' }); } },
]);
