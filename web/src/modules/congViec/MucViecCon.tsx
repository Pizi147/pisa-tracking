import { createContext, useContext, useId, useRef, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { Skeleton } from '../../ui/ui.tsx';
import { useSession } from '../../lib/session.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { BaoCha, useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { OSoan } from '../../ui/ChuDinhDang.tsx';
import { useAnhO } from '../../ui/HangAnh.tsx';
import { TRAN_CHU_DAI, giaTriDauGiaoViec, moiKhoaGui, type NguoiChon } from '@shared/domain/index.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { t } from '@shared/i18n/index.ts';
import { KhoiTuyen, MoViecBuoc } from '../yThuc/KhoiTuyen.tsx';
import type { BuocTuyen, HtBuoc, TrangThaiBuoc, Tuyen } from '../yThuc/kieu.ts';
import type { KhoiGv } from './KhoiGiaoViec.tsx';
import { useTimNguoi } from '../worklist/MgmtTasksPage.tsx';

/** Việc con (N59) gắn một việc — đủ để vẽ thành bước Tuyến. */
export type ViecConBuoc = { id: number; ten: string; nguoi: string | null; han: string | null; /** N326 */ gio?: string | null; tienDo: string; /** Đợt 74 */ ht?: HtBuoc };
const TT_CON = (tienDo: string): TrangThaiBuoc => (tienDo === 'done' ? 'xong' : tienDo === 'stopped' ? 'bo' : 'dang');

/**
 * N137 bản sửa (chủ SP 03/12): việc con là BƯỚC trong Tuyến của việc cha (tên · người · hạn · trạng thái; bấm tên mở panel việc con — N95), không khối "Việc con" riêng.
 * Bước con thụt dưới bước của chính việc cha nếu tuyến có bước đó (tuyến chung SOS), không thì nối cuối. "Xong a/b" đếm cả việc con.
 */
export function gopViecCon(tuyen: Tuyen, cha: { loai: string; id: number; /** bước của việc này khi loại × id không đủ (Bàn giao môn, việc gộp). */ la?: (b: BuocTuyen) => boolean }, ds: readonly ViecConBuoc[], toi?: string | null): Tuyen {
  if (!ds.length) return tuyen;
  const buoc = [...tuyen.buoc];
  let iCha = buoc.findIndex(cha.la ?? ((b) => b.viec?.loai === cha.loai && b.viec.id === cha.id));
  /* N283: lần xử lý đã xong — bước trỏ `xu_ly_xong` × lần, việc con gắn `xu_ly` × em hoặc `da_thuc_hien` × lần; tuyến vi phạm chỉ có MỘT bước Xử lý. */
  if (iCha < 0 && (cha.loai === 'xu_ly' || cha.loai === 'da_thuc_hien')) iCha = buoc.findIndex((b) => b.khoa === 'xu_ly');
  const khoaCha = iCha >= 0 ? buoc[iCha].khoa : null;
  const tatCa: BuocTuyen[] = ds.map((x) => ({ khoa: `vc:${x.id}`, ten: x.ten, trangThai: TT_CON(x.tienDo), chiTiet: null, nguoi: x.nguoi ?? t('chưa giao'), laToi: !!toi && x.nguoi === toi,
    ngay: null, han: x.han, gio: x.gio, cha: khoaCha, cungLuc: false, coNoiDung: false, khongQuyen: false, viec: { loai: 'mgmt', id: x.id }, ht: x.ht }));
  /* Tuyến máy chủ đã có việc con (`themViecCon`) → vẽ bản của khối (vừa đổi) tại chỗ, chỉ nối việc con còn thiếu. */
  let doiXong = 0;
  const them = tatCa.filter((x) => {
    const i = buoc.findIndex((b) => b.khoa === x.khoa);
    if (i < 0) return true;
    doiXong += Number(x.trangThai === 'xong') - Number(buoc[i].trangThai === 'xong');
    buoc[i] = { ...x, cha: buoc[i].cha, ht: x.ht ?? buoc[i].ht };
    return false;
  });
  let cuoi = iCha;
  if (iCha >= 0) while (buoc[cuoi + 1]?.cha === khoaCha) cuoi++;
  buoc.splice(iCha >= 0 ? cuoi + 1 : buoc.length, 0, ...them);
  const dem = (k: TrangThaiBuoc) => them.filter((b) => b.trangThai === k).length;
  return { ...tuyen, buoc, xong: tuyen.xong + doiXong + dem('xong'), tong: tuyen.tong + them.length };
}

/** Tuyến của việc chưa có tuyến máy chủ (việc giao tay, Nhận thông tin chuyển lớp…): bước tạo ✓ xong từ đầu · bước người làm đang mở (xong khi Hoàn thành). */
export function tuyenViecDon(v: { loai: string; id: number; tieuDe: string; em?: Tuyen['em'] | null; giaoBoi: string | null; giaoLuc: string | null;
  lam: string | null; han: string | null; gio?: string | null; xong: boolean; /** Đóng vì Dừng, không phải xong. */ dung?: boolean; tenTao?: string; tenLam?: string; xongLuc?: string | null; xongBoi?: string | null; ht?: HtBuoc }, toi?: string | null): Tuyen {
  const buoc: BuocTuyen[] = [
    { khoa: 'tao', ten: v.tenTao ?? (v.giaoBoi ? t('Giao việc') : t('Tạo việc')), trangThai: 'xong', chiTiet: null, nguoi: v.giaoBoi, laToi: !!toi && v.giaoBoi === toi, ngay: v.giaoLuc, han: null, cha: null, cungLuc: false, coNoiDung: false, khongQuyen: false, viec: null },
    { khoa: 'lam', ten: v.tenLam ?? t('Thực hiện'), trangThai: v.dung ? 'bo' : v.xong ? 'xong' : 'dang', chiTiet: null, nguoi: (v.xong && v.xongBoi) || v.lam, laToi: !!toi && ((v.xong && v.xongBoi) || v.lam) === toi, ngay: v.xong ? v.xongLuc ?? null : null,   /* N269 ②: ngày · người bấm Xong */ han: v.xong ? null : v.han, gio: v.gio, cha: null, cungLuc: false, coNoiDung: false, khongQuyen: false,
      /* chính việc này — việc con thụt dưới bước này (`gopViecCon`); mở chính nó = không link. */ viec: { loai: v.loai, id: v.id }, ht: v.ht },
  ];
  return { loai: v.loai, khoa: `${v.loai}:${v.id}`, tieuDe: v.tieuDe, em: v.em ?? { id: 0, ten: '', lop: null }, buoc, xong: v.xong && !v.dung ? 2 : 1, tong: 2, soDang: v.xong ? 0 : 1, ketThuc: v.xong };
}

/** N212: tuyến của VIỆC CHÍNH (máy chủ `TuyenCha` — cùng câu đọc việc, 0 câu thêm): khoá tuyến dựng sẵn hoặc Giao việc · Thực hiện + việc con giao tay. */
export type TuyenCha = { id: number; ten: string; /** Đợt 98: việc lặp ghi "Giao việc lặp". */ tenTao?: string; tuyen: { loai: string; khoa: string } | null; giaoBoi: string | null; giaoLuc: string | null; lam: string | null;
  han: string | null; gio?: string | null; xong: boolean; dung?: boolean; con: ViecConBuoc[]; xongLuc?: string | null; xongBoi?: string | null; /** Đợt 74: ô tròn của bước Thực hiện. */ ht?: HtBuoc;
  /** N222 ②: việc chính KHÁC loại (`cha_loai` — Phối hợp, vi phạm, SOS…): loại bước của việc chính trong tuyến; tuyến lỗi → không vẽ (không dựng Giao việc · Thực hiện giả). */ loai?: string };
/**
 * N212 (chủ SP 12/12: "việc này có tuyến mà thì vẫn cần … có tuyến ở dưới, làm đồng bộ"): MỘT khối Tuyến cho panel việc chính VÀ mọi việc con của nó —
 * tuyến dựng sẵn (Chuyển lớp · Đổi GV) một GET `/tuyen/:loai/:khoa` khi mở (không được xem, lỗi → không vẽ khối: Đợt 81b), còn lại dựng tại chỗ; việc con giao tay thành bước.
 * `dang`: bước của việc đang mở (panel việc con) — vạch nhấn, tên không là link; bấm bước khác mở tại chỗ (`MoViecBuoc` của nơi mở).
 */
/** N212: khung việc chính đang mở (Đang theo dõi) — panel bước mở TỪ khung dùng đúng khung đó (việc Nhận thông tin chung nhiều lô; máy chủ chỉ chọn một). `bao`: khung tự báo. */
export const KhungNguon = createContext<{ cha: TuyenCha | null; bao: (c: TuyenCha) => void } | null>(null);
/** Việc con trong câu trả của `/mgmt-tasks/:id` → bước Tuyến. */
export const conCuaViec = (ds: readonly any[]): ViecConBuoc[] => ds.map((x) => ({ id: x.id, ten: x.title, nguoi: x.assigneeName ?? null, han: x.due ?? null, gio: x.gio ?? null, tienDo: x.progress, ht: x.ht }));
/** `chup` = khung lúc mở bước, `may` = khung máy chủ chọn (tải lại theo việc), `con` = việc con đọc lại của `chup` khi hai khung khác nhau. Ô tròn phải theo bản mới. */
export const ghepKhung = (chup: TuyenCha | null, may: TuyenCha | null, con: ViecConBuoc[] | null): TuyenCha | null =>
  (!may || !chup ? may : chup.id === may.id ? { ...chup, ...may, ht: may.ht } : con ? { ...chup, con } : chup);
/** Khung của việc `g`: khung vừa mở bước này, không thì khung máy chủ chọn (`khungChinh`). Việc chung nhiều lô (máy chủ chọn khung khác): đọc lại đúng khung đang mở. */
export const useKhungCua = (g: Pick<KhoiGv, 'khungChinh'> | null | undefined): TuyenCha | null => {
  const chup = useContext(KhungNguon)?.cha ?? null, may = g?.khungChinh ?? null;
  const lai = useApi<{ subtasks: any[] }>(chup && may && chup.id !== may.id ? `/mgmt-tasks/${chup.id}` : null, [chup?.id, may?.id]).data;
  return ghepKhung(chup, may, lai ? conCuaViec(lai.subtasks) : null);
};
export function TuyenViecChinh({ cha, dang, chau }: { cha: TuyenCha; dang?: (b: BuocTuyen) => boolean;
  /** PR-47 ①: panel việc con — việc con của CHÍNH việc đó (việc cháu) thụt dưới bước của nó (bấm "+ Việc con" thấy ngay bước mới).
   *  N283: cả bước của khung không phải việc tay (Trao đổi với PH · Nhận thông tin · Bàn giao) — `loai`. */ chau?: { loai?: string; id: number; ds: readonly ViecConBuoc[] } }) {
  const { session } = useSession();
  const bao = useContext(KhungNguon)?.bao;
  if (!dang) bao?.(cha);   // panel khung (không bước đang xem) — ghi vào ref của nơi mở, không render lại
  const toi = session?.user?.fullName;
  const may = useApi<Tuyen>(cha.tuyen ? `/tuyen/${cha.tuyen.loai}/${cha.tuyen.khoa}` : null, [cha.tuyen?.loai, cha.tuyen?.khoa]);
  if (may.error) return null;
  const goc = cha.tuyen ? may.data
    : tuyenViecDon({ loai: cha.loai ?? 'van_hanh', id: cha.id, tieuDe: cha.ten, giaoBoi: cha.giaoBoi, giaoLuc: cha.giaoLuc, lam: cha.lam, han: cha.han, gio: cha.gio, xong: cha.xong, dung: cha.dung, xongLuc: cha.xongLuc, xongBoi: cha.xongBoi, ht: cha.ht, tenTao: cha.tenTao }, toi);
  /* Khung Chuyển lớp: việc của HV đã huỷ quyết định không vẽ trong Tuyến của HV còn chuyển, trừ khi đang mở chính việc đó. */
  const bo = new Set(goc?.conBo), con = cha.con.filter((x) => !bo.has(x.id) || !!dang?.({ viec: { loai: 'mgmt', id: x.id } } as BuocTuyen));
  const gop = goc ? gopViecCon(goc, { loai: cha.loai ?? 'van_hanh', id: cha.id }, con, toi) : null;
  return gop ? <KhoiTuyen tuyen={chau ? gopViecCon(gop, { loai: chau.loai ?? 'mgmt', id: chau.id, la: dang }, chau.ds, toi) : gop} dang={dang ?? (cha.tuyen ? undefined : (b) => b.khoa === 'lam')} /> : <Skeleton rows={3} />;
}

/** N296: danh sách vi phạm đã hiện ở Mô tả việc chính → bước "GV ghi n vi phạm" không vẽ lại lần hai. */
const khongLapViPham = (tuyen: Tuyen, g: Partial<Pick<KhoiGv, 'viPham' | 'viecChinh'>>): Tuyen => (g.viecChinh && g.viPham?.length
  ? { ...tuyen, buoc: tuyen.buoc.map((b) => (b.nhanNd === 'vi_pham' ? { ...b, noiDung: undefined, coNoiDung: false } : b)) } : tuyen);

/** Khối Tuyến của panel + việc con của `g` thành bước (thay `<KhoiTuyen>` ở panel có tuyến máy chủ). */
export function TuyenViec({ g, tuyen: goc, ...o }: { g: (Pick<KhoiGv, 'loai' | 'id' | 'viecCon'> & Partial<Pick<KhoiGv, 'viPham' | 'viecChinh'>>) | null | undefined; tuyen: Tuyen | null | undefined } & Omit<Parameters<typeof KhoiTuyen>[0], 'tuyen'>) {
  const { session } = useSession();
  const moViec = useContext(MoViecBuoc);
  const tuyen = goc && g ? khongLapViPham(goc, g) : goc;
  /* N222 (N87): bước sau của tuyến vi phạm (Đã thực hiện · Trả lại · Trao đổi với PH) → "‹ Quay lại việc chính" về bước đầu Xác nhận xử lý (bước còn việc = đợt đang mở;
     PR-20b (N242): đợt đã khép (khoá tuyến = lần) → mở khung Xử lý đã xong của lần đó, không còn "chỉ chữ").
     N282: theo `viec` máy chủ — người không xem được lần xử lý (BPXL giữ phần Meeting) không có nút, không mở ra "Không có quyền". */
  const xl = tuyen?.loai === 'vi_pham' && g && g.loai !== 'xu_ly' ? tuyen.buoc.find((b) => b.khoa === 'xu_ly') ?? null : null;
  const em = tuyen?.em ?? null;
  return <>
    <BaoCha d={xl && em ? { nhan: `${t('Xử lý vi phạm')} · ${em.ten}`, onClick: (xl.viec ? moViec?.(xl.viec, em) : null) ?? null, khoa: `yt_xu_ly:${em.id}` } : null} />
    {/* RC07 (PR-20b): bước của CHÍNH việc đang mở không là link (không mở lại chính nó) — mặc định theo `g`, nơi gọi truyền `dang` riêng thì theo nơi gọi. */}
    <KhoiTuyen tuyen={tuyen && g ? gopViecCon(tuyen, g, g.viecCon ?? [], session?.user?.fullName) : tuyen} {...o} dang={o.dang ?? (g ? laBuocCua(g) : undefined)} />
  </>;
}

/** N212: bước Tuyến của chính việc `g` (Bàn giao: id = lớp nguồn · Bàn giao môn: bước theo lớp × môn · Trao đổi với PH gộp: `cung` · còn lại cùng loại × id). */
export const laBuocCua = (g: { loai: string; id: number }, mon?: string | null) => (b: BuocTuyen) => !!b.viec && b.viec.loai === g.loai
  && (g.loai === 'ban_giao_mon' ? !!mon && !!b.viec.mon?.split(',').includes(mon) : b.viec.id === g.id || !!b.viec.cung?.includes(g.id));

/** Loại việc mà tuyến do máy chủ dựng (panel vẽ qua `TuyenViec`) — không bao giờ thay bằng `tuyenViecDon`. */
const LOAI_TUYEN_MAY: ReadonlySet<string> = new Set(['xu_ly', 'da_thuc_hien', 'bao_ph', 'tra_lai', 'phoi_hop', 'meeting']);

/** Tuyến của việc không có tuyến máy chủ dựng riêng: khung việc chính · tuyến đi cùng khối · "Tạo việc · Thực hiện" tự dựng. */
export function TuyenCuaViec({ g, mon }: { g: KhoiGv; mon?: string | null }) {
  const { session } = useSession();
  const toi = session?.user?.fullName;
  /* N212: việc con của một việc chính (khung Chuyển lớp / Đổi GV…) → Tuyến của VIỆC CHÍNH, bước của việc này nhấn — không tuyến riêng "Tạo việc · Thực hiện". */
  const khung = useKhungCua(g);
  /* N251 ④ (chủ SP 16/12, thay N216 / N219 A4): Thi thật / Bước tiếp CÓ Tuyến như mọi việc (Tạo việc · Thực hiện + việc con). */
  /* K6-06 (PR-16): loại có tuyến MÁY CHỦ (Xử lý · Đã thực hiện · Trao đổi với PH · Trả lại · Phối hợp · Meeting) mà lúc này máy chủ không trả tuyến (chưa sinh việc / đã xong
     đợt) → không dựng chuỗi giả "Tạo việc ✓ · Thực hiện ✓ — Xong 2/2" thay cho tuyến thật. */
  const khongTuyen = !g.tuyen && LOAI_TUYEN_MAY.has(g.loai) && !g.viecCon?.length;
  const tuyen = khung || khongTuyen ? null : gopViecCon(g.tuyen ? khongLapViPham(g.tuyen, g) : tuyenViecDon({ loai: g.loai, id: g.id, tieuDe: g.tieuDe, giaoBoi: g.giaoBoi?.ten ?? null, giaoLuc: g.giaoLuc,
    lam: g.phuTrach.map((x) => x.ten).filter(Boolean).join(', ') || null, han: g.han, gio: g.gio, xong: !!g.hoanThanh?.xong || !g.mo }, toi), g, g.viecCon ?? [], toi);
  return khung ? <TuyenViecChinh cha={khung} dang={laBuocCua(g, mon)} chau={{ loai: g.loai, id: g.id, ds: g.viecCon ?? [] }} /> : tuyen && <KhoiTuyen tuyen={tuyen} dang={g.tuyen ? laBuocCua(g, mon) : (b) => b.khoa === 'lam'} />;
}

/**
 * VIỆC CON (N59; N137 bản sửa): không khối "Việc con" riêng — việc con là bước trong Tuyến (`TuyenViec`); thêm = chữ-nút "+ Việc con" phía dưới (sau Tuyến, trước Nhật ký) + mục ⋯ đầu panel, form tại chỗ.
 * `coTuyen`: panel đã vẽ Tuyến máy chủ (qua `TuyenViec`) → ở đây chỉ form. Không → Tuyến của khối (`g.tuyen`, vd Tình hình: TVV hỏi ✓ · GVCN trả lời) hoặc tự dựng (`tuyenViecDon`) + việc con.
 * Tạo = `POST /mgmt-tasks` (`chaLoai`, `chaId`); quyền `quanViecCon` của máy chủ (LOI-4). Tick / sửa hạn việc con: ở panel việc con (bấm tên bước).
 */
export function MucViecCon({ g, onDoi, chaLoai, gan, coTuyen, mon, uuTien }: { g: KhoiGv; onDoi: () => void; /** PR SOS-chính: việc chính SOS gắn `chaLoai` 'sos' (khối dựng lại mang loai 'phoi_hop'). */ chaLoai?: string;
  /** Đợt 3 · Việc 9: gắn việc con khác loại × id (dòng nhắc theo khoá). */ gan?: GanCon; coTuyen?: boolean;
  /** N212: môn của việc Bàn giao môn (bước Tuyến khoá theo lớp × môn). */ mon?: string | null;
  /** PR-47 (b): id người có bước trong tuyến — ô Người phụ trách đưa lên đầu. */ uuTien?: readonly number[] }) {
  const [them, setThem] = useState(false);
  const taoDuoc = !!g.quanViecCon;   // N283: mọi trạng thái — quyền do máy chủ tính
  /* Đợt 3 · Việc 11 (#3228): không còn "Thêm việc con" ở ⋯ — nút "+ Việc con" ngay khối này (K4). */
  const { homNay } = useNgayNghiepVu();
  return (
    <>
      {!coTuyen && <TuyenCuaViec g={g} mon={mon} />}
      {taoDuoc && (them
        ? <ThemViecCon branchId={g.branchId} gan={gan ?? { chaLoai: chaLoai ?? g.loai, chaId: g.id }} hanDau={giaTriDauGiaoViec({ branchId: null, parent: { due: g.han } }, homNay).due} gioDau={g.gio ?? null} uuTien={uuTien} onHuy={() => setThem(false)}
          onXong={() => { setThem(false); invalidate('/my-work'); onDoi(); }} onTaiLai={() => { invalidate('/my-work'); onDoi(); }} />
        : <button type="button" className="btn btn-sm min-h-[44px] w-fit sm:min-h-[32px]" onClick={() => setThem(true)}>{t('+ Việc con')}</button>)}   {/* chủ SP 03/12: NÚT có viền, hàng riêng dưới Tuyến; giữ cả mục ⋯ */}
    </>
  );
}

/**
 * "+ Việc con" TẠI CHỖ — MỘT form cho mọi loại việc (PR-47 (d), K4 · K6: không panel đè, một tên "Người phụ trách"). Việc chính Vận hành gửi `parentTaskId`
 * (máy chủ bắt Người phụ trách + Hạn, L-VT4 — form báo trước khi gửi); loại khác `chaLoai` + `chaId`. Người theo dõi thêm ở panel việc con sau khi tạo.
 * PR-47 (e): "Đã thêm việc con · Hoàn tác" — xoá việc vừa tạo (người tạo xoá được khi chưa có cập nhật).
 */
export type GanCon = { chaLoai: string; chaId: number } | { parentTaskId: number } | { chaLoai: 'khoa'; chaKhoa: { loai: string; khoa: string } };
export function ThemViecCon({ branchId, gan, hanDau = '', gioDau = null, nguoiDau = null, uuTien, onHuy, onXong, onTaiLai }: { branchId: number | null; gan: GanCon; hanDau?: string; /** N326: giờ hạn việc chính. */ gioDau?: string | null;
  /** N273 c16: người nhận việc chính — mặc định của việc con (đổi được; để trống thì máy chủ cũng lấy theo việc chính). */ nguoiDau?: NguoiChon | null; uuTien?: readonly number[];
  onHuy: () => void; onXong: () => void; /** sau Hoàn tác: đọc lại panel. */ onTaiLai: () => void }) {
  const { session } = useSession();
  const toast = useToast();
  const [ten, setTen] = useState('');
  const [nguoi, setNguoi] = useState<NguoiChon | null>(nguoiDau);
  const [han, setHan] = useState(hanDau);
  const [gio, setGio] = useState(hanDau ? gioDau : null);
  const [moTa, setMoTa] = useState('');
  /* N244: ảnh dán vào Mô tả việc con chưa tạo — tải lên ngay sau khi tạo. */
  const anh = useAnhO({ ownerType: 'task', ownerId: null, khoi: 'mo_ta', tenO: t('Mô tả việc con') });
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const khoa = useRef(moiKhoaGui('viec-con'));
  /* N267 (chủ SP 17/12): người nhận = mọi vai ở chi nhánh việc chính (TVV, BPXL… — cùng nguồn Giao việc tay, máy chủ `kiemNguoiVh`), không chỉ GV / Head. */
  const tim = useTimNguoi(branchId, null, uuTien);
  const id = useId();
  const coChu = !!(ten.trim() || moTa.trim() || anh.coAnh);
  useBaoDangSua(coChu);   // S8: còn chữ → Đóng panel / Việc tiếp hỏi "Bỏ chữ đang gõ?"
  const gui = async () => {
    if (!ten.trim() || busy) return;
    setBusy(true); setLoi(null);
    try {
      const uid = nguoi?.kieu === 'toi' ? session?.user?.id ?? null : nguoi?.kieu === 'tai_khoan' ? nguoi.id : null;
      const viec = await api.post<{ id: number }>('/mgmt-tasks', { title: ten.trim(), ...gan, assigneeUserId: uid, due: han || null, gio: han ? gio : null, note: moTa.trim() || null, idempotencyKey: khoa.current });
      const conLoi = await anh.taiLen(viec.id);
      invalidate('/mgmt-tasks');
      if (conLoi) toast.push('error', t('Đã thêm việc con; {n} ảnh chưa tải được — mở việc, dán lại ảnh.', { n: conLoi }));
      else {
        const key = `viec-con-${viec.id}`;
        toast.hoanTac(t('Đã thêm việc con'), async () => {
          try { await api.del(`/mgmt-tasks/${viec.id}?hoanTac=1`); invalidate('/mgmt-tasks'); onTaiLai(); toast.push('ok', t('Đã hoàn tác'), { key }); }
          catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); }
        }, { key });
      }
      onXong();
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  return (
    <div className="grid gap-2 rounded-lg border p-3" style={{ borderColor: 'var(--line-strong)', background: 'var(--surface-2)' }} role="group" aria-label={t('Thêm việc con')}
      onKeyDown={(e) => { if (e.key === 'Escape' && !busy && !coChu) { e.preventDefault(); onHuy(); } }}>
      <label htmlFor={id} className="text-[13px] font-semibold">{t('Tên việc con')}</label>
      <input id={id} name="ten-viec-con" className="field w-full" autoFocus maxLength={200} autoComplete="off" value={ten} readOnly={busy} onChange={(e) => setTen(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void gui(); } }} />
      {/* N137: nội dung việc lưu thẳng thành Mô tả việc con (tasks.note) — một nguồn với khối Mô tả của panel. */}
      <span className="text-[13px] font-semibold" aria-hidden>{t('Mô tả việc con')}</span>
      <OSoan anh={{ o: anh, coTheGo: () => true }} thap toiDa={TRAN_CHU_DAI} ariaLabel={t('Mô tả việc con')} value={moTa} onChange={setMoTa} readOnly={busy} placeholder={t('Cần làm gì, lưu ý gì (tuỳ chọn)')} />
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_232px]">
        <ChonNguoi nhom="nhan_vien" tim={tim} value={nguoi} onChange={setNguoi} choNgoai={false} ariaLabel={t('Người phụ trách')} placeholder={t('Người phụ trách')} />
        <ONgay kieu="ngay" value={han} onChange={setHan} gio={gio} onGio={setGio} ariaLabel={t('Hạn')} />
      </div>
      {loi && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loi}</p>}
      <span className="flex gap-2">
        <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-[32px]" disabled={busy || !ten.trim()} onClick={() => void gui()}>{busy ? t('Đang lưu…') : t('Thêm việc con')}</button>
        <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" disabled={busy} onClick={onHuy}>{t('Huỷ')}</button>
      </span>
    </div>
  );
}
