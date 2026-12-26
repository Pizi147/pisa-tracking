/* Hồ sơ Lớp › Học viên › Tiến độ trên lớp (N496 ý 5): một lưới, gõ thẳng như bảng tính. Mỗi HV mỗi kỹ năng mỗi tuần có một nhận xét và không, một hoặc nhiều bài.
   Bài chung = một cột điểm ; bài riêng = viên nhỏ ở dòng HV ; hàng Cả lớp điền cho mọi HV còn trống, tích vài HV thì chỉ điền cho nhóm đó. Rời ô là lưu, Enter và mũi tên đi theo ô, Hoàn tác tại dòng. Ô Cả lớp: số vừa gõ ở lại trong ô, số HV đã ghi và nút Ghi đè nằm ngay dưới ô đó (N501 ③).
   Giữ thao tác web nay (web/src/modules/classes/TienDoLop.tsx): học đến đâu của cả lớp · điểm /thang, band, không điểm · sửa, xoá bài · xem và sửa tuần cũ.
   Không bắt buộc: không báo thiếu. Quyền theo cột: GVCN, Head mọi kỹ năng ; GV kỹ năng mình ; vai khác chỉ đọc. B.veTienDo(o, { vai, toi }) */
const B = CHUNG.b, KN = B.KN, DS = () => Object.values(B.HV).filter((h) => h.ten !== 'Đinh Gia Huy');
const LOP0 = () => ({
  'W3 SEP': { L: 'Section 4, chép từ khoá: số và tên riêng.', R: 'True / False / Not Given. Hay nhầm False với Not Given.', S: 'Part 3, nêu lý do và ví dụ.' },
  'W2 SEP': { L: 'Section 2, bản đồ, giọng Úc. Lớp nghe đúng khoảng 70%.', R: 'Matching Headings. Còn chậm ở đoạn 3.', W1: 'Biểu đồ đường: câu tổng quan, so sánh số liệu.', W2: 'Thân bài, mỗi đoạn một ví dụ.', S: 'Part 2, nói đủ 2 phút.' },
  'W1 SEP': { L: 'Section 3, điền bảng: ghi số và tên riêng.', R: 'Skimming, tìm ý chính từng đoạn.', W2: 'Mở bài và câu luận điểm.', S: 'Part 1, trả lời đủ hai câu.' },
  'W4 AUG': { L: 'Section 1, đánh vần và số điện thoại.', W1: 'Bảng số liệu, nhóm số cùng xu hướng.', W2: 'Lập dàn ý trong 5 phút.', S: 'Phát âm đuôi -s, -ed.' },
  'W3 AUG': { R: 'Đọc lướt, gạch từ khoá trong câu hỏi.', W1: 'Từ vựng tả xu hướng.' },
});
/* một ô nhớ = một tuần × một kỹ năng: { bai: [{ ten, kieu, thang, o: { HV: điểm } }], rieng: { HV: [{ ten, kieu, thang, d }] }, nx: { HV: chữ } }
   kieu: diem | band | khong (chỉ đánh dấu đã làm, d = true) ; điểm '–' = HV không làm bài này */
