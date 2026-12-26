/* Hồ sơ Lớp › Học viên › Tiến độ trên lớp (N494 6 ⑤): năm cột kỹ năng, ô gõ cả lớp ở trên, riêng từng HV ngay dưới, các tuần trước xếp dưới từng cột.
   Đủ thao tác web nay (web/src/modules/classes/TienDoLop.tsx): ô cả lớp lưu khi rời ô · + Ghi bài cả lớp (điểm /thang, band, chỉ nhận xét) lưu từng ô, Enter xuống HV sau · sửa, xoá bài của một HV · xem lại tuần cũ.
   Không bắt buộc: không đếm "chưa ghi". Quyền theo cột: GVCN, Head mọi cột ; GV cột mình ; vai khác chỉ đọc. B.veTienDo(o, { vai, toi }) */
const B = CHUNG.b, KN = B.KN, TUAN = ['W3 SEP', 'W2 SEP', 'W1 SEP', 'W4 AUG', 'W3 AUG'], DS = () => Object.values(B.HV).filter((h) => h.ten !== 'Đinh Gia Huy');
const LOP0 = () => ({
  'W3 SEP': { R: 'True / False / Not Given. Hay nhầm False với Not Given.', S: 'Part 3, nêu lý do và ví dụ.' },
  'W2 SEP': { L: 'Section 2, bản đồ, giọng Úc. Lớp nghe đúng khoảng 70%.', R: 'Matching Headings. Còn chậm ở đoạn 3.', W1: 'Biểu đồ đường: câu tổng quan, so sánh số liệu.', W2: 'Thân bài, mỗi đoạn một ví dụ.', S: 'Part 2, nói đủ 2 phút.' },
  'W1 SEP': { L: 'Section 3, điền bảng: ghi số và tên riêng.', R: 'Skimming, tìm ý chính từng đoạn.', W2: 'Mở bài và câu luận điểm.', S: 'Part 1, trả lời đủ hai câu.' },
  'W4 AUG': { L: 'Section 1, đánh vần và số điện thoại.', W1: 'Bảng số liệu, nhóm số cùng xu hướng.', W2: 'Lập dàn ý trong 5 phút.', S: 'Phát âm đuôi -s, -ed.' },
  'W3 AUG': { R: 'Đọc lướt, gạch từ khoá trong câu hỏi.', W1: 'Từ vựng tả xu hướng.' },
});
/* bài: một lần ghi cho nhiều HV ; rieng: một HV. o = { HV: [điểm hoặc band, nhận xét] } ; kieu: diem | band | khong */
const BAI0 = () => {
  const cho = (n, f) => Object.fromEntries(DS().slice(0, n).map((h, i) => [h.ten, f(i)])), NX = ['', 'Làm kịp giờ, sai hai câu cuối.', '', '', 'Còn chậm khi tự làm.', ''];
  return [
    { tuan: 'W3 SEP', kn: 'R', ten: 'True / False / Not Given', kieu: 'diem', thang: 10, o: cho(12, (i) => [String(5 + ((i * 3) % 5)), NX[i % 6]]) },
    { tuan: 'W2 SEP', kn: 'L', ten: 'Section 2, bản đồ', kieu: 'diem', thang: 10, o: cho(31, (i) => [String(5 + ((i * 7) % 5)), NX[(i + 2) % 6]]) },
    { tuan: 'W2 SEP', kn: 'W1', ten: 'Biểu đồ đường', kieu: 'band', o: cho(28, (i) => [['5.5', '6.0', '6.5', '5.0'][i % 4], NX[(i + 4) % 6]]) },
    { tuan: 'W1 SEP', kn: 'S', ten: 'Part 1, quê hương', kieu: 'khong', o: cho(9, (i) => ['', ['Trả lời đủ hai câu.', 'Còn trả lời một câu.', 'Tự tin hơn tuần trước.'][i % 3]]) },
    { tuan: 'W3 SEP', kn: 'S', rieng: 1, ten: '', kieu: 'khong', o: { 'Kiều Thảo Nhi': ['', 'Nói ngắn, cần gợi ý.'] } },
    { tuan: 'W2 SEP', kn: 'R', rieng: 1, ten: '', kieu: 'khong', o: { 'Lý Minh Châu': ['', 'Xong trước giờ, giúp bạn bên cạnh.'] } },
    { tuan: 'W2 SEP', kn: 'W2', rieng: 1, ten: 'Discussion', kieu: 'band', o: { 'Đỗ Minh Khôi': ['5.5', 'Viết được 180 từ, chưa có ví dụ.'] } },
  ];
};
let LOP, BAI, tuan, vua;
const lamMoi = () => { LOP = LOP0(); BAI = BAI0(); tuan = TUAN[0]; vua = null; };
lamMoi(); { const d = B.datLai; B.datLai = (giu) => { d(giu); if (!giu) lamMoi(); }; }

