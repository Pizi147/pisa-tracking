/* Trang hv (Hồ sơ HV rút gọn, để thử mở rồi quay lại) + mẫu dùng bộ phận. Không phải phương án. */
PA.them({ ma: 'hv', trang: 'hv', ten: 'Hồ sơ HV (rút gọn)', an: true,
  ve(goc, tt) {
    const h = DL.hv(tt.hv); if (!h) { goc.innerHTML = BP.rong('Không thấy HV này.', BP.veLai('Quay lại')); return; }
    const l = DL.lop(h.lop), ft = DL.laFt(h), lu = l.luots.filter((x) => h.diem[x.ma]), tvv = tt.vai === 'tvv' || tt.vai === 'leader';
    const e = BP.esc, o = (n, v) => `<div><dt class="phu">${n}</dt><dd>${v}</dd></div>`;
    goc.innerHTML = `<div class="trang cot" style="gap:20px"><div>${BP.veLai(tt.goc ? 'Quay lại' : 'Học viên & Lớp')}</div>
      <div class="hang xuong">${BP.avatar(h.ten, 'to')}<h1 class="h1">${e(h.ten)}</h1>${BP.sos(DL.sos(h), h.id)}${h.tt === 'tam-dung' ? BP.chip('Tạm dừng', 'soon') : ''}</div>
      <dl class="hang xuong" style="gap:12px 40px;align-items:flex-start">${o('Lớp', e(l.ma))}${o('TVV', e(DL.tenNguoi(h.tvv)))}${o('Target', ft ? h.target.O.toFixed(1) : e(h.target.chu))}${o('Thi thật', h.thi.ngay ? BP.ngay(h.thi.ngay) : e(DL.TT_THI[h.thi.tt]))}${tvv ? o('Phụ huynh', h.lienHe.sdt ? `${e(h.lienHe.ten)} · ${h.lienHe.sdt}` : '<span class="do">Chưa có</span>') : ''}</dl>
      <section class="the">${lu.length ? BP.bang([{ ten: 'Lượt' }, ...DL.KY.map((k) => ({ ten: DL.tenKy(k, h), kieu: 'giua' })), { ten: ft ? 'Overall' : 'Tổng', kieu: 'giua' }], lu.map((x) => ({ o: [`<b>${x.ma}</b> <span class="phu">${x.tuan}</span>`, ...DL.KY.map((k) => BP.diem(DL.diemKy(h, x.ma, k), { dat: DL.dat(h, x.ma, k) })), BP.diem(DL.overall(h, x.ma), { pt: !ft })] }))) : BP.rong('Chưa có điểm')}</section></div>`;
  } });
