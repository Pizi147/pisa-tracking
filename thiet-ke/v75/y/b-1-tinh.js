/* Tình hình học tập, hai tuyến (N494 6 ⑩ · server/src/yThuc/tinhHinh.ts).
   GV gửi: GV gửi tình hình → TVV nhắn PH. TVV hỏi: TVV hỏi → GVCN tổng hợp trả lời → TVV báo lại PH.
   Một mục trong B.THHT = [HV, môn, ngày, người gửi, nội dung, o] ; o = { hoi, mt, han, tra: { ng, ngay, chu }, ph: { ng, ngay, chu }, rut }. Có chu mà chưa có ngay = đang viết dở.
   Cho người khác gọi: B.moTinhHinh(mục, vai, toi) · B.bangTinhHinh(ds, { vai, toi, coHv }) (bấm dòng là mở khung) · B.ghiTinhHinh({ ten, vai, toi }) */
const B = CHUNG.b, A = CHUNG.A, THU = 'Lê Thu', HAN = { tra: '16/09/26', ph: '18/09/26' };
const xong = (ng, ngay, chu) => ({ ng, ngay, chu });
B.lamMoiTinh = () => { B.THHT = [
  ['Tô Ngọc Hân', '', '14/09/26', MAI, 'PH hỏi con có theo kịp bài trên lớp không.', { hoi: 1, han: HAN.tra }],
  ['Trần Thu Hà', '', '14/09/26', MAI, 'PH muốn biết con đã sẵn sàng thi MT3 chưa.', { hoi: 1, han: HAN.tra }],
  ['Lê Minh Khang', 'W1', '14/09/26', KHOA, 'Viết đúng ý, hay sai số liệu. Nên làm thêm một bài mỗi tuần ở nhà.', { han: HAN.ph }],
  ['Trịnh Gia Bảo', 'W1', '14/09/26', KHOA, 'Có câu tổng quan, số liệu đúng. Hai buổi gần đây nộp bài trễ.', { han: HAN.ph }],
  ['Bùi Thảo Vy', 'W1', '14/09/26', KHOA, 'Bố cục tốt, từ vựng mô tả còn lặp.', { han: HAN.ph }],
  ['Hồ Gia Hân', '', '11/09/26', THU, 'PH lo phần viết, hỏi con viết Task 2 thế nào.', { hoi: 1, han: HAN.ph, tra: xong(HA, '14/09/26', 'Lập dàn ý còn chậm, cần thêm 5 phút. Nghe và đọc theo kịp lớp.') }],
  ['Lê Quang Huy', 'L', '10/09/26', HA, 'Section 3 đúng 7/10, còn sai chính tả hai câu.', { mt: 'MT3', ph: xong(THU, '12/09/26', 'Mẹ đã nắm, nhắc con chép lại từ sai.') }],
  ['Trần Thu Hà', 'S', '07/09/26', THUTRANG, 'Nói được ý chính, còn dừng để sửa ngữ pháp.', { ph: xong(MAI, '10/09/26', 'PH sẽ cho con luyện nói thêm cuối tuần.') }],
  ['Trịnh Bảo Ngọc', 'W1', '29/08/26', KHOA, 'Thân bài chỉ kể số, chưa so sánh.', { mt: 'MT1', ph: xong(MAI, '01/09/26', 'Bố đã nắm, hỏi thêm về lịch kèm.') }],
  ['Đoàn Khánh Chi', '', '26/08/26', MAI, 'PH hỏi con ở lớp có mạnh dạn hơn chưa.', { hoi: 1, tra: xong(HA, '28/08/26', 'Đi học đủ, làm bài tập đều. Còn ngại phát biểu.'), ph: xong(MAI, '30/08/26', 'Mẹ đã nắm, sẽ động viên con nói nhiều hơn.') }],
  ['Chu Nhật Minh', 'L', '26/08/26', HA, 'Nghe kịp ý chính, chép đủ từ khoá.', { mt: 'MT2', ph: xong(MAI, '29/08/26', 'PH đã nắm.') }],
  ['Lê Quang Huy', 'W1', '24/08/26', KHOA, 'Có câu tổng quan, số liệu đúng.', { mt: 'MT2', ph: xong(THU, '27/08/26', 'Mẹ đã nắm.') }],
  ['Bùi Thảo Vy', 'W1', '21/08/26', KHOA, 'Bố cục tốt, cần thêm từ chỉ xu hướng.', { ph: xong(THU, '24/08/26', 'PH đã nắm.') }],
  ['Hồ Gia Hân', 'W2', '20/08/26', LINH, 'Chậm khi lập dàn ý, cần thêm 5 phút.', { ph: xong(THU, '23/08/26', 'Mẹ nhờ GV cho thêm đề để luyện.') }],
  ['Lê Minh Khang', 'W1', '18/08/26', KHOA, 'Viết đúng ý, hay sai số liệu.', { ph: xong(MAI, '21/08/26', 'PH đã nắm.') }],
]; };
B.lamMoiTinh();
/* bước đang chờ: 'tra' | 'ph' | '' (xong hoặc đã rút) */
const nay = (m) => { const o = m[5] || {}; return o.rut || o.ph?.ngay ? '' : o.hoi && !o.tra?.ngay ? 'tra' : 'ph'; }, dau = (m) => (m[5].hoi ? 'tra' : 'ph'), tvv = (ten) => B.HV[ten]?.tvv || '', gvcn = (ten) => (B.lopCua(ten) === B.LOP ? HA : KHOA);
const TEN = (m, b) => (b === 'gui' ? (m[5].hoi ? 'TVV hỏi tình hình' : 'GV gửi tình hình') : b === 'tra' ? 'GVCN tổng hợp trả lời' : m[5].hoi ? 'TVV báo lại PH' : 'TVV nhắn PH'), nguoi = (m, b) => (b === 'gui' ? m[3] : m[5][b]?.ngay ? m[5][b].ng : m[5].giao?.[b] || (b === 'tra' ? gvcn(m[0]) : tvv(m[0])));
const CAC = (m) => ['gui', ...(m[5].hoi ? ['tra'] : []), 'ph'], VIEC = { tra: ['ht', 'Tình hình học tập'], ph: ['yt', 'Trao đổi với PH · Tình hình học'] };
/* dòng việc của bước đang chờ, ở danh sách chung của lớp */
const dongViec = (m) => B.viec.find((v) => v.mo === 'tinh' && v.viec === VIEC[nay(m)]?.[1] && v.han === m[5].han && v.hv.some(([t]) => t === m[0]));
const themDong = (m) => { const b = nay(m); m[5].han = HAN[b]; B.themViec({ cay: VIEC[b][0], viec: VIEC[b][1], ai: nguoi(m, b) || B.CHUA_TVV, han: HAN[b], hv: [[m[0]]], mo: 'tinh' }); };
B.moViecTinh = (v, ten, vai, toi) => { const m = B.THHT.find((x) => x[0] === ten && VIEC[nay(x)]?.[1] === v.viec && x[5]?.han === v.han); return m ? B.moTinhHinh(m, vai, toi) : B.khungViec(v, ten, vai, toi); };

