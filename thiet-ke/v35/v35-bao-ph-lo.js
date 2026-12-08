/* v35 · PANEL TRAO ĐỔI VỚI PH THEO LÔ (N171 — chủ SP 08/12: "vừa xấu vừa không rõ ràng công việc là gì").
   Một lô = nhiều việc TVV (mỗi HV một việc) cùng lớp × nguồn × đợt. Panel nói VIỆC ở tiêu đề; Phụ trách / Hạn / Theo dõi MỘT lần cho lô (đổi = mọi HV chưa xong).
   Mỗi HV một dòng gọn: dấu trạng thái (trống / nháp / ✓) · tên · kết quả ngắn · ˅. Mở dòng = tóm tắt đọc (kết quả · nhận xét GV · phương án; nhận xét có nút Dịch — N171 ⑧)
   + ô "Kết quả trao đổi với PH" của RIÊNG HV đó (rời ô = lưu, không Huỷ) + Xong. Xong → dòng gập, HV chưa xong kế tiếp tự mở.
   Không khung việc lồng trong dòng, không ⓘ, không "Máy điền sẵn" lặp mô tả. Tuyến · Nhật ký của từng HV = link mở việc của HV đó. */

Object.assign(MAC_DINH, { loMo: undefined, loNhap: {}, loXong: [], loTt: null, loXem: false, loToast: null, loDich: [], loLe: null });
Object.assign(S, { loMo: undefined, loNhap: {}, loXong: [], loTt: null, loXem: false, loToast: null, loDich: [], loLe: null });

