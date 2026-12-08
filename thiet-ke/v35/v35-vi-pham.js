/* v35 · PANEL VI PHẠM (N158 · L60 · L61 · L62 · L13 · L14 · L15 · L16) — dựng trên khung v30 + v34.
   Khối vi phạm NỔI ngay dưới tiêu đề, cùng một khối ở việc chính lẫn việc con (như mô tả SOS).
   Xử lý vi phạm = CẢ CỤM chưa xử lý của HV, tích sẵn hết, bỏ tích được; vi phạm bỏ ra → 14 ngày sau NGÀY LƯU lần xử lý tự vào Lịch sử (khôi phục được).
   Vi phạm bắt buộc (luật 3 / được yêu cầu) bỏ ra thì ở lại Chờ xử lý, không vào Lịch sử.
   Không nút "Đã xem"; ghi vi phạm thì GVCN nhận thông báo ở chuông sẵn có (không vẽ mới). Không ⓘ trong panel (L15). */

Object.assign(MAC_DINH, { vpX: false, vpBo: [], vpBac: 0, vpLuu: null, vpTra: null, vpDaTra: [], vpLs: false, vpKp: [], vpTich: [], vpLsx: false, vpDuyet: null, vpTt: null, vpTl: 0 });
Object.assign(S, { vpX: false, vpBo: [], vpBac: 0, vpLuu: null, vpTra: null, vpDaTra: [], vpLs: false, vpKp: [], vpTich: [], vpLsx: false, vpDuyet: null, vpTt: null, vpTl: 0 });
VAI.gvbm = { nguoi: 'khoa', nhan: 'GVBM · ghi VP', pv: ['toi'] };
VAI.gvs = { nguoi: 'hth', nhan: 'GV Speaking', pv: ['toi'] };

/* ---------- dữ liệu: 3 HV lớp MB FT 101 · hôm nay 30/11/2026 ---------- */
const VP = {
  A: [ /* Lê Hoàng Anh · đang WL1 · 3 vi phạm chưa vào lần xử lý nào */
    { id: 'a1', ngay: '2026-11-27', nd: 'Không làm bài tập', mon: 'Speaking', ai: 'hth', mt: 'Không chuẩn bị Part 2, nói 20 giây rồi dừng.' },
    { id: 'a2', ngay: '2026-11-25', nd: 'Đi muộn 20 phút', mon: 'Writing', ai: 'khoa', mt: 'Vào lớp 18:20, không báo trước.', bb: 'Phan Mai (TVV) yêu cầu xử lý' },
    { id: 'a3', ngay: '2026-11-20', nd: 'Nói chuyện riêng', mon: 'Writing', ai: 'khoa', mt: 'Nhắc 2 lần trong giờ.' },
  ],
  B: [ /* Ngô Bảo Châu · đang WL1 · GVCN đề xuất WL3 → Head duyệt */
    { id: 'b1', ngay: '2026-11-28', nd: 'Dùng điện thoại trong giờ', mon: 'Reading', ai: 'vy' },
    { id: 'b2', ngay: '2026-11-26', nd: 'Không làm bài tập', mon: 'Writing', ai: 'khoa' },
    { id: 'b3', ngay: '2026-11-24', nd: 'Đi muộn 15 phút', mon: 'Listening', ai: 'ha' },
  ],
  C: [ /* Phạm Gia Hân · đã xử lý RP2 26/11 · TVV đang trao đổi với PH */
    { id: 'c1', ngay: '2026-11-26', nd: 'Thiếu bài tập Task 1', mon: 'Writing', ai: 'khoa', mt: 'Không nộp Task 1 tuần W4 NOV.' },
    { id: 'c2', ngay: '2026-11-24', nd: 'Đi muộn 25 phút', mon: 'Listening', ai: 'ha' },
    { id: 'c3', ngay: '2026-11-23', nd: 'Không mang tài liệu', mon: 'Reading', ai: 'vy' },
  ],
};
const LS_A = { le: [{ id: 'h1', ngay: '2026-11-04', nd: 'Không mang tài liệu', mon: 'Speaking', ai: 'hth', bo: 'WL1 · 06/11/2026', vao: '2026-11-20' },
    { id: 'h0', ngay: '2026-10-20', nd: 'Đi muộn 10 phút', mon: 'Speaking', ai: 'hth', xem: 'Trần Ngọc Hà · 21/10/2026' }], /* h0: lịch sử cũ trước N158 — giữ dòng "Đã xem · ai" */
  lan: [{ bac: 'WL1', ngay: '2026-11-06', th: '2026-11-07', vp: [['2026-11-02', 'Không làm bài tập · Writing'], ['2026-10-30', 'Đi muộn · Listening']] }] };
const LS_B = { le: [], lan: [{ bac: 'WL1', ngay: '2026-11-10', th: '2026-11-11', vp: [['2026-11-06', 'Dùng điện thoại trong giờ · Reading'], ['2026-11-04', 'Không làm bài tập · Writing'], ['2026-11-03', 'Đi muộn · Listening']] }] };
const HV_VP = { vpA: 'A', vpB: 'B', vpB1: 'B', vpC: 'C', vpC1: 'C', vpC2: 'C', vpC3: 'C' };

