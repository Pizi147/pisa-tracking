/* 7 · Vi phạm: bốn tầng (Cần xử lý · Đang chờ · Bậc của HV · Lịch sử), khung Xử lý của GVCN, khung đọc của GV và TVV, form ghi vi phạm. Dữ liệu giả. */
const B = CHUNG.b, THANG = ['RP 1.1', 'RP 1.2', 'WL1', 'RP 2.1 + M', 'RP 2.2', 'WL2', 'RP 3.1'], NHOM = ['Chuyên cần', 'BTVN', 'Thái độ / hành vi', 'Kỷ luật lớp học', 'Khác'], THU = 'Lê Thu';
const KNV = 'Không nâng bậc VP', NOI = ' · ', GOI_Y = { 'Chuyên cần': ['Đi muộn', 'Nghỉ không phép', 'Về sớm'], BTVN: ['Không nộp BTVN', 'Nộp thiếu BTVN', 'Nộp BTVN muộn'], 'Thái độ / hành vi': ['Dùng điện thoại trong giờ', 'Nói chuyện riêng', 'Thái độ chưa đúng mực'], 'Kỷ luật lớp học': ['Không mang tài liệu', 'Làm việc riêng', 'Không tham gia hoạt động'] }, CHON = '!border-[color:var(--accent)] !bg-[color:var(--accent-soft)]';
/* ngoai: HV lớp khác lớp mẫu, cn: GVCN lớp đó ; việc nằm ở danh sách của C · bac: số bậc đang có · vp: [ngày, nhóm (nhiều nhóm nối " · ", vẫn là MỘT vi phạm, N82), tên, môn, người ghi, đề xuất nâng bậc] · xong: đã xử lý, đang ở Head hoặc TVV · gn: chỉ ghi nhận */
const GOC = () => ({
  'Vũ Hải Đăng': { bac: 0, han: '08/09/26', tvv: THU, vp: [['04/09/26', 'Chuyên cần', 'Vắng buổi Speaking không xin phép', 'S', THUTRANG]] },
  'Lê Quang Huy': { bac: 0, han: DL.nay, tvv: THU, vp: [['10/09/26', 'Chuyên cần', 'Nghỉ học không báo trước', '', HA], ['09/09/26', 'Chuyên cần · Kỷ luật lớp học', 'Ra ngoài giữa giờ không xin phép', 'W2', LINH, 1], ['08/09/26', 'BTVN', 'Không nộp bài Writing Task 1 buổi 08/09', 'W1', KHOA]] },
  'Kiều Minh Đức': { bac: 0, han: '16/09/26', tvv: MAI, phai: 'Head từ chối Đình chỉ học tạm thời', vp: [['10/09/26', 'Thái độ / hành vi', 'Quay video bạn trong giờ học và đăng lên nhóm lớp', 'S', THUTRANG, 1], ['09/09/26', 'Thái độ / hành vi', 'Xô đẩy bạn trong giờ nghỉ, bạn bị trầy tay', 'W1', KHOA]] },
  'Nguyễn Minh An': { bac: 3, han: '16/09/26', tvv: MAI, vp: [['12/09/26', 'BTVN', 'Không nộp bài Writing Task 1 buổi 12/09', 'W1', KHOA, 1]] },
  'Mạc Tuấn Kiệt': { bac: 5, han: '16/09/26', tvv: MAI, vp: [['12/09/26', 'BTVN', 'Không nộp bài Writing Task 1 buổi 12/09', 'W1', KHOA]] },
  'Phạm Như Ngọc': { bac: 1, han: '18/09/26', tvv: MAI, vp: [['09/09/26', 'Kỷ luật lớp học', 'Rời chỗ đi lại trong giờ, nhắc hai lần', 'W1', KHOA], ['08/09/26', 'Thái độ / hành vi', 'Dùng điện thoại trong giờ Writing sau khi đã nhắc', 'W2', LINH, 1], ['07/09/26', 'BTVN', 'Bỏ bài Listening, lần thứ ba trong tháng', 'L', HA]], xong: { c: 1, head: true, dich: KNV, ly: 'HV đã xin lỗi và nộp bù bài, gia đình có việc.', ngay: '11/09/26' } },
  'Lương Gia Bảo': { bac: 5, han: '18/09/26', tvv: MAI, vp: [['09/09/26', 'BTVN', 'Không nộp bài Writing Task 1 ba buổi liền', 'W1', KHOA], ['08/09/26', 'Thái độ / hành vi', 'Cãi lại giáo viên trong giờ Speaking', 'S', THUTRANG, 1], ['07/09/26', 'Chuyên cần', 'Nghỉ hai buổi liền không báo', '', HA]], xong: { c: 0, dich: 'WL2', ly: 'Nhờ TVV nói với PH: HV nghỉ hai buổi không báo, cãi lại GV trong giờ Speaking.', ngay: '11/09/26', tep: ['thu-WL2-Bao.pdf'] } },
  'Hà Gia Bình': { bac: 0, han: '17/09/26', tvv: '', vp: [['03/09/26', 'Chuyên cần', 'Nghỉ hai buổi liền không báo trước', '', HA], ['01/09/26', 'BTVN', 'Không nộp bài Writing Task 1 tuần 14', 'W1', KHOA]], xong: { c: 0, dich: 'RP 1.1', ly: 'Nhờ PH nhắc HV đi học đều.', ngay: '04/09/26' } },
  'Hà Phương Linh': { bac: 0, han: '18/09/26', tvv: MAI, vp: [['02/09/26', 'Thái độ / hành vi', 'Bỏ về giữa giờ Writing sau khi bị nhắc', 'W2', LINH], ['01/09/26', 'Thái độ / hành vi', 'Nói lời thiếu tôn trọng với bạn trong giờ Speaking', 'S', THUTRANG]], xong: { c: 0, dich: 'RP 1.1', ly: 'Hẹn PH trao đổi về cách nói chuyện ở lớp.', ngay: '04/09/26' } },
  'Đỗ Minh Khôi': { bac: 0, han: '', tvv: THU, gn: 1, vp: [['12/09/26', 'Chuyên cần', 'Đi muộn 20 phút buổi Speaking', 'S', THUTRANG], ['11/09/26', 'BTVN', 'Không nộp bài Writing Task 2 tuần này', 'W2', LINH]] },
  'Tô Ngọc Hân': { bac: 2, han: '', tvv: MAI, gn: 1, vp: [['11/09/26', 'BTVN', 'Không nộp bài Writing Task 2 tuần này', 'W2', LINH]] },
  'Quan Hải Đăng': { ngoai: 'MB FT 102', cn: LINH, bac: 0, han: '17/09/26', tvv: MAI, vp: [['10/09/26', 'BTVN', 'Không nộp bài Writing Task 1 buổi 10/09', 'W1', KHOA]] },
  'Trần Thu Hà': { bac: 0, han: '', tvv: MAI, gn: 1, vp: [['11/09/26', 'Chuyên cần', 'Đi muộn 15 phút buổi Speaking', 'S', THUTRANG], ['03/09/26', 'BTVN', 'Không nộp bài Writing Task 2 tuần 14', 'W2', LINH]] },
});
/* lần cũ: [HV, ngày, nhóm, tên, môn, người ghi, kết quả, ngày xử lý, PH, loại: '' đã xử lý · xoa · rut (máy tự rút vì GV không phản hồi trả lại) · cu (lộ trình cũ)] */
const LS = () => [
  ['Nguyễn Minh An', '08/09/26', 'Chuyên cần', 'Đi muộn 10 phút buổi Speaking', 'S', THUTRANG, '', '13/09/26', '', 'rut'],
  ['Đỗ Minh Khôi', '05/09/26', 'Kỷ luật lớp học', 'Nói chuyện riêng, nhắc hai lần', 'W1', KHOA, '', '12/09/26', '', 'rut'],
  ['Nguyễn Minh An', '18/08/26', 'BTVN', 'Không nộp bài Reading tuần 12', 'R', HA, 'WL1', '20/08/26', 'Đã báo PH', ''],
  ['Đỗ Minh Khôi', '15/08/26', 'Chuyên cần', 'Đi muộn 10 phút buổi Writing', 'W1', KHOA, '', '16/08/26', '', 'xoa'],
  ['Lương Gia Bảo', '12/08/26', 'Thái độ / hành vi · Kỷ luật lớp học', 'Bỏ ra ngoài khi GV đang nhắc', 'W2', LINH, 'RP 2.2', '14/08/26', 'Đã báo PH', ''],
  ['Tô Ngọc Hân', '05/08/26', 'BTVN', 'Không nộp bài Writing Task 1 hai buổi liền', 'W1', KHOA, 'RP 1.2', '07/08/26', 'Đã báo PH', ''],
  ['Phạm Như Ngọc', '28/07/26', 'Kỷ luật lớp học', 'Nói chuyện riêng, nhắc ba lần', 'L', HA, 'RP 1.1', '30/07/26', 'Đã báo PH', ''],
  ['Lương Gia Bảo', '24/07/26', 'Chuyên cần', 'Nghỉ ba buổi không báo', '', HA, 'RP 2.1 + M', '27/07/26', 'Đã báo PH', ''],
  ['Nguyễn Minh An', '10/07/26', 'BTVN', 'Không làm bài Listening buổi 10/07', 'L', HA, 'RP 1.2', '12/07/26', 'Đã báo PH', ''],
  ['Tô Ngọc Hân', '08/07/26', 'BTVN', 'Không nộp bài Reading tuần 6', 'R', HA, 'RP 1.1', '10/07/26', 'Đã báo PH', ''],
  ['Đoàn Khánh Chi', '02/07/26', 'Chuyên cần', 'Đi muộn 15 phút buổi Listening', 'L', HA, 'Đã ghi nhận', '03/07/26', 'Chưa báo PH', ''],
  ['Nguyễn Minh An', '16/06/26', 'Chuyên cần', 'Vắng buổi Speaking không xin phép', 'S', THUTRANG, 'RP 1.1', '18/06/26', 'Đã báo PH', ''],
  ['Mạc Tuấn Kiệt', '20/05/26', 'Thái độ / hành vi', 'Ném đồ của bạn trong giờ học', '', 'Hoàng Mỹ Duyên', 'RP 2.2', '22/05/26', 'Đã báo PH', 'cu'],
  ['Mạc Tuấn Kiệt', '14/04/26', 'BTVN', 'Không nộp bài bốn buổi liền', '', 'Hoàng Mỹ Duyên', 'RP 2.1 + M', '16/04/26', 'Đã báo PH', 'cu'],
].map(([ten, ng, nhom, vp, mon, ai, kq, ngXl, ph, loai], id) => ({ id, ten, ng, nhom, vp, mon, ai, kq, ngXl, ph, loai }));
/* chỉ ghi nhận: ở lại Đang chờ, chữ mờ ; quá 15 ngày từ ngày ghi mới xuống Lịch sử (N302, N451). ponytail: dữ liệu mẫu coi ngày vi phạm là ngày ghi */
const GN = 'Đã ghi nhận', ngayThat = (d) => { const [a, b, c] = d.split('/'); return new Date(2000 + +c, b - 1, a); }, quaCu = (d) => (ngayThat(DL.nay) - ngayThat(d)) / 864e5 > 15; let VP = GOC(), CU = LS(); B.lamMoiVp = () => { VP = GOC(); CU = LS(); };
const canXl = (h) => h && h.vp.length && !h.xong && !h.gn, phaiXl = (h) => (h.vp.filter((v) => B.soNgay(v[0]) >= 260831).length >= 3 ? '3 vi phạm trong 2 tuần, phải xử lý' : h.phai || ''), bacNay = (h) => (h?.xong && !h.xong.head && h.xong.c === 0 ? h.xong.dich : h?.bac ? THANG[h.bac - 1] : ''), bacKe = (h) => { const n = bacNay(h), i = THANG.indexOf(n); return THANG[i + 1] || 'WL3'; };
const chipBac = (b) => (b ? `<span class="b-bac ${/^WL/.test(b) ? 'wl' : ''}">${b}</span>` : '');
const gon = (n) => n.split(' ').slice(-2).join(' '), ng5 = (d) => d.slice(0, 5), laHead = (vai) => vai === 'Admin' || B.duocDuyet(vai), quyen = (vai) => vai === 'GVCN' || laHead(vai);
const buocNao = (h) => (h.gn ? [GN, 'Chưa báo PH'] : h.xong.head ? ['Head duyệt', VY] : ['TVV trao đổi với PH', h.tvv || B.CHUA_TVV]);
const nguoiGhi = (vp, toi) => { const n = [...new Set(vp.map((v) => v[4]))]; return n.length > 1 ? `${n.length} người` : n[0] === toi ? 'Bạn' : gon(n[0]); }, chuCu = (x) => (x.loai === 'xoa' ? 'Đã xoá' : x.loai === 'rut' ? 'Đã rút · GV không phản hồi' : x.loai === 'cu' ? `${x.kq} · lộ trình cũ` : x.kq);
/* khôi phục vi phạm đã xoá hoặc máy tự rút: người ghi, GVCN, Head, Admin (N492). Tính lại ngay, Hoàn tác trả về đúng chỗ cũ */
const duocLai = (x, vai, toi) => /xoa|rut/.test(x.loai) && (quyen(vai) || (vai === 'GV' && x.ai === toi));
function khoiPhuc(x, sau) {
  const h = (VP[x.ten] ||= { bac: 0, han: '', tvv: B.HV[x.ten].tvv, vp: [] }), cu = { CU, vp: h.vp, gn: h.gn, han: h.han, viec: B.viec.map((v) => ({ ...v, hv: [...v.hv] })) };
  CU = CU.filter((k) => k !== x); h.vp = [...h.vp, [x.ng, x.nhom, x.vp, x.mon, x.ai]].sort((a, b) => B.soNgay(b[0]) - B.soNgay(a[0])); if (!cu.vp.length || (h.gn && phaiXl(h))) { delete h.gn; h.han = '17/09/26'; }
  if (!h.xong && !h.gn && !B.viec.some((v) => v.viec === 'Xử lý vi phạm' && v.hv.some(([t]) => t === x.ten))) sauKhiXl(x.ten); else B.veLai(); sau?.();
  bao(`✓ Đã khôi phục · ${x.ten}`, () => { CU = cu.CU; h.vp = cu.vp; h.han = cu.han; if (cu.gn) h.gn = cu.gn; B.setViec(() => cu.viec); B.veLai(); sau?.(); });
}
/* đưa vào Lịch sử */
const vaoCu = (ten, vs, o) => { CU = [...vs.map((v) => ({ ten, ng: v[0], nhom: v[1], vp: v[2], mon: v[3], ai: v[4], ngXl: DL.nay, ph: '', loai: '', kq: '', ...o })), ...CU]; CU.forEach((k, i) => { k.id = i; }); };
const baoPh = (h) => (h.tvv ? `, ${h.tvv} báo PH` : `. ${B.CHUA_TVV}`), chuTvv = (h) => (h.tvv ? gon(h.tvv) : B.CHUA_GAN), viecPh = (h, ten) => { h.han = '17/09/26'; return { cay: 'yt', viec: 'Trao đổi với PH · Vi phạm', ai: h.tvv || B.CHUA_TVV, han: h.han, hv: [[ten]], mo: 'xl' }; };
/* chụp lại và trả lại cả vi phạm lẫn việc, cho Hoàn tác */
const chup = () => { const a = structuredClone(VP), b = structuredClone(CU), v = B.viec.map((x) => ({ ...x, hv: [...x.hv] })); return () => { VP = a; CU = b; B.setViec(() => v); ngoaiXong(); B.veLai(); }; };
const ngoaiXong = () => { const V = CHUNG.c?.VIEC || {}; Object.values(V).forEach((d) => { for (let i = d.length; i--;) if (d[i].tuVp && !VP[d[i].ds[0]]) d.splice(i, 1); });
  Object.entries(VP).forEach(([ten, h]) => { if (!h.ngoai || !V[h.cn]) return; let v = V[h.cn].find((x) => x.goi === 'moVp' && x.ds.includes(ten)); if (!v && canXl(h)) V[h.cn].push((v = { muc: 'y-thuc', nhom: 'Vi phạm', lops: [h.ngoai], ds: [ten], viec: 'Xử lý vi phạm', them: `${h.vp.length} vi phạm`, han: h.han, goi: 'moVp', tuVp: 1 })); if (v) v.xong = !canXl(h); }); };
