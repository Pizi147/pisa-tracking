import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, invalidate, onInvalidate } from '../../lib/api.ts';
import { BocThanPanel, NutTiep } from '../../ui/KhungPanel.tsx';
import { DsLichSu, LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { KhuonThan } from './KhuonThan.tsx';
import { KhoiGiaoViec, OTenMay, dongLichSuGiao, useGiaoViec, useHn, type KhoiGv, type LoaiKhung } from './KhoiGiaoViec.tsx';
import { MucViecCon, TuyenCuaViec, TuyenViec, laBuocCua, type GanCon } from './MucViecCon.tsx';
import { KhoiCasePa, cungLoaiPa } from './KhoiCasePa.tsx';
import type { BuocTuyen, Tuyen } from '../yThuc/kieu.ts';
import { BuocVuaChay, useBuocMoi } from '../yThuc/KhoiTuyen.tsx';
import { HangVuaSinh } from './HangVuaSinh.tsx';
import type { MucVuaSinh } from './khoVuaSinh.ts';
import { lucVn } from './gioVn.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { KhoiPtHan } from '../../ui/KhoiPtHan.tsx';
import { DiemLuot } from '../../ui/ChuDinhDang.tsx';
import { Skeleton } from '../../ui/ui.tsx';
import { ngayTheoGioVN, tenMonNgan, tenViecCase, type DeadlineKind, type ViecSinh } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { useSession } from '../../lib/session.tsx';

import { BinhLuanViec } from './BinhLuanViec.tsx';
import { useKhoiKhoa, type NguonKhoa } from './theoDoiViec.tsx';
/**
 * LPB-3 (N73 ⑤, mockup v28 L6a–L6d): KHUNG VIỆC CHUNG trên panel SẴN CÓ của việc TVV (Chốt ngày thi · Bước tiếp · KQ thi thật), Bàn giao (lớp · môn · đổi GV) và
 * việc Head (Chốt lộ trình · Xét lại · Xếp lịch MT). Dòng Công việc mang `khungViec` (máy chủ LPB-1) → `BocThan` → `KhungPanel` bọc thân panel chính:
 * khối Phụ trách · Hạn · Theo dõi trên cùng, thân panel giữ nguyên, rồi Việc con + Lịch sử giao. N189: hồ sơ lớp (dải Bàn giao) bọc cùng khung; phiếu chỉ đọc thì không.
 * Bàn giao môn chưa có dòng (`id` null) → `POST /giao-viec/ban_giao_mon/mo` một lần khi mở (máy chủ kiểm quyền; lỗi → không vẽ khối, thân panel vẫn dùng được).
 */
/** Khe cuối khung: phần cuối riêng của panel (link Lịch sử của panel) nằm SAU Việc con (mockup L6a: Việc con → Lịch sử). */
const KheCuoi = createContext<((n: ReactNode) => void) | null>(null);
/** Trong khung: đưa `children` xuống khe cuối; ngoài khung (hồ sơ HV / lớp): vẽ tại chỗ như cũ. */
export function CuoiThan({ children }: { children: ReactNode }) {
  const veCuoi = useContext(KheCuoi);
  useEffect(() => { if (veCuoi === null) return undefined; veCuoi(children); return () => veCuoi(null); });
  return veCuoi ? null : <>{children}</>;
}

/** PR-89: khe ô Hạn của khối chỉ xem — panel tự vẽ ô Hạn (sửa được, hạn đang hiện) thay chip từ dòng Công việc. Ngoài khung: không vẽ. */
const KheHan = createContext<((n: ReactNode) => void) | null>(null);
export function OHanKhoi({ children }: { children: ReactNode }) {
  const ve = useContext(KheHan);
  useEffect(() => { ve?.(children); return () => ve?.(null); });
  return null;
}

export type KhungCuaViec = { loai: LoaiKhung; id: number | null; lopId?: number | null; mon?: string | null; /** N637: khung mở nhiều HV một lúc, tên khung không phải tên của việc này. */ nhieu?: boolean };
/** PR-38c (N251, chủ SP 16/12 chỉ xem): việc chưa có bản ghi giao việc — Phụ trách · Hạn (· Theo dõi) chỉ xem từ dòng Công việc, + Bình luận / Nhật ký khi có. */
export type ChiXem = { pt: ReactNode; ptId?: number | null; han: string | null; gio?: string | null; loaiHan: DeadlineKind; bl?: { loai: string; id: number } | null; theoDoi?: ReactNode; nhatKy?: ReactNode;
  /** Đợt 71g: Tuyến của việc đã xong không còn khung riêng. */ tuyen?: ReactNode;
  /** Đợt 3 · Việc 8 (N294 ③): dòng nhắc — khuôn đủ theo khoá (`KhungKhoa`): Theo dõi · Mô tả · Nhật ký · việc con; Phụ trách · Hạn vẫn từ dòng. */ khoa?: NguonKhoa | null };

/** N153 ③: `onXoa` — việc vừa xoá: đóng panel (danh sách Công việc tải lại khi đóng, T8). */
/** `dau`: hàng đầu thân panel, trên khối Phụ trách (XM-2: hàng Hoàn thành của việc đã xong) — có cả khi việc không có khung chung. */
/** `xem`: việc không có khung giao (`k` null) — khung chỉ xem cùng bố cục (`KhungChiXem`). */
/** Đợt 8 · Việc 2: `tin` = dòng "Đã giao cho …" (trên `dau`, không tính là hàng Hoàn thành); `khoa` = người cũ chỉ xem — ô / nút của thân panel tắt. */
export function BocThan({ k, xem = null, onXoa, dau = null, tin = null, khoa = false, cuoi = null, children }: { k: KhungCuaViec | null; xem?: ChiXem | null; onXoa?: () => void; dau?: ReactNode; tin?: ReactNode; khoa?: boolean; /** 41c: cuối thân, dưới cả Việc con · Bình luận · Nhật ký ("Việc khác với HV này") — có ở mọi khung. */ cuoi?: ReactNode; children: ReactNode }) {
  const boc = useMemo(() => {
    const d = tin || dau ? <>{tin}{dau}</> : null;
    /* ponytail: <fieldset disabled> chỉ tắt ô / nút trong thân (không tắt nút đưa ra chân panel qua portal) — máy chủ vẫn 403 khi ghi. */
    const giu = (than: ReactNode) => (khoa ? <fieldset disabled className="contents">{than}</fieldset> : than);
    return k ? (than: ReactNode) => <>{d}<KhungViecChung k={k} onXoa={onXoa}>{giu(than)}</KhungViecChung>{cuoi}</>
      : xem?.khoa ? (than: ReactNode) => <>{d}<KhungKhoa x={xem} n={xem.khoa!}>{giu(than)}</KhungKhoa>{cuoi}</>
      : xem ? (than: ReactNode) => <>{d}<KhungChiXem x={xem}>{giu(than)}</KhungChiXem>{cuoi}</>
      : d || khoa || cuoi ? (than: ReactNode) => <>{d}{giu(than)}{cuoi}</> : null;
  }, [k, xem, onXoa, dau, tin, khoa, cuoi]);
  return <CoKhoiHan.Provider value={!!(k || xem)}><CoHangXong.Provider value={!!dau}><BocThanPanel.Provider value={boc}>{children}</BocThanPanel.Provider></CoHangXong.Provider></CoKhoiHan.Provider>;
}
/** PR-38c: panel được bọc khung có khối Phụ trách · Hạn → không lặp chip hạn ở dòng phụ tiêu đề. */
const CoKhoiHan = createContext(false);
export const useTrongKhung = () => useContext(CoKhoiHan);
/** N251 (một dòng trạng thái): khung đã vẽ hàng "Hoàn thành" (việc mở từ Đã hoàn thành) — panel bỏ dòng ngày · người của riêng nó. */
export const CoHangXong = createContext(false);

/**
 * XM-2 (mockup v34 `.ht-tin`, v35 D): panel mở từ Đã hoàn thành — "Hoàn thành dd/mm · người lúc xong" + "Phụ trách nay {người}" khi việc nay người khác giữ.
 * Mở lại / Hoàn tác giữ ở chỗ cũ trong từng panel (Bàn giao "Mở lại", Sau thi "Hoàn tác", Kết quả PA "Sửa") — không vẽ nút trùng.
 */
export function HangHoanThanh({ xong, nguoi, nay }: { /** null = việc không có ngày xong (dòng nhắc đã hết) → "Xong". */ xong: string | null; nguoi?: string | null; nay?: string | null }) {
  const ngayHan = useNgayHan();
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 border-b pb-2.5 pt-3 text-[14px]" style={{ borderColor: 'var(--line)' }}>
      <span className="inline-flex items-center gap-2"><span className="text-[12px] font-semibold text-[color:var(--text-faint)]">{t('Hoàn thành')}</span>
        <b className="font-semibold tabular-nums">{xong ? ngayHan(xong) : t('Xong')}</b>{nguoi && <span className="text-[color:var(--text-dim)]">· {nguoi}</span>}</span>
      {nay && <span className="inline-flex items-center gap-2"><span className="text-[12px] font-semibold text-[color:var(--text-faint)]">{t('Phụ trách nay')}</span><b className="font-semibold">{nay}</b></span>}
    </div>
  );
}

