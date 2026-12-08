/* v35 · PANEL VI PHẠM (N158 · L60 · L61 · L62 · L13 · L14 · L15 · L16) — dựng trên khung v30 + v34.
   Khối vi phạm NỔI ngay dưới tiêu đề, cùng một khối ở việc chính lẫn việc con (như mô tả SOS).
   Xử lý vi phạm = CẢ CỤM chưa xử lý của HV, tích sẵn hết, bỏ tích được; vi phạm bỏ ra → 14 ngày sau NGÀY LƯU lần xử lý tự vào Lịch sử (khôi phục được).
   Vi phạm bắt buộc = có người yêu cầu xử lý (yeuCau): bỏ ra thì ở lại Chờ xử lý, không vào Lịch sử. Cụm theo luật 3 vi phạm / 2 tuần KHÔNG ngoại lệ (PTA 09/12, chờ chủ SP).
   Nhãn trạng thái = chữ nhỏ màu phụ trên dòng meta + chấm nhỏ (chủ SP 08/12: bỏ hộp màu, bỏ nền cả dòng).
   Không nút "Đã xem"; ghi vi phạm thì GVCN nhận thông báo ở chuông sẵn có (không vẽ mới). Không ⓘ trong panel (L15). */

Object.assign(MAC_DINH, { vpTraLan: null, vpTlLan: 0, vpLanBac: 0, vpSuaLan: false, vpMoi: false, vpXung: false, vpLanTich: [], vpTepBo: [], vpX: false, vpBo: [], vpBac: 0, vpLuu: null, vpTra: null, vpDaTra: [], vpLs: false, vpKp: [], vpTich: [], vpLsx: false, vpDuyet: null, vpTt: null, vpSuaLe: null });
Object.assign(S, { vpTraLan: null, vpTlLan: 0, vpLanBac: 0, vpSuaLan: false, vpMoi: false, vpXung: false, vpLanTich: [], vpTepBo: [], vpX: false, vpBo: [], vpBac: 0, vpLuu: null, vpTra: null, vpDaTra: [], vpLs: false, vpKp: [], vpTich: [], vpLsx: false, vpDuyet: null, vpTt: null, vpSuaLe: null });
VAI.gvbm = { nguoi: 'khoa', nhan: 'GVBM · ghi VP', pv: ['toi'] };
VAI.gvs = { nguoi: 'hth', nhan: 'GV Speaking', pv: ['toi'] };