/* bỏ việc vi phạm mẫu v30 (y1 · y2 · y6a · b1) — thay bằng tuyến mới theo N158 */
for (let i = VIEC.length - 1; i >= 0; i--) if (['y1', 'y2', 'y6a', 'b1'].includes(VIEC[i].id)) VIEC.splice(i, 1);
VIEC.push(
  { id: 'vpA', ma: 'Y1', n: 'ythuc', m: 'Vi phạm', viecTen: 'Vi phạm', lop: 'MB FT 101', hv: ['Lê Hoàng Anh'], bac: 'WL1', ct: 'GV ghi 3 vi phạm', giu: 'ha', giao: 'khoa', han: '2026-12-02', pn: 'sos-cha', vp: 1 },
  { id: 'vpB', ma: 'Y1', n: 'ythuc', m: 'Vi phạm', viecTen: 'Vi phạm', lop: 'MB FT 101', hv: ['Ngô Bảo Châu'], bac: 'WL1', ct: 'đề xuất WL3 · chờ Head', giu: 'ha', giao: 'vy', han: '2026-12-02', pn: 'sos-cha', vp: 1 },
  { id: 'vpB1', ma: 'D1', n: 'ythuc', m: 'Vi phạm', viecTen: 'Duyệt xử lý', lop: 'MB FT 101', hv: 'Ngô Bảo Châu', ct: 'đề xuất WL3 · 3 vi phạm', giu: 'vy', giao: 'ha', han: '2026-12-02', pn: 'vp-duyet', cha: 'vpB', vp: 1 },
  { id: 'vpC', ma: 'Y1', n: 'ythuc', m: 'Vi phạm', viecTen: 'Vi phạm', lop: 'MB FT 101', hv: ['Phạm Gia Hân'], bac: 'RP2', ct: 'RP2 · 3 vi phạm', giu: 'ha', giao: 'khoa', han: '2026-12-02', pn: 'sos-cha', vp: 1 },
  { id: 'vpC1', ma: 'Y2', n: 'ythuc', m: 'Vi phạm', viecTen: 'Thực hiện xử lý', lop: 'MB FT 101', hv: 'Phạm Gia Hân', bac: 'RP2', ct: 'RP2 · 3 vi phạm', giu: 'ha', giao: 'khoa', han: '2026-12-01', pn: 'da-thuc-hien', cha: 'vpC', vp: 1 },
  { id: 'vpC2', ma: 'B1', n: 'ythuc', m: 'Trao đổi với PH', viecTen: 'Vi phạm', lop: 'MB FT 101', hv: 'Phạm Gia Hân', bac: 'RP2', ct: 'RP2 · 3 vi phạm', giu: 'mai', giao: 'khoa', han: '2026-12-02', pn: 'bao-ph', cha: 'vpC', bph: 1, vp: 1 },
  { id: 'vpC3', ma: 'Y6a', n: 'ythuc', m: 'Vi phạm', viecTen: 'Sửa vi phạm', lop: 'MB FT 101', hv: 'Phạm Gia Hân', ct: 'Mai trả lại 1 vi phạm', giu: 'khoa', giao: 'mai', han: '2026-12-02', pn: 'tra-lai', cha: 'vpC', vp: 1 },
);

/* ---------- quyền (theo máy chủ: traLai.ts — TVV của em / TVV cùng CN / CX / Head / QT trả lại) ---------- */
const xuLyDuoc = () => ['gv', 'head', 'gdcn'].includes(S.vai);
const traLaiDuoc = () => ['tvv', 'head', 'cx', 'gdcn'].includes(S.vai);
const ngan = (d) => fmt(d).slice(0, 5);
const BAC = ['WL2', 'WL3', 'RP1', 'RP2', 'WL1']; /* 0 = kế tiếp · 1–3 nâng · 4 không nâng */
const ls14 = (d) => fmt(cong(d, 14)); /* XM-B1 (PTA 09/12): mốc = NGÀY LƯU lần xử lý bỏ vi phạm ra + 14; chưa có lần xử lý → không mốc */
/* cụm chờ của HV A = vi phạm mới + vi phạm đã khôi phục từ Lịch sử (không mốc) · tích lại trong form = đưa thẳng vào lần xử lý này */
const dsA = () => [...VP.A, ...LS_A.le.filter((x) => S.vpKp.includes(x.id)).map((x) => ({ ...x, kp: 1 }))];
const tichLs = () => LS_A.le.filter((x) => S.vpTich.includes(x.id) && !S.vpKp.includes(x.id));
const chonA = () => [...dsA().filter((x) => !S.vpBo.includes(x.id)), ...tichLs()];