/**
 * PR-21 (K6-03, log 24h: 7 cặp POST `/mo`, lần hai chạy SAU khi lần đầu đã tạo dòng): id khung của lớp × môn nhớ trong phiên — POST một lần, khung gắn lại
 * (danh sách tải lại, panel + dải hồ sơ lớp) dùng lại. Id dòng không đổi (`ON CONFLICT(lop_id, mon)`); lỗi thì quên để lần mở sau thử lại; đổi tài khoản / vô hiệu cả `/classes` (xoá lớp kết thúc gỡ dòng) thì quên.
 */
const daMo = new Map<string, Promise<{ id: number }>>();
onInvalidate((prefix) => { if (prefix === null || prefix === '/classes') daMo.clear(); });
function moBanGiaoMon(lopId: number, mon: string): Promise<{ id: number }> {
  const khoa = `${lopId}|${mon}`;
  let p = daMo.get(khoa);
  if (!p) {
    p = api.post<{ id: number }>('/giao-viec/ban_giao_mon/mo', { lopId, mon });
    daMo.set(khoa, p);
    p.catch(() => { if (daMo.get(khoa) === p) daMo.delete(khoa); });
  }
  return p;
}

function KhungViecChung({ k, onXoa, children }: { k: KhungCuaViec; onXoa?: () => void; children: ReactNode }) {
  const [idMo, setIdMo] = useState<number | null>(null);
  const [cuoi, setCuoi] = useState<ReactNode>(null);
  const canMo = k.id === null && k.loai === 'ban_giao_mon' && !!k.lopId && !!k.mon;
  useEffect(() => {
    if (!canMo) return;
    let huy = false;
    moBanGiaoMon(k.lopId!, k.mon!).then((r) => { if (!huy) setIdMo(r.id); }).catch(() => undefined);
    return () => { huy = true; };
  }, [canMo, k.lopId, k.mon]);
  const gv = useGiaoViec(k.loai, k.id ?? idMo);
  const g = gv.g;
  if (!g) return <KheCuoi.Provider value={null}>{children}</KheCuoi.Provider>;
  return <div className="pt-4"><ThanViec gv={gv} mon={k.mon} khongTen={k.nhieu} onDaDoi={() => invalidate('/my-work')} onXoa={onXoa} cuoi={cuoi}
    rieng={<KheCuoi.Provider value={setCuoi}>{children}</KheCuoi.Provider>} /></div>;
}