/* HV lớp khác: lớp, GVCN, bậc, TVV lấy ở danh sách chung */
const vpMoi = (ten) => { const c = !B.HV[ten] && CHUNG.c?.hv(ten); return c ? { ngoai: c.lop, cn: CHUNG.c.lop(c.lop).gvcn, bac: THANG.indexOf(c.bac) + 1, han: '', tvv: c.tvv, vp: [] } : { bac: 0, han: '', tvv: B.HV[ten].tvv, vp: [] }; };
const boViecVp = (ten) => B.setViec((ds) => ds.map((v) => (/vi phạm/i.test(v.viec) ? { ...v, hv: v.hv.filter(([t]) => t !== ten) } : v)).filter((v) => v.hv.length));
function sauKhiXl(ten) { const h = VP[ten]; if (h.ngoai) { ngoaiXong(); return B.veLai(); } boViecVp(ten); if (h.xong) B.themViec(h.xong.head ? { cay: 'yt', viec: 'Xử lý vi phạm', ai: VY, han: '17/09/26', hv: [[ten]], mo: 'duyet', cho: 1 } : viecPh(h, ten)); else if (!h.gn && h.vp.length) B.themViec({ cay: 'yt', viec: 'Xử lý vi phạm', ai: HA, han: h.han || '17/09/26', hv: [[ten]], mo: 'xl' }); if (h.xong?.head) h.han = '17/09/26'; B.veLai(); }
B.headDuyet = (ten, ok) => { const h = VP[ten]; if (!h?.xong) return; const cu = structuredClone(h); if (ok) { h.xong.head = false; h.xong.duyet = DL.nay; B.themViec(viecPh(h, ten)); } else { delete h.xong; h.phai = 'Head từ chối, xử lý lại'; h.han = '17/09/26'; B.themViec({ cay: 'yt', viec: 'Xử lý vi phạm', ai: HA, han: '17/09/26', hv: [[ten]], mo: 'xl' }); } return () => { VP[ten] = cu; }; };

/* Head chọn TVV cho HV chưa có: lưu ngay, việc báo PH sang TVV đó */
document.addEventListener('change', (e) => { const o = e.target.closest?.('[data-gantvv]'); if (!o || !o.value) return; const ten = o.dataset.gantvv, ai = o.value, hs = B.HV[ten], tra = chup(), trongPn = o.closest('.k-pn'); hs.tvv = ai; if (VP[ten]) { VP[ten].tvv = ai; if (VP[ten].xong && !VP[ten].xong.head) VP[ten].han = '17/09/26'; } B.setViec((ds) => ds.map((v) => (v.ai === B.CHUA_TVV && v.hv.some(([t]) => t === ten) ? { ...v, ai, han: '17/09/26' } : v))); B.veLai(); if (trongPn) { trongPn.dong(); CHUNG.moVp({ ten, vai: o.dataset.vai }); } bao(`✓ Đã lưu · TVV ${ai} · ${ten}`, () => { hs.tvv = ''; $('.k-pn', goc)?.dong(); tra(); }); });