/* ---------- một dòng vi phạm ---------- */
function dongVp(x, o = {}) {
  const bo = S.vpBo.includes(x.id); const tra = S.vpDaTra.includes(x.id) || o.biTra === x.id;
  const cb = o.chon || o.chonLs ? `<label class="vp-cb"><input type="checkbox" data-vp="${o.chonLs ? 'tich' : 'cb'}" data-k="${x.id}" ${(o.chonLs ? S.vpTich.includes(x.id) : !bo) ? 'checked' : ''} aria-label="Đưa vào xử lý: ${x.nd} ${fmt(x.ngay)}"></label>` : '';
  const bb = x.bb ? `<span class="vp-bb" title="${x.bb}"><b aria-hidden="true">!</b>Bắt buộc</span>` : '';
  const cuaToi = x.ai === toi() && o.cho;
  const tich = S.vpTich.includes(x.id);
  const tt = o.chonLs ? `<span class="vp-tag ${tich ? '' : 'cho'}">${tich ? 'đưa lại vào lần xử lý này' : `bỏ ra ở ${x.bo} · vào Lịch sử ${fmt(x.vao)}`}</span>`
    : (o.chon && bo) || o.conLai ? `<span class="vp-tag cho">${x.bb ? 'bắt buộc · ở lại Chờ xử lý' : `${o.conLai ? '' : 'không xử lý · '}vào Lịch sử vi phạm ${ls14(HOM_NAY)}`}</span>`
    : x.kp && o.cho ? '<span class="vp-tag">khôi phục từ Lịch sử</span>'
    : tra ? `<span class="vp-tag tra">${x.ai === toi() ? 'Bị trả lại · bạn sửa' : `Đã trả lại · chờ ${tenNgan(x.ai)} sửa`}</span>` : '';
  const nut = o.traLai && !RO && traLaiDuoc() ? (tra ? `<button type="button" class="nut nut-ma nut-nho" data-vp="rut" data-k="${x.id}">Rút</button>` : S.vpTra === x.id ? '' : `<button type="button" class="nut nut-nho" data-vp="tra" data-k="${x.id}">Trả lại</button>`)
    : cuaToi && !o.chon ? `<button type="button" class="nut nut-ma nut-nho" data-vp="sua" data-k="${x.id}">Sửa</button><button type="button" class="nut nut-ma nut-nho" data-vp="xoa" data-k="${x.id}">Xoá</button>` : '';
  const form = S.vpTra === x.id ? `<div class="vp-tra-form"><span class="lb">Lý do trả lại <span class="sao" title="bắt buộc">*</span></span><span class="o lon"><textarea data-nhap="tra-${x.id}" placeholder="Ví dụ: PH nói HV đã nộp qua email" aria-label="Lý do trả lại"></textarea></span><div class="phai"><button type="button" class="nut" data-vp="tra-huy">Thôi</button><button type="button" class="nut nut-chinh" data-vp="tra-gui" data-k="${x.id}">Trả lại ${tenNgan(x.ai)}</button></div></div>` : '';
  return `<li class="vp-r ${o.chon || o.chonLs ? 'co-cb' : ''} ${(o.chon && bo) || (o.chonLs && !S.vpTich.includes(x.id)) ? 'bo' : ''} ${tra ? 'bi-tra' : ''}">${cb}<span class="vp-ngay">${fmt(x.ngay)}</span><span class="vp-nd"><b>${x.nd}</b>${bb}<span class="dim">${x.mon} · ${x.ai === toi() ? 'Bạn' : ten(x.ai)}${x.bb ? ` · ${x.bb}` : ''}</span>${tt}</span><span class="vp-nut">${nut}</span>${form}</li>`;
}

