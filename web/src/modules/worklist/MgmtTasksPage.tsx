import { DsLichSu, LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { api, invalidate } from '../../lib/api.ts';
import { hoanTacXoa } from '../../lib/thungRac.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Field, NhanTrangThai, NutChon, Skeleton } from '../../ui/ui.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { BaoCha, KhungPanel, NUT_DONG } from '../../ui/KhungPanel.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { ConfirmDialog } from '../../ui/Drawer.tsx';
import { TrangThaiLuu, type TtLuu } from '../../ui/KhuonViec.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { ChonNguoi, type NguoiTrongDs, type TimXa } from '../../ui/PeoplePicker.tsx';
import { ChonLop } from '../../ui/ChonLop.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ONgay } from '../../ui/ONgay.tsx';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { BangChung } from '../../ui/BangChung.tsx';
import { useAnhO } from '../../ui/HangAnh.tsx';
import { DauKhan } from '../../ui/BieuTuong.tsx';
import { BaoDoiViec, HopXoaViec, KhoiGiaoViec, OTen, nguoiGhi, type KhoiGv, type ThaoTacKhoi } from '../congViec/KhoiGiaoViec.tsx';
import { CoHangXong, HangHoanThanh, chanViec } from '../congViec/KhungViecChung.tsx';
import { ThemViecCon, TuyenViecChinh, conCuaViec, type TuyenCha, type ViecConBuoc } from '../congViec/MucViecCon.tsx';
import { MoViecBuoc } from '../yThuc/KhoiTuyen.tsx';
import type { XemCon } from '../yThuc/viecCuaBuoc.ts';
import { KhoiPtHan } from '../../ui/KhoiPtHan.tsx';
import { ChipHangMuc, type Noi } from './NhomViec.tsx';
import { fmtDate } from '../../lib/format.ts';
import { TRAN_CHU_DAI, ngayGioHop, nhanTienDoVh, ngayTheoGioVN, tenNoi } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { OSoan } from '../../ui/ChuDinhDang.tsx';
import { BinhLuanViec } from '../congViec/BinhLuanViec.tsx';
import {
  TASK_PROGRESS, TASK_PROGRESS_LABEL,
  TASK_PROGRESS_NEEDS_REASON, dsLoi, giaTriDauGiaoViec,
  quyCheViecGiao, quyCheViecLap,
  type LoiTruong, type NguoiChon, type TrangThai, ngay,
} from '@shared/domain/index.ts';
import { phuHv } from '../classes/TenEm.tsx';
import { flushSync } from 'react-dom';
import { lazyHop } from '../../ui/lazyHop.tsx';
import type { BanNhanBan } from './PanelViecNhap.tsx';

const FormNhap = lazyHop(() => import('./PanelViecNhap.tsx').then((x) => x.FormNhap));
/** N639: việc ở khung đang vẽ — Hoàn tác lần giao của bản nhân bản chỉ đưa về việc gốc khi người dùng còn ở bản mới. */
let dangXem: number | null = null;

/** VH-1: lặp lại của việc gốc — `ngay`: thứ ISO (T2 = 1 … CN = 7) hoặc MỘT ngày trong tháng. */
type Lap = { kieu: 'tuan' | 'thang'; ngay: number[]; dung?: boolean; gocId?: number; ky?: string | null };


/**
 * Trạng thái việc Vận hành vẽ bằng NHÃN CHUNG (`NhanTrangThai`, brainstorm C.2 — K1-35/V4): kiểu nhãn theo họ chung, chữ giữ bộ chữ riêng
 * của việc (THUAT_NGU C-069…C-073, chủ sản phẩm 02/10 — "Đã dừng" là nhãn khoá học của HV nên không dùng cho việc).
 */
/** A2-10 (AUDIT-2111): MỘT nhãn "Mô tả việc" + MỘT trần (500, như khối N58 — máy chủ cùng số); chữ cũ dài hơn giữ nguyên tới khi sửa (N35). */
const TRAN_MO_TA = TRAN_CHU_DAI;   // N138: chỉ trần kỹ thuật, không bộ đếm
const NHAN: Record<string, TrangThai> = { not_started: 'can-lam', doing: 'dang-lam', paused: 'cho-duyet', stopped: 'da-huy', done: 'xong' };
/** CHA-CON (chủ SP 30/11): cha xong còn con mở → "Hoàn thành · còn n việc con" (cùng hàm `nhanTienDoVh` với Đang theo dõi). */
const NhanViec = ({ progress, label, conMo = 0 }: { progress: string; label: string; conMo?: number }) =>
  <NhanTrangThai t={NHAN[progress] ?? 'can-lam'} chu={nhanTienDoVh(progress, dich(label), conMo)} />;
const dong = (pr: string) => pr === 'done' || pr === 'stopped';

export const THU_NGAN = [t('T2'), t('T3'), t('T4'), t('T5'), t('T6'), t('T7'), t('CN')];
export const THU_DU = [t('thứ Hai'), t('thứ Ba'), t('thứ Tư'), t('thứ Năm'), t('thứ Sáu'), t('thứ Bảy'), t('Chủ nhật')];
/** "hằng tuần · thứ Hai" / "hằng tháng · ngày 25" (V1 dòng phụ, V3 dòng Lặp lại). */
const chuLap = (l: Pick<Lap, 'kieu' | 'ngay'>, ngan = false) => (l.kieu === 'tuan'
  ? ngan ? t('hằng tuần') : t('hằng tuần · {thu}', { thu: l.ngay.map((n) => THU_DU[n - 1]).join(', ') })
  : ngan ? t('hằng tháng') : t('hằng tháng · ngày {n}', { n: l.ngay[0] }));
/** Kỳ tới (sau hôm nay) của một lịch lặp — "bản tới 21/09" (V3). Hằng tháng ngày 31 → ngày cuối tháng ngắn (như hàm đêm). */
function kyToi(l: Pick<Lap, 'kieu' | 'ngay'>, homNay: string): string {
  const d = new Date(`${homNay}T00:00:00Z`);
  for (let i = 1; i <= 62; i++) {
    const x = new Date(d.getTime() + i * 86_400_000);
    const iso = x.toISOString().slice(0, 10);
    if (l.kieu === 'tuan' && l.ngay.includes(((x.getUTCDay() + 6) % 7) + 1)) return iso;
    if (l.kieu === 'thang') {
      const cuoi = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
      if (x.getUTCDate() === Math.min(l.ngay[0], cuoi)) return iso;
    }
  }
  return homNay;
}

const IcLap = () => <svg aria-hidden viewBox="0 0 16 16" className="h-[13px] w-[13px] shrink-0 fill-none stroke-current" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M3 7a5 5 0 0 1 8.6-3.4L13 5M13 2v3h-3M13 9a5 5 0 0 1-8.6 3.4L3 11M3 14v-3h3" /></svg>;
/** Chi tiết `/mgmt-tasks/:id` → khối Phụ trách · Hạn · Theo dõi (GV-2). Người giao = người tạo (N59: người giao tự theo dõi). */
function khoiCua(d: any): KhoiGv {
  const ten = d.assigneeName as string | null;
  return {
    loai: 'van_hanh', id: d.id, tieuDe: d.title, studentId: 0, mo: !dong(d.progress), branchId: d.branchId ?? null,
    phuTrach: ten ? [{ id: d.assigneeUserId ?? 0, ten }] : [], macDinh: [], duocGiao: !!d.createdBy,
    giaoBoi: d.createdBy ? { id: d.createdBy, ten: d.createdByName ?? null } : null, giaoLuc: null,
    han: d.due ?? null, gio: d.gio ?? null, hanMacDinh: null, hanChon: d.due ?? null, /* việc Vận hành: hạn người giao đặt, không "mặc định" theo luật */ coTheSuaHan: !!d.viewer?.canSuaHan, deNghiHan: !!d.viewer?.deNghiHan, hanDeNghi: d.viewer?.hanDeNghi ?? null,   /* N119 */
    /* PR-03 (K3-01): người giao (Head / QT chi nhánh là đường lui) Duyệt / Từ chối ngay ở khối Hạn. */ coTheDuyetHan: !!d.viewer?.canDuyetHan,
    theoDoi: (d.theoDoi ?? []).map((x: any) => ({ id: x.id, ten: x.ten, nguon: x.nguon ?? '', vai: x.vai ?? null })), toiTheoDoi: false,
    coTheDoiNguoi: !!(d.viewer?.canDoiNguoi ?? d.viewer?.canEdit), /* chủ SP 09/12 chiều: việc đã xong vẫn đổi người · N273 c15: việc đã dừng từ trước cũng vậy */ coTheSuaTheoDoi: !!d.viewer?.canSuaTheoDoi, hoanTacDuoc: false, lichSu: [],
    moTaChinh: d.moTaChinh ?? null, moTa: d.note ? { noiDung: d.note, suaBoi: null, suaLuc: '' } : null, coTheSuaMoTa: !!d.viewer?.canSuaTen, coTheSuaKetQua: !!d.coTheSuaKetQua, tep: d.tep ?? [], coTheSuaTep: !!d.viewer?.canTep,
    /* KHAN (N84) */ khan: !!d.khan, coTheKhan: !!d.viewer?.canKhan,
    /* CV-2 (N100, N105, N112): việc tay có nút trạng thái Đang làm ⇄ Hoàn thành; "còn n việc con" khi đã xong. */
    hoanThanh: { xong: d.progress === 'done', coThe: !!(d.viewer?.canXong ?? d.viewer?.canUpdate) && d.progress !== 'stopped' }, conMo: d.openSubTitles?.length ?? 0,
    ketQua: d.ketQua ?? null,
  };
}

/** VH-2 (V3): một dòng lịch sử máy chủ (`lichSu`) → chữ hiện. */
function dongLichSu(l: { truong: string; cu: string | null; moi: string | null; nguoi: string | null; noi?: { hangMuc: string | null; nhom: string | null }[] }): { tieu: string; phu: string | null; nguoi: string | null } {
  const doi = (a: string | null, b: string | null, chuTrong: string) => `${a ?? chuTrong} → ${b ?? chuTrong}`;
  switch (l.truong) {
    case 'giao': return { tieu: t('Giao việc'), phu: l.moi, nguoi: l.nguoi };
    case 'tao_ban_lap': return { tieu: t('Tạo bản lặp'), phu: l.moi, nguoi: t('Hệ thống') };
    case 'assignee_user_id': return { tieu: t('Đổi người phụ trách'), phu: doi(l.cu, l.moi, t('chưa giao')), nguoi: l.nguoi };
    case 'noi': return { tieu: t('Đổi hạng mục'), phu: (l.noi ?? []).map((x) => tenNoi(x.hangMuc, x.nhom)).join(' → '), nguoi: l.nguoi };
    case 'title': return { tieu: t('Đổi tên việc'), phu: doi(l.cu, l.moi, ''), nguoi: l.nguoi };   // N637
    case 'note': {   // N637: kèm chữ cũ (chữ mới đang ở khối Mô tả)
      const chu = (l.cu ?? l.moi ?? '').replace(/\s+/g, ' ');
      return { tieu: !l.cu ? t('Thêm mô tả việc') : l.moi ? t('Sửa mô tả việc') : t('Bỏ mô tả việc'), phu: chu.length > 160 ? `${chu.slice(0, 160)}…` : chu, nguoi: l.nguoi };
    }
    case 'lap': return { tieu: t('Đổi lặp lại'), phu: null, nguoi: l.nguoi };
    case 'lap_dung': return { tieu: l.moi ? t('Dừng lặp') : t('Lặp lại tiếp'), phu: null, nguoi: l.nguoi };
    case 'ket_qua': return { tieu: t('Sửa kết quả'), phu: null, nguoi: l.nguoi };   // CV-M2b · PR-35: chữ ở khối Kết quả, nhật ký chỉ ghi lần sửa
    case 'khan': return { tieu: l.moi === '1' ? t('Bật Khẩn cấp') : t('Tắt Khẩn cấp'), phu: null, nguoi: l.nguoi };   // KHAN (N84)
    default: return { tieu: l.moi ? t('Thêm theo dõi') : t('Bỏ theo dõi'), phu: l.moi ?? l.cu, nguoi: l.nguoi };
  }
}

/** Một dòng nhãn · giá trị của khối thông tin panel (V3 `.bc`). */
const DongBc = ({ k, children }: { k: string; children: ReactNode }) => (
  <><span className="pt-0.5 text-[13px] font-medium text-dim">{k}</span><div className="flex min-w-0 flex-wrap items-center gap-2.5 text-sm">{children}</div></>
);

/**
 * PANEL MỘT VIỆC VẬN HÀNH (V3 Head · V5 người được giao): khối Phụ trách · Hạn · Theo dõi (dùng lại `KhoiGiaoViec` của GV-2; người phụ trách sửa hạn,
 * lý do tuỳ chọn — N59) · Trạng thái + "Cập nhật tiến độ" (5 trạng thái, giữ luật cũ) · Lặp lại + Dừng lặp (Hoàn tác 10 giây) · Mô tả · lớp / HV liên quan ·
 * Việc con (tick = xong) · Tệp (`BangChung` owner `task`) · Case làm căn cứ · Lịch sử (gập). "Sửa công việc" = view kế trong cùng panel.
 */
export function NganViecVanHanh({ taskId, onClose, onDone, onTiep, quayLai, xemCon }: {
  taskId: number | null; onClose: () => void; onDone: () => void; onTiep?: (() => void) | null;
  /** PR-79: mở từ bước việc con (Công việc, Đang theo dõi) — 403 vẫn có tên · người · hạn + nút về việc chính (N220). */
  xemCon?: XemCon | null;
  /** OV-12e: mở từ panel số liệu — "← Danh sách". */
  quayLai?: { nhan: string; onClick: () => void };
}) {
  const { homNay } = useNgayNghiepVu();
  const toi = useSession().session?.user?.id;
  const toast = useToast();
  const dt = useDienThoai();
  /* CHA-CON (chủ SP 30/11): đi lại cha ↔ con trong CÙNG panel (không panel lồng) — "‹ {việc trước}" về đúng việc vừa xem. */
  /* PR-38c (N220): `xem` = tên · người · hạn của bước Tuyến vừa bấm — việc con không mở được (403) vẫn có khối Phụ trách · Hạn chỉ xem, 0 request thêm. */
  const [chuoi, setChuoi] = useState<{ id: number; ten: string; truoc: number; xem?: Omit<XemCon, 'cha'> }[]>([]);
  useEffect(() => setChuoi([]), [taskId]);
  const idMo = chuoi.length ? chuoi[chuoi.length - 1].id : taskId;
  const { data: tai, loading, error: loiTai, reload } = useApi<any>(idMo ? `/mgmt-tasks/${idMo}` : null, [idMo]);
  /* Bản máy chủ vừa trả sau thao tác (PATCH trả chi tiết) — vẽ ngay, không GET lại. */
  const [ban, setBan] = useState<any>(null);
  useEffect(() => setBan(null), [tai]);
  const data = ban ?? tai;
  const coHangXong = useContext(CoHangXong);   // N269 ②: khung (mở từ Đã hoàn thành) đã vẽ hàng Hoàn thành
  const baoDoi = useContext(BaoDoiViec);   // N272 a4: Mở lại không phải "xong" — Công việc bỏ dòng giữ chỗ ✓, tải lại danh sách
  const moBuocNgoai = useContext(MoViecBuoc);   // bước Bàn giao / Trao đổi với PH / Nhận thông tin: nơi mở panel (Công việc) mở đúng việc
  const [updating, setUpdating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [addingSub, setAddingSub] = useState(false);
  /* N639 Nhân bản: nháp điền sẵn thay khung này tại chỗ, đóng nháp thì về lại việc này. */
  const [nhap, setNhap] = useState<{ id: number; ban: BanNhanBan } | null>(null);
  const [hoiXoa, setHoiXoa] = useState(false);   // N295 ㉒: còn việc con → hỏi trước
  const tepRef = useRef<(() => void) | null>(null);
  /* Chân panel: đang lưu / đã lưu / lỗi của MỌI thao tác lưu ngay (đổi người, hạn, theo dõi, tick việc con, dừng lặp). */
  const [luu, setLuu] = useState<{ tt: TtLuu; loi: string | null } | null>(null);
  const ghi = async <T,>(f: () => Promise<T>): Promise<T> => {
    setLuu({ tt: 'dang', loi: null });
    try { const r = await f(); setLuu({ tt: 'da', loi: null }); return r; } catch (e: any) { setLuu({ tt: 'loi', loi: e?.message ?? null }); throw e; }
  };
  useEffect(() => { setUpdating(false); setEditing(false); setLuu(null); setNhap(null); }, [idMo]);
  useEffect(() => { dangXem = idMo; return () => { if (dangXem === idMo) dangXem = null; }; }, [idMo]);

  if (taskId === null) return null;
  const chaViec = (data?.chaViec ?? null) as { loai: string; id: number; ten: string; em: { id: number; ten: string } | null; tuyen: { loai: string; khoa: string } | null; con: ViecConBuoc[];
    /** Việc khung (Thi thật, Bàn giao…): khoá mở panel · không tuyến dựng sẵn → Giao việc · Thực hiện của việc chính. */ khoa?: string | null;
    /** PR-79: người xem không đọc được việc chính → chỉ xem qua tuyến (N152); không cả hai → không nút, dòng "Việc chính" chỉ chữ. */ xem?: string | null; moDuoc?: boolean; don?: Pick<TuyenCha, 'giaoBoi' | 'giaoLuc' | 'lam' | 'han' | 'xong'> } | null;
  const coTuyenCha = !!(chaViec?.tuyen || chaViec?.don);
  const xong = () => { invalidate('/mgmt-tasks'); onDone(); };
  /* N284 ①: việc con vừa đổi / thêm → khối việc chính khác loại đọc lại khi "Quay lại việc chính" (không dùng bản vừa xem trong 10 giây). */
  const lamMoiCha = () => { if (chaViec && chaViec.loai !== 'sos_cha') invalidate(`/giao-viec/${chaViec.loai}/${chaViec.id}$`); invalidate('/tuyen'); };
  /* Mở việc cha / việc con: nhớ việc đang xem để "‹" quay về (tên = tiêu đề việc vừa rời). */
  const moViec = (id: number, xem?: Omit<XemCon, 'cha'>) => { if (data) setChuoi((c) => [...c, { id, ten: data.title, truoc: data.id, xem }]); };
  const xemMo = chuoi.length ? chuoi[chuoi.length - 1].xem ?? null : xemCon ?? null;
  /* PR-79 (N284 ①): nơi mở panel đổi được việc (Công việc, Đang theo dõi) → đổi ở đó: địa chỉ, dòng đang chọn, dấu ✓ theo đúng việc đang xem. Không có → đi lại trong panel. */
  const moMgmt = (v: { id: number; ten?: string | null; nguoi?: string | null; han?: string | null; gio?: string | null }): (() => void) => {
    const xem = { ten: v.ten ?? null, pt: v.nguoi ?? null, han: v.han ?? null, gio: v.gio ?? null };
    return moBuocNgoai?.({ loai: 'mgmt', id: v.id, ten: v.ten, han: v.han, xemCon: { ...xem, cha: data ? { id: data.id, ten: data.title } : null } }) ?? (() => moViec(v.id, xem));
  };
  /* Nhãn "‹" một dòng: tên việc trước cắt gọn (375: ngắn hơn — tiêu đề panel không bị ép). */
  const ngan = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
  /* N204 ④: `khoa` của việc trước — trùng việc chính (`BaoCha`) thì khung gộp một nút "Quay lại việc chính". */
  const veTruoc = chuoi.length ? { nhan: ngan(chuoi[chuoi.length - 1].ten, dt ? 12 : 26), khoa: `mgmt:${chuoi[chuoi.length - 1].truoc}`, onClick: () => setChuoi((c) => c.slice(0, -1)) } : quayLai;
  /* 6c (bảng kê lỗi 9): Sửa việc = view kế trong CÙNG panel (‹ về việc, ✕ đóng cả panel), không mở panel đè. */
  if (data && editing) return <SuaViec onClose={() => setEditing(false)} dongCa={onClose} task={data} onDone={(moi) => { setBan(moi); xong(); }} />;
  if (data && nhap && nhap.id === data.id) {
    return <FormNhap nhanBan={nhap} onDong={() => setNhap(null)} onDone={lamMoiCha}
      onGiao={(id, ten) => { flushSync(() => setNhap(null)); (moBuocNgoai?.({ loai: 'mgmt', id, ten }) ?? (() => moViec(id)))(); }}
      onHoanTac={(id) => { if (dangXem !== id) return; if (moBuocNgoai) moBuocNgoai({ loai: 'mgmt', id: data.id, ten: data.title })?.(); else setChuoi((c) => c.filter((x) => x.id !== id)); }} />;
  }

  const patch = (b: object) => ghi(async () => {
    const moi = await api.patch<any>(`/mgmt-tasks/${data.id}`, { ...b, phienBan: data.updatedAt });
    /* KC-1 (N126 ⑨): đổi người / hạn / theo dõi KHÔNG phải "xong" — chỉ làm mới danh sách Vận hành; Công việc áp vào dòng qua `BaoDoiViec` (khối chung). */
    setBan(moi); invalidate('/mgmt-tasks');
    return khoiCua(moi);
  });
  /* N637: tên mới hiện ngay ở dòng đang mở ngoài danh sách (không tải lại; Đang theo dõi chỉ đọc lại chính danh sách đó) và ở việc chính. */
  const doiTen = async (ten: string) => {
    const moi = await patch({ title: ten }); lamMoiCha(); invalidate('/my-work/theo-doi');
    baoDoi?.({ loai: 'van_hanh', id: moi.id, khan: !!moi.khan, han: moi.han, gio: moi.gio ?? null, ten: { chu: moi.tieuDe, rieng: false } });
  };
  /* N494 ①: người hiện nhờ việc chính không phải người theo dõi của việc này — không gửi lên khi thêm / bỏ. */
  const theoDoiRieng: number[] = (data?.theoDoi ?? []).filter((x: any) => x.nguon !== 'viec_chinh').map((x: any) => x.id);
  const tuTheoDoi = (g: KhoiGv, them: boolean) => ghi(async () => {
    const duong = `/mgmt-tasks/${data.id}/tu-theo-doi`, r = await (them ? api.post<any>(duong, {}) : api.del<any>(duong));
    /* Theo dõi là lý do duy nhất được xem: việc rời Đang theo dõi, panel đóng (giữ mở thì tải lại ra 403). Hoàn tác ở thông báo đưa việc về danh sách. */
    if (!('title' in r)) { onClose(); return { ...g, theoDoi: g.theoDoi.filter((x) => x.id !== toi) }; }
    setBan(r); invalidate('/mgmt-tasks');
    return khoiCua(r);
  });
  const thaoTac: ThaoTacKhoi = {
    trong: t('Chưa giao'), khongMacDinh: true,
    /* Mô tả: PATCH ghi chú việc (cùng đường Sửa nội dung, so phiên bản) · Kết quả: đường chung, máy chủ trả phần đổi. */
    suaChu: async (_g, khoi, noiDung, noiDungCu) => {
      if (khoi === 'mo_ta') return patch({ note: noiDung || null });
      const r = await api.put<{ ketQua: any }>(`/giao-viec/van_hanh/${data.id}/chu`, { khoi, noiDung, noiDungCu });
      const moi = { ...data, ketQua: r.ketQua }; setBan(moi); return khoiCua(moi);
    },
    doiNguoi: (_g, userId) => patch({ assigneeUserId: userId }),
    /* A2-04 / A2-09: máy chủ đảo đúng lần đổi (người theo dõi như cũ, tin vừa gửi gỡ đi) — không đổi lần nữa. */
    hoanTacNguoi: () => patch({ hoanTacGiao: true }),
    suaHan: (g, han, gio) => patch({ due: han, gio, gioCu: g.gio ?? null }),
    /* N499: tự bỏ / Hoàn tác tự bỏ đi đường riêng (không đòi quyền sửa việc). Bản nháp `data` cũ của nút Hoàn tác không dùng ở đường này. */
    themTheoDoi: (g, ids) => (ids.length === 1 && ids[0] === toi && !data.viewer?.canSuaTheoDoi ? tuTheoDoi(g, true) : patch({ theoDoiIds: [...new Set([...theoDoiRieng, ...ids])] })),
    boTheoDoi: (g, id) => (id === toi ? tuTheoDoi(g, false) : patch({ theoDoiIds: theoDoiRieng.filter((x) => x !== id) })),
    /* KHAN (N84): đường chung `/giao-viec/van_hanh/:id/khan` trả chi tiết việc → vẽ ngay. */
    hoanThanh: (_g, xongViec, nhanh) => ghi(async () => {
      /* PR-61 ⑧ (K17 chống ghi đè): gửi phiên bản đang xem. Lần Hoàn tác từ toast (`nhanh`) gọi bằng bản `thaoTac` cũ → không gửi (máy chủ đã chặn theo cửa Hoàn tác);
         bản cũ đó giữ tiến độ TRƯỚC khi bấm Hoàn thành → việc chưa bắt đầu về đúng chưa bắt đầu (N295 ㉑). */
      await api.post(`/mgmt-tasks/${data.id}/update`, { progress: xongViec ? 'done' : nhanh && data.progress === 'not_started' ? 'not_started' : 'doing', ...(nhanh ? { nhanh } : { phienBan: data.updatedAt }) });
      const moi = await api.get<any>(`/mgmt-tasks/${data.id}`);
      setBan(moi); invalidate('/mgmt-tasks'); invalidate('/my-work'); lamMoiCha();   // PR-03: `onDone` đi qua `onDaDoi` của khối (daDoi(…, true)), không gọi hai lần
      return khoiCua(moi);
    }),
    datKhan: (_g, bat) => ghi(async () => {
      const moi = await api.post<any>(`/giao-viec/van_hanh/${data.id}/khan`, { khan: bat, khanCu: !bat });
      setBan(moi); invalidate('/mgmt-tasks'); invalidate('/my-work');   // KC-1: Khẩn không phải "xong"
      return khoiCua(moi);
    }),
  };
  const lap: Lap | null = data?.lap ?? null;
  const dungLap = async (dung: boolean) => {
    try {
      await ghi(() => api.post(`/mgmt-tasks/${lap!.gocId}/lap`, { dung }));
      reload(); xong();
      if (dung) toast.hoanTac(t('Đã dừng lặp · bản đang mở giữ'), () => { void api.post(`/mgmt-tasks/${lap!.gocId}/lap`, { dung: false }).then(() => { reload(); xong(); }, (e: any) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'))); }, { ms: 10_000 });
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); }
  };
  const tenNhom = data ? tenNoi(data.hangMuc, data.groupName) : null;
  /* chủ SP 03/12: 📎 trên thanh định dạng (Mô tả / Kết quả khi soạn) = đính tệp vào việc (cùng đường /attachments); 🔗 sẵn có = chèn link trong chữ. */
  const nutTep = data?.viewer.canTep ? <button type="button" aria-label={t('Đính tệp vào việc')} title={t('Đính tệp vào việc')} onClick={() => tepRef.current?.()}>
    <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"><path d="M10.5 4.5 5.6 9.4a1.6 1.6 0 0 0 2.3 2.3l5-5a3 3 0 0 0-4.3-4.3l-5 5a4.4 4.4 0 0 0 6.2 6.2l4.2-4.2" /></svg></button> : null;
  const nhanBan = async () => {
    try { const id = data.id; setNhap({ id, ban: await api.get<BanNhanBan>(`/mgmt-tasks/${id}/nhan-ban`) }); } catch (e: any) { toast.push('error', e?.message ?? t('Không mở được bản nháp — thử lại.')); }
  };
  const menuViec = data ? [
    ...(data.viewer.canSuaHet ? [{ key: 'sua', nhan: t('Sửa nội dung'), onChon: () => setEditing(true) }] : []),
    ...(data.viewer.canNhanBan ? [{ key: 'nhan-ban', nhan: t('Nhân bản'), onChon: () => void nhanBan() }] : []),
    /* CV-2 (N97): Dừng việc (và tiến độ cũ "Tạm ngưng") vào ⋯ — trạng thái thường bằng nút Đang làm ⇄ Hoàn thành. */
    /* PR-03 (K3-11): + người giao việc tay (`canDung` — máy chủ cùng điều kiện). */
    ...((data.viewer.canDung ?? data.viewer.canUpdate) && !dong(data.progress) ? [{ key: 'dung', nhan: t('Dừng việc…'), onChon: () => setUpdating(true) }] : []),
    ...(data.viewer.canMoLai && !data.viewer.viecTay ? [{ key: 'mo-lai', nhan: t('Mở lại'), onChon: () => void moLai() }] : []),
    ...(data.viewer.canXoa ? [{ key: 'xoa', nhan: t('Xoá việc'), keTruoc: data.viewer.canSuaHet || data.viewer.canNhanBan ? ('do' as const) : false, nguyHiem: true, onChon: () => (data.viewer.conXoa ? setHoiXoa(true) : void xoaViec()) }] : []),
  ] : [];
  const lichSu: { luc: string; tieu: string; phu: string | null; nguoi: string | null }[] = data ? [
    ...data.updates.map((u: any) => ({ luc: u.on, tieu: dich(u.progressLabel), phu: u.note, nguoi: nguoiGhi(u.by, u.thay) })),
    ...data.dueHistory.map((h: any) => ({ luc: ngayTheoGioVN(h.at) ?? '', tieu: h.old ? t('Sửa hạn') : t('Đặt hạn'),
      phu: [h.old ? `${ngayGioHop(h.old)} → ${h.new ? ngayGioHop(h.new) : t('không hạn')}` : h.new ? ngayGioHop(h.new) : null, h.reason ? `"${h.reason}"` : null].filter(Boolean).join(' · '), nguoi: nguoiGhi(h.by, h.thay) })),
    ...(data.lichSu ?? []).map((l: any) => ({ luc: ngayTheoGioVN(l.luc) ?? '', ...dongLichSu({ ...l, nguoi: nguoiGhi(l.nguoi, l.thay) }) })),
  ].sort((a, b) => (a.luc < b.luc ? 1 : a.luc > b.luc ? -1 : 0)) : [];
  /* PR-C: việc của MỘT HV → "HV · lớp" ở đầu panel như mọi loại việc; dòng Liên quan chỉ còn lớp khác lớp đó. */
  const motHv: { ten: string; lop: string | null } | null = data?.hocVien?.length === 1 ? data.hocVien[0] : null;
  const lopHv = motHv && (motHv.lop ?? data.classCode);
  const lienQuan = motHv ? (data.classCode !== lopHv ? data.classCode ?? '' : '') : data ? [data.classCode, ...(data.hocVien ?? []).map((h: any) => h.ten).filter((ten: string) => !String(data.title ?? '').includes(ten))].filter(Boolean).join(' · ') : '';
  /* N272 a4 (K5): việc Dừng hẳn → Mở lại (đang làm; lịch sử máy chủ ghi) + Hoàn tác = dừng lại với lý do cũ. */
  const moLai = async () => {
    const doi = async (b: object, moLai: boolean) => {
      await api.post(`/mgmt-tasks/${data.id}/update`, b);
      const moi = await api.get<any>(`/mgmt-tasks/${data.id}`);
      setBan(moi); invalidate('/mgmt-tasks'); invalidate('/my-work'); lamMoiCha();
      baoDoi?.({ loai: 'van_hanh', id: data.id, han: moi.due ?? null, gio: moi.gio ?? null, moLai, taiLai: true });   // mở lại / dừng lại đều KHÔNG phải "xong" — không tô ✓
      return moi;
    };
    try {
      const moi = await ghi(() => doi({ progress: 'doing', phienBan: data.updatedAt }, true));
      toast.hoanTac(`${t('Mở lại')} · ${data.title}`, () => {   // N273 c16: cùng chữ với nút Hoàn thành (KhoiGiaoViec)
        void ghi(() => doi({ progress: 'stopped', reason: data.stopReason || t('Dừng hẳn'), nhanh: true, phienBan: moi?.updatedAt ?? null }, false))
          .then(() => toast.push('ok', t('Đã hoàn tác')), (e: any) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.')));
      });
    } catch { /* chân panel đã báo lỗi */ }
  };
  /* R2 C8 · N273 c15: Xoá = Thùng rác + Hoàn tác (cả việc con); việc tay không còn Dừng hẳn. */
  const xoaViec = async () => {
    try {
      const r = await api.del<{ thungRacId?: number }>(`/mgmt-tasks/${data.id}`);
      hoanTacXoa(toast, r?.thungRacId, t('Đã xoá việc'), xong);
      xong(); onClose();
    } catch (e: any) { toast.push('error', e?.message ?? t('Không xoá được — thử lại.')); }
  };

  return (
    <KhungPanel tieuDe={data?.title ?? xemMo?.ten ?? t('Công việc')} rong="rong" onDong={onClose} quayLai={veTruoc}
      /* Đầu một dòng (NH8 / v24): tên việc · nhóm · loại · hạn (chỉ tô màu chữ) · ⓘ ⋯ ✕. Sửa / Xoá nằm ở ⋯ (cùng ô 36 px với ✕). */
      dau={data ? {
        /* CV-2 (N113): hạn chỉ ở khối đầu thân (Hạn + Khẩn cấp) — đầu panel không lặp ngày. */
        /* B3-16 (AUDIT-2111): "{tên} giao" chỉ ở chip khối Phụ trách — không lặp ở dòng phụ đầu panel. */
        dong2: [...(data.khan ? [<DauKhan key="khan" chu />] : []), motHv && !String(data.title).includes(motHv.ten) && <b key="hv" className="font-semibold text-[color:var(--text)]">{motHv.ten}</b>, lopHv, tenNhom, data.taskType === 'long_term' ? t('Dài hạn') : t('Trong kỳ')],
        ghim: menuViec.length ? <MenuDong giuMenu nhan={t('Thao tác khác')} muc={menuViec} lopNut={NUT_DONG} mat={dt ? <span aria-hidden>⋯</span> : undefined} /> : null,
      } : undefined}
      quyChe={data?.viewer?.canUpdate && !dong(data.progress) ? (lap && !lap.dung ? quyCheViecLap({ ky: chuLap(lap), khoang: null }) : quyCheViecGiao()) : null}
      chan={chanViec({ onDong: onClose, onTiep, trai: <TrangThaiLuu tt={luu?.tt ?? null} loi={luu?.loi} />,
        xem: data?.assigneeName && !luu && !dong(data.progress) && !(data.viewer.canXong ?? data.viewer.canUpdate) && !data.viewer.canEdit ? t('Chỉ xem · {ai} làm', { ai: data.assigneeName }) : null })}>
      {loading && !data && <div className="pt-3"><Skeleton rows={6} /></div>}
      {/* N220: việc con người khác trong hệ — không mở được nội dung, vẫn bình luận được (khối tự ẩn khi không có quyền). */}
      {loiTai && !data && <div className="space-y-3 pt-3.5">{!chuoi.length && xemCon?.cha && <BaoCha d={{ nhan: xemCon.cha.ten, onClick: moMgmt(xemCon.cha), khoa: `mgmt:${xemCon.cha.id}` }} />}{xemMo && <KhoiPtHan pt={xemMo.pt} han={xemMo.han} gio={xemMo.gio} loaiHan="viec-van-hanh" />}<p className="m-0 text-[13px] text-dim" role="status">{loiTai.message}</p><BinhLuanViec loai="van_hanh" id={idMo} /></div>}
      {data && (
        <div className="relative space-y-4 pt-3.5">
          {data.viewer.canDoiTen && <OTen key={data.id} batBuoc chu={data.title} suaDuoc onTaiLai={reload} onLuu={doiTen} />}
          {hoiXoa && <HopXoaViec ten={data.title} con={data.viewer.conXoa} onXoa={() => { setHoiXoa(false); void xoaViec(); }} onDong={() => setHoiXoa(false)} />}
          {/* N269 ② (chủ SP 18/12): việc tay đã xong — "Hoàn thành · ngày · người" như việc máy (K8: một dòng trạng thái). */}
          {data.xong && !coHangXong && <HangHoanThanh xong={data.xong.ngay} nguoi={data.xong.nguoi} />}
          {/* N204 ④ (L16): việc con giao tay → "‹ Quay lại việc chính" trên đầu panel (cùng kiểu việc con của tuyến). */}
          <BaoCha d={data.cha ? { nhan: data.cha.title, onClick: moMgmt({ id: data.cha.id, ten: data.cha.title }), khoa: `mgmt:${data.cha.id}` }
            /* N222 ② (B2): việc chính khác loại (`cha_loai`) — mở panel việc chính qua nơi mở (Công việc); ngoài Công việc chỉ chữ. */
            : chaViec ? { nhan: chaViec.ten, onClick: chaViec.moDuoc === false ? null : moBuocNgoai?.(chaViec.xem ? { loai: chaViec.loai, id: chaViec.id, ten: chaViec.ten, xem: chaViec.xem } : { loai: chaViec.loai === 'da_thuc_hien' ? 'xu_ly_xong' : chaViec.loai, id: chaViec.id, ten: chaViec.ten, khoa: chaViec.khoa }, chaViec.em ? { ...chaViec.em, lop: null } : undefined) ?? null, khoa: `${chaViec.loai}:${chaViec.id}` } : null} />
          {(data.viewer.canDung ?? data.viewer.canUpdate) && updating && <UpdateDialog task={data} onClose={() => setUpdating(false)} onDone={() => { reload(); xong(); invalidate('/my-work'); lamMoiCha(); }} />}
          {/* PR-03 (K3-05): khối báo bản mới (gửi / rút đề nghị hạn) → ghép `hanDeNghi` vào bản đang vẽ — "chờ … duyệt · Rút" hiện ngay, 0 GET. Thao tác khác đã `setBan` qua `thaoTac`. */}
          <KhoiGiaoViec g={khoiCua(data)} dat={(g) => setBan((b: any) => { const x = b ?? tai; return x ? { ...x, viewer: { ...x.viewer, hanDeNghi: g.hanDeNghi ?? null } } : b; })} reload={reload} thaoTac={thaoTac} onDaDoi={onDone} thanhThem={nutTep}
            /* chủ SP 03/12: tệp / link đã đính = chip ngay dưới Kết quả (✕ gỡ + Hoàn tác); đính bằng 📎 trên thanh định dạng — không khối "Tệp" riêng. */
            sauKetQua={<BangChung kieu="chip" ownerType="task" ownerId={data.id} canEdit={!!data.viewer.canTep} tieuDe="" onChanged={xong} moTep={tepRef} />}
            rieng={<>
              {/* Khung thông tin: chỉ vẽ khi có dòng (Tạm ngưng / Dừng · Lặp lại · Liên quan) — việc thường không còn thanh xám rỗng (`empty:hidden`). */}
              <div className="grid grid-cols-[120px_minmax(0,1fr)] items-start gap-x-3 gap-y-2.5 rounded-khung px-3 py-3 empty:hidden max-sm:grid-cols-[80px_minmax(0,1fr)]" style={{ background: 'var(--surface-2)' }}>
                {/* PR-64 (K8): việc tay đã dừng từ trước N273 c15 — MỘT dòng "Đã dừng (cũ) · Mở lại" (Mở lại ngay tại dòng, không ở ⋯). */}
                {data.progress === 'stopped' && data.viewer.viecTay ? <DongBc k={t('Trạng thái')}>
                  <span className="text-sm">{t('Đã dừng (cũ)')}{data.stopReason && <span className="text-dim"> · {data.stopReason}</span>}</span>
                  {data.viewer.canMoLai && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-sm font-semibold sm:min-h-0" onClick={() => void moLai()}>{t('Mở lại')}</button>}
                </DongBc> : data.progress === 'stopped' ? data.stopReason && <DongBc k={t('Lý do')}><span className="text-sm">{data.stopReason}</span></DongBc>   /* trạng thái "Đã dừng" đã ở khối đầu */
                  : data.progress === 'paused' && <DongBc k={t('Trạng thái')}>
                  <NhanViec progress={data.progress} label={data.progressLabel} conMo={data.openSubTitles?.length ?? 0} />
                  {(data.stopReason || data.helpName || data.reviewOn) && (
                    <span className="basis-full text-[13px] text-dim">
                      {data.stopReason}{data.helpName && ` · ${t('cần: {ten}', { ten: data.helpName })}`}{data.reviewOn && ` · ${t('hẹn xem lại {ngay}', { ngay: fmtDate(data.reviewOn) })}`}
                    </span>
                  )}
                </DongBc>}
                {/* PR-79: người nhận không đọc được việc chính (không nút Quay lại) → vẫn biết việc của HV nào. */}
                {chaViec?.moDuoc === false && <DongBc k={t('Việc chính')}>{chaViec.ten}</DongBc>}
                {lap && !data.parentTaskId && (
                  <DongBc k={t('Lặp lại')}>
                    {lap.dung ? <span>{t('Không lặp · đã dừng')}</span> : (
                      <span className="inline-flex items-center gap-1"><IcLap />{t('{lap} · bản tới {ngay}', { lap: chuLap(lap), ngay: ngay(kyToi(lap, homNay)) })}</span>
                    )}
                    {data.viewer.canDungLap && (lap.dung
                      ? <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0" onClick={() => void dungLap(false)}>{t('Lặp lại tiếp')}</button>
                      : <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0" onClick={() => void dungLap(true)}>{t('Dừng lặp')}</button>)}
                  </DongBc>
                )}
                {/* S9 PR 2 (critique S8): tên HV đã ở tiêu đề panel thì dòng Liên quan không ghi lại. */}
                {lienQuan && <DongBc k={t('Liên quan')}>{lienQuan}</DongBc>}
              </div>
              {data.cases.length > 0 && (
                <section>
                  <h3 className="mb-2 mt-0 flex items-center gap-1.5 text-[13px] font-medium text-dim">
                    {t('Case làm căn cứ')}
                    <NutLuat label={t('Về Case làm căn cứ')}>
                      {t('Chỉ là căn cứ: Hoàn thành không đóng Case, không tạo PA.')}
                    </NutLuat>
                  </h3>
                  <ul className="m-0 list-none space-y-1 p-0 text-xs text-slate-300">
                    {data.cases.map((c: any) => <li key={c.id}>{c.title} <span className="text-faint">· {c.student_name}</span></li>)}
                  </ul>
                </section>
              )}
            </>}
            /* N137 bản sửa (chủ SP 03/12): Tuyến của việc — Giao việc ✓ · người làm · việc con thành bước (bấm tên mở việc con trong cùng panel — CHA-CON). */
            tuyen={<MoViecBuoc.Provider value={(v, em) => (v.loai === 'mgmt' ? moMgmt(v)
                /* bước là chính việc chính: mở đúng như nút Quay lại (chỉ xem / không được xem → chữ) */
                : chaViec && v.loai === chaViec.loai && v.id === chaViec.id ? (chaViec.moDuoc === false ? null : moBuocNgoai?.({ ...v, ...(chaViec.xem ? { xem: chaViec.xem } : chaViec.khoa ? { khoa: chaViec.khoa } : {}) }, em) ?? null)
                : moBuocNgoai?.(v, em) ?? null)}>
                {/* N212 (chủ SP 12/12): việc con → Tuyến của VIỆC CHÍNH (bước này nhấn); việc chính → tuyến của chính nó — cùng một khối. */}
                <TuyenViecChinh cha={data.cha?.tuyen ?? (chaViec && coTuyenCha ? { id: chaViec.id, ten: chaViec.ten, tuyen: chaViec.tuyen, loai: chaViec.loai === 'sos_cha' ? 'phoi_hop' : chaViec.loai, giaoBoi: null, giaoLuc: null, lam: null, han: null, xong: false, ...chaViec.don, con: chaViec.con } : null) ?? { id: data.id, ten: data.title, tuyen: data.tuyen ?? null, giaoBoi: data.createdByName ?? null,
                  giaoLuc: data.createdAt ?? null,   /* PR-49 ⑧: ISO nguyên — khối Tuyến đổi ngày theo giờ VN (`ngayNgan`) */ lam: data.assigneeName ?? null, han: data.due ?? null, gio: data.gio ?? null, xong: dong(data.progress), dung: data.progress === 'stopped', xongLuc: data.xong?.ngay ?? null, xongBoi: data.xong?.nguoi ?? null,
                  con: conCuaViec(data.subtasks) }}
                  dang={data.cha || coTuyenCha ? (b) => b.viec?.loai === 'mgmt' && b.viec.id === data.id : undefined}
                  /* PR-47 ①: panel việc con — việc cháu thụt dưới bước của việc này. */
                  chau={(data.cha?.tuyen || coTuyenCha) && data.subtasks.length ? { id: data.id, ds: conCuaViec(data.subtasks) } : undefined} />
              </MoViecBuoc.Provider>}
            /* PR-47 (d): form TẠI CHỖ, cùng form dưới SOS (`ThemViecCon`) — không panel đè. Giữ mục ⋯. */
            viecCon={data.viewer.canThemCon && (addingSub
              ? <ThemViecCon branchId={data.branchId ?? null} gan={{ parentTaskId: data.id }} hanDau={giaTriDauGiaoViec({ branchId: null, parent: data }, homNay).due} gioDau={data.gio ?? null}
                nguoiDau={data.assigneeUserId && data.assigneeName ? { kieu: 'tai_khoan', id: data.assigneeUserId, ten: data.assigneeName } : null}
                onHuy={() => setAddingSub(false)} onXong={() => { setAddingSub(false); reload(); invalidate('/mgmt-tasks'); invalidate('/my-work'); lamMoiCha(); }} onTaiLai={() => { reload(); invalidate('/mgmt-tasks'); invalidate('/my-work'); lamMoiCha(); }} />
              : <button type="button" className="btn btn-sm min-h-[44px] w-fit sm:min-h-[32px]" onClick={() => setAddingSub(true)}>{t('+ Việc con')}</button>)}
            binhLuan={<BinhLuanViec loai="van_hanh" id={data.id} />}
            nhatKy={<LichSuGap menu muc so={lichSu.length || null} tieuDe={t('Nhật ký')} phu={t('Người giao · Theo dõi · Lịch sử')}>
              <DsLichSu dong={lichSu.map((l, i) => ({ key: i, gio: fmtDate(l.luc), ai: l.nguoi, viec: l.tieu, phu: [l.phu] }))} />
            </LichSuGap>} />
        </div>
      )}

    </KhungPanel>
  );
}

/** Ghi một lần cập nhật — cách DUY NHẤT trạng thái công việc đổi. N168: hộp nổi (`ConfirmDialog`), mở sẵn Dừng hẳn; Enter ở ô Lý do = lưu, Esc đóng (chữ đang gõ thì hỏi). */
function UpdateDialog({ onClose, task, onDone }: { onClose: () => void; task: any; onDone: () => void }) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const lf = useLoiForm();
  const [progress, setProgress] = useState<string>(task.progress === 'paused' ? 'paused' : 'stopped');   // N168: mở từ "Dừng việc…" → chọn sẵn Dừng hẳn
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [reviewOn, setReviewOn] = useState(task.reviewOn ?? addDaysIso(homNay, 7));
  const [help, setHelp] = useState<NguoiChon | null>(task.helpUserId
    ? { kieu: 'tai_khoan', id: task.helpUserId, ten: task.helpName ?? '' }
    : task.helpName ? { kieu: 'ngoai', ten: task.helpName } : null);
  const [busy, setBusy] = useState(false);
  const [huyChuyen, setHuyChuyen] = useState(false);
  const soChuyen: number = progress === 'stopped' ? task.viewer?.huyChuyen ?? 0 : 0;
  const needReason = (TASK_PROGRESS_NEEDS_REASON as readonly string[]).includes(progress);
  const needHelp = progress === 'paused';
  const loi: LoiTruong[] = [
    ...(needReason ? dsLoi([{ khoa: 'ly-do', nhan: t('Lý do'), toiThieu: 1 }], { 'ly-do': reason }) : []),
    ...(needHelp ? dsLoi([{ khoa: 'ho-tro', nhan: t('Cần ai hỗ trợ'), chon: true }], { 'ho-tro': help }) : []),
    ...(needHelp && (!reviewOn || reviewOn < homNay) ? [{ khoa: 'xem-lai', nhan: t('Ngày xem lại'), lyDo: reviewOn ? t('Từ hôm nay trở đi') : t('Chưa chọn') }] : []),
  ];

  const luu = async () => {
    lf.bam();
    if (loi.length > 0 || busy) return;
    setBusy(true);
    try {
      /* V3c / RKC-3b: Dừng hẳn việc cha còn việc con mở → máy chủ hỏi MỘT câu (`canXacNhan`, hộp chung của `api`), đồng ý = khép luôn việc con. Hoàn thành: không hỏi (CHA-CON). */
      const moi = await api.post<{ updatedAt?: string }>(`/mgmt-tasks/${task.id}/update`, {
        progress, note: note || null, reason: reason || null, ...(huyChuyen && soChuyen ? { huyChuyen } : {}),
        reviewOn: needHelp ? (reviewOn || null) : null,
        helpUserId: help?.kieu === 'tai_khoan' ? help.id : null,
        helpName: help?.kieu === 'ngoai' ? help.ten : null,
        phienBan: task.updatedAt,
      });
      onDone(); onClose();
      /* PR-47 (e, K5): Hoàn tác về tiến độ cũ (`nhanh`: không dời hạn, không chuông); việc con / cháu vừa khép cùng mở lại theo (máy chủ). */
      const cu = task.progress;
      toast.hoanTac(progress === 'stopped' ? t('Đã dừng việc') : t('Đã cập nhật'), () => {
        void api.post(`/mgmt-tasks/${task.id}/update`, { progress: cu, nhanh: true, phienBan: moi?.updatedAt ?? null })
          .then(() => { onDone(); toast.push('ok', t('Đã hoàn tác')); }, (e: any) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.')));
      });
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); }
    finally { setBusy(false); }
  };

  return (
    <ConfirmDialog open onClose={onClose} onConfirm={() => void luu()} title={t('Dừng việc')} confirmLabel={t('Lưu')} busy={busy} busyLabel={t('Đang lưu…')}
      danger={progress === 'stopped'} daSua={!!(reason.trim() || note.trim())} body={<div className="space-y-3">
      <Field label={t('Trạng thái')} as="div">
        <div className="flex flex-wrap gap-1.5">
          {/* B3-12: nút "Hoàn thành" như Quy chế ("ghi Hoàn thành khi xong"). */}
          {TASK_PROGRESS.filter((s) => s !== 'paused' || progress === 'paused').map((s) => <NutChon dau={null}   /* CV-M2 (N100): bỏ Tạm ngưng (việc cũ đang Tạm ngưng vẫn hiện) */ key={s} nho chon={progress === s} onClick={() => setProgress(s)}>{s === 'done' ? t('Hoàn thành') : TASK_PROGRESS_LABEL[s]}</NutChon>)}
        </div>
      </Field>
      {needReason && (
        <Field label={t('Lý do')} required loi={lf.loiCua(loi, 'ly-do')}>
          <input className="field" maxLength={2000} {...lf.o(loi, 'ly-do')} value={reason} onChange={(e) => setReason(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void luu(); } }} />
        </Field>
      )}
      {soChuyen > 0 && <label className="flex min-h-[44px] w-fit cursor-pointer items-center gap-2 text-sm sm:min-h-0">
        <input type="checkbox" checked={huyChuyen} onChange={(e) => setHuyChuyen(e.target.checked)} />{t('Huỷ luôn việc chuyển {n} HV', { n: soChuyen })}</label>}
      {needHelp && (
        <>
          <Field label={t('Cần ai hỗ trợ')} required loi={lf.loiCua(loi, 'ho-tro')}>
            <div {...lf.o(loi, 'ho-tro')}>
              <ChonNguoi value={help} onChange={setHelp} nhom="nhan_vien" choToi={false} choNgoai ariaLabel={t('Người cần hỗ trợ')} />
            </div>
          </Field>
          <Field label={t('Ngày xem lại')} required loi={lf.loiCua(loi, 'xem-lai')}>
            <ONgay kieu="ngay" value={reviewOn} onChange={setReviewOn} toiThieu={homNay}
              id={lf.oId('xem-lai')} onBlur={lf.roi('xem-lai')} invalid={!!lf.loiCua(loi, 'xem-lai')} />
          </Field>
        </>
      )}
      <Field label={t('Cập nhật')}>
        <textarea className="field" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Đã làm tới đâu')} />
      </Field>
    </div>} />
  );
}

/* ─────────────────────────────────────────────────────────────── form */

/** Ô "Loại việc" (V2): Trong kỳ │ Dài hạn — chip, chọn một. */
const OLoaiViec = ({ value, onChange }: { value: string; onChange: (v: 'in_period' | 'long_term') => void }) => (
  <div role="group" aria-label={t('Loại việc')} className="flex flex-wrap gap-1.5">
    <NutChon dau={null} nho chon={value === 'in_period'} onClick={() => onChange('in_period')}>{t('Trong kỳ')}</NutChon>
    <NutChon dau={null} nho chon={value === 'long_term'} onClick={() => onChange('long_term')}>{t('Dài hạn')}</NutChon>
  </div>
);

type LapForm = { kieu: 'khong' | 'tuan' | 'thang'; thu: number[]; ngay: string };
const lapGui = (l: LapForm) => (l.kieu === 'tuan' ? { kieu: 'tuan', ngay: l.thu } : l.kieu === 'thang' ? { kieu: 'thang', ngay: [Number(l.ngay)] } : null);
const lapTu = (l: Lap | null): LapForm => (l && !l.dung ? { kieu: l.kieu, thu: l.kieu === 'tuan' ? l.ngay : [1], ngay: l.kieu === 'thang' ? String(l.ngay[0]) : '1' } : { kieu: 'khong', thu: [1], ngay: '1' });
const loiLap = (l: LapForm): LoiTruong[] => (l.kieu === 'tuan' && !l.thu.length ? [{ khoa: 'lap', nhan: t('Lặp lại'), lyDo: t('Chọn ít nhất một thứ') }]
  : l.kieu === 'thang' && !(Number(l.ngay) >= 1 && Number(l.ngay) <= 31 && Number.isInteger(Number(l.ngay))) ? [{ khoa: 'lap', nhan: t('Lặp lại'), lyDo: t('Gõ một ngày từ 1 đến 31') }] : []);

/** Ô "Lặp lại" (V2 / V2c): chip Không · Hằng tuần · Hằng tháng; hằng tuần chọn một / nhiều thứ, hằng tháng gõ ngày. */
function OLap({ value, onChange, id }: { value: LapForm; onChange: (v: LapForm) => void; id?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2" id={id}>
      <span className="flex flex-wrap gap-1.5">
        {(['khong', 'tuan', 'thang'] as const).map((k) => (
          <NutChon dau={null} key={k} nho chon={value.kieu === k} onClick={() => onChange({ ...value, kieu: k })}>{k === 'khong' ? t('Không') : k === 'tuan' ? t('Hằng tuần') : t('Hằng tháng')}</NutChon>
        ))}
      </span>
      {value.kieu === 'tuan' && (
        <span role="group" aria-label={t('Thứ')} className="inline-flex gap-1">
          {THU_NGAN.map((ten, i) => {
            const on = value.thu.includes(i + 1);
            return (
              <button key={ten} type="button" aria-pressed={on} aria-label={THU_DU[i]}
                className={`h-8 w-10 rounded-lg border text-[13px] font-semibold max-sm:h-11 max-sm:w-11 ${on ? 'text-slate-100' : 'text-dim'}`}
                style={{ borderColor: on ? 'var(--accent)' : 'var(--line-strong)', background: on ? 'var(--accent-soft)' : 'transparent' }}
                onClick={() => onChange({ ...value, thu: on ? value.thu.filter((x) => x !== i + 1) : [...value.thu, i + 1].sort() })}>{ten}</button>
            );
          })}
        </span>
      )}
      {value.kieu === 'thang' && (
        <label className="inline-flex items-center gap-2 text-sm">{t('ngày')}
          <input className="field w-16 text-center tabular-nums" inputMode="numeric" maxLength={2} value={value.ngay} aria-label={t('Ngày trong tháng')}
            onChange={(e) => onChange({ ...value, ngay: e.target.value.replace(/\D/g, '') })} />
        </label>
      )}
    </div>
  );
}

/**
 * Nguồn ô chọn người của form (N287: giao cho BẤT KỲ ai còn làm việc, cùng chi nhánh của việc đứng trước): `/ref/nguoi?nhom=giao_viec`
 * như khối giao việc GV-2. Một câu mỗi lần gõ (trần ở `tocDoDuong.ts`). `cn` null = xếp theo chi nhánh của người giao.
 */
/** `cungVoi` (N226 việc nháp chưa có chi nhánh): xếp người cùng chi nhánh với người này lên trước — Theo dõi / việc con theo Phụ trách đã chọn. */
export function useTimNguoi(cn: number | null, cungVoi: number | null = null, uuTien: readonly number[] = []): TimXa {
  const ref = useRef(cn);
  ref.current = cn;
  /* PR-47 (b): người có bước trong tuyến — máy chủ đưa lên đầu, ô ghi nhóm "Trong tuyến" (vẫn chọn được người khác). */
  const ut = useRef(uuTien);
  ut.current = uuTien;
  const cung = useRef(cungVoi);
  cung.current = cungVoi;
  const [tim] = useState<TimXa>(() => ({
    toiThieu: 0, nguoi: true,
    goi: async (q) => {
      const qs = new URLSearchParams({ q: q.trim(), nhom: 'giao_viec' });
      if (ref.current) qs.set('chiNhanh', String(ref.current));
      else if (cung.current) qs.set('cungVoi', String(cung.current));
      if (ut.current.length) qs.set('uuTien', ut.current.join(','));
      const ds: { id: number; name: string; role: string | null; branches: string[]; toanHt?: true }[] = await api.get(`/ref/nguoi?${qs}`);
      const trong = new Set(ut.current);
      const co = ds.some((r) => trong.has(r.id));
      return ds.map((r) => ({ id: r.id, ten: r.name, phu: [r.role, r.toanHt ? t('Toàn hệ thống') : r.branches.join('/')].filter(Boolean).join(' · '),
        ...(co ? (trong.has(r.id) ? { nhom: t('Trong tuyến'), dau: true as const } : { nhom: t('Khác') }) : {}) }));
    },
  }));
  return tim;
}

type Em = { id: number; ten: string; lop: string; lopId: number; dob?: string | null };
/** Ô học viên liên quan (N62, tuỳ chọn): chọn nhiều, tìm em trong phạm vi (`/tim/hoc-vien`, một câu mỗi lần gõ ≥ 2 chữ). Có lớp → chỉ em lớp đó. */
function OHocVien({ value, onChange, lopId, disabled }: { value: NguoiTrongDs[]; onChange: (v: NguoiTrongDs[]) => void; lopId: number | null; disabled?: boolean }) {
  const lop = useRef(lopId);
  lop.current = lopId;
  const [tim] = useState(() => ({
    toiThieu: 2, goiY: t('Gõ ít nhất 2 chữ của tên HV'),
    goi: async (q: string) => (await api.get<Em[]>(`/tim/hoc-vien?q=${encodeURIComponent(q)}`))
      .filter((e) => !lop.current || e.lopId === lop.current).slice(0, 12).map((e) => ({ id: e.id, ten: e.ten, phu: phuHv(e.lop, e.dob) })),
  }));
  return (
    <ChonNguoi value={null} onChange={() => {}} nhom="nhan_vien" choToi={false} choNgoai={false} tim={tim} disabled={disabled}
      nhieu={{ chon: value, toiDa: 50, onDoi: onChange, donVi: t('HV') }} ariaLabel={t('Học viên liên quan')} tieuDe={t('Học viên')} placeholder={t('Gõ tên HV…')} />
  );
}

/** Sửa phần mô tả: tên, hạng mục, lớp / HV liên quan, lặp lại, mô tả — không đụng tiến độ. Người · hạn · theo dõi sửa ở khối ba dòng (V3). */
function SuaViec({ onClose, dongCa, task, onDone }: {
  /** `onClose` = về view việc (‹, Huỷ, sau lưu); `dongCa` = ✕ / Esc / nền đóng cả panel. */
  onClose: () => void; dongCa: () => void; task: any; onDone: (moi: any) => void;
}) {
  const toast = useToast();
  const lf = useLoiForm();
  const con = !!task.parentTaskId;
  const goc = !con && (!task.lap || task.lap.gocId === task.id);
  const noiDau: Noi = { groupId: task.groupId ?? null, hangMuc: task.hangMuc ?? null, tenLoai: task.groupName ?? null };
  const [title, setTitle] = useState(task.title);
  const [loaiViec, setLoaiViec] = useState<string>(task.taskType);
  const [noi, setNoi] = useState<Noi>(noiDau);
  const [note, setNote] = useState(task.note ?? '');
  /* N244: ảnh Mô tả dán ở form sửa tải ngay vào việc; Huỷ bỏ ảnh mới dán (Hoàn tác), Lưu giữ. */
  const anhNote = useAnhO({ ownerType: 'task', ownerId: task.id, khoi: 'mo_ta', tenO: t('Mô tả'), tep: task.tep ?? [] });
  const [lopId, setLopId] = useState<number | null>(task.classId ?? null);
  const hvDau: NguoiTrongDs[] = (task.hocVien ?? []).map((h: any) => ({ id: h.id, ten: h.ten }));
  const [hv, setHv] = useState<NguoiTrongDs[]>(hvDau);
  const [lap, setLap] = useState<LapForm>(lapTu(task.lap));
  const lapDau = lapTu(task.lap);
  const [busy, setBusy] = useState(false);
  const classes = useApi<{ rows: { id: number; code: string; studentCount: number }[] }>(!con ? '/classes?gon=1' : null, [con]);

  const doiNoi = noi.groupId !== noiDau.groupId || noi.hangMuc !== noiDau.hangMuc;
  const doiHv = hv.map((x) => x.id).join() !== hvDau.map((x) => x.id).join();
  const doiLap = JSON.stringify(lapGui(lap)) !== JSON.stringify(lapGui(lapDau));
  const loi = [...dsLoi([{ khoa: 'ten', nhan: t('Tên công việc'), toiThieu: 1 }], { ten: title }), ...(goc ? loiLap(lap) : [])];

  const luu = async () => {
    lf.bam();
    if (loi.length > 0 || busy) return;
    setBusy(true);
    try {
      /* Hợp đồng VH-1b: `classId` / `studentIds` chỉ gửi khi ĐỔI (gửi lại danh sách cũ không bị kiểm lại; không gửi = giữ). `phienBan` chống đè → 409. */
      const moi = await api.patch<any>(`/mgmt-tasks/${task.id}`, {
        ...(title !== task.title ? { title } : {}),
        ...(!con && loaiViec !== task.taskType ? { taskType: loaiViec } : {}),
        ...(note !== (task.note ?? '') ? { note: note || null } : {}),
        ...(!con && doiNoi ? { groupId: noi.groupId, hangMuc: noi.hangMuc } : {}),
        ...(!con && lopId !== (task.classId ?? null) ? { classId: lopId } : {}),
        ...(!con && doiHv ? { studentIds: hv.map((x) => x.id) } : {}),
        ...(goc && doiLap ? { lap: lapGui(lap) } : {}),
        phienBan: task.updatedAt,
      });
      anhNote.chot(); toast.push('ok', t('Đã lưu')); onDone(moi); onClose();
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); }
    finally { setBusy(false); }
  };
  const huySua = () => { void anhNote.huyMoi(); onClose(); };

  return (
    <KhungPanel tieuDe={t('Sửa công việc')} hocVien={task.title} rong="rong" quayLai={{ nhan: task.title, onClick: huySua }} onDong={() => { void anhNote.huyMoi(); dongCa(); }}
      chan={{
        daSua: title !== task.title || loaiViec !== task.taskType || note !== (task.note ?? '') || doiNoi || doiHv || doiLap || lopId !== (task.classId ?? null) || anhNote.conDo,
        huy: { onClick: huySua, disabled: busy },
        conThieu: lf.conThieu(loi),
        chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={luu}>{busy ? t('Đang lưu…') : t('Lưu')}</button>,
      }}>
      <div className="space-y-3 pt-3">
        <Field label={t('Tên công việc')} required loi={lf.loiCua(loi, 'ten')}>
          <input className="field" maxLength={200} {...lf.o(loi, 'ten')} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        {!con && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t('Hạng mục')} as="div"><ChipHangMuc noi={noi} onDoi={setNoi} branchId={task.branchId} /></Field>
              <Field label={t('Loại việc')} as="div"><OLoaiViec value={loaiViec} onChange={setLoaiViec} /></Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t('Lớp liên quan')} as="div">
                <ChonLop ariaLabel={t('Lớp liên quan')} placeholder={t('Không gắn lớp')} value={lopId} onChange={setLopId} macDinhTrong={t('Không gắn lớp')}
                  khongKhop={classes.data ? undefined : t('Đang tải…')} ds={(classes.data?.rows ?? []).map((c) => ({ id: c.id, ma: c.code, phu: t('{n} HV', { n: c.studentCount }) }))} />
              </Field>
              <Field label={t('Học viên liên quan')} as="div"><OHocVien value={hv} onChange={setHv} lopId={lopId} /></Field>
            </div>
          </>
        )}
        {goc && <Field label={t('Lặp lại')} as="div" loi={lf.loiCua(loi, 'lap')}><OLap value={lap} onChange={setLap} id={lf.oId('lap')} /></Field>}
        <Field label={t('Mô tả việc')} as="div">
          <OSoan anh={{ o: anhNote, coTheGo: () => true }} thap toiDa={TRAN_MO_TA} ariaLabel={t('Mô tả việc')} value={note} onChange={setNote} placeholder={t('Cần làm gì, lưu ý gì (tuỳ chọn)')} />
        </Field>
      </div>
    </KhungPanel>
  );
}

function addDaysIso(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