/** Lần Hoàn thành đang có hiệu lực: người · giờ bấm của phần Meeting, không có → lần Hoàn thành cuối trong lịch sử việc (tự xong theo việc con thì không có người). */
const lanXongCuoi = (g: KhoiGv): { luc: string; nguoi: string | null } | null => (g.meeting?.xongLuc ? { luc: g.meeting.xongLuc, nguoi: g.meeting.xongBoi }
  : g.lichSu.filter((l) => l.truong === 'xong' || l.truong === 'tu_xong_con').reduce<{ luc: string; nguoi: string | null } | null>((a, l) => (!a || l.luc > a.luc ? { luc: l.luc, nguoi: l.nguoi } : a), null));

/**
 * PR-C (N293): thân MỌI panel việc có bản ghi giao — lấy các ô chung (Tuyến · + Việc con · Bình luận · Nhật ký · Case) từ dữ liệu máy chủ rồi đưa vào khuôn;
 * panel chỉ truyền phần làm riêng (`rieng`). `tuyen`: tuyến máy chủ của panel (không truyền → tuyến đi cùng khối / tự dựng).
 */
export function ThanViec({ gv, hangMoi, tuyen, khongTuyen, khongTen = khongTuyen, chon, mon, chaLoai, dang, nhatKy, onDoi, bl, gan, ...o }: {
  /** Đợt 3 · Việc 8: Bình luận theo khoá sẵn có của việc (dòng nhắc: `khai_bac` · lớp…) — null = không Bình luận; không truyền = theo loại × id khối. */ bl?: { loai: string; id: number } | null;
  /** Đợt 3 · Việc 9: việc con gắn khác loại × id khối (dòng nhắc: theo khoá). */ gan?: GanCon;
  gv: { g: KhoiGv | null | undefined; reload: () => void; dat: (g: KhoiGv) => void }; tuyen?: Tuyen | null; /** Khung nhiều HV, dòng nhắc của lớp: không có Case, Tuyến chung. */ khongTuyen?: boolean;
  /** N637: tên ở đầu khung không phải tên của việc này (khung nhiều HV, dòng nhắc, "SOS · HV") — chữ thường, không bấm sửa. */ khongTen?: boolean;
  /** Đợt 42e: Hoàn tác, câu kèm của lần lưu vừa làm bước mới chạy (Mở tuyến, Đổi bước) → vào hàng việc vừa sinh. */ hangMoi?: Omit<MucVuaSinh, 'ds'> | null;
  /** N434: việc chính SOS chưa mở tuyến — khối chọn bước đứng ngay sau Mô tả (trên Case), thay khối Tuyến. */ chon?: ReactNode;
  mon?: string | null; /** Việc chính SOS (`gv.g` mượn loại `phoi_hop`, id = lượt). */ chaLoai?: string; /** Bước của chính việc này khi không khớp theo loại × id. */ dang?: (b: BuocTuyen) => boolean;
  /** Dòng Nhật ký riêng của panel gộp cùng lịch sử giao. */ nhatKy?: DongNk[]; /** Đổi việc con → panel đọc lại phần của nó. */ onDoi?: () => void;
} & Omit<Parameters<typeof KhoiGiaoViec>[0], 'g' | 'dat' | 'reload' | 'tuyen' | 'viecCon' | 'binhLuan' | 'nhatKy' | 'casePa'>) {
  const g = gv.g, t1 = khongTuyen ? null : tuyen ?? g?.tuyen ?? null, moi = useBuocMoi(t1, hangMoi), toiId = useSession().session?.user?.id;
  /* Đợt 71g (K3-L14): việc đã xong từ TRƯỚC khi mở mà dòng mở không mang ngày · người (mở từ tuyến, chuông, hồ sơ) → lấy từ khối việc. Vừa bấm Hoàn thành thì không chèn hàng dưới tay. */
  const coHangXong = useContext(CoHangXong), xongSan = useRef<boolean | null>(null);
  if (g && xongSan.current === null) xongSan.current = !!g.hoanThanh?.xong;
  const lanXong = xongSan.current && !coHangXong && g?.hoanThanh?.xong ? lanXongCuoi(g) : null;
  if (!g) return null;
  const doi = () => { gv.reload(); onDoi?.(); };
  const cases = khongTuyen ? null : tuyen?.cha?.cases ?? g.tuyen?.cha?.cases ?? null;
  const xoa = khongTuyen ? undefined : (tuyen?.cha ?? g.tuyen?.cha)?.caseXoa;
  const laToi = dang ?? (chaLoai ? () => false : laBuocCua(g, mon));
  /* Đợt 42e: bước vừa chạy do người xem vừa làm ở khung này (GVCN trả lời xong, mở tuyến SOS, xác nhận một bước…) → ở lại khung, hàng đầu ghi đã giao ai, Tuyến tô các bước đó. */
  const sinh = (t1?.buoc ?? []).filter((b) => moi.has(b.khoa) && !laToi(b)).map((b): ViecSinh => ({ loai: b.viec!.loai, id: b.viec!.id, ten: b.ten.replace(/ · Phối hợp SOS.*$/, ''), nguoi: b.nguoi, laToi: b.laToi, han: b.han, gio: b.gio, xem: b.viec!.xem, em: t1!.em }));
  /* 43c: Kỹ năng vừa mở cùng tuyến SOS = việc của người giữ Case (`tenViecCase`); Case có PA đang chạy thì không ai có việc mới. */
  for (const c of cases ?? []) { const viec = hangMoi?.kyNang?.includes(c.id) && tenViecCase(c.trangThai, cungLoaiPa(c.cacPa)); if (viec) sinh.push({ loai: 'case', id: c.id, ten: `${viec} · ${tenMonNgan(c.ct, c.kyNang)}`, nguoi: c.nguoiGiu ?? null, laToi: c.nguoiGiuId != null && c.nguoiGiuId === toiId, han: c.viecTiep?.han ?? null, em: t1?.em ?? null }); }
  return <BuocVuaChay.Provider value={moi}><DiemLuot.Provider value={(tuyen ?? g.tuyen)?.buoc.find((b) => b.khoa === 'len_sos')?.them?.diem ?? null}>
    {!khongTen && chaLoai !== 'sos' && (g.coTheSuaTen || g.tenRieng) && <OTenMay g={g} dat={gv.dat} reload={gv.reload} />}
    {lanXong && <div className="-mt-4 pb-4"><HangHoanThanh xong={ngayTheoGioVN(lanXong.luc)} nguoi={lanXong.nguoi} /></div>}
    {(sinh.length > 0 || hangMoi) && <HangVuaSinh m={{ ...hangMoi, ds: sinh }} />}<KhoiGiaoViec {...o} {...(chon && { sauMoTa: chon })} g={g} dat={gv.dat} reload={doi}
    casePa={chaLoai !== 'sos' && !!(cases?.length || xoa?.length) && <KhoiCasePa cases={cases ?? []} xoa={xoa} nhanLuot={null} gapSan />}
    tuyen={chon ? null : khongTuyen ? !!g.viecCon?.length && <TuyenCuaViec g={g} mon={mon} /> : tuyen ? <TuyenViec g={g} tuyen={tuyen} anCha anDaiBo={!!o.sauDau} dang={laToi} /> : <TuyenCuaViec g={g} mon={mon} />}
    viecCon={<MucViecCon g={g} onDoi={doi} chaLoai={chaLoai} gan={gan} coTuyen uuTien={tuyen?.nguoiIds} />}
    binhLuan={bl === undefined ? <BinhLuanViec loai={chaLoai ?? g.loai} id={g.id} /> : bl && <BinhLuanViec loai={bl.loai} id={bl.id} />}
    nhatKy={<NhatKyViec g={g} them={nhatKy} />} /></DiemLuot.Provider></BuocVuaChay.Provider>;
}