/* ---------- khối nổi: mô tả việc chính + vi phạm (L13 · L61) ---------- */
function khoiVp(v) {
  const k = HV_VP[v.id]; const ds = k === 'A' ? dsA() : VP[k]; const laCon = !!v.cha;
  const tieu = `<div class="vp-mt"><h4>${laCon ? 'Mô tả việc chính' : 'Mô tả'}</h4></div>`;
  if (S.vpTt === 'tai') return `<section class="vp-noi" aria-label="Vi phạm">${tieu}<div class="xuong" aria-busy="true" aria-label="Đang tải vi phạm"><i class="ngan"></i><i></i><i></i></div></section>`;
  if (S.vpTt === 'loi') return `<section class="vp-noi" aria-label="Vi phạm">${tieu}${bao('loi', 'Chưa tải được vi phạm của HV', 'Phần còn lại của việc vẫn dùng được.', '<button type="button" class="nut nut-nho" data-vp="thu-tai">Thử lại</button>')}</section>`;
  let mt; let than;
  if (k === 'A') {
    const daLuu = S.vpLuu === 'da'; const bo = ds.filter((x) => S.vpBo.includes(x.id)); const chon = chonA();
    const boBb = bo.filter((x) => x.bb); const boLs = bo.filter((x) => !x.bb); const lsCho = LS_A.le.filter((x) => x.vao && !S.vpKp.includes(x.id));
    const bacMoi = BAC[S.vpBac];
    if (S.vpTt === 'rong') {
      mt = `<p><b>Lê Hoàng Anh</b> đang ở <b>WL1</b> (từ W1 NOV). Không còn vi phạm chờ xử lý.</p>`;
      than = `<div class="vp-rong"><b>Không còn vi phạm chờ xử lý</b><span>Vi phạm GV ghi mới sẽ hiện ở đây</span></div>`;
    } else if (daLuu) {
      mt = `<p><b>Lê Hoàng Anh</b> lên <b>${bacMoi}</b> ngày 30/11/2026 · ${chon.length} vi phạm.${S.vpBac ? ' Chờ Head duyệt.' : ' GVCN thực hiện, TVV trao đổi với PH.'}</p>`;
      than = `<div class="vp-dau"><h4>${S.vpBac ? 'Đề xuất' : 'Lần xử lý'} ${bacMoi} · 30/11/2026<span class="so">${chon.length}</span></h4></div><ul class="vpb">${chon.map((x) => dongVp(x)).join('')}</ul>`
        + (boBb.length ? `<div class="vp-dau"><h4>Chờ xử lý<span class="so">${boBb.length}</span></h4></div><ul class="vpb">${boBb.map((x) => dongVp(x, { conLai: 1, cho: 1 })).join('')}</ul>` : '')
        + (boLs.length ? `<div class="vp-dau"><h4>Không xử lý<span class="so">${boLs.length}</span></h4></div><ul class="vpb">${boLs.map((x) => dongVp(x, { conLai: 1, cho: 1 })).join('')}</ul>` : '');
    } else {
      mt = `<p><b>Lê Hoàng Anh</b> đang ở <b>WL1</b> (từ W1 NOV). ${ds.length} vi phạm chờ xử lý → bậc kế tiếp <b>WL2</b>.</p>`;
      const nutXl = xuLyDuoc() && !RO && !S.vpX ? `<button type="button" class="nut nut-chinh nut-nho" data-vp="xl">Xử lý vi phạm · ${ds.length}</button>` : '';
      than = `<div class="vp-dau"><h4>Chờ xử lý<span class="so">${ds.length}</span></h4>${S.vpX ? `<span class="vp-dem">Đưa vào xử lý <b>${chon.length}</b> / ${ds.length + tichLs().length}</span>` : nutXl}</div><ul class="vpb">${ds.map((x) => dongVp(x, { chon: S.vpX, cho: 1 })).join('')}</ul>`;
      if (S.vpX && lsCho.length) than += `<button type="button" class="vp-ls-nut vp-lsx" data-vp="lsx" aria-expanded="${S.vpLsx}"><span>Đã vào Lịch sử · tích lại = đưa vào xử lý</span><span class="so">${lsCho.length}</span>${chev(S.vpLsx ? 'xo' : '')}</button>${S.vpLsx ? `<ul class="vpb">${lsCho.map((x) => dongVp(x, { chonLs: 1 })).join('')}</ul>` : ''}`;
      if (S.vpX) than += formXuLy(chon.length);
    }
    than += lichSu(LS_A);
  } else if (k === 'B') {
    const da = S.vpDuyet === 'da'; const khong = S.vpDuyet === 'khong';
    mt = `<p><b>Ngô Bảo Châu</b> đang ở <b>WL1</b> (từ W2 NOV). 3 vi phạm trong 2 tuần.${da ? ' Head đã duyệt WL3 30/11/2026.' : khong ? ' Head không duyệt · GVCN xử lý lại.' : ''}</p>`;
    than = `<div class="vp-dau"><h4>Vi phạm xin xử lý · 29/11/2026<span class="so">3</span></h4></div><ul class="vpb">${ds.map((x) => dongVp(x)).join('')}</ul>` + lichSu(LS_B);
  } else {
    mt = `<p><b>Phạm Gia Hân</b> xử lý <b>RP2</b> ngày 26/11/2026 · 3 vi phạm. GVCN thực hiện, TVV trao đổi với PH.</p>`;
    const biTra = v.id === 'vpC3' ? 'c1' : null;
    than = `<div class="vp-dau"><h4>Lần xử lý RP2 · 26/11/2026<span class="so">3</span></h4></div><ul class="vpb">${ds.map((x) => dongVp(x, { traLai: v.id !== 'vpC3', biTra })).join('')}</ul>`;
  }
  return `<section class="vp-noi" aria-label="Mô tả và vi phạm">${tieu}<div class="vp-mt-nd">${mt}</div>${than}</section>`;
}
function formXuLy(n) {
  const bac = ['WL2 · kế tiếp', 'WL3', 'RP1', 'RP2', 'Không nâng'];
  return `<div class="vp-form"><div class="truong"><span class="lb">Bậc xử lý</span><span class="doan vp-bac" role="group" aria-label="Bậc xử lý">${bac.map((b, i) => `<button type="button" class="${i === S.vpBac ? 'on' : ''}" aria-pressed="${i === S.vpBac}" data-vp="bac" data-k="${i}">${b}</button>`).join('')}</span>${S.vpBac ? '<span class="vp-goi">Khác bậc kế tiếp · Head duyệt rồi mới thực hiện</span>' : ''}</div>`
    + `${tr('Ghi chú xử lý', oDai('Ví dụ: Đã nhắc HV, hẹn nộp bù', 'mt-xl'))}${n ? '' : '<p class="vp-goi loi" role="alert">Tích ít nhất 1 vi phạm để lưu</p>'}</div>`;
}
function lichSu(L) {
  const le = L.le.filter((x) => !S.vpKp.includes(x.id) && !S.vpTich.includes(x.id));
  const so = le.length + L.lan.length;
  const nd = !S.vpLs ? '' : `<div class="vp-ls">${le.map((x) => `<div class="vp-ls-dong"><span class="vp-ngay">${fmt(x.ngay)}</span><span class="vp-nd"><b>${x.nd}</b><span class="dim">${x.mon} · ${ten(x.ai)} · ${x.xem ? `Đã xem · ${x.xem}` : `bỏ ra ở ${x.bo} · vào Lịch sử ${fmt(x.vao)}`}</span></span>${x.vao && xuLyDuoc() && !RO && !S.vpX ? `<button type="button" class="nut nut-nho" data-vp="kp" data-k="${x.id}">Khôi phục</button>` : '<span></span>'}</div>`).join('')}`
    + L.lan.map((l) => `<div class="vp-ls-lan"><b>${l.bac} · ${fmt(l.ngay)}</b><span class="dim">${l.vp.length} vi phạm · đã thực hiện ${fmt(l.th)}</span><ul>${l.vp.map(([d, t]) => `<li><span class="vp-ngay">${fmt(d)}</span><span>${t}</span></li>`).join('')}</ul></div>`).join('') + '</div>';
  return `<button type="button" class="vp-ls-nut" data-vp="ls" aria-expanded="${S.vpLs}"><span>Lịch sử vi phạm</span><span class="so">${so}</span>${chev(S.vpLs ? 'xo' : '')}</button>${nd}`;
}

