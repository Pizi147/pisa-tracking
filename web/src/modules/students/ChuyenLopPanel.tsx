import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, invalidate } from '../../lib/api.ts';
import { useApi, type ApiState } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Khoi, KhungPanel, Truong } from '../../ui/KhungPanel.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { ErrorState, LoiTaiNho, NutChon, Skeleton } from '../../ui/ui.tsx';
import { ChonLop, type LopChon } from '../../ui/ChonLop.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { kemGiao, useHopGiaoViec } from '../../ui/HopGiaoViec.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { KHOI_VANG, OResetBac, OTuan, OTuanBatDau } from '../classes/chuyenLopChung.tsx';
import { ClassCreatePanel } from '../classes/ClassCreatePanel.tsx';
import { useViecVuaSinh } from '../congViec/khoVuaSinh.ts';
import { hoanTacHangLoat } from './hangLoatEm.ts';
import { dich as dichChu, t } from '@shared/i18n/index.ts';
import { O_TRONG,
  CHU_CHUYEN_LOP, TOI_DA_NHIEU_EM, canHoiTarget, kindCuaBac, nhanLoaiXuLy, chonGuiNhieuEm, docOTarget, chuTuanHoc, chuTyLeXetLai, nguongThuongHienTai, dsLoi, hanBanGiaoLenh, hanTruocTuanVao, kyHieuLop, laChuyenNgay,
  CP_THEO_LOP_MOI, mondayOfDate, ngay, nhanTuanBatDau, phuLopDich, thuNgay, tomTatChuyenEm, tuanChonDuoc, tuanHopLe, tuanLich, tuanXemTruoc, khiChuyenTheoTuan, tuanVaoLopMacDinh, chiaTheoHan, gopViecSeGiao, nguoiNhan, xepViecSeGiao, type LoiTruong, type LuatTruong, type ViecSeGiao, type ViecSinh, type MucTieuLenh, bacDu, khoaViecSinh } from '@shared/domain/index.ts';
import { hanDuyetNgay, quyCheChuyenLop, TEN_VIEC_NHAN_TIN, tenMon } from '@shared/domain/index.ts';

type LopDich = {
  id: number; code: string; chiNhanhId: number; branchCode: string | null; ma: string | null; ft: boolean; route: string | null;
  tenChuongTrinh: string | null; tuan: string | null; /** Đợt 9: đang ở tuần cuối khoá. */ tuanCuoi?: boolean; gvcn: string | null; siSo?: number;
};
type LopDichData = { lop: LopDich[]; nguon: { ft: boolean; tuCuoiKhoa: boolean; coTheChon?: boolean; ma?: string | null; /** N36: chỉ khi hỏi `bac=1` (form Đề xuất). */ bacYThuc?: number } };
type LenhCho = { id: number; huong: string; lopDichId: number | null; tuan: string; mucTieu: MucTieuLenh | null; lyDo: string | null; loi: string | null; hanGvcn?: string | null; resetBac?: boolean; /** N286: Head chốt — chỉ xem, câu chỉ đường. */ khoa?: string | null };
type CaseDoiGv = { mon: string | null; cu: string; moi: string | null };
export type XemChuyenLopData = {
  hienTai: { lop: { id: number; code: string }; ma: string | null; ft: boolean; chiNhanhId: number; route: string | null; tuanHoc: { tuan: number | null; tong: number | null; dangDung: boolean } | null };
  lenh: LenhCho | null; /** N291 B3: đề xuất của GVCN đang chờ duyệt → điền sẵn. */ deXuat?: { lopDichId: number | null; tuan: string | null; lyDo: string | null; nguoi: string | null } | null; tuanChon: string[]; today: string; tuanFinal?: string | null; boiCanh?: string | null;
  /** PR-CL (B3): null khi chưa chọn lớp. */
  /** PR-88 (N295 ㉔): mốc quyết định lúc mở panel. */ moc?: string;
  huong: string | null; targetSan: MucTieuLenh | null; datKck: boolean; khiChuyen: string[]; mt0?: { tuXep: string | null; theoTuan?: Record<string, string> } | null; canhBao: boolean; tuLopThuong: string | null;
  /** Luật lộ trình của lớp đang chọn — `giu` = cùng chương trình, lộ trình + bài dở đi theo em (OV-13l). */
  luat?: { khoa: 'giu' | 'dong-mo' } | null;
  /** N36: bậc vi phạm hiện tại (em đang ở lộ trình lớp thường; FT = 0). */
  bacYThuc?: number;
  /** Rà #1879: lớp đang chọn KHÁC gợi ý Cuối khoá → Lý do bắt buộc (máy chủ tính như lúc ra lệnh); còn lại Lý do tuỳ chọn (N56 ②). */
  canLyDo?: boolean;
  /** LPB-2b: người nhận ba việc tự giao khi lưu lệnh (máy chủ, cùng GET). */
  /** 43b: Case sang người khác khi chuyển; `moi` null = lớp mới chưa có GV, người cũ giữ. */
  caseDoiGv?: CaseDoiGv[];
  seGiao?: { banGiao: string | null; /** PR-18 (K4-05): false = lớp nguồn chưa có GVCN, Head nhận việc. */ banGiaoGvcn?: boolean; /** PR-08 B3-11: lệnh có sẵn, Bàn giao đã xác nhận. */ banGiaoXong?: boolean; banGiaoMon: string[]; baoPh: { ten: string | null; vai: 'TVV' | 'Lead TVV' | 'Head' }; nhanTin: string | null; /** N563: BPXL chỉ có tin nếu chuyển ngay. */ tinNgay?: string | null; /** N430: hạn việc của BPXL (máy chủ tính, không theo tuần chọn). */ hanNhanTin: string | null; han: string; /** N367: tuần → việc thật sẽ sinh nếu lưu. */ viecGiao?: Record<string, ViecSeGiao[]>; /** Đợt 71l: bỏ Cần bàn giao mà tuần đó vẫn sinh ("Báo lại" cho PH). */ baoLai?: Record<string, ViecSeGiao[]> } | null;
};

/**
 * LPB-2b (mockup v28 L1a / L1b): "Sau khi lưu · việc tự giao" — ba hàng việc · người nhận · hạn. "Ngay hôm nay" không sinh việc Trao đổi với PH / Nhận thông tin (chủ SP 26/11):
 * còn hàng Bàn giao, hàng Trao đổi với PH khi PH đang tin điều khác (Đợt 71l) + một câu nói rõ điều đó.
 */
type MotSeGiao = { g: NonNullable<XemChuyenLopData['seGiao']>; hanBanGiao: string; /** Tuần đang chọn: hạn thật của việc sẽ sinh (máy chủ, cùng nguồn hộp báo). */ viec?: ViecSeGiao[]; /** Việc vẫn sinh khi bỏ Bàn giao. */ baoLai?: ViecSeGiao[]; /** Quyết định đang chờ đã tắt Bàn giao, lượt này chưa bấm ô → giữ tắt. */ tat?: boolean };
/** Tuần xa hơn các tuần máy chủ dựng sẵn → gửi kèm lúc xem trước. */
const thamTuanXa = (tuan: string, homNay: string | null) => (homNay && tuanHopLe(tuan, homNay) && !tuanXemTruoc(homNay).includes(tuan) ? `&tuan=${tuan}` : '');
/** Xem trước chưa có tuần đang chọn: chưa biết sẽ giao việc gì, KHÔNG coi là "không giao". Tuần đã qua (đề xuất cũ) thì để máy chủ từ chối. */
const thieuTuan = (g: XemChuyenLopData['seGiao'], tuan: string, homNay: string | null) => !!g && !!homNay && tuanHopLe(tuan, homNay) && !g.viecGiao?.[tuan];
/** PR-88 (N295 ㉔): người khác vừa đổi quyết định lúc panel đang mở. Không có `moc` = HV đã sang lớp → không lưu đè được. */
type Trung = { chu: string; moc?: string; theDong?: boolean; cuaToi?: CuaToi };
const docTrung = (e: any): Trung | null => (e?.details?.trung ? { chu: loiMayChu(e), moc: e.details.moc, theDong: e.details.theDong, cuaToi: e.details.cuaToi } : null);
/** Đợt 22c Việc 12: quyết định mới nhất là của chính mình (máy chủ, `mocChuyen.ts`). `dao` = mã Hoàn tác của lượt đã lưu. */
type CuaToi = { lopDichId: number | null; tuan: string; lyDo: string | null; mucTieu: MucTieuLenh | null; resetBac: boolean; /** Vắng = web tự bỏ Bàn giao, không so. */ banGiao?: boolean; cuoiKhoa: boolean; yeuCau: number | null; daChuyen: boolean; dao: number | null };
type NoiDungGui = { toClassId: number | null; tuan: string; lyDo: string; mucTieu?: MucTieuLenh; resetBac?: boolean; banGiao?: boolean; theoCuoiKhoa?: boolean };
/** Lần gửi trước đã lưu nhưng rớt mạng lúc trả lời: quyết định của mình trùng nội dung vừa gửi. Ô không gửi thì bỏ qua (máy chủ tự điền); lệch một ô → vẫn báo như người khác sửa. */
export const daLuuRoi = (c: CuaToi | undefined, g: NoiDungGui): c is CuaToi => !!c && c.lopDichId === g.toClassId && c.tuan === g.tuan && (c.lyDo ?? '') === g.lyDo
  && ([['mucTieu', c.mucTieu], ['resetBac', c.resetBac], ['banGiao', c.banGiao], ['theoCuoiKhoa', c.cuoiKhoa]] as const).every(([k, v]) => v === undefined || g[k] === undefined || g[k] === v);
/** Không có câu trả lời của web (mất mạng, cổng quá giờ, trả dữ liệu lạ): máy chủ có thể đã lưu → không nói "chưa chuyển". */
export const chuaRo = (e: any): boolean => !e?.status || e.status < 300 || e.status === 502 || e.status === 504;
/** N291 A: nhiều HV → mỗi người nhận một lần, kèm số HV khi người nhận khác nhau. */
const gopNguoi = (ds: (string | null)[]): string | null => {
  const dem = new Map<string, number>();
  for (const x of ds) dem.set(x ?? O_TRONG, (dem.get(x ?? O_TRONG) ?? 0) + 1);
  return dem.size > 1 ? [...dem].map(([x, n]) => `${x} (${t('{n} HV', { n })})`).join(', ') : ds[0];
};

