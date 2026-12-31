import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { DauKhan } from '../../ui/BieuTuong.tsx';
import { KhoiTuyen, MoViecBuoc } from '../yThuc/KhoiTuyen.tsx';
import type { TrangThaiBuoc, Tuyen } from '../yThuc/kieu.ts';
import { KhungPanel, MucDauNgoai, QuayLaiPanel, boChuRoi } from '../../ui/KhungPanel.tsx';
import { dauViec } from '../../ui/KhuonViec.tsx';
import { DauQuaHan, GioHan, NhanChoGv, NhanS } from '../../ui/Nhan.tsx';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { Card, Empty, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { ChonLop } from '../../ui/ChonLop.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { MUC_THEO_DOI, choSuaCua, chuDuTen, gopLop, mucHan, mucTheoDoi, nhanBacGon, soTheoDoi, tenTheoDoi, tenViecNhom, xepTheoDoi, type MucTd, type TenViecDu } from '@shared/domain/index.ts';
import { soHanGio } from '@shared/domain/hienThiNgay.ts';
import { boDau } from '@shared/huongDan/kieu.ts';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { DaiNhom, OViec, docGap, ghiGap, lopCh } from './DanhSachViec.tsx';
import { DaiChiXem, duongGiaoViec, lamMoiGiaoViec, useGiaoViec, useHn, type LoaiGiao } from './KhoiGiaoViec.tsx';
import { ThanViec, chanViec } from './KhungViecChung.tsx';
import { PanelBaoPhTvv } from './PanelBaoPhTvv.tsx';
import { KhungNguon, type TuyenCha } from './MucViecCon.tsx';
import { lucVn } from './gioVn.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { NganViecVanHanh } from '../worklist/MgmtTasksPage.tsx';
import { PanelViec } from './PanelViecLuoi.tsx';
import type { LoaiNhacMt } from './theoDoiViec.tsx';
import { moBuocChung, type EmTuyen } from '../yThuc/moBuocChung.ts';
import { buocDaiDien } from '../yThuc/viecCuaBuoc.ts';
import { NganCase } from '../students/NganCaseLuoi.tsx';
import { KhoiTheoDoiCase } from './KhoiTheoDoiCase.tsx';

import { PanelTraLai } from './PanelTraLai.tsx';
import { TenGon } from './TenGon.tsx';
import { BacVp } from '../../ui/BadgeDuKien.tsx';
/** `GET /my-work/theo-doi` (máy chủ `viecTheoDoi`). */
/** VH-1: việc Vận hành (`van_hanh`) cũng có người theo dõi — không gắn học viên (`studentId` null), panel = panel Vận hành sẵn có. */
/** PR Theo dõi việc: + việc chấm / Báo cáo PH / Case (máy chủ `nhomTheoDoiViec`, câu riêng). */
type LoaiTd = LoaiGiao | 'tra_lai' | 'van_hanh' | 'tuyen' | 'cham' | 'bc_ph' | 'case' | 'khai_bac' | 'ky_vong' | 'bc_ph_dot' | LoaiNhacMt;
/** Đợt 3 · Việc 8: dòng nhắc theo dõi được → nhóm Công việc của panel. */
const NHOM_NHAC: Partial<Record<LoaiTd, string>> = { khai_bac: 'khai_bac', ky_vong: 'ky_vong_dau_ra', bc_ph_dot: 'bc_ph_dot' };
/** TUYEN-3 (N72 ①, mockup v27 T8): dòng MỘT TUYẾN (máy chủ `theoDoiTuyen`) — `loai` tuyến · `khoa`; `viec` = việc N58 gom vào dòng này. */
type DongTuyen = { loai: 'vi_pham' | 'phoi_hop' | 'tinh_hinh' | 'cap_bac' | 'chuyen_lop' | 'doi_gv'; khoa: string; tieuDe: string; studentId: number | null; studentName: string | null;
  classCode: string | null; nhan: string; han: string | null; gio?: string | null; quaHan: boolean; ketThuc: boolean; ketThucLuc: string | null; chuoi: TrangThaiBuoc[]; viec: string[]; khoaLo?: string[]; toiGiao?: true; cn: number | null; /** Tên HV của dòng gộp lô (ô tìm). */ tenHv?: string[];
  /** Đợt 42a — SOS: chỉ còn Case (kỹ năng, người giữ) · mức SOS · "x/n" bước · chưa chọn bước / chờ Head duyệt; Vi phạm: bậc (`neu` = bậc nếu xử lý), BPXL không nhận. */
  gan?: { ten: string; nguoi: string | null }; chiConCase?: true; kns?: string[]; nguoiGiu?: string[]; sos?: number | null; tien?: { xong: number; tong: number }; choSos?: 'chon' | 'duyet'; bac?: { ten: string; neu?: true } };
export type DongTd = { loai: LoaiTd; refId: number; tieuDe: string; studentId: number | null; studentName: string | null; classCode: string | null;
  phuTrach: string | null; han: string | null; /** N326: giờ của hạn. */ gio?: string | null; quaHan: boolean; trangThai: 'mo' | 'xong' | 'bo'; nhanTrangThai: string; xongLuc: string | null; /** Chi nhánh của việc (null = không gắn chi nhánh). */ cn: number | null;
  /** TUYEN-3: dòng một tuyến (loai 'tuyen'). */ tuyen?: DongTuyen; /** KHAN (N84). */ khan?: boolean; /** N287 ①: việc tôi giao. */ toiGiao?: true; /** N279 ⑥: việc của tôi đang chờ GVCN sửa. */ giuCho?: true;
  /** PR Theo dõi việc: khoá việc chấm / Báo cáo PH · dòng Công việc của việc chấm (panel Nhập điểm). */ khoa?: string; viec?: WorkItem;
  /** Có mặt chỉ vì việc con: mở khối chỉ đọc qua tuyến này (`loại:khoá`). */ xem?: string;
  /** N493: việc chính máy tạo của tuyến người xem không mở được · Nhận thông tin Chuyển lớp: HV và lớp cũ. */ khungTuyen?: string; tenHv?: string[]; lopCu?: string[]; /** Trao đổi với PH · Chuyển lớp: "từ {lớp cũ}". */ tuLop?: string | null;
  /** N551: đợt Báo cáo PH — mã lớp (một lớp) · "Thiếu 8 / 12 lớp" · mã lớp thiếu (title). */ dotBc?: { studentName: string; statusLabel: string; contextLabel: string | null } };
type TheoDoi = { nhom: { loai: LoaiTd; ten: string; mo: DongTd[]; vuaXong: DongTd[] }[]; tuyen?: DongTuyen[]; /** Mã lớp có trong tab → id (ô "Mọi lớp", `lop=`). */ lop?: Record<string, number> };
export const khoaTd = (d: Pick<DongTd, 'loai' | 'refId' | 'tuyen'>) => (d.tuyen ? `tuyen:${d.tuyen.loai}:${d.tuyen.khoa}` : `${d.loai}:${d.refId}`);
/** Tên tuyến = phần đầu `tieuDe` máy chủ ("Vi phạm · WL 3", "Phối hợp SOS · MT2 · SOS 3", "Trao đổi với PH về kết quả Test"…). */
const tenTuyen = (x: Pick<DongTuyen, 'tieuDe'>) => x.tieuDe.split(' · ')[0];
/** Dòng tuyến → dòng danh sách chung (khoá `tuyen:{loai}:{khoa}`, nhãn "Đang ở {bước} · {người}" / "Xong {ngày}"). */
const tuDongTuyen = (x: DongTuyen): DongTd => ({ loai: 'tuyen', refId: 0, tieuDe: x.tieuDe, studentId: x.studentId, studentName: x.studentName, classCode: x.classCode,
  phuTrach: null, han: x.han, quaHan: x.quaHan, trangThai: x.ketThuc ? 'xong' : 'mo', nhanTrangThai: x.nhan, xongLuc: x.ketThucLuc, cn: x.cn, tuyen: x });

/**
 * MỤC "ĐANG THEO DÕI" (GV-2, N58; Đợt 42a, khung v75 màn 5) — mọi vai có Công việc. GỌI `/my-work/theo-doi` CHỈ khi mục đang mở (không lúc mở trang).
 * Chia năm mục (`mucTheoDoi`): Bạn giao · Đang phối hợp · Chuyển lớp mở sẵn, Chỉ còn Case · Vừa xong 7 ngày gập sẵn; trong mục hạn gần trước. Vai quản lý gộp theo lớp ở
 * Đang phối hợp và Chỉ còn Case. Hàng lọc: ô tìm (của trang) · Mọi lớp. Bấm dòng = panel CHỈ ĐỌC (`PanelTheoDoi`).
 */
export function DsTheoDoi({ chon, onMo, onCo, onThieu, nho, cn, khuLoc, onDem, onXoaLoc, theoLop }: { chon: string | null; onMo: (d: DongTd) => void; nho?: string;
  /** XM SVX: link chuông `theo-doi=loai:id` không có dòng (việc tôi giữ, tuyến đã xong quá 7 ngày) → trang mở việc như việc thường. */ onThieu?: (khoa: string) => void;
  /** Mở từ đường dẫn (`theo=`, F5, Quay lại): dòng đang chọn tìm thấy trong danh sách vừa nạp → panel dựng lại, không request thêm. */ onCo: (d: DongTd) => void;
  /** Ô chi nhánh ở đầu trang (null = mọi chi nhánh). */ cn: number | null;
  /** Chỗ của "Mọi lớp" trong hàng lọc của trang. */ khuLoc: HTMLElement | null;
  /** `soTheoDoi` của danh sách đang lọc (đầu trang) và của cả chi nhánh đang xem (cột mục); null = chưa nạp. */ onDem: (n: { loc: number; tat: number } | null) => void;
  /** Bỏ chữ tìm, lớp một lượt. */ onXoaLoc: () => void;
  /** Vai quản lý: gộp theo lớp. */ theoLop: boolean }) {
  const { data, error, loading, reload } = useApi<TheoDoi>('/my-work/theo-doi');
  const [params, setParams] = useSearchParams();   // bộ lọc ở địa chỉ (`q=`, `lop=`): F5, Quay lại giữ nguyên
  const datThamSo = (k: string, v: string | null) => boChuRoi(() => { const next = new URLSearchParams(params); if (v) next.set(k, v); else next.delete(k); setParams(next, { replace: true }); });
  const denGiao = params.get('loc') === 'da-giao';   // link cũ của nút "Đã giao": mở và cuộn tới mục Bạn giao, không lọc
  const lopLoc = Number(params.get('lop')) || null;
  const tim = boDau(params.get('q') ?? '').toLowerCase().trim();
  /* TUYEN-3 (N72 ①): MỘT dòng một tuyến — việc N58 thuộc tuyến (`viec`) gom vào dòng tuyến. */
  const viec = (data?.nhom ?? []).flatMap((g) => [...g.mo, ...g.vuaXong]);
  const gom = new Set((data?.tuyen ?? []).flatMap((x) => x.viec));
  const tatCa = [...(data?.tuyen ?? []).map(tuDongTuyen), ...viec.filter((x) => !gom.has(khoaTd(x)))];
  /* N287 ①: dòng tuyến tính là tôi giao khi có việc trong tuyến do tôi giao (việc đã gom vẫn nằm ở `data.nhom`). */
  const giaoKhoa = new Set(viec.filter((x) => x.toiGiao).map(khoaTd));
  const laGiao = (d: DongTd) => (d.tuyen ? !!d.tuyen.toiGiao || d.tuyen.viec.some((k) => giaoKhoa.has(k)) : !!d.toiGiao);
  const mucCua = (d: DongTd) => mucTheoDoi({ trangThai: d.trangThai, toiGiao: laGiao(d), loai: d.loai, tuyenLoai: d.tuyen?.loai ?? (d.khungTuyen ? 'chuyen_lop' : null), chiConCase: !!d.tuyen?.chiConCase });
  /* N344: chỉ việc của chi nhánh đang chọn; việc không gắn chi nhánh hiện ở mọi lựa chọn. */
  const trongCn = tatCa.filter((d) => cn == null || d.cn == null || d.cn === cn);
  const dsLop = [...new Set(trongCn.map((d) => d.classCode))].flatMap((ma) => (ma && data?.lop?.[ma] ? [{ id: data.lop[ma], ma }] : [])).sort((a, b) => a.ma.localeCompare(b.ma, 'vi', { numeric: true }));
  const hien = trongCn.filter((d) => (!lopLoc || (!!d.classCode && data?.lop?.[d.classCode] === lopLoc))
    && (!tim || [d.studentName, d.classCode, d.tieuDe, ...(d.tuyen?.tenHv ?? [])].some((s) => !!s && boDau(s).toLowerCase().includes(tim))));
  const muc = MUC_THEO_DOI.map(([k, nhan]) => ({ k, nhan, ds: hien.filter((d) => mucCua(d) === k)
    .sort(k === 'da' ? (a, b) => (b.xongLuc ?? '').localeCompare(a.xongLuc ?? '') : (a, b) => xepTheoDoi({ ...a, sos: a.tuyen?.sos }, { ...b, sos: b.tuyen?.sos })) })).filter((m) => m.ds.length > 0);
  const soLoc = data ? soTheoDoi(hien.map(mucCua)) : null, soTat = data ? soTheoDoi(trongCn.map(mucCua)) : null;
  useEffect(() => { onDem(soLoc === null || soTat === null ? null : { loc: soLoc, tat: soTat }); }, [soLoc, soTat, cn, lopLoc, tim]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Mục mở sẵn nhớ là GẬP, mục gập sẵn nhớ là MỞ (`+`). Đang tìm / lọc lớp: mở hết, gập mở lúc đó chỉ sống theo bộ lọc. Lớp: lớp đầu của Đang phối hợp mở sẵn (chốt ở lần nạp đầu). */
  const khoa = nho ? `pisa.cv.gap.${nho}` : null;
  const [gap, setGap] = useState(() => docGap(khoa));
  const [tay, setTay] = useState<ReadonlyMap<string, boolean>>(() => new Map());
  const dangLoc = !!tim || !!lopLoc, theoLoc = (k: string) => (dangLoc ? `${tim}|${lopLoc}|${k}` : k);
  const nhoMuc = (k: MucTd) => (k === 'da' ? '+vua-xong' : k === 'case' ? '+case' : k);
  const lopDau = useRef<string | null>(null);
  if (data && lopDau.current === null) lopDau.current = muc.find((m) => m.k === 'ph')?.ds[0]?.classCode ?? '';
  const moMuc = (k: MucTd) => (dangLoc ? tay.get(theoLoc(k)) ?? true : gap.has(nhoMuc(k)) === nhoMuc(k).startsWith('+'));
  const doiMuc = (k: MucTd, mo: boolean) => {
    if (dangLoc) { setTay((m) => new Map(m).set(theoLoc(k), mo)); return; }
    const s = new Set(gap); if (mo === nhoMuc(k).startsWith('+')) s.add(nhoMuc(k)); else s.delete(nhoMuc(k)); setGap(s); ghiGap(khoa, s);
  };
  const moLop = (k: MucTd, lop: string) => tay.get(theoLoc(`${k}/${lop}`)) ?? (dangLoc || (k === 'ph' && lop === lopDau.current));
  const doiLop = (k: MucTd, lop: string, mo: boolean) => setTay((m) => new Map(m).set(theoLoc(`${k}/${lop}`), mo));
  const goc = useRef<HTMLDivElement>(null);
  const daMo = useRef<string | null>(null);
  useEffect(() => {
    if (!chon) { daMo.current = null; return; }
    if (!data) return;
    /* Link chuông `theo-doi=loai:id` — việc đã gộp vào tuyến thì khớp theo việc, panel mở tuyến chứa nó. */
    const ds = [...(data.tuyen ?? []).map(tuDongTuyen), ...viec], d = ds.find((x) => khoaTd(x) === chon) ?? ds.find((x) => `${x.loai}:${x.refId}` === chon) ?? null;
    if (d) onCo(d); else if (!chon.startsWith('tuyen:')) onThieu?.(chon);
    /* Mục và lớp chứa dòng đang mở tự mở, một lần mỗi dòng: người dùng gập lại thì để yên. */
    const m = muc.find((x) => x.ds.some((y) => khoaTd(y) === chon));
    if (!m || daMo.current === chon) return;
    daMo.current = chon;
    if (!moMuc(m.k)) doiMuc(m.k, true);
    const lop = m.ds.find((y) => khoaTd(y) === chon)!.classCode;
    if (lop && !moLop(m.k, lop)) doiLop(m.k, lop, true);
  }, [data, chon]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Dòng đang mở luôn trong vùng nhìn, một lần mỗi dòng; link cũ "Đã giao" cuộn tới mục Bạn giao. */
  const daCuon = useRef<string | null>(null), daToi = useRef(false);
  useLayoutEffect(() => {
    if (denGiao && data && !daToi.current) {
      daToi.current = true;
      if (muc.some((m) => m.k === 'giao') && !moMuc('giao')) doiMuc('giao', true);
      goc.current?.querySelector('[data-muc="giao"]')?.scrollIntoView({ block: 'start' });
    }
    if (!chon) { daCuon.current = null; return; }
    if (daCuon.current === chon) return;
    const hang = goc.current?.querySelector(`[data-khoa="${CSS.escape(chon)}"]`);
    if (hang) { daCuon.current = chon; hang.scrollIntoView({ block: 'nearest' }); }
  });
  const loc = khuLoc && createPortal((dsLop.length > 0 || lopLoc) && <ChonLop className="w-auto min-w-[94px] max-w-[160px] shrink-0" gon ariaLabel={t('Lọc theo lớp')} macDinhTrong={t('Mọi lớp')} value={lopLoc} ds={dsLop}
    onChange={(id) => datThamSo('lop', id ? String(id) : null)} />, khuLoc);
  if (error) return <>{loc}<Card><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></Card></>;
  if (loading && !data) return <>{loc}<Card><Skeleton rows={6} /></Card></>;
  if (!hien.length) return <>{loc}{dangLoc
    ? <Empty title={t('Không có việc nào khớp bộ lọc')} action={<button type="button" className="btn btn-sm" onClick={onXoaLoc}>{t('Xoá lọc')}</button>} />
    /* mockup v27 T8c: rỗng — tuyến tự vào đây khi làm xong phần mình. */
    : <Empty title={t('Chưa theo dõi việc nào')} hint={t('Làm xong phần của bạn trong một việc, việc đó tự vào đây.')} />}</>;
  const dong = (d: DongTd, con = false) => <li key={khoaTd(d)} className="cvA-sub"><DongTheoDoiViec d={d} chon={chon === khoaTd(d)} con={con} onMo={() => onMo(d)} /></li>;
  return (
    <>{loc}<div className="cvA-cq" ref={goc}><div className="cvA co-pt cvA-mot" style={{ '--lop-ch': lopCh(hien) } as CSSProperties}>
      {/* N307 (mockup v45): một tiêu đề cột như danh sách việc — khung hẹp (dòng hai tầng) CSS ẩn. */}
      <div className="cv-cot-dau" aria-hidden><span>{t('Lớp')}</span><span>{t('HV')}</span><span>{t('Việc')}</span><span>{t('Phụ trách')}</span><span>{t('Hạn')}</span></div>
      {muc.map(({ k, nhan, ds }) => {
        const mo = moMuc(k), id = `td-${k}`;
        return (
          <section key={k} data-muc={k} className="card cvA-sub overflow-clip p-0" aria-label={dich(nhan)}>
            <DaiNhom nhan={dich(nhan)} so={ds.length} mo={mo} onMo={() => doiMuc(k, !mo)} dieuKhien={mo ? id : undefined} />
            {mo && <ul id={id} className="cvA-sub">
              {k === 'da' ? ds.map((d) => dong(d))
                : !theoLop || (k !== 'ph' && k !== 'case') ? <DsDong ds={ds} chon={chon} onMo={onMo} />
                : gopLop(ds.map((d) => ({ lop: d.classCode, d }))).map((g) => {
                  if (g.ds.length === 1) return dong(g.ds[0].d);
                  const moL = moLop(k, g.lop!), con = g.ds.map((x) => x.d);
                  return <Fragment key={`lop:${g.lop}`}><li className="cvA-sub"><DongGop ds={con} bung={moL} theoLop onBam={() => doiLop(k, g.lop!, !moL)} /></li>{moL && con.map((d) => dong(d, true))}</Fragment>;
                })}
            </ul>}
          </section>
        );
      })}
    </div></div></>
  );
}

/**
 * N358, N493, khung v75 màn 5: cột Việc ghi tên của `tenTheoDoi` ("Phối hợp SOS MT2", "Xử lý Vi phạm", "Case MT2") + mẩu của SOS ("2/4", "Chờ Head duyệt"); người ở cột Phụ trách.
 * Tuyến / N279 ⑥: người tách từ nhãn máy chủ "Đang ở {bước} · {người}"; chỉ còn Case: GV giữ Case; việc theo dõi tay (N58): người phụ trách. Không HV, không lớp: tên việc đã ở cột HV → không lặp.
 */
function chuDong(d: DongTd): { viec: TenViecDu; nguoi: string; them: string } {
  const x = d.trangThai === 'mo' ? d.tuyen : undefined, giu = x?.nguoiGiu ?? [];
  const [, ...nguoi] = d.trangThai === 'mo' && (d.tuyen || d.nhanTrangThai.startsWith('Đang ở ')) ? dich(d.nhanTrangThai).split(' · ') : [];
  const ten = soHv(d) || d.classCode || d.dotBc ? tenTheoDoi(d) : { viec: '', dau: null, nhat: null };
  return { viec: d.trangThai === 'bo' ? { ...ten, nhat: [ten.nhat, dich(d.nhanTrangThai)].filter(Boolean).join(' · ') } : ten,
    nguoi: giu.length ? (giu.length > 1 ? t('{n} GV', { n: giu.length }) : giu[0]) : nguoi.join(' · ') || x?.gan?.nguoi || (d.phuTrach && d.trangThai === 'mo' ? dich(d.phuTrach) : ''),
    them: choSua(d) ?? (x?.choSos === 'duyet' ? t('Chờ Head duyệt') : x?.tien && !x.chiConCase && !x.choSos ? `${x.tien.xong}/${x.tien.tong}` : '') };
}
/** L2-L08: việc đang chờ sửa vi phạm — hạn tạm dừng như ở danh sách Công việc (`DanhSachViec`). */
const choSua = (d: DongTd): string | null => (d.trangThai === 'mo' && !d.quaHan ? choSuaCua(d.nhanTrangThai) : null);
const HanTamDung = ({ han }: { han: string | null }) => { const ngayHan = useNgayHan(); return <NhanChoGv title={han ? t('hạn {ngay}', { ngay: ngayHan(han) }) : undefined}>{t('tạm dừng')}</NhanChoGv>; };
/** Tên HV · "n HV" của lô, của việc cả lớp; không biết HV nào → null. */
const soHv = (d: DongTd): string | null => d.studentName ?? (d.tenHv?.length === 1 ? d.tenHv[0] : d.tenHv?.length ? t('{n} HV', { n: d.tenHv.length })
  : d.viec?.count ? t('{n} HV', { n: d.viec.count }) : d.tuyen?.khoaLo || d.khungTuyen ? dich(/\d+ HV$/.exec(d.tieuDe)?.[0] ?? '') || null : null);
/** Cột HV: HV; việc của lớp ghi "Cả lớp"; không HV không lớp thì tên việc. */
const tenCot = (d: DongTd) => (d.dotBc ? dich(d.dotBc.statusLabel) : null) ?? soHv(d) ?? (d.classCode ? t('Cả lớp') : chuDuTen(tenTheoDoi(d)));
/** Trao đổi với PH: HV cùng lớp × nguồn gộp một dòng "n HV". */
const laGop = (d: DongTd) => !!d.studentName && (d.loai === 'bao_ph' || (!!d.tuyen && tenTuyen(d.tuyen) === 'Trao đổi với PH'));
/** Khoá gộp lớp × nguồn (mục Trao đổi với PH): đúng chữ ở cột Việc; Chuyển lớp từ nhiều lớp cũ vẫn một dòng, như danh sách. */
const khoaGop = (d: DongTd) => `${d.classCode ?? ''}|${chuDuTen(tenTheoDoi({ ...d, tuLop: null }))}`;

/**
 * Dòng của một mục. Trao đổi với PH (`laGop` — mockup v27 T8a "MB FOU 15 · 4 em"): em cùng lớp × nguồn gộp MỘT dòng "n em"; bấm dòng bung danh sách em ngay dưới
 * (mỗi em mở panel của mình). Em đang chọn (đường dẫn `theo=`) → dòng gộp bung sẵn.
 */
function DsDong({ ds, chon, onMo }: { ds: DongTd[]; chon: string | null; onMo: (d: DongTd) => void }) {
  const [mo, setMo] = useState<ReadonlySet<string>>(() => new Set());
  const nhomGop = new Map<string, DongTd[]>();
  for (const d of ds) if (laGop(d)) { const k = khoaGop(d); nhomGop.set(k, [...(nhomGop.get(k) ?? []), d]); }
  const daVe = new Set<string>();
  const ra: ReactNode[] = [];
  for (const d of ds) {
    const k = laGop(d) ? khoaGop(d) : null;
    const nhom = k ? nhomGop.get(k)! : null;
    if (!k || !nhom || nhom.length < 2) { ra.push(<li key={khoaTd(d)} className="cvA-sub"><DongTheoDoiViec d={d} chon={chon === khoaTd(d)} onMo={() => onMo(d)} /></li>); continue; }
    if (daVe.has(k)) continue;
    daVe.add(k);
    const bung = mo.has(k) || nhom.some((x) => khoaTd(x) === chon);
    ra.push(<li key={`gop:${k}`} className="cvA-sub"><DongGop ds={nhom} bung={bung} onBam={() => setMo((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; })} /></li>);
    if (bung) ra.push(<li key={`con:${k}`} className="cvA-sub cvA-con"><ul className="cvA-sub">
      {nhom.map((x) => <li key={khoaTd(x)} className="cvA-sub"><DongTheoDoiViec d={x} chon={chon === khoaTd(x)} onMo={() => onMo(x)} /></li>)}
    </ul></li>);
  }
  return <>{ra}</>;
}

/** Dòng gộp "n HV" (mọi việc của MỘT HV: tên HV, K2-L14): lớp · "n HV" › · tên việc · người (nhiều người → "n người") · hạn sớm nhất (quá hạn nếu có em quá hạn). `theoLop`: cả lớp, cột Việc ghi số HV mỗi mức SOS, số vi phạm. */
export function DongGop({ ds, bung, onBam, theoLop = false }: { ds: DongTd[]; bung: boolean; onBam: () => void; theoLop?: boolean }) {
  const hn = useHn();
  const ngayHan = useNgayHan();
  const chuEm = ds.map(chuDong), viec = tenViecNhom(chuEm.map((c) => c.viec));
  const nguoi = [...new Set(ds.flatMap((x, i) => (x.trangThai === 'mo' && x.tuyen?.nguoiGiu?.length ? x.tuyen.nguoiGiu : [chuEm[i].nguoi])).filter(Boolean))];
  const pt = nguoi.length > 1 ? t('{n} người', { n: nguoi.length }) : nguoi[0] ?? '';
  const conHan = ds.filter((x) => !choSua(x)), dung = !conHan.length;   // mọi HV đang chờ sửa → cả dòng tạm dừng
  const { han, gio } = (dung ? ds : conHan).reduce((a, x) => (soHanGio(x.han, x.gio, a.han, a.gio) < 0 ? x : a));   // N326
  const qua = ds.some((x) => x.quaHan);
  const hv = new Set(ds.map((x) => x.studentId ?? x.studentName)), dem = (f: (x: DongTd) => boolean) => ds.filter(f).length;
  const vp = dem((x) => x.tuyen?.loai === 'vi_pham'), muSos = [3, 2, 1].map((m) => [m, dem((x) => x.tuyen?.sos === m)] as const).filter(([, n]) => n > 0);
  const khac = ds.length - vp - muSos.reduce((a, [, n]) => a + n, 0);
  const muc = qua ? 'qua' : han ? (mucHan(han, hn) === 'qua' ? 'xa' : mucHan(han, hn)) : 'xa';
  return (
    <div onClick={onBam} className="cvA-v">
      <span className="cvA-lop">{ds[0].classCode}</span>
      <span className="cvA-ai"><button type="button" className="cvA-ten" aria-expanded={bung} onClick={(e) => { e.stopPropagation(); onBam(); }}>
        <span>{hv.has(null) && theoLop ? t('{n} việc', { n: ds.length }) : hv.size === 1 && ds[0].studentName ? <TenGon ten={ds[0].studentName} /> : t('{n} HV', { n: theoLop ? hv.size : ds.length })}</span><MuiChev noi nho mo={bung} /></button></span>
      {theoLop && khac < ds.length ? <span className="cvA-ct"><span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-dim">
        {muSos.map(([m, n]) => <span key={m} className="inline-flex items-center gap-1.5 tabular-nums"><NhanS muc={m} />{n}</span>)}
        {vp > 0 && <span className="tabular-nums">{t('Vi phạm {n}', { n: vp })}</span>}{khac > 0 && <span className="tabular-nums">{t('Việc khác {n}', { n: khac })}</span>}</span></span>
        : <span className="cvA-ct" title={chuDuTen(viec) || undefined}><OViec ten={viec} kn={[]} /></span>}
      <span className="cvA-pt" title={nguoi.join(', ') || undefined}><TenGon ten={pt} /></span>
      <span className={`cvA-hn ${dung || muc === 'xa' ? '' : muc}`}>{dung ? <HanTamDung han={han} /> : han ? <>{muc === 'qua' && <DauQuaHan />}<span>{ngayHan(han)}<GioHan gio={gio} /></span></> : <span className="sr-only">{t('không hạn')}</span>}</span>
    </div>
  );
}

/** Khuôn A: lớp · em · việc · phụ trách · trạng thái · hạn (ngày tô màu; cờ quá hạn của máy chủ — Trao đổi với PH "Chờ GV sửa" không quá hạn). */
function DongTheoDoiViec({ d, chon, con = false, onMo }: { d: DongTd; chon: boolean; /** Dòng trong nhóm lớp: ô lớp để trống. */ con?: boolean; onMo: () => void }) {
  const hn = useHn();
  const ngayHan = useNgayHan();
  /* TUYEN-3 (mockup v27 T8a, rà PTA #2281): MỘT khuôn dòng cho mọi loại (chữ ô Việc / Phụ trách: `chuDong`); chip SOS (Phối hợp SOS) cạnh tên em. */
  const { viec, nguoi, them } = chuDong(d);
  const gomBc = !!d.dotBc && !d.dotBc.studentName;   // N551: như `DanhSachViec`
  const lop = d.dotBc?.studentName || d.classCode || (d.khungTuyen ? / · ([^·]+) → /.exec(d.tieuDe)?.[1] ?? null : null);   // việc chính Chuyển lớp: lớp cũ, như dòng tuyến
  const sos = d.tuyen?.loai === 'phoi_hop' ? d.tuyen.sos ?? (Number(d.tieuDe.match(/SOS (\d)/)?.[1]) || null) : null, bac = d.tuyen?.bac, chuBac = bac && nhanBacGon(bac.ten);
  const laTen = !soHv(d) && !d.classCode;   // ô HV đang ghi tên việc: đủ chữ, không rút như tên người (N551)
  const muc = d.quaHan ? 'qua' : d.han ? (mucHan(d.han, hn) === 'qua' ? 'xa' : mucHan(d.han, hn)) : 'xa';
  return (
    <div data-khoa={khoaTd(d)} onClick={onMo} className={`cvA-v ${d.studentName || lop ? '' : 'cvA-kl'} ${gomBc ? 'cvA-gom' : ''} ${laTen ? 'cvA-tv' : ''} ${chon ? 'dang-chon' : ''}`}>
      <span className={`cvA-lop ${con ? 'invisible' : ''}`}>{lop}</span>
      <span className="cvA-ai"><button type="button" className="cvA-ten" title={d.dotBc?.contextLabel || tenCot(d) || undefined} aria-current={chon ? 'true' : undefined} onClick={(e) => { e.stopPropagation(); onMo(); }}>
        {d.trangThai === 'xong' && <span aria-hidden className="cvA-dx-dau">✓</span>}<span>{laTen ? tenCot(d) : <TenGon ten={tenCot(d)} />}</span></button>{sos ? <NhanS muc={sos} /> : null}
        {chuBac && (bac!.neu ? <span className="cv-nhan cv-nhan-dk" title={t('Bậc nếu xử lý')}><span className="sr-only">{t('Bậc nếu xử lý')} </span>{chuBac}</span> : <BacVp nho nhan={chuBac} title={t('Bậc vi phạm')} />)}{d.khan && d.trangThai === 'mo' && <DauKhan />}</span>
      <span className="cvA-ct" title={chuDuTen(viec) || undefined}><OViec ten={viec} kn={d.trangThai === 'mo' ? d.tuyen?.kns ?? [] : []}>{them && <span className="cv-them" data-giu="">{them}</span>}</OViec></span>
      <span className="cvA-pt" title={nguoi || undefined}>{nguoi === t('Chưa có TVV') || nguoi === t('TVV đã nghỉ') ? <span className="font-semibold text-soon">{nguoi}</span> : <TenGon ten={nguoi ?? ''} />}</span>
      <span className={`cvA-hn ${muc === 'xa' || choSua(d) ? '' : muc}`}>{choSua(d) ? <HanTamDung han={d.han} /> : d.trangThai === 'mo' && d.han ? <>{muc === 'qua' && <DauQuaHan />}<span>{ngayHan(d.han)}<GioHan gio={d.gio} /></span></> : d.xongLuc ? <span className="text-faint">{lucVn(d.xongLuc)}</span> : <span className="sr-only">{t('không hạn')}</span>}</span>
    </div>
  );
}

/**
 * PANEL CHỈ ĐỌC của việc đang theo dõi (mockup G5): Trao đổi với PH → panel Trao đổi với PH sẵn có (máy chủ trả `coTheGhi = false`, chân chỉ Đóng) + dải "Bạn đang theo dõi";
 * loại khác → khối Phụ trách · Hạn · Theo dõi (nút theo quyền máy chủ — GVCN vẫn "Sửa hạn" theo N34) · phần Meeting · Lịch sử.
 */
export function PanelTheoDoi({ d, onDong }: { d: DongTd; onDong: () => void }) {
  return <MoChinhTheoDoi key={khoaTd(d)} nhan={d.tieuDe} onDong={onDong}><ThanTheoDoi d={d} onDong={onDong} /></MoChinhTheoDoi>;
}
/**
 * PR-20b (N242, chủ SP: "bấm việc con… không thấy nút về công việc chính"): việc con mở từ Đang theo dõi → "‹ Quay lại việc chính" mở việc chính TẠI CHỖ
 * (`moBuocChung`, 0 request khi vẽ); trong việc chính, "‹ {việc con}" về lại. Panel có bộ mở riêng (tuyến, Vận hành) ghi đè bên trong.
 */
function MoChinhTheoDoi({ nhan, onDong, children }: { nhan: string; onDong: () => void; children: ReactNode }) {
  const [w, setW] = useState<WorkItem | null>(null);
  const toast = useToast();
  const mo = (v: Parameters<typeof moBuocChung>[0], e?: EmTuyen | null) => moBuocChung(v, e ?? null, (x) => boChuRoi(() => setW(x)), (chu) => toast.push('error', chu));
  if (w) return <MoViecBuoc.Provider value={mo}><QuayLaiPanel.Provider value={{ nhan: dich(nhan), onClick: () => setW(null) }}>
    <PanelViec key={w.key} it={w} onDong={onDong} onDaLam={() => {}} onTiep={null} /></QuayLaiPanel.Provider></MoViecBuoc.Provider>;
  return <MoViecBuoc.Provider value={mo}>{children}</MoViecBuoc.Provider>;
}
function ThanTheoDoi({ d, onDong }: { d: DongTd; onDong: () => void }) {
  if (d.tuyen?.loai === 'phoi_hop' && !d.tuyen.khoaLo) return <PanelSosTheoDoi key={khoaTd(d)} x={d.tuyen} onDong={onDong} />;
  if (d.tuyen) return <PanelTuyenTheoDoi key={khoaTd(d)} x={d.tuyen} onDong={onDong} />;
  if (d.xem) {
    const it = { key: `xem_viec:${d.xem}|${d.loai}:${d.refId}`, group: 'xem_viec', viecId: d.refId, tieuDe: d.tieuDe, studentId: d.studentId, studentName: d.studentName, classId: null, classCode: d.classCode } as unknown as WorkItem;
    return <PanelViec key={it.key} it={it} onDong={onDong} onDaLam={() => {}} onTiep={null} />;
  }
  if (d.loai === 'van_hanh') return <PanelVanHanhTheoDoi key={khoaTd(d)} d={d} onDong={onDong} />;
  /* PR Theo dõi việc: panel của chính việc (Nhập điểm · Viết Báo cáo PH · Case) — ô Theo dõi + Nhật ký ở khối đầu; ghi được hay không theo quyền máy chủ. */
  /* Đợt 7 · Việc 1: dòng nhắc MT — máy chủ kèm dòng Công việc của việc (đã xong: dòng tối thiểu có lộ trình) → panel Lịch MT / Chốt ngày thi. */
  if (d.viec) return <PanelViec key={khoaTd(d)} it={d.viec} onDong={onDong} onDaLam={() => {}} onTiep={null} />;
  if (d.loai === 'bc_ph' && d.khoa) {
    const [, nguoi, lop] = d.khoa.split(':');
    const it = { key: d.khoa, group: 'bao_cao_ph', classId: Number(lop), classCode: d.classCode, ownerId: Number(nguoi), mine: false, tieuDe: d.tieuDe, studentId: null, studentName: null } as unknown as WorkItem;
    return <PanelViec key={khoaTd(d)} it={it} onDong={onDong} onDaLam={() => {}} onTiep={null} />;
  }
  /* Đợt 3 · Việc 8: dòng nhắc (Khai bậc · Kỳ vọng · Theo dõi BC đợt) — panel của chính việc như ở danh sách (khuôn theo khoá); lớp lấy từ khoá. */
  if (NHOM_NHAC[d.loai] && d.khoa) {
    const lop = /^(?:khai_bac|kyvong):(\d+)$/.exec(d.khoa)?.[1];
    const it = { key: d.khoa, group: NHOM_NHAC[d.loai], classId: lop ? Number(lop) : null, classCode: d.classCode, tieuDe: d.tieuDe, owner: d.phuTrach, ownerId: null, mine: false,
      due: d.han, studentId: null, studentName: null } as unknown as WorkItem;
    return <PanelViec key={khoaTd(d)} it={it} onDong={onDong} onDaLam={() => {}} onTiep={null} />;
  }
  if (d.loai === 'case') {
    return <KhoiTheoDoiCase key={khoaTd(d)} caseId={d.refId}><NganCase caseId={d.refId} hocVien={d.studentName} lop={d.classCode} onClose={onDong} onChanged={() => {}} /></KhoiTheoDoiCase>;
  }
  /* PR-20b (N242 ma trận): bị trả lại — panel của chính việc (chỉ xem theo `coTheLam` máy chủ): khối Tuyến vi phạm + Quay lại việc chính như ở danh sách. */
  if (d.loai === 'tra_lai') return <PanelTraLai key={khoaTd(d)} id={d.refId} lop={d.classCode} onDong={onDong} onDaLam={() => {}} onTiep={null} />;
  if (d.loai === 'bao_ph') {
    const it = { key: `td:${khoaTd(d)}`, group: 'bao_ph_yt', viecId: d.refId, studentId: d.studentId, studentName: d.studentName, classCode: d.classCode,
      classId: null, contextLabel: d.tieuDe.match(/^Trao đổi với PH · (?!Meeting)(.+) · /)?.[1] ?? null, urgency: 'normal', due: d.han } as unknown as WorkItem;
    return <PanelBaoPhTvv key={it.key} it={it} chiXem={!d.giuCho} onDong={onDong} onDaLam={() => {}} onTiep={null} />;
  }
  if (d.loai === 'meeting') return <PanelMeetingTheoDoi key={khoaTd(d)} d={d} onDong={onDong} />;
  return <PanelTheoDoiChung key={khoaTd(d)} d={d} onDong={onDong} />;
}
/** N282 (N126 ⑯): phần họp mở CHÍNH panel của việc như ở danh sách (mô tả, Tuyến, ngày giờ theo quyền máy chủ); "Bỏ theo dõi" ở ⋯. Không đọc được → khối chung báo lỗi. */
function PanelMeetingTheoDoi({ d, onDong }: { d: DongTd; onDong: () => void }) {
  const { session } = useSession();
  const toast = useToast();
  const [w, setW] = useState<WorkItem | null>(null);
  const [hong, setHong] = useState(false);
  useEffect(() => {
    moBuocChung({ loai: 'meeting', id: d.refId, han: d.han, ten: d.tieuDe }, d.studentId != null ? { id: d.studentId, ten: d.studentName ?? '', lop: d.classCode } : null, setW, () => setHong(true))?.();
  }, [d.refId]);   // eslint-disable-line react-hooks/exhaustive-deps
  const bo = async () => {
    try { await api.del(`${duongGiaoViec('meeting', d.refId)}/theo-doi/${session?.user?.id}`); lamMoiGiaoViec(d.studentId); toast.push('ok', t('Đã bỏ theo dõi')); onDong(); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); }
  };
  if (hong) return <PanelTheoDoiChung d={d} onDong={onDong} />;
  if (!w) return <KhungPanel tieuDe={t('Meeting CX/GĐCN')} onDong={onDong}><div className="pt-3"><Skeleton rows={6} /></div></KhungPanel>;
  return <MucDauNgoai.Provider value={[{ key: 'bo-theo-doi', nhan: t('Bỏ theo dõi'), onChon: () => void bo() }]}>
    <PanelViec it={w} onDong={onDong} onDaLam={() => {}} onTiep={null} /></MucDauNgoai.Provider>;
}

function PanelTheoDoiChung({ d, onDong }: { d: DongTd; onDong: () => void }) {
  const { g, error, reload, dat } = useGiaoViec(d.loai as LoaiGiao, d.refId);
  const dau = { ...dauViec({ em: d.studentId != null ? { id: d.studentId, ten: d.studentName ?? '' } : null, lop: d.classCode }), loai: t('Đang theo dõi') };
  const tieuDe = dich(d.studentName ? d.tieuDe.replace(` · ${d.studentName}`, '') : d.tieuDe);
  return (
    <KhungPanel tieuDe={tieuDe} dau={dau} onDong={onDong} chan={chanViec({ onDong })}>
      <div className="flex flex-col gap-3 pt-4">
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : !g ? <Skeleton rows={4} /> : <>
          <DaiChiXem g={g} onBo={onDong} />
          <ThanViec gv={{ g, reload, dat }} tuyen={g.tuyen} tenHv={d.studentName ?? undefined} />
        </>}
      </div>
    </KhungPanel>
  );
}

/**
 * PANEL CHỈ ĐỌC MỘT TUYẾN (TUYEN-3, mockup v27 T8a / T8d): tiêu đề = tên tuyến · em · lớp · ngữ cảnh (MT2 · SOS 3) → dải "Bạn đang theo dõi · chỉ xem" + "Bỏ theo dõi"
 * (bỏ CẢ tuyến — máy chủ `boTheoDoiTuyen`; Hoàn tác = theo dõi lại) → khối Tuyến (nội dung từng bước theo quyền C3, bấm bước mở tại chỗ) → chân Đóng.
 * `GET /tuyen/:loai/:khoa` chỉ khi mở. Dòng lô (Chuyển lớp n em): một khối Tuyến mỗi em.
 */
/** Bỏ theo dõi CẢ tuyến (máy chủ `boTheoDoiTuyen`; Hoàn tác = theo dõi lại) — dùng chung panel tuyến chỉ đọc và panel việc chính SOS. */
function useBoTheoDoiTuyen(x: DongTuyen, onDong: () => void) {
  const toast = useToast();
  const [dang, setDang] = useState(false);
  const khoa = x.khoaLo ?? [x.khoa];
  const duong = (k: string) => `/tuyen/${x.loai}/${encodeURIComponent(k)}`;
  const theoLai = async () => { try { await Promise.all(khoa.map((k) => api.post(`${duong(k)}/theo-doi`, {}))); invalidate('/my-work/theo-doi'); } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } };
  const bo = async () => {
    setDang(true);
    try {
      await Promise.all(khoa.map((k) => api.del(`${duong(k)}/theo-doi`)));
      invalidate('/my-work/theo-doi');
      toast.hoanTac(t('Đã bỏ theo dõi tuyến'), () => void theoLai());
      onDong();
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setDang(false); }
  };
  return { dang, bo, khoa, duong };
}