/* ---- Bốn tầng. ten: chỉ một HV (ở Hồ sơ HV) ---- */
function veTang(vung, { vai, toi, ten: chi }) {
  let loc = 'tat', tim1 = '', nhom = '', het = false, moKhong = false, moBac = false;
  const khong = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase(), hop = (t) => (!chi || t === chi) && khong(t).includes(khong(tim1));
  const cua = (t, h) => (vai === 'GVCN' ? canXl(h) : vai === 'GV' ? h.vp.some((v) => v[4] === toi) : vai === 'TVV' ? h.xong && !h.xong.head && h.tvv === toi : h.xong && (h.xong.head || !h.tvv));
  const tenHv = (t) => (chi ? '' : `<button type="button" class="b-ten" data-hs="${t}">${t}</button>`);
  const dongVp = (v, t) => `<li><button type="button" class="b-vp-ten" data-vp="${t}"><i>${ng5(v[0])}</i><span>${v[1]} · ${v[2]}</span></button>${v[3] ? kn(v[3]) : ''}<span class="b-vp-ai">${v[4] === toi ? 'Bạn ghi' : gon(v[4])}</span>${v[5] ? '<span class="b-dx">Đề xuất nâng bậc</span>' : ''}</li>`;
  vung.innerHTML = `<div class="b-vp-dau">${chi ? '' : `<span data-loc></span><input class="field b-tim" type="search" aria-label="Tìm HV" placeholder="Tìm HV">`}<span class="flex-1"></span>${quyen(vai) ? '<button type="button" class="btn" data-kb aria-haspopup="dialog">Khai cấp bậc</button>' : ''}${vai === 'TVV' || vai === 'BPXL' ? '' : '<button type="button" class="btn btn-primary" data-them>+ Vi phạm</button>'}</div><div data-tang class="grid gap-5"></div>`;
  const ve = () => {
    const ds = Object.entries(VP).filter(([t, h]) => h.vp.length && !h.ngoai && hop(t)), xem = ds.filter(([t, h]) => loc === 'tat' || cua(t, h)), can = xem.filter(([, h]) => canXl(h)).sort((a, b) => B.soNgay(a[1].han) - B.soNgay(b[1].han)), cho = xem.filter(([, h]) => h.xong).sort((a, b) => B.soNgay(a[1].han) - B.soNgay(b[1].han)), xlDuoc = quyen(vai) && !laHead(vai);
    const o = $('[data-loc]', vung); if (o) o.innerHTML = doan('Lọc', [`Tất cả <b class="tabular-nums">${ds.length}</b>`, `${vai === 'GV' ? 'Tôi ghi' : 'Việc của tôi'} <b class="tabular-nums">${ds.filter(([t, h]) => cua(t, h)).length}</b>`], loc === 'tat' ? 0 : 1, 'locvp');
    const bac = chi || loc !== 'tat' ? [] : Object.keys(B.HV).filter((t) => t !== 'Đinh Gia Huy' && hop(t) && bacNay(VP[t])).sort((a, b) => THANG.indexOf(bacNay(VP[b])) - THANG.indexOf(bacNay(VP[a]))), kc = chi || loc !== 'tat' ? [] : Object.keys(B.HV).filter((t) => t !== 'Đinh Gia Huy' && hop(t) && !bacNay(VP[t]));
    const ghiN = [...ds.filter(([, h]) => h.gn).flatMap(([t, h]) => h.vp.map((v, i) => ({ ten: t, ng: v[0], nhom: v[1], vp: v[2], mon: v[3], ai: v[4], kq: GN, loai: '', i }))), ...CU.filter((x) => x.kq === GN && hop(x.ten))].filter((x) => loc === 'tat' || (vai === 'GV' && x.ai === toi)), moiN = (a, b) => B.soNgay(b.ng) - B.soNgay(a.ng), ghiCho = ghiN.filter((x) => !quaCu(x.ng)).sort(moiN);
    const lsDu = [...ghiN.filter((x) => quaCu(x.ng)), ...(loc === 'tat' ? CU.filter((x) => x.kq !== GN && hop(x.ten)) : [])].sort(moiN), ls = lsDu.filter((x) => !nhom || x.nhom.split(NOI).includes(nhom)), coLs = lsDu.length > 0;
    const moLs = (x) => (x.i == null ? `data-ls="${x.id}"` : `data-vp="${x.ten}" data-i="${x.i}"`), nutLs = (x) => (duocLai(x, vai, toi) ? `<button type="button" class="btn btn-sm" data-kp="${x.id}" aria-label="Khôi phục: ${x.vp}">Khôi phục</button>` : xlDuoc && x.kq === GN ? `<button type="button" class="btn btn-sm" ${moLs(x)} aria-label="Xử lý: ${x.vp}">Xử lý</button>` : '');
    const h1 = chi ? VP[chi] : 0, nay = chi ? bacNay(h1) : '', vt = THANG.indexOf(nay);
    $('[data-tang]', vung).innerHTML = (chi ? `<section class="card b-tang"><h3>Bậc</h3><p class="b-bac-to">${nay || 'Chưa có bậc nào'}</p><ol class="b-thang">${THANG.map((b, i) => `<li class="${i <= vt ? 'qua' : ''} ${i === vt ? 'nay' : ''}">${b}</li>`).join('')}</ol></section>` : '')
      + (can.length ? `<section class="card b-tang t1" aria-label="Cần xử lý"><h3>Cần xử lý<b>${chi ? can[0][1].vp.length : can.length}</b></h3><ul class="b-t1 ${chi ? 'mot' : ''} ${vai === 'GVCN' ? '' : 'xem'}">${can.map(([t, h]) => `<li>${chi ? '' : `<div class="b-vp-hv">${tenHv(t)}<span class="b-len">${bacNay(h) ? chipBac(bacNay(h)) : 'Chưa có bậc'}<i>→</i><span>${bacKe(h)}</span></span></div>`}<div class="min-w-0"><ul class="b-vps">${h.vp.map((v) => dongVp(v, t)).join('')}</ul>${phaiXl(h) ? `<p class="b-phai">${phaiXl(h)}</p>` : ''}</div>${B.chuHan(h.han)}<span class="b-nut">${xlDuoc ? `${phaiXl(h) ? '' : `<button type="button" class="btn" data-gn="${t}">Chỉ ghi nhận</button>`}<button type="button" class="btn btn-primary" data-xl="${t}">Xử lý</button>` : ''}</span></li>`).join('')}</ul></section>` : '')
      + (cho.length + ghiCho.length ? `<section class="card b-tang t2" aria-label="Đang chờ"><h3>Đang chờ<b>${cho.length + ghiCho.length}</b></h3><ul class="b-t2 ${chi ? 'mot' : ''}">${cho.map(([t, h]) => { const [bw, ai] = buocNao(h), ch = ai === B.CHUA_TVV && /select/.test(B.oTvv(t, vai)); return `<li class="${ch ? 'chon' : ''}"><button type="button" class="b-hang" data-vp="${t}">${chi ? '' : `<span class="b-vp-hv"><b>${t}</b>${chipBac(bacNay(h))}</span>`}<span class="b-cach">${h.xong.dich}<small>${h.vp.length} vi phạm · ${ng5(h.vp.at(-1)[0])}${h.vp.length > 1 ? ` – ${ng5(h.vp[0][0])}` : ''}</small></span><span class="b-cach">${bw}<small>${ai === toi ? 'Bạn' : ai === B.CHUA_TVV && !ch ? B.CHUA_GAN : ai}</small></span>${B.chuHan(h.han)}</button>${ch ? B.oTvv(t, vai) : ''}</li>`; }).join('')}${ghiCho.map((x) => `<li class="gn k-moi"><button type="button" class="b-hang" ${moLs(x)}>${chi ? '' : `<span class="b-vp-hv"><b>${x.ten}</b></span>`}<span class="b-cach">${x.vp}<small>${x.nhom} · ${ng5(x.ng)}${x.mon ? ` · ${x.mon}` : ''}</small></span><span class="b-cach">${GN}<small>${x.ai === toi ? 'Bạn' : x.ai} ghi</small></span><span></span></button>${nutLs(x)}</li>`).join('')}</ul></section>` : '')
      + (bac.length || (kc.length && (ds.length || coLs)) ? `<section class="card b-tang t3" aria-label="Bậc của HV"><h3><button type="button" class="b-gap" data-mobac aria-expanded="${moBac || !!tim1}">Bậc của HV<b>${bac.length}</b>${B.MUI}</button></h3>${moBac || tim1 ? `<div class="b-t3"><div class="b-cot" aria-hidden="true" ${bac.length ? '' : 'hidden'}><span>Học viên</span><span>Bậc nay</span><span>Bậc kế</span><span>Lần gần nhất</span><span>PH</span></div>${bac.map((t) => { const l = CU.find((x) => x.ten === t && !x.loai) || CU.find((x) => x.ten === t), h = VP[t], x = h.xong && !h.xong.head && h.xong.c === 0; return `<button type="button" class="b-hang" ${x || !l ? `data-vp="${t}"` : `data-ls="${l.id}"`}><b>${t}</b><span>${chipBac(bacNay(h))}</span><span>${bacKe(h)}</span><span>${x ? h.xong.ngay : l?.ngXl || '–'}</span><span>${x ? (h.tvv ? 'Đang báo PH' : 'Chưa báo PH') : l?.ph || '–'}</span></button>`; }).join('')}</div>${kc.length ? `<button type="button" class="b-them" data-khong aria-expanded="${moKhong}">${kc.length} HV chưa có bậc${B.MUI}</button>${moKhong ? `<p class="b-kc">${kc.map((t) => `<button type="button" class="b-ten" data-hs="${t}">${t}</button>`).join('')}</p>` : ''}` : ''}` : ''}</section>` : '')
      + (coLs ? `<section class="card b-tang t4" aria-label="Lịch sử"><h3>Lịch sử<b>${ls.length}</b><span class="flex-1"></span><select class="field b-nhom" aria-label="Nhóm vi phạm"><option value="">Mọi nhóm</option>${NHOM.map((n) => `<option ${n === nhom ? 'selected' : ''}>${n}</option>`).join('')}</select></h3>${ls.length ? `<ul class="b-t4 ${chi ? 'mot' : ''} ${ls.some(nutLs) ? 'co-kp' : ''}">${(het ? ls : ls.slice(0, 10)).map((x) => `<li><${x.loai === 'cu' ? 'div' : 'button type="button"'} class="b-hang ${x.loai === 'cu' ? 'chi' : ''} ${/xoa|rut/.test(x.loai) ? 'xoa' : ''}" ${x.loai === 'cu' ? '' : moLs(x)}><i>${x.ng}</i>${chi ? '' : `<span class="truncate">${x.ten}</span>`}<span class="b-vpn">${x.nhom} · ${x.vp}</span><span class="truncate">${gon(x.ai)}</span><span>${chuCu(x)}</span></${x.loai === 'cu' ? 'div' : 'button'}>${nutLs(x)}</li>`).join('')}</ul>${ls.length > 10 && !het ? `<button type="button" class="b-them" data-het>Xem thêm ${ls.length - 10}${B.MUI}</button>` : ''}` : '<p class="b-rong">Không có vi phạm thuộc nhóm này</p>'}</section>` : '')
      || (tim1 ? `<p class="b-rong card">Không có HV nào tên “${tim1}”</p>` : `<p class="b-rong card">${loc === 'tat' ? 'Chưa có vi phạm nào' : vai === 'GV' ? 'Bạn chưa ghi vi phạm nào' : 'Bạn không có việc nào ở đây'}</p>`);
    if (chi && !can.length && !cho.length && !ghiCho.length && !coLs) $('[data-tang]', vung).insertAdjacentHTML('beforeend', '<p class="b-rong card">Chưa có vi phạm nào</p>');
  };
  $('.b-tim', vung)?.addEventListener('input', (e) => { tim1 = e.target.value.trim(); ve(); });
  vung.onchange = (e) => { if (e.target.matches('.b-nhom')) { nhom = e.target.value; ve(); } };
  vung.onclick = (e) => {
    const t = (s) => e.target.closest(s), x = t('[data-vp]'), l = t('[data-ls]'), xl = t('[data-xl]'), gn = t('[data-gn]'), lo = t('[data-locvp]'), hs = t('[data-hs]');
    if (hs) return CHUNG.moHoSo({ ten: hs.dataset.hs, vai, toi, tab: 'vp' });
    if (lo) { loc = lo.dataset.locvp === '1' ? 'cua' : 'tat'; return ve(); }
    if (t('[data-them]')) return formGhi({ vai, toi, ten: chi }); if (t('[data-het]')) { het = true; return ve(); } if (t('[data-khong]')) { moKhong = !moKhong; return ve(); }
    if (t('[data-kb]')) return khaiBac(t('[data-kb]'), chi); if (t('[data-mobac]')) { moBac = !moBac; return ve(); } if (t('[data-kp]')) return khoiPhuc(CU.find((k) => k.id === +t('[data-kp]').dataset.kp));
    if (gn) return ghiNhan(gn.dataset.gn); if (xl) return CHUNG.moVp({ ten: xl.dataset.xl, vai, toi }); if (x) return CHUNG.moVp({ ten: x.dataset.vp, vai, toi, chi: x.dataset.i }); if (l) return moCu(CU.find((k) => k.id === +l.dataset.ls), vai, toi);
  };
  B.dangKy(ve); ve();
}
B.veTang = veTang; B.demVp = (vai, toi, ten) => Object.entries(VP).filter(([t, h]) => (ten ? t === ten : !h.ngoai) && canXl(h)).length; B.vpCua = (t) => VP[t]; B.bacCua = (t) => bacNay(VP[t]); B.choCua = (t) => (canXl(VP[t]) ? VP[t].vp.length : 0); B.cuCua = (t) => CU.filter((x) => x.ten === t && !x.loai);
function ghiNhan(ten, sau) { const h = VP[ten], hoan = chup(); h.gn = 1; delete h.xong; sauKhiXl(ten); sau?.(); bao(`✓ Đã ghi nhận · ${ten}`, hoan); }
function khaiBac(neo, chi) {
  const h = hopNho(neo, { nhan: 'Khai cấp bậc', rong: 300, than: `<div class="grid gap-3 p-4">${chi ? '' : `<label class="grid gap-1.5 text-[14px] font-semibold">Học viên<select class="field" data-hv>${Object.keys(B.HV).filter((t) => t !== 'Đinh Gia Huy').map((t) => `<option>${t}</option>`).join('')}</select></label>`}<label class="grid gap-1.5 text-[14px] font-semibold">Bậc đang có<select class="field" data-b><option value="0">Chưa có</option>${THANG.map((b, i) => `<option value="${i + 1}">${b}</option>`).join('')}</select></label><button type="button" class="btn btn-primary justify-self-end" data-luu>Lưu</button></div>` });
  $('[data-luu]', h).addEventListener('click', () => { const t = chi || $('[data-hv]', h).value, hoan = chup(); (VP[t] ||= { bac: 0, han: '', tvv: B.HV[t].tvv, vp: [] }).bac = +$('[data-b]', h).value; h.dong(); B.veLai(); bao(`✓ Đã lưu bậc · ${t}`, hoan); });
}