const sach = (s) => s.trim().replace(/</g, '&lt;'), quyen = (vai, toi, k) => /^(GVCN|Head|GĐCN)/.test(vai) || B.GV_KN[k] === toi;
const kq = (b, d) => (!d ? '' : b.kieu === 'diem' ? `${d}/${b.thang}` : b.kieu === 'band' ? `Band ${d}` : ''), KIEU = [['diem', 'Điểm'], ['band', 'Band'], ['khong', 'Chỉ nhận xét']];
/* sai thì trả lời báo, đúng thì trả '' */
const loiDiem = (b, v) => (!v ? '' : b.kieu === 'diem' ? (/^\d+([.,]\d+)?$/.test(v) && +v.replace(',', '.') <= b.thang ? '' : `Từ 0 tới ${b.thang}`) : /^[0-9]([.,][05])?$/.test(v) ? '' : 'Band 0 đến 9, bước 0.5');
const chuan = (b, v) => (v && b.kieu === 'band' ? (+v.replace(',', '.')).toFixed(1) : v.replace(',', '.'));

B.veTienDo = (o, { vai, toi }) => {
  let ghi = null; const sua = (k) => quyen(vai, toi, k), cua = KN.filter(sua);
  const LUU = '<span class="tt-luu da">✓ Đã lưu</span><button type="button" class="link-nho" data-hoan>Hoàn tác</button>';
  const baiCua = (t, k) => BAI.filter((b) => b.tuan === t && b.kn === k && Object.keys(b.o).length);
  const dsBai = (t, k) => baiCua(t, k).map((b) => { const i = BAI.indexOf(b), hv = Object.entries(b.o); if (!b.rieng) return `<button type="button" class="btd-bai" data-bai="${i}"><b>${b.ten || 'Bài trên lớp'}</b><span>${hv.length} HV${b.kieu === 'diem' ? ` · thang ${b.thang}` : b.kieu === 'band' ? ' · band' : ''}</span></button>`; const [ten, [d, nx]] = hv[0], chu1 = `<b>${ten}</b>${b.ten || d ? `<i>${[b.ten, kq(b, d)].filter(Boolean).join(' · ')}</i>` : ''}<span>${nx}</span>`; return sua(k) ? `<button type="button" class="btd-hv" data-rieng="${i}">${chu1}</button>` : `<p class="btd-hv">${chu1}</p>`; }).join('');
  const veCot = () => {
    const i = TUAN.indexOf(tuan), cu = TUAN.slice(i + 1, i + 4).filter((t) => KN.some((k) => LOP[t]?.[k] || baiCua(t, k).length));
    return `<div class="btd-dau"><label class="btd-tuan"><select class="field" data-tuan aria-label="Tuần">${TUAN.map((t) => `<option ${t === tuan ? 'selected' : ''}>${t}</option>`).join('')}</select></label><span class="flex-1"></span>${cua.length ? '<button type="button" class="btn" data-ghilop aria-haspopup="dialog">+ Ghi bài cả lớp</button>' : ''}</div>
    <div class="btd" style="--hang:${3 + cu.length}">${KN.map((k) => { const s = sua(k), chu1 = LOP[tuan]?.[k] || ''; return `<section class="btd-cot ${s ? '' : 'doc'}" aria-label="${B.TEN_KN[k]}"><header><h3>${B.TEN_KN[k]}</h3><span>${B.GV_KN[k] === toi ? 'Bạn' : B.GV_KN[k]}</span></header>
      <div>${s ? `<textarea class="field btd-o" rows="3" data-o="${k}" aria-label="${B.TEN_KN[k]}, cả lớp" placeholder="Cả lớp học đến đâu">${chu1}</textarea><div class="btd-luu" aria-live="polite" data-luu="${k}">${vua?.k === k && vua.tuan === tuan ? LUU : ''}</div>` : `<p class="btd-doc">${chu1 || '<span class="text-faint">–</span>'}</p>`}</div>
      <div class="btd-nay">${dsBai(tuan, k)}${s ? `<button type="button" class="btd-them" data-them="${k}">+ Riêng một HV</button>` : ''}</div>
      ${cu.map((t) => `<div class="btd-cu"><h4>${t}</h4>${LOP[t]?.[k] ? `<p>${LOP[t][k]}</p>` : baiCua(t, k).length ? '' : '<p class="text-faint">–</p>'}${dsBai(t, k)}</div>`).join('')}</section>`; }).join('')}</div>`;
  };
  /* ghi điểm cho cả lớp: mỗi HV một ô, rời ô là lưu ; ô trống = không ghi cho HV đó */
  const veGhi = () => {
    const b = ghi, s = sua(b.kn), ds = DS().filter((h) => s || b.o[h.ten]), n = Math.ceil(ds.length / 2);
    return `<div class="btd-dau ghi"><h3>${B.TEN_KN[b.kn]}<span>${b.ten || 'Bài trên lớp'}</span></h3><em>${[b.tuan, b.kieu === 'diem' ? `thang ${b.thang}` : b.kieu === 'band' ? 'band' : ''].filter(Boolean).join(' · ')}</em><span class="btd-luu" aria-live="polite" data-luu="ghi"></span><span class="flex-1"></span><span class="tabular-nums" data-dem></span>${s ? '<button type="button" class="btn" data-suabai aria-haspopup="dialog">Sửa bài</button>' : ''}<button type="button" class="btn btn-primary" data-xong>${s ? 'Xong' : 'Đóng'}</button></div>
    <ul class="btd-ghi" style="grid-template-rows:repeat(${n},auto)">${ds.map((h, i) => { const [d, nx] = b.o[h.ten] || ['', '']; return `<li><b>${h.ten}</b>${b.kieu === 'khong' ? '' : s ? `<span class="btd-so"><input class="field" inputmode="decimal" data-d="${i}" data-hv="${h.ten}" value="${d}" aria-label="${b.kieu === 'band' ? 'Band' : 'Điểm'} ${h.ten}">${b.kieu === 'diem' ? `<i>/${b.thang}</i>` : ''}</span>` : `<strong>${kq(b, d)}</strong>`}${s ? `<input class="field" data-nx="${i}" data-hv="${h.ten}" value="${nx.replace(/"/g, '&quot;')}" placeholder="Nhận xét" aria-label="Nhận xét ${h.ten}">` : `<span>${nx}</span>`}<small role="alert"></small></li>`; }).join('')}</ul>`;
  };
  const demGhi = () => { const e = $('[data-dem]', o); if (e) e.textContent = `${Object.keys(ghi.o).length} / ${DS().length} HV`; };
  const ve = () => { o.className = 'btd-khung'; o.innerHTML = ghi ? veGhi() : veCot(); if (ghi) demGhi(); };

  /* ---- hộp chọn bài cho cả lớp ; b: đang sửa tên, thang ---- */
  const hopBai = (neo, b) => {
    const s = b ? { ...b } : { kn: cua.find((k) => B.GV_KN[k] === toi) || cua[0], ten: '', kieu: 'diem', thang: 10 }, cu = () => baiCua(tuan, s.kn).filter((x) => !x.rieng);
    const h = hopNho(neo, { nhan: 'Ghi bài cả lớp', rong: 380, than: '<div class="btd-hop"></div>' }), g = $('.btd-hop', h);
    const veHop = () => { g.innerHTML = `${b || cua.length < 2 ? '' : oNhan('Kỹ năng', doan('Kỹ năng', cua, cua.indexOf(s.kn), 'kn'))}${!b && cu().length ? oNhan('Ghi tiếp', `<div class="grid">${cu().map((x) => `<button type="button" class="btd-bai" data-tiep="${BAI.indexOf(x)}"><b>${x.ten || 'Bài trên lớp'}</b><span>${Object.keys(x.o).length} HV</span></button>`).join('')}</div>`) : ''}${oNhan('Tên bài', `<input class="field w-full" data-ten value="${s.ten}" aria-label="Tên bài">`)}${oNhan('Kết quả', `<div class="flex items-center gap-3">${doan('Kết quả', KIEU.map((x) => x[1]), KIEU.findIndex((x) => x[0] === s.kieu), 'kieu')}${s.kieu === 'diem' ? `<label class="btd-thang">/ <input class="field" inputmode="numeric" data-thang value="${s.thang}" aria-label="Thang điểm"></label>` : ''}</div>`)}<p class="btd-loi" role="alert" hidden></p><div class="btd-chan"><button type="button" class="btn btn-primary" data-ok>${b ? 'Lưu' : 'Bắt đầu ghi'}</button></div>`; };
    veHop(); $('[data-ten]', g).focus();
    const giu = () => { s.ten = $('[data-ten]', g).value; const t = $('[data-thang]', g); if (t) s.thang = +t.value; };
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) $('[data-ok]', g).click(); });
    g.addEventListener('click', (e) => { const t = (x) => e.target.closest(`[data-${x}]`); giu(); if (t('kn')) { s.kn = cua[+t('kn').dataset.kn]; return veHop(); } if (t('kieu')) { s.kieu = KIEU[+t('kieu').dataset.kieu][0]; return veHop(); } if (t('tiep')) { ghi = BAI[+t('tiep').dataset.tiep]; h.dong(); ve(); return $('.btd-ghi input', o)?.focus(); }
      if (t('ok')) { const l = $('.btd-loi', g), qua = s.kieu === 'diem' && (!(s.thang > 0 && s.thang <= 100) ? 'Thang từ 1 tới 100' : b && Object.values(b.o).some(([d]) => +d > s.thang) ? 'Có HV điểm cao hơn thang này' : ''); if (qua) { l.hidden = false; l.textContent = qua; return; } h.dong(); const moi = { ten: sach(s.ten), kieu: s.kieu, thang: s.kieu === 'diem' ? s.thang : 0 }; if (b) { const cuB = { ten: b.ten, kieu: b.kieu, thang: b.thang, o: b.o }; Object.assign(b, moi, moi.kieu !== b.kieu ? { o: Object.fromEntries(Object.entries(b.o).map(([k, [, nx]]) => [k, ['', nx]]).filter((x) => x[1][1])) } : {}); ve(); return bao('✓ Đã lưu bài', () => { Object.assign(b, cuB); ve(); }); } ghi = { tuan, kn: s.kn, o: {}, ...moi }; BAI.push(ghi); ve(); $('.btd-ghi input', o).focus(); } });
  };
  /* ---- hộp riêng một HV ---- */
  const hopRieng = (neo, k, b) => {
    const [ten0 = '', [d0, nx0] = ['', '']] = b ? Object.entries(b.o)[0] : [], s = { kieu: b?.kieu || 'khong', thang: b?.thang || 10 };
    const h = hopNho(neo, { nhan: 'Riêng một HV', rong: 380, than: `<div class="btd-hop"><b class="text-[16px]">${B.TEN_KN[k]} · ${b?.tuan || tuan}</b>${oNhan('HV', b ? `<b class="text-[15px]">${ten0}</b>` : `<select class="field w-full" data-hv aria-label="HV"><option value="">Chọn HV</option>${DS().map((x) => `<option>${x.ten}</option>`).join('')}</select>`)}${oNhan('Nhận xét', `<textarea class="field b-go" rows="3" data-nx aria-label="Nhận xét">${nx0}</textarea>`)}<div data-kq></div><p class="btd-loi" role="alert" hidden></p><div class="btd-chan">${b ? '<button type="button" class="btn" data-xoa>Xoá</button>' : ''}<button type="button" class="btn btn-primary" data-ok>Lưu</button></div></div>` });
    const veKq = (giu = {}) => { $('[data-kq]', h).innerHTML = `${oNhan('Bài và kết quả', `<div class="grid gap-2"><input class="field w-full" data-ten placeholder="Tên bài" value="${giu.ten ?? b?.ten ?? ''}" aria-label="Tên bài"><div class="flex items-center gap-3">${doan('Kết quả', KIEU.map((x) => x[1]), KIEU.findIndex((x) => x[0] === s.kieu), 'kieu')}${s.kieu === 'khong' ? '' : `<label class="btd-thang"><input class="field" inputmode="decimal" data-diem value="${giu.d ?? d0}" aria-label="${s.kieu === 'band' ? 'Band' : 'Điểm'}">${s.kieu === 'diem' ? ` / ${s.thang}` : ''}</label>`}</div></div>`)}`; };
    veKq(); $(b ? '[data-nx]' : '[data-hv]', h).focus();
    h.addEventListener('click', (e) => { const t = (x) => e.target.closest(`button[data-${x}]`); if (t('kieu')) { s.kieu = KIEU[+t('kieu').dataset.kieu][0]; return veKq({ ten: $('[data-ten]', h).value, d: $('[data-diem]', h)?.value || '' }); }
      if (t('xoa')) { const i = BAI.indexOf(b); BAI.splice(i, 1); h.dong(); ve(); return bao(`✓ Đã xoá · ${ten0}`, () => { BAI.splice(i, 0, b); ve(); }); }
      if (!t('ok')) return; const ten = b ? ten0 : $('[data-hv]', h).value, nx = sach($('[data-nx]', h).value), d = $('[data-diem]', h)?.value.trim() || '', l = $('.btd-loi', h), loi = !ten ? 'Chọn HV' : loiDiem(s, d) || (!nx && !d ? 'Ghi nhận xét hoặc điểm' : ''); if (loi) { l.hidden = false; l.textContent = loi; return; }
      const moi = { tuan: b?.tuan || tuan, kn: k, rieng: 1, ten: sach($('[data-ten]', h).value), kieu: s.kieu, thang: s.kieu === 'diem' ? s.thang : 0, o: { [ten]: [chuan(s, d), nx] } }, i = b ? BAI.indexOf(b) : BAI.length; BAI.splice(i, b ? 1 : 0, moi); h.dong(); ve(); bao(`✓ Đã lưu · ${ten}`, () => { b ? BAI.splice(BAI.indexOf(moi), 1, b) : BAI.splice(BAI.indexOf(moi), 1); ve(); }); });
  };

  o.addEventListener('change', (e) => { if (e.target.matches('[data-tuan]')) { tuan = e.target.value; vua = null; ve(); $('[data-tuan]', o).focus(); } });
  /* rời ô là lưu ; chỉ đổi chữ báo cạnh ô, không vẽ lại cột nên bấm tiếp chỗ khác không bị trượt */
  o.addEventListener('focusout', (e) => {
    const x = e.target, k = x.dataset.o, hv = x.dataset.hv;
    if (k) { const cu = LOP[tuan]?.[k] || '', moi = sach(x.value), t = tuan; if (moi === cu) return; (LOP[t] ||= {})[k] = moi; $$('[data-luu]', o).forEach((z) => (z.innerHTML = '')); vua = { k, tuan: t, hoan: () => { LOP[t][k] = cu; vua = null; ve(); } }; $(`[data-luu="${k}"]`, o).innerHTML = LUU; return; }
    if (!ghi || !hv) return;
    const li = x.closest('li'), d = $('[data-d]', li)?.value.trim() || '', nx = sach($('[data-nx]', li).value), loi = loiDiem(ghi, d), b = ghi, cu = b.o[hv], moi = d || nx ? [chuan(b, d), nx] : null; $('small', li).textContent = loi; li.classList.toggle('loi', !!loi); if (loi || JSON.stringify(moi) === JSON.stringify(cu || null)) return;
    if ($('[data-d]', li)) $('[data-d]', li).value = moi?.[0] || ''; moi ? (b.o[hv] = moi) : delete b.o[hv]; demGhi(); vua = { hoan: () => { cu ? (b.o[hv] = cu) : delete b.o[hv]; vua = null; ve(); } }; $('[data-luu=ghi]', o).innerHTML = `<span class="tt-luu da">✓ ${moi ? 'Đã lưu' : 'Để trống'} · ${hv}</span><button type="button" class="link-nho" data-hoan>Hoàn tác</button>`;
  });
  o.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || !e.target.dataset.hv) return; e.preventDefault(); const loai = 'd' in e.target.dataset ? 'd' : 'nx', ke = $(`[data-${loai}="${+e.target.dataset[loai] + 1}"]`, o); ke ? (ke.focus(), ke.select()) : e.target.blur(); });
  o.addEventListener('click', (e) => { const t = (x) => e.target.closest(`button[data-${x}]`);
    if (t('hoan')) return vua?.hoan(); if (t('ghilop')) return hopBai(t('ghilop')); if (t('suabai')) return hopBai(t('suabai'), ghi); if (t('xong')) { if (!Object.keys(ghi.o).length) BAI.splice(BAI.indexOf(ghi), 1); ghi = null; vua = null; return ve(); }
    if (t('bai')) { ghi = BAI[+t('bai').dataset.bai]; vua = null; ve(); return $('.btd-ghi input', o)?.focus(); } if (t('them')) return hopRieng(t('them'), t('them').dataset.them); if (t('rieng')) { const b = BAI[+t('rieng').dataset.rieng]; return hopRieng(t('rieng'), b.kn, b); } });
  ve();
};
