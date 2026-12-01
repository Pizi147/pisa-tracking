import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { api } from '../../lib/api.ts';
import { BoLocDoan, ErrorState, LoiTaiNho, Skeleton } from '../../ui/ui.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { VIOLATION_CATEGORIES, VIOLATION_CATEGORY_LABEL, bacNgan, conTrongCuaSoLuat3, ngay, quaHanChiXem, type ViolationCategory } from '@shared/domain/index.ts';
import { usePanelYThuc } from './panelYThuc.tsx';
import { ChiTietViPham } from './ChiTietViPham.tsx';
import type { CoordTurn } from './PhoiHopSosSection.tsx';
import { HopTinhHinh, NoiDungTinhHinh, daXuLyTinhHinh, type CheDoHop } from './TinhHinh.tsx';
import { BangLs31, DauCot31, DongLuot31, DongYt31, OBuoc31, ODaXuLy31, OVanDe, type DongLs31, type VpO } from './DongYt31.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { PanelViec } from '../congViec/PanelViecLuoi.tsx';
import { viecCuaBuoc } from './viecCuaBuoc.ts';
import { TabNho } from './BangLan.tsx';
import { duongYThucHv, lamMoiYThucCua, type BaoPhLan, type DongThoiGianYt, type TinhHinhView, type TomTuyen, type ViPhamV4, type YThucHocVien } from './kieu.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { moBuocChung } from './moBuocChung.ts';
const PanelBaoPhTvv = lazyHop(() => import('../congViec/PanelBaoPhTvv.tsx').then((x) => x.PanelBaoPhTvv));

/** TINH-HINH (mockup v20 A4): lọc lịch sử theo loại — Vi phạm (đã xem, lần xử lý, thu hồi) · Nhắc nhở · Tình hình học tập. */
type LocLs = 'tat-ca' | 'vi-pham' | 'nhac-nho' | 'tinh-hinh';
type XuLyDong = Extract<DongThoiGianYt, { loai: 'xu-ly' }>;
/** Vi phạm còn chờ GVCN (không tính đang trong đề xuất chờ QL). */
const CHO_GV = new Set(['moi', 'can_xu_ly', 'qua_han']);
const LINK = 'link inline-flex min-h-[30px] appearance-none items-center border-0 bg-transparent p-0 text-[13px] font-semibold max-sm:min-h-[44px]';
const THE = 'min-w-0 overflow-clip rounded-[10px] border';
const DAU_THE = 'flex min-h-12 flex-wrap items-center gap-x-2.5 gap-y-1 border-b px-4 py-1.5 max-sm:px-3';
const VACH = { borderColor: 'var(--line)', background: 'var(--surface)' };
/** N126 ③: nhãn bậc ngắn RP1 · WL1 · RP4+M — một hàm chung (`bacNgan`). */
const tenBac = (n: string) => bacNgan(dich(n));

/**
 * TAB `Ý THỨC & PHỐI HỢP` CỦA HỒ SƠ HV — ĐB-1 (mockup `thiet-ke/v31/dong-bo.html` b1–b6, chủ SP duyệt 02/12: Q1 Có · Q2 Có · Q4 Gộp; N115 giữ khung cũ):
 *   trái khối CẤP BẬC (Đã tới · Bậc kế · các mốc — đã tới nền đặc, WL đỏ, bậc kế nét đứt · Hỏi / Báo tình hình · + Vi phạm / Nhắc nhở · Sửa cấp bậc) ·
 *   phải Ý THỨC ĐANG CHỜ (cùng dòng hồ sơ lớp — `DongYt31`: Ngày · Vấn đề Trong đợt / Chưa xử lý · Đã xử lý · Bước đang làm · Hạn, bấm dòng bung Tuyến) ·
 *   LỊCH SỬ VI PHẠM luôn thấy (bảng 4 cột, giữ lọc loại / nhóm; N126 ㉖b xem HẾT — dòng lớp / lộ trình cũ mờ + nhãn lớp).
 * N126 ㉖c: PHỐI HỢP SOS (một dòng một lượt + Tuyến, N91) là TAB CON riêng như hồ sơ lớp (N115) — `&sub=phoi-hop` mở thẳng tab con.
 * Khối "Vi phạm · n lần xử lý" cũ GỘP vào Đang chờ (dòng bung Tuyến) + Lịch sử (Q4) — một vi phạm không còn hiện hai nơi.
 * Tên bước mở panel việc 60 % (danh sách "Việc cần làm" của hồ sơ — `MoViecBuoc`); không trong danh sách người xem → panel Ý thức sẵn có theo quyền (giữ nút cũ).
 * Thông báo / việc mở `?tab=y-thuc&mo=xu-ly` → panel Xác nhận xử lý; `&sub=phoi-hop` → tab con Phối hợp SOS.
 */
/** N63 ⑤: BPXL không xem Ý thức — tab hồ sơ chỉ còn Phối hợp (việc Xếp lịch họp Meeting của BPXL ở đây). */
export function PhoiHopHocVien({ studentId, thuong }: { studentId: number; thuong: boolean }) {
  const coord = useApi<{ rows: CoordTurn[]; pendingCount: number; chuoiTuyen?: Record<number, TomTuyen> }>(`/students/${studentId}/phoi-hop-sos`, [studentId]);
  return <KhoiPhoiHop coord={coord} ten={thuong ? t('Phối hợp') : t('Phối hợp SOS')} />;
}