function SeGiao({ ds, thuc, ngayNay, hanVao, tao, onTao, disabled }: { ds: MotSeGiao[]; /** N401 ④: panel duyệt (một HV) không mở hộp báo nữa → bảng kể đúng các việc sẽ sinh. */ thuc?: boolean; ngayNay: boolean; /** N333: hạn Trao đổi với PH theo tuần đang chọn. */ hanVao: string | null; tao: boolean; onTao: (v: boolean) => void; disabled?: boolean }) {
  const tenNhan = (v: ViecSeGiao) => nguoiNhan(v).map((n) => `${dichChu(n.vai)} ${dichChu(n.ten)}`.trim()).join(', ');
  /** GVCN và GV bộ môn có thể khác hạn → mỗi hạn một dòng (b12). */
  const dongHan = (viec: string, ds1: { x: MotSeGiao; ai: string | null; han: string | null }[]) => chiaTheoHan(ds1.map(({ x, ai, han }) => ({ ai, han, viec: han ? x.viec?.filter((v) => v.viec === viec) ?? [] : [] })), tenNhan)
    .map((d): [string, string | null, string | null] => [dichChu(viec), gopNguoi(d.ai), d.han && ngay(d.han)]);
  const nguoiBg = ({ g, tat }: MotSeGiao) => tat ? t('Không tạo') : `${[...(g.banGiao ? [g.banGiaoGvcn ? t('GVCN {ten}', { ten: g.banGiao }) : t('Head {ten} (lớp chưa có GVCN)', { ten: g.banGiao })] : []), ...g.banGiaoMon.map((x) => t('GV {ten}', { ten: x }))].join(', ')}${g.banGiaoXong ? ` · ${t('đã xác nhận')}` : ''}`;
  const viecThuc = thuc && tao ? ds[0].viec : undefined;
  /** HV có việc Trao đổi với PH thật khi chuyển hôm nay, hoặc khi bỏ Bàn giao. */
  const cuaPh = ds.map((x) => ({ x, v: (tao && !x.tat ? x.viec : x.baoLai)?.find((v) => v.viec === 'Trao đổi với PH') }));
  const hangPh = () => { const co = cuaPh.flatMap(({ x, v }) => (v ? [{ x: { ...x, viec: [v] }, ai: tenNhan(v), han: v.han }] : [])); return co.length ? dongHan('Trao đổi với PH', co) : []; };
  const hang: [string, string | null, string | null][] = viecThuc ? [
    /* Ô tích luôn ở hàng đầu: không có việc Bàn giao mới thì vẫn còn hàng này. */
    ...(viecThuc.some((v) => v.viec === 'Bàn giao') ? [] : [[t('Bàn giao'), ds[0].g.banGiaoXong ? nguoiBg(ds[0]) : t('Không có việc mới'), null] as [string, string, null]]),
    ...xepViecSeGiao(viecThuc).map((v): [string, string, string] => [dichChu(v.viec), tenNhan(v), ngay(v.han)]),
  ] : [
    ...(tao ? dongHan('Bàn giao', ds.map((x) => ({ x, ai: nguoiBg(x), han: x.tat || x.g.banGiaoXong ? null : x.hanBanGiao }))) : [[t('Bàn giao'), t('Không tạo'), null] as [string, string, null]]),
    /* Tắt Bàn giao: hai người này chỉ nhận tin, không có việc (chủ SP 07/12, máy chủ `baoKhongBanGiao`). */
    ...(ngayNay ? hangPh() : ([
      ['Trao đổi với PH', ({ g }) => (g.baoPh.ten ? `${g.baoPh.vai} ${g.baoPh.ten}` : null), () => hanVao],
      [TEN_VIEC_NHAN_TIN.chuyen_lop, ({ g }) => (g.nhanTin ? `CVXL ${g.nhanTin}` : null), ({ g, viec }) => viec?.find((v) => v.viec === TEN_VIEC_NHAN_TIN.chuyen_lop)?.han ?? g.hanNhanTin],
    ] as [string, (x: MotSeGiao) => string | null, (x: MotSeGiao) => string | null][]).flatMap(([viec, ai, han]): [string, string | null, string | null][] => {
      if (tao) return dongHan(viec, ds.map((x) => ({ x, ai: ai(x), han: han(x) })));
      const chiTin = viec === 'Trao đổi với PH' ? cuaPh.filter(({ v }) => !v).map(({ x }) => x) : ds, nguoi = chiTin.length ? gopNguoi(chiTin.map(ai)) : null;
      return [...(viec === 'Trao đổi với PH' ? hangPh() : []), ...(chiTin.length ? [[dichChu(viec), nguoi && t('Chỉ báo tin: {ten}', { ten: nguoi }), null] as [string, string | null, null]] : [])];
    })),
  ];
  const tin = ngayNay ? gopNguoi(ds.map(({ g }) => (g.tinNgay ? `CVXL ${g.tinNgay}` : null))) : null;
  if (tin) hang.push([dichChu(TEN_VIEC_NHAN_TIN.chuyen_lop), t('Chỉ báo tin: {ten}', { ten: tin }), null]);
  return (
    <section className="mt-3.5 rounded-khung border px-3.5 py-3" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>
      <h3 className="mb-2.5 mt-0 text-[12px] font-semibold text-slate-500">{t('Sau khi lưu · việc tự giao')}</h3>
      <dl className="m-0 grid grid-cols-[max-content_minmax(0,1fr)_max-content] items-baseline gap-x-4 gap-y-1.5 text-sm max-sm:grid-cols-[max-content_minmax(0,1fr)]">
        {hang.map(([viec, nguoi, han], i) => (
          <div key={i} className="contents">
            {/* N153 ② (chủ SP 07/12): ô "Tạo Bàn giao" như hộp đổi GV (`HopLuuPhanCong`) — mặc định bật; tắt thì máy chủ không sinh Bàn giao GVCN / môn. */}
            <dt className="font-semibold">{i === 0 ? (
              <label className="inline-flex cursor-pointer items-baseline gap-2 max-sm:min-h-[44px]">
                <input type="checkbox" className="h-4 w-4 self-center" checked={tao} disabled={disabled} onChange={(e) => onTao(e.target.checked)} aria-label={t('Tạo Bàn giao')} />
                {viec}
              </label>
            ) : viec}</dt>
            <dd className={`m-0 min-w-0 ${nguoi === t('Không tạo') || nguoi === t('Không có việc mới') ? 'text-dim' : ''}`}>{nguoi ?? O_TRONG}</dd>
            <dd className="m-0 whitespace-nowrap text-right text-[13px] tabular-nums text-dim max-sm:col-start-2 max-sm:text-left">{han ? t('hạn {ngay}', { ngay: han }) : ''}</dd>
          </div>
        ))}
      </dl>
      {ngayNay && <p className="mb-0 mt-2 text-[13px] text-dim">{cuaPh.some(({ v }) => v) ? t('Chuyển hôm nay: không sinh việc Chuyển lớp (CVXL).') : t('Chuyển hôm nay: không sinh việc Trao đổi với PH, Chuyển lớp (CVXL).')}</p>}
    </section>
  );
}

/** 43b (khung v75 màn 11 "Case đổi GV"): nhiều HV thì gộp Case cùng kỹ năng, cùng hai người. */
function KhoiCaseDoi({ ds, nhieu = false }: { ds: CaseDoiGv[]; nhieu?: boolean }) {
  const gop = new Map<string, CaseDoiGv & { so: number }>();
  for (const c of ds) { const k = JSON.stringify([c.mon, c.cu, c.moi]), x = gop.get(k); if (x) x.so++; else gop.set(k, { ...c, so: 1 }); }
  if (!gop.size) return null;
  return (
    <Khoi tieuDe={t('Case đổi GV')}>
      <ul className="cl-case">
        <li className="cl-cot"><span>{t('Kỹ năng')}</span><span>{t('GV cũ, GV mới')}</span></li>
        {[...gop].map(([k, c]) => (
          <li key={k}><span><b>{tenMon(null, c.mon ?? '')}</b>{(nhieu || c.so > 1) && <span className="text-dim"> · {c.so} Case</span>}</span>
            <span>{c.moi ? <>{c.cu} <span aria-hidden className="text-dim">→</span> {c.moi}</> : t('{ten} giữ', { ten: c.cu })}</span>
            <span>{!c.moi && <b className="font-semibold text-soon">{t('Chờ phân công GV')}</b>}</span></li>
        ))}
      </ul>
    </Khoi>
  );
}

/** Thẻ Đề xuất chuyển lớp đang được duyệt: panel mở điền sẵn, nút chính `Duyệt và quyết định` (mockup 20 — thẻ Chờ duyệt → D). */
export type DuyetDeXuat = { id: number; lopDichId: number | null; tuan: string | null; lyDo: string | null; /** N36: lựa chọn "Reset bậc vi phạm" của GVCN. */ resetBac?: boolean };

/** Ô gõ tên lớp: gợi ý "mã lớp · FT LT1 · CP · 9 em" (GVCN đề xuất: không sĩ số — máy chủ không trả `siSo`). */
/** Chuyển một HV và nhiều HV: lớp chọn đang ở tuần cuối khoá — chỉ nhắc, vẫn chuyển được. */
const LopTuanCuoi = () => <span className="text-soon">{t('Lớp ở tuần cuối')}</span>;
const dsLopDich = (lop: readonly LopDich[]): LopChon[] => lop.map((l) => ({ id: l.id, ma: l.code, phu: phuLopDich(l, 'siSo' in l) }));
/** Mockup phần 2: "Còn thiếu: Lý do" ở chân (lý do từng ô vẫn nằm dưới ô); có ô ghi sai (Target 12) → "Cần sửa: …". */
const conThieuChu = (daBam: boolean, loi: readonly LoiTruong[]) => (daBam && loi.length
  ? [{ nhan: t('Còn thiếu'), lyDo: `${loi.every((l) => l.lyDo === t('Chưa chọn') || l.lyDo === t('Chưa điền')) ? t('Còn thiếu') : t('Cần sửa')}: ${loi.map((l) => l.nhan).join(', ')}` }] : undefined);
const loiMayChu = (e: any) => e?.message ?? t('Không lưu được — thử lại.');
const khoiVang = KHOI_VANG;

/** Tên bậc vi phạm (1 = Report 1 …) — chữ dưới ô Reset bậc. */
export const tenBac = (bac: number) => bacDu(nhanLoaiXuLy(kindCuaBac(bac, false)));

export { OTarget } from './OTarget.tsx';   // N224 ⑦: tách tệp nhỏ — Quay lại học dùng mà không kéo cả panel
import { OTarget } from './OTarget.tsx';
import { NgaySinh } from '../classes/TenEm.tsx';

export { OTuanBatDau } from '../classes/chuyenLopChung.tsx';   // N224 ⑩: dời sang tệp chung nhỏ — hộp Quay lại học dùng mà không kéo cả panel

const xongChuyen = () => {
  for (const k of ['/students', '/attempts', '/tong-quan', '/cases', '/classes', '/hoc-vien-lop', '/my-work', '/yeu-cau', '/lenh-chuyen']) invalidate(k);
};

/** Hoàn tác một lượt chuyển lớp vừa lưu ("Ngay hôm nay" hoặc "Từ tuần …"). */
const hoanTacLuot = (sid: number, dao: number) => api.post(`/students/${sid}/hoan-tac-chuyen-ngay`, { dao });

/**
 * #8 (G4-08, bản rà 11/11): "Huỷ quyết định" = MỘT bấm + Hoàn tác (khôi phục đúng quyết định — `khoi-phuc-lenh`), không hỏi lý do, không mở lại panel.
 * Dùng chung nút ở dải "Sắp chuyển" của hồ sơ HV và chân panel Chuyển lớp. Lỗi ném cho nơi gọi báo.
 */
export async function huyQuyetDinhNgay(toast: ReturnType<typeof useToast>, lenhId: number, studentId: number, onDoi?: () => void): Promise<void> {
  await api.post(`/lenh-chuyen/${lenhId}/huy`, {});
  xongChuyen(); onDoi?.();
  /* RA-LUONG-5 (luật không khoá cứng): Hoàn tác tại chỗ — cùng đường khôi phục của Cuối khoá lớp (`khoi-phuc-lenh`). */
  toast.hoanTac(t('Đã huỷ quyết định chuyển lớp'), async () => {
    const r = await hoanTacHangLoat('huy-lenh', [studentId]);
    xongChuyen(); onDoi?.();
    toast.push(r.failed.length ? 'error' : 'ok', r.failed.length ? r.failed[0].message : t('Đã khôi phục quyết định'));
  }, { key: `chuyen-lop-${studentId}` });   // PR-18 (K4-23): cùng khoá toast lưu quyết định — Huỷ thay toast cũ, không hai Hoàn tác chồng
}

/**
 * CHUYỂN MỘT EM (PR-CT; làm lại PR-CL — mockup cuối khoá 2 phần 2 + đặc tả 08/10 §1, §7) — MỘT panel `KhungPanel`, hai chế độ theo vai:
 *   · `cheDo="lenh"` (Quản lý): MỘT ô gõ tên lớp (mọi chi nhánh, máy chủ đã lọc lớp hợp lệ), Tuần bắt đầu, Lý do → `Quyết định chuyển lớp`.
 *     Khối "Khi chuyển, web sẽ" do máy chủ tính (`dongKhiChuyen`); FT → Thường viền vàng. Target chỉ hỏi khi Lên FT mà em chưa có Target nào (§7).
 *     Em đã có lệnh: sửa (`Lưu quyết định` + `Huỷ quyết định`) — vẫn `POST /transfer` (máy chủ sửa lệnh, tự tính bối cảnh/hướng). Thẻ Đề xuất: `Duyệt và quyết định`.
 *   · `cheDo="de-xuat"` (GVCN): `Đề xuất chuyển lớp` → thẻ Chờ duyệt (5 ngày); gợi ý lớp không có sĩ số. Kèm `duyet` = người gửi Sửa thẻ còn chờ (OV-7a).
 * Nằm ở: Hồ sơ học viên › ⋮ · ⋯ cuối dòng học viên trong hồ sơ lớp · thẻ duyệt Đề xuất chuyển lớp.
 */