/* ---------- Tuyến (L14: chỉ thông tin mới · L18/L62: dòng tóm tắt, bấm ˅ mở chi tiết + thao tác) — không ⓘ (L15) ---------- */
function tuyenVp(v) {
  const k = HV_VP[v.id]; const id = 'vp35-' + k; const mo = (vid) => (vid ? `<button type="button" class="nut nut-nho" data-mo="${vid}">Mở việc</button>` : '');
  const ghi = { A: ['GV ghi 3 vi phạm', 'W3 – W4 NOV', '2 GV', '27/11/2026', [['Ghi bởi', 'Lê Minh Khoa 2 · Hoàng Thị Hà 1'], ['Gần nhất', '27/11/2026 · Không làm bài tập · Speaking'], ['Báo', 'GVCN nhận ở chuông lúc ghi']]],
    B: ['GV ghi 3 vi phạm', 'W4 NOV', '3 GV', '28/11/2026', [['Ghi bởi', 'Nguyễn Khánh Vy · Lê Minh Khoa · Trần Ngọc Hà']]],
    C: ['GV ghi 3 vi phạm', 'W4 NOV', '3 GV', '26/11/2026', [['Ghi bởi', 'Lê Minh Khoa · Trần Ngọc Hà · Nguyễn Khánh Vy']]] }[k];
  const b = [['xong', ghi[0], ghi[1], ghi[2], ghi[3], '', null, ghi[4]]];
  if (k === 'A') {
    const n = chonA().length; const tong = dsA().length + tichLs().length; const bac = BAC[S.vpBac];
    if (S.vpLuu === 'da') {
      b.push(['xong', 'GVCN xử lý', S.vpBac ? `đề xuất ${bac}` : `${bac} · ${n} vi phạm`, 'ha', '30/11/2026', '', 'vpA', [['Bậc', `${bac}${S.vpBac ? ' · khác kế tiếp' : ''} (từ WL1)`], ['Vi phạm', `${n} / ${tong}${tong - n ? ` · bỏ ${tong - n}` : ''}`], ['', '<button type="button" class="nut nut-nho" data-vp="hoan">Hoàn tác</button>']]]);
      if (S.vpBac) b.push(['dang', 'Head duyệt', '', 'vy', '02/12/2026', '', null, [['', '<button type="button" class="nut nut-nho" data-a="toast" data-t="Đã nhắc Head · Nguyễn Khánh Vy">Nhắc Head</button>']]], ['cho', 'GVCN thực hiện', 'sau khi Head duyệt', 'ha', ''], ['cho', 'TVV trao đổi với PH', 'sau khi Head duyệt', 'mai', '']);
      else b.push(['dang', 'GVCN thực hiện', '', 'ha', '03/12/2026', '', null, [['Hạn', '03/12/2026'], ['', '<button type="button" class="nut nut-nho" data-a="toast" data-t="Mở việc Thực hiện xử lý">Mở việc</button>']]], ['dang', 'TVV trao đổi với PH', '', 'mai', '05/12/2026', '', null, [['Hạn', '05/12/2026'], ['', '<button type="button" class="nut nut-nho" data-a="toast" data-t="Mở việc Trao đổi với PH">Mở việc</button>']]]);
    } else if (S.vpTt === 'rong') b.push(['bo', 'GVCN xử lý', 'không còn vi phạm chờ', 'ha', '30/11/2026']);
    else b.push(['dang', 'GVCN xử lý', '', 'ha', '02/12/2026', mucHan('2026-12-02') === 'gan' ? 'gan' : '', 'vpA'], ['cho', 'GVCN thực hiện', '', 'ha', ''], ['cho', 'TVV trao đổi với PH', '', 'mai', '']);
  } else if (k === 'B') {
    b.push(['xong', 'GVCN xử lý', 'đề xuất WL3', 'ha', '29/11/2026', '', null, [['Bậc', 'WL3 · bậc kế tiếp WL2'], ['Lý do', 'Tái phạm sau khi đã nhắc 2 lần.']]]);
    if (S.vpDuyet === 'da') b.push(['xong', 'Head duyệt', 'đã duyệt WL3', 'vy', '30/11/2026', '', 'vpB1'], ['dang', 'GVCN thực hiện', '', 'ha', '03/12/2026', '', null, [['', mo(null) || '<button type="button" class="nut nut-nho" data-a="toast" data-t="Mở việc Thực hiện xử lý">Mở việc</button>']]], ['dang', 'TVV trao đổi với PH', '', 'mai', '05/12/2026', '', null, [['', '<button type="button" class="nut nut-nho" data-a="toast" data-t="Mở việc Trao đổi với PH">Mở việc</button>']]]);
    else if (S.vpDuyet === 'khong') b.push(['bo', 'Head duyệt', 'không duyệt', 'vy', '30/11/2026', '', 'vpB1', [['Lý do', 'Chỉ 1 lần tái phạm, giữ WL2.']]], ['dang', 'GVCN xử lý lại', '', 'ha', '02/12/2026', '', null]);
    else b.push(['dang', 'Head duyệt', '', 'vy', '02/12/2026', 'gan', 'vpB1'], ['cho', 'GVCN thực hiện', 'sau khi Head duyệt', 'ha', ''], ['cho', 'TVV trao đổi với PH', 'sau khi Head duyệt', 'mai', '']);
  } else {
    const tra = S.vpDaTra.length || v.id === 'vpC3';
    b.push(['xong', 'GVCN xử lý', 'RP2 · 3 vi phạm', 'ha', '26/11/2026', '', null, [['Bậc', 'RP2 (từ RP1)'], ['Ghi chú xử lý', 'Đã gặp HV sau giờ học, HV hứa nộp bù.']]],
      ['dang', 'GVCN thực hiện', '', 'ha', '01/12/2026', 'gan', 'vpC1'],
      [tra ? 'tam' : 'dang', 'TVV trao đổi với PH', tra ? 'hạn dừng · chờ GV sửa' : '', 'mai', '02/12/2026', tra ? '' : 'gan', 'vpC2']);
    if (tra) b.push(['dang', 'GV sửa vi phạm', 'bị trả lại 1', 'khoa', '02/12/2026', '', 'vpC3', [['Vi phạm', '26/11/2026 · Thiếu bài tập Task 1'], ['Lý do', 'PH nói HV đã nộp qua email 26/11.']]]);
  }
  b.forEach((x) => { if (x[2]) x[2] = x[2].replace(/ /g, '\u00a0'); });
  TUYEN[id] = { loai: 'Vi phạm', theo: [], buoc: b };
  return khoiTuyen(id, v.id).replace(/<button type="button" class="nut-i"[\s\S]*?<\/button>/g, '');
}