const tv = (n, toi) => (n === toi ? 'Bạn' : n);
const khoiTuyen = (m, toi, nayB) => { const o = m[5], b0 = nay(m), ds = CAC(m); return o.rut ? tuyen('', buoc({ tt: 'bo', ten: TEN(m, 'gui'), ng: tv(m[3], toi), ct: 'Đã rút', han: o.rut })) : tuyen(`Xong <b>${ds.filter((k) => k === 'gui' || o[k]?.ngay).length}/${ds.length}</b>`, ds.map((k) => buoc({ tt: k === 'gui' || o[k]?.ngay ? 'xong' : k === b0 ? 'dang' : 'cho', ten: TEN(m, k), ng: tv(nguoi(m, k), toi) || B.CHUA_TVV, han: k === 'gui' ? m[2] : o[k]?.ngay || (k === b0 ? o.han : ''), lopHan: k === b0 ? B.mucHan(o.han) : '', nay: k === nayB })).join('')); };
/* ---- khung việc: đúng khung chung của nhóm A ---- */
const co8 = (o) => o.textContent.trim().length >= 8, khoi = (ten, phai, nd) => `<div class="vb muc-pn"><div class="vb-dau b-th-dau"><h3 class="muc-h">${ten}</h3>${phai ? `<span>${phai}</span>` : ''}</div>${nd}</div>`, luuRoi = '<span class="tt-luu da">✓ Đã lưu</span><button type="button" class="link-nho" data-a="hoanTac">Hoàn tác</button>';
if (A) A.VE.tinh = (v) => {
  const { m, hv, toi, vai } = v, o = m[5], b0 = nay(m), quanLy = /^(Head|Admin)/.test(vai), lam = (b) => nguoi(m, b) === toi || (b === 'tra' && quanLy) || (b === 'ph' && vai === 'Admin');
  /* bước của mình đứng ở đầu khung, không có thì bước đang chờ */
  const cua = ['ph', 'tra'].find((b) => CAC(m).includes(b) && lam(b) && (b === b0 || (o[b]?.ngay && !(b === 'tra' && o.ph?.ngay)))), b = cua || b0 || 'ph', da = o[b]?.ngay, ng = nguoi(m, b), suaGui = toi === m[3] && b0 === dau(m), ghi = (k, moi) => { (o[k] ||= {}).chu = moi; };
  const oGo = (k, ten, goiY) => { const x = o[k] || {}, mo = lam(k) && (k === b0 || k === cua); return mo ? `<div class="muc-pn"><div class="b-th-dau"><h3 class="muc-h">${ten}</h3>${x.ngay ? `<span>${tv(x.ng, toi)} · ${x.ngay}</span>` : ''}</div><div class="a-o">${A.soan(k, ten, { goiY, html: x.chu || '' })}<div class="duoi-o" aria-live="polite">${v.daLuu === k ? luuRoi : ''}</div></div></div>` : khoi(ten, x.ngay ? `${tv(x.ng, toi)} · ${x.ngay}` : '', `<div class="vb-nd">${(x.ngay && x.chu) || `<span class="text-dim">Chờ ${tv(nguoi(m, k), toi) || 'Head gán TVV'}</span>`}</div>`); };
  const gui = v.sua ? `<div class="muc-pn"><h3 class="muc-h a-dau">${o.hoi ? 'Câu hỏi' : 'Tình hình'}</h3><div class="a-o">${A.soan('gui', 'Nội dung', { html: m[4] })}</div></div>` : khoi(o.hoi ? 'Câu hỏi' : 'Tình hình', `${tv(m[3], toi)}${m[1] ? ` · ${B.TEN_KN[m[1]]}` : ''} · ${m[2]}`, `<div class="vb-nd ${suaGui ? 'bam' : ''}" ${suaGui ? 'role="button" tabindex="0" data-a="sua" aria-label="Sửa nội dung"' : ''}>${m[4]}</div>${v.daLuu === 'gui' ? `<div class="duoi-o" aria-live="polite">${luuRoi}</div>` : ''}`);
  const than = `${A.nguoiViec(v, o.rut ? m[3] : ng, o.rut ? '–' : da || o.han || '–', { ht: cua ? da || '' : null, trong: B.CHUA_TVV })}${gui}${o.rut ? '' : `${o.hoi ? oGo('tra', 'GVCN trả lời', 'HV học thế nào, cần lưu ý gì') : ''}${o.hoi && !o.tra?.ngay ? '' : oGo('ph', o.hoi ? 'Báo lại PH' : 'Nhắn PH', 'Đã báo PH gì, PH nói gì, hẹn gì')}`}${khoiTuyen(m, toi, b)}<div class="a-vk">${B.viecKhac(hv, dongViec(m) || { viec: '–' }, { vai, toi })}</div>${A.duoi(v)}`;
  /* mọi lần lưu: chụp mục, việc và nhật ký, Hoàn tác trả lại hết */
  const doi = (pn, f, nk, chuBao) => { const i = B.THHT.indexOf(m), cu = structuredClone(m), st = structuredClone(A.ST[v.ten]), viec = B.viec.map((x) => ({ ...x, hv: [...x.hv] })), daX = [...B.daXong]; const hoanV = f(); if (nk) A.ST[v.ten].nk.unshift({ luc: DL.nay, ng: toi, chu: nk }); B.veLai(); if (pn.isConnected && pn._v === v) A.lai(pn);
    const lui = () => { m.splice(0, m.length, ...cu); if (!B.THHT.includes(m)) B.THHT.splice(i, 0, m); if (hoanV) hoanV(); B.setViec(() => viec); B.daXong.splice(0, B.daXong.length, ...daX); A.ST[v.ten] = st; v.daLuu = ''; B.veLai(); if (pn.isConnected && pn._v === v) A.lai(pn); else if ($('.k-pn', goc)) $('.k-pn', goc).dong(); }; A.lui = lui; if (chuBao) bao(`✓ ${chuBao}`, lui); return lui; };
  return { ten: `Tình hình học tập · ${hv}`, phu: [B.lopCua(hv), o.hoi ? 'TVV hỏi' : 'GV gửi'], than,
    chan: `<button type="button" class="btn" data-a="dong" data-dong>Đóng</button>${o.rut && toi === m[3] ? '<button type="button" class="btn" data-a="rut">Khôi phục</button>' : suaGui ? '<button type="button" class="btn" data-a="rut">Rút</button>' : ''}<span class="flex-1"></span>${cua && !da ? `<button type="button" class="btn btn-primary" data-a="xong" data-luu ${(o[b]?.chu || '').replace(/<[^>]+>/g, '').trim().length >= 8 ? '' : 'disabled'}>Lưu · hoàn thành</button>` : ''}`,
    go: (pn, t) => { const n = $('[data-luu]', pn); if (n && t.dataset?.soan === b) n.disabled = !co8(t); },
    roi: (pn, t) => { const k = t.dataset?.soan; if (!['gui', 'tra', 'ph'].includes(k)) return; const co = t.textContent.trim(), moi = co ? t.innerHTML : '', cu = k === 'gui' ? m[4] : o[k]?.chu || ''; v.sua = 0; if (moi === cu || (k === 'gui' && !co)) { if (k === 'gui') A.sauBam(() => pn.isConnected && pn._v === v && A.lai(pn)); return; }
      const mc = structuredClone(m), st = structuredClone(A.ST[v.ten]); k === 'gui' ? (m[4] = moi) : ghi(k, moi); A.ST[v.ten].nk.unshift({ luc: DL.nay, ng: toi, chu: k === 'gui' ? 'Sửa nội dung' : `Ghi ${k === 'tra' ? 'trả lời' : 'kết quả'}` }); A.lui = () => { m.splice(0, m.length, ...mc); A.ST[v.ten] = st; v.daLuu = ''; B.veLai(); if (pn.isConnected) A.lai(pn); }; A.sauBam(() => { if (pn.isConnected && pn._v === v) { v.daLuu = k; A.lai(pn); } B.veLai(); }); },
    lam: { sua: (pn) => { v.sua = 1; v.daLuu = ''; A.lai(pn); $('[data-soan=gui]', pn).focus(); },
      rut: (pn) => doi(pn, () => { if (o.rut) { delete o.rut; themDong(m); return; } const d = dongViec(m); o.rut = DL.nay; if (d) B.setViec((ds) => ds.map((x) => (x === d ? { ...x, hv: x.hv.filter(([t]) => t !== hv) } : x)).filter((x) => x.hv.length)); }, o.rut ? 'Khôi phục' : 'Rút', o.rut ? `Đã khôi phục · ${hv}` : `Đã rút · ${hv}`),
      xong: (pn) => {
        const e = $(`[data-soan=${b}]`, pn); if (da) return doi(pn, () => { delete o[b].ngay; const sau = B.viec.find((x) => x.mo === 'tinh' && x.viec === VIEC.ph[1] && x.hv.some(([t]) => t === hv)); if (b === 'tra' && sau) B.setViec((ds) => ds.map((x) => (x === sau ? { ...x, hv: x.hv.filter(([t]) => t !== hv) } : x)).filter((x) => x.hv.length)); themDong(m); }, 'Mở lại việc', 'Đã mở lại việc');
        if (!co8(e)) return e.focus(); v.daLuu = '';
        const sinh = b === 'tra' && CHUNG.viecVuaGiao, lui = doi(pn, () => { const d = dongViec(m), h = d && B.xongViec(d, hv); o[b] = { ng: toi, ngay: DL.nay, chu: e.innerHTML }; if (b === 'tra') themDong(m); return h; }, `Xong ${TEN(m, b)}`, sinh ? '' : `Đã xong · ${TEN(m, b)} · ${hv}`);
        /* trả lời xong thì sinh việc báo lại PH của TVV: hiện ngay khung việc đó ; Hoàn tác thì về lại ô đang viết */
        if (sinh) vuaGiao(m, toi, () => { lui(); B.moTinhHinh(m, vai, toi); return 1; });
      } } };
};
/* khung việc vừa sinh, ngay trên màn đang đứng */
const vuaGiao = (m, toi, hoan) => { const b = nay(m), o = m[5], traLoi = b === 'ph' && o.hoi, d = dongViec(m);
  CHUNG.viecVuaGiao([{ viec: b === 'ph' ? 'Trao đổi với PH' : 'Tình hình học tập', dau: b === 'ph' ? 'Tình hình học' : '', ten: m[0], lop: B.lopCua(m[0]), nguoi: nguoi(m, b) || B.CHUA_TVV, han: o.han, mota: traLoi ? o.tra.chu : m[4], tuyen: () => khoiTuyen(m, toi, b),
    /* sửa người, hạn, mô tả ở khung vừa giao là sửa chính việc đó */
    luu: (x) => { (o.giao ||= {})[b] = x.nguoi; o.han = x.han; if (traLoi) o.tra.chu = x.mota; else m[4] = x.mota; if (d) Object.assign(d, { ai: x.nguoi, han: x.han }); B.veLai(); } }], { hoan }); };