/** PHỐI HỢP SOS (v31 b2–b3; N126 ㉖c tab con riêng — không gập): "Phối hợp SOS · n lượt" · "Hiện lượt đã xong" / "Chỉ lượt chưa xong" · mỗi lượt một dòng + Tuyến. */
function KhoiPhoiHop({ coord, ten }: {
  coord: { data?: { rows: CoordTurn[]; chuoiTuyen?: Record<number, TomTuyen> } | null; error?: { message: string } | null; reload: () => void };
  ten: string;
}) {
  const [xong, setXong] = useState(false);
  const rows = coord.data?.rows ?? [];
  const coXong = rows.some((r) => r.summary.complete);
  const ds = rows.filter((r) => xong || !r.summary.complete);
  const nhanLuot = (r: CoordTurn) => (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <span>{r.nhanDot ?? `MT${r.attemptNo}`}</span>
      {r.sosLevel !== null && <ChipSos muc={r.sosLevel} kyNang={r.kyNangNgan} hienKyNang={false} dot={`MT${r.attemptNo}`} ten={r.studentName} tinh />}
    </span>
  );
  return (
    <section className={THE} style={VACH} aria-label={ten}>
      <div className={DAU_THE} style={{ borderColor: 'var(--line)' }}>
        <h3 className="m-0 text-[16px] font-bold text-[color:var(--text)]">{ten}</h3>
        <span className="text-[13px] tabular-nums text-dim">{t('{n} lượt', { n: ds.length })}</span>
        <span className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1">
          {coXong && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" aria-pressed={xong} onClick={() => setXong((x) => !x)}>{xong ? t('Chỉ lượt chưa xong') : t('Hiện lượt đã xong')}</button>}
        </span>
      </div>
      {(coord.error ? <LoiTaiNho chu={t('Không tải được Phối hợp.')} onRetry={coord.reload} className="px-4 py-3" />
        : !coord.data ? <div className="px-4 py-3"><Skeleton rows={3} /></div>
        : !ds.length ? <p className="m-0 px-4 py-3 text-sm text-dim max-sm:px-3"><span aria-hidden className="text-ok">✓ </span>{rows.length ? t('Không có lượt nào chưa xong.') : ten === t('Phối hợp') ? t('Chưa có lượt Phối hợp.') : t('Chưa có lượt Phối hợp SOS.')}</p>
        : <div className="-mt-px">{ds.map((r) => {
            const tom = coord.data!.chuoiTuyen?.[r.attemptId];
            return tom ? <DongLuot31 key={r.attemptId} ten={nhanLuot(r)} tom={tom} />
              : <div key={r.attemptId} className="flex min-h-12 items-center gap-4 border-t px-4 py-2 text-sm max-sm:px-3" style={{ borderColor: 'var(--line)' }}><b className="font-semibold">{nhanLuot(r)}</b><span className="text-[13px] text-dim">{t('{label} việc xong', { label: r.summary.label })}</span></div>;
          })}</div>)}
    </section>
  );
}

export function StudentYThucSection({ studentId, thuong: thuongVao }: {
  studentId: number;
  /** Lớp thường: "Phối hợp" (không có chữ SOS); FT: "Phối hợp SOS". Không truyền thì tự biết từ chuỗi em đang học (panel Công việc). */
  thuong?: boolean;
}) {
  const { homNay } = useNgayNghiepVu();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  /* N126 ㉖b: xem HẾT lịch sử (bỏ "Lộ trình | Cả lịch sử") — dòng ngoài chuỗi hiện mờ + nhãn lớp. Cùng URL đầu hồ sơ (một request). */
  const { data: d, error, loading, reload } = useApi<YThucHocVien>(duongYThucHv(studentId), [studentId]);
  const coord = useApi<{ rows: CoordTurn[]; pendingCount: number; chuoiTuyen?: Record<number, TomTuyen> }>(`/students/${studentId}/phoi-hop-sos`, [studentId]);
  const [loc, setLoc] = useState<LocLs>('tat-ca');
  const [nhomVp, setNhomVp] = useState('');
  const [baoPh, setBaoPh] = useState<{ viecId: number; han: string } | null>(null);
  /** PR4 (ĐB-1): việc người khác mà người xem có quyền — panel việc v30 (`viecCuaBuoc`). */
  const [viecMo, setViecMo] = useState<WorkItem | null>(null);
  const [lsVua, setLsVua] = useState<number[]>([]);
  /* Vi phạm đang gửi Đã xem — mọi nút Đã xem khoá tới khi xong (không gửi chồng). */
  const [dangGhi, setDangGhi] = useState(false);
  /* Hộp mô tả + tệp của MỘT vi phạm (v31 a2b) — neo ở dòng vi phạm vừa bấm. */
  const [vpMo, setVpMo] = useState<{ id: number; neo: RefObject<HTMLElement | null> } | null>(null);
  const dauRef = useRef<HTMLElement>(null);
  const [hop, setHop] = useState<{ che: CheDoHop; neo: RefObject<HTMLElement | null> } | null>(null);
  const neoBao = useRef<HTMLButtonElement>(null);
  const neoHoi = useRef<HTMLButtonElement>(null);
  /* AUDIT-1611 A1-17: vừa ghi nhắc nhở → nền "vừa" ở dòng mới của Lịch sử. */
  const { mo, panels } = usePanelYThuc({ onDone: (x) => { reload(); if (x?.chiNhac && x.ids.length) { setLoc('tat-ca'); setLsVua(x.ids); } } });

  useEffect(() => {
    const moGi = params.get('mo');
    if (!moGi) return;
    if (moGi === 'xu-ly') mo({ loai: 'xu-ly', studentId });
    const xl = Number(params.get('xl')) || null;
    if (moGi === 'da-thuc-hien' && xl) mo({ loai: 'da-thuc-hien', id: xl });
    const p = new URLSearchParams(params); p.delete('mo'); p.delete('xl');
    setParams(p, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.get('mo'), studentId]);
  /* N126 ㉖c: Phối hợp SOS là tab con riêng (như hồ sơ lớp, N115) — `&sub=phoi-hop` mở thẳng tab con này (thông báo, việc "Trao đổi với PH về kết quả Test"). */
  const phan: 'y-thuc' | 'phoi-hop' = params.get('sub') === 'phoi-hop' ? 'phoi-hop' : 'y-thuc';
  const setPhan = (k: 'y-thuc' | 'phoi-hop') => {
    const q = new URLSearchParams(params);
    if (k === 'phoi-hop') q.set('sub', 'phoi-hop'); else q.delete('sub');
    setParams(q, { replace: true });
  };

  if (error) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  if (loading || !d) return <Skeleton rows={5} />;

  const lamMoi = () => { lamMoiYThucCua({ studentIds: [studentId] }); reload(); };
  /* Đã xem (N34): không lên bậc, vẫn tính 3 vi phạm / 2 tuần. Hoàn tác = Bỏ xem (luật không khoá cứng). */
  const daXem = async (ids: number[], bo = false) => {
    setDangGhi(true);
    try {
      await api.post(`/students/${studentId}/y-thuc/${bo ? 'bo-ghi-nhan' : 'ghi-nhan'}`, { violationIds: ids });
      if (!bo) { setLsVua(ids); toast.hoanTac(t('Đã xem {n} vi phạm', { n: ids.length }), () => void daXem(ids, true), { key: `xem-${studentId}` }); }
      lamMoi();
    } catch (e: any) { toast.push('error', e.message); }
    finally { setDangGhi(false); }
  };

  const thuong = thuongVao ?? d.chuoi.nhan === 'lớp thường';
  const tenPhoiHop = thuong ? t('Phối hợp') : t('Phối hợp SOS');
  const MON: Record<string, string> = { listening: 'L', reading: 'R', writing1: 'W', writing2: 'W', writing: 'W', speaking: 'S', pronunciation: 'P', grammar: 'G', listening_speaking: 'L+S', reading_writing: 'R+W' };
  const vpO = (v: ViPhamV4): VpO => ({ id: v.id, ngay: v.occurredOn, ten: v.categoryLabel || v.ten, mon: (v.skills?.length ? v.skills : v.skill ? [v.skill] : []).map((k) => MON[k] ?? k.slice(0, 1).toUpperCase()).join(' ') || null, soTep: v.soTep });
  const vpTheoId = new Map<number, VpO>(d.viPham.map((v) => [v.id, vpO(v)]));
  for (const x of d.dongThoiGian) if (x.loai === 'vi-pham' && !vpTheoId.has(x.id)) vpTheoId.set(x.id, { id: x.id, ngay: x.ngay, ten: x.nhom || x.viPham, mon: x.mon ?? null });
  /* N126 ㉖b: lớp của vi phạm (dòng ngoài chuỗi hiện nhãn lớp). */
  const lopVp = new Map(d.viPham.map((v) => [v.id, v.classCode] as const));
  const vpCua = (ids: readonly number[]) => ids.map((id) => vpTheoId.get(id)).filter((v): v is VpO => !!v).sort((a, b) => b.ngay.localeCompare(a.ngay));
  const xemXl = (id: number) => mo({ loai: 'xem', id });
  const xls = d.dongThoiGian.filter((x): x is XuLyDong => x.loai === 'xu-ly');
  const xlTheoId = new Map(xls.map((x) => [x.id, x]));
  const moVp = (v: VpO, nut: HTMLElement) => setVpMo((c) => (c?.id === v.id ? null : { id: v.id, neo: { current: nut } }));
  const khoangNgay = (ds: VpO[]) => {
    const n = ds.map((v) => v.ngay).sort();
    if (!n.length) return '';
    return n[0] === n[n.length - 1] ? ngay(n[0]) : `${ngay(n[0]).slice(0, 2)}–${ngay(n[n.length - 1])}`;
  };
  const tvvLine = (b: BaoPhLan | null | undefined): { nhan: string; chu: ReactNode } | null => !b ? null
    : { nhan: 'TVV', chu: b.trangThai === 'xong' ? `${t('đã báo PH')} ${b.ngay ? ngay(b.ngay) : ''}`.trim() : b.trangThai === 'bo' ? t('bỏ việc') : t('chưa báo PH') };

  /* ---------------- Mở bước khi việc không trong "Việc cần làm" của người xem: PR4 — CÙNG panel việc v30 theo quyền (giữ nút cũ trong panel) ---------------- */
  const baoPhCua = new Map<number, BaoPhLan>([...xls.flatMap((x) => [x.baoPh, x.baoLai]).filter((b): b is BaoPhLan => !!b).map((b) => [b.id, b] as const)]);
  const thTheoId = new Map(d.tinhHinh.map((x) => [x.id, x]));
  const moRieng = (v: { loai: string; id: number; han?: string | null }): (() => void) | null => {
    const moViec = (cauHoi?: string) => () => setViecMo(viecCuaBuoc<WorkItem>(v, { em: { id: studentId, ten: d.ten }, lop: { id: null, code: null }, cauHoi }));
    if (v.loai === 'xu_ly') return d.canManage && !d.deXuat ? moViec() : null;
    if (v.loai === 'da_thuc_hien') return d.canManage ? moViec() : null;
    if (v.loai === 'bao_ph') { const b = baoPhCua.get(v.id); return b?.coTheGhi || b?.coTheSuaHan ? () => setBaoPh({ viecId: b.id, han: b.han }) : null; }
    if (v.loai === 'tinh_hinh') {
      const x = thTheoId.get(v.id);
      if (x?.coTheTraLoi) return moViec(x.noiDung);
      if (x?.baoPh?.coTheGhi) return () => setBaoPh({ viecId: x.baoPh!.id, han: x.han ?? homNay });
    }
    /* KC-3 (N126 ①): loại khác (Trao đổi với PH · Meeting · Trả lại · Nhận thông tin · Phối hợp) → CÙNG panel việc từ bước (quyền máy chủ). */
    if (v.loai === 'xu_ly' || v.loai === 'da_thuc_hien' || v.loai === 'bao_ph' || v.loai === 'tinh_hinh') return null;
    return moBuocChung(v, { id: studentId, ten: d.ten, lop: null }, (w) => setViecMo(w), (chu) => toast.push('error', chu));
  };

  /* ---------------- Ý thức đang chờ: một dòng một tuyến còn mở (lần xử lý · chờ xử lý · tình hình) ---------------- */
  const toms = d.chuoiTuyen ?? [];
  const tomCua = (loai: string, khoa: string) => toms.find((x) => x.loai === loai && x.khoa === khoa) ?? null;
  /* P1 G3-1: chỉ quá hạn "xem" (không vi phạm bắt buộc) → như Mới (Đã xem). */
  const batBuoc = (d.nhom === 'bat_buoc' || d.nhom === 'qua_han') && !quaHanChiXem(d.nhom, d);
  const choGv = d.viPham.filter((v) => CHO_GV.has(v.trangThai));
  const xemIds = choGv.filter((v) => v.trangThai === 'moi' || (v.trangThai === 'qua_han' && v.lyDoQuaHan === 'xem')).map((v) => v.id);
  /* N126 ㉖a (chủ SP 02/12): vi phạm đã "Đã xem" còn trong cửa sổ luật 3 vi phạm / 2 tuần (CÙNG hàm `conTrongCuaSoLuat3`) vẫn ở khối chờ, dấu ✓, nhóm riêng
     "Đã xem trong 2 tuần"; hết cửa sổ / vào lần xử lý (trạng thái khác `da_ghi_nhan`) mới xuống Lịch sử. Không vào nhóm: Nhắc nhở / máy rút / Dừng (ngoài luật);
     "Không xử lý" thường VẪN tính luật 3 nhưng là một quyết định của GVCN — giữ ở Lịch sử với lý do (chỉ "Không xử lý vượt luật" mới ra khỏi luật). */
  const daXemCho = d.dongThoiGian.filter((x): x is Extract<DongThoiGianYt, { loai: 'vi-pham' }> => x.loai === 'vi-pham' && x.trangThai === 'da_ghi_nhan' && !!x.xemLuc
    && !x.chiNhac && !x.rutLuc && !x.khongXuLy && !(x as { dung?: boolean }).dung && conTrongCuaSoLuat3(x.ngay, d.homNay));
  const daXemIds = new Set(daXemCho.map((x) => x.id));
  const theoNgay = (a: VpO, b: VpO) => b.ngay.localeCompare(a.ngay);
  const choVp = choGv.map((v) => ({ ...vpO(v), vua: lsVua.includes(v.id) })).sort(theoNgay);
  const xemVp = daXemCho.map((x): VpO => ({ ...(vpTheoId.get(x.id) ?? { id: x.id, ngay: x.ngay, ten: x.nhom || x.viPham, mon: x.mon ?? null }), daXem: true, vua: lsVua.includes(x.id) })).sort(theoNgay);
  const chuaXuLy = [...choVp, ...xemVp].sort(theoNgay);
  /* PTA rà #2541: nhóm "Chưa xử lý" (cần GVCN) tách nhóm "Đã xem trong 2 tuần" (✓, chỉ xem) — dòng chỉ có vi phạm đã xem không có nút hành động. */
  const nhomCho = [...(choVp.length ? [{ nhan: t('Chưa xử lý'), chua: true, ds: choVp }] : []), ...(xemVp.length ? [{ nhan: t('Đã xem trong 2 tuần'), ds: xemVp }] : [])];
  const dx = d.deXuat;
  const th = d.hang.thuHoi?.cho ? d.hang.thuHoi : null;
  type Dong = { key: string; /** chỉ có vi phạm đã xem (㉖a) — không phải việc, không đếm "n việc" */ chiXem?: boolean; ngay: string; /** ngày vi phạm mới nhất (xếp) */ moc: string; nhom: { nhan: string; chua?: boolean; ds: VpO[] }[]; gv: ReactNode | null; tvv: { nhan: string; chu: ReactNode } | null; tom: TomTuyen | null; cuoi?: ReactNode };
  const dong: Dong[] = [];
  /* Lần xử lý còn mở (đề xuất chờ Head, đã duyệt chờ thực hiện, chờ TVV, xin thu hồi). */
  for (const tom of toms.filter((x) => x.loai === 'vi_pham' && !x.ketThuc && !x.khoa.startsWith('em'))) {
    const id = Number(tom.khoa);
    const x = xlTheoId.get(id);
    const vp = x ? vpCua(x.viPhamIds) : dx?.id === id ? d.viPham.filter((v) => v.trangThai === 'cho_duyet').map(vpO) : [];
    const bac = tenBac;
    const gv = dx?.id === id ? (dx.status === 'da_duyet' ? t('Head đã duyệt {nhan}', { nhan: bac(dx.nhan) }) : t('Đề xuất {nhan} · chờ Head', { nhan: bac(dx.nhan) }))
      : th?.id === id ? t('Xin thu hồi {nhan} · chờ Head', { nhan: bac(th.nhan) })
      : x ? <><b className="font-semibold">{bac(x.nhan)}</b> · {ngay(x.ngay)}</> : null;
    dong.push({ key: `xl${id}`, ngay: khoangNgay(vp), moc: vp[0]?.ngay ?? x?.ngay ?? '', nhom: [{ nhan: t('Trong đợt xử lý'), ds: vp }], gv, tvv: tvvLine(x?.baoPh), tom });
  }
  /* Vi phạm chờ GVCN: có việc Xử lý (bắt buộc / được yêu cầu) → dòng riêng; chưa có việc → nhóm "Chưa xử lý" của lần đang mở mới nhất (v31 a1), không có thì dòng riêng. */
  const tomEm = tomCua('vi_pham', `em${studentId}`);
  if (chuaXuLy.length) {
    const nutXem = choVp.length > 0 && d.canManage && !d.deXuat && !batBuoc && (
      <span className="flex flex-wrap gap-2 px-4 pb-2.5 max-sm:px-3">
        {xemIds.length > 0 && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" disabled={dangGhi} title={t('Đã xem, chưa cần xử lý')} onClick={() => void daXem(xemIds)}>{dangGhi ? t('Đang lưu…') : t('Đã xem · {n}', { n: xemIds.length })}</button>}
        <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" onClick={() => mo({ loai: 'xu-ly', studentId })}>{t('Xác nhận xử lý')}</button>
      </span>
    );
    const coViec = !!tomEm && !tomEm.ketThuc && tomEm.soDang > 0;
    dong.sort((a, b) => b.moc.localeCompare(a.moc));
    const moi = dong[0];
    if (!coViec && moi) { moi.nhom.push(...nhomCho); moi.cuoi = nutXem || moi.cuoi; }
    else {
      const gv = d.hang.tuChoi ? <>{t('Head từ chối')} {tenBac(d.hang.tuChoi.nhan)}</>
        : batBuoc ? <>{t('Lần này')}: <b className="font-semibold">{tenBac(d.keTiep.nhan)}</b></> : null;
      dong.unshift({ key: 'cho', chiXem: !choGv.length && !coViec, ngay: khoangNgay(chuaXuLy), moc: chuaXuLy[0].ngay, nhom: nhomCho, gv: choVp.length ? gv : null, tvv: null, tom: coViec ? tomEm : null, cuoi: coViec ? undefined : nutXem || undefined });
    }
  }
  /* Tình hình học tập còn mở (GV ↔ TVV). */
  const dongTh = d.tinhHinh.filter((x) => x.trangThai === 'mo').map((x) => {
    const xl = daXuLyTinhHinh(x, homNay);
    const dxl: { nhan: string; chu: ReactNode }[] = [];
    if (xl.gv) dxl.push({ nhan: 'GVCN', chu: xl.gv });
    if (xl.tvv) dxl.push({ nhan: 'TVV', chu: xl.tvv });
    if (!dxl.length) dxl.push({ nhan: x.chieu === 'gv_tvv' ? 'GVCN' : 'TVV', chu: `${x.nguoiGui ?? ''} ${x.chieu === 'gv_tvv' ? t('báo') : t('hỏi')} ${ngay(x.taoLuc.slice(0, 10))}`.trim() });
    return { x, dxl, tom: tomCua('tinh_hinh', String(x.id)) };
  });
  const soCanLam = dong.filter((x) => !x.chiXem).length + dongTh.length;

  /* ---------------- Lịch sử vi phạm (bảng 4 cột; giữ lọc loại · nhóm · phạm vi) ---------------- */
  const loaiCua = (x: DongThoiGianYt): Exclude<LocLs, 'tat-ca' | 'tinh-hinh'> => (x.loai === 'vi-pham' && x.chiNhac && !x.rutLuc ? 'nhac-nho' : 'vi-pham');
  const dongLs = d.dongThoiGian.filter((x) => (x.loai === 'vi-pham' ? x.trangThai === 'da_ghi_nhan' && !daXemIds.has(x.id) && (!nhomVp || (x.categories ?? [x.category]).includes(nhomVp)) : (x.status === 'done' || x.status === 'thu_hoi') && !nhomVp));
  const thLs = nhomVp ? [] : d.tinhHinh.filter((x) => x.trangThai !== 'mo');
  /* "Thiếu bài tập ×3" — tên vi phạm của lần gộp theo tên. */
  const gopTen = (ds: readonly string[]) => [...ds.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].map(([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(', ');
  const nutVp = (id: number, chu: ReactNode) => (
    <button type="button" className="appearance-none border-0 bg-transparent p-0 text-left text-[13px] font-medium text-[color:var(--text)] underline-offset-2 hover:underline max-sm:min-h-11" aria-expanded={vpMo?.id === id}
      onClick={(e) => { const v = vpTheoId.get(id); if (v) moVp(v, e.currentTarget); }}>{chu}</button>
  );
  const ls: DongLs31[] = [
    ...dongLs.filter((x) => loc === 'tat-ca' || loaiCua(x) === loc).map((x): DongLs31 => {
      if (x.loai === 'vi-pham') {
        return { key: `v${x.id}`, ngay: x.ngay, vua: lsVua.includes(x.id), cu: x.trongChuoi === false ? lopVp.get(x.id) ?? '' : undefined, viPham: nutVp(x.id, x.mon ? `${x.nhom || x.viPham} · ${x.mon}` : x.nhom || x.viPham), baoPh: null,
          daXuLy: x.rutLuc ? <span className="text-dim">{t('Đã rút · GV không phản hồi')} · {ngay(x.rutLuc.slice(0, 10))}</span>
            : x.chiNhac ? <span className="text-dim">{t('Nhắc nhở')}</span>
            : x.khongXuLy ? <span className="text-dim">{t('Không xử lý · {ngay}', { ngay: ngay(x.khongXuLy.luc.slice(0, 10)) })} · «{x.khongXuLy.lyDo}»</span>
            : <span className="text-dim">{x.xemBoi ? `${t('Đã xem')} · ${x.xemBoi}` : t('Đã xem')}</span> };
      }
      const b = x.baoPh;
      return { key: `x${x.id}`, ngay: x.ngay, cu: x.trongChuoi === false ? x.viPhamIds.map((id) => lopVp.get(id)).find(Boolean) ?? '' : undefined,
        viPham: <button type="button" className="appearance-none border-0 bg-transparent p-0 text-left text-[13px] font-medium text-[color:var(--text)] underline-offset-2 hover:underline max-sm:min-h-11" title={t('Xem lần xử lý')} onClick={() => xemXl(x.id)}>{gopTen(x.viPhamIds.length ? vpCua(x.viPhamIds).map((v) => v.ten) : x.tenViPham) || t('{n} vi phạm', { n: x.soViPham })}</button>,
        bac: x.status === 'thu_hoi' ? null : tenBac(x.nhan),
        daXuLy: <span className="text-[color:var(--text)]">{x.status === 'thu_hoi' ? t('Đã thu hồi') : x.nguoi}{x.soTep ? <span className="text-dim"> · {t('{soTep} tệp', { soTep: x.soTep })}</span> : null}</span>,
        baoPh: b?.trangThai === 'xong' && b.ngay ? { ngay: b.ngay } : b?.trangThai === 'mo' ? t('chưa báo') : null };
    }),
    ...(loc === 'tat-ca' || loc === 'tinh-hinh' ? thLs.map((x): DongLs31 => {
      const xl = daXuLyTinhHinh(x, homNay);
      return { key: `th${x.id}`, ngay: x.taoLuc.slice(0, 10), viPham: <span className="grid gap-0.5"><span className="text-xs font-semibold text-faint">{t('Tình hình học tập')}</span><NoiDungTinhHinh chu={x.noiDung} /></span>,
        daXuLy: <span className="inline-flex flex-wrap gap-1.5">{xl.gv}{xl.tvv}</span>, baoPh: x.baoPh?.trangThai === 'xong' && x.baoPh.lan ? { ngay: x.baoPh.lan.ngay } : null };
    }) : []),
  ].sort((a, b) => b.ngay.localeCompare(a.ngay));

  /* ---------------- Cấp bậc (v31 b1 `.the-bac`) ---------------- */
  const daToi = [...d.dongThang].reverse().find((b) => b.trangThai === 'qua' || b.trangThai === 'khai');
  const ten = tenBac;

  return (
    <section ref={dauRef} className="grid scroll-mt-24 gap-3.5 [container-type:inline-size]" aria-label={t('Ý thức & Phối hợp')}>
      {/* N126 ㉖c (N115): hai tab con như hồ sơ lớp — Ý thức không xếp chung trang với Phối hợp SOS. */}
      <TabNho value={phan} onChange={setPhan}
        muc={[{ key: 'y-thuc', nhan: t('Tình hình học tập / Ý thức'), ngan: t('Tình hình / Ý thức') }, { key: 'phoi-hop', nhan: tenPhoiHop, so: coord.data?.pendingCount || null }]} />
      {phan === 'phoi-hop' ? <KhoiPhoiHop coord={coord} ten={tenPhoiHop} /> : <>
      <div className="grid items-start gap-3.5 [@container(min-width:960px)]:grid-cols-[minmax(312px,1fr)_minmax(0,3.4fr)]">
        <section className={THE} style={VACH} aria-label={t('Cấp bậc')}>
          <div className={DAU_THE} style={{ borderColor: 'var(--line)' }}>
            <h3 className="m-0 whitespace-nowrap text-[16px] font-bold text-[color:var(--text)]">{t('Cấp bậc')}</h3>
            <span className="ml-auto flex flex-wrap items-center gap-2">
              {d.khai?.cho && <span className="text-xs font-semibold text-soon">{t('chờ Head duyệt')}</span>}
              {d.coTheKhai ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" onClick={() => mo({ loai: 'khai', studentId })}>{d.bac > 0 ? t('Sửa cấp bậc') : t('Khai cấp bậc')}</button>
                : d.khai && d.canSuaKhai ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" onClick={() => mo({ loai: 'khai', studentId, sua: true })}>{t('Sửa cấp bậc')}</button> : null}
            </span>
          </div>
          <div className="grid gap-3 px-3.5 py-3">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <span className="inline-flex items-baseline gap-1.5"><span className="text-xs font-semibold text-faint">{t('Đã tới')}</span><b className="font-bold">{daToi ? ten(daToi.nhan) : '–'}</b></span>
              <span className="inline-flex items-baseline gap-1.5"><span className="text-xs font-semibold text-faint">{t('Bậc kế')}</span><b className="font-bold">{ten(d.keTiep.nhan)}</b></span>
            </div>
            <ol role="img" aria-label={t('Thang xử lý: đã tới {a}; bậc kế {b}', { a: daToi ? ten(daToi.nhan) : t('chưa có'), b: ten(d.keTiep.nhan) })} className="m-0 flex list-none flex-wrap gap-[3px] p-0">{/* N126 ㉖: 7 mốc một hàng từ 1280 (cột 312 px, chip đệm 4 px). */}
              {d.dongThang.map((b) => {
                const da = b.trangThai === 'qua' || b.trangThai === 'khai', wl = b.kind.startsWith('wl_'), ke = b.trangThai === 'lan-nay';
                return (
                  <li key={b.kind} title={dich(b.nhan)} className={`inline-flex h-6 items-center whitespace-nowrap rounded border px-1 text-xs ${da ? 'font-bold' : 'font-semibold'} ${wl && da ? 'text-late' : da || ke ? 'text-[color:var(--text)]' : wl ? 'font-bold text-dim' : 'text-faint'} ${ke ? 'border-dashed' : ''}`}
                    style={{ borderColor: ke ? 'var(--accent)' : wl && da ? 'rgb(var(--bad-line-rgb))' : da ? 'var(--line-strong)' : 'transparent', background: wl && da ? 'rgb(var(--bad-bg-rgb))' : da ? 'var(--surface-2)' : undefined }}>{ten(b.nhan)}</li>
                );
              })}
            </ol>
            {(d.coTheHoi || d.coTheBao || d.canRecord) && (
              <div className="flex flex-wrap gap-2 [&>*]:flex-auto">
                {d.coTheHoi && <button ref={neoHoi} type="button" className="btn w-full justify-center max-sm:h-11"
                  onClick={() => setHop({ neo: neoHoi, che: { loai: 'hoi', em: { id: studentId, ten: d.ten }, gvcn: d.gvcn } })}>{t('Hỏi tình hình')}</button>}
                {d.coTheBao && <button ref={neoBao} type="button" className="btn w-full justify-center max-sm:h-11"
                  onClick={() => setHop({ neo: neoBao, che: { loai: 'bao', em: [{ id: studentId, ten: d.ten, tvv: d.tvv }] } })}>{t('Báo tình hình')}</button>}
                {d.canRecord && <button type="button" className={`btn w-full justify-center max-sm:h-11 ${d.coTheHoi ? '' : 'btn-primary'}`} onClick={() => mo({ loai: 'ghi', studentId, studentName: d.ten })}>{t('+ Vi phạm / Nhắc nhở')}</button>}
              </div>
            )}
          </div>
        </section>

        <section className={`${THE} [container-type:inline-size]`} style={VACH} aria-label={t('Ý thức đang chờ')}>
          <div className={`${DAU_THE} shadow-[inset_3px_0_0_rgb(var(--soon-rgb))]`} style={{ borderColor: 'var(--line)' }}>
            <h3 className="m-0 whitespace-nowrap text-[16px] font-bold text-[color:var(--text)]">{t('Ý thức đang chờ')}</h3>
            <span className="text-[13px] tabular-nums text-dim"><b className="font-bold text-[color:var(--text)]">{soCanLam}</b> {t('việc')}</span>
          </div>
          {dong.length + dongTh.length === 0 ? (
            <p className="m-0 px-4 py-3 text-sm text-dim max-sm:px-3"><span aria-hidden className="text-ok">✓ </span>{t('Không có vi phạm hay tình hình chờ')}</p>
          ) : (
            <div className="pb-1 pt-2">
              <DauCot31 ngayO />
              {dong.map((x) => (
                <DongYt31 key={x.key} ngayO={x.ngay} tom={x.tom} cuoi={x.cuoi}
                  vanDe={<OVanDe nhom={x.nhom} dangMo={vpMo?.id ?? null} onMo={moVp} />}
                  daXuLy={<ODaXuLy31 dong={[...(x.gv ? [{ nhan: 'GVCN', chu: x.gv }] : []), ...(x.tvv ? [x.tvv] : [])]} />}
                  buoc={x.tom ? <OBuoc31 tom={x.tom} moRieng={moRieng} /> : <span className="text-[13px] text-faint">–</span>} />
              ))}
              {dongTh.map(({ x, dxl, tom }) => (
                <DongYt31 key={`th${x.id}`} ngayO={ngay(x.taoLuc.slice(0, 10))} tom={tom}
                  vanDe={<OVanDe nhom={[]} dangMo={null} onMo={moVp} chu={{ nhan: t('Tình hình học tập'), noiDung: <NoiDungTinhHinh chu={x.noiDung} /> }} />}
                  daXuLy={<ODaXuLy31 dong={dxl} />}
                  buoc={<span className="grid gap-1">{tom ? <OBuoc31 tom={tom} moRieng={moRieng} /> : <span className="text-[13px] text-faint">–</span>}
                    {x.coTheSua && <SuaRutTh x={x} onSua={(neo) => setHop({ che: { loai: 'sua', x }, neo })} onRut={() => void api.post(`/tinh-hinh/${x.id}/rut`, {}).then(() => { toast.hoanTac(t('Đã rút'), () => void api.post(`/tinh-hinh/${x.id}/rut/hoan-tac`, {}).then(lamMoi, (e) => toast.push('error', e.message)), { key: `rut-th-${x.id}` }); lamMoi(); }, (e) => toast.push('error', e.message))} />}</span>} />
              ))}
            </div>
          )}
        </section>
      </div>


      <section id={`yt-ls-${studentId}`} className={`${THE} scroll-mt-24`} style={VACH} aria-label={t('Lịch sử vi phạm')}>
        <div className={DAU_THE} style={{ borderColor: 'var(--line)' }}><h3 className="m-0 text-[16px] font-bold text-[color:var(--text)]">{t('Lịch sử vi phạm')}</h3></div>
        <div className="px-4 py-3 max-sm:px-3">
          <BangLs31 dong={ls}
            loc={<>
              <BoLocDoan v8 ariaLabel={t('Lọc theo loại')} value={loc} onChange={(k) => setLoc(k)}
                /* Gọn một hàng (PTA rà #2450) — số dòng của lựa chọn ở "n lần" ngay cạnh; 375 vừa bốn nút không cắt chữ. */
                muc={[{ key: 'tat-ca', nhan: t('Tất cả') }, { key: 'vi-pham', nhan: t('Vi phạm') }, { key: 'nhac-nho', nhan: t('Nhắc nhở') }, { key: 'tinh-hinh', nhan: t('Tình hình') }]} />
              <select className="field h-9 min-h-[44px] w-auto py-1 text-xs sm:min-h-0" aria-label={t('Nhóm vi phạm')} value={nhomVp} onChange={(e) => setNhomVp(e.target.value)}>
                <option value="">{t('Mọi nhóm')}</option>
                {VIOLATION_CATEGORIES.map((c) => <option key={c} value={c}>{dich(VIOLATION_CATEGORY_LABEL[c as ViolationCategory])}</option>)}
              </select>
            </>} />
        </div>
      </section>
      </>}

      {vpMo && (
        <HopNeo neo={vpMo.neo} nhan={t('Chi tiết vi phạm')} onNgoai={() => setVpMo(null)}>
          {(() => {
            /* v31 a2b: đầu hộp — vi phạm · môn, ngày · người ghi, ✕ (Esc / bấm ngoài cũng đóng). */
            const v = d.viPham.find((x) => x.id === vpMo.id), o = vpTheoId.get(vpMo.id);
            return (
              <div className="flex items-start gap-2">
                <span className="grid min-w-0 gap-0.5">
                  <b className="text-sm font-bold text-[color:var(--text)]">{v?.ten ?? o?.ten}{o?.mon ? ` · ${o.mon}` : ''}</b>
                  <span className="text-xs text-dim">{[o ? ngay(o.ngay) : null, v?.reportedByName].filter(Boolean).join(' · ')}</span>
                </span>
                <button type="button" className="btn btn-sm ml-auto h-8 w-8 shrink-0 justify-center p-0 max-sm:h-11 max-sm:w-11" aria-label={t('Đóng')} onClick={() => setVpMo(null)}>✕</button>
              </div>
            );
          })()}
          <ChiTietViPham violationId={vpMo.id} onSua={(vv) => { setVpMo(null); mo({ loai: 'sua', v: vv, studentName: d.ten }); }}
            onDaXoa={() => { setVpMo(null); reload(); }} onMoXuLy={(id) => { setVpMo(null); xemXl(id); }} />
        </HopNeo>
      )}
      {baoPh && (
        /* Trao đổi với PH tại chỗ (TVV / QL ghi; GVCN sửa hạn) — cùng panel với Công việc và tab lớp. */
        <PanelBaoPhTvv key={baoPh.viecId}
          it={{ viecId: baoPh.viecId, studentId, studentName: d.ten, due: baoPh.han, classCode: null } as unknown as WorkItem}
          onDong={() => setBaoPh(null)} onDaLam={lamMoi} onTiep={null} />
      )}
      {viecMo && <PanelViec key={viecMo.key} it={viecMo} onDong={() => setViecMo(null)} onDaLam={lamMoi} onTiep={null} />}
      {hop && <HopTinhHinh neo={hop.neo} che={hop.che} homNay={homNay} onDong={() => setHop(null)} onXong={reload} />}
      {panels}
    </section>
  );
}

/** Sửa · Rút tình hình (người hỏi / báo) — giữ thao tác cũ cạnh bước. */
function SuaRutTh({ x, onSua, onRut }: { x: TinhHinhView; onSua: (neo: RefObject<HTMLElement | null>) => void; onRut: () => void }) {
  const neo = useRef<HTMLButtonElement>(null);
  return (
    <span className="flex gap-4">
      <button ref={neo} type="button" className={LINK} aria-label={`${t('Sửa')} · ${t('Tình hình học tập')}`} onClick={(e) => { e.stopPropagation(); onSua(neo); }}>{t('Sửa')}</button>
      <button type="button" className={LINK} aria-label={`${t('Rút')} · ${t('Tình hình học tập')} ${x.id}`} onClick={(e) => { e.stopPropagation(); onRut(); }}>{t('Rút')}</button>
    </span>
  );
}