/** CV-CHUNG PR3 (N126 ⑯, N97): "Bỏ theo dõi" cả tuyến là mục ⋯ của panel mở từ Đang theo dõi (`MucDauNgoai` — gộp vào ⋯ sẵn có của panel). */
function BoTheoDoiTuyen({ x, onDong, children }: { x: DongTuyen; onDong: () => void; children: ReactNode }) {
  const { bo } = useBoTheoDoiTuyen(x, onDong);
  return <MucDauNgoai.Provider value={x.ketThuc ? null : [{ key: 'bo-theo-doi-tuyen', nhan: t('Bỏ theo dõi'), onChon: () => void bo() }]}>{children}</MucDauNgoai.Provider>;
}

/**
 * CV-CHUNG (#2605 lệch 1, N126 ⑯, N88): dòng tuyến Phối hợp SOS ở Đang theo dõi → CÙNG panel việc chính "SOS · {HV}" như mở từ Tất cả (mockup v30 d9) —
 * thao tác theo quyền máy chủ (`coTheSua`), không dải "chỉ xem". "Bỏ theo dõi" (cả tuyến) ở ⋯ đầu panel.
 */
function PanelSosTheoDoi({ x, onDong }: { x: DongTuyen; onDong: () => void }) {
  const it = { key: `sos_cha:${x.khoa}`, group: 'phoi_hop_sos', attemptId: Number(x.khoa), tieuDe: `SOS · ${x.studentName ?? ''}`, studentId: x.studentId, studentName: x.studentName,
    classId: null, classCode: x.classCode, due: null, mine: false, ownerId: null, owner: null, urgency: 'normal' } as unknown as WorkItem;
  return <BoTheoDoiTuyen x={x} onDong={onDong}><PanelViec it={it} onDong={onDong} onDaLam={() => {}} onTiep={null} /></BoTheoDoiTuyen>;
}