B.moTinhHinh = (m, vai, toi = TOI[vai]) => {
  if (!A) return bao('Chỗ này mở ở màn khác'); m[5] ||= {}; const khoa = ['tinh', m[0], m[2], m[3]].join(' · '), b = nay(m);
  A.stViec(khoa, B.lopCua(m[0]), [m[3], gvcn(m[0]), tvv(m[0]), VY], [...CAC(m)].reverse().filter((k) => k === 'gui' || m[5][k]?.ngay).map((k) => ({ luc: k === 'gui' ? m[2] : m[5][k].ngay, ng: nguoi(m, k), chu: TEN(m, k) })));
  return A.moKhung({ loai: 'tinh', ten: khoa, hv: m[0], m, vai, toi, b });
};

/* ---- bảng dùng ở Hồ sơ HV và Hồ sơ Lớp: bấm cả dòng là mở khung ---- */
const DONG = [];
B.bangTinhHinh = (ds, { vai, toi = TOI[vai], coHv = 0 } = {}) => (ds.length ? B.bang([...(coHv ? [['Học viên', 180]] : []), ['Ngày', 104], ['Nội dung'], ['Người gửi', 176], ['Đang ở bước', 214], ['Hạn', 104, 'g']], ds.map((m) => { m[5] ||= {}; const o = m[5], b = nay(m), ng = nguoi(m, b || 'ph'), la = ng === toi;
  return `<tr class="bam" data-th="${DONG.push([m, vai, toi]) - 1}" tabindex="0" role="button" aria-label="Tình hình học tập của ${m[0]}, ${m[2]}">${coHv ? `<th scope="row"><button type="button" class="b-ten" data-hs="${m[0]}">${m[0]}</button></th>` : ''}<td>${m[2]}</td><td>${m[4]}</td><td>${m[3] === toi ? 'Bạn' : m[3]}<small>${o.hoi ? 'TVV hỏi' : `GV gửi${m[1] ? ` · ${m[1]}` : ''}`}</small></td><td>${o.rut ? '<span class="text-dim">Đã rút</span>' : b ? `<b class="font-semibold">${TEN(m, b)}</b><small class="${la ? 'b-th-ban' : ''}">${la ? 'Bạn' : ng || B.CHUA_GAN}</small>` : `<b class="text-kq-bang">✓ Đã báo PH</b><small>${ng}</small>`}</td><td class="g">${o.rut ? '–' : b ? B.chuHan(o.han) : `<span class="text-dim">${o.ph.ngay}</span>`}</td></tr>`; }).join('')) : '<p class="b-rong">Chưa có tình hình nào</p>');
