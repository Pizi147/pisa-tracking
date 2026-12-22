import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { DauKhan } from '../../ui/BieuTuong.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { KhoiTuyen, MoViecBuoc } from '../yThuc/KhoiTuyen.tsx';
import type { TrangThaiBuoc, Tuyen } from '../yThuc/kieu.ts';
import { KhungPanel, MucDauNgoai, QuayLaiPanel, boChuRoi } from '../../ui/KhungPanel.tsx';
import { dauViec } from '../../ui/KhuonViec.tsx';
import { DauQuaHan } from '../../ui/Nhan.tsx';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { BoLocDoan, Card, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { buocNgan, mucHan } from '@shared/domain/index.ts';
import { DaiNhom, docGap, ghiGap } from './DanhSachViec.tsx';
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
/** `GET /my-work/theo-doi` (máy chủ `viecTheoDoi`). */
/** VH-1: việc Vận hành (`van_hanh`) cũng có người theo dõi — không gắn học viên (`studentId` null), panel = panel Vận hành sẵn có. */
/** PR Theo dõi việc: + việc chấm / Báo cáo PH / Case (máy chủ `nhomTheoDoiViec`, câu riêng). */
type LoaiTd = LoaiGiao | 'tra_lai' | 'van_hanh' | 'tuyen' | 'cham' | 'bc_ph' | 'case' | 'khai_bac' | 'ky_vong' | 'bc_ph_dot' | LoaiNhacMt;
/** Đợt 3 · Việc 8: dòng nhắc theo dõi được → nhóm Công việc của panel. */
const NHOM_NHAC: Partial<Record<LoaiTd, string>> = { khai_bac: 'khai_bac', ky_vong: 'ky_vong_dau_ra', bc_ph_dot: 'bc_ph_dot' };
/** TUYEN-3 (N72 ①, mockup v27 T8): dòng MỘT TUYẾN (máy chủ `theoDoiTuyen`) — `loai` tuyến · `khoa`; `viec` = việc N58 gom vào dòng này. */
type DongTuyen = { loai: 'vi_pham' | 'phoi_hop' | 'tinh_hinh' | 'cap_bac' | 'chuyen_lop' | 'doi_gv'; khoa: string; tieuDe: string; studentId: number | null; studentName: string | null;
  classCode: string | null; nhan: string; han: string | null; quaHan: boolean; ketThuc: boolean; ketThucLuc: string | null; chuoi: TrangThaiBuoc[]; viec: string[]; khoaLo?: string[]; toiGiao?: true };
export type DongTd = { loai: LoaiTd; refId: number; tieuDe: string; studentId: number | null; studentName: string | null; classCode: string | null;
  phuTrach: string | null; han: string | null; quaHan: boolean; trangThai: 'mo' | 'xong' | 'bo'; nhanTrangThai: string; xongLuc: string | null;
  /** TUYEN-3: dòng một tuyến (loai 'tuyen'). */ tuyen?: DongTuyen; /** KHAN (N84). */ khan?: boolean; /** N287 ①: việc tôi giao. */ toiGiao?: true; /** N279 ⑥: việc của tôi đang chờ GVCN sửa. */ giuCho?: true;
  /** PR Theo dõi việc: khoá việc chấm / Báo cáo PH · dòng Công việc của việc chấm (panel Nhập điểm). */ khoa?: string; viec?: WorkItem;
  /** Có mặt chỉ vì việc con: mở khối chỉ đọc qua tuyến này (`loại:khoá`). */ xem?: string };
type TheoDoi = { nhom: { loai: LoaiTd; ten: string; mo: DongTd[]; vuaXong: DongTd[] }[]; tuyen?: DongTuyen[] };
export const khoaTd = (d: Pick<DongTd, 'loai' | 'refId' | 'tuyen'>) => (d.tuyen ? `tuyen:${d.tuyen.loai}:${d.tuyen.khoa}` : `${d.loai}:${d.refId}`);
/* LPB-3: việc có khung (LPB-1) theo dõi được → nhóm dùng dấu Vận hành. */
const ICON: Partial<Record<LoaiTd, string>> = { bao_ph: 'bao-ph', phoi_hop: 'y-thuc', tinh_hinh: 'tinh-hinh', meeting: 'y-thuc', tra_lai: 'y-thuc', xu_ly: 'y-thuc', da_thuc_hien: 'y-thuc', van_hanh: 'van-hanh', tuyen: 'y-thuc' };
/** Tên mục / tên tuyến — đúng tên nhóm việc ở Công việc (đặc tả 4.4). */
/** Mục = tên tuyến (phần đầu `tieuDe` máy chủ: "Vi phạm · WL 3", "Phối hợp SOS · MT2 · SOS 3", "Trao đổi với PH về kết quả Test"…) — thứ tự như mockup T8a, tên lạ xếp sau. */
const tenTuyen = (x: Pick<DongTuyen, 'tieuDe'>) => x.tieuDe.split(' · ')[0];
const THU_TU_TUYEN = ['Vi phạm', 'Phối hợp SOS', 'Trao đổi với PH về kết quả Test', 'Tình hình học tập', 'Sửa cấp bậc'];
const thuTu = (ten: string) => { const i = THU_TU_TUYEN.indexOf(ten); return i < 0 ? THU_TU_TUYEN.length : i; };
/** Dòng tuyến → dòng danh sách chung (khoá `tuyen:{loai}:{khoa}`, nhãn "Đang ở {bước} · {người}" / "Xong {ngày}"). */
const tuDongTuyen = (x: DongTuyen): DongTd => ({ loai: 'tuyen', refId: 0, tieuDe: x.tieuDe, studentId: x.studentId, studentName: x.studentName, classCode: x.classCode,
  phuTrach: null, han: x.han, quaHan: x.quaHan, trangThai: x.ketThuc ? 'xong' : 'mo', nhanTrangThai: x.nhan, xongLuc: x.ketThucLuc, tuyen: x });

/**
 * TAB "ĐANG THEO DÕI" (GV-2, N58; mockup v22 G5 / G6 / G7a) — mọi vai có Công việc. GỌI `/my-work/theo-doi` CHỈ khi tab đang mở (không lúc mở trang, tab không số).
 * Mục theo loại (dải `DaiNhom`, gập / mở nhớ như GAP-MO) · trong mục: vạch "Quá hạn" · "Còn hạn" (máy chủ đã xếp quá hạn trước) · "Vừa xong 7 ngày" một mục
 * cuối GẬP SẴN. Dòng: mắt · tên việc · em | Phụ trách {tên} · hạn · trạng thái bằng chữ (không nút). Bấm dòng = panel CHỈ ĐỌC (`PanelTheoDoi`).
 */
export function DsTheoDoi({ chon, onMo, onCo, onThieu, nho }: { chon: string | null; onMo: (d: DongTd) => void; nho?: string;
  /** XM SVX: link chuông `theo-doi=loai:id` không có dòng (việc tôi giữ, tuyến đã xong quá 7 ngày) → trang mở việc như việc thường. */ onThieu?: (khoa: string) => void;
  /** Mở từ đường dẫn (`theo=`, F5, Quay lại): dòng đang chọn tìm thấy trong danh sách vừa nạp → panel dựng lại, không request thêm. */ onCo: (d: DongTd) => void }) {
  const { data, error, loading, reload } = useApi<TheoDoi>('/my-work/theo-doi');
  /* TUYEN-3 (N72 ①): MỘT dòng một tuyến — việc N58 thuộc tuyến (`viec`) gom vào dòng tuyến, bỏ khỏi mục theo loại việc. */
  const moiTuyen = (data?.tuyen ?? []).map(tuDongTuyen);
  const gom = new Set((data?.tuyen ?? []).flatMap((x) => x.viec));
  /* N287 ① → N322: "Đã giao" — dòng tuyến tính là đã giao khi có việc trong tuyến do tôi giao (việc đã gom vẫn nằm ở `data.nhom`). */
  const [params, setParams] = useSearchParams();   // ở địa chỉ như "Khẩn cấp" (`loc=`): F5, Quay lại giữ nguyên
  const chiGiao = params.get('loc') === 'da-giao';
  const doiGiao = () => { const next = new URLSearchParams(params); if (chiGiao) next.delete('loc'); else next.set('loc', 'da-giao'); setParams(next, { replace: true }); };
  const giaoKhoa = new Set((data?.nhom ?? []).flatMap((g) => [...g.mo, ...g.vuaXong]).filter((x) => x.toiGiao).map(khoaTd));
  const laGiao = (d: DongTd) => (d.tuyen ? !!d.tuyen.toiGiao || d.tuyen.viec.some((k) => giaoKhoa.has(k)) : !!d.toiGiao);
  const giu = (d: DongTd) => !chiGiao || laGiao(d);
  const tuyen = moiTuyen.filter(giu);
  const le = (ds: DongTd[]) => ds.filter((x) => !gom.has(khoaTd(x)));
  const nhom = (data?.nhom ?? []).map((g) => ({ ...g, mo: le(g.mo).filter(giu), vuaXong: le(g.vuaXong).filter(giu) }));
  const soGiao = [...moiTuyen, ...(data?.nhom ?? []).flatMap((g) => le(g.mo))].filter((d) => d.trangThai === 'mo' && laGiao(d)).length;
  const nhomTuyen = [...new Set(tuyen.filter((x) => x.trangThai === 'mo').map((x) => tenTuyen(x.tuyen!)))].sort((a, b) => thuTu(a) - thuTu(b))
    .map((l) => ({ l, mo: tuyen.filter((x) => x.trangThai === 'mo' && tenTuyen(x.tuyen!) === l) }));
  useEffect(() => {
    const ds = chon ? [...moiTuyen, ...(data?.nhom ?? []).flatMap((g) => [...g.mo, ...g.vuaXong])] : [];
    /* Link chuông `theo-doi=loai:id` — việc đã gộp vào tuyến thì khớp theo việc, panel mở tuyến chứa nó. */
    const d = ds.find((x) => khoaTd(x) === chon) ?? ds.find((x) => `${x.loai}:${x.refId}` === chon) ?? null;
    if (d) onCo(d);
    else if (data && chon && !chon.startsWith('tuyen:')) onThieu?.(chon);
  }, [data, chon]);   // eslint-disable-line react-hooks/exhaustive-deps
  const khoa = nho ? `pisa.cv.gap.${nho}` : null;
  /* "Vừa xong 7 ngày" gập sẵn: nhớ là MỞ (khoá `+vua-xong`), không nhớ thì gập. */
  const [gap, setGap] = useState(() => docGap(khoa));
  const doi = (k: string, g: boolean) => { const s = new Set(gap); if (g) s.add(k); else s.delete(k); setGap(s); ghiGap(khoa, s); };
  /* N322 (mockup v49, thay chip "Đã giao" của N287 ①): "Tất cả | Đã giao n" luôn hiện, cả khi 0. */
  const elGiao = (
    <div className="mb-3 flex [&_button]:text-[14px] sm:[&_button]:min-h-[34px]"><BoLocDoan ariaLabel={t('Đang theo dõi')} value={chiGiao ? 'da-giao' : 'tat-ca'} onChange={(k) => { if ((k === 'da-giao') !== chiGiao) doiGiao(); }}
      muc={[{ key: 'tat-ca', nhan: t('Tất cả') }, { key: 'da-giao', nhan: t('Đã giao'), so: data ? soGiao : null }]} /></div>
  );
  if (error) return <div>{elGiao}<Card><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></Card></div>;
  if (loading && !data) return <div>{elGiao}<Card><Skeleton rows={6} /></Card></div>;
  const xongTuyen = tuyen.filter((x) => x.trangThai === 'xong');
  const xong = [...xongTuyen, ...nhom.flatMap((g) => g.vuaXong)];
  if (!nhom.some((g) => g.mo.length) && !nhomTuyen.length && !xong.length) {
    if (chiGiao) return <div>{elGiao}<p className="text-sm text-dim" role="status">{t('Chưa có việc nào bạn giao')}</p></div>;
    /* mockup v27 T8c: rỗng — tuyến tự vào đây khi làm xong phần mình. */
    return (
      <div>{elGiao}<section className="card grid justify-items-center gap-1.5 px-5 pb-8 pt-8 text-center" role="status">
        <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-current text-ok" strokeWidth={1.8}><circle cx="12" cy="12" r="9.5" /><path d="M8 12.5l2.7 2.7L16 9.8" /></svg>
        <b className="text-[16px] font-bold">{t('Chưa theo dõi tuyến nào')}</b>
        <span className="text-sm text-dim">{t('Làm xong phần của bạn trong một việc, tuyến đó tự vào đây.')}</span>
      </section></div>
    );
  }
  const moXong = gap.has('+vua-xong');
  return (
    <div className="cvA-cq">{elGiao}<div className="cvA co-pt">
      {/* N307 (mockup v45): một tiêu đề cột như danh sách việc — khung hẹp (dòng hai tầng) CSS ẩn. */}
      <div className="cv-cot-dau" aria-hidden><span>{t('Lớp')}</span><span>{t('HV')}</span><span>{t('Việc')}</span><span>{t('Phụ trách')}</span><span>{t('Hạn')}</span></div>
      {nhomTuyen.map((g, i) => {
        const k = `tuyen:${g.l}`, id = `td-tuyen-${i}`, dongGap = gap.has(k), q = g.mo.filter((x) => x.quaHan).length;
        return (
          <section key={k} className="card cvA-sub overflow-clip p-0" aria-label={dich(g.l)}>
            <DaiNhom k={g.l === 'Tình hình học tập' ? 'tinh-hinh' : g.l.startsWith('Trao đổi với PH') ? 'bao-ph' : 'y-thuc'} nhan={dich(g.l)} chip={t('{n} việc', { n: g.mo.length })} mo={!dongGap} onMo={() => doi(k, !dongGap)} chevSauTen
              dieuKhien={dongGap ? undefined : id} phu={q ? <span className="font-bold tabular-nums text-late">{q} {t('quá hạn')}</span> : null} />
            {!dongGap && <ul id={id} className="cvA-sub">
              <DsDong ds={g.mo} gop={g.l.startsWith('Trao đổi với PH')} chon={chon} onMo={onMo} />
            </ul>}
          </section>
        );
      })}
      {nhom.filter((g) => g.mo.length).map((g) => {
        const dongGap = gap.has(g.loai), q = g.mo.filter((x) => x.quaHan).length;
        return (
          <section key={g.loai} className="card cvA-sub overflow-clip p-0" aria-label={dich(g.ten)}>
            <DaiNhom k={ICON[g.loai] ?? 'van-hanh'} nhan={dich(g.ten)} chip={t('{n} việc', { n: g.mo.length })} mo={!dongGap} onMo={() => doi(g.loai, !dongGap)} chevSauTen
              dieuKhien={dongGap ? undefined : `td-${g.loai}`} phu={q ? <span className="font-bold tabular-nums text-late">{q} {t('quá hạn')}</span> : null} />
            {!dongGap && <ul id={`td-${g.loai}`} className="cvA-sub">
              <DsDong ds={g.mo} gop={g.loai === 'bao_ph'} chon={chon} onMo={onMo} />
            </ul>}
          </section>
        );
      })}
      {xong.length > 0 && (
        <section className="card cvA-sub overflow-clip p-0" aria-label={t('Vừa xong 7 ngày')}>
          <DaiNhom k="vua-xong" nhan={t('Vừa xong 7 ngày')} chip={[xongTuyen.length ? t('{n} tuyến', { n: xongTuyen.length }) : null, xong.length > xongTuyen.length ? t('{n} việc', { n: xong.length - xongTuyen.length }) : null].filter(Boolean).join(' · ')} mo={moXong} onMo={() => doi('+vua-xong', !moXong)} chevSauTen trungTinh
            dieuKhien={moXong ? 'td-vua-xong' : undefined} />
          {moXong && <ul id="td-vua-xong" className="cvA-sub">
            {xong.map((d) => <li key={khoaTd(d)} className="cvA-sub"><DongTheoDoiViec d={d} chon={chon === khoaTd(d)} onMo={() => onMo(d)} /></li>)}
          </ul>}
        </section>
      )}
    </div></div>
  );
}

/** Tên việc (bỏ mã lớp và tên em — hai ô riêng của dòng). */
const tenDong = (d: DongTd) => d.tieuDe.split(' · ').filter((x) => x !== d.classCode && x !== d.studentName).join(' · ');
/**
 * TUYEN-3 (rà PTA #2281): chữ chi tiết MỘT tầng, cùng khuôn mọi dòng — tuyến: nhãn máy chủ ("Đang ở Trao đổi với PH · Phan Mai" / "Xong 12/09/2026");
 * việc theo dõi tay (N58) còn mở: "Đang ở {tên việc ngắn} · {người phụ trách}" (nguồn đã ở tên mục); đã xong: trạng thái.
 */
const chuDong = (d: DongTd) => (d.tuyen || d.trangThai !== 'mo' || d.nhanTrangThai.startsWith('Đang ở ') ? dich(d.nhanTrangThai)   // N279 ⑥: "Đang ở GVCN sửa · {tên}"
  : [`${t('Đang ở')} ${dich(buocNgan(tenDong(d)))}`, d.phuTrach ? dich(d.phuTrach) : null].filter(Boolean).join(' · '));
/**
 * N307 (mockup v45 "Đang theo dõi"): "Đang ở {bước} · {người}" — khung hẹp một chữ ở hàng dưới; khung rộng người sang cột Phụ trách (`.td-nguoi` / `.td-pt`).
 */
function ChuTd({ chu }: { chu: string }) {
  const i = chu.indexOf(' · ');
  const [buoc, nguoi] = i < 0 ? [chu, ''] : [chu.slice(0, i), chu.slice(i + 3)];
  return <>
    <span className="cvA-ct" title={chu}>{buoc}{nguoi && <span className="td-nguoi"> · {nguoi}</span>}</span>
    <span className="cvA-pt td-pt" title={nguoi || undefined}>{nguoi}</span>
  </>;
}
/** Khoá gộp lớp × nguồn (mục Trao đổi với PH): tuyến — tên tuyến; việc N58 — tên việc đầy đủ ("Trao đổi với PH · Trao đổi với gia đình"). */
const khoaGop = (d: DongTd) => `${d.classCode ?? ''}|${d.tuyen ? tenTuyen(d.tuyen) : tenDong(d)}`;

/**
 * Dòng của một mục. `gop` (mục Trao đổi với PH — mockup v27 T8a "MB FOU 15 · 4 em"): em cùng lớp × nguồn gộp MỘT dòng "n em"; bấm dòng bung danh sách em ngay dưới
 * (mỗi em mở panel của mình). Em đang chọn (đường dẫn `theo=`) → dòng gộp bung sẵn.
 */
function DsDong({ ds, gop, chon, onMo }: { ds: DongTd[]; gop: boolean; chon: string | null; onMo: (d: DongTd) => void }) {
  const [mo, setMo] = useState<ReadonlySet<string>>(() => new Set());
  const nhomGop = new Map<string, DongTd[]>();
  if (gop) for (const d of ds) if (d.studentName) { const k = khoaGop(d); nhomGop.set(k, [...(nhomGop.get(k) ?? []), d]); }
  const daVe = new Set<string>();
  const ra: ReactNode[] = [];
  for (const d of ds) {
    const k = gop && d.studentName ? khoaGop(d) : null;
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

/** Dòng gộp "n em": lớp · "n em" ˅ · "Đang ở {bước} · {người}" (nhiều người → "n người") · hạn sớm nhất (quá hạn nếu có em quá hạn). */
function DongGop({ ds, bung, onBam }: { ds: DongTd[]; bung: boolean; onBam: () => void }) {
  const hn = useHn();
  const ngayHan = useNgayHan();
  const chuEm = ds.map(chuDong);
  const nguoi = [...new Set(chuEm.map((c) => c.split(' · ').slice(1).join(' · ')).filter(Boolean))];
  const buoc = chuEm[0].split(' · ')[0];
  const chu = nguoi.length > 1 ? `${buoc} · ${t('{n} người', { n: nguoi.length })}` : chuEm[0];
  const han = ds.map((x) => x.han).filter((h): h is string => !!h).sort()[0] ?? null;
  const qua = ds.some((x) => x.quaHan);
  const muc = qua ? 'qua' : han ? (mucHan(han, hn) === 'qua' ? 'xa' : mucHan(han, hn)) : 'xa';
  return (
    <div onClick={onBam} className="cvA-v">
      <span className="cvA-lop">{ds[0].classCode}</span>
      <span className="cvA-ai"><button type="button" className="cvA-ten !font-semibold" aria-expanded={bung} onClick={(e) => { e.stopPropagation(); onBam(); }}>
        {t('{n} HV', { n: ds.length })}
        <svg aria-hidden viewBox="0 0 12 12" className="h-3 w-3 fill-none stroke-current" strokeWidth={1.6}><path d={bung ? 'M3 7.5L6 4.5 9 7.5' : 'M3 4.5L6 7.5 9 4.5'} /></svg></button></span>
      <ChuTd chu={chu} />
      <span className={`cvA-hn ${muc === 'xa' ? '' : muc}`}>{han ? <>{muc === 'qua' && <DauQuaHan />}{ngayHan(han)}</> : <span className="sr-only">{t('không hạn')}</span>}</span>
    </div>
  );
}

/** Khuôn A: lớp · em · việc · phụ trách · trạng thái · hạn (ngày tô màu; cờ quá hạn của máy chủ — Trao đổi với PH "Chờ GV sửa" không quá hạn). */
function DongTheoDoiViec({ d, chon, onMo }: { d: DongTd; chon: boolean; onMo: () => void }) {
  const hn = useHn();
  const ngayHan = useNgayHan();
  /* TUYEN-3 (mockup v27 T8a, rà PTA #2281): MỘT khuôn dòng — "Đang ở {bước ngắn} · {người}" / "Xong …"; chip SOS (Phối hợp SOS) cạnh tên em. */
  const chu = chuDong(d);
  const sos = d.tuyen?.loai === 'phoi_hop' ? Number(d.tieuDe.match(/SOS (\d)/)?.[1]) || null : null;
  const muc = d.quaHan ? 'qua' : d.han ? (mucHan(d.han, hn) === 'qua' ? 'xa' : mucHan(d.han, hn)) : 'xa';
  /* Việc không gắn em: tên ngắn (bỏ phần đầu đã là tên mục — "Nhận thông tin · Chuyển lớp" → "Chuyển lớp") để cột em vừa chữ, cột chi tiết rộng nhất. */
  const ten = d.studentName ?? (d.tuyen ? d.tieuDe.split(' · ').at(-1)! : dich(tenDong(d).split(' · ').slice(1).join(' · ') || tenDong(d)));
  return (
    <div data-khoa={khoaTd(d)} onClick={onMo} className={`cvA-v ${d.studentName || d.classCode ? '' : 'cvA-kl'} ${chon ? 'dang-chon' : ''}`}>
      <span className="cvA-lop">{d.classCode}</span>
      <span className="cvA-ai"><button type="button" className={`cvA-ten ${d.studentName ? '' : '!font-semibold'}`} aria-current={chon ? 'true' : undefined} onClick={(e) => { e.stopPropagation(); onMo(); }}>
        {d.trangThai === 'xong' && <span aria-hidden className="cvA-dx-dau">✓</span>}<span>{ten}</span></button>{sos ? <ChipSos muc={sos} hienKyNang={false} /> : null}{d.khan && d.trangThai === 'mo' && <DauKhan />}</span>
      <ChuTd chu={chu} />
      <span className={`cvA-hn ${muc === 'xa' ? '' : muc}`}>{d.trangThai === 'mo' && d.han ? <>{muc === 'qua' && <DauQuaHan />}{ngayHan(d.han)}</> : d.xongLuc ? <span className="text-faint">{lucVn(d.xongLuc)}</span> : <span className="sr-only">{t('không hạn')}</span>}</span>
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
  /* Đợt 7 · Việc 1: dòng nhắc MT — máy chủ kèm dòng Công việc của việc (đã xong: dòng tối thiểu có lộ trình) → panel Lịch MT / Chốt ngày thi / Nhập MT cũ. */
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