/* ---------- dữ liệu: 3 HV lớp MB FT 101 · hôm nay 30/11/2026 ---------- */
const VP = {
  A: [ /* Lê Hoàng Anh · đang WL1 · 3 vi phạm chưa vào lần xử lý nào */
    { id: 'a1', ngay: '2026-11-27', nd: 'Không làm bài tập', mon: 'Speaking', ai: 'hth', mt: 'Không chuẩn bị Part 2, nói 20 giây rồi dừng.' },
    { id: 'a2', ngay: '2026-11-25', nd: 'Đi muộn 20 phút', mon: 'Writing', ai: 'khoa', mt: 'Vào lớp 18:20, không báo trước.', bb: 'Phan Mai yêu cầu' },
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
const HV_VP = { vpA: 'A', vpB: 'B', vpB1: 'B', vpC: 'C', vpC1: 'C', vpC2: 'C', vpC3: 'C', vpC4: 'C', vpC5: 'C' };
/* N159: vi phạm GV ghi SAU khi lần RP2 đã đi (không tự vào lần đang đi) · Lịch sử của C · tài liệu của lần xử lý */
VP.Cmoi = [{ id: 'c4', ngay: '2026-11-29', nd: 'Không làm bài tập', mon: 'Speaking', ai: 'hth', mt: 'Không chuẩn bị Part 1.' }];
const LS_C = { le: [{ id: 'h5', ngay: '2026-11-10', nd: 'Đi muộn 10 phút', mon: 'Writing', ai: 'khoa', bo: 'RP1 · 12/11/2026', vao: '2026-11-26' }] };
const TEP_LAN = ['bien-ban-26-11.pdf', 'tin-nhan-PH.png'];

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
const ls14 = (d) => ngan(cong(d, 14)); /* XM-B1 (PTA 09/12): mốc = NGÀY LƯU lần xử lý bỏ vi phạm ra + 14; chưa có lần xử lý → không mốc */
/* cụm chờ của HV A = vi phạm mới + vi phạm đã khôi phục từ Lịch sử (không mốc) · tích lại trong form = đưa thẳng vào lần xử lý này */
const dsA = () => [...VP.A, ...LS_A.le.filter((x) => S.vpKp.includes(x.id)).map((x) => ({ ...x, kp: 1 }))];
const tichLs = () => LS_A.le.filter((x) => S.vpTich.includes(x.id) && !S.vpKp.includes(x.id));
const chonA = () => [...dsA().filter((x) => !S.vpBo.includes(x.id)), ...tichLs()];

/* ---------- một dòng vi phạm ---------- */
function dongVp(x, o = {}) {
  const bo = S.vpBo.includes(x.id); const tra = S.vpDaTra.includes(x.id) || o.biTra === x.id;
  const cb = o.chon || o.chonLs ? `<label class="vp-cb"><input type="checkbox" data-vp="${o.chonLs ? 'tich' : 'cb'}" data-k="${x.id}" ${(o.chonLs ? S.vpTich.includes(x.id) : !bo) ? 'checked' : ''} aria-label="Đưa vào xử lý: ${x.nd} ${fmt(x.ngay)}"></label>` : '';
  const cuaToi = x.ai === toi() && o.cho;
  const tich = S.vpTich.includes(x.id);
  /* [chữ, loại chấm]: cho = vàng · tra = đỏ · '' = xanh */
  const [nhan, loai] = o.moi ? ['mới', 'cho']
    : o.them ? ['GVCN thêm 30/11', '']
    : o.chonLs ? (tich ? ['đưa lại vào lần này', ''] : [`bỏ ra ở ${x.bo}`, 'cho'])
    : (o.chon && bo) || o.conLai ? (x.bb ? ['bắt buộc · ở lại Chờ xử lý', 'cho'] : [`→ Lịch sử ${ls14(HOM_NAY)}`, 'cho'])
    : x.kp && o.cho ? ['khôi phục từ Lịch sử', '']
    : tra ? [x.ai === toi() ? 'bị trả lại' : `đã trả lại · chờ ${tenNgan(x.ai)} sửa`, 'tra']
    : x.bb ? [`bắt buộc · ${x.bb}`, 'cho'] : ['', ''];
  const tag = nhan ? ` · <span class="vp-tag ${loai}">${nhan}</span>` : '';
  const sua = o.suaLe && o.biTra === x.id && !RO; /* N159 · chủ SP 08/12: GV sửa vi phạm lẻ NGAY TRONG dòng */
  const nut = o.traLai && !RO && traLaiDuoc() ? (tra ? `<button type="button" class="nut nut-ma nut-nho" data-vp="rut" data-k="${x.id}">Rút</button>` : S.vpTra === x.id ? '' : `<button type="button" class="nut nut-nho" data-vp="tra" data-k="${x.id}">Trả lại</button>`)
    : sua && !S.vpSuaLe ? `<button type="button" class="nut nut-nho" data-vp="le" data-k="sua">Sửa lại</button><button type="button" class="nut nut-ma nut-nho" data-vp="le" data-k="giu">Giữ nguyên</button><button type="button" class="nut nut-ma nut-nho" data-vp="le" data-k="xoa">Xoá</button>`
    : cuaToi && !o.chon ? `<button type="button" class="nut nut-ma nut-nho" data-vp="sua" data-k="${x.id}">Sửa</button><button type="button" class="nut nut-ma nut-nho" data-vp="xoa" data-k="${x.id}">Xoá</button>` : '';
  const form = S.vpTra === x.id ? `<div class="vp-tra-form"><span class="lb">Lý do trả lại <span class="sao" title="bắt buộc">*</span></span><span class="o lon"><textarea data-nhap="tra-${x.id}" placeholder="Ví dụ: PH nói HV đã nộp qua email" aria-label="Lý do trả lại"></textarea></span><div class="phai"><button type="button" class="nut" data-vp="tra-huy">Thôi</button><button type="button" class="nut nut-chinh" data-vp="tra-gui" data-k="${x.id}">Trả lại ${tenNgan(x.ai)}</button></div></div>` : '';
  const lyDo = sua ? `<div class="vp-ly-tra"><span class="ai">Phan Mai trả lại · 29/11</span>PH nói HV đã nộp Task 1 qua email ngày 26/11. Nhờ thầy kiểm lại.</div>` : '';
  const mo = o.suaLe && S.vpSuaLe && /^(sua|giu|xoa)$/.test(S.vpSuaLe) && o.biTra !== x.id ? 'mo' : '';
  if (sua && /^(sua|giu|xoa)$/.test(S.vpSuaLe)) return `<li class="vp-r vp-sua-le">${lyDo}${formLe(x)}</li>`;
  return `<li class="vp-r ${o.chon || o.chonLs ? 'co-cb' : ''} ${(o.chon && bo) || (o.chonLs && !S.vpTich.includes(x.id)) ? 'bo' : ''} ${mo}">${cb}<span class="vp-ngay">${fmt(x.ngay)}</span><span class="vp-nd"><b>${x.nd}</b><span class="dim">${x.mon} · ${x.ai === toi() ? 'Bạn' : ten(x.ai)}${tag}</span></span><span class="vp-nut">${nut}</span>${form}${lyDo}</li>`;
}
/* form sửa vi phạm lẻ mở trong dòng: Sửa lại · Giữ nguyên · Xoá — nút lưu ở chân form, ngay dưới dòng */
function formLe(x) {
  const k = S.vpSuaLe;
  const dau = `<div class="vp-le-dau"><span class="vp-ngay">${fmt(x.ngay)}</span><b>${x.nd}</b><span class="dim">${x.mon} · Bạn</span></div>`;
  const than = k === 'sua' ? `${tr('Vi phạm', oChon('Thiếu bài tập Task 1'))}<div class="hang2">${tr('Ngày vi phạm', oNgay('26/11/2026'))}${tr('Môn', oChon('Writing'))}</div>${tr('Mô tả vi phạm', oDai('', 'mt', { ten: 'Mô tả vi phạm', gt: 'Không nộp Task 1 tuần W4 NOV.' }))}${tr('Tài liệu', oTep(['anh-vo-bai-tap.jpg']))}`
    : k === 'giu' ? tr('Lý do giữ nguyên', oDai('Ví dụ: Email không có tệp đính kèm', 'gc-tl', { ten: 'Lý do giữ nguyên' }), { bb: 1 })
    : '<p class="vp-goi">Xoá vi phạm này khỏi lần RP2 · lần còn 2 vi phạm. Hoàn tác được.</p>';
  const nut = { sua: 'Lưu · gửi lại Phan Mai', giu: 'Giữ nguyên · báo Phan Mai', xoa: 'Xoá vi phạm' }[k];
  return `<div class="vp-le-form">${dau}${than}<div class="phai"><button type="button" class="nut" data-vp="le" data-k="">Thôi</button><button type="button" class="nut nut-chinh" data-vp="le-gui">${nut}</button></div></div>`;
}

/* ---------- khối nổi: mô tả việc chính + vi phạm (L13 · L61) ---------- */
function khoiVp(v) {
  const k = HV_VP[v.id]; const ds = k === 'A' ? dsA() : v.id === 'vpC3' && S.vpSuaLe === 'da-xoa' ? VP[k].filter((x) => x.id !== 'c1') : VP[k]; const laCon = !!v.cha;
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
      if (S.vpX && lsCho.length) than += `<button type="button" class="vp-ls-nut vp-lsx" data-vp="lsx" aria-expanded="${S.vpLsx}"><span>Lịch sử</span><span class="so">${lsCho.length}</span>${chev(S.vpLsx ? 'xo' : '')}</button>${S.vpLsx ? `<ul class="vpb">${lsCho.map((x) => dongVp(x, { chonLs: 1 })).join('')}</ul>` : ''}`;
      if (S.vpX) than += formXuLy(chon.length);
    }
    than += lichSu(LS_A);
  } else if (k === 'B') {
    const da = S.vpDuyet === 'da'; const khong = S.vpDuyet === 'khong';
    mt = `<p><b>Ngô Bảo Châu</b> đang ở <b>WL1</b> (từ W2 NOV). 3 vi phạm trong 2 tuần.${da ? ' Head đã duyệt WL3 30/11/2026.' : khong ? ' Head không duyệt · GVCN xử lý lại.' : ''}</p>`;
    than = `<div class="vp-dau"><h4>Vi phạm xin xử lý · 29/11/2026<span class="so">3</span></h4></div><ul class="vpb">${ds.map((x) => dongVp(x)).join('')}</ul>` + lichSu(LS_B);
  } else if (v.id === 'vpC5') {
    mt = `<p>GVCN thêm <b>1 vi phạm</b> vào lần <b>RP2</b> ngày 30/11/2026, sau khi đã báo PH 27/11/2026. Chỉ báo phần thêm.</p>`;
    than = `<div class="vp-dau"><h4>Vi phạm thêm · báo PH bổ sung<span class="so">${VP.Cmoi.length}</span></h4></div><ul class="vpb">${VP.Cmoi.map((x) => dongVp(x)).join('')}</ul>`
      + `<button type="button" class="vp-ls-nut" data-vp="ls" aria-expanded="${S.vpLs}"><span>Đã báo PH 27/11/2026 · Phan Mai</span><span class="so">${ds.length}</span>${chev(S.vpLs ? 'xo' : '')}</button>${S.vpLs ? `<ul class="vpb">${ds.map((x) => dongVp(x)).join('')}</ul>` : ''}`;
  } else {
    const traLan = S.vpTraLan; const suaForm = (v.id === 'vpC4' && S.vpTlLan === 0) || (v.id === 'vpC' && S.vpSuaLan);
    const moi = S.vpMoi || v.id === 'vpC4' ? VP.Cmoi : [];
    mt = `<p><b>Phạm Gia Hân</b> xử lý <b>RP2</b> ngày 26/11/2026 · 3 vi phạm. GVCN thực hiện, TVV trao đổi với PH.${moi.length && !suaForm && v.id !== 'vpC4' ? ` <b>${moi.length} vi phạm mới</b> đang chờ (chưa vào lần nào).` : ''}</p>`;
    const biTra = v.id === 'vpC3' && !/^da/.test(S.vpSuaLe || '') ? 'c1' : null;
    const triLai = v.id !== 'vpC4' ? '' : `<div class="khoi vp-ly-do"><h4>Phan Mai trả lại cả lần xử lý · 30/11/2026</h4><div class="doc khung">PH nói HV chỉ đi muộn 1 lần trong tuần W4 NOV; nhờ cô xem lại cả lần RP2.</div></div>`
      + `<div class="truong"><span class="lb">Cách xử lý</span><span class="doan" role="group" aria-label="Cách xử lý">${['Sửa lại', 'Giữ nguyên'].map((c, i) => `<button type="button" class="${i === S.vpTlLan ? 'on' : ''}" aria-pressed="${i === S.vpTlLan}" data-vp="lan-tl" data-k="${i}"${RO ? ' disabled' : ''}>${c}</button>`).join('')}</span></div>`
      + (S.vpTlLan === 1 ? tr('Lý do giữ nguyên', oDai('Ví dụ: Đã đối chiếu sổ điểm danh, đi muộn 3 buổi', 'giu-lan', { ten: 'Lý do giữ nguyên' }), { bb: 1 }) : '');
    if (suaForm) {
      const hang = [...ds.map((x) => ({ ...x, trong: 1 })), ...moi]; const n = hang.filter(trongLan).length;
      than = triLai + `<div class="vp-dau"><h4>Lần xử lý RP2 · 26/11/2026<span class="so">${n}</span></h4><span class="vp-dem">Trong lần này <b>${n}</b> / ${hang.length + LS_C.le.filter(trongLan).length}</span></div><ul class="vpb">${hang.map(dongLan).join('')}</ul>`
        + `<button type="button" class="vp-ls-nut vp-lsx" data-vp="lsx" aria-expanded="${S.vpLsx}"><span>Lịch sử</span><span class="so">${LS_C.le.length}</span>${chev(S.vpLsx ? 'xo' : '')}</button>${S.vpLsx ? `<ul class="vpb">${LS_C.le.map(dongLan).join('')}</ul>` : ''}` + formLan();
    } else {
      const nutLan = v.id === 'vpC2' && traLaiDuoc() && !RO ? (traLan === 'da' ? '<button type="button" class="nut nut-ma nut-nho" data-vp="thu-hoi">Thu hồi</button>' : traLan ? '' : '<button type="button" class="nut nut-nho" data-vp="tra-lan">Trả lại cả lần</button>')
        : ['vpC', 'vpC1'].includes(v.id) && xuLyDuoc() && !RO ? '<button type="button" class="nut nut-nho" data-vp="sua-lan">Sửa</button>' : '';
      const tagLan = traLan === 'da' && v.id !== 'vpC4' ? `<span class="vp-tag tra vp-tag-lan">${v.id === 'vpC2' ? 'đã trả lại cả lần · chờ Hà sửa' : 'bị trả lại cả lần'}</span>` : '';
      const formTra = traLan === 'form' && v.id === 'vpC2' ? `<div class="vp-tra-form"><span class="lb">Lý do trả lại cả lần <span class="sao" title="bắt buộc">*</span></span><span class="o lon"><textarea data-nhap="tra-lan" placeholder="Ví dụ: PH nói HV chỉ đi muộn 1 lần" aria-label="Lý do trả lại cả lần"></textarea></span><div class="phai"><button type="button" class="nut" data-vp="tra-lan-huy">Thôi</button><button type="button" class="nut nut-chinh" data-vp="tra-lan-gui">Trả lại Hà</button></div></div>` : '';
      than = triLai + `<div class="vp-dau"><h4>Lần xử lý RP2 · 26/11/2026<span class="so">3</span></h4>${tagLan}${nutLan}</div>${formTra}<ul class="vpb">${ds.map((x) => dongVp(x, { traLai: !['vpC3', 'vpC4'].includes(v.id) && !traLan, biTra, suaLe: v.id === 'vpC3' })).join('')}${v.id === 'vpC2' && S.vpXung === 'mo' ? VP.Cmoi.map((x) => dongVp(x, { them: 1 })).join('') : ''}</ul>`
        + (v.id === 'vpC4' ? '' : `<div class="vp-tep-doc"><span class="lb">Tài liệu</span>${oTep(TEP_LAN, true)}</div>`)
        + (moi.length && v.id !== 'vpC4' ? `<div class="vp-dau"><h4>Chờ xử lý<span class="so">${moi.length}</span></h4></div><ul class="vpb">${moi.map((x) => dongVp(x, { moi: 1 })).join('')}</ul>` : '');
    }
  }
  return `<section class="vp-noi" aria-label="Mô tả và vi phạm">${tieu}<div class="vp-mt-nd">${mt}</div>${than}</section>`;
}
/* N159 · sửa lần xử lý (GVCN chủ động "Sửa" hoặc bị trả lại cả lần): tích vi phạm vào / ra (lần này + cụm chờ + Lịch sử), bậc, ngày, người, ghi chú, tài liệu */
const trongLan = (x) => (x.trong ? !S.vpLanTich.includes(x.id) : S.vpLanTich.includes(x.id));
function dongLan(x) {
  const on = trongLan(x);
  const tag = x.trong ? (on ? '' : `→ Lịch sử ${ls14(HOM_NAY)}`) : on ? 'thêm vào lần này' : x.vao ? `bỏ ra ở ${x.bo}` : 'mới';
  return `<li class="vp-r co-cb ${x.trong && !on ? 'bo' : ''}"><label class="vp-cb"><input type="checkbox" data-vp="lan-cb" data-k="${x.id}" ${on ? 'checked' : ''} aria-label="Trong lần xử lý: ${x.nd} ${fmt(x.ngay)}"${RO ? ' disabled' : ''}></label><span class="vp-ngay">${fmt(x.ngay)}</span><span class="vp-nd"><b>${x.nd}</b><span class="dim">${x.mon} · ${x.ai === toi() ? 'Bạn' : ten(x.ai)}${tag ? ` · <span class="vp-tag ${on ? '' : 'cho'}">${tag}</span>` : ''}</span></span><span class="vp-nut"></span></li>`;
}
function oTep(ds, doc) {
  const con = ds.filter((f) => !S.vpTepBo.includes(f));
  return `<div class="vp-tep">${con.map((f) => `<span class="tep">${ic('tep')}<a href="#" data-a="toast" data-t="Tải ${f}">${f}</a>${doc || RO ? '' : `<button type="button" class="vuong" data-vp="tep-bo" data-k="${f}" aria-label="Bỏ tệp ${f}">${ic('x')}</button>`}</span>`).join('')}${doc || RO ? '' : `<button type="button" class="nut nut-nho" data-a="toast" data-t="Chọn tệp để đính kèm">${ic('plus')}Thêm tệp</button>`}</div>`;
}
function formLan() {
  const bac = ['RP2 · như cũ', 'RP1', 'WL3', 'WL2'];
  return `<div class="vp-form"><div class="truong"><span class="lb">Bậc xử lý</span><span class="doan vp-bac" role="group" aria-label="Bậc xử lý">${bac.map((b, i) => `<button type="button" class="${i === S.vpLanBac ? 'on' : ''}" aria-pressed="${i === S.vpLanBac}" data-vp="lan-bac" data-k="${i}">${b}</button>`).join('')}</span>${S.vpLanBac ? '<span class="vp-goi">Đổi bậc · Head duyệt rồi mới thực hiện</span>' : ''}</div>`
    + `<div class="hang2">${tr('Ngày thực hiện', oNgay('27/11/2026'))}${tr('Người thực hiện', oChon('Trần Ngọc Hà'))}</div>`
    + tr('Ghi chú xử lý', oDai('', 'mt-lan', { ten: 'Ghi chú xử lý', gt: 'Đã gặp HV sau giờ học, HV hứa nộp bù.' })) + tr('Tài liệu', oTep(TEP_LAN)) + '</div>';
}
function formXuLy(n) {
  const bac = ['WL2 · kế tiếp', 'WL3', 'RP1', 'RP2', 'Không nâng'];
  return `<div class="vp-form"><div class="truong"><span class="lb">Bậc xử lý</span><span class="doan vp-bac" role="group" aria-label="Bậc xử lý">${bac.map((b, i) => `<button type="button" class="${i === S.vpBac ? 'on' : ''}" aria-pressed="${i === S.vpBac}" data-vp="bac" data-k="${i}">${b}</button>`).join('')}</span>${S.vpBac ? '<span class="vp-goi">Khác bậc kế tiếp · Head duyệt rồi mới thực hiện</span>' : ''}</div>`
    + `${tr('Ghi chú xử lý', oDai('Ví dụ: Đã nhắc HV, hẹn nộp bù', 'mt-xl'))}${n ? '' : '<p class="vp-goi loi" role="alert">Tích ít nhất 1 vi phạm để lưu</p>'}</div>`;
}
function lichSu(L) {
  const le = L.le.filter((x) => !S.vpKp.includes(x.id) && !S.vpTich.includes(x.id));
  const so = le.length + L.lan.length;
  const nd = !S.vpLs ? '' : `<div class="vp-ls">${le.map((x) => `<div class="vp-ls-dong"><span class="vp-ngay">${fmt(x.ngay)}</span><span class="vp-nd"><b>${x.nd}</b><span class="dim">${x.mon} · ${ten(x.ai)} · ${x.xem ? `Đã xem · ${x.xem}` : `bỏ ra ở ${x.bo}`}</span></span>${x.vao && xuLyDuoc() && !RO && !S.vpX ? `<button type="button" class="nut nut-nho" data-vp="kp" data-k="${x.id}">Khôi phục</button>` : '<span></span>'}</div>`).join('')}`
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
    const daLe = v.id === 'vpC3' && /^da/.test(S.vpSuaLe || ''); const tra = !daLe && (S.vpDaTra.length || v.id === 'vpC3'); const traLan = S.vpTraLan === 'da' || v.id === 'vpC4';
    b.push(['xong', 'GVCN xử lý', 'RP2 · 3 vi phạm', 'ha', '26/11/2026', '', null, [['Bậc', 'RP2 (từ RP1)'], ['Ghi chú xử lý', 'Đã gặp HV sau giờ học, HV hứa nộp bù.']]],
      ['dang', 'GVCN thực hiện', '', 'ha', '01/12/2026', 'gan', 'vpC1'],
      v.id === 'vpC5' ? ['xong', 'TVV trao đổi với PH', 'đã báo PH 3 vi phạm', 'mai', '27/11/2026', '', 'vpC2'] : [tra || traLan ? 'tam' : 'dang', 'TVV trao đổi với PH', traLan ? 'hạn dừng · chờ GVCN sửa' : tra ? 'hạn dừng · chờ GV sửa' : '', 'mai', '02/12/2026', tra || traLan ? '' : 'gan', 'vpC2']);
    if (traLan) b.push(['dang', 'GVCN sửa lần xử lý', 'bị trả lại cả lần', 'ha', '02/12/2026', '', 'vpC4', [['Lý do', 'PH nói HV chỉ đi muộn 1 lần trong tuần W4 NOV.']]]);
    if (v.id === 'vpC5') b.push(['xong', 'GVCN sửa lần xử lý', 'thêm 1 vi phạm', 'ha', '30/11/2026'], ['dang', 'TVV báo PH bổ sung', '1 vi phạm', 'mai', '03/12/2026', '', 'vpC5']);
    if (tra) b.push(['dang', 'GV sửa vi phạm', 'bị trả lại 1', 'khoa', '02/12/2026', '', 'vpC3', [['Vi phạm', '26/11/2026 · Thiếu bài tập Task 1'], ['Lý do', 'PH nói HV đã nộp qua email 26/11.']]]);
    if (daLe) { b[3] = ['dang', 'TVV trao đổi với PH', 'có lại hạn', 'mai', '05/12/2026', '', 'vpC2']; b.push(['xong', 'GV sửa vi phạm', { 'da-sua': 'đã sửa · gửi lại', 'da-giu': 'giữ nguyên', 'da-xoa': 'đã xoá vi phạm' }[S.vpSuaLe], 'khoa', '30/11/2026', '', 'vpC3']); }
  }
  b.forEach((x) => { if (x[2]) x[2] = x[2].replace(/ /g, '\u00a0'); });
  TUYEN[id] = { loai: 'Vi phạm', theo: [], buoc: b };
  return khoiTuyen(id, v.id).replace(/<button type="button" class="nut-i"[\s\S]*?<\/button>/g, '');
}

