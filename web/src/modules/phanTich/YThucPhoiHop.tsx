import { O_TRONG, ngayTep } from '@shared/domain/index.ts';
import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { Card, ErrorState, Skeleton, Th } from '../../ui/ui.tsx';
import { HangCon, HangNhom, MuiChev } from '../../ui/HangNhom.tsx';
import { TheDong, useDienThoai } from '../../ui/TheDong.tsx';
import { PhanTrang, usePhanTrang } from '../../ui/PhanTrang.tsx';
import { DINH_TRAI, DaiChiSo, DauThe, MAU_SO_VOI_TRUOC, NutXemToanBo, NutXuat, RongDau, SoO as OSo, VaoHangLoc, thamSoLoc, type PhamViPhanTich } from './dungChung.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { tenTepXuat } from './xuatV2.ts';
import {
  COT_XUAT_HV_CAN_CHU_Y, KHOA_LOAI_XU_LY, THANG, nhanKhoang, duongHoSoHocVien, nhanLoaiXuLy, nhanSoVoiTruoc, ngay, coViPhamLop,
  type DongHvCanChuY, type DongLopViPham, type YThucPhanTichKetQua, bacDu, bacNgan } from '@shared/domain/index.ts';
import { OTrong } from '../../ui/Nhan.tsx';

/**
 * Ý THỨC (PR-UX4, mockup 16 §5; PR-YT4 K1-25) — HAI danh sách: "Học viên cần chú ý" (em Quá hạn · Bắt buộc xử lý · Chờ QL duyệt, kèm bậc
 * hiện tại và bậc kế trên thang) và "Lớp nhiều vi phạm" (nói chuyện với GVCN). Phối hợp SOS ở Việc cần làm của GVCN nên không lặp ở đây.
 * Mọi số mở đúng danh sách bằng `/phan-tich/y-thuc/o` (G-10). Bảng "Xử lý theo loại" chỉ có trong ⤓ Xuất Excel (cuối hàng lọc).
 * V8-PT (khung B3): thẻ chỉ số đầu tab — HV cần chú ý đếm từ danh sách HV; Vi phạm · Chưa xử lý · Lớp có vi phạm CỘNG từ bảng Lớp (cùng số).
 * V8-PT-2: số thẻ bấm mở panel (`dong=tong` · `hv-can-chu-y`, chỉ gọi khi mở); 375: hai bảng thành thẻ `TheDong`, không cuộn ngang (mockup luật C1 — tab này không có khung 375).
 */
/* AUDIT-UI B10 (chủ SP 08/11, G8 "báo cáo thuần"): không cột trạng thái "Quá hạn" / ô "n quá hạn" — việc quá hạn đã ở Công việc; số lần chưa xử lý ở cột "Chưa xử lý". */

/** v24 (XM-3, chủ SP 24/11): số "HV cần chú ý" / "Lớp có vi phạm" KHÔNG mở panel lặp bảng — bấm thì cuộn tới bảng ngay dưới (số 0 mờ, không bấm). */
function SoCuon({ n, den, nhan }: { n: number; den: string; nhan: string }) {
  if (n <= 0) return <span className="font-medium text-faint">{n}</span>;
  return (
    <button type="button" className="so-bam appearance-none rounded border-0 bg-transparent p-0 cursor-pointer tabular-nums font-bold text-[color:var(--accent)] hover:bg-[color:var(--accent-soft)]"
      aria-label={t('{gt} — {ten}. Bấm để cuộn tới bảng', { gt: n, ten: nhan })}
      onClick={() => { const e = document.getElementById(den); e?.scrollIntoView({ behavior: 'smooth', block: 'start' }); e?.focus?.({ preventScroll: true }); }}>{n}</button>
  );
}