/* ---- Bấm một vi phạm: mở đúng khung theo vai ---- */
/* BPXL chỉ xem các bước, không bậc, không nội dung (N218) */
B.buocVp = (t) => { const h = VP[t]; return h && { vp: h.vp, gvcn: h.cn || HA, han: h.han, xl: h.xong?.ngay, duyet: h.xong?.head ? h.han : '' }; };
CHUNG.moVp = ({ ten, vai = 'GVCN', toi = TOI[vai], moi, chi }) => {
  if (vai === 'BPXL') return CHUNG.A.moKhung({ loai: 'vp', ten, toi, vai });
  const h = VP[ten]; if (h?.cn === toi) vai = 'GVCN'; if (moi) return formGhi({ vai, toi, ten }); if (!h?.vp.length && CHUNG.A?.vpNgoai(ten)) return CHUNG.A.moKhung({ loai: 'vp', ten, toi, vai }); if (!h?.vp.length) return vai === 'TVV' || vai === 'BPXL' ? bao(`${ten} chưa có vi phạm`) : formGhi({ vai, toi, ten });
  if (laHead(vai) && h.xong?.head) { const v = B.viec.find((x) => x.viec === 'Xử lý vi phạm' && x.cho && x.hv.some(([t]) => t === ten)); if (v) return B.khungDuyet(v, ten, vai); }
  if (!quyen(vai)) return khungDoc(ten, vai, toi);
  const p = B.rong800(moPanel({ ten, than: '' })); panelXl($('[data-pn]', p), ten, { dong: p.dong, vai, chi });
};
/* một lần cũ trong Lịch sử: đã xử lý thì chỉ xem và thu hồi, chỉ ghi nhận thì xử lý được, đã xoá thì Khôi phục */
function moCu(x, vai, toi) {
  const v = [x.ng, x.nhom, x.vp, x.mon, x.ai];
  if (/xoa|rut/.test(x.loai) || !quyen(vai)) {
    const p = B.rong800(moPanel({ ten: x.ten, phu: `${B.LOP} · Vi phạm ${x.ng}`, than: `<div class="b-khung">${B.oTt([['Trạng thái', chuCu(x)], [x.loai === 'xoa' ? 'Xoá ngày' : x.loai === 'rut' ? 'Rút ngày' : 'Xử lý ngày', x.ngXl], ['PH', x.ph || '–']])}${dsVp([v], toi)}</div>`, chan: `<button type="button" class="btn" data-dong>Đóng</button><span class="flex-1"></span>${duocLai(x, vai, toi) ? '<button type="button" class="btn btn-primary px-4" data-kp>Khôi phục</button>' : ''}` }));
    $('[data-kp]', p)?.addEventListener('click', () => { p.dong(); khoiPhuc(x); }); return;
  }
  /* HV đang có vi phạm chờ: lần này nhập chung vào danh sách đó rồi xử lý một lượt */
  if (x.kq === GN && VP[x.ten]?.vp.length && !VP[x.ten].gn) { khoiPhuc(x); return CHUNG.moVp({ ten: x.ten, vai, toi }); }
  const c = x.kq === GN ? -1 : 0, bac = c ? VP[x.ten]?.bac || 0 : Math.max(0, THANG.indexOf(x.kq)), h = { bac, han: x.ngXl, tvv: B.HV[x.ten].tvv, vp: [v], cu: x, ...(c < 0 ? { gn: 1 } : { xong: { c: 0, dich: x.kq, ngay: x.ngXl, tep: /^WL/.test(x.kq) ? [`thu-${x.kq}.pdf`] : [], ph: 1 } }) };
  const p = B.rong800(moPanel({ ten: x.ten, than: '' })); panelXl($('[data-pn]', p), x.ten, { dong: p.dong, vai }, h);
}
const dsVp = (vp, toi, nut) => `<section aria-label="Vi phạm"><h3 class="b-h">Vi phạm</h3><ul class="b-vpk">${vp.map((v, i) => `<li><i>${v[0]}</i><div class="min-w-0"><b>${v[2]}</b><span>${v[1]}${v[5] ? ' <span class="b-dx">Đề xuất nâng bậc</span>' : ''}</span></div>${v[3] ? kn(v[3]) : '<span></span>'}<span class="b-vp-ai">${v[4] === toi ? 'Bạn' : gon(v[4])}</span><span class="b-nut">${nut?.(v, i) || ''}</span></li>`).join('')}</ul></section>`;