/**
 * CHÂN CHUNG (N293): Đóng trái · "Việc tiếp ›" phải (chỉ khi mở từ danh sách). `xem` = người chỉ xem → "Chỉ xem · {người} làm". `luong` = nút của việc có luồng riêng, đứng bên phải.
 */
export function chanViec({ onDong, onTiep, xem, luong, trai }: { onDong: () => void; onTiep?: (() => void) | null; xem?: string | null; luong?: ReactNode; trai?: ReactNode }) {
  return { huy: { onClick: onDong }, trai: xem ? <span className="text-dim">{xem}</span> : trai,
    chinh: luong || onTiep ? <>{luong}{onTiep && <NutTiep onClick={onTiep} chinh={!luong} />}</> : undefined };
}

/** PR-38c: cùng ba tầng của `KhungViecChung` — khối đầu chỉ xem · thân panel · Bình luận / Nhật ký / phần cuối riêng. */
function KhungChiXem({ x, children }: { x: ChiXem; children: ReactNode }) {
  const [cuoi, setCuoi] = useState<ReactNode>(null);
  const [oHan, setOHan] = useState<ReactNode>(null);
  return <div className="pt-4"><KhuonThan dau={<KhoiPtHan pt={x.pt} ptId={x.ptId} han={x.han} gio={x.gio} loaiHan={x.loaiHan} theoDoi={x.theoDoi} oHan={oHan} />}
    rieng={<KheHan.Provider value={setOHan}><KheCuoi.Provider value={setCuoi}>{children}</KheCuoi.Provider></KheHan.Provider>}
    tuyen={x.tuyen} binhLuan={x.bl && <BinhLuanViec loai={x.bl.loai} id={x.bl.id} />} nhatKy={x.nhatKy} cuoi={cuoi} /></div>;
}