const NHO0 = () => {
  const cho = (n, f) => Object.fromEntries(DS().slice(0, n).map((h, i) => [h.ten, f(i)]).filter((x) => x[1])), NX = ['', 'Làm kịp giờ, sai hai câu cuối.', '', '', 'Còn chậm khi tự làm.', ''], bai = (ten, kieu, o, thang = 10) => ({ ten, kieu, thang, o });
  return {
    'W3 SEP|L': { bai: [bai('Section 4, chép từ khoá', 'diem', { ...cho(12, (i) => String([7, 6, 8, 5, 7, 9, 6, 7, 8, 5, 6, 7][i])), 'Hà Gia Bình': '–' })], rieng: { 'Hà Gia Bình': [{ ten: 'Section 1', kieu: 'diem', thang: 10, d: '8' }], 'Lý Minh Châu': [{ ten: 'Section 3', kieu: 'diem', thang: 10, d: '7' }, { ten: 'Chép chính tả', kieu: 'khong', d: true }] }, nx: cho(9, (i) => ['Nghe kịp, sai chính tả hai từ.', '', 'Nhanh hơn tuần trước.', 'Hay bỏ trống câu cuối.', 'Mới vào nhịp, cho làm bài dễ hơn trước.', '', 'Xong sớm, đã đưa thêm bài.', '', 'Nghe được số và tên riêng, đoạn hội thoại dài còn mất dấu khi người nói đổi ý.'][i]) },
    'W3 SEP|R': { bai: [bai('True / False / Not Given', 'diem', cho(12, (i) => String(5 + ((i * 3) % 5))))], rieng: {}, nx: cho(12, (i) => NX[i % 6]) },
    'W3 SEP|S': { bai: [], rieng: {}, nx: { 'Kiều Thảo Nhi': 'Nói ngắn, cần gợi ý.' } },
    'W2 SEP|L': { bai: [bai('Section 2, bản đồ', 'diem', cho(31, (i) => String(5 + ((i * 7) % 5))))], rieng: {}, nx: cho(31, (i) => NX[(i + 2) % 6]) },
    'W2 SEP|W1': { bai: [bai('Biểu đồ đường', 'band', cho(28, (i) => ['5.5', '6.0', '6.5', '5.0'][i % 4]))], rieng: {}, nx: cho(28, (i) => NX[(i + 4) % 6]) },
    'W2 SEP|R': { bai: [], rieng: {}, nx: { 'Lý Minh Châu': 'Xong trước giờ, giúp bạn bên cạnh.' } },
    'W2 SEP|W2': { bai: [], rieng: { 'Đỗ Minh Khôi': [{ ten: 'Discussion', kieu: 'band', d: '5.5' }] }, nx: { 'Đỗ Minh Khôi': 'Viết được 180 từ, chưa có ví dụ.' } },
    'W1 SEP|S': { bai: [], rieng: {}, nx: cho(9, (i) => ['Trả lời đủ hai câu.', 'Còn trả lời một câu.', 'Tự tin hơn tuần trước.'][i % 3]) },
  };
};
let LOP, NHO, tuan;
const lamMoi = () => { LOP = LOP0(); NHO = NHO0(); tuan = DL.tuan; };
lamMoi(); { const d = B.datLai; B.datLai = (giu) => { d(giu); if (!giu) lamMoi(); }; }

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), quyen = (vai, toi, k) => /^(GVCN|Head|GĐCN)/.test(vai) || B.GV_KN[k] === toi, TR = '<span class="text-faint">–</span>';
const KIEU = [['diem', 'Điểm'], ['band', 'Band'], ['khong', 'Không điểm']], donVi = (b) => (b.kieu === 'diem' ? `/${b.thang}` : b.kieu === 'band' ? 'Band' : '');
const kq = (b, d) => (!d || d === '–' ? '' : b.kieu === 'diem' ? `${d}/${b.thang}` : b.kieu === 'band' ? d : '✓');
/* sai thì trả lời báo, đúng thì trả '' */
const loiDiem = (b, v) => (!v || v === '–' ? '' : b.kieu === 'diem' ? (/^\d+(\.\d{1,2})?$/.test(v) && +v <= b.thang ? '' : `0 đến ${b.thang}`) : /^\d(\.[05])?$/.test(v) ? '' : '0 đến 9, bước 0.5');
/* đọc số vừa gõ: "7,5" = 7.5 · "7/10" = 7 · "7." = 7 · "07" = 7 · band "65" = 6.5, "6" = 6.0 · "-" = không làm bài. Không đoán khi số vượt thang: để nguyên, báo tại ô */
const chuan = (b, v) => { v = String(v ?? '').replace(/\s/g, '').replace(',', '.'); if (/^[-–]$/.test(v)) return '–'; if (b.kieu === 'diem' && v.endsWith('/' + b.thang)) v = v.split('/')[0]; if (b.kieu === 'band' && /^[1-9][05]$/.test(v) && v !== '10') v = `${v[0]}.${v[1]}`; v = v.replace(/\.$/, ''); return !/^\d+(\.\d+)?$/.test(v) ? v : b.kieu === 'band' && !loiDiem(b, v) ? (+v).toFixed(1) : String(+v); };