const tuyenVp = (h, toi, nay) => { const x = h.xong; return tuyen(`Xong <b>${x ? (x.duyet ? 3 : 2) : 1}/${x && (x.head || x.duyet) ? 4 : 3}</b>`, buoc({ tt: 'xong', ten: `GV ghi ${h.vp.length} vi phạm`, ng: nguoiGhi(h.vp, toi), han: h.vp[0][0] }) + buoc({ tt: x ? 'xong' : h.gn ? 'bo' : 'dang', ten: 'GVCN xử lý', ng: (h.cn || HA) === toi ? 'Bạn' : gon(h.cn || HA), ct: x ? x.dich : h.gn ? 'Chỉ ghi nhận' : '', han: x ? x.ngay : h.han, nay: nay === 'xl' }) + (x?.head || x?.duyet ? buoc({ tt: x.duyet ? 'xong' : 'dang', ten: 'Head duyệt', ng: gon(VY), han: x.duyet || h.han, nay: nay === 'duyet' }) : '') + buoc({ tt: x && !x.head ? 'dang' : 'cho', ten: 'TVV trao đổi với PH', ng: h.tvv === toi ? 'Bạn' : chuTvv(h), han: x && !x.head ? h.han : '', nay: nay === 'ph' })); };
/* khung việc vừa sinh: GV ghi thì GVCN xử lý, GVCN xử lý thì TVV báo PH hoặc Head duyệt. Sửa ở đó là sửa chính việc này */
function vuaGiao(tens, toi, hoan) {
  CHUNG.viecVuaGiao(tens.map((ten) => { const h = VP[ten], x = h.xong, b = !x ? 'xl' : x.head ? 'duyet' : 'ph', ke = h.vp.map((v) => v[2]).join(', '), v = B.viec.find((y) => /vi phạm/i.test(y.viec) && y.hv.some(([t]) => t === ten));
    return { viec: { xl: 'Xử lý', duyet: 'Duyệt', ph: 'Trao đổi với PH' }[b], dau: b === 'xl' ? `${h.vp.length} vi phạm` : b === 'duyet' ? x.dich : 'Vi phạm', ten, lop: h.ngoai || B.LOP, nguoi: b === 'xl' ? h.cn || HA : b === 'duyet' ? VY : h.tvv, han: h.han ||= '17/09/26', mota: b === 'xl' ? ke : x.ly || `<b>${x.dich}</b> · ${ke}`, tuyen: () => tuyenVp(h, toi, b),
      luu: (y) => { h.han = y.han; if (b === 'ph') h.tvv = y.nguoi; if (x) x.ly = y.mota; if (v) Object.assign(v, { ai: y.nguoi, han: y.han }); B.veLai(); } }; }), { hoan });
}

/* ---- GV và TVV: đọc, GV sửa hoặc xoá vi phạm mình ghi, TVV báo PH và trả lại ---- */
function khungDoc(ten, vai, toi) {
  const h = VP[ten], x = h.xong, viecToi = vai === 'TVV' && B.viec.find((v) => v.viec === 'Trao đổi với PH · Vi phạm' && v.ai === toi && v.hv.some(([t]) => t === ten)), [bw, ai] = x || h.gn ? buocNao(h) : ['GVCN xử lý', h.cn || HA];
  const p = B.rong800(moPanel({ ten: `${ten} ${chipBac(bacNay(h))}`, phu: `${h.ngoai || B.LOP} · Vi phạm`,
    than: `<div class="b-khung">${B.oTt([['Trạng thái', h.gn ? 'Đã ghi nhận' : viecToi ? 'Việc của bạn' : bw], ['Người làm', h.gn ? '–' : ai === B.CHUA_TVV ? B.oTvv(ten, vai) : anh(ai, 1)], ['Hạn', h.gn ? '–' : B.chuHan(h.han)]])}
      ${dsVp(h.vp, toi, (v, i) => (vai === 'GV' && v[4] === toi && !x ? `<button type="button" class="btn btn-sm" data-sua="${i}">Sửa</button><button type="button" class="btn btn-sm" data-xoa="${i}">Xoá</button>` : viecToi ? `<button type="button" class="btn btn-sm" data-tra="${i}">${v.tra ? 'Đã trả lại' : 'Trả lại'}</button>` : ''))}
      ${x ? oNhan('GVCN xử lý', `<p class="m-0 text-[15px] leading-relaxed"><b>${x.dich}</b>${x.ly ? ` · ${x.ly}` : ''}</p>`) : vai === 'TVV' ? '<p class="b-tin">GVCN chưa xử lý, bạn chưa có việc.</p>' : ''}
      ${viecToi ? oNhan('Kết quả', '<textarea class="field b-go" rows="4" aria-label="Kết quả"></textarea>', 1) : ''}
      ${tuyenVp(h, toi, viecToi && 'ph')}
      ${B.viecKhac(ten, viecToi || { viec: 'Xử lý vi phạm' }, { vai, toi })}</div>`,
    chan: `<button type="button" class="btn" data-dong>Đóng</button><span class="flex-1"></span>${viecToi ? '<button type="button" class="btn btn-primary px-4" data-xong disabled>Lưu · hoàn thành</button>' : ''}` })), o = $('.b-go', p), n = $('[data-xong]', p);
  if (o) { o.value = h.nhap || ''; n.disabled = o.value.trim().length < 8; } /* đóng rồi mở lại vẫn còn chữ đang gõ */
  o?.addEventListener('input', () => { h.nhap = o.value; n.disabled = o.value.trim().length < 8; }); o?.focus();
  n?.addEventListener('click', () => { const hoan = chup(); vaoCu(ten, h.vp, { kq: x.dich, ngXl: x.ngay, ph: 'Đã báo PH' }); if (x.c === 0) h.bac++; h.vp = []; delete h.xong; delete h.nhap; const vc = viecToi; B.xongViec(vc, ten); p.dong(); B.veLai(); bao(`✓ Đã lưu · Trao đổi với PH · ${ten}`, hoan); });
  p.addEventListener('click', (e) => {
    const s = e.target.closest('[data-sua]'), xo = e.target.closest('[data-xoa]'), tr = e.target.closest('[data-tra]');
    if (xo) { const hoan = chup(), [v] = h.vp.splice(+xo.dataset.xoa, 1); vaoCu(ten, [v], { loai: 'xoa' }); if (!h.vp.length) boViecVp(ten); p.dong(); B.veLai(); bao(`Đã xoá vi phạm · ${ten}`, hoan); }
    if (s) { const v = h.vp[+s.dataset.sua], b = $('b', s.closest('li')), i = html('<input class="field w-full" maxlength="120" aria-label="Tên vi phạm">'); i.value = v[2]; b.replaceWith(i); i.focus(); i.addEventListener('keydown', (k) => { if (k.key === 'Enter') i.blur(); }); i.addEventListener('blur', () => { const m = i.value.trim(), hoan = chup(); if (m && m !== v[2]) { v[2] = m; B.veLai(); bao('✓ Đã lưu', hoan); } p.dong(); khungDoc(ten, vai, toi); }); }
    if (tr) { const v = h.vp[+tr.dataset.tra], q = hopNho(tr, { nhan: 'Trả lại GVCN', rong: 320, than: '<div class="grid gap-3 p-4"><label class="grid gap-1.5 text-[14px] font-semibold">Lý do trả lại<textarea class="field b-go" rows="3"></textarea></label><button type="button" class="btn btn-primary justify-self-end" data-g disabled>Trả lại</button></div>' }), g = $('[data-g]', q), ta = $('textarea', q); ta.addEventListener('input', () => { g.disabled = ta.value.trim().length < 4; }); g.addEventListener('click', () => { v.tra = ta.value.trim(); q.dong(); tr.textContent = 'Đã trả lại'; tr.disabled = true; bao(`✓ Đã trả lại GVCN · ${v[2]}`, () => { delete v.tra; tr.textContent = 'Trả lại'; tr.disabled = false; }); }); }
  });
}