export function YThucPhoiHop(props: PhamViPhanTich & { tenLop: string | null }) {
  const demoDate = useNgayNghiepVu().homNay || null;
  const dienThoai = useDienThoai();
  const query = thamSoLoc(props);
  const { data, loading, error, reload } = useApi<YThucPhanTichKetQua>(`/phan-tich/y-thuc?${query}`, [query]);
  const nhanKy = nhanKhoang(props.khoang).chinh;
  const ptHv = usePhanTrang(data?.hvCanChuY.length ?? 0, query, t('HV'));
  const ptLop = usePhanTrang(data?.lop.length ?? 0, query, t('lớp'));
  const nguon = (dong: string, cot: string) => `/phan-tich/y-thuc/o?${query}&dong=${encodeURIComponent(dong)}&cot=${encodeURIComponent(cot)}`;
  const [mo, setMo] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!data) return;
    setMo(new Set(data.lop.slice(0, 1).map((l) => l.khoa)));    // mở sẵn lớp đứng đầu
  }, [data]);
  const doiMo = (khoa: string) => setMo((cu) => { const n = new Set(cu); if (n.has(khoa)) n.delete(khoa); else n.add(khoa); return n; });

  const branches = useApi<any[]>('/ref/branches');
  const tenChiNhanh = props.branchId ? branches.data?.find((b) => b.id === props.branchId)?.name ?? null : null;
  const tenLop = props.tenLop;   // K7-06: trang đã nạp `/ref/classes`

  async function xuatExcel() {
    if (!data || !demoDate) return;
    const XLSX = await import('xlsx');
    const moTa = [tenChiNhanh ?? t('Tất cả chi nhánh'), nhanKy, tenLop, t('dữ liệu đến {ngay}', { ngay: ngayTep(demoDate) })].filter(Boolean).join(' · ');
    const hv: (string | number)[][] = [
      [t('Học viên cần chú ý · {moTa}', { moTa })], [],
      COT_XUAT_HV_CAN_CHU_Y.map((c) => dich(c)),
      ...data.hvCanChuY.map((x) => [x.ten, x.email ?? '', x.lop ?? '', x.bac != null ? bacNgan(dich(x.bac)) : t('Chưa xử lý lần nào'), x.bacKe != null ? bacNgan(dich(x.bacKe)) : '', x.viPham, x.chuaXuLy,
        `${x.bienPhapGanNhat != null ? bacNgan(dich(x.bienPhapGanNhat)) : ''}${x.lanXuLyMoi ? ` ${t('(mới hơn: {ten} · {nhan})', { ten: bacNgan(dich(x.lanXuLyMoi.ten)), nhan: dich(x.lanXuLyMoi.nhan) })}` : ''}`, x.ngay ? ngay(x.ngay, demoDate) : '']),
    ];
    const dongLop = (x: DongLopViPham, thut: boolean): (string | number)[] => [
      `${thut ? '  ' : ''}${dich(x.nhan)}`, x.viPham, x.chuaXuLy, x.hvCoViPham, x.siSo ?? '', x.soVoiTruoc === null ? '—' : nhanSoVoiTruoc(x.soVoiTruoc).chu, x.gvcn ?? '',
    ];
    const lop: (string | number)[][] = [
      [t('Lớp nhiều vi phạm · {moTa}', { moTa })], [],
      [t('Lớp / nhóm vi phạm'), t('Vi phạm'), t('Chưa xử lý'), t('HV có vi phạm'), t('Sĩ số'), t('± kỳ trước'), 'GVCN'],
      ...data.lop.flatMap((x) => [dongLop(x, false), ...(x.con ?? []).map((c) => dongLop(c, true))]),
      ...(data.gom?.hang ?? []).flatMap((x) => [dongLop(x, false), ...(x.con ?? []).map((c) => dongLop(c, true))]),
    ];
    const pa: (string | number)[][] = [
      [t('Xử lý đã xong trong kỳ theo loại · {moTa}', { moTa })], [],
      [t('Loại xử lý'), t('Xong')],
      ...KHOA_LOAI_XU_LY.filter((k) => k !== 'loai-cu' || data.bienPhapTheoLoai[k]).map((k) => [bacNgan(nhanLoaiXuLy(k)), data.bienPhapTheoLoai[k] ?? 0]),
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(hv), t('HV cần chú ý'));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(lop), t('Lớp nhiều vi phạm'));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(pa), t('Xử lý theo loại'));
    XLSX.writeFile(wb, tenTepXuat({ bao: t('Ý thức'), cn: tenChiNhanh, ct: null, khoang: props.khoang, homNay: demoDate }));   // K7-19: cùng mẫu tên tệp 5 tab kia
  }

  const soVoi = (x: Pick<DongLopViPham, 'soVoiTruoc'>) => {
    const v = nhanSoVoiTruoc(x.soVoiTruoc);
    return <span className={`font-semibold tabular-nums ${MAU_SO_VOI_TRUOC[v.tone]}`}>{v.chu}</span>;
  };
  const gomSoVoi = { soVoiTruoc: data?.soVoiTruoc === null ? null : (data?.gom?.hang ?? []).reduce((s, x) => s + (x.soVoiTruoc ?? 0), 0) };
  const oLop = (x: DongLopViPham, con: boolean) => (
    <>
      <td className="text-center tabular-nums"><OSo giaTri={x.viPham} nguon={nguon(x.khoa, 'vi-pham')} tieuDe={t('{ten} · vi phạm', { ten: x.nhan })} /></td>
      <td className="text-center tabular-nums"><OSo giaTri={x.chuaXuLy} nguon={nguon(x.khoa, 'chua-xu-ly')} tieuDe={t('{ten} · chưa xử lý', { ten: x.nhan })} className={mauCx(x)} /></td>
      <td className="text-center tabular-nums">
        {/* N431 A3: số đứng đúng trục cột, "/sĩ số" treo bên phải (không đẩy số lệch). */}
        <span className="relative inline-block">
          <OSo giaTri={x.hvCoViPham} nguon={nguon(x.khoa, 'hv-co-vi-pham')} tieuDe={t('{ten} · học viên có vi phạm', { ten: x.nhan })} />
          {!con && x.siSo !== null && <span className="absolute left-full top-1/2 -translate-y-1/2 text-[13px] font-normal text-[color:var(--text-faint)]">/{x.siSo}</span>}
        </span>
      </td>
      <td className="text-center">{soVoi(x)}</td>
      <td className="truncate px-3 text-xs font-normal text-slate-300">{x.gvcn ?? ''}</td>
    </>
  );
  const tenLopCell = (x: DongLopViPham) => (
    <span className="block min-w-0 truncate">
      {x.classId ? <Link to={`/hoc-vien/lop/${x.classId}`} className="ten-ho-so" title={t('Mở hồ sơ lớp')}>{x.nhan}</Link> : x.nhan}
    </span>
  );

  /* PT-b (mockup v19 khung 6a): Chưa xử lý = đang chờ → hộp vàng; có phần quá hạn → đỏ (V22: chỉ màu). Bậc hiện tại › kế gộp một ô (XM-4). */
  const mauCx = (x: { chuaXuLy: number; quaHan?: number }) => (!x.chuaXuLy ? '' : x.quaHan ? 'text-bad' : 'text-soon');
  const bac = (x: DongHvCanChuY) => (
    <span className="text-[color:var(--text-dim)]">
      {x.bac != null ? <b className="font-semibold text-slate-200">{bacDu(dich(x.bac))}</b> : <span className="text-faint">{t('Chưa xử lý lần nào')}</span>}
      {x.bacKe && <> › <span className="whitespace-nowrap">{bacDu(dich(x.bacKe))}</span></>}
    </span>
  );

  /* ---------------- 375: một thẻ mỗi dòng, cùng thứ tự cột với bảng (`TheDong`). */
  const theHv = (x: DongHvCanChuY) => (
    <TheDong key={x.studentId}
      dau={<Link to={duongHoSoHocVien(x.studentId, { tab: 'y-thuc' })} className="ten-hv ten-ho-so min-w-0">{x.ten}</Link>}
      dong={[
        { nhan: t('Lớp'), noiDung: x.lop ?? O_TRONG },
        { nhan: t('Vi phạm'), noiDung: <OSo giaTri={x.viPham} nguon={nguon(`hv:${x.studentId}`, 'vi-pham')} tieuDe={t('{ten} · vi phạm', { ten: x.ten })} /> },
        { nhan: t('Chưa xử lý'), noiDung: <OSo giaTri={x.chuaXuLy} nguon={nguon(`hv:${x.studentId}`, 'chua-xu-ly')} tieuDe={t('{ten} · chưa xử lý', { ten: x.ten })} className={mauCx(x)} /> },
        { nhan: t('Bậc'), noiDung: bac(x) },
        { nhan: t('Lần gần nhất'), noiDung: <>{x.bienPhapGanNhat ? `${bacDu(dich(x.bienPhapGanNhat))}${x.ngay ? ` · ${ngay(x.ngay, demoDate)}` : ''}` : !x.lanXuLyMoi && <OTrong />}
          {x.lanXuLyMoi && <div className="text-muted">{bacDu(dich(x.lanXuLyMoi.ten))} · {dich(x.lanXuLyMoi.nhan)}</div>}</> },
      ]} />
  );
  const theLop = (x: DongLopViPham) => {
    const coCon = !!x.con?.length, dangMo = mo.has(x.khoa);
    return (
      <TheDong key={x.khoa} dau={<span className="font-semibold">{tenLopCell(x)}</span>}
        hanhDong={coCon && (
          <button type="button" aria-expanded={dangMo} aria-label={`${x.nhan} — ${t('Mở theo nhóm')}`} onClick={() => doiMo(x.khoa)}
            className="-my-2.5 inline-flex min-h-[44px] cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-[13px] font-medium text-[color:var(--accent)]">
            {t('{n} nhóm', { n: x.con!.length })}<MuiChev noi nho mo={dangMo} />
          </button>
        )}
        dong={[
          { nhan: t('Vi phạm'), noiDung: <OSo giaTri={x.viPham} nguon={nguon(x.khoa, 'vi-pham')} tieuDe={t('{ten} · vi phạm', { ten: x.nhan })} /> },
          { nhan: t('Chưa xử lý'), noiDung: <OSo giaTri={x.chuaXuLy} nguon={nguon(x.khoa, 'chua-xu-ly')} tieuDe={t('{ten} · chưa xử lý', { ten: x.nhan })} className={mauCx(x)} /> },
          { nhan: t('HV có vi phạm'), noiDung: <><OSo giaTri={x.hvCoViPham} nguon={nguon(x.khoa, 'hv-co-vi-pham')} tieuDe={t('{ten} · học viên có vi phạm', { ten: x.nhan })} />{x.siSo !== null && <span className="text-slate-400">/{x.siSo}</span>}</> },
          { nhan: t('± kỳ trước'), noiDung: soVoi(x) },
          ...(x.gvcn ? [{ nhan: t('GVCN'), noiDung: x.gvcn }] : []),
          ...(dangMo ? (x.con ?? []).map((c) => ({ nhan: dich(c.nhan), noiDung: <><OSo giaTri={c.viPham} nguon={nguon(c.khoa, 'vi-pham')} tieuDe={t('{ten} · vi phạm', { ten: `${x.nhan} · ${c.nhan}` })} /> <span className="text-faint">· {t('{n} chưa xử lý', { n: c.chuaXuLy })}</span></> })) : []),
        ]} />
    );
  };

  const bang1 = (rows: DongHvCanChuY[]) => (
    <div className="table-scroll bang-dinh">   {/* P3 UI-CHUNG: danh sách HV cần chú ý cả chi nhánh — đầu cột dính */}
      <table className="w-full text-sm" style={{ tableLayout: 'fixed', minWidth: 930 }}>
        <colgroup><col style={{ width: '20%' }} /><col style={{ width: '12%' }} /><col style={{ width: '9%' }} /><col style={{ width: '9%' }} /><col style={{ width: '26%' }} /><col /></colgroup>
        <thead>
          <tr>
            <Th className="sticky-col">{t('Học viên')}</Th><Th>{t('Lớp')}</Th>
            <Th align="center">{t('Vi phạm')}</Th><Th align="center">{t('Chưa xử lý')}</Th>
            <Th>{t('Bậc · hiện tại › kế')}</Th>
            <Th>{t('Lần xử lý gần nhất')}</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.studentId} className="row-hover [&>td]:h-12">
              <td className="td sticky-col"><Link to={duongHoSoHocVien(x.studentId, { tab: 'y-thuc' })} className="ten-ho-so">{x.ten}</Link></td>
              <td className="td text-slate-300">{x.lop ?? ''}</td>
              <td className="td text-center tabular-nums"><OSo giaTri={x.viPham} nguon={nguon(`hv:${x.studentId}`, 'vi-pham')} tieuDe={t('{ten} · vi phạm', { ten: x.ten })} /></td>
              <td className="td text-center tabular-nums"><OSo giaTri={x.chuaXuLy} nguon={nguon(`hv:${x.studentId}`, 'chua-xu-ly')} tieuDe={t('{ten} · chưa xử lý', { ten: x.ten })} className={mauCx(x)} /></td>
              <td className="td">{bac(x)}</td>
              <td className="td whitespace-normal text-slate-300">
                {x.bienPhapGanNhat ? `${bacDu(dich(x.bienPhapGanNhat))}${x.ngay ? ` · ${ngay(x.ngay, demoDate)}` : ''}` : !x.lanXuLyMoi && <OTrong />}
                {x.lanXuLyMoi && <div className={x.bienPhapGanNhat ? 'text-xs text-muted' : ''}>{bacDu(dich(x.lanXuLyMoi.ten))} · {dich(x.lanXuLyMoi.nhan)}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const cachChon = (
    <>
      <p className="m-0">{t('HV có vi phạm quá hạn, Bắt buộc xử lý (≥ 3 vi phạm trong 2 tuần) hoặc Chờ Head duyệt.')}</p>
      {/* GD-12a (⑨ Y2, R9.2): giải thích từng cột (trước ở `title` tiêu đề cột) + thang là danh sách viết tắt VIẾT HOA (lời 35, 36). */}
      <dl className="m-0 space-y-1">
        {([[t('Vi phạm'), t('Trong khoảng đang lọc')], [t('Chưa xử lý'), t('Mới · Cần xử lý · Quá hạn (Đã ghi nhận không tính)')],
          [t('Bậc · hiện tại › kế'), t('Bậc cao nhất đã xử lý › lần bắt buộc kế tiếp; WL3 cần Head duyệt')],
          [t('Lần xử lý gần nhất'), t('Lần đã xong gần nhất; lần chờ duyệt / bị từ chối ở dòng dưới')]] as const).map(([c, g]) => (
          <div key={c}><dt className="inline font-semibold text-slate-200">{c}: </dt><dd className="m-0 inline">{g}</dd></div>
        ))}
      </dl>
      <p className="m-0">{t('Thang (bậc kế):')}</p>
      <ol className="m-0 list-decimal space-y-0.5 pl-5">
        {[...THANG, 'report_tiep'].map((k) => <li key={k}>{nhanLoaiXuLy(k)}</li>)}
      </ol>
      <p className="m-0">{t('Lộ trình RF: RP1 › WL1 › RP2 + M › WL2 › RP 3.1… Số của RP1 cộng vào dòng RP 1.1, RP2 + M cộng vào dòng RP 2.1 + M.')}</p>
      <p className="m-0">{t('Đề xuất ngoài thang (WL3 · Meeting · Đình chỉ · Khác) cần Head duyệt, không đổi bậc.')}</p>
    </>
  );

  /** Thẻ chỉ số: lớp = mọi dòng lớp của bảng (cả nhóm "lớp khác") — tổng cột = số trên thẻ. */
  const chiSo = (d: YThucPhanTichKetQua) => {
    const lop = [...d.lop, ...(d.gom?.hang ?? [])].filter(coViPhamLop);   // S3-1: hàng chỉ có vi phạm kỳ trước không là "Lớp có vi phạm"
    const cong = (k: 'viPham' | 'chuaXuLy' | 'hvCoViPham') => lop.reduce((s, x) => s + x[k], 0);
    const viPham = cong('viPham');
    const hv = cong('hvCoViPham');
    const siSo = lop.length && lop.every((x) => x.siSo !== null) ? lop.reduce((s, x) => s + (x.siSo ?? 0), 0) : null;
    const dem = (n: DongHvCanChuY['nhom']) => d.hvCanChuY.filter((x) => x.nhom === n).length;
    const nhom = [
      dem('bat_buoc') && t('{n} bắt buộc xử lý', { n: dem('bat_buoc') }),
      dem('cho_duyet') && t('{n} chờ Head duyệt', { n: dem('cho_duyet') }),
    ].filter(Boolean).join(' · ');
    return (
      <DaiChiSo ds={[
        { ten: t('HV cần chú ý'), ky: t('hôm nay'), gt: <SoCuon n={d.hvCanChuY.length} den="yt-hv" nhan={t('HV cần chú ý')} />, mau: nhom || undefined },
        { ten: t('Vi phạm'), ky: t('trong kỳ'), gt: <OSo giaTri={viPham} nguon={nguon('tong', 'vi-pham')} tieuDe={t('Vi phạm')} vung="chi-so" />, mau: d.soVoiTruoc === null ? undefined : `${nhanSoVoiTruoc(d.soVoiTruoc).chu} ${t('so kỳ trước')}` },
        /* AUDIT-1611 P1-08: "Chưa xử lý" = hiện tại (mọi vi phạm còn mở, như Công việc) — cùng tập bảng lớp + bảng học viên; "trong kỳ" chỉ cho Vi phạm. */
        { ten: t('Chưa xử lý'), ky: t('hiện tại'), gt: <OSo giaTri={cong('chuaXuLy')} nguon={nguon('tong', 'chua-xu-ly')} tieuDe={t('Chưa xử lý')} vung="chi-so" />, mau: t('vi phạm') },   // PT-GON (M3): "trên n vi phạm" = ô Vi phạm ngay cạnh; B10 mockup: dòng phụ đơn vị
        { ten: t('Lớp có vi phạm'), gt: <SoCuon n={lop.length} den="yt-lop" nhan={t('Lớp có vi phạm')} />, mau: siSo ? `${hv}/${t('{n} HV', { n: siSo })}` : hv ? t('{n} HV', { n: hv }) : undefined },
      ]} />
    );
  };

  return (
    <div className="space-y-3">
      <VaoHangLoc o="phai">
        <NutXuat nhan={t('Xuất Excel')} tat={!demoDate || !data} onClick={xuatExcel} />
      </VaoHangLoc>
      {error ? <Card><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></Card>
        : loading || !data ? <Card><Skeleton rows={6} /></Card>
        : data.scopeEmpty ? <Card bodyClass="p-0"><RongDau chu={t('Bạn chưa được cấp phạm vi nào')} /></Card>
        : (
          <>
            {chiSo(data)}
            <div id="yt-hv" className="scroll-mt-24"><Card bodyClass="p-0">
              <DauThe ten={t('Học viên cần chú ý')} dem={t('{n} HV', { n: data.hvCanChuY.length })} cachTinh={cachChon} />
              {data.hvCanChuY.length === 0
                ? <RongDau chu={t('Không có học viên nào cần chú ý trong {ky}', { ky: nhanKy })} nut={<NutXemToanBo />} />
                : <><div ref={ptHv.thanh.dauBang} />{dienThoai ? ptHv.cat(data.hvCanChuY).map(theHv) : bang1(ptHv.cat(data.hvCanChuY))}<div className="px-3"><PhanTrang {...ptHv.thanh} duoi /></div></>}
            </Card></div>
            <div id="yt-lop" className="scroll-mt-24"><Card bodyClass="p-0">
              <DauThe ten={t('Lớp nhiều vi phạm')} dem={t('{n} lớp', { n: [...data.lop, ...(data.gom?.hang ?? [])].filter(coViPhamLop).length })} cachTinh={(
                <dl className="m-0 space-y-1">
                  <div>{t('xếp theo vi phạm chưa xử lý')}</div>
                  <div><dt className="inline font-semibold text-slate-200">{t('HV có vi phạm')}: </dt><dd className="m-0 inline">{t('Học viên có vi phạm / sĩ số lớp')}</dd></div>
                  <div><dt className="inline font-semibold text-slate-200">{t('± kỳ trước')}: </dt><dd className="m-0 inline">{t('So với khoảng cùng độ dài liền trước')}</dd></div>
                </dl>
              )} />   {/* PT-GON (M4): cách xếp vào ⓘ */}
              {data.lop.length === 0 && !data.gom
                ? <RongDau chu={t('Chưa có vi phạm nào trong {ky}', { ky: nhanKy })} nut={<NutXemToanBo />} />
                : (
                  <>
                  <div ref={ptLop.thanh.dauBang} />
                  {dienThoai ? (
                    <>
                      {ptLop.cat(data.lop).map(theLop)}
                      {data.gom && (
                        <>
                          <button type="button" aria-expanded={mo.has('gom')} onClick={() => doiMo('gom')}
                            className="flex min-h-[44px] w-full cursor-pointer items-center gap-2 border-0 border-t border-[color:var(--line)] bg-transparent px-3 py-2 text-left text-[13px] text-[color:var(--text-dim)]">
                            {t('{n} lớp khác · ≤ 2 vi phạm, đã xử lý hết', { n: data.gom.soLop })}<span className="ml-auto">{soVoi(gomSoVoi)}</span><MuiChev noi nho mo={mo.has('gom')} />
                          </button>
                          {mo.has('gom') && data.gom.hang.map(theLop)}
                        </>
                      )}
                    </>
                  ) : (
                  <div className="table-scroll">
                    <table className="w-full text-sm" style={{ tableLayout: 'fixed', minWidth: 640 }}>
                      <colgroup><col style={{ width: '27%' }} /><col style={{ width: 100 }} /><col style={{ width: 100 }} /><col style={{ width: 100 }} /><col style={{ width: 100 }} /><col style={{ width: '23%' }} /></colgroup>
                      <thead>
                        <tr>
                          <Th className="sticky-col">{t('Lớp / nhóm vi phạm')}</Th><Th align="center">{t('Vi phạm')}</Th><Th align="center">{t('Chưa xử lý')}</Th>
                          <Th align="center">{t('HV có vi phạm')}</Th>
                          <Th align="center">{t('± kỳ trước')}</Th><Th>{t('GVCN')}</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {ptLop.cat(data.lop).map((x) => (
                          <Fragment key={x.khoa}>
                            <HangNhom mo={mo.has(x.khoa)} onMo={() => doiMo(x.khoa)} nhan={x.nhan} tieuDe={tenLopCell(x)} className={`${DINH_TRAI} [&>td]:h-11`}>{oLop(x, false)}</HangNhom>
                            {mo.has(x.khoa) && x.con?.map((c) => (
                              <HangCon key={c.khoa} className={`${DINH_TRAI} [&>td]:h-[38px]`}><td>{dich(c.nhan)}</td>{oLop(c, true)}</HangCon>
                            ))}
                          </Fragment>
                        ))}
                        {data.gom && (
                          <Fragment>
                            <HangNhom mo={mo.has('gom')} onMo={() => doiMo('gom')} nhan={t('lớp khác')} soCotDau={4} className={`${DINH_TRAI} [&>td]:h-11`}
                              tieuDe={<span className="block truncate text-slate-300">{t('{n} lớp khác · ≤ 2 vi phạm, đã xử lý hết', { n: data.gom.soLop })}</span>}>
                              {/* AUDIT-2111 B2-05: dòng gộp có ± (Σ các lớp gộp) — cộng cột ± ra đúng thẻ "so kỳ trước". */}
                              <td className="text-center">{soVoi(gomSoVoi)}</td><td />
                            </HangNhom>
                            {mo.has('gom') && data.gom.hang.map((x) => (
                              <HangCon key={x.khoa} className={`${DINH_TRAI} [&>td]:h-[38px]`}><td>{tenLopCell(x)}</td>{oLop(x, false)}</HangCon>
                            ))}
                          </Fragment>
                        )}
                      </tbody>
                    </table>
                  </div>
                  )}
                  <div className="px-3"><PhanTrang {...ptLop.thanh} duoi /></div>
                  </>
                )}
            </Card></div>
          </>
        )}
    </div>
  );
}
