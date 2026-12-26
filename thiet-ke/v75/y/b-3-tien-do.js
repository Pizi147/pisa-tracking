/* Hồ sơ Lớp › Học viên › Tiến độ trên lớp (N495 ý 7): ghi quanh từng HV. Hàng thẻ kỹ năng như Báo cáo ; trong một kỹ năng: dòng Cả lớp, hàng bài của tuần, rồi mỗi HV một dòng Điểm · Nhận xét · Tuần trước. Thẻ Mọi kỹ năng để xem cả lớp.
   Giữ thao tác web nay (web/src/modules/classes/TienDoLop.tsx): ghi cả lớp · bài có điểm /thang, band hoặc chỉ nhận xét · Enter xuống HV sau · sửa, xoá · xem lại tuần cũ.
   Không bắt buộc: không đếm "chưa ghi". Quyền theo cột: GVCN, Head mọi kỹ năng ; GV kỹ năng mình ; vai khác chỉ đọc. B.veTienDo(o, { vai, toi }) */
const B = CHUNG.b, KN = B.KN, TUAN = ['W3 SEP', 'W2 SEP', 'W1 SEP', 'W4 AUG', 'W3 AUG'], DS = () => Object.values(B.HV).filter((h) => h.ten !== 'Đinh Gia Huy');
const LOP0 = () => ({
  'W3 SEP': { R: 'True / False / Not Given. Hay nhầm False với Not Given.', S: 'Part 3, nêu lý do và ví dụ.' },
  'W2 SEP': { L: 'Section 2, bản đồ, giọng Úc. Lớp nghe đúng khoảng 70%.', R: 'Matching Headings. Còn chậm ở đoạn 3.', W1: 'Biểu đồ đường: câu tổng quan, so sánh số liệu.', W2: 'Thân bài, mỗi đoạn một ví dụ.', S: 'Part 2, nói đủ 2 phút.' },
  'W1 SEP': { L: 'Section 3, điền bảng: ghi số và tên riêng.', R: 'Skimming, tìm ý chính từng đoạn.', W2: 'Mở bài và câu luận điểm.', S: 'Part 1, trả lời đủ hai câu.' },
  'W4 AUG': { L: 'Section 1, đánh vần và số điện thoại.', W1: 'Bảng số liệu, nhóm số cùng xu hướng.', W2: 'Lập dàn ý trong 5 phút.', S: 'Phát âm đuôi -s, -ed.' },
  'W3 AUG': { R: 'Đọc lướt, gạch từ khoá trong câu hỏi.', W1: 'Từ vựng tả xu hướng.' },
});
/* bài: o = { HV: [điểm hoặc band, nhận xét] } ; kieu: diem | band | khong ; bài không tên = nhận xét của tuần, luôn có sẵn */
const BAI0 = () => {
  const cho = (n, f) => Object.fromEntries(DS().slice(0, n).map((h, i) => [h.ten, f(i)])), NX = ['', 'Làm kịp giờ, sai hai câu cuối.', '', '', 'Còn chậm khi tự làm.', ''];
  return [
    { tuan: 'W3 SEP', kn: 'R', ten: 'True / False / Not Given', kieu: 'diem', thang: 10, o: cho(12, (i) => [String(5 + ((i * 3) % 5)), NX[i % 6]]) },
    { tuan: 'W3 SEP', kn: 'L', ten: 'Section 4, chép từ khoá', kieu: 'diem', thang: 10, o: cho(5, (i) => [String([7, 6, 8, 5, 7][i]), ['Nghe kịp, sai chính tả hai từ.', '', 'Nhanh hơn tuần trước.', 'Hay bỏ trống câu cuối.', ''][i]]) },
    { tuan: 'W2 SEP', kn: 'L', ten: 'Section 2, bản đồ', kieu: 'diem', thang: 10, o: cho(31, (i) => [String(5 + ((i * 7) % 5)), NX[(i + 2) % 6]]) },
    { tuan: 'W2 SEP', kn: 'W1', ten: 'Biểu đồ đường', kieu: 'band', o: cho(28, (i) => [['5.5', '6.0', '6.5', '5.0'][i % 4], NX[(i + 4) % 6]]) },
    { tuan: 'W1 SEP', kn: 'S', ten: '', kieu: 'khong', o: cho(9, (i) => ['', ['Trả lời đủ hai câu.', 'Còn trả lời một câu.', 'Tự tin hơn tuần trước.'][i % 3]]) },
    { tuan: 'W3 SEP', kn: 'S', ten: '', kieu: 'khong', o: { 'Kiều Thảo Nhi': ['', 'Nói ngắn, cần gợi ý.'] } },
    { tuan: 'W2 SEP', kn: 'R', ten: '', kieu: 'khong', o: { 'Lý Minh Châu': ['', 'Xong trước giờ, giúp bạn bên cạnh.'] } },
    { tuan: 'W2 SEP', kn: 'W2', ten: 'Discussion', kieu: 'band', o: { 'Đỗ Minh Khôi': ['5.5', 'Viết được 180 từ, chưa có ví dụ.'] } },
  ];
};
let LOP, BAI, tuan;
const lamMoi = () => { LOP = LOP0(); BAI = BAI0(); tuan = TUAN[0]; };
lamMoi(); { const d = B.datLai; B.datLai = (giu) => { d(giu); if (!giu) lamMoi(); }; }