/* ---- Khung Xử lý của GVCN, dựng trên đúng khung đang chạy ---- */
function panelXl(pn, ten, r, h = VP[ten], moi) {
  const chon = new Set(r.chi != null ? [+r.chi] : h.vp.map((_, i) => i)); let c = h.xong?.c ?? r.bac ?? 0, loai = h.xong?.loai ?? '', khac = '', tep = h.xong?.tep || [], sua = !h.xong;
  pn.innerHTML = $('[data-pn]', NEN('panel-vipham-form')).innerHTML; $('h2 a', pn).textContent = ten; $('h2 a', pn).onclick = (e) => { e.preventDefault(); CHUNG.moHoSo({ ten, vai: r.vai, tab: 'vp' }); }; if (!pn._nhu) { pn._nhu = 1; B.nhuWeb(pn); }
  { const w = document.createTreeWalker(pn, 4); for (let n; (n = w.nextNode());) if (/Vi phạm \/ Nhắc nhở/.test(n.textContent)) n.textContent = n.textContent.replace('Vi phạm / Nhắc nhở', 'Vi phạm'); }
  /* lớp khác: đổi lớp và GVCN trên khung mẫu */
  if (h.ngoai) { const doi = { 'MB FT 101': h.ngoai, [HA]: h.cn, Linh: 'Hà', NH: 'KL', KL: 'NH' }, w = document.createTreeWalker(pn, 4); for (let n; (n = w.nextNode());) { const t = n.textContent.trim(); if (doi[t]) n.textContent = n.textContent.replace(t, doi[t]); } }
  const vp = $('#o-vi-pham', pn), xl = $('.xl-the', pn), [oBac, oMt, oTep] = xl.children, tn = $('.tn', pn), f = $('footer > div', pn), ke = h.cu ? h.xong?.dich || THANG[h.bac] : h.xong && !h.xong.head && h.xong.c === 0 ? h.xong.dich : bacKe(h); /* đã lên bậc thì khung ghi đúng bậc đã chọn, không nhảy sang bậc kế */
  { const o = $('.kgv-han .tabular-nums', pn); o.lastChild.textContent = h.han || '–'; o.closest('button').setAttribute('aria-label', `Sửa hạn ${h.han}`); if ($('.sr-only', o)) $('.sr-only', o).textContent = ''; if (!h.xong && B.mucHan(h.han) === 'text-late') { o.classList.remove('text-soon'); o.classList.add('text-late'); } } oBac.insertAdjacentHTML('afterend', '<div data-loai hidden></div>'); const oL = $('[data-loai]', xl);
  $('[role=group]', oBac).insertAdjacentHTML('afterend', '<p class="b-hq" data-hq></p>');
  const soan = $('.vb-soan-o', oMt), mau = $('.vp-dong', vp).outerHTML, ten4 = [`${ke}${h.cu || h.xong?.c === 0 ? '' : ' · kế tiếp'}`, KNV, 'Vượt bậc', 'Ngoài thang'], chip = () => (c === 2 ? THANG.slice(THANG.indexOf(ke) + 1) : ['WL3', 'Meeting CX/GĐCN', 'Đình chỉ học tạm thời', 'Khác']);
  if (h.xong?.ly) { soan.textContent = h.xong.ly; soan.classList.remove('trong'); }
  const dich = () => (c === 0 ? ke : c === 1 ? KNV : loai === 'Khác' ? khac.trim() || 'Khác' : loai), head = () => c > 0, laWl = () => /^WL/.test(dich());
  const thieu = () => [head() && !soan.textContent.trim() && 'Lý do', loai === 'Khác' && c > 1 && !khac.trim() && 'Ghi rõ', laWl() && !tep.length && 'Thư WL'].filter(Boolean);
  if (!h.cu) tn.insertAdjacentHTML('afterend', B.viecKhac(ten, { viec: 'Xử lý vi phạm' }, { vai: r.vai || 'GVCN' }));
  /* Lịch sử ở đầu khung: các lần trước của HV, khôi phục ngay tại đó */
  const nutLs = $$('header button', pn).find((b) => b.textContent.trim() === 'Lịch sử'), vaiX = r.vai || 'GVCN', toiX = TOI[vaiX];
  nutLs?.addEventListener('click', () => { const ds = CU.filter((x) => x.ten === ten), q = hopNho(nutLs, { nhan: 'Lịch sử vi phạm', rong: 640, than: ds.length ? `<ul class="b-ls">${ds.map((x) => `<li><i>${x.ng}</i><span><b>${x.vp}</b><small>${x.nhom} · ${gon(x.ai)}</small></span><span>${chuCu(x)}</span>${duocLai(x, vaiX, toiX) ? `<button type="button" class="btn btn-sm" data-kp="${x.id}">Khôi phục</button>` : x.kq === GN && x !== h.cu && quyen(vaiX) && !laHead(vaiX) ? `<button type="button" class="btn btn-sm" data-xlcu="${x.id}">Xử lý</button>` : ''}</li>`).join('')}</ul>` : '<p class="b-rong">Chưa có lần nào</p>' });
    q.addEventListener('click', (e) => { const g = e.target.closest('[data-xlcu]'); if (g) { q.dong(); r.dong(); return moCu(CU.find((x) => x.id === +g.dataset.xlcu), vaiX, toiX); } const b = e.target.closest('[data-kp]'); if (!b) return; q.dong(); khoiPhuc(CU.find((x) => x.id === +b.dataset.kp), () => { if (h.cu || !pn.isConnected) return; chon.clear(); h.vp.forEach((_, i) => chon.add(i)); veVp(); ve(); }); }); });
  const nutChon = (t, on) => `<button type="button" aria-pressed="${on}" data-loaichon="${t}" class="btn relative min-w-0 gap-1">${on ? '<span aria-hidden="true">✓</span>' : ''}${t}</button>`;
  const veVp = () => {
    vp.innerHTML = $('.vp-cot', vp).outerHTML;
    h.vp.forEach((v, i) => { const d = html(mau); $('.vp-ngay', d).textContent = v[0]; $('.vp-ten span', d).textContent = v[2]; $('.vp-nguoi', d).textContent = v[4]; $('.vp-loai', d).innerHTML = `${v[3] ? `<span class="vp-kn">${v[3]}</span>` : ''}<span>${v[1]}</span>${v[5] ? '<span class="b-dx">Đề xuất nâng bậc</span>' : ''}${moi === i ? '<span class="vp-moi">Vừa ghi</span>' : ''}`;
      const o = $('input', d); if (!sua) o.closest('.vp-tich').remove(); else { o.checked = chon.has(i); o.setAttribute('aria-label', `Đưa vào xử lý: ${v[2]}`); o.addEventListener('change', () => { o.checked ? chon.add(i) : chon.delete(i); veVp(); ve(); }); if (!chon.has(i)) $('.vp-nd', d).insertAdjacentHTML('beforeend', `<div class="vp-duoi">→ ${phaiXl(h) ? 'Vẫn chờ xử lý' : 'Đã ghi nhận'}</div>`); }
      vp.append(d); });
  };
  const ve = () => {
    $('[role=group]', oBac).outerHTML = doan('Bậc xử lý', ten4, c, 'bac'); $$('[data-bac]', oBac).forEach((b) => { b.disabled = !sua; b.hidden = !sua && +b.dataset.bac !== c; }); oBac.classList.toggle('b-xong', !sua); oMt.classList.toggle('b-xong', !sua); oTep.classList.toggle('b-xong', !sua); oMt.hidden = !sua && !h.xong?.ly; oTep.hidden = !sua && !tep.length;
    $('[data-hq]', oBac).innerHTML = `${c === 0 ? `HV lên ${ke}` : c === 1 ? `Giữ ${bacNay(h) || 'nguyên, chưa có bậc'}, Head duyệt` : 'Head duyệt rồi mới áp'}${h.tvv ? baoPh(h) : ` ${B.oTvv(ten, r.vai)}`}`;
    oL.hidden = c < 2; if (c > 1) { const dau = $('[data-khac]', oL) === document.activeElement; oL.innerHTML = `<span>${c === 2 ? 'Lên bậc' : 'Loại'}<span aria-hidden="true" class="text-bad"> *</span></span><div class="grid gap-2"><div class="flex flex-wrap gap-1.5">${chip().map((t) => nutChon(t, loai === t)).join('')}</div>${loai === 'Khác' ? '<input class="field w-full" data-khac maxlength="60" aria-label="Ghi rõ" placeholder="Ví dụ: Gặp phụ huynh tại trung tâm">' : ''}</div>`; const k = $('[data-khac]', oL); if (k) { k.value = khac; k.addEventListener('input', () => { khac = k.value; veChan(); veTn(); }); if (dau) k.focus(); } }
    $('span > span', oMt).innerHTML = head() ? 'Lý do<span class="text-bad"> *</span>' : 'Mô tả cho TVV'; soan.setAttribute('aria-label', head() ? 'Lý do' : 'Mô tả cho TVV'); soan.dataset.goiY = head() ? '' : 'Ghi việc cần TVV nói với PH'; soan.contentEditable = sua;
    $('span > span', oTep).innerHTML = laWl() ? 'Thư WL<span class="text-bad"> *</span>' : 'Tệp đính kèm'; $('.bc', oTep).previousElementSibling?.remove(); if (tep.length) $('.bc', oTep).insertAdjacentHTML('beforebegin', `<div class="flex flex-wrap gap-1.5">${tep.map((t, i) => `<span class="chip-em"><span>${t}</span>${sua ? `<button type="button" data-botep="${i}" aria-label="Bỏ ${t}">✕</button>` : ''}</span>`).join('')}</div>`);
    const mt = $('[data-o=moTa] .vb-nd', pn); if (mt) mt.innerHTML = `<b>${dich()}</b> · ${chon.size} vi phạm`;
    vp.closest('section').querySelector('.phai-h').innerHTML = `${phaiXl(h) && sua ? `<span class="mr-3 text-[13px] font-semibold text-late">${phaiXl(h)}</span>` : ''}${sua ? `<span class="vp-phai" aria-live="polite">Đưa vào xử lý <b class="so">${chon.size}</b> / ${h.vp.length}</span>` : ''}`;
    xl.previousElementSibling.innerHTML = `Xử lý${h.xong && !sua ? `<span class="phai-h"><span class="vp-phai">${h.xong.head ? 'Chờ Head duyệt' : `<span class="font-bold text-ok">✓</span> Đã xử lý · ${h.xong.ngay}`}</span></span>` : h.gn ? `<span class="phai-h"><span class="vp-phai">${GN}</span></span>` : ''}`;
    veTn(); veChan();
  };
  const veTn = () => {
    const x = !sua && h.xong, hd = x ? x.head || x.duyet : head(), ng = nguoiGhi(h.vp, TOI[r.vai || 'GVCN']);
    $('.tn-ds', tn).innerHTML = buoc({ tt: 'xong', ten: `GV ghi ${h.vp.length} vi phạm`, ng, han: h.vp[0][0] }) + buoc({ tt: x ? 'xong' : 'dang', ten: 'GVCN xử lý', ng: laHead(r.vai) ? gon(h.cn || HA) : 'Bạn', ct: dich(), han: x ? x.ngay : h.han, nay: !x, lopHan: x ? '' : 'gan' })
      + (hd ? buoc({ tt: x ? (x.head ? 'dang' : 'xong') : 'cho', ten: 'Head duyệt', ng: gon(VY), ct: x ? '' : '3 ngày sau khi gửi', han: x ? x.duyet || h.han : '' }) : '') + buoc({ tt: x && !x.head ? (x.ph ? 'xong' : 'dang') : 'cho', ten: 'TVV trao đổi với PH', ng: chuTvv(h), ct: hd && !x ? 'sau khi duyệt' : '', han: x && !x.head && !x.ph ? h.han : '' });
    $('.tien', tn).innerHTML = `Xong <b>${x ? 2 + (x.duyet ? 1 : 0) + (x.ph ? 1 : 0) : 1}/${hd ? 4 : 3}</b>`;
  };
  const veChan = () => {
    const n = chon.size, tt = thieu(), tat = !n || tt.length ? 'disabled' : '';
    f.innerHTML = `<button type="button" class="btn" data-x="dong">Đóng</button>${sua ? (!n ? '<span class="text-[14px] text-bad">Tích ít nhất 1 vi phạm</span>' : tt.length ? `<span class="text-[14px] text-dim">Còn thiếu: ${tt.join(', ')}</span>` : '') : ''}<span class="flex-1"></span>` + (sua
      ? `${phaiXl(h) || h.gn || h.xong ? '' : `<button type="button" class="btn b-2d" data-x="gn"><b>Chỉ ghi nhận</b><small>Không lên bậc, không báo PH</small></button>`}<button type="button" class="btn btn-primary b-2d" data-x="luu" ${tat}><b>${head() ? 'Gửi Head duyệt' : 'Lưu xử lý'}</b><small>${n} vi phạm · ${dich()}</small></button>`
      : '<button type="button" class="btn" data-x="thu">Thu hồi</button>');
  };
  pn.onclick = (e) => {
    const t = (s) => e.target.closest(s), b = t('[data-bac]'), l = t('[data-loaichon]'), nut = t('[data-x]'), x = nut?.dataset.x, bt = t('[data-botep]');
    if (b && sua) { c = +b.dataset.bac; loai = c > 1 ? chip()[0] : ''; ve(); if (c === 1 && !soan.textContent.trim()) soan.focus(); }
    if (l && sua) { loai = l.dataset.loaichon; ve(); $('[data-khac]', oL)?.focus(); } if (bt) { tep = tep.filter((_, i) => i !== +bt.dataset.botep); ve(); }
    if (t('.link-nho') && sua) { tep = [...tep, laWl() ? `thu-${dich()}-${ten.split(' ').at(-1)}.pdf` : `anh-${tep.length + 1}.jpg`]; ve(); }
    if (t('.vb-thanh-phai .btn') && oMt.contains(e.target)) { soan.classList.remove('trong'); soan.textContent = h.vp.filter((_, i) => chon.has(i)).map((v) => v[2]).join(', '); veChan(); }
    if (x === 'dong' || t('header [aria-label="Đóng"]')) r.dong();
    if (x === 'gn') ghiNhan(ten, r.dong);
    if (x === 'luu') { const hoan = chup(), xong = { c, loai, head: head(), dich: dich(), tep, ly: soan.textContent.trim(), ngay: DL.nay };
      /* lần chỉ ghi nhận lấy từ Lịch sử: về lại vi phạm của HV rồi xử lý như thường ; vi phạm không tích thì ở lại Lịch sử, vẫn xử lý được */
      const m = h.cu ? (VP[ten] ||= vpMoi(ten)) : h, con = h.cu ? m.vp : h.vp.filter((_, i) => !chon.has(i)); if (h.cu) CU = CU.filter((k) => k !== h.cu); m.vp = h.vp.filter((_, i) => chon.has(i)); if (con.length) vaoCu(ten, con, { kq: GN, ph: 'Chưa báo PH' }); delete m.gn; m.xong = xong; sauKhiXl(ten); r.dong();
      if (CHUNG.viecVuaGiao && (xong.head || m.tvv)) vuaGiao([ten], toiX, hoan); else bao(`${head() ? '✓ Đã gửi Head duyệt' : '✓ Đã xử lý'} · ${ten}`, hoan); }
    if (x === 'thu') { const q = hopNho(nut, { nhan: 'Thu hồi lần xử lý', rong: 320, than: '<div class="grid gap-3 p-4"><label class="grid gap-1.5 text-[14px] font-semibold">Lý do thu hồi<input class="field" maxlength="120"></label><button type="button" class="btn btn-primary justify-self-end" data-g disabled>Thu hồi</button></div>' }), i = $('input', q), g = $('[data-g]', q); i.addEventListener('input', () => { g.disabled = i.value.trim().length < 4; }); g.addEventListener('click', () => { const hoan = chup(); q.dong(); if (h.cu) { h.cu.kq = 'Đã thu hồi'; B.veLai(); } else { delete h.xong; h.han = '17/09/26'; sauKhiXl(ten); } r.dong(); bao(`✓ Đã thu hồi · ${ten}`, hoan); }); }
  };
  soan.addEventListener('input', () => { soan.classList.toggle('trong', !soan.textContent.trim()); veChan(); });
  if (r.bac != null) { c = r.bac; } veVp(); ve(); $('.pn-than', pn).scrollTop = 0;
}