/* ---------- dữ liệu: lô Progress MB BE 03 (3 HV) · lô Chuyển lớp MB FOU 23 → MB BE 05 (5 HV) ---------- */
const b5 = VIEC.find((x) => x.id === 'b5');
Object.assign(b5, { hv: ['Hoàng Bảo Ngọc', 'Dương Minh Quân', 'Tô Gia Hân'], ct: 'Kết quả Progress' });
const b6 = VIEC.find((x) => x.id === 'b6');
/* N171 (chủ SP 08/12 tối): mô tả theo khung SOS — câu đầu + mục có nhãn đậm, mỗi mục một dòng / gạch đầu dòng (không nối " · "). Lớp thường: điểm theo % môn. */
const NX_L = 'Student often misses key details in Part 3 when speakers paraphrase; needs to predict answers before listening and check spelling of names and numbers.';
const NX_W = 'Task 2 essays lack a clear position and topic sentences; ideas are listed rather than developed with examples, and paragraphs often end without linking back to the question. Practise five-minute planning, write one body paragraph a day and self-check with the band descriptors before submitting.';
/* N171 ⑧: bản dịch tự động (demo) — web dùng ChuDich, nguồn assessment_scores + kyNang; chữ gốc không đổi */
const DICH = {
  [NX_L]: 'Em thường sót ý chính ở Part 3 khi người nói diễn đạt lại; cần đoán trước đáp án trước khi nghe và kiểm tra chính tả tên riêng, con số.',
  [NX_W]: 'Bài Task 2 thiếu quan điểm rõ và câu chủ đề; ý chỉ liệt kê, chưa phát triển bằng ví dụ, cuối đoạn thường không quay lại câu hỏi. Luyện lập dàn ý 5 phút, mỗi ngày viết một đoạn thân bài và tự soát theo band descriptors trước khi nộp.',
  'Runs out of time on Passage 3; spends too long on True / False / Not Given. Skim first, set 20 minutes per passage.': 'Hết giờ ở Passage 3; mất quá nhiều thời gian cho dạng True / False / Not Given. Đọc lướt trước, đặt 20 phút mỗi bài.',
  'Answers are short and memorised.': 'Câu trả lời ngắn và học thuộc.',
  'Frequent grammar errors in complex sentences.': 'Hay sai ngữ pháp ở câu phức.',
};
const LO = {
  b5: {
    tieu: 'Gọi PH báo kết quả Progress', phu: 'Progress W4 NOV · HV chưa đạt kỳ vọng', nguon: 'Kết quả Progress', dot: 'Progress · W4&nbsp;NOV', moc: 65,
    hv: {
      'Hoàng Bảo Ngọc': { tong: 58, kn: [['Listening', 45], ['Writing', 52]], dat: ['Reading', 'Speaking'],
        nx: [['Listening', NX_L], ['Writing', NX_W]], pa: ['Case Listening, PA “Luyện Part 3 dự đoán đáp án”', 'đang chạy 2/4 buổi'], kho: ['Listening: nghe sót ý khi người nói paraphrase (Part 3)', 'Writing: Task 2 thiếu luận điểm rõ, ý chưa phát triển'], luuY: 'Có nguy cơ — nếu Final W3 JAN dưới 50 %, gợi ý học lại BE' },
      'Dương Minh Quân': { tong: 61, kn: [['Reading', 50]], dat: ['Listening', 'Writing', 'Speaking'],
        nx: [['Reading', 'Runs out of time on Passage 3; spends too long on True / False / Not Given. Skim first, set 20 minutes per passage.']], pa: ['GVBM đề xuất bổ trợ Reading 2 buổi', 'chưa có Case'], kho: [], luuY: null },
      'Tô Gia Hân': { tong: 47, kn: [['Listening', 48], ['Reading', 44], ['Writing', 46], ['Speaking', 50]], dat: [],
        nx: [['Speaking', 'Answers are short and memorised.'], ['Writing', 'Frequent grammar errors in complex sentences.']], pa: ['Case Speaking, PA “Nói 2 phút có dàn ý”', 'đang chạy'], kho: ['Speaking: trả lời ngắn, học thuộc', 'Writing: sai ngữ pháp ở câu phức'], luuY: 'Có nguy cơ — nếu Final W3 JAN dưới 50 %, gợi ý học lại BE' },
    },
    goiY: 'PH nói gì, hẹn gì, cần trung tâm làm gì',
  },
  b6: {
    tieu: 'Báo PH chuyển lớp · MB FOU 23 → MB BE 05', phu: 'Vào W2 DEC (thứ Hai 07/12/2026) · Final đạt', nguon: 'Chuyển lớp',
    hv: Object.fromEntries(b6.hv.map((h, i) => [h, {
      ngan: null, tuan: h === 'Trần Hải Đăng' ? 'W3 DEC' : null,
      fin: [82, 78, 85, 80, 76][i], vao: h === 'Trần Hải Đăng' ? ['W3&nbsp;DEC', 'thứ Hai 14/12/2026', 'bận thi học kỳ ở trường'] : ['W2&nbsp;DEC', 'thứ Hai 07/12/2026']
    }])),
    goiY: 'PH đã nắm lịch lớp mới chưa, hỏi gì',
  },
};
const KQ_XONG = { 'Hoàng Bảo Ngọc': 'Đã gọi mẹ (chị Thu Hà). PH nắm Listening + Writing chưa đạt, đồng ý cho em học bù thứ Bảy 05/12.', 'Dương Minh Quân': 'Bố nắm kết quả Reading. Hẹn trao đổi lại sau buổi bổ trợ thứ 2.', 'Tô Gia Hân': 'Mẹ lo vì chưa đạt cả 4 kỹ năng, xin gặp GVCN. Đã hẹn meeting thứ Năm 03/12 18:00.', 'Phan Thảo Nhi': 'Bố đã nắm lịch MB BE 05, đồng ý.' };

const loCua = (v) => LO[v.id];
const moCua = (v) => (S.loMo !== undefined ? S.loMo : mang(v).find((h) => !S.loXong.includes(h)) ?? null);
const xongLuc = '30/11';