/** N204 H1: khung Chuyển lớp / Đổi GV chỉ ở Đang theo dõi — bấm bước của tuyến mở panel việc đó tại chỗ; "‹ Quay lại việc chính" về khung (cùng khoá `mgmt:` với nút của việc con → một nút). */
function PanelVanHanhTheoDoi({ d, onDong }: { d: DongTd; onDong: () => void }) {
  const [wKhoi, setWKhoi] = useState<WorkItem | null>(null);
  const toast = useToast();
  const moBuoc = (v: Parameters<typeof moBuocChung>[0], e?: EmTuyen | null) => moBuocChung(v, e ?? null, (n) => setWKhoi(n.key === `mgmt:${d.refId}` ? null : n), (chu) => toast.push('error', chu));
  /* N212: khung báo Tuyến của nó (ref, không render lại) → panel bước mở từ đây hiện Tuyến CỦA KHUNG NÀY (Nhận thông tin chung nhiều lô). 0 request. */
  const khung = useRef<TuyenCha | null>(null);
  if (wKhoi) return <MoViecBuoc.Provider value={moBuoc}><QuayLaiPanel.Provider value={{ nhan: d.tieuDe, khoa: `mgmt:${d.refId}`, cha: true, onClick: () => setWKhoi(null) }}>
    <KhungNguon.Provider value={{ cha: khung.current, bao: () => {} }}><PanelViec key={wKhoi.key} it={wKhoi} onDong={onDong} onDaLam={() => {}} onTiep={null} /></KhungNguon.Provider>
  </QuayLaiPanel.Provider></MoViecBuoc.Provider>;
  return <MoViecBuoc.Provider value={moBuoc}><KhungNguon.Provider value={{ cha: null, bao: (c) => { khung.current = c; } }}>
    <NganViecVanHanh taskId={d.refId} onClose={onDong} onDone={() => {}} /></KhungNguon.Provider></MoViecBuoc.Provider>;
}