/* ---- Form ghi vi phạm, dựng trên đúng form đang chạy. GV có ô đề xuất; GVCN có "Lưu và xử lý" ---- */
function formGhi({ vai, toi, ten: san }) {
  const lopHv = CHUNG.c?.hv(san)?.lop || B.LOP, dsLop = lopHv === B.LOP ? Object.keys(B.HV) : CHUNG.c.trong(lopHv).map((h) => h.ten);
  const p = B.rong800(moPanel({ ten: 'Vi phạm', than: '' })), pn = $('[data-pn]', p); pn.innerHTML = $('[data-pn]', NEN('z-lop-them-vp')).innerHTML; B.nhuWeb(pn);
  { const w = document.createTreeWalker(pn, 4); for (let n; (n = w.nextNode());) if (/Vi phạm \/ Nhắc nhở/.test(n.textContent)) n.textContent = n.textContent.replace('Vi phạm / Nhắc nhở', 'Vi phạm'); $$('[role=group]', pn).forEach((d) => { if ($$('button', d).some((x) => /Chỉ nhắc nhở/.test(x.textContent))) d.parentElement.remove(); }); }
  $$('span', pn).forEach((x) => { if (x.textContent === B.LOP) x.textContent = lopHv; });
  const oc = $('.oc', pn), o = $('input', oc), chon = san ? [san] : [], f = $('footer > div', pn), ten = $('#o-ten-1', pn), monCua = { Listening: 'L', Reading: 'R', 'Writing Task 1': 'W1', 'Writing Task 2': 'W2', Speaking: 'S' }, khong = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase(); let nhom = [], mon = '', nang = false;
  ten.placeholder = 'Ví dụ: Không nộp bài Reading';
  if (vai === 'GV') { const n = html('<label class="b-nang"><input type="checkbox"><span><b>Đề xuất nâng bậc</b><small>GVCN quyết định</small></span></label>'); $('.pn-than', pn).lastElementChild.append(n); $('input', n).addEventListener('change', (e) => { nang = e.target.checked; }); }
  const veChan = () => { const du = chon.length && nhom.length && ten.value.trim() ? '' : 'disabled'; f.innerHTML = `<button type="button" class="btn" data-x="dong">Đóng</button><span class="flex-1"></span>${chon.length === 1 && vai === 'GVCN' ? `<button type="button" class="btn" data-x="xl" ${du}>Lưu và xử lý</button>` : ''}<button type="button" class="btn btn-primary" data-x="luu" ${du}>Lưu vi phạm</button>`; };
  /* mỗi nhóm đang chọn hiện các câu hay dùng của nhóm đó ; bấm là thêm vào hoặc bỏ khỏi ô Vi phạm */
  const oG = html('<div class="b-goiy" hidden></div>'), nhNhom = $$('.flex.flex-wrap.gap-1\\.5', pn).find((d) => /BTVN/.test(d.textContent)); ten.closest('label').after(oG);
  const cac = () => ten.value.split(',').map((x) => x.trim()).filter(Boolean), veGoi = () => { const co = cac(), ds = nhom.filter((n) => GOI_Y[n]); oG.hidden = !ds.length; oG.innerHTML = ds.map((n) => `<div role="group" aria-label="${n}"><span>${n}</span>${GOI_Y[n].map((c) => `<button type="button" class="btn btn-sm" data-goi="${c}" aria-pressed="${co.includes(c)}">${c}</button>`).join('')}</div>`).join(''); };
  ten.addEventListener('input', veGoi);
  const veHv = () => { $$('.chip-em', oc).forEach((x) => x.remove()); chon.forEach((t) => o.before(html(`<span class="chip-em"><span class="ten-hv">${t}</span><button type="button" data-bo="${t}" aria-label="Bỏ ${t}">✕</button></span>`))); $('.dem-chon', oc).textContent = `${chon.length} / 60`; veChan(); };
  const dsHv = () => { $('.oc-ds', pn)?.remove(); const q = khong(o.value), ds = dsLop.filter((t) => t !== 'Đinh Gia Huy' && !chon.includes(t) && khong(t).includes(q)).slice(0, 6); if (ds.length) oc.after(html(`<div class="oc-ds" role="listbox">${ds.map((t) => `<button type="button" class="oc-muc" role="option" data-hv="${t}"><span class="t">${t}</span></button>`).join('')}</div>`)); };
  o.addEventListener('focus', dsHv); o.addEventListener('click', dsHv); o.addEventListener('input', dsHv); ten.addEventListener('input', veChan);
  pn.addEventListener('mousedown', (e) => { const h = e.target.closest('[data-hv]'); if (h) { e.preventDefault(); chon.push(h.dataset.hv); o.value = ''; veHv(); $('.oc-ds', pn)?.remove(); } else if (!e.target.closest('.oc-vung')) $('.oc-ds', pn)?.remove(); });
  pn.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const nh = b.closest('.flex.flex-wrap.gap-1\\.5');
    if (b.dataset.hv && !chon.includes(b.dataset.hv)) { chon.push(b.dataset.hv); veHv(); $('.oc-ds', pn)?.remove(); } if (b.dataset.bo) { chon.splice(chon.indexOf(b.dataset.bo), 1); veHv(); }
    if (b.dataset.goi) { const co = cac(), g = b.dataset.goi; ten.value = (co.includes(g) ? co.filter((x) => x !== g) : [...co, g]).join(', '); veGoi(); $(`[data-goi="${g}"]`, oG).focus(); veChan(); }
    if (nh) { const bo = b.getAttribute('aria-pressed') === 'true', nhieu = nh === nhNhom; $$('button', nh).forEach((x) => { const on = x === b ? !bo : nhieu && x.getAttribute('aria-pressed') === 'true'; x.setAttribute('aria-pressed', on); CHON.split(' ').forEach((k) => x.classList.toggle(k, on)); $('[data-dau]', x)?.remove(); if (on) x.insertAdjacentHTML('afterbegin', '<span aria-hidden="true" data-dau>✓</span>'); }); const cb = b.textContent.replace('✓', '').trim(); if (nhieu) { nhom = NHOM.filter((n) => (n === cb ? !bo : nhom.includes(n))); veGoi(); } else mon = bo ? '' : monCua[cb] || ''; veChan(); }
    if (b.dataset.x === 'dong' || b.getAttribute('aria-label') === 'Đóng') p.dong();
    if (b.dataset.x === 'luu' || b.dataset.x === 'xl') { const hoan = chup(), v = [DL.nay, nhom.join(NOI), ten.value.trim(), mon, toi, nang ? 1 : 0], cap = b.dataset.x === 'xl';
      chon.forEach((t) => { const h = (VP[t] ||= vpMoi(t)); if (h.xong) { const c = h.xong; h.xong = c; h.vp.unshift(v); } else { h.vp.unshift(v); if (vai === 'GV' || cap || h.vp.length >= 3 || !h.gn) { if (!canXl(h) || !h.han) h.han = '17/09/26'; delete h.gn; } sauKhiXl(t); } });
      p.dong(); B.veLai(); if (cap) { const q = B.rong800(moPanel({ ten: chon[0], than: '' })); panelXl($('[data-pn]', q), chon[0], { dong: q.dong }, VP[chon[0]], 0); } const giao = chon.filter((t) => canXl(VP[t]) && (VP[t].cn || HA) !== toi), lui = () => { $('.k-pn', goc)?.dong(); hoan(); }; if (!cap && giao.length && CHUNG.viecVuaGiao) vuaGiao(giao, toi, lui); else bao(`✓ Đã lưu vi phạm · ${chon.length > 1 ? `${chon.length} HV` : chon[0]}`, lui); } });
  veHv(); (san ? ten : o).focus(); if (!san) $('.oc-ds', pn)?.remove();
}
/* ---- Chuông của TVV: vi phạm mới của HV mình vào "Cập nhật", bấm mở đúng vi phạm, không sinh thêm việc ---- */
const daDoc = new Set(), tinVp = (toi) => Object.entries(VP).filter(([, h]) => h.tvv === toi && h.vp.length && !h.xong && B.soNgay(h.vp[0][0]) >= 260911).map(([ten, h]) => ({ ten, ng: h.vp[0][0], nd: h.vp[0][2], k: ten + h.vp[0][0] })).sort((a, b) => B.soNgay(b.ng) - B.soNgay(a.ng));
B.chuong = (nut, vai, toi) => {
  if (vai !== 'TVV') return; 
  const ve = () => { const n = tinVp(toi).filter((x) => !daDoc.has(x.k)).length; $('.cham-chuong', nut)?.remove(); if (n) nut.insertAdjacentHTML('beforeend', `<span aria-hidden="true" class="cham-chuong">${n}</span>`); nut.setAttribute('aria-label', n ? `Thông báo, ${n} tin mới` : 'Thông báo'); };
  nut.addEventListener('click', () => { const ds = tinVp(toi), q = hopNho(nut, { nhan: 'Thông báo', rong: 420, than: `<h3 class="b-ch-h">Cập nhật</h3>${ds.length ? `<ul class="b-ch">${ds.map((x) => `<li><button type="button" data-tin="${x.ten}" data-k="${x.k}" class="${daDoc.has(x.k) ? '' : 'moi'}"><b>Vi phạm mới · ${x.ten}</b><span>${x.nd}</span><em>${ng5(x.ng)}</em></button></li>`).join('')}</ul>` : '<p class="b-rong">Chưa có tin nào</p>'}` }); q.addEventListener('click', (e) => { const b = e.target.closest('[data-tin]'); if (!b) return; daDoc.add(b.dataset.k); q.dong(); ve(); CHUNG.moVp({ ten: b.dataset.tin, vai, toi }); }); });
  ve();
};
B.formGhi = formGhi; B.vpVuaGiao = (ten, toi, hoan) => { if (!CHUNG.viecVuaGiao || !VP[ten]?.tvv) return false; vuaGiao([ten], toi, hoan); return true; }; B.xoaHetVp = () => { VP = {}; CU = []; B.setViec((ds) => ds.filter((v) => !/vi phạm/i.test(v.viec))); };