/* dấu trạng thái HV (chủ SP 30/11: dấu nhìn, không chữ) */
const dauLo = (h) => (S.loXong.includes(h) ? dauXong('Đã báo PH') : S.loNhap[h] ? dauNhap() : '<i class="lo-trong" role="img" aria-label="Chưa báo"></i>');
const knChip = (ds) => ds.map((k) => `<span class="lo-kn" title="chưa đạt">${k}</span>`).join('');

function dongLo(v, h) {
  const d = loCua(v).hv[h]; const mo = moCua(v) === h; const xong = S.loXong.includes(h);
  const ngan = xong ? `<span class="lo-ngan">${dauLoChu(h)}</span>`
    : d.tong != null ? `<span class="lo-ngan"><span class="so">${d.dat.length}/4<span class="dim"> môn đạt</span></span>${knChip(d.kn.map((k) => k[0][0]))}</span>`
      : `<span class="lo-ngan dim">${d.tuan ? `<b class="lo-khac">vào ${d.tuan}</b>` : 'vào W2 DEC'}</span>`;
  return `<li class="lo-hv ${mo ? 'mo' : ''} ${xong ? 'xong' : ''}">
    <button type="button" class="lo-dong" data-lo="mo" data-k="${h}" aria-expanded="${mo}">
      <span class="lo-dau">${dauLo(h)}</span><span class="lo-ten" title="${h}">${h}</span>${ngan}<svg class="lo-chev" aria-hidden="true"><use href="#i-chev"/></svg>
    </button>${mo ? thanLo(v, h) : ''}</li>`;
}
const dauLoChu = (h) => `<span class="dim">Đã báo ${xongLuc} ·</span> ${(S.loNhap[h] || KQ_XONG[h] || '').replace(/<[^>]+>/g, '')}`;