/**
 * Đợt 3 · Việc 8: khuôn đủ của dòng nhắc — `ThanViec` (cùng khuôn mọi việc) với khối theo khoá; thân panel sẵn có ở ô `rieng` (khe Hạn / khe cuối như khung chỉ xem).
 * Lỗi → khung chỉ xem (thân panel vẫn dùng được). Không Tuyến khi chưa có việc con (không chuỗi giả "Tạo việc · Thực hiện").
 */
function KhungKhoa({ x, n, children }: { x: ChiXem; n: NguonKhoa; children: ReactNode }) {
  const { gv, thaoTac, loi, xong } = useKhoiKhoa(n);
  const [cuoi, setCuoi] = useState<ReactNode>(null);
  const [oHan, setOHan] = useState<ReactNode>(null);
  /* Đợt 7 · Việc 4: Theo dõi BC đợt — Bình luận theo id dòng `viec_khoa`; khuôn chưa có dòng → một POST lấy id (tạo dòng) khi mở. */
  const bc = n.loai === 'bc_ph_dot';
  const [idBc, setIdBc] = useState<number | null>(null);
  const idDong = gv.g?.id || idBc;
  useEffect(() => {
    if (bc && gv.g && !gv.g.id && !idBc) void api.post<{ id: number }>(`/giao-viec-khoa/bc_ph_dot/id?khoa=${encodeURIComponent(n.khoa)}`).then((r) => setIdBc(r.id), () => {});
  }, [bc, gv.g?.id, idBc, n.khoa]);   // eslint-disable-line react-hooks/exhaustive-deps
  const bl = bc ? (idDong ? { loai: 'bc_ph_dot', id: idDong } : null) : x.bl ?? null;
  /* Thân panel gắn MỘT lần (không đổi khung khi khối về — không tải thân hai lần): chờ khối; lỗi → khung chỉ xem. */
  if (loi) return <KhungChiXem x={x}>{children}</KhungChiXem>;
  if (!gv.g) return <div className="pt-4"><Skeleton rows={4} /></div>;
  /* Việc 9: mở từ việc con khi dòng nhắc đã hết → một dòng trạng thái "Hoàn thành · Xong" (K8), khuôn vẫn đủ. */
  return <>{xong && <HangHoanThanh xong={null} />}<div className="pt-4"><ThanViec gv={gv} thaoTac={thaoTac} khongTuyen bl={bl} oHan={oHan} cuoi={cuoi} onDaDoi={() => invalidate('/my-work')}
    gan={{ chaLoai: 'khoa', chaKhoa: { loai: n.loai, khoa: n.khoa } }}
    rieng={<KheHan.Provider value={setOHan}><KheCuoi.Provider value={setCuoi}>{children}</KheCuoi.Provider></KheHan.Provider>} /></div></>;
}

/** Một dòng Nhật ký của việc (lịch sử giao · lần báo PH…). */
export type DongNk = { luc: string; nguoi: string | null; tieu: ReactNode; phu?: (string | null | undefined)[] };
export function NhatKyViec({ g, them }: { /** null = chỉ có dòng riêng của panel. */ g: KhoiGv | null; them?: DongNk[] }) {
  const hn = useHn();
  const ds: DongNk[] = [...(them ?? []), ...dongLichSuGiao(g, hn)].sort((a, b) => b.luc.localeCompare(a.luc));
  return (
    <LichSuGap menu muc so={ds.length || null} tieuDe={t('Nhật ký')} phu={t('Người giao · Theo dõi · Lịch sử')}>
      <DsLichSu dong={ds.map((l, i) => ({ key: i, gio: lucVn(l.luc), ai: l.nguoi, viec: l.tieu, phu: l.phu }))} />
    </LichSuGap>
  );
}