/* ---------- thân panel theo việc ---------- */
const PN30 = { ...PN };
PN['sos-cha'] = (v) => (!v.vp ? PN30['sos-cha'](v) : thanCha(v));
PN['da-thuc-hien'] = (v) => (!v.vp ? PN30['da-thuc-hien'](v) : { than: khoiVp(v) + `<div class="hang2">${tr('Ngày thực hiện', oNgay(''), { bb: 1 })}${tr('Người thực hiện', oChon('Trần Ngọc Hà'))}</div>${KQ(v, 'Ví dụ: Đã gặp HV sau giờ học')}${tuyenVp(v)}` });
PN['bao-ph'] = (v) => (!v.vp ? PN30['bao-ph'](v) : { tieu: `Trao đổi với PH · ${mang(v)[0].replace(/ /g, ' ')}`, than: khoiVp(v) + KQ(v, 'Ghi PH nói gì, hẹn gì') + tuyenVp(v), luu: S.vpDaTra.length ? '<span class="luu">Hạn dừng tới khi GV sửa xong</span>' : '' });
PN['tra-lai'] = (v) => (!v.vp ? PN30['tra-lai'](v) : thanTraLai(v));
PN['vp-duyet'] = (v) => thanDuyet(v);
function thanCha(v) {
  const r = { than: khoiVp(v) + tuyenVp(v) };
  if (HV_VP[v.id] === 'A' && S.vpX && !RO) {
    const n = chonA().length;
    r.phu = `<button type="button" class="nut" data-vp="xl">Thôi</button><button type="button" class="nut nut-chinh ${S.vpLuu === 'dang' ? 'dang-luu' : ''}" data-vp="luu" ${!n || S.vpLuu === 'dang' ? 'disabled' : ''}>${S.vpLuu === 'dang' ? 'Đang lưu…' : S.vpBac ? `Gửi Head duyệt · ${n} vi phạm` : `Lưu xử lý · ${n} vi phạm`}</button>`;
    r.luu = S.vpLuu === 'loi' ? '<span class="luu loi" role="alert">Chưa lưu được. Lựa chọn còn nguyên. <button type="button" class="nut nut-ma" data-vp="luu">Thử lại</button></span>' : S.vpLuu === 'dang' ? '<span class="luu dang">Đang lưu…</span>' : '<span class="luu nhap">Chưa lưu</span>';
  } else if (HV_VP[v.id] === 'A' && S.vpLuu === 'da') r.luu = `<span class="luu da">✓ Đã lưu 15:40 <button type="button" class="nut nut-ma" data-vp="hoan">Hoàn tác</button></span>`;
  return r;
}
function thanDuyet(v) {
  const da = S.vpDuyet === 'da'; const khong = S.vpDuyet === 'khong'; const lyDo = S.vpDuyet === 'ly-do';
  const deXuat = `<div class="vp-de-xuat">${canCu([['GVCN đề xuất', 'WL3 · bậc kế tiếp WL2'], ['Lý do', 'Tái phạm sau khi đã nhắc 2 lần.'], ['Người đề xuất', 'Trần Ngọc Hà · 29/11/2026']])}</div>`;
  const form = lyDo ? `<div class="vp-tra-form"><span class="lb">Lý do không duyệt <span class="sao" title="bắt buộc">*</span></span><span class="o lon"><textarea data-nhap="kd" placeholder="GVCN đọc lý do này khi xử lý lại" aria-label="Lý do không duyệt"></textarea></span></div>` : '';
  const r = { than: khoiVp(v) + tuyenVp(v) + deXuat + form };
  if (da) r.luu = `<span class="luu da">✓ Đã duyệt · GVCN thực hiện + TVV trao đổi với PH đã mở <button type="button" class="nut nut-ma" data-vp="duyet-hoan">Hoàn tác</button></span>`;
  else if (khong) r.luu = `<span class="luu da">✓ Đã gửi lại GVCN <button type="button" class="nut nut-ma" data-vp="duyet-hoan">Hoàn tác</button></span>`;
  else r.phu = lyDo ? `<button type="button" class="nut" data-vp="duyet-hoan">Thôi</button><button type="button" class="nut nut-chinh" data-vp="khong-gui">Gửi lại GVCN</button>` : `<button type="button" class="nut" data-vp="khong">Không duyệt</button><button type="button" class="nut nut-chinh" data-vp="duyet">Duyệt WL3</button>`;
  return r;
}
function thanTraLai(v) {
  const cach = ['Sửa rồi gửi lại', 'Giữ nguyên', 'Xoá vi phạm'];
  const than = khoiVp(v) + `<div class="khoi vp-ly-do"><h4>Phan Mai trả lại · 29/11/2026</h4><div class="doc khung">PH nói HV đã nộp Task 1 qua email ngày 26/11. Nhờ thầy kiểm lại.</div></div>`
    + `<div class="truong"><span class="lb">Cách xử lý</span><span class="doan" role="group" aria-label="Cách xử lý">${cach.map((c, i) => `<button type="button" class="${i === S.vpTl ? 'on' : ''}" aria-pressed="${i === S.vpTl}" data-vp="tl" data-k="${i}"${RO ? ' disabled' : ''}>${c}</button>`).join('')}</span></div>`
    + (S.vpTl === 0 ? `${tr('Vi phạm', oChon('Thiếu bài tập Task 1'))}<div class="hang2">${tr('Ngày vi phạm', oNgay('26/11/2026'))}${tr('Môn', oChon('Writing'))}</div>${tr('Mô tả vi phạm', oDai('', 'mt', { ten: 'Mô tả vi phạm', gt: 'Không nộp Task 1 tuần W4 NOV.' }))}` : S.vpTl === 1 ? tr('Ghi chú cho TVV', oDai('Ví dụ: Email không có tệp đính kèm', 'gc-tl')) : '')
    + tuyenVp(v);
  return { tieu: `Sửa vi phạm · ${mang(v)[0].replace(/ /g, ' ')}`, than, phu: `<button type="button" class="nut nut-chinh" data-vp="tl-gui">${['Gửi lại', 'Giữ nguyên · báo TVV', 'Xoá vi phạm'][S.vpTl]}</button>` };
}