const moDong = (e) => { const r = e.target.closest?.('tr[data-th]'); if (!r || (e.target !== r && e.target.closest('button'))) return; if (e.type === 'keydown') { if (!['Enter', ' '].includes(e.key)) return; e.preventDefault(); } B.moTinhHinh(...DONG[+r.dataset.th]); };
document.addEventListener('click', moDong); document.addEventListener('keydown', moDong);

/* ---- gửi: GV gửi thì TVV có việc nhắn PH ; TVV hỏi thì GVCN có việc trả lời. Mỗi HV một câu hỏi đang chờ của cùng người ---- */
B.ghiTinhHinh = ({ ten, vai, toi = TOI[vai] }) => {
  const hoi = vai === 'TVV', cho = hoi && B.THHT.find((m) => m[0] === ten && m[5]?.hoi && m[3] === toi && nay(m) === 'tra'); if (cho) return B.moTinhHinh(cho, vai, toi);
  const nhan = hoi ? gvcn(ten) : tvv(ten), p = B.rong800(moPanel({ ten: hoi ? 'Hỏi tình hình học tập' : 'Tình hình học tập', phu: B.tenPhu(ten), than: `<div class="b-khung">${oNhan(hoi ? 'Câu hỏi' : 'Tình hình', `<textarea class="field b-go" rows="5" aria-label="${hoi ? 'Câu hỏi' : 'Tình hình'}" placeholder="${hoi ? 'PH muốn biết gì' : 'HV học thế nào, cần PH giúp gì'}"></textarea>`, 1)}</div>`, chan: `<button type="button" class="btn" data-dong>Đóng</button><span class="flex-1"></span><button type="button" class="btn btn-primary px-4" data-gui disabled>Gửi${nhan ? ` ${nhan}` : ''}</button>` })), o = $('textarea', p), n = $('[data-gui]', p);
  o.addEventListener('input', () => { n.disabled = o.value.trim().length < 8; }); o.focus();
  n.addEventListener('click', () => { const chu = o.value.trim().replace(/</g, '&lt;'), k = hoi ? '' : B.KN.find((x) => B.gvCua(ten)[x] === toi) || '', m = [ten, k, DL.nay, toi, chu, hoi ? { hoi: 1 } : {}], viec = [...B.viec]; B.THHT.unshift(m); themDong(m); p.dong(); B.veLai();
    const lui = () => { B.THHT.splice(B.THHT.indexOf(m), 1); B.setViec(() => viec); $('.k-pn', goc)?.dong(); B.veLai(); }; if (CHUNG.viecVuaGiao) vuaGiao(m, toi, lui); else bao(`✓ Đã gửi ${nhan || 'Head gán TVV'} · ${ten}`, lui); });
};