/* ---------- thân panel theo việc ---------- */
const PN30 = { ...PN };
PN['sos-cha'] = (v) => (!v.vp ? PN30['sos-cha'](v) : thanCha(v));
PN['da-thuc-hien'] = (v) => (!v.vp ? PN30['da-thuc-hien'](v) : { than: khoiVp(v) + `<div class="hang2">${tr('Ngày thực hiện', oNgay(''), { bb: 1 })}${tr('Người thực hiện', oChon('Trần Ngọc Hà'))}</div>${KQ(v, 'Ví dụ: Đã gặp HV sau giờ học')}${tuyenVp(v)}` });
PN['bao-ph'] = (v) => (!v.vp ? PN30['bao-ph'](v) : { tieu: `Trao đổi với PH · ${mang(v)[0].replace(/ /g, ' ')}`, than: khoiVp(v) + (S.vpXung ? tr('Kết quả / ghi chú', oDai('', 'kq-x', { ten: 'Kết quả / ghi chú', gt: 'Đã gọi mẹ HV 15:30. PH biết, hẹn nhắc HV nộp bù Task 1' })) : KQ(v, 'Ghi PH nói gì, hẹn gì')) + tuyenVp(v),
  luu: S.vpXung === true ? '<span class="luu loi" role="alert">Lần xử lý vừa được sửa (Trần Ngọc Hà · 15:42) — mở lại để xem bản mới. Chữ bạn gõ còn nguyên. <button type="button" class="nut nut-ma" data-vp="mo-lai">Mở lại</button></span>' : S.vpTraLan === 'da' ? '<span class="luu">Hạn dừng tới khi GVCN sửa xong</span>' : S.vpDaTra.length ? '<span class="luu">Hạn dừng tới khi GV sửa xong</span>' : '' });