const sach = (s) => s.trim().replace(/</g, '&lt;'), quyen = (vai, toi, k) => /^(GVCN|Head|GĐCN)/.test(vai) || B.GV_KN[k] === toi;
const kq = (b, d) => (!d ? '' : b.kieu === 'diem' ? `${d}/${b.thang}` : b.kieu === 'band' ? `Band ${d}` : ''), KIEU = [['diem', 'Điểm'], ['band', 'Band'], ['khong', 'Chỉ nhận xét']];
/* sai thì trả lời báo, đúng thì trả '' */
const loiDiem = (b, v) => (!v ? '' : b.kieu === 'diem' ? (/^\d+([.,]\d+)?$/.test(v) && +v.replace(',', '.') <= b.thang ? '' : `Từ 0 tới ${b.thang}`) : /^[0-9]([.,][05])?$/.test(v) ? '' : 'Band 0 đến 9, bước 0.5');
const chuan = (b, v) => (v && b.kieu === 'band' ? (+v.replace(',', '.')).toFixed(1) : v.replace(',', '.'));

const thoat = (s) => s.replace(/"/g, '&quot;'), tenBai = (b) => b.ten || 'Nhận xét tuần', donVi = (b) => (b.kieu === 'diem' ? `/${b.thang}` : b.kieu === 'band' ? 'Band' : ''), tho = (s) => s.replace(/&lt;/g, '<');

B.veTienDo = (o, { vai, toi }) => {
  const sua = (k) => quyen(vai, toi, k), LUU = (ma) => `<span class="tt-luu da">✓ Đã lưu</span><button type="button" class="link-nho" data-hoan="${ma}">Hoàn tác</button>`;
  let kn = KN.find((k) => B.GV_KN[k] === toi) || '', bai = null, hoan = {}, tich = new Set();
  const baiCua = (t, k) => BAI.filter((b) => b.tuan === t && b.kn === k), coGhi = (t, k) => baiCua(t, k).filter((b) => Object.keys(b.o).length);
  /* nhận xét tuần luôn có ; bài có tên mới nhất mở sẵn */
  const chonBai = () => { hoan = {}; tich = new Set(); if (!kn) return; let ds = baiCua(tuan, kn); if (!ds.some((b) => !b.ten)) { BAI.push({ tuan, kn, ten: '', kieu: 'khong', o: {} }); ds = baiCua(tuan, kn); } if (!ds.includes(bai)) bai = ds.filter((b) => b.ten).at(-1) || ds.find((b) => !b.ten); };
  const daGhi = (k) => new Set(coGhi(tuan, k).flatMap((b) => Object.keys(b.o))).size, truoc = () => TUAN[TUAN.indexOf(tuan) + 1];
  /* mọi thứ đã ghi cho một HV ở một kỹ năng, một tuần: điểm trước, rồi nhận xét */
  const gom = (t, k, ten) => { const ds = coGhi(t, k).filter((b) => b.o[ten]).map((b) => [b, ...b.o[ten]]); return [ds.filter((x) => x[1]).map(([b, d]) => `<b>${kq(b, d)}</b>`).join(' '), ds.map((x) => x[2]).filter(Boolean).join(' ')].filter(Boolean).join(' '); };

  const veThe = () => `<div class="bbc-the btd-the" style="--n:6">${['', ...KN].map((k) => `<div class="bbc-o ${k === kn ? 'chon' : ''}"><button type="button" class="bbc-p" data-the="${k}" aria-pressed="${k === kn}"><b>${k ? B.TEN_KN[k] : 'Mọi kỹ năng'}</b>${k ? `<span class="tabular-nums" data-so="${k}">${daGhi(k)}/${DS().length}</span>` : ''}</button><span class="bbc-gv">${k ? (B.GV_KN[k] === toi ? 'Bạn' : B.GV_KN[k]) : `${DS().length} HV`}</span></div>`).join('')}</div>`;
  const veMoi = () => `<table class="btd-moi"><colgroup><col style="width:176px">${KN.map(() => '<col>').join('')}</colgroup><thead><tr><th scope="col">Học viên</th>${KN.map((k) => `<th scope="col">${B.TEN_KN[k]}</th>`).join('')}</tr></thead><tbody><tr class="lop"><th scope="row">Cả lớp</th>${KN.map((k) => `<td>${LOP[tuan]?.[k] || '<span class="text-faint">–</span>'}</td>`).join('')}</tr>${DS().map((h) => `<tr><th scope="row">${h.ten}</th>${KN.map((k) => `<td>${gom(tuan, k, h.ten) || '<span class="text-faint">–</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const veTich = () => { const e = $('[data-gop]', o); if (!e) return; e.hidden = !tich.size; $('b', e).textContent = `${tich.size} HV`; const c = $('[data-het]', o); c.checked = tich.size === DS().length; c.indeterminate = tich.size > 0 && !c.checked; };
  const oGhi = (h) => { const [d, nx] = bai.o[h.ten] || ['', ''], i = DS().indexOf(h); return `${bai.kieu === 'khong' ? '' : `<td class="so"><input class="field" inputmode="decimal" data-d="${i}" data-hv="${h.ten}" value="${d}" aria-label="${bai.kieu === 'band' ? 'Band' : 'Điểm'} ${h.ten}"></td>`}<td class="nx"><div><textarea class="field" rows="1" data-nx="${i}" data-hv="${h.ten}" aria-label="Nhận xét ${h.ten}">${nx}</textarea></div><small role="alert"></small></td>`; };
  const oDoc = (h) => { const [d, nx] = bai.o[h.ten] || ['', '']; return `${bai.kieu === 'khong' ? '' : `<td class="so"><b>${d || '<span class="text-faint">–</span>'}</b></td>`}<td>${nx || '<span class="text-faint">–</span>'}</td>`; };
  const veMot = () => {
    const s = sua(kn), t0 = truoc(), ds = baiCua(tuan, kn).filter((b) => s || b === bai || Object.keys(b.o).length).sort((a, b) => !a.ten - !b.ten), lop1 = LOP[tuan]?.[kn] || '', cot = [...(s ? ['44px'] : []), '188px', ...(bai.kieu === 'khong' ? [] : ['88px']), 'auto', '30%'];
    return `<div class="btd-lop"><b>Cả lớp</b>${s ? `<div><textarea class="field" rows="1" data-o aria-label="Cả lớp học đến đâu" placeholder="Học đến đâu">${lop1}</textarea><span class="btd-luu" aria-live="polite" data-luu="lop">${hoan.lop ? LUU('lop') : ''}</span></div>` : `<p>${lop1 || '<span class="text-faint">–</span>'}</p>`}</div>
    <div class="btd-hang"><b>Bài</b><span class="b-chips">${ds.map((b) => `<button type="button" class="b-chip" aria-pressed="${b === bai}" data-bai="${BAI.indexOf(b)}">${tenBai(b)}${donVi(b) ? ` <i>${donVi(b)}</i>` : ''}</button>`).join('')}</span>${s ? `<button type="button" class="btd-them" data-them aria-haspopup="dialog">+ Bài</button>${bai.ten ? '<button type="button" class="btd-them sua" data-suabai aria-haspopup="dialog">Sửa bài</button>' : ''}` : ''}<span class="flex-1"></span>${s ? '<span class="btd-gop" data-gop hidden>Đã chọn <b></b><button type="button" class="btn" data-chung aria-haspopup="dialog">Ghi chung</button><button type="button" class="link-nho" data-bochon>Bỏ chọn</button></span>' : ''}</div>
    <table class="btd-bang"><colgroup>${cot.map((c) => `<col style="width:${c}">`).join('')}</colgroup><thead><tr>${s ? '<th class="o"><input type="checkbox" data-het aria-label="Chọn cả lớp"></th>' : ''}<th scope="col">Học viên</th>${bai.kieu === 'khong' ? '' : `<th scope="col" class="so">${bai.kieu === 'band' ? 'Band' : `Điểm <i>/${bai.thang}</i>`}</th>`}<th scope="col">Nhận xét</th><th scope="col">${t0 || 'Tuần trước'}</th></tr></thead>
    <tbody>${DS().map((h) => `<tr>${s ? `<td class="o"><input type="checkbox" data-chon="${h.ten}" aria-label="Chọn ${h.ten}" ${tich.has(h.ten) ? 'checked' : ''}></td>` : ''}<th scope="row">${h.ten}</th>${s ? oGhi(h) : oDoc(h)}<td class="cu"><span class="btd-luu" aria-live="polite" data-luu="${h.ten}"></span><span class="btd-truoc">${(t0 && gom(t0, kn, h.ten)) || '–'}</span></td></tr>`).join('')}</tbody></table>`;
  };
  const ve = () => { chonBai(); o.className = 'btd-khung'; o.innerHTML = `<div class="btd-dau"><label class="btd-tuan"><select class="field" data-tuan aria-label="Tuần">${TUAN.map((t) => `<option ${t === tuan ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>${veThe()}${kn ? veMot() : veMoi()}`; veTich(); };
  const demLai = () => { const e = $(`[data-so="${kn}"]`, o); if (e) e.textContent = `${daGhi(kn)}/${DS().length}`; };

  /* ---- + Bài, Sửa bài ---- */
  const hopBai = (neo, b) => {
    const s = b ? { ...b } : { ten: '', kieu: 'diem', thang: 10 }, h = hopNho(neo, { nhan: b ? 'Sửa bài' : 'Thêm bài', rong: 360, than: '<div class="btd-hop"></div>' }), g = $('.btd-hop', h);
    const veHop = () => { g.innerHTML = `${oNhan('Tên bài', `<input class="field w-full" data-ten value="${thoat(s.ten)}" aria-label="Tên bài">`)}${oNhan('Kết quả', `<div class="flex items-center gap-3">${doan('Kết quả', KIEU.map((x) => x[1]), KIEU.findIndex((x) => x[0] === s.kieu), 'kieu')}${s.kieu === 'diem' ? `<label class="btd-thang">/ <input class="field" inputmode="numeric" data-thang value="${s.thang || 10}" aria-label="Thang điểm"></label>` : ''}</div>`)}<p class="btd-loi" role="alert" hidden></p><div class="btd-chan">${b ? '<button type="button" class="btn" data-xoa>Xoá</button>' : ''}<button type="button" class="btn btn-primary" data-ok>${b ? 'Lưu' : 'Thêm'}</button></div>`; };
    veHop(); $('[data-ten]', g).focus();
    const giu = () => { s.ten = $('[data-ten]', g).value; const t = $('[data-thang]', g); if (t) s.thang = +t.value; };
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) $('[data-ok]', g).click(); });
    g.addEventListener('click', (e) => { const t = (x) => e.target.closest(`button[data-${x}]`); giu(); if (t('kieu')) { s.kieu = KIEU[+t('kieu').dataset.kieu][0]; return veHop(); }
      if (t('xoa')) { const i = BAI.indexOf(b); BAI.splice(i, 1); bai = null; h.dong(); ve(); return bao(`✓ Đã xoá ${b.ten}`, () => { BAI.splice(i, 0, b); bai = b; ve(); }); }
      if (!t('ok')) return; const l = $('.btd-loi', g), loi = !s.ten.trim() ? 'Ghi tên bài' : s.kieu === 'diem' && !(s.thang > 0 && s.thang <= 100) ? 'Thang từ 1 tới 100' : s.kieu === 'diem' && b?.kieu === 'diem' && Object.values(b.o).some(([d]) => +d > s.thang) ? 'Có HV điểm cao hơn thang này' : ''; if (loi) { l.hidden = false; l.textContent = loi; return; }
      h.dong(); const moi = { ten: sach(s.ten), kieu: s.kieu, thang: s.kieu === 'diem' ? s.thang : 0 };
      if (b) { const cu = { ten: b.ten, kieu: b.kieu, thang: b.thang, o: b.o }; Object.assign(b, moi, moi.kieu !== b.kieu ? { o: Object.fromEntries(Object.entries(b.o).map(([k, [, nx]]) => [k, ['', nx]]).filter((x) => x[1][1])) } : {}); ve(); return bao('✓ Đã lưu bài', () => { Object.assign(b, cu); ve(); }); }
      const b1 = { tuan, kn, o: {}, ...moi }; bai = b1; BAI.push(b1); ve(); $('.btd-bang tbody :is([data-d],[data-nx])', o).focus(); bao(`✓ Đã thêm ${b1.ten}`, () => { const i = BAI.indexOf(b1); if (i >= 0) BAI.splice(i, 1); bai = null; ve(); }); });
  };
  /* ---- Ghi chung cho HV đã tích ; ô để trống thì giữ điểm, nhận xét HV đang có ---- */
  const hopChung = (neo) => {
    const ds = [...tich], b = bai, h = hopNho(neo, { nhan: 'Ghi chung', rong: 360, than: `<div class="btd-hop"><b class="text-[16px]">${tenBai(b)} · ${ds.length} HV</b>${b.kieu === 'khong' ? '' : oNhan(b.kieu === 'band' ? 'Band' : `Điểm /${b.thang}`, '<input class="field" inputmode="decimal" data-diem aria-label="Điểm" style="width:88px">')}${oNhan('Nhận xét', '<textarea class="field b-go" rows="3" data-nxc aria-label="Nhận xét"></textarea>')}<p class="btd-loi" role="alert" hidden></p><div class="btd-chan"><button type="button" class="btn btn-primary" data-ok>Lưu</button></div></div>` });
    $('input,textarea', h).focus();
    h.addEventListener('click', (e) => { if (!e.target.closest('[data-ok]')) return; const d = $('[data-diem]', h)?.value.trim() || '', nx = sach($('[data-nxc]', h).value), l = $('.btd-loi', h), loi = loiDiem(b, d) || (!d && !nx ? 'Ghi điểm hoặc nhận xét' : ''); if (loi) { l.hidden = false; l.textContent = loi; return; }
      const cu = structuredClone(b.o); ds.forEach((t) => { const [d0, n0] = b.o[t] || ['', '']; b.o[t] = [d ? chuan(b, d) : d0, nx || n0]; }); h.dong(); ve(); bao(`✓ Đã lưu · ${ds.length} HV`, () => { b.o = cu; ve(); }); });
  };

  o.addEventListener('change', (e) => { const x = e.target; if (x.matches('[data-tuan]')) { tuan = x.value; bai = null; ve(); return $('[data-tuan]', o).focus(); }
    if (x.matches('[data-het]')) { tich = new Set(x.checked ? DS().map((h) => h.ten) : []); $$('[data-chon]', o).forEach((c) => (c.checked = x.checked)); return veTich(); } if (x.dataset.chon) { x.checked ? tich.add(x.dataset.chon) : tich.delete(x.dataset.chon); veTich(); } });
  /* rời ô là lưu ; chỉ đổi chữ báo ở dòng đó, không vẽ lại bảng nên bấm tiếp chỗ khác không bị trượt */
  const chuLuu = (ma, html) => $$('[data-luu]', o).forEach((z) => { if (z.dataset.luu === ma) z.innerHTML = html; });
  const daLuu = (ma, f) => { hoan[ma] = f; chuLuu(ma, LUU(ma)); CHUNG.A.sauBam(() => { if (hoan[ma] === f) Object.keys(hoan).forEach((m) => { if (m !== ma) { delete hoan[m]; chuLuu(m, ''); } }); }); };
  o.addEventListener('focusout', (e) => {
    const x = e.target, hv = x.dataset.hv;
    if ('o' in x.dataset) { const t = tuan, k = kn, cu = LOP[t]?.[k] || '', moi = sach(x.value); if (moi === cu) return; (LOP[t] ||= {})[k] = moi; return daLuu('lop', () => { LOP[t][k] = cu; $('[data-o]', o).value = tho(cu); }); }
    if (!hv) return;
    const tr = x.closest('tr'), oD = $('[data-d]', tr), oN = $('[data-nx]', tr), d = oD?.value.trim() || '', nx = sach(oN.value), loi = loiDiem(bai, d), b = bai, cu = b.o[hv], moi = d || nx ? [chuan(b, d), nx] : null; $('small', tr).textContent = loi; tr.classList.toggle('loi', !!loi); if (loi || JSON.stringify(moi) === JSON.stringify(cu || null)) return;
    if (oD) oD.value = moi?.[0] || ''; moi ? (b.o[hv] = moi) : delete b.o[hv]; demLai(); daLuu(hv, () => { cu ? (b.o[hv] = cu) : delete b.o[hv]; if (oD) oD.value = cu?.[0] || ''; oN.value = tho(cu?.[1] || ''); demLai(); });
  });
  o.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.shiftKey) return; const x = e.target; if ('o' in x.dataset) { e.preventDefault(); return x.blur(); } if (!x.dataset.hv) return; e.preventDefault(); const loai = 'd' in x.dataset ? 'd' : 'nx', ke = $(`[data-${loai}="${+x.dataset[loai] + 1}"]`, o); ke ? (ke.focus(), ke.select()) : x.blur(); });
  o.addEventListener('click', (e) => { const t = (x) => e.target.closest(`button[data-${x}]`);
    if (t('hoan')) { const ma = t('hoan').dataset.hoan, f = hoan[ma]; delete hoan[ma]; f?.(); return chuLuu(ma, ''); }
    if (t('the')) { kn = t('the').dataset.the; bai = null; ve(); return $(`[data-the="${kn}"]`, o).focus(); } if (t('bai')) { bai = BAI[+t('bai').dataset.bai]; return ve(); }
    if (t('them')) return hopBai(t('them')); if (t('suabai')) return hopBai(t('suabai'), bai); if (t('chung')) return hopChung(t('chung')); if (t('bochon')) { tich = new Set(); $$('[data-chon]', o).forEach((c) => (c.checked = false)); veTich(); } });
  ve();
};