const lop = (o) => (g) => B.manLop(g, { tab: 'vp', ...o });
MAN('7', [
  { id: 'gvcn', ten: 'Vi phạm cả lớp', vai: 'GVCN', nen: 'lop-ft-gvcn-hocvien', ve: lop({ vai: 'GVCN' }) },
  { id: 'xuly', ten: 'Xử lý, lên bậc kế', vai: 'GVCN', nen: 'lop-ft-gvcn-hocvien', ve: (g) => { lop({ vai: 'GVCN' })(g); CHUNG.moVp({ ten: 'Lê Quang Huy', vai: 'GVCN' }); } },
  { id: 'khongnang', ten: 'Không nâng bậc VP', vai: 'GVCN', nen: 'lop-ft-gvcn-hocvien', ve: (g) => { lop({ vai: 'GVCN' })(g); const p = B.rong800(moPanel({ ten: 'Nguyễn Minh An', than: '' })); panelXl($('[data-pn]', p), 'Nguyễn Minh An', { dong: p.dong, bac: 1 }); } },
  { id: 'lichsu', ten: 'Bấm một lần cũ', vai: 'GVCN', nen: 'lop-ft-gvcn-hocvien', ve: (g) => { lop({ vai: 'GVCN' })(g); moCu(CU.find((x) => !x.loai), 'GVCN', HA); } },
  { id: 'ghi-nhan', ten: 'Xử lý một lần chỉ ghi nhận', vai: 'GVCN', nen: 'lop-ft-gvcn-hocvien', ve: (g) => { lop({ vai: 'GVCN' })(g); CHUNG.moVp({ ten: 'Đỗ Minh Khôi', vai: 'GVCN', chi: 0 }); } },
  { id: 'rong', ten: 'Lớp chưa có vi phạm', vai: 'GV', nen: 'lop-ft-gvcn-hocvien', ve: lop({ vai: 'GV', khongVp: true }) },
  { id: 'gv', ten: 'Vi phạm cả lớp', vai: 'GV', nen: 'lop-ft-gvcn-hocvien', ve: lop({ vai: 'GV' }) },
  { id: 'gv-ghi', ten: 'Ghi vi phạm', vai: 'GV', nen: 'lop-ft-gvcn-hocvien', ve: (g) => { lop({ vai: 'GV' })(g); formGhi({ vai: 'GV', toi: LINH, ten: 'Lương Bảo Anh' }); } },
  { id: 'tvv', ten: 'Vi phạm cả lớp', vai: 'TVV', nen: 'z-hv70-tvv', ve: lop({ vai: 'TVV' }) },
  { id: 'tvv-ph', ten: 'Báo PH sau khi GVCN xử lý', vai: 'TVV', nen: 'z-hv70-tvv', ve: (g) => { lop({ vai: 'TVV' })(g); CHUNG.moVp({ ten: 'Lương Gia Bảo', vai: 'TVV' }); } },
  { id: 'head', ten: 'Vi phạm cả lớp', vai: 'Head', nen: 'lop-ft-head-hocvien', ve: lop({ vai: 'Head' }) },
  { id: 'head-duyet', ten: 'Duyệt không nâng bậc', vai: 'Head', nen: 'lop-ft-head-hocvien', ve: (g) => { lop({ vai: 'Head' })(g); CHUNG.moVp({ ten: 'Phạm Như Ngọc', vai: 'Head' }); } },
]);