PN['tra-lan'] = (v) => ({ tieu: `Sửa lần xử lý · ${mang(v)[0].replace(/ /g, ' ')}`, than: khoiVp(v) + tuyenVp(v), luu: '<span class="luu nhap">Chưa lưu</span>',
  phu: S.vpTlLan === 0 ? `<button type="button" class="nut nut-chinh" data-vp="lan-gui">${S.vpLanBac ? 'Gửi Head duyệt' : 'Lưu · gửi lại Phan Mai'}</button>` : '<button type="button" class="nut nut-chinh" data-vp="lan-giu">Giữ nguyên · báo Phan Mai</button>' });
PN['bao-ph-bs'] = (v) => ({ tieu: `Báo PH bổ sung · ${mang(v)[0].replace(/ /g, ' ')}`, than: khoiVp(v) + KQ(v, 'Ghi PH nói gì về vi phạm thêm') + tuyenVp(v) });
PN['tra-lai'] = (v) => (!v.vp ? PN30['tra-lai'](v) : thanTraLai(v));
PN['vp-duyet'] = (v) => thanDuyet(v);
function thanCha(v) {
  const r = { than: khoiVp(v) + tuyenVp(v) };
  if (HV_VP[v.id] === 'A' && S.vpX && !RO) {
    const n = chonA().length;
    r.phu = `<button type="button" class="nut" data-vp="xl">Thôi</button><button type="button" class="nut nut-chinh ${S.vpLuu === 'dang' ? 'dang-luu' : ''}" data-vp="luu" ${!n || S.vpLuu === 'dang' ? 'disabled' : ''}>${S.vpLuu === 'dang' ? 'Đang lưu…' : S.vpBac ? `Gửi Head duyệt · ${n} vi phạm` : `Lưu xử lý · ${n} vi phạm`}</button>`;
    r.luu = S.vpLuu === 'loi' ? '<span class="luu loi" role="alert">Chưa lưu được. Lựa chọn còn nguyên. <button type="button" class="nut nut-ma" data-vp="luu">Thử lại</button></span>' : S.vpLuu === 'dang' ? '<span class="luu dang">Đang lưu…</span>' : '<span class="luu nhap">Chưa lưu</span>';
  } else if (HV_VP[v.id] === 'C' && S.vpSuaLan && !RO) {
    r.phu = `<button type="button" class="nut" data-vp="lan-thoi">Thôi</button><button type="button" class="nut nut-chinh" data-vp="lan-gui">${S.vpLanBac ? 'Gửi Head duyệt' : 'Lưu thay đổi'}</button>`;
    r.luu = '<span class="luu nhap">Chưa lưu</span>';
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
  const da = /^da/.test(S.vpSuaLe || '');
  const r = { tieu: `Sửa vi phạm · ${mang(v)[0].replace(/ /g, ' ')}`, than: khoiVp(v) + tuyenVp(v) };
  if (da) r.luu = `<span class="luu da">✓ ${{ 'da-sua': 'Đã sửa · gửi lại Phan Mai', 'da-giu': 'Đã giữ nguyên · báo Phan Mai', 'da-xoa': 'Đã xoá vi phạm · báo Phan Mai' }[S.vpSuaLe]} <button type="button" class="nut nut-ma" data-vp="le" data-k="">Hoàn tác</button></span>`;
  else if (S.vpSuaLe) r.luu = '<span class="luu nhap">Chưa lưu</span>';
  return r;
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
const VIEC_C4 = { id: 'vpC4', ma: 'Y6b', n: 'ythuc', m: 'Vi phạm', viecTen: 'Sửa lần xử lý', lop: 'MB FT 101', hv: 'Phạm Gia Hân', bac: 'RP2', ct: 'Mai trả lại cả lần RP2', giu: 'ha', giao: 'mai', han: '2026-12-02', pn: 'tra-lan', cha: 'vpC', vp: 1 };
const VIEC_C5 = { id: 'vpC5', ma: 'B2', n: 'ythuc', m: 'Trao đổi với PH', viecTen: 'Báo PH bổ sung', lop: 'MB FT 101', hv: 'Phạm Gia Hân', bac: 'RP2', ct: '1 vi phạm', giu: 'mai', giao: 'ha', han: '2026-12-03', pn: 'bao-ph-bs', cha: 'vpC', bph: 1, vp: 1 };
const coViec = (o, co) => { const i = VIEC.findIndex((x) => x.id === o.id); if (co && i < 0) VIEC.push(o); if (!co && i >= 0) VIEC.splice(i, 1); };
ve = function () {
  coViec(VIEC_C4, S.vpTraLan === 'da' || S.viec === 'vpC4'); coViec(VIEC_C5, S.viec === 'vpC5');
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
    le: () => day({ vpSuaLe: k || null }, true),
    'le-gui': () => { const c = S.vpSuaLe; day({ vpSuaLe: 'da-' + c }, true); },
    'sua-lan': () => day({ vpSuaLan: true, vpLanTich: [], vpLanBac: 0, vpLsx: false, vpTepBo: [] }, true),
    'lan-thoi': () => day({ vpSuaLan: false, vpLanTich: [] }, true),
    'lan-cb': () => day({ vpLanTich: bo(S.vpLanTich, k) }, true),
    'lan-bac': () => day({ vpLanBac: +k }, true),
    'lan-tl': () => day({ vpTlLan: +k }, true),
    'lan-gui': () => { const them = S.vpLanTich.includes('c4'); const head = S.vpLanBac; day({ vpSuaLan: false }, true); baoToast(head ? 'Đã gửi Head duyệt · lần RP2 sửa' : S.viec === 'vpC4' ? `Đã sửa + gửi lại · Phan Mai có lại hạn${them ? ' · thêm 1 vi phạm' : ''}` : `Đã lưu lần RP2${them ? ' · thêm 1 vi phạm · Phan Mai nhận việc Báo PH bổ sung' : ''}`, 'Hoàn tác', () => day({ vpSuaLan: true }, true)); },
    'lan-giu': () => baoToast('Đã giữ nguyên lần RP2 · báo Phan Mai kèm lý do', 'Hoàn tác', () => {}),
    'tra-lan': () => day({ vpTraLan: 'form' }, true),
    'tra-lan-huy': () => day({ vpTraLan: null }, true),
    'tra-lan-gui': () => { day({ vpTraLan: 'da' }, true); baoToast('Đã trả lại cả lần RP2 · Trần Ngọc Hà nhận việc Sửa lần xử lý · hạn Trao đổi với PH dừng', 'Thu hồi', () => day({ vpTraLan: null }, true)); },
    'thu-hoi': () => { day({ vpTraLan: null }, true); baoToast('Đã thu hồi · việc Sửa lần xử lý của Trần Ngọc Hà đã gỡ'); },
    'tep-bo': () => { day({ vpTepBo: [...S.vpTepBo, k] }, true); baoToast(`Đã bỏ tệp ${k}`, 'Hoàn tác', () => day({ vpTepBo: S.vpTepBo.filter((x) => x !== k) }, true)); },
    'mo-lai': () => { day({ vpXung: 'mo' }, true); baoToast('Đã mở bản mới của lần xử lý · chữ bạn gõ còn nguyên'); },
  })[b.dataset.vp]();
}, true);