/* ---------- khung: việc con có nút "Quay lại việc chính" (L16); mọi panel vi phạm không ⓘ (L15) ---------- */
const khungPanel35 = khungPanel;
khungPanel = function () {
  let h = khungPanel35();
  const v = !S.tao && !S.td && S.viec && VIEC.find((x) => x.id === S.viec);
  if (!v || !v.vp) return h;
  if (v.cha) h = h.replace(/<nav class="duong-cha"[\s\S]*?<\/nav>/, `<button type="button" class="nut nut-nho quay-cha" data-mo="${v.cha}">${ic('lui')}Quay lại việc chính</button>`)
    .replace(/<button type="button" class="vuong quay" data-a="dong" aria-label="Quay lại">/, `<button type="button" class="vuong quay" data-mo="${v.cha}" aria-label="Quay lại việc chính">`)
    .replace(/<div class="hang-con34">[\s\S]*?<\/div>/, '');
  return h.replace(/<button type="button" class="nut-i"[\s\S]*?<\/button>/g, '');
};

/* ---------- một nguồn: dòng danh sách + phụ đề panel đọc cùng trạng thái với khối vi phạm (lưu xong cập nhật ngay) ---------- */
const ve35 = ve;
ve = function () {
  const a = VIEC.find((x) => x.id === 'vpA'); const n = chonA().length;
  if (S.vpLuu === 'da') Object.assign(a, S.vpBac ? { bac: 'WL1', ct: `đề xuất ${BAC[S.vpBac]} · chờ Head` } : { bac: BAC[0], ct: `${BAC[0]} · ${n} vi phạm` });
  else Object.assign(a, { bac: 'WL1', ct: S.vpTt === 'rong' ? 'không còn vi phạm chờ' : `GV ghi ${dsA().length} vi phạm` });
  const b = VIEC.find((x) => x.id === 'vpB'); const d = S.vpDuyet;
  Object.assign(b, d === 'da' ? { bac: 'WL3', ct: 'WL3 · Head đã duyệt' } : d === 'khong' ? { bac: 'WL1', ct: 'Head không duyệt · xử lý lại' } : { bac: 'WL1', ct: 'đề xuất WL3 · chờ Head' });
  if (d === 'da' || d === 'khong') XONG.add('vpB1'); else XONG.delete('vpB1'); /* L20: việc vừa xong ở lại cuối nhóm */
  ve35();
};