function thanLo(v, h, le = false) {
  const L = loCua(v); const d = L.hv[h]; const xong = S.loXong.includes(h);
  /* mô tả theo khung SOS (MO_TA_SOS / moTaSosTuDong): câu đầu + mục nhãn đậm, mỗi mục một dòng; nhận xét dài gập 2 dòng / mục, "Xem thêm" mở hết */
  const muc = (nhan, nd) => `<li><b>${nhan}:</b> ${nd}</li>`;
  const con = (ds) => `<ul>${ds.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  const dai = d.nx && d.nx.some((x) => x[1].length > 110);
  const mota = d.tong != null
    ? `<p><b>${h}</b> chưa đạt kỳ vọng sau <b>${L.dot}</b>.</p><ul>
      ${muc('Thực trạng', `<b>${d.dat.length}/4</b> môn đạt · Không đạt <b>${d.kn.map((k) => k[0][0]).join(' ')}</b> <span class="dim">(${d.kn.map(([k, p]) => `${k} ${p} %`).join(', ')} / cần ${L.moc} %)</span>`)}
      ${d.kho.length ? muc('Kỹ năng gặp khó', con(d.kho)) : ''}
      ${muc('Nhận xét / nguyên nhân của GV', `<ul class="lo-nx-ds ${S.loXem ? 'het' : ''}">${d.nx.map(([k, t]) => { const dich = S.loDich.includes(`${h}|${k}`); return `<li>${`<button type="button" class="link lo-dich" data-lo="dich" data-k="${h}|${k}" aria-label="${dich ? 'Xem bản gốc' : 'Dịch'} · nhận xét ${k}">${dich ? 'Xem bản gốc' : 'Dịch'}</button>`}<span class="lo-nx"><b>${k}:</b> ${dich ? `<span lang="vi" title="Bản dịch tự động">${DICH[t]}</span>` : `<span lang="en">${t}</span>`}</span></li>`; }).join('')}</ul>${dai ? `<button type="button" class="link" data-lo="xem">${S.loXem ? 'Thu gọn' : 'Xem thêm'}</button>` : ''}`)}
      ${muc('Phương án hỗ trợ', `${d.pa[0]} <span class="dim">(${d.pa[1]})</span>`)}
      ${d.luuY ? muc('Lưu ý', d.luuY) : ''}</ul>`
    : `<p><b>${h}</b> đạt Final, chuyển <b>MB FOU 23 → MB BE 05</b>.</p><ul>
      ${muc('Thực trạng', `Final <b>${d.fin} %</b>, đạt`)}
      ${muc('Lớp mới', `<b>MB BE 05</b>`)}
      ${muc('Vào lớp', ` <b class="${d.vao[2] ? 'lo-khac' : ''}">${d.vao[0]}</b> (${d.vao[1]})${d.vao[2] ? ` <span class="dim">— ${d.vao[2]}</span>` : ''}`)}
      ${muc('GVCN lớp mới', 'Trần Ngọc Hà')}</ul>`;
  const tom = `<section class="vp-noi noi-cha lo-mota" aria-label="Mô tả · ${h}"><div class="vp-mt"><h4>Mô tả</h4><span class="ten-cha">${L.nguon} · ${h}</span></div><div class="vp-mt-nd vb-nd">${mota}</div></section>`;
  const chu = S.loNhap[h] ?? (xong ? KQ_XONG[h] : '');
  const tt = S.loTt === 'loi' && (le || moCua(v) === h) ? '<span class="vb-tt loi" role="alert">Chưa lưu được · chữ còn nguyên <button type="button" class="nut nut-ma nut-nho" data-lo="thu">Thử lại</button></span>'
    : S.loTt === 'dang' ? '<span class="vb-tt">Đang lưu…</span>' : S.loTt === 'da' ? '<span class="vb-tt da">✓ Đã lưu 15:40</span>' : chu && !xong ? '<span class="vb-tt nhap">Nháp</span>' : '<span class="vb-tt"></span>';
  const o = RO ? `<div class="vb-nd ${chu ? '' : 'trong'}">${chu || 'TVV chưa ghi'}</div>`
    : `<span class="o lon lo-o ${S.loTt === 'loi' ? 'loi' : ''}"><textarea data-lo-o="${h}" aria-label="Kết quả trao đổi với PH · ${h}" placeholder="${L.goiY}">${chu}</textarea></span>`;
  const chan = RO ? '' : xong
    ? `<div class="lo-chan">${le ? '' : `<a href="#" class="link" data-lo="le" data-k="${h}">Tuyến · Nhật ký ›</a>`}<button type="button" class="nut nut-nho" data-lo="mo-lai" data-k="${h}">Mở lại</button></div>`
    : `<div class="lo-chan">${le ? '' : `<a href="#" class="link" data-lo="le" data-k="${h}">Tuyến · Nhật ký ›</a>`}<button type="button" class="link lo-bo" data-a="toast" data-t="Bỏ việc · chọn lý do (hộp nhỏ như cũ) · ${h}">Bỏ việc…</button>${chu && S.loTt !== 'loi' ? '' : `<span class="lo-chan-ly" id="ly-${h.replace(/ /g, '')}">${S.loTt === 'loi' ? 'Lưu được rồi mới Xong' : 'Ghi kết quả rồi bấm Xong'}</span>`}<button type="button" class="nut nut-chinh" data-lo="xong" data-k="${h}" ${chu && S.loTt !== 'loi' ? '' : `disabled aria-describedby="ly-${h.replace(/ /g, '')}"`}>${ic('check')}Xong · đã báo PH</button></div>`;
  return `<div class="lo-than ${le ? 'le' : ''}">${tom}<div class="vb lo-kq"><div class="vb-dau"><h4>Kết quả trao đổi với PH · ${h}</h4>${tt}</div>${o}${RO || xong ? '' : `<label class="lo-ngay"><span class="lb">Ngày gọi</span>${oNgay('30/11/2026', 'Ngày gọi · ' + h)}</label>`}</div>${chan}</div>`;
}

const pnLo30 = PN['bao-ph-lo'];
PN['bao-ph-lo'] = function (v) {
  const L = loCua(v); if (!L) return pnLo30(v);
  if (S.loLe) { /* ⑪ việc LẺ một HV (PanelBaoPhTvv): cùng khung, không danh sách em; Tuyến + Nhật ký của em do khung chung vẽ */
    const h = S.loLe; const x = S.loXong.includes(h);
    const vao = L.hv[h].vao; /* dòng phụ theo tuần vào của RIÊNG em */
    return { tieu: `${L.tieu} · ${h}`, ct: vao ? `Vào ${vao[0]} (${vao[1]}) · Final đạt` : L.phu, than: thanLo(v, h, true), nut: x ? 'Việc tiếp ›' : '', luu: `<span class="luu">${x ? '<span class="da">✓ Đã báo PH</span>' : ''}</span>`, menu: [['Sửa nội dung', 'toast', 'Sửa nội dung'], ['Lịch sử', 'toast', 'Mở Nhật ký']] };
  }
  const ds = mang(v); const xong = ds.filter((h) => S.loXong.includes(h)).length;
  const het = xong === ds.length;
  return {
    tieu: `${L.tieu} · ${ds.length} HV`, ct: L.phu,
    than: `<ul class="lo-ds" aria-label="Học viên trong lô">${ds.map((h) => dongLo(v, h)).join('')}</ul>`,
    nut: het ? 'Việc tiếp ›' : '', luu: `<span class="luu">${het ? '<span class="da">✓ Đã báo cả lô</span>' : `<span>Còn <b>${ds.length - xong}</b> HV chưa báo</span>`}</span>`,
    menu: [['Sửa nội dung', 'toast', 'Sửa nội dung'], ['Lịch sử', 'toast', 'Mở Nhật ký']],
  };
};

/* khung chung: lô không có nút Hoàn thành chung — thay bằng tiến độ "n/N đã báo" (Hoàn thành từng HV ở nút Xong) */
const khungPanelLo = khungPanel;
khungPanel = function () {
  const v = VIEC.find((x) => x.id === S.viec); let h = khungPanelLo();
  if (!v || !loCua(v) || S.tao || S.td) return h;
  const ds = S.loLe ? [S.loLe] : mang(v); const n = ds.filter((x) => S.loXong.includes(x)).length;
  const o = S.loLe ? `<span class="cum cum-ht"><span class="lb">Trạng thái</span><span class="gt lo-tien ${n ? 'du' : ''}">${n ? `${ic('check')}<b>Đã báo PH</b>` : '<i class="lo-trong" aria-hidden="true"></i>Chưa báo'}</span></span>` : `<span class="cum cum-ht"><span class="lb">Đã báo</span><span class="gt lo-tien ${n === ds.length ? 'du' : ''}">${n === ds.length ? ic('check') : ''}<b>${n}/${ds.length}</b>&nbsp;đã báo</span></span>`;
  h = h.replace(/<span class="cum cum-ht"><span class="lb">Trạng thái<\/span><span class="gt">[\s\S]*?<\/button>(<span class="ht-con">[^<]*<\/span>)?<\/span><\/span>/, o)
    .replace(/<span class="cum cum-ht"><span class="lb">Trạng thái<\/span><span class="gt"><span class="nut-ht tinh">[\s\S]*?<\/span><\/span><\/span>/, o);
  /* tuyến + "+ Việc con" của từng em mở qua link "Tuyến · Nhật ký ›" — không chèn khối Tuyến chung cho lô (v34 N137) */
  const t = document.createElement('template'); t.innerHTML = h;
  if (!S.loLe) t.content.querySelectorAll('section.tn, .hang-con34').forEach((x) => x.remove());
  const q = t.content.querySelector('.pn-dau .quay'); /* việc lẻ mở từ lô: Quay lại = về lô, đúng em đang mở */
  if (S.loLe && q) { q.removeAttribute('data-a'); q.dataset.lo = 've-lo'; q.setAttribute('aria-label', 'Về lô'); }
  const k = t.content.querySelector('.kgv'); /* chỉ xem (RO) không có ô Trạng thái — vẫn cho thấy tiến độ lô */
  if (k && !k.querySelector('.cum-ht')) { k.classList.add('co-ht'); k.insertAdjacentHTML('afterbegin', o); }
  const ph = t.content.querySelector('.pn-chan .phai'); /* đủ cả lô → "Việc tiếp ›" (khung v30 ẩn nút chân cho việc có Hoàn thành) */
  if (n === ds.length && !RO && ph && !ph.querySelector('[data-a="viec-tiep"]')) ph.insertAdjacentHTML('beforeend', '<button type="button" class="nut nut-chinh" data-a="viec-tiep">Việc tiếp ›</button>');
  return t.innerHTML;
};

/* dòng lô ở danh sách đọc cùng trạng thái (một nguồn) */
const veLo = ve;
ve = function () {
  if (S.loToast && !HT) { const h = S.loToast; S.loToast = null; baoToast(`✓ Đã báo PH · ${h}`, 'Hoàn tác', () => day({ loXong: S.loXong.filter((x) => x !== h), loMo: h }, true)); }
  veLo();
};

/* ---------- bấm / gõ ---------- */
const sau = (v, h) => mang(v).find((x) => x !== h && !S.loXong.includes(x)) ?? null;
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-lo]'); if (!b) return;
  e.stopPropagation(); e.preventDefault();
  const v = VIEC.find((x) => x.id === S.viec); const k = b.dataset.k;
  ({
    mo: () => day({ loMo: moCua(v) === k ? null : k, loXem: false, loTt: null }, true),
    xem: () => day({ loXem: !S.loXem }, true),
    dich: () => day({ loDich: S.loDich.includes(k) ? S.loDich.filter((x) => x !== k) : [...S.loDich, k] }, true),
    le: () => day({ loLe: k, loTt: null, loXem: false }, true),
    've-lo': () => day({ loLe: null, loMo: S.loLe, loTt: null }, true),
    thu: () => { day({ loTt: 'dang' }, true); setTimeout(() => day({ loTt: 'da' }, true), 700); },
    xong: () => { day({ loXong: [...S.loXong, k], loMo: S.loLe ? S.loMo : sau(v, k), loTt: null, loXem: false }, true); baoToast(`✓ Đã báo PH · ${k}`, 'Hoàn tác', () => day({ loXong: S.loXong.filter((x) => x !== k), loMo: k }, true)); },
    'mo-lai': () => { day({ loXong: S.loXong.filter((x) => x !== k), loNhap: { ...S.loNhap, [k]: S.loNhap[k] ?? KQ_XONG[k] } }, true); baoToast(`Đã mở lại · ${k}`, 'Hoàn tác', () => day({ loXong: [...S.loXong, k] }, true)); },
  })[b.dataset.lo]();
}, true);
document.addEventListener('input', (e) => {
  const o = e.target.closest('[data-lo-o]'); if (!o) return;
  S.loNhap = { ...S.loNhap, [o.dataset.loO]: o.value };
  const than = o.closest('.lo-than'); const nut = than.querySelector('[data-lo="xong"]'); const ly = than.querySelector('.lo-chan-ly'); const co = !!o.value.trim();
  if (nut && S.loTt !== 'loi') { nut.disabled = !co; if (ly) ly.hidden = co; }
  const tt = than.querySelector('.vb-dau .vb-tt'); if (tt && !tt.classList.contains('loi')) { tt.className = 'vb-tt nhap'; tt.textContent = 'Nháp'; }
}, true);
document.addEventListener('focusout', (e) => {
  const o = e.target.closest && e.target.closest('[data-lo-o]'); if (!o || !o.value.trim()) return;
  if (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-lo="xong"]')) return;
  day({ loTt: 'dang' }, true); setTimeout(() => day({ loTt: 'da' }, true), 700);
}, true);