B.veTienDo = (o, { vai, toi }) => {
  const A = CHUNG.A, sua = (k) => quyen(vai, toi, k), kho = (t = tuan, k = kn) => (NHO[`${t}|${k}`] ??= { bai: [], rieng: {}, nx: {} }), HV = DS().map((h) => h.ten);
  let kn = KN.find((k) => B.GV_KN[k] === toi) || '', hoan = {}, hoanChung = null, ghiDe = null, hoanHoc = null, tich = new Set();
  const coGhi = (K, t) => K.nx[t] || K.rieng[t]?.length || K.bai.some((b) => b.o[t]), daGhi = (k) => HV.filter((t) => coGhi(kho(tuan, k), t)).length;
  const gom = (K, t, gon) => { const d = [...K.bai.map((b) => kq(b, b.o[t]) && `<b>${kq(b, b.o[t])}</b>${gon && K.bai.length < 2 ? '' : ` ${esc(b.ten)}`}`), ...(K.rieng[t] || []).map((r) => `<b>${kq(r, r.d)}</b> ${esc(r.ten)}`)].filter(Boolean).join(', '); return [d, esc(K.nx[t])].filter(Boolean); };

  const veThe = () => `<div class="btd-the" role="group" aria-label="Kỹ năng">${['', ...KN].map((k) => `<button type="button" class="btd-kn" data-the="${k}" aria-pressed="${k === kn}"><b>${k ? B.TEN_KN[k] : 'Mọi kỹ năng'}</b><span class="gv">${k ? (B.GV_KN[k] === toi ? 'Bạn' : B.GV_KN[k]) : `${HV.length} HV`}</span>${k ? `<span class="so" data-so="${k}">${daGhi(k)}/${HV.length}</span>` : ''}</button>`).join('')}</div>`;
  const veMoi = () => `<table class="btd-moi"><colgroup><col style="width:var(--c1,160px)">${KN.map(() => '<col>').join('')}</colgroup><thead><tr><th scope="col">Học viên</th>${KN.map((k) => `<th scope="col">${B.TEN_KN[k]}</th>`).join('')}</tr></thead><tbody><tr class="lop"><th scope="row">Học đến đâu</th>${KN.map((k) => `<td>${LOP[tuan]?.[k] || TR}</td>`).join('')}</tr>${HV.map((t) => `<tr><th scope="row">${t}</th>${KN.map((k) => `<td>${gom(kho(tuan, k), t, 1).join('<br>') || TR}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

  /* ---- ô của một HV ---- */
  const oD = (b, i, t) => { const v = b.o[t]; return b.kieu === 'khong' ? `<input type="checkbox" data-lam="${i}" ${v ? 'checked' : ''} aria-label="${t} đã làm ${esc(b.ten)}">` : `<input data-d="${i}" inputmode="decimal" value="${esc(v)}" aria-label="${esc(b.ten)}, ${t}"><button type="button" class="btd-x" data-bo="${i}" tabindex="-1" title="Không làm bài" aria-label="${t} không làm ${esc(b.ten)}">–</button>`; };
  const oR = (t, s) => `${(kho().rieng[t] || []).map((r, i) => (s ? `<button type="button" class="btd-vien" data-rieng="${i}"><span>${esc(r.ten)}</span><b>${kq(r, r.d)}</b></button>` : `<span class="btd-vien"><span>${esc(r.ten)}</span><b>${kq(r, r.d)}</b></span>`)).join('')}${s ? `<button type="button" class="btd-cong" data-themr aria-label="Thêm bài riêng cho ${t}">+</button>` : ''}`;
  const hoanO = (ma) => (hoan[ma] ? '<span class="text-kq-vuot" role="img" aria-label="Đã lưu">✓</span><button type="button" class="link-nho" data-hoan>Hoàn tác</button>' : '');
  const truoc = () => CHUNG.tuanUi.them(tuan, -1);
  const dongHv = (t, s) => { const K = kho(), t0 = truoc(), cu = t0 ? gom(kho(t0), t).join(' · ') : ''; return s ? `<tr data-dong="${t}" class="${tich.has(t) ? 'tich' : ''}"><td class="o"><input type="checkbox" data-chon aria-label="Chọn ${t}" ${tich.has(t) ? 'checked' : ''}></td><th scope="row">${t}</th>${K.bai.map((b, i) => `<td class="so">${oD(b, i, t)}</td>`).join('')}<td class="rg"><div>${oR(t, 1)}</div></td><td class="nx"><div><textarea rows="1" data-nx aria-label="Nhận xét ${t}">${esc(K.nx[t])}</textarea><span class="hs" aria-live="polite">${hoanO(t)}</span></div>${cu ? `<p class="btd-cu"><b>${t0}</b> ${cu}</p>` : ''}</td></tr>`
    : `<tr><th scope="row">${t}</th>${K.bai.map((b) => `<td class="so doc">${b.o[t] === true ? '✓' : b.o[t] ? `<b>${b.o[t]}</b>` : ''}</td>`).join('')}<td class="rg"><div>${oR(t)}</div></td><td class="nx doc">${esc(K.nx[t])}</td></tr>`; };
  /* hàng ghi chung: cả lớp, hoặc nhóm HV đang tích */
  const dongChung = () => { const K = kho(), n = tich.size; return `<tr class="lop ${n ? 'nhom' : ''}" data-dong=""><td class="o"></td><th scope="row">${n ? `${n} HV<button type="button" class="link-nho" data-bochon>Bỏ chọn</button>` : 'Cả lớp'}</th>${K.bai.map((b, i) => `<td class="so">${b.kieu === 'khong' ? `<input type="checkbox" data-lam="${i}" aria-label="Ghi chung ${esc(b.ten)}">` : `<label class="btd-chung"><input data-d="${i}" inputmode="decimal" ${b.kieu === 'band' ? 'placeholder="Band"' : ''} aria-label="Ghi chung ${esc(b.ten)}">${b.kieu === 'diem' ? `<i>${donVi(b)}</i>` : ''}</label>`}<span class="btd-bao" aria-live="polite" data-bao></span></td>`).join('')}<td class="rg"><div>${n ? '<button type="button" class="btd-cong" data-them aria-label="Thêm bài cho HV đã chọn">+</button>' : ''}</div></td><td class="nx"><div><textarea rows="1" data-nx placeholder="Nhận xét chung" aria-label="Nhận xét chung"></textarea><span class="btd-bao" aria-live="polite" data-bao></span></div></td></tr>`; };
  const veMot = () => {
    const s = sua(kn), K = kho(), coR = Object.values(K.rieng).some((r) => r.length), phan = [20, ...K.bai.map(() => 14), coR ? 24 : 18, 36], tong = phan.reduce((a, b) => a + b, 0) /* tỉ lệ: tên · mỗi bài · bài riêng · nhận xét */, hoc = LOP[tuan]?.[kn] || '';
    return `<div class="btd-tren"><label class="btd-hoc"><b>Học đến đâu</b>${s ? `<textarea rows="1" data-hoc placeholder="Ghi cho cả lớp">${hoc}</textarea><span class="btd-bao" aria-live="polite" data-baohoc></span>` : `<span>${hoc || TR}</span>`}</label>${s ? '<button type="button" class="btn btd-them" data-them aria-haspopup="dialog">+ Bài</button>' : ''}</div>
    <div class="btd-cuon"><table class="btd-g" style="min-width:${44 + 170 + K.bai.length * 104 + 170 + 270}px"><colgroup>${s ? '<col style="width:4%">' : ''}${phan.map((c) => `<col style="width:${((c / tong) * (s ? 96 : 100)).toFixed(2)}%">`).join('')}</colgroup><thead><tr>${s ? '<td></td>' : ''}<th scope="col">Học viên</th>${K.bai.map((b, i) => { const c = `<span>${esc(b.ten)}</span><i>${donVi(b)}</i>`; return `<th scope="col" class="so">${s ? `<button type="button" data-suabai="${i}" aria-haspopup="dialog" title="${esc(b.ten)}">${c}</button>` : `<div title="${esc(b.ten)}">${c}</div>`}</th>`; }).join('')}<th scope="col" class="rg">Bài riêng</th><th scope="col" class="nx">Nhận xét</th></tr></thead><tbody>${s ? dongChung() : ''}${HV.map((t) => dongHv(t, s)).join('')}</tbody></table></div>`;
  };
  const ve = () => { hoan = {}; o.className = 'btd-khung'; o.innerHTML = `<div class="btd-dau">${CHUNG.tuanUi.thanh(tuan)}</div>${veThe()}${kn ? veMot() : veMoi()}`; };
  const dong = (t) => $$('tr[data-dong]', o).find((r) => r.dataset.dong === t), demLai = () => { const e = $(`[data-so="${kn}"]`, o); if (e) e.textContent = `${daGhi(kn)}/${HV.length}`; };

  /* ---- lưu, hoàn tác từng dòng: chỉ sửa đúng ô, không vẽ lại lưới nên con trỏ và cú bấm kế không bị trượt ---- */
  const anh = (t) => { const K = kho(); return { d: K.bai.map((b) => [b, b.o[t]]), r: structuredClone(K.rieng[t] || []), nx: K.nx[t] || '' }; };
  const tra = (t, a) => { const K = kho(); a.d.forEach(([b, v]) => { v ? (b.o[t] = v) : delete b.o[t]; }); K.rieng[t] = a.r; a.nx ? (K.nx[t] = a.nx) : delete K.nx[t]; };
  const capNhat = (t, rieng) => { const r = dong(t), K = kho(); if (!r) return; K.bai.forEach((b, i) => { const c = r.cells[2 + i], v = b.o[t] || '', x = $('input', c); c.classList.remove('loi'); x.type === 'checkbox' ? (x.checked = !!v) : (x.value = v); }); $('[data-nx]', r).value = K.nx[t] || ''; if (rieng) $('.rg > div', r).innerHTML = oR(t, 1); };
  const xoaBao = () => $$('[data-bao]', o).forEach((e) => (e.innerHTML = ''));
  const daLuu = (t, f) => { xoaBao(); hoan[t] = f; $('.hs', dong(t)).innerHTML = hoanO(t); A.sauBam(() => { if (hoan[t] === f) Object.keys(hoan).forEach((x) => { if (x !== t) { delete hoan[x]; const c = dong(x); if (c) $('.hs', c).innerHTML = ''; } }); }); demLai(); };
  const ghi = (t, f, rieng) => { const cu = anh(t); f(kho()); daLuu(t, () => { tra(t, cu); capNhat(t, 1); }); if (rieng) capNhat(t, 1); };
  /* ghi chung: điền ô còn trống. Đã tích HV mà gõ điểm thì ghi cho đúng các HV đó, kể cả HV đã có điểm (Hoàn tác trả lại hết) ; Cả lớp, và nhận xét, thì hỏi bằng nút Ghi đè */
  const ghiChung = (x, co, dung, dien, de, truocDo = []) => { const ai = tich.size ? [...tich] : HV, ds = ai.filter((t) => !dung(t) && (de || !co(t))), con = ai.filter((t) => co(t) && !dung(t) && !ds.includes(t)).length, cu = [...truocDo, ...ds.filter((t) => !truocDo.some((y) => y[0] === t)).map((t) => [t, anh(t)])], b = $('[data-bao]', x.closest('td'));
    ds.forEach((t) => { dien(t); capNhat(t); }); demLai(); ghiDe = () => ghiChung(x, co, dung, dien, 1, cu); hoanChung = () => { cu.forEach(([t, a]) => { tra(t, a); capNhat(t); }); xoaBao(); if (x.type !== 'checkbox') x.value = ''; demLai(); };
    A.sauBam(() => { xoaBao(); hoan = {}; $$('tr[data-dong]:not(.lop) .hs', o).forEach((c) => (c.innerHTML = '')); b.innerHTML = `${cu.length ? `<span><i class="text-kq-vuot">✓</i> ${cu.length} HV</span><button type="button" class="link-nho" data-hoanchung>Hoàn tác</button>` : con ? `<span>${con} HV đã có</span>` : '<span><i class="text-kq-vuot">✓</i> Đã đủ</span>'}${con ? `<button type="button" class="btn btn-sm" data-ghide>Ghi đè ${con} HV</button>` : ''}`; }); };

  /* ---- hộp bài: thêm hoặc sửa. Rời hộp là lưu, Esc là bỏ. ai: '' = bài chung, [HV…] = bài riêng ---- */
  const hopBai = (neo, { b, ai, xong, xoa }) => {
    const s = { ten: '', kieu: 'diem', thang: 10, d: '', ...b }, mot = ai.length === 1, h = hopNho(neo, { nhan: b ? 'Sửa bài' : 'Thêm bài', rong: 340, than: '<div class="btd-hop"></div>' }), g = $('.btd-hop', h); let bo = 0;
    const veHop = () => { g.innerHTML = `<b class="btd-hop-ten">${b ? 'Sửa bài' : 'Thêm bài'} · ${!ai ? 'cả lớp' : mot ? ai[0] : `${ai.length} HV`}</b><input class="field" data-ten value="${esc(s.ten)}" placeholder="Tên bài" aria-label="Tên bài"><div class="btd-hang">${doan('Cách chấm', KIEU.map((x) => x[1]), KIEU.findIndex((x) => x[0] === s.kieu), 'kieu')}${s.kieu === 'diem' ? `<label class="btd-thang">/ <input class="field" inputmode="numeric" data-thang value="${s.thang || 10}" aria-label="Thang điểm"></label>` : ''}</div>${mot && s.kieu !== 'khong' ? `<label class="btd-thang">${s.kieu === 'band' ? 'Band' : 'Điểm'} <input class="field" inputmode="decimal" data-diem value="${esc(s.d === true ? '' : s.d)}"></label>` : ''}<p class="btd-loi" role="alert" hidden></p><div class="btd-chan">${b ? '<button type="button" class="btn" data-xoa>Xoá bài</button>' : ''}<button type="button" class="btn ${b ? '' : 'btn-primary'}" data-ok>${b ? 'Xong' : 'Thêm'}</button></div>`; };
    const giu = () => { s.ten = $('[data-ten]', g).value.trim(); const t = $('[data-thang]', g), d = $('[data-diem]', g); if (t) s.thang = +t.value; if (d) s.d = d.value.trim(); };
    const loi = () => { giu(); return !s.ten ? 'Ghi tên bài' : s.kieu === 'diem' && !(s.thang > 0 && s.thang <= 100) ? 'Thang từ 1 đến 100' : mot && s.kieu !== 'khong' && loiDiem(s, chuan(s, s.d === true ? '' : s.d)) ? `Điểm ${loiDiem(s, chuan(s, s.d))}` : ''; };
    const dongGoc = h.dong; h.dong = (ngoai = 1) => { if (!h.isConnected) return; const l = loi(); dongGoc(); if (!bo && !l) xong({ ten: s.ten, kieu: s.kieu, thang: s.thang, d: s.kieu === 'khong' ? true : chuan(s, s.d === true ? '' : s.d || '') }, ngoai); };
    veHop(); $('[data-ten]', g).focus();
    const nop = () => { const l = loi(), e = $('.btd-loi', g); if (l) { e.hidden = false; e.textContent = l; return; } h.dong(0); };
    h.addEventListener('keydown', (e) => { if (e.key === 'Escape') bo = 1; if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); nop(); } });
    g.addEventListener('click', (e) => { const t = (x) => e.target.closest(`button[data-${x}]`); if (t('kieu')) { giu(); s.kieu = KIEU[+t('kieu').dataset.kieu][0]; veHop(); return ((s.ten && $('[data-diem]', g)) || $(s.ten ? '[data-ok]' : '[data-ten]', g)).focus(); } if (t('xoa')) { bo = 1; h.dong(); return xoa(); } if (t('ok')) nop(); });
  };
  const themBai = (neo) => {
    const nhom = tich.size ? [...tich] : '';
    hopBai(neo, { ai: nhom, xong: (x, ngoai) => A.sauBam(() => { const K = kho();
      if (nhom) { const cu = nhom.map((t) => [t, anh(t)]); nhom.forEach((t) => (K.rieng[t] ||= []).push({ ...x })); ve(); bao(`✓ Đã thêm ${esc(x.ten)} · ${nhom.length} HV`, () => { cu.forEach(([t, a]) => tra(t, a)); ve(); }); return ngoai ? null : $$('tr.tich .btd-vien', o)[0]?.focus(); }
      const b = { ten: x.ten, kieu: x.kieu, thang: x.thang, o: {} }; K.bai.push(b); ve(); bao(`✓ Đã thêm ${esc(b.ten)}`, () => { K.bai = K.bai.filter((y) => y !== b); ve(); }); if (!ngoai) $$('tr.lop .so input', o).at(-1)?.focus(); }) });
  };
  const suaBai = (neo, i) => { const K = kho(), b = K.bai[i], cu = { ...b, o: { ...b.o } }, lui = () => { Object.assign(b, cu); if (!K.bai.includes(b)) K.bai.splice(i, 0, b); ve(); };
    hopBai(neo, { b, ai: '', xoa: () => { K.bai.splice(i, 1); ve(); bao(`✓ Đã xoá ${esc(b.ten)}`, lui); }, xong: (x) => { if (x.ten === b.ten && x.kieu === b.kieu && x.thang === b.thang) return; const doiKieu = x.kieu !== b.kieu, qua = doiKieu ? 0 : Object.values(b.o).filter((v) => v !== true && loiDiem(x, v)).length; if (qua) return bao(`${qua} HV có điểm cao hơn thang mới`); A.sauBam(() => { Object.assign(b, { ten: x.ten, kieu: x.kieu, thang: x.thang }, doiKieu ? { o: Object.fromEntries(Object.entries(b.o).filter(([, v]) => v === '–')) } : {}); ve(); bao('✓ Đã lưu bài', lui); }); } }); };
  const riengHv = (neo, t, i) => { const r = i == null ? null : kho().rieng[t][i], veO = (ngoai) => { if (!ngoai) $('[data-themr]', dong(t))?.focus(); };
    hopBai(neo, { b: r, ai: [t], xoa: () => { ghi(t, (K) => K.rieng[t].splice(i, 1), 1); veO(); }, xong: (x, ngoai) => { if (r && x.ten === r.ten && x.kieu === r.kieu && x.d === r.d && (x.kieu !== 'diem' || x.thang === r.thang)) return veO(ngoai); A.sauBam(() => { ghi(t, (K) => { const ds = (K.rieng[t] ||= []); r ? (ds[i] = x) : ds.push(x); }, 1); veO(ngoai); }); } }); };

  /* tuần trước chỉ hiện ở dòng đang đứng */
  o.addEventListener('focusin', (e) => { if ('d' in e.target.dataset) e.target.select(); /* vào ô điểm là chọn cả số ngay, gõ là thay */ const r = e.target.closest('tr[data-dong]'); if (r) A.sauBam(() => { if (!r.contains(document.activeElement)) return; $$('tr.dang', o).forEach((x) => x !== r && x.classList.remove('dang')); r.classList.add('dang'); }); });
  o.addEventListener('input', (e) => { delete e.target.dataset.xong; });
  const roiO = (x) => {
    const r = x.closest('tr[data-dong]'), t = r?.dataset.dong, K = kn && kho();
    if ('hoc' in x.dataset) { const w = tuan, k = kn, cu = LOP[w]?.[k] || '', moi = esc(x.value.trim()); if (moi === cu) return; (LOP[w] ||= {})[k] = moi; const b = $('[data-baohoc]', o); b.innerHTML = '<span class="text-kq-vuot">✓</span> Đã lưu <button type="button" class="link-nho" data-hoanhoc>Hoàn tác</button>'; hoanHoc = () => { LOP[w][k] = cu; const d = document.createElement('i'); d.innerHTML = cu; x.value = d.textContent; b.innerHTML = ''; }; return; }
    if (!r || x.type === 'checkbox') return;
    if ('d' in x.dataset) { const b = K.bai[+x.dataset.d], v = x.value.trim(), m = chuan(b, v), l = loiDiem(b, m), c = x.closest('td'); c.classList.toggle('loi', !!l); c.dataset.loi = l; if (l) return;
      if (!t) { x.value = m; if (!m || x.dataset.xong === m) return; x.dataset.xong = m; return ghiChung(x, (y) => b.o[y], (y) => b.o[y] === m, (y) => { b.o[y] = m; }, tich.size > 0); }
      x.value = m; if (m === (b.o[t] || '')) return; ghi(t, () => { m ? (b.o[t] = m) : delete b.o[t]; }); return; }
    if ('nx' in x.dataset) { const v = x.value.trim(); if (!t) { if (!v || x.dataset.xong === v) return; x.dataset.xong = v; return ghiChung(x, (y) => K.nx[y], (y) => K.nx[y] === v, (y) => { K.nx[y] = v; }); } if (v !== (K.nx[t] || '')) ghi(t, () => { v ? (K.nx[t] = v) : delete K.nx[t]; }); }
  };
  o.addEventListener('focusout', (e) => roiO(e.target));
  o.addEventListener('change', (e) => { const x = e.target, t = x.closest('tr[data-dong]')?.dataset.dong; 
    if ('chon' in x.dataset) { x.checked ? tich.add(t) : tich.delete(t); dong(t).classList.toggle('tich', x.checked); $('tr.lop', o).outerHTML = dongChung(); return; }
    if ('lam' in x.dataset) { const b = kho().bai[+x.dataset.lam]; if (!t) { x.checked = false; return ghiChung(x, (y) => b.o[y], (y) => b.o[y] === true, (y) => { b.o[y] = true; }); } ghi(t, () => { x.checked ? (b.o[t] = true) : delete b.o[t]; }); } });
  const doiTuan = (w, sel = '[data-chon-tuan]') => { tuan = w; tich = new Set(); ve(); $(sel, o)?.focus(); };
  /* ô điểm chỉ nhận số, dấu phẩy, chấm, gạch */
  o.addEventListener('beforeinput', (e) => { if ('d' in e.target.dataset && e.data && /[^\d.,/–-]/.test(e.data)) e.preventDefault(); });
  /* Enter, ↑ ↓: HV kế, cùng cột ; ← →: bài bên cạnh ; Esc: trả số cũ ; số sai thì đứng lại ô đó. Nhận xét: Shift + Enter xuống dòng */
  o.addEventListener('keydown', (e) => { const x = e.target, diem = 'd' in x.dataset, r = x.closest('tr[data-dong]'), t = r?.dataset.dong;
    if (!r && e.key === 'Enter' && 'hoc' in x.dataset && !e.shiftKey) { e.preventDefault(); return x.blur(); }
    if (!r || !x.matches('input,textarea') || e.shiftKey || e.isComposing) return;
    if (e.key === 'Escape' && diem) { x.value = t ? kho().bai[+x.dataset.d].o[t] || '' : ''; x.closest('td').classList.remove('loi'); return x.select(); }
    if (e.key === 'Enter' && !t) { e.preventDefault(); roiO(x); return x.select(); } /* ô Cả lớp: Enter ghi xong vẫn đứng đó để thấy kết quả */
    const doc = { Enter: 1, ArrowDown: 1, ArrowUp: -1 }[e.key], ngang = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!(doc && (diem || e.key === 'Enter')) && !(ngang && diem)) return;
    if (ngang) { const het = x.selectionStart === 0 && x.selectionEnd === x.value.length; if (!het) return; const ke = $(`[data-d="${+x.dataset.d + ngang}"]`, r); if (ke) { e.preventDefault(); ke.focus(); } return; }
    e.preventDefault(); if (diem) { const b = kho().bai[+x.dataset.d]; if (loiDiem(b, chuan(b, x.value.trim()))) { x.blur(); return x.focus(); } }
    const i = x.closest('td').cellIndex, buoc = (y) => (doc > 0 ? y.nextElementSibling : y.previousElementSibling); let k = buoc(r); while (k && !$('input,textarea', k.cells[i])) k = buoc(k); const ke = k && $('input,textarea', k.cells[i]); ke ? ke.focus() : x.blur(); });
  /* bấm vào ô nào cũng chọn cả số ngay lúc nhấn: gõ nhanh tới đâu cũng không mất chữ đầu */
  o.addEventListener('mousedown', (e) => { const x = e.target; const n = x.closest('.btd-chung')?.firstElementChild || x; if ('d' in n.dataset) { e.preventDefault(); n.focus(); n.select(); } });
  o.addEventListener('click', (e) => { const t = (x) => e.target.closest(`button[data-${x}]`), hv = e.target.closest('tr[data-dong]')?.dataset.dong;
    if (t('hoan')) { const f = hoan[hv]; delete hoan[hv]; f?.(); $('.hs', dong(hv)).innerHTML = ''; return demLai(); } if (t('hoanchung')) return hoanChung(); if (t('ghide')) return ghiDe();
    if (t('chon-tuan')) { const b = t('chon-tuan'), h = $('.k-hop'); if (!h?.tuan) return CHUNG.tuanUi.lich(b, tuan, doiTuan); h.dong(); return b.setAttribute('aria-expanded', 'false'); } if (t('di')) return doiTuan(CHUNG.tuanUi.them(tuan, +t('di').dataset.di), `[data-di="${t('di').dataset.di}"]`); if (t('nay')) return doiTuan(DL.tuan); if (t('hoanhoc')) return hoanHoc();
    if (t('the')) { kn = t('the').dataset.the; tich = new Set(); ve(); return $(`[data-the="${kn}"]`, o).focus(); }
    if (t('them')) return themBai(t('them')); if (t('suabai')) return suaBai(t('suabai'), +t('suabai').dataset.suabai); if (t('themr')) return riengHv(t('themr'), hv); if (t('rieng')) return riengHv(t('rieng'), hv, +t('rieng').dataset.rieng);
    if (t('bo')) { const b = kho().bai[+t('bo').dataset.bo]; ghi(hv, () => { b.o[hv] = '–'; }); return capNhat(hv); }
    if (t('bochon')) { tich = new Set(); $$('tr.tich', o).forEach((r) => { r.classList.remove('tich'); $('[data-chon]', r).checked = false; }); $('tr.lop', o).outerHTML = dongChung(); } });
  ve();
};