/**
 * CV-CHUNG PR3 (N126 ⑯ "Đang theo dõi CÙNG form", N88): tuyến khác SOS — bước đang ở là MỘT việc → mở CHÍNH panel việc đó (cùng form người làm, thao tác theo quyền
 * máy chủ — dòng dựng từ bước như KC-3, `moBuocChung`); nhiều bước cùng lúc / đã kết thúc / dòng lô → khối Tuyến (bấm tên bước mở việc). Không dải "chỉ xem".
 */
function PanelTuyenTheoDoi({ x, onDong }: { x: DongTuyen; onDong: () => void }) {
  const khoa = x.khoaLo ?? [x.khoa];
  const duong = (k: string) => `/tuyen/${x.loai}/${encodeURIComponent(k)}`;
  const mot = useApi<Tuyen>(khoa.length === 1 ? duong(khoa[0]) : null, [x.loai, khoa[0], khoa.length]);
  const [w, setW] = useState<WorkItem | null>(null);
  /* T4: bấm tên bước trong khối Tuyến (nhiều bước cùng lúc / đã kết thúc / dòng lô) → panel việc của bước, "‹" về khối Tuyến. */
  const [wKhoi, setWKhoi] = useState<WorkItem | null>(null);
  const toast = useToast();
  const buoc = mot.data ? buocDaiDien(mot.data.buoc) : null;
  const em = mot.data?.em ?? null;
  /* Bước đã thử mở mà không mở được (loại bước không có panel, lỗi) → khối Tuyến, không treo khung chờ. */
  const [daThu, setDaThu] = useState<string | null>(null);
  useEffect(() => {
    setW(null);
    if (!buoc) return;
    const f = moBuocChung({ ...buoc.viec!, han: buoc.han ?? null, ten: buoc.ten }, em, setW, () => setDaThu(buoc.khoa));
    if (f) f(); else setDaThu(buoc.khoa);
  }, [buoc?.khoa, em?.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const dang = wKhoi ?? w;
  const moBuoc = (v: Parameters<typeof moBuocChung>[0], e?: EmTuyen | null) =>
    moBuocChung(v, e ?? null, (n) => { if (n.key !== dang?.key) setWKhoi(n); }, (chu) => toast.push('error', chu));
  if (wKhoi) return <MoViecBuoc.Provider value={moBuoc}><QuayLaiPanel.Provider value={{ nhan: w?.tieuDe ?? dich(tenTuyen(x)), khoa: w?.key, onClick: () => setWKhoi(null) }}>
    <PanelViec key={wKhoi.key} it={wKhoi} onDong={onDong} onDaLam={() => {}} onTiep={null} /></QuayLaiPanel.Provider></MoViecBuoc.Provider>;
  if (w) return <BoTheoDoiTuyen x={x} onDong={onDong}><MoViecBuoc.Provider value={moBuoc}><PanelViec key={w.key} it={w} onDong={onDong} onDaLam={() => {}} onTiep={null} /></MoViecBuoc.Provider></BoTheoDoiTuyen>;
  const choMo = !!buoc && daThu !== buoc.khoa;
  const ngCanh = x.tieuDe.split(' · ').slice(1).filter((s) => s !== x.studentName && s !== x.classCode).join(' · ') || null;
  const dau = dauViec({ em: x.studentId != null ? { id: x.studentId, ten: x.studentName ?? '' } : null, lop: x.classCode, ngCanh });
  const chan = chanViec({ onDong });
  return (
    <BoTheoDoiTuyen x={x} onDong={onDong}>
      <KhungPanel tieuDe={dich(tenTuyen(x))} dau={dau} onDong={onDong} chan={chan}>
        <div className="flex flex-col gap-3 pt-4"><MoViecBuoc.Provider value={moBuoc}>
          {khoa.length === 1
            ? mot.error ? <ErrorState message={mot.error.message} hint={mot.error.hint} status={mot.error.status} onRetry={mot.reload} />
              : !mot.data || choMo ? <Skeleton rows={4} /> : <ThanTuyen data={mot.data} lo={false} />
            : khoa.map((k) => <TuyenTai key={k} duong={duong(k)} />)}
        </MoViecBuoc.Provider></div>
      </KhungPanel>
    </BoTheoDoiTuyen>
  );
}
/** Dòng lô (Chuyển lớp n HV): một khối Tuyến mỗi HV. */
function TuyenTai({ duong }: { duong: string }) {
  const { data, error, reload } = useApi<Tuyen>(duong, [duong]);
  if (error) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  return data ? <ThanTuyen data={data} lo /> : <Skeleton rows={4} />;
}
/** Khối Tuyến của HV (N296: không bước nào mở sẵn); bấm tên bước mở panel việc của bước. */
function ThanTuyen({ data, lo }: { data: Tuyen; lo: boolean }) {
  return (
    <div className="grid gap-1.5">
      {lo && <b className="text-sm font-semibold">{data.em?.ten}</b>}
      <KhoiTuyen tuyen={data} />
    </div>
  );
}