/* ---------- bấm (chạy TRƯỚC lõi v30) ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-vp]'); if (!b) return;
  e.stopPropagation(); if (b.type !== 'checkbox') e.preventDefault();
  const k = b.dataset.k; const bo = (ds, x) => (ds.includes(x) ? ds.filter((y) => y !== x) : [...ds, x]);
  const luu = () => { day({ vpLuu: 'dang' }, true); setTimeout(() => { if (S.vpLuu === 'dang') { day({ vpLuu: 'da', vpX: false }, true); baoToast(`Đã lưu xử lý · ${chonA().length} vi phạm · Lê Hoàng Anh`, 'Hoàn tác', () => day({ vpLuu: null, vpX: true }, true)); } }, 900); };
  ({
    xl: () => day({ vpX: !S.vpX, vpBo: [], vpTich: [], vpLsx: false, vpBac: 0, vpLuu: null }, true),
    tich: () => day({ vpTich: bo(S.vpTich, k) }, true),
    lsx: () => day({ vpLsx: !S.vpLsx }, true),
    cb: () => day({ vpBo: bo(S.vpBo, k) }, true),
    bac: () => day({ vpBac: +k }, true),
    luu,
    hoan: () => day({ vpLuu: null, vpX: true }, true),
    ls: () => day({ vpLs: !S.vpLs }, true),
    kp: () => { const x = LS_A.le.find((y) => y.id === k); day({ vpKp: [...S.vpKp, k] }, true); baoToast(`Đã khôi phục · ${fmt(x.ngay)} ${x.nd} về Chờ xử lý`, 'Hoàn tác', () => day({ vpKp: S.vpKp.filter((y) => y !== k) }, true)); },
    tra: () => day({ vpTra: k }, true),
    'tra-huy': () => day({ vpTra: null }, true),
    'tra-gui': () => { day({ vpTra: null, vpDaTra: [...S.vpDaTra, k] }, true); baoToast('Đã trả lại · Lê Minh Khoa nhận việc Sửa vi phạm · hạn Trao đổi với PH dừng', 'Rút', () => day({ vpDaTra: [] }, true)); },
    rut: () => day({ vpDaTra: S.vpDaTra.filter((x) => x !== k) }, true),
    sua: () => baoToast('Mở hộp Sửa vi phạm (hộp ghi vi phạm sẵn có)'),
    xoa: () => baoToast('Đã xoá vi phạm 27/11/2026', 'Hoàn tác', () => {}),
    duyet: () => { XONG.add('vpB1'); day({ vpDuyet: 'da' }, true); },
    khong: () => day({ vpDuyet: 'ly-do' }, true),
    'khong-gui': () => { XONG.add('vpB1'); day({ vpDuyet: 'khong' }, true); },
    'duyet-hoan': () => { XONG.delete('vpB1'); day({ vpDuyet: null }, true); },
    'thu-tai': () => { day({ vpTt: 'tai' }, true); setTimeout(() => { if (S.vpTt === 'tai') day({ vpTt: null }, true); }, 800); },
    tl: () => day({ vpTl: +k }, true),
    'tl-gui': () => baoToast(['Đã gửi lại · TVV Phan Mai có lại hạn 5 ngày', 'Đã giữ nguyên · báo Phan Mai', 'Đã xoá vi phạm · lần xử lý còn 2 vi phạm'][S.vpTl], 'Hoàn tác', () => {}),
  })[b.dataset.vp]();
}, true);