export function ChuyenLopPanel({ open, onClose, studentId, studentName, lop, onDone, cheDo = 'lenh', duyet }: {
  open: boolean; onClose: () => void; studentId: number; studentName?: string; lop?: string | null; onDone?: () => void;
  cheDo?: 'lenh' | 'de-xuat'; duyet?: DuyetDeXuat;
}) {
  /* PR-88 (N295 ㉔) "Tải lại": dựng lại panel theo quyết định mới nhất; thẻ đề xuất đã đóng theo quyết định đó → mở ở chế độ sửa quyết định. */
  const [taiLai, setTaiLai] = useState<{ lan: number; boThe: boolean }>({ lan: 0, boThe: false });
  if (!open) return null;
  return <NoiDungChuyenLop key={taiLai.lan} onClose={onClose} studentId={studentId} studentName={studentName} lop={taiLai.lan ? null : lop} onDone={onDone} cheDo={cheDo} duyet={taiLai.boThe ? undefined : duyet}
    onTaiLai={(boThe) => setTaiLai((x) => ({ lan: x.lan + 1, boThe: x.boThe || boThe }))} />;
}

function NoiDungChuyenLop({ onClose, studentId, studentName, lop, onDone, cheDo, duyet, onTaiLai }: {
  onClose: () => void; studentId: number; studentName?: string; lop?: string | null; onDone?: () => void;
  cheDo: 'lenh' | 'de-xuat'; duyet?: DuyetDeXuat; onTaiLai: (boThe: boolean) => void;
}) {
  const toast = useToast(), moVuaSinh = useViecVuaSinh();
  const { homNay } = useNgayNghiepVu();
  const dt = useDienThoai();
  const dx = cheDo === 'de-xuat';
  /* Q4 (chủ SP 29/10): tuần trước Final → hết tuần Final, Quản lý chọn có "theo luồng chuyển tiếp lộ trình" (Test đi kèm) hay không — mặc định có. */
  const [theoCk, setTheoCk] = useState(true);
  const thamTheo = `theoCuoiKhoa=${theoCk ? 1 : 0}`;
  const lopDich = useApi<LopDichData>(`/chuyen-lop/lop-dich?studentId=${studentId}&${thamTheo}${dx ? '&bac=1' : ''}`, [studentId, theoCk]);
  const [toClassId, setToClassId] = useState<number | null>(duyet?.lopDichId ?? null);
  /* OV-13l: "Ngay hôm nay" đã thi hành → panel ở trạng thái "Đã chuyển". #8 (G4-14): `dao` có → "Hoàn tác" ngay tại dòng trạng thái (em về lớp cũ y như trước). */
  const [daChuyen, setDaChuyen] = useState<{ lop: { id: number; code: string }; han: string | null; dao?: number; theDuyet?: number } | null>(null);
  /* GVCN không có quyền xem luật ra lệnh (403) — chỉ Quản lý gọi đường xem trước. Đã chuyển ngay → thôi tải lại (em đã ở lớp đích: xem trước lớp đó 400). */
  const [tuan, setTuan] = useState(duyet?.tuan ?? '');
  const xem = useApi<XemChuyenLopData>(dx || daChuyen ? null : (toClassId ? `/students/${studentId}/chuyen-lop?toClassId=${toClassId}&${thamTheo}${thamTuanXa(tuan, homNay)}` : `/students/${studentId}/chuyen-lop?${thamTheo}`), [studentId, toClassId, dx, theoCk]);
  const chonTheoCk = !dx && !duyet && !!lopDich.data?.nguon.coTheChon;
  const [lyDo, setLyDo] = useState(duyet?.lyDo ?? '');
  const [mucTieu, setMucTieu] = useState('');
  const [resetBac, setResetBac] = useState(!!duyet?.resetBac);
  const [taoBanGiao, setTaoBanGiao] = useState(true);   // N153 ②
  const [chamBg, setChamBg] = useState(false);   // PR-88: chỉ gửi ô Bàn giao khi đã bấm — lưu đè không bật lại Bàn giao người khác vừa tắt
  const [trung, setTrung] = useState<Trung | null>(null);
  const moc = useRef<string | undefined>(undefined);   // mốc lúc MỞ panel: xem trước tải lại về sau không âm thầm thay mốc
  const lf = useLoiForm();
  const [busy, setBusy] = useState(false);
  /* Đổi lớp → đường xem trước mới (dữ liệu về null một lúc): phần không theo lớp (đang học, lệnh, tuần) giữ bản đã nạp — không nháy khung. */
  const nenRef = useRef<XemChuyenLopData | null>(null);
  if (xem.data) { nenRef.current = xem.data; moc.current ??= xem.data.moc; }
  const nen = nenRef.current;
  const lenh = nen?.lenh ?? null;
  const khoa = !dx && !duyet ? lenh?.khoa ?? null : null;
  const tuanChon = nen?.tuanChon ?? (homNay ? tuanChonDuoc(homNay) : []);

  /* N335: tuần điền sẵn theo lớp đang chọn — Cuối khoá lên FT vào sau tuần MT0 (cùng hàm trang Cuối khoá), còn lại tuần sau như cũ. */
  const tuanMac = (lopId: number | null) => (lopDich.data?.nguon.tuCuoiKhoa && lopDich.data.lop.some((x) => x.id === lopId && x.ft)
    ? tuanVaoLopMacDinh({ ma: nen?.hienTai.ma ?? null, huong: 'fast_track', tuanFinal: nen?.tuanFinal ?? null, tuanChon }) : tuanChon[0] ?? '');
  const chonLop = (id: number | null) => { if (!dx && !duyet && tuan === tuanMac(toClassId)) setTuan(tuanMac(id)); setToClassId(id); };

  /* Điền sẵn từ lệnh đang có (chế độ sửa) — một lần khi dữ liệu về. */
  const [daDien, setDaDien] = useState(false);
  useEffect(() => {
    if (daDien || !xem.data) return;
    const l = xem.data.lenh, dxCho = l || duyet ? null : xem.data.deXuat;
    if (dxCho?.lopDichId && !lopDich.data) return;   // chờ danh sách lớp: lớp đề xuất không còn chuyển đến được thì để trống
    setDaDien(true);
    if (l && !duyet) {
      /* Lệnh đã tới tuần mà chưa chuyển được: điền sẵn tuần hợp lệ gần nhất (PR-S5F-a) — tuần cũ máy chủ không nhận. */
      setToClassId(l.lopDichId); setTuan(l.tuan >= (xem.data.tuanChon[0] ?? '') ? l.tuan : xem.data.tuanChon[0] ?? ''); setLyDo(l.lyDo ?? '');
      setMucTieu(l.mucTieu == null ? '' : String(l.mucTieu));
      setResetBac(!!l.resetBac);
      setTaoBanGiao(!!l.hanGvcn);   // N153 ②: lệnh đang chờ hạn rỗng = đã tắt Bàn giao
    } else if (dxCho) {   // N291 B3: GVCN đã đề xuất → điền sẵn lớp · tuần · lý do, đổi được
      if (lopDich.data?.lop.some((x) => x.id === dxCho.lopDichId)) setToClassId(dxCho.lopDichId);
      setTuan(dxCho.tuan ?? tuanMac(dxCho.lopDichId)); setLyDo(dxCho.lyDo ?? '');
    } else if (!duyet?.tuan) setTuan(xem.data.tuanChon[0] ?? '');
    /* OV-13l: GVCN đề xuất "Ngay hôm nay" của một ngày trước → duyệt hôm nay = "Ngay hôm nay" của ngày duyệt (máy chủ cùng luật `tuanDuyet`). */
    else if (duyet.tuan < xem.data.today && mondayOfDate(duyet.tuan) !== duyet.tuan) setTuan(xem.data.today);
  }, [xem.data, daDien, duyet, lopDich.data]);

  /* Luật I1: "Huỷ thay đổi" thay "Đóng" khi đã sửa. Mốc = giá trị sau khi điền sẵn (lệnh đang có / đề xuất cần duyệt) xong. */
  const hienTai = JSON.stringify([toClassId, tuan, lyDo, mucTieu, resetBac, taoBanGiao]);
  const goc = useRef<string | null>(null);
  if ((daDien || dx) && goc.current === null) goc.current = hienTai;
  const daSua = goc.current !== null && hienTai !== goc.current;

  const dich = (lopDich.data?.lop ?? []).find((l) => l.id === toClassId) ?? null;
  const ds = dsLopDich(lopDich.data?.lop ?? []);
  /* OV-11d (HV-13): CÙNG hạn máy chủ ghi lên lệnh — lệnh đang có mà không đổi tuần giữ hạn đã lưu; còn lại `hanBanGiaoLenh` theo tuần đang chọn (N333). */
  const hanGvcn = (lenh?.tuan === tuan ? lenh.hanGvcn : null) ?? hanBanGiaoLenh({ ngay: nen?.today ?? homNay ?? '2000-01-01', tuanVao: tuan || null }).gvcn;
  const dangHoc = nen?.hienTai;
  /* Xem trước của ĐÚNG lớp đang chọn (đổi lớp → đường mới, dữ liệu cũ không dùng). */
  const xemLop = !dx && toClassId && xem.data?.huong && !xem.loading ? xem.data : null;
  /* §7: Lên FT từ lớp thường mà em chưa có Target nào (GVCN ghi / khoá) → hỏi Target. */
  const oTarget = !!xemLop && canHoiTarget(xemLop.hienTai.ft, !!dich?.ft, xemLop.targetSan);
  /* M1: xem trước của lớp + tuần vừa chọn chưa về (hoặc lỗi) → chưa biết có cần Target, sẽ giao việc gì → chưa cho gửi. */
  const choXem = !dx && !!toClassId && (!xemLop || thieuTuan(xemLop.seGiao, tuan, xemLop.today));
  /* N36: em lớp thường đang có bậc + lớp vừa chọn mở lộ trình mới (`dong-mo`; cùng chương trình giữa khoá thì lộ trình giữ, bậc tự nối tiếp). */
  const bacNay = (dx ? lopDich.data?.nguon.bacYThuc : nen?.bacYThuc) ?? 0;
  /* Đề xuất (GVCN không có xem trước): lớp chưa chọn cũng hiện; lớp chọn cùng chương trình giữa khoá (lộ trình giữ) thì ẩn — như `dong-mo`. */
  const nguonLd = lopDich.data?.nguon;
  const oReset = bacNay > 0 && (dx ? !dich || dich.ft || dich.ma !== (nguonLd?.ma ?? null) || !!nguonLd?.tuCuoiKhoa : !!xemLop && xemLop.luat?.khoa === 'dong-mo');

  /* N56 ② (chủ SP 20/11): Lý do tuỳ chọn ở mọi kiểu chuyển (lệnh, đề xuất, duyệt, nhiều em) — trừ khi chọn KHÁC gợi ý Cuối khoá (`canLyDo` máy chủ,
     PR-UXF-a Q1 — PTA giữ 20/11). Đề xuất: trước đã chỉ bắt Lý do (lớp / tuần tuỳ chọn) — giữ như cũ. */
  const canLyDo = !!xemLop?.canLyDo;
  const LUAT: LuatTruong[] = dx
    ? []
    : [
      { khoa: 'lop', nhan: t('Lớp chuyển đến'), chon: true },
      { khoa: 'tuan', nhan: t('Tuần bắt đầu'), chon: true },
      ...(canLyDo ? [{ khoa: 'ly-do', nhan: t('Lý do'), toiThieu: 1 }] : []),
    ];
  /* Target: trống "Chưa điền", sai "Gõ band 0–9…" ngay tại ô (cùng luật máy chủ; "6,5" đọc là 6.5). */
  const coKck = xemLop?.datKck !== false;
  const oT = docOTarget(mucTieu, coKck);
  const loi = [...dsLoi(LUAT, { lop: toClassId, tuan, 'ly-do': lyDo }), ...(oTarget && oT.loi ? [{ khoa: 'muc-tieu', nhan: 'Target', lyDo: dichChu(oT.loi) }] : [])];
  /* Không hỏi Target → không gửi: máy chủ lấy Target LTT / khoá; sửa lệnh thì giữ Target + Dự kiến thi của lệnh (R-C3). */
  const mucTieuGui = oTarget ? oT.giaTri : undefined;
  const xong = (chu: string) => { xongChuyen(); toast.push('ok', chu); onDone?.(); onClose(); };
  /* DUONG-LUI-2 (A2-23): lệnh chờ (tuần sau) — toast có Hoàn tác như mọi loại duyệt; `hoan` = đúng đường "Huỷ quyết định" đang có. */
  const xongCoHoanTac = (chu: string, hoan: () => Promise<{ failed?: { message: string }[] } | unknown>, ds?: ViecSinh[], so?: number, /** Lần sửa không giao việc mới: câu ở dòng ✓. */ cauSua?: string) => {
    const traLai = async () => {
      try {
        const r = await hoan() as { failed?: { message: string }[] } | undefined;
        xongChuyen(); onDone?.();
        toast.push(r?.failed?.length ? 'error' : 'ok', r?.failed?.length ? r.failed[0].message : t('Đã hoàn tác'));
        return !r?.failed?.length;
      } catch (e: any) { toast.push('error', loiMayChu(e)); return false; }
    };
    xongChuyen(); onDone?.(); onClose();
    if (!moVuaSinh(ds, { chu, so, xong: cauSua, hoan: traLai, tai: true, dong: true })) toast.hoanTac(chu, () => void traLai(), { key: `chuyen-lop-${studentId}` });
  };
  /* OV-13l: ngày máy chủ (cùng ngày `tuanHopLe` kiểm). Chuyển ngay chỉ ở chế độ Quản lý ra lệnh. */
  const homNayMay = nen?.today ?? homNay ?? null;
  const ngayNay = !dx && !!homNayMay && laChuyenNgay(tuan, homNayMay);

  /* N367: việc sẽ giao nếu lưu lúc này. Quyết định đang chờ đã tắt Bàn giao mà chưa bấm ô thì máy chủ giữ tắt → không hộp. */
  const tatBg = !!lenh && !lenh.hanGvcn && !chamBg;   // quyết định đang chờ đã tắt Bàn giao, chưa bấm ô → máy chủ giữ tắt
  const coBg = taoBanGiao && !tatBg, baoLai = dx ? [] : xemLop?.seGiao?.baoLai?.[tuan] ?? [];
  const viecGiao = dx || !coBg ? baoLai : xemLop?.seGiao?.viecGiao?.[tuan] ?? [];
  const daHoi = useRef<{ viec: string; giao: boolean } | null>(null);   // "Lưu đè" giữ lựa chọn đã bấm trong hộp; đổi lớp / tuần làm danh sách việc khác đi thì hỏi lại
  const hop = useHopGiaoViec();
  const gui = async (de?: Trung) => {
    lf.bam();
    if (loi.length > 0) return;
    if (!de) daHoi.current = null;
    const viec = JSON.stringify(viecGiao);
    if (!duyet && viecGiao.length && daHoi.current?.viec !== viec) {   // N401 ④: duyệt — bảng ở panel đã kể, bấm là xong
      hop.mo({ tieuDe: t('Chuyển lớp và giao {n} việc', { n: viecGiao.length }), viec: viecGiao, tin: ngayNay && xemLop?.seGiao?.tinNgay ? [xemLop.seGiao.tinNgay] : [], chi: coBg ? t('Chỉ chuyển lớp') : undefined, chinh: t('Chuyển và giao việc'), luu: (giao) => { daHoi.current = { viec, giao }; return luu(giao, de); } });
      return;
    }
    try { await luu(daHoi.current?.giao ?? true, de); } catch (e: any) { toast.push('error', e.message); }
  };
  /** Lỗi máy chủ thì ném (hộp hiện tại chỗ, không hộp thì toast); người khác vừa đổi quyết định → dải "Lưu đè" ở panel. */
  const luu = async (giao: boolean, de?: Trung) => {
    setBusy(true); setTrung(null);
    const tao = giao && !tatBg && taoBanGiao;
    const soGiao = (giao ? viecGiao : baoLai).length, chu = (c: string) => kemGiao(c, soGiao);
    const oBanGiao = !giao || chamBg ? { banGiao: tao } : {}, oTheoCk = chonTheoCk ? { theoCuoiKhoa: theoCk } : {};
    const chung = { ...oBanGiao, moc: de?.moc ?? moc.current, ...(de ? { luuDe: true } : {}) };
    /* #8: Duyệt "Ngay hôm nay" — Hoàn tác = Huỷ quyết định của thẻ (thẻ về Chờ duyệt, em về lớp cũ). */
    const xongDuyet = (the: number, ds?: ViecSinh[]) => {
      if (ngayNay && dich) { xongChuyen(); setDaChuyen({ lop: { id: dich.id, code: dich.code }, han: tao ? hanGvcn : null, theDuyet: the }); }
      else xongCoHoanTac(chu(t('Đã duyệt và quyết định chuyển lớp')), () => api.post(`/yeu-cau/${the}/huy-quyet-dinh`, {}), ds, soGiao);
    };
    /* N291 C2: Hoàn tác theo đúng lượt vừa lưu (`dao`) — ra mới thì bỏ, sửa thì về bản trước; người khác đã sửa sau đó → máy chủ báo ai, không đổi gì. */
    const xongLenh = (daSang: boolean, dao?: number, ds?: ViecSinh[]) => {
      if (daSang && dich) { xongChuyen(); setDaChuyen({ lop: { id: dich.id, code: dich.code }, han: tao ? hanGvcn : null, dao }); }
      else if (dao) xongCoHoanTac(chu(t('Đã lưu quyết định chuyển lớp')), () => hoanTacLuot(studentId, dao), ds, soGiao,
        !lenh || soGiao ? undefined : lenh.lopDichId === toClassId && lenh.tuan !== tuan ? t('Đã đổi ngày') : t('Đã lưu quyết định chuyển lớp'));
      else xong(chu(t('Đã lưu quyết định chuyển lớp')));
    };
    try {
      if (dx && duyet) {
        /* OV-7a: người gửi sửa thẻ Đề xuất còn chờ — cùng form, điền sẵn. */
        await api.put(`/yeu-cau/${duyet.id}`, { toClassId: toClassId ?? null, tuan: tuan || null, lyDo: lyDo.trim(), resetBac: oReset && resetBac });
        xong(t('Đã lưu đề xuất'));
      } else if (dx) {
        await api.post(`/students/${studentId}/de-xuat-chuyen-lop`, { toClassId: toClassId ?? undefined, tuan: tuan || undefined, lyDo: lyDo.trim(), resetBac: oReset && resetBac });
        xong(t('Đã gửi đề xuất — Head sẽ xem trong Chờ duyệt'));
      } else if (duyet && !de?.theDong) {
        const r = await api.post<{ viecSinh?: ViecSinh[] }>(`/yeu-cau/${duyet.id}/duyet`, { duLieu: { lopDichId: toClassId, tuan, lyDo: lyDo.trim(), mucTieu: mucTieuGui, resetBac: oReset && resetBac, ...chung } });
        xongDuyet(duyet.id, r.viecSinh);
      } else {
        /* PR-CL (B1, D15): ra mới hoặc sửa lệnh đang chờ — cùng một đường, máy chủ tính bối cảnh + hướng. */
        const r = await api.post<{ daChuyen?: number[]; dao?: number; viecSinh?: ViecSinh[] }>(`/students/${studentId}/transfer`, { toClassId, tuan, lyDo: lyDo.trim(), mucTieu: mucTieuGui, resetBac: oReset && resetBac, ...chung, ...oTheoCk });
        xongLenh(!!r?.daChuyen?.includes(studentId), r?.dao, r?.viecSinh);
      }
    } catch (e: any) {
      const tr = docTrung(e), cu = tr?.cuaToi;
      if (daLuuRoi(cu, { toClassId, tuan, lyDo: lyDo.trim(), mucTieu: mucTieuGui, resetBac: oReset && resetBac, ...oBanGiao, ...oTheoCk })) {
        if (duyet && cu.yeuCau === duyet.id) xongDuyet(duyet.id); else xongLenh(cu.daChuyen, cu.dao ?? undefined);
      } else if (tr) setTrung(tr);
      else throw new Error(dx ? loiMayChu(e) : chuaRo(e) ? t('Chưa rõ đã lưu chưa · Thử lại') : `${t('Không lưu được — chưa chuyển')} · ${loiMayChu(e)}`);
    } finally { setBusy(false); }
  };
  const huyLenh = async () => {
    if (!lenh) return;
    setBusy(true);
    try { await huyQuyetDinhNgay(toast, lenh.id, studentId, onDone); onClose(); }
    catch (e: any) { toast.push('error', loiMayChu(e)); } finally { setBusy(false); }
  };

  const nhanChinh = dx ? (duyet ? t('Lưu') : t('Gửi đề xuất')) : ngayNay ? t('Chuyển ngay') : duyet ? t('Duyệt và quyết định') : lenh ? dichChu(CHU_CHUYEN_LOP.luu)
    : tuan && homNayMay ? t('Chuyển từ {tuan}', { tuan: tuanLich(tuan, homNayMay) }) : dichChu(CHU_CHUYEN_LOP.quyetDinh);   // PTA 21/12: nút ghi tuần, không tưởng đã chuyển ngay
  /* OV-13l: khối "Khi chuyển" của chuyển ngay — em sang lớp mới khi lưu; cùng chương trình (lộ trình giữ) thì bài Test đang dở (kể cả điểm đã nhập) đi theo em. */
  const dongNgay = ngayNay && dich && dangHoc ? [t('HV sang {lop} ngay khi lưu', { lop: dich.code }),
    ...(xemLop?.luat?.khoa === 'giu' && !xemLop.khiChuyen.includes(CP_THEO_LOP_MOI) ? [t('Bài Test đang dở đi theo HV sang {moi}; bài đã làm xong ở lại {cu}', { moi: dich.code, cu: dangHoc.lop.code })] : [])] : [];

  if (daChuyen) {
    /* Nơi gọi đóng panel trong `onDone` → chỉ báo xong khi người dùng rời trạng thái "Đã chuyển". */
    const dong = () => { onDone?.(); onClose(); };
    const hoanTac = async () => {
      if ((!daChuyen.dao && !daChuyen.theDuyet) || busy) return;
      setBusy(true);
      try {
        if (daChuyen.dao) await hoanTacLuot(studentId, daChuyen.dao);
        else await api.post(`/yeu-cau/${daChuyen.theDuyet}/huy-quyet-dinh`, {});
        xongChuyen(); invalidate('/yeu-cau');
        toast.push('ok', t('Đã hoàn tác — HV về lại {lop}', { lop: dangHoc?.lop.code ?? lop ?? '' }));
        dong();
      } catch (e: any) { toast.push('error', loiMayChu(e)); } finally { setBusy(false); }
    };
    return (
      <KhungPanel hd="chuyen-lop" tieuDe={t('Chuyển lớp')} hocVien={studentName} lop={dt ? null : lop} onDong={dong}
        chan={{ huy: { onClick: dong }, chinh: <Link className="btn min-h-[44px] max-sm:flex-1 sm:min-h-0" to={`/hoc-vien/lop/${daChuyen.lop.id}`} onClick={dong}>{t('Hồ sơ {lop}', { lop: daChuyen.lop.code })} ›</Link> }}>
        <p role="status" className="mb-0 mt-3 text-sm text-ok">
          ✓ {daChuyen.han   /* N268 ②: bỏ Bàn giao → không báo hạn */
            ? t('Đã chuyển sang {lop} từ hôm nay {ngay} · bàn giao hạn {han}', { lop: daChuyen.lop.code, ngay: thuNgay(homNayMay ?? '', homNayMay ?? ''), han: ngay(daChuyen.han, homNayMay ?? '') })
            : t('Đã chuyển sang {lop} từ hôm nay {ngay}', { lop: daChuyen.lop.code, ngay: thuNgay(homNayMay ?? '', homNayMay ?? '') })}
          {(daChuyen.dao || daChuyen.theDuyet) && <>{' · '}<button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" disabled={busy} onClick={hoanTac}>{busy ? t('Đang lưu…') : t('Hoàn tác')}</button></>}
        </p>
      </KhungPanel>
    );
  }
  /* Lỗi nạp lần đầu → cả panel báo lỗi + Thử lại; lỗi xem trước của MỘT lớp → chỉ khối "Khi chuyển" (ô đã nhập giữ nguyên). */
  const loiNap = lopDich.error ?? (dx || nen ? null : xem.error);

  return (
    <KhungPanel hd="chuyen-lop" tieuDe={dx ? (duyet ? t('Sửa đề xuất chuyển lớp') : t('Đề xuất chuyển lớp')) : t('Chuyển lớp')} hocVien={studentName} lop={dt ? null : lop} onDong={onClose}
      /* GD-4b Q59 (đề xuất) · Q78 / Q79 (quyết định, "Ngay hôm nay"). */
      quyChe={quyCheChuyenLop({ deXuat: dx, ngayNay, tuan: tuan || null, homNay: homNayMay })}
      chan={{
        daSua, huy: { onClick: onClose, disabled: busy },
        ...(!dx && lenh && !duyet && !khoa ? { xoa: { nhan: dichChu(CHU_CHUYEN_LOP.huy), onClick: () => { if (!busy) void huyLenh(); } } } : {}),
        conThieu: conThieuChu(lf.daBam, loi),
        chinh: khoa ? undefined : <button type="button" className="btn btn-primary min-h-[44px] max-sm:flex-1 sm:min-h-0" onClick={() => void gui()} disabled={busy || !!loiNap || choXem || !!trung}>{busy ? (ngayNay ? t('Đang chuyển…') : t('Đang lưu…')) : nhanChinh}</button>,
        dongTren: trung ? (
          <div role="alert" className="mx-4 mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2 text-sm text-slate-100" style={khoiVang}>
            <span className="min-w-0 flex-1">{trung.chu}</span>
            <span className="flex gap-2">
              <button type="button" className="btn btn-sm" disabled={busy} onClick={() => { xongChuyen(); onTaiLai(!!trung.theDong || !trung.moc); }}>{t('Tải lại')}</button>
              {trung.moc && <button type="button" data-nut-luu className="btn btn-sm" disabled={busy || choXem} onClick={() => void gui(trung)}>{t('Lưu đè')}</button>}
            </span>
          </div>
        ) : !dx && !khoa && dangHoc && taoBanGiao && !xemLop?.seGiao ? (   // N153 ②: tắt Bàn giao → không còn hạn bàn giao · PR-85 khung ④: khối "việc tự giao" đã ghi người + hạn → không nhắc lại
          <p className="m-0 px-4 pt-2 text-xs text-slate-400">{xem.data?.seGiao && !xem.data.seGiao.banGiaoGvcn && xem.data.seGiao.banGiao
            ? t('Head {ten} bàn giao (lớp {lop} chưa có GVCN), hạn hết {han}.', { ten: xem.data.seGiao.banGiao, lop: dangHoc.lop.code, han: ngay(hanGvcn, homNay) })
            : t('GVCN {lop} bàn giao, hạn hết {han}.', { lop: dangHoc.lop.code, han: ngay(hanGvcn, homNay) })}</p>
        ) : undefined,
      }}>
      {hop.hop}
      {loiNap ? <ErrorState message={loiNap.message} hint={loiNap.hint} status={loiNap.status} onRetry={() => { lopDich.reload(); xem.reload(); }} />
        : lopDich.loading || (!dx && !nen) ? <div className="mt-3"><Skeleton rows={5} /></div> : (
        <>
          {!dx && dangHoc && (
            <p className="mb-0 mt-3 text-xs text-slate-400">
              {t('Đang học {ds}', { ds: [dangHoc.lop.code, dangHoc.ft ? `FT ${dangHoc.route ?? ''}`.trim() : kyHieuLop(dangHoc.ma, null),
                dangHoc.tuanHoc ? chuTuanHoc(dangHoc.tuanHoc.tuan, dangHoc.tuanHoc.tong, dangHoc.tuanHoc.dangDung) : null,
                nen?.tuLopThuong ? t('từ {tuan}', { tuan: nen.tuLopThuong }) : null].filter(Boolean).join(' · ') })}
            </p>
          )}
          {lenh?.loi && !duyet && <p role="alert" className="mb-0 mt-2 text-xs text-late">{t('Chưa chuyển được: {loi}', { loi: dichChu(lenh.loi) })}</p>}
          {khoa && lenh && <p className="mb-0 mt-2 text-sm text-slate-200">{[dich?.code, t('từ {tuan}', { tuan: nhanTuanBatDau(lenh.tuan, homNayMay ?? '') })].filter(Boolean).join(' · ')}<br />{dichChu(khoa)}</p>}
          {!dx && lenh && !duyet && !khoa && !lenh.loi && <p className="mb-0 mt-2 text-xs text-slate-400">{t('HV đã có quyết định chuyển lớp bắt đầu {tuan} — sửa hoặc huỷ trước tuần đó.', { tuan: nhanTuanBatDau(lenh.tuan, homNayMay ?? '') })}</p>}
          {!dx && lenh?.loi && !duyet && !khoa && <p className="mb-0 mt-1 text-xs text-slate-400">{t('Chọn tuần hoặc lớp chuyển đến mới rồi lưu, hoặc huỷ quyết định.')}</p>}

          {!dx && !lenh && !duyet && nen?.deXuat && <p className="mb-0 mt-2 text-xs text-slate-400">{t('Điền theo đề xuất của {ten}', { ten: nen.deXuat.nguoi ?? 'GVCN' })}</p>}

          {!khoa && <>
          <Khoi tieuDe={dx ? t('Đề xuất') : t('Lớp chuyển đến')}>
            {chonTheoCk && (
              <label className="flex min-h-[44px] cursor-pointer items-start gap-2 text-[13px] text-slate-300 sm:min-h-0">
                <input type="checkbox" className="mt-0.5 h-4 w-4" checked={theoCk} disabled={busy} onChange={(e) => { setTheoCk(e.target.checked); chonLop(null); }} />
                {/* G4-22: câu giải thích vào ⓘ (luật bỏ chú thích tĩnh 07/11); bỏ chữ "chuyển ngay" — tuần chuyển vẫn là tuần đang chọn. */}
                <span>{t('Theo luồng chuyển tiếp lộ trình')} <NutLuat>{t('Có Test đi kèm (Lên FT có MT0). Bỏ chọn: không có Test đi kèm.')}</NutLuat></span>
              </label>
            )}
            {/* G4-21: khối đã tên "Lớp chuyển đến" — ô chỉ ghi "Lớp" (không lặp chữ ngay dưới). */}
            <Truong nhan={dx ? t('Lớp chuyển đến') : t('Lớp')} batBuoc={!dx} tuyChon={dx} as="div" loi={lf.loiCua(loi, 'lop')}>
              <ChonLop ds={ds} value={toClassId} onChange={chonLop} ariaLabel={t('Lớp chuyển đến')}
                id={lf.oId('lop')} onBlur={lf.roi('lop')} invalid={!!lf.loiCua(loi, 'lop')} tat={busy} />
              {dich && (
                <span className="mt-1 block text-xs text-slate-500">{[`${t('GVCN')} ${dich.gvcn ?? t('chưa có')}`, dich.tuan && !dich.tuanCuoi ? t('tuần học {n}', { n: dich.tuan.replace(/^(W|tuần )/, '') }) : null].filter(Boolean).join(' · ')}{dich.tuanCuoi && <> · <LopTuanCuoi /></>}</span>
              )}
            </Truong>
            {!dx && dich && dangHoc && dich.chiNhanhId !== dangHoc.chiNhanhId && (
              <p className="m-0 text-xs text-soon">{t('Head, GVCN lớp mới nhận thông báo.')}</p>
            )}
            <Truong nhan={dx ? t('Từ tuần') : t('Tuần bắt đầu')} batBuoc={!dx} tuyChon={dx} as="div" loi={lf.loiCua(loi, 'tuan')}>
              {dx ? <OTuan tuanChon={tuanChon} rong value={tuan} onChange={setTuan} ariaLabel={t('Từ tuần')} chuaChon={t('Chưa chọn')} />
                : <OTuanBatDau tuanChon={tuanChon} tuan={tuan} setTuan={setTuan} homNay={homNay} oProps={lf.o(loi, 'tuan')} />}
            </Truong>
            <Truong nhan={t('Lý do')} batBuoc={canLyDo} tuyChon={!canLyDo} loi={lf.loiCua(loi, 'ly-do')} phu={canLyDo ? t('Khác gợi ý: cần lý do') : undefined}>
              <textarea className="field w-full" rows={2} maxLength={2000} {...lf.o(loi, 'ly-do')} value={lyDo} onChange={(e) => setLyDo(e.target.value)}
                placeholder={dx ? t('Ví dụ: Phụ huynh xin chuyển sang lớp khác giờ học') : t('Ghi lý do')} />
            </Truong>
            {oTarget && (
              <Truong nhan="Target" batBuoc as="div" loi={lf.loiCua(loi, 'muc-tieu')} phu={coKck ? t('HV chưa có Target · band 0–9, hoặc tích KCK') : t('HV chưa có Target · band 0–9')}>
                <OTarget value={mucTieu} onChange={setMucTieu} ariaLabel="Target" coKck={coKck} oProps={lf.o(loi, 'muc-tieu')} />
              </Truong>
            )}
            {oReset && <OResetBac checked={resetBac} onChange={setResetBac} disabled={busy} phu={t('Đang ở {bac}', { bac: tenBac(bacNay) })} />}
          </Khoi>

          {/* LPB-2b (mockup v28 L1a / L1b): ai nhận ba việc tự giao — lưu ý hậu quả của lệnh, không phải chú thích tĩnh. */}
          {!dx && xemLop?.seGiao && <SeGiao thuc={!!duyet} ds={[{ g: xemLop.seGiao, hanBanGiao: hanGvcn, viec: xemLop.seGiao.viecGiao?.[tuan], baoLai: xemLop.seGiao.baoLai?.[tuan] }]} ngayNay={ngayNay} hanVao={tuan && homNayMay ? hanTruocTuanVao(tuan, homNayMay) : null} tao={taoBanGiao} onTao={(v) => { setTaoBanGiao(v); setChamBg(true); }} disabled={busy} />}
          {xemLop && <KhoiCaseDoi ds={xemLop.caseDoiGv ?? []} />}
          {dx ? (
            <p className="mb-0 mt-3 text-xs text-slate-400">{t('Gửi Head duyệt · trả lời trong {n} ngày', { n: hanDuyetNgay() })}{toClassId ? '' : ` · ${t('chưa chọn lớp thì web không tự duyệt')}`}</p>
          ) : toClassId && (
            <Khoi tieuDe={ngayNay ? `⚠ ${t('Khi chuyển, web sẽ — chuyển ngay (có Hoàn tác)')}` : t('Khi chuyển, web sẽ')}>
              {!xemLop ? (xem.error ? <LoiTaiNho chu={dichChu(xem.error.message)} onRetry={xem.reload} className="" /> : <p className="m-0 text-sm text-slate-400">{t('Đang xem trước…')}</p>) : (
                <div className={xemLop.canhBao || ngayNay ? 'rounded-lg border p-3' : ''} style={xemLop.canhBao || ngayNay ? khoiVang : undefined} role={xemLop.canhBao || ngayNay ? 'note' : undefined}>
                  <ul className="m-0 list-disc space-y-1 pl-5 text-sm text-slate-200">{[...dongNgay, ...khiChuyenTheoTuan(xemLop.khiChuyen, xemLop.mt0, tuan).map((c) => dichChu(c))].map((c) => <li key={c}>{c}</li>)}</ul>
                </div>
              )}
            </Khoi>
          )}
          </>}
        </>
      )}
    </KhungPanel>
  );
}

// ---------------------------------------------------------------- Chuyển lớp NHIỀU em (R5.3 — em đã chọn ở lớp FT)

/** `huong`, `tyLe` luôn null từ P9a (Xét lại lộ trình — N108 đã bỏ) — giữ cột hàng như R5.3. */
type LenhNhieu = { lop: string | null; tuan: string; banGiao: boolean };
type EmRoster = { id: number; fullName: string; dob?: string | null; lenhChuyen?: LenhNhieu; mocChuyen?: string };
type EmXetLai = { studentId: number; ten: string; dob?: string | null; /** N291 C1: quyết định đang chờ. */ lenh?: LenhNhieu; moc?: string; huong: 'len_lop' | 'fast_track' | 'hoc_lai' | null; tyLe: number | null; lopHienTai: { id: number; code: string } };
type XemEm = { nap: true } | { loi: string } | { nguonFt: boolean; dichFt: boolean; khiChuyen: string[]; canhBao: boolean; hoiTarget: boolean; coKck: boolean; canLyDo: boolean; caseDoiGv: CaseDoiGv[]; seGiao: { g: MotSeGiao['g']; /** Hạn bàn giao theo tuần đang chọn. */ hanBg: (tuan: string) => string } | null };
const DA_CHOT: Record<NonNullable<EmXetLai['huong']>, string> = { len_lop: t('Lên lớp'), fast_track: t('Lên FT'), hoc_lai: t('Học lại') };
/** 1440: ☑ · Học viên · Final Test · Đang ở · Lớp chuyển đến (mockup phần 2 ④). */
const LUOI_NHIEU = 'grid grid-cols-[28px_minmax(11rem,1.2fr)_5.5rem_8rem_minmax(16rem,1.6fr)] items-start gap-x-3';

/**
 * CHUYỂN LỚP NHIỀU EM (R5.3) — em đã chọn ở lớp FT ("Chuyển lớp…" khi chọn nhiều em). P9a: Xét lại lộ trình (N108 đã bỏ) không mở panel này.
 * Tuần + Lý do chung, mỗi em một ô lớp; em chưa chọn lớp = bỏ qua.
 * Gửi tuần tự từng em `POST /students/:id/transfer` — em lỗi giữ hàng đỏ + chữ lỗi, em đã chuyển không gửi lại.
 * ponytail: mỗi em một lời gọi (≤ TOI_DA_NHIEU_EM em/lần); cần một lời gọi gộp khi chuyển > 50 em.
 */
export function ChuyenLopNhieuEm({ classId, onClose, onDone, emIds, lop: lopNguon }: {
  classId: number; onClose: () => void; onDone?: () => void;
  /** R5.3: em đã chọn ở lớp FT (thay "Chuyển tiếp lớp"). `lop` = lớp đang xem (mã + chi nhánh cho "+ Mở lớp mới…"). */
  emIds: number[]; lop: { code: string; branchId: number };
}) {
  const toast = useToast(), moVuaSinh = useViecVuaSinh();
  const { homNay } = useNgayNghiepVu();
  const dt = useDienThoai();
  const ro = useApi<EmRoster[]>(`/classes/${classId}/roster`, [classId]);
  /* PR-09 (B4-07): danh sách em chụp ở lần nạp đầu — sau khi gửi, sĩ số tải lại không còn em vừa bị người khác Tạm dừng; em đó vẫn ở lại panel với lý do. */
  const emDau = useRef<EmRoster[] | null>(null);
  if (ro.data && !emDau.current) emDau.current = ro.data.filter((r) => emIds.includes(r.id));
  const data: { lop: { id: number; code: string }; em: EmXetLai[] } | null = emDau.current ? { lop: { id: classId, code: lopNguon.code }, em: emDau.current
    .map((r) => ({ studentId: r.id, ten: r.fullName, dob: r.dob, lenh: r.lenhChuyen, moc: r.mocChuyen, huong: null, tyLe: null, lopHienTai: { id: classId, code: lopNguon.code } })) } : null;
  const { error, reload } = ro;
  const [moLop, setMoLop] = useState<number | null>(null);
  const [lopMoi, setLopMoi] = useState(0);
  const [boChon, setBoChon] = useState<ReadonlySet<number>>(new Set());
  const [lop, setLop] = useState<Record<number, number | null>>({});
  const [xem, setXem] = useState<Record<number, XemEm>>({});
  const [loiEm, setLoiEm] = useState<Record<number, string>>({});
  const [daXong, setDaXong] = useState<ReadonlySet<number>>(new Set());
  const [mucTieu, setMucTieu] = useState<Record<number, string>>({});
  const tuanChon = homNay ? tuanChonDuoc(homNay) : [];
  const [tuan, setTuan] = useState('');
  const [lyDo, setLyDo] = useState('');
  const [trungEm, setTrungEm] = useState<Record<number, Trung>>({});   // N295 ㉔: HV có người khác vừa đổi quyết định
  const [lopChung, setLopChung] = useState<number | null>(null);   // N298 ⑥
  const rieng = useRef(new Set<number>());   // HV đã đổi lớp riêng: chọn lớp chung không đụng
  const luot = useRef(`${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`);   // N295 ㉕: cả panel = một lượt, mỗi người nhận một tin
  const [chamBg, setChamBg] = useState(false);
  const [taoBanGiao, setTaoBanGiao] = useState(true);   // N291 A: MỘT ô cho cả lượt, mặc định bật như panel một HV
  const sinh = useRef(new Map<string, ViecSinh>());   // 43c: việc vừa giao của mọi HV đã lưu ở panel này, bỏ trùng
  const daLuu = useRef<{ sid: number; dao: number }[]>([]);   // N291 C1: mọi HV đã lưu ở panel này, theo thứ tự — toast Hoàn tác trả lại cả lượt
  const [busy, setBusy] = useState(false);
  const lf = useLoiForm();
  const moiNhat = useRef<Record<number, number | null>>({});
  useEffect(() => { if (!tuan && tuanChon[0]) setTuan(tuanChon[0]); }, [tuan, tuanChon]);

  const ds = (data?.em ?? []).slice(0, TOI_DA_NHIEU_EM);
  const rows = ds.map((e) => ({ e, chon: !boChon.has(e.studentId), lop: lop[e.studentId] ?? null, xong: daXong.has(e.studentId) }));
  /* OV6-DOC-CHON: mọi em cùng lớp nguồn (roster của `classId`) → lớp chuyển đến giống nhau: MỘT GET cho cả panel (trước một GET mỗi em, ≤ 50).
     Hỏi theo em đầu CHƯA chuyển — em đã chuyển thì `lop-dich` tính theo lớp mới của em. */
  const emMau = ds.find((e) => !daXong.has(e.studentId))?.studentId ?? null;
  const lopDich = useApi<LopDichData>(emMau ? `/chuyen-lop/lop-dich?studentId=${emMau}` : null, [emMau, lopMoi]);
  const { gui: canGui, boQua } = chonGuiNhieuEm(rows);
  /* N56 ②: Lý do tuỳ chọn — trừ khi có em được chọn lớp KHÁC gợi ý Cuối khoá (`canLyDo` máy chủ, một Lý do chung). */
  const canLyDo = canGui.some((r) => { const x = xem[r.e.studentId]; return !!x && 'canLyDo' in x && x.canLyDo; });
  const LUAT: LuatTruong[] = [{ khoa: 'tuan', nhan: t('Tuần bắt đầu'), chon: true }, ...(canLyDo ? [{ khoa: 'ly-do', nhan: t('Lý do'), toiThieu: 1 }] : [])];
  /* I1 (§7): em Lên FT từ lớp thường mà chưa có Target nào → ô Target ở hàng em; thiếu thì "Còn thiếu: Target · {tên}". */
  const coKck = (sid: number) => { const x = xem[sid]; return !(x && 'coKck' in x) || x.coKck; };
  const hoiTarget = (sid: number) => { const x = xem[sid]; return !!x && 'hoiTarget' in x && x.hoiTarget; };
  const loi: LoiTruong[] = [...dsLoi(LUAT, { tuan, 'ly-do': lyDo }),
    ...canGui.flatMap((r) => { const l = hoiTarget(r.e.studentId) ? docOTarget(mucTieu[r.e.studentId] ?? '', coKck(r.e.studentId)).loi : null;
      return l ? [{ khoa: `muc-tieu-${r.e.studentId}`, nhan: `Target · ${r.e.ten}`, lyDo: dichChu(l) }] : []; })];
  /* M1: còn em chưa xem trước được lớp + tuần đang chọn (đang tải, lỗi) → chưa biết có cần Target, sẽ giao việc gì → chưa cho gửi. */
  const chuaXem = (sid: number) => { const x = xem[sid]; return !x || !('seGiao' in x) || thieuTuan(x.seGiao?.g, tuan, homNay); };
  const choXem = canGui.some((r) => chuaXem(r.e.studentId));
  const daSua = Object.values(lop).some((v) => v !== null) || !!lyDo.trim() || !taoBanGiao;
  /** Quyết định đang chờ của HV đã tắt Bàn giao mà lượt này chưa bấm ô → giữ tắt. */
  const giuBgTat = (e: EmXetLai) => !chamBg && !!e.lenh && !e.lenh.banGiao;

  /* Tuần xa: xem trước kèm tuần. Đổi sang tuần chưa có trong bản đã xem → xem lại HV đã chọn lớp, 5 HV một lần; bản của tuần cũ về sau thì bỏ. */
  const tham = thamTuanXa(tuan, homNay);
  const thamMoi = useRef(tham);
  thamMoi.current = tham;
  useEffect(() => {
    const ds = rows.filter((r) => r.lop !== null && !r.xong && chuaXem(r.e.studentId));
    void (async () => {
      for (let i = 0; i < ds.length && thamMoi.current === tham; i += 5) await Promise.all(ds.slice(i, i + 5).filter((r) => moiNhat.current[r.e.studentId] === r.lop).map((r) => chonLop(r.e.studentId, r.lop, laFt(r.lop))));
    })();
  }, [tham]);
  const laFt = (id: number | null) => !!lopDich.data?.lop.find((l) => l.id === id)?.ft;
  const chonLop = async (sid: number, id: number | null, dichFt: boolean) => {
    const kem = thamMoi.current, dung = () => moiNhat.current[sid] === id && thamMoi.current === kem;
    moiNhat.current[sid] = id;
    setLop((m) => ({ ...m, [sid]: id }));
    setLoiEm((m) => { const { [sid]: _, ...con } = m; return con; });
    setTrungEm((m) => { const { [sid]: _, ...con } = m; return con; });
    if (id === null) return;
    setXem((m) => ({ ...m, [sid]: { nap: true } }));
    await api.get<XemChuyenLopData>(`/students/${sid}/chuyen-lop?toClassId=${id}${kem}`)
      .then((r) => { if (dung()) setXem((m) => ({ ...m, [sid]: { nguonFt: r.hienTai.ft, dichFt, khiChuyen: r.khiChuyen, canhBao: r.canhBao, hoiTarget: canHoiTarget(r.hienTai.ft, dichFt, r.targetSan), coKck: r.datKck, canLyDo: !!r.canLyDo, caseDoiGv: r.caseDoiGv ?? [],
        seGiao: r.seGiao ? { g: r.seGiao, hanBg: (tv) => (r.lenh?.tuan === tv ? r.lenh.hanGvcn : null)
          ?? hanBanGiaoLenh({ ngay: r.today, tuanVao: tv || null }).gvcn } : null } })); })
      .catch((e: any) => { if (dung()) { setXem((m) => ({ ...m, [sid]: { loi: loiMayChu(e) } })); setLoiEm((m) => ({ ...m, [sid]: loiMayChu(e) })); } });
  };
  /* N298 ⑥: một lớp cho mọi HV đang tick, trừ HV đã đổi riêng. Điền hết ô lớp ngay, xem trước 5 HV một lần. */
  const chonChung = async (id: number | null) => {
    setLopChung(id);
    const ft = laFt(id);
    const sids = rows.filter((r) => r.chon && !r.xong && !rieng.current.has(r.e.studentId)).map((r) => r.e.studentId);
    for (const s of sids) moiNhat.current[s] = id;
    setLop((m) => ({ ...m, ...Object.fromEntries(sids.map((s) => [s, id])) }));
    setXem((m) => ({ ...m, ...Object.fromEntries(sids.map((s) => [s, { nap: true }])) }));
    for (let i = 0; i < sids.length; i += 5) await Promise.all(sids.slice(i, i + 5).filter((s) => moiNhat.current[s] === id).map((s) => chonLop(s, id, ft)));
  };

  /* N367: MỘT hộp cho cả lượt, gộp việc của mọi HV sắp gửi (trừ HV giữ tắt Bàn giao). */
  const viecCua = (r: (typeof canGui)[number], coBg = taoBanGiao): ViecSeGiao[] => { const x = xem[r.e.studentId]; return x && 'seGiao' in x ? x.seGiao?.g[coBg && !giuBgTat(r.e) ? 'viecGiao' : 'baoLai']?.[tuan] ?? [] : []; };
  const daHoi = useRef<Record<number, { viec: string; giao: boolean }>>({});   // "Lưu đè" ở dòng HV giữ lựa chọn đã bấm trong hộp; việc của HV đó đổi thì hỏi lại
  const hop = useHopGiaoViec();
  /** `deEm`: bấm "Lưu đè" ở dòng HV này → chỉ gửi HV đó, theo mốc mới. */
  const gui = (deEm?: number) => {
    lf.bam();
    const dsGui = deEm ? canGui.filter((r) => r.e.studentId === deEm) : canGui;
    if (loi.length > 0 || !dsGui.length || choXem) return;
    const viecGiao = gopViecSeGiao(dsGui.flatMap((r) => viecCua(r)));
    const cu = deEm ? daHoi.current[deEm] : undefined;
    if (!viecGiao.length || cu?.viec === JSON.stringify(viecCua(dsGui[0]))) { void luu(dsGui, cu?.giao ?? true, viecGiao.length, deEm); return; }
    const bien = { hv: dsGui.length, n: viecGiao.length };
    const tin = homNay && laChuyenNgay(tuan, homNay) ? [...new Set(dsGui.flatMap((r) => { const x = xem[r.e.studentId]; return x && 'seGiao' in x && x.seGiao?.g.tinNgay || []; }))] : [];
    hop.mo({ tieuDe: t('Chuyển {hv} HV và giao {n} việc', bien), viec: viecGiao, tin, chi: taoBanGiao ? t('Chỉ chuyển lớp') : undefined, chinh: t('Chuyển và giao việc'),
      luu: async (giao) => {
        for (const r of dsGui) daHoi.current[r.e.studentId] = { viec: JSON.stringify(viecCua(r)), giao };
        const hong = await luu(dsGui, giao, giao ? viecGiao.length : gopViecSeGiao(dsGui.flatMap((r) => viecCua(r, false))).length, deEm, true); if (hong) throw new Error(hong);
      } });
  };
  /** Trả câu lỗi khi KHÔNG HV nào lưu được mà không phải do người khác vừa đổi (hộp ở lại); còn lại lỗi nằm ở từng hàng. */
  const luu = async (dsGui: typeof canGui, giao: boolean, soViec: number, deEm?: number, trongHop = false): Promise<string | null> => {
    const tao = giao && taoBanGiao;
    /* M5: đang gửi thì ✕ / Esc / Đóng bị khoá (`dong` bỏ qua khi busy) — vòng gửi chạy hết mọi em rồi mới báo kết quả. */
    setBusy(true);
    const ok: number[] = []; const hong: Record<number, string> = {}; const trung: Record<number, Trung> = {};
    let khongRo = 0;
    for (const r of dsGui) {
      const sid = r.e.studentId;
      const noiDung = { toClassId: r.lop, tuan, lyDo: lyDo.trim(), banGiao: giuBgTat(r.e) ? undefined : tao, mucTieu: hoiTarget(sid) ? docOTarget(mucTieu[sid] ?? '', coKck(sid)).giaTri : undefined };
      const daGhi = (dao?: number | null) => { ok.push(sid); if (dao) daLuu.current.push({ sid, dao }); };
      try {
        const r1 = await api.post<{ dao?: number; viecSinh?: ViecSinh[] }>(`/students/${sid}/transfer`, { ...noiDung, luot: luot.current, moc: deEm ? trungEm[deEm]?.moc : r.e.moc, luuDe: deEm ? true : undefined });
        for (const v of r1?.viecSinh ?? []) sinh.current.set(khoaViecSinh(v), v);
        daGhi(r1?.dao);
      } catch (e: any) {
        const tr = docTrung(e);
        if (daLuuRoi(tr?.cuaToi, noiDung)) { daGhi(tr?.cuaToi?.dao); continue; }
        if (tr) trung[sid] = tr;
        else if (chuaRo(e)) khongRo += 1;
        hong[sid] = !tr && chuaRo(e) ? t('Chưa rõ đã lưu chưa · Thử lại') : loiMayChu(e);
      }
    }
    setBusy(false);
    if (ok.length) { xongChuyen(); setDaXong((s) => new Set([...s, ...ok])); }
    const bo = (m: Record<number, any>) => Object.fromEntries(Object.entries(m).filter(([s]) => !dsGui.some((r) => r.e.studentId === Number(s))));
    setLoiEm((m) => ({ ...bo(m), ...hong })); setTrungEm((m) => ({ ...bo(m), ...trung }));
    const k = Object.keys(hong).length;
    /* Một toast cho cả lượt: có HV đã lưu → luôn giữ nút Hoàn tác; gửi lại được hết → toast lỗi cũ bị thay. */
    const key = `chuyen-lop-nhieu-${classId}`, n = daLuu.current.length;
    const chuLoi = [k > khongRo ? t('{n} HV chưa chuyển được — xem lỗi ở từng hàng', { n: k - khongRo }) : null, khongRo ? t('{n} HV chưa rõ đã lưu chưa · Thử lại', { n: khongRo }) : null].filter(Boolean).join(' · ');
    const gay = k && !ok.length && !Object.keys(trung).length && trongHop ? Object.values(hong)[0] : null;
    if (gay) return gay;
    const het = !k && dsGui.length === canGui.length, so = !k && !deEm ? soViec : 0;
    if (het) { onDone?.(); onClose(); }
    if (n) {
      const chu = [kemGiao(homNay && laChuyenNgay(tuan, homNay) ? t('Đã chuyển {n} HV', { n }) : t('Đã quyết định chuyển lớp {n} HV', { n }), so), chuLoi].filter(Boolean).join(' · ');
      /* 43c: cả lượt xong mới mở khung việc; còn HV lỗi thì ở lại form. Lượt gửi nhiều lần thì số việc của lần cuối không phải số của cả lượt. */
      if (!(het && moVuaSinh([...sinh.current.values()], { chu, so: n === dsGui.length ? so : undefined, xong: !so && canGui.every((r) => r.e.lenh) ? t('Đã lưu quyết định chuyển lớp') : undefined, hoan: hoanTacCaLuot }))) toast.hoanTac(chu, () => void hoanTacCaLuot(), { key });
    } else if (chuLoi) toast.push('error', chuLoi, { key });
    return null;
  };
  /* N291 C1: trả từng HV về đúng trước lượt này, HV lưu sau trả trước; HV người khác đã sửa → nêu tên, HV khác vẫn trả. */
  const hoanTacCaLuot = async () => {
    const hong: string[] = [], con: typeof daLuu.current = [];
    let n = 0;
    for (const { sid, dao } of daLuu.current.splice(0).reverse()) {
      try {
        await hoanTacLuot(sid, dao);
        n += 1;
        setDaXong((s) => { const n = new Set(s); n.delete(sid); return n; });
      } catch (e: any) { hong.push(loiMayChu(e)); con.unshift({ sid, dao }); }
    }
    daLuu.current.unshift(...con);
    xongChuyen(); onDone?.();
    toast.push(hong.length ? 'error' : 'ok', [n ? t('Đã hoàn tác {n} HV', { n }) : null, ...new Set(hong)].filter(Boolean).join(' · '));
    return !hong.length;
  };

  const tieuDe = data ? `${t('Chuyển lớp')} · ${data.lop.code} · ${t('{n} HV', { n: ds.length })}` : t('Chuyển lớp');
  const dong = () => { if (!busy) onClose(); };
  if (error && !data) return <KhungPanel hd="chuyen-lop" tieuDe={tieuDe} rong="toan" onDong={onClose}><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></KhungPanel>;
  if (!data) return <KhungPanel hd="chuyen-lop" tieuDe={tieuDe} rong="toan" onDong={onClose}><div className="mt-3"><Skeleton rows={6} /></div></KhungPanel>;
  if (!ds.length) {
    return <KhungPanel hd="chuyen-lop" tieuDe={tieuDe} onDong={onClose} chan={{}}><p className="mt-3 text-sm text-slate-400">{t('Không còn HV cần xét lại.')}</p></KhungPanel>;
  }

  const tomTat = canGui.filter((r) => { const x = xem[r.e.studentId]; return !x || !('loi' in x); }).map((r) => {   // lỗi xem trước nằm ở dòng HV
    const x = xem[r.e.studentId];
    return !x || 'nap' in x ? { k: r.e.studentId, chu: t('{ten} · đang xem trước…', { ten: r.e.ten }), vang: false, cho: true }
      : { k: r.e.studentId, chu: 'loi' in x ? '' : dichChu(tomTatChuyenEm(r.e.ten, x.nguonFt, x.dichFt, x.khiChuyen.map((c) => dichChu(c)))), vang: 'loi' in x ? false : x.canhBao, cho: false };
  });
  const vang = tomTat.some((x) => x.vang);
  const seGiao = canGui.flatMap((r) => { const x = xem[r.e.studentId]; return x && 'seGiao' in x && x.seGiao ? [{ g: x.seGiao.g, hanBanGiao: x.seGiao.hanBg(tuan), viec: x.seGiao.g.viecGiao?.[tuan], baoLai: x.seGiao.g.baoLai?.[tuan], tat: giuBgTat(r.e) }] : []; });

  return (
    <KhungPanel hd="chuyen-lop" rong="toan" tieuDe={tieuDe} onDong={dong}
      quyChe={quyCheChuyenLop({ deXuat: false, ngayNay: !!homNay && laChuyenNgay(tuan, homNay), tuan: tuan || null, homNay })}
      chan={{
        daSua, huy: { onClick: dong, disabled: busy },
        conThieu: conThieuChu(lf.daBam, loi),
        dongTren: (
          <p className="m-0 px-4 pt-2 text-xs tabular-nums text-slate-400" role="status">
            {t('Chuyển')} <b className="text-slate-100">{canGui.length}</b> · {t('Bỏ qua')} <b className="text-slate-100">{boQua}</b> {t('(chưa chọn lớp)')}
          </p>
        ),
        chinh: <button type="button" className="btn btn-primary min-h-[44px] max-sm:flex-1 sm:min-h-0" onClick={() => gui()} disabled={busy || !canGui.length || choXem}>
          {busy ? t('Đang lưu…') : homNay && laChuyenNgay(tuan, homNay) ? t('Chuyển ngay · {n} HV', { n: canGui.length }) : `${tuan && homNay ? t('Chuyển từ {tuan}', { tuan: tuanLich(tuan, homNay) }) : dichChu(CHU_CHUYEN_LOP.quyetDinh)} · ${t('{n} HV', { n: canGui.length })}`}</button>,
      }}>
      {hop.hop}
      {data.em.length > TOI_DA_NHIEU_EM && <p className="mb-0 mt-1 text-xs text-slate-400">{t('Hiện {a}/{b} HV — chuyển xong sẽ hiện tiếp.', { a: TOI_DA_NHIEU_EM, b: data.em.length })}</p>}

      {ds.length > 1 && (
        <div className="mt-3 sm:max-w-[calc(50%-6px)]">
          <Truong nhan={t('Lớp chung')} tuyChon as="div">
            <ChonLop ds={dsLopDich(lopDich.data?.lop ?? [])} value={lopChung} onChange={(id) => void chonChung(id)} ariaLabel={t('Lớp chung')} tat={busy || !lopDich.data} />
          </Truong>
        </div>
      )}

      <div role={dt ? 'list' : 'table'} aria-label={`${t('Chuyển lớp')} · ${data.lop.code}`} className={dt ? 'mt-3 space-y-2' : 'surface-2 mt-3 overflow-x-auto rounded-lg'}>
        {!dt && (
          <div role="row" className={`${LUOI_NHIEU} min-w-max border-b px-3 py-2 text-[12px] font-semibold text-slate-500 lg:min-w-0`} style={{ borderColor: 'var(--line)' }}>
            <span role="columnheader"><span className="sr-only">{t('Chọn')}</span></span>
            <span role="columnheader">{t('Học viên')}</span>
            <span role="columnheader" />
            <span role="columnheader">{t('Đang ở')}</span>
            <span role="columnheader">{t('Lớp chuyển đến')}</span>
          </div>
        )}
        <div role={dt ? undefined : 'rowgroup'} className={dt ? 'space-y-2' : 'divide-y'} style={dt ? undefined : { borderColor: 'var(--line)' }}>
          {rows.map((r) => (
            <HangNhieuEm key={r.e.studentId} e={r.e} dt={dt} homNay={homNay ?? ''} lopDich={lopDich} chon={r.chon} xong={r.xong} lop={r.lop} loi={loiEm[r.e.studentId] ?? null} busy={busy}
              hoiTarget={hoiTarget(r.e.studentId)} coKck={coKck(r.e.studentId)} mucTieu={mucTieu[r.e.studentId] ?? ''} onMucTieu={(v) => setMucTieu((m) => ({ ...m, [r.e.studentId]: v }))}
              loiTarget={lf.daBam ? loi.find((l) => l.khoa === `muc-tieu-${r.e.studentId}`)?.lyDo ?? null : null}
              onChon={(v) => setBoChon((s) => { const n = new Set(s); if (v) n.delete(r.e.studentId); else n.add(r.e.studentId); return n; })}
              onLop={(id, ft) => { rieng.current.add(r.e.studentId); void chonLop(r.e.studentId, id, ft); }}
              onLuuDe={trungEm[r.e.studentId]?.moc && !choXem ? () => gui(r.e.studentId) : undefined} moLopMoi={lopNguon ? () => setMoLop(r.e.studentId) : undefined}
              onThuLai={r.lop !== null && 'loi' in (xem[r.e.studentId] ?? {}) ? () => void chonLop(r.e.studentId, r.lop, laFt(r.lop)) : undefined} />
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Truong nhan={t('Tuần bắt đầu')} batBuoc as="div" loi={lf.loiCua(loi, 'tuan')}>
          <OTuanBatDau tuanChon={tuanChon} tuan={tuan} setTuan={setTuan} homNay={homNay} oProps={lf.o(loi, 'tuan')} />
        </Truong>
        <Truong nhan={t('Lý do')} batBuoc={canLyDo} tuyChon={!canLyDo} loi={lf.loiCua(loi, 'ly-do')} phu={canLyDo ? t('Khác gợi ý: cần lý do') : undefined}>
          <textarea className="field w-full" rows={2} maxLength={2000} {...lf.o(loi, 'ly-do')} value={lyDo} onChange={(e) => setLyDo(e.target.value)}
            placeholder={t('Ví dụ: Gộp lớp')} />
        </Truong>
      </div>

      {tomTat.length > 0 && (
        <Khoi tieuDe={t('Khi chuyển, web sẽ')}>
          <div className={vang ? 'rounded-lg border p-3' : ''} style={vang ? khoiVang : undefined} role={vang ? 'note' : undefined}>
            <ul className="m-0 list-disc space-y-1 pl-5 text-sm text-slate-200">
              {tomTat.map((x) => <li key={x.k} className={x.cho ? 'text-slate-400' : ''}>{x.chu}</li>)}
            </ul>
          </div>
        </Khoi>
      )}
      {seGiao.length > 0 && <SeGiao ds={seGiao} ngayNay={!!homNay && laChuyenNgay(tuan, homNay)} hanVao={tuan && homNay ? hanTruocTuanVao(tuan, homNay) : null} tao={taoBanGiao} onTao={(v) => { setTaoBanGiao(v); setChamBg(true); }} disabled={busy} />}
      <KhoiCaseDoi nhieu ds={canGui.flatMap((r) => { const x = xem[r.e.studentId]; return x && 'caseDoiGv' in x ? x.caseDoiGv : []; })} />
      {moLop !== null && lopNguon && (
        <ClassCreatePanel moHoSo={false} khoa={`${t('Chuyển lớp')} · ${lopNguon.code}`} macDinh={{ branchId: lopNguon.branchId, chuongTrinh: 'FT', loTrinh: 'LT1', previousClassId: classId }}
          onClose={() => setMoLop(null)} onDone={(l) => { setLopMoi((n) => n + 1); rieng.current.add(moLop); void chonLop(moLop, l.id, true); setMoLop(null); }} />
      )}
    </KhungPanel>
  );
}

/** Một em ở panel nhiều em — 1440 một hàng bảng, 375 một thẻ. Danh sách lớp chuyển đến chung cả panel (`lopDich`, cùng lớp nguồn). */
function HangNhieuEm({ e, dt, homNay, chon, xong, lop, loi, busy, onChon, onLop, onLuuDe, onThuLai, hoiTarget, coKck, mucTieu, onMucTieu, loiTarget, lopDich, moLopMoi }: {
  e: EmXetLai; dt: boolean; homNay: string; chon: boolean; xong: boolean; lop: number | null; loi: string | null; busy: boolean;
  lopDich: ApiState<LopDichData>; moLopMoi?: () => void;
  hoiTarget: boolean; coKck: boolean; mucTieu: string; onMucTieu: (v: string) => void; loiTarget: string | null;
  onChon: (v: boolean) => void; onLop: (id: number | null, dichFt: boolean) => void; onLuuDe?: () => void; /** Lỗi xem trước. */ onThuLai?: () => void;
}) {
  const dsLop = lopDich.data?.lop ?? [];
  const khoa = busy || xong || !chon;
  const final = e.tyLe === null ? null : <b className={`tabular-nums ${e.tyLe * 100 < nguongThuongHienTai().hocLai ? 'text-bad' : 'text-slate-100'}`}>{chuTyLeXetLai(e.tyLe)}</b>;
  const oLop = xong ? <span className="text-sm text-ok">{t('Đã quyết định chuyển lớp')}</span>
    : lopDich.error ? <span className="text-xs text-late">{lopDich.error.message} <button type="button" className="link border-0 bg-transparent p-0" onClick={lopDich.reload}>{t('Thử lại')}</button></span>
      : lopDich.loading ? <span className="text-xs text-slate-500">{t('Đang tải lớp…')}</span>
        : <ChonLop ds={dsLopDich(dsLop)} value={lop} onChange={(id) => onLop(id, !!dsLop.find((l) => l.id === id)?.ft)} ariaLabel={t('Lớp chuyển đến của {ten}', { ten: e.ten })} tat={khoa} invalid={!!loi}
            moLopMoi={khoa ? undefined : moLopMoi} />;
  const nhacTuan = !xong && dsLop.find((l) => l.id === lop)?.tuanCuoi && <span className="mt-1 block text-xs"><LopTuanCuoi /></span>;
  /* N236: em đã quyết định → không ô tick (không ô xám), giữ chỗ cho tên thẳng hàng. */
  const oChon = xong ? <span aria-hidden className="mt-1 inline-block h-4 w-4" />
    : <input type="checkbox" className="mt-1 h-4 w-4" aria-label={t('Chọn {ten}', { ten: e.ten })} checked={chon} disabled={busy} onChange={(ev) => onChon(ev.target.checked)} />;
  const ten = <span className="block min-w-0"><span className="font-semibold text-slate-100">{e.ten}</span><NgaySinh dob={e.dob} />{e.huong && <span className="block text-xs text-slate-400">{t('Đã chốt: {x}', { x: DA_CHOT[e.huong] })}</span>}
    {e.lenh && !xong && <span className="block text-xs text-slate-400">{t('Đã có quyết định: {ds}', { ds: [e.lenh.lop, tuanLich(e.lenh.tuan, homNay)].filter(Boolean).join(' · ') })}</span>}</span>;
  /* I1: Target gọn dưới ô lớp, chỉ khi em chưa có Target nào (§7). */
  const oTarget = hoiTarget && !xong && (
    <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="text-xs font-bold text-slate-200">Target <span aria-hidden className="text-bad">*</span></span>
      <OTarget value={mucTieu} onChange={onMucTieu} ariaLabel={t('Target của {ten}', { ten: e.ten })} disabled={khoa} coKck={coKck} oProps={{ id: `o-muc-tieu-${e.studentId}`, 'aria-invalid': !!loiTarget }} />
      {loiTarget && <span className="text-xs text-late">{loiTarget === t('Chưa điền') ? (coKck ? t('HV chưa có Target — ghi band hoặc tích KCK') : t('HV chưa có Target — ghi band')) : loiTarget}</span>}
    </span>
  );
  const chuLoi = loi && <span role="alert" className="mt-1 block text-xs text-late">{dichChu(loi)}{onLuuDe && <> · <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" disabled={busy} onClick={onLuuDe}>{t('Lưu đè')}</button></>}{onThuLai && <> · <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" disabled={busy} onClick={onThuLai}>{t('Thử lại')}</button></>}</span>;
  const vien = loi ? { background: 'rgb(var(--late-bg-rgb))' } : undefined;   // hàng lỗi máy chủ: nền đỏ nhạt + chữ lỗi (không vạch trái)

  if (dt) {
    return (
      <div role="listitem" className={`surface-2 rounded-lg p-3 ${chon || xong ? '' : 'hang-mo'}`} style={vien}>
        <label className="flex min-h-[44px] items-start gap-2.5">
          {oChon}
          <span className="min-w-0 flex-1">{ten}</span>
          {final}
        </label>
        <p className="mb-2 mt-1 text-xs text-slate-400">{t('Đang ở {lop}', { lop: e.lopHienTai.code })}</p>
        <span className="mb-1 block text-[12px] font-bold text-slate-200">{t('Lớp chuyển đến')}</span>
        {oLop}{nhacTuan}{oTarget}{chuLoi}
      </div>
    );
  }
  return (
    <div role="row" className={`${LUOI_NHIEU} min-w-max px-3 py-2.5 text-sm lg:min-w-0 ${chon || xong ? '' : 'hang-mo'}`} style={vien}>
      <span role="cell">{oChon}</span>
      <span role="cell">{ten}</span>
      <span role="cell" className="pt-0.5">{final}</span>
      <span role="cell" className="pt-0.5 text-slate-200">{e.lopHienTai.code}</span>
      <span role="cell" className="min-w-0">{oLop}{nhacTuan}{oTarget}{chuLoi}</span>
    </div>
  );
}
