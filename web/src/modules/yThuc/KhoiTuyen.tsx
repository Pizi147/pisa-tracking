import { MuiTenMo } from '../../ui/HangNhom.tsx';
import { createContext, Fragment, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DauMuc } from '../../ui/DauMuc.tsx';
import { DauQuaHan, GioHan } from '../../ui/Nhan.tsx';
import { O_TRONG, ENTRY_SKILLS, type EntrySkill, TEN_KHONG_NANG, bacDu, chuBiHuy, fmtBand, ngayGioHop, mucHan, tenBuocHien, tenMon } from '@shared/domain/index.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { tenGon } from '@shared/domain/congViecNhe.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';

import type { BuocTuyen, CaseLuot, TrangThaiBuoc, Tuyen } from './kieu.ts';
import { HtViecNay, MoViecBuoc } from './moViecBuoc.ts';
import { useHoanThanhBuoc } from '../congViec/hoanThanhBuoc.tsx';
import { buocDangChay, buocMoi, mocBuoc, moDuocBuoc } from './viecCuaBuoc.ts';
import { KhoiViecChinh } from './KhoiViecChinh.tsx';
import { MoCaseTaiCho, chuTtCase, cungLoaiPa } from '../congViec/KhoiCasePa.tsx';
import { api, invalidate, luGhiCuoi } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { DaiChoBo } from './DaiChoBo.tsx';
import { ChuDich } from '../../ui/ChuDich.tsx';
export type { Tuyen } from './kieu.ts';
export { MoViecBuoc } from './moViecBuoc.ts';
/** Đợt 63c: tên người dài hơn 20 chữ thì rút (N352), để tên bước không xuống dòng; rê chuột thấy đủ. */
const tenVua = (ten: string | null | undefined) => (ten && ten.length > 20 && tenGon(ten) !== ten ? <span title={ten}>{tenGon(ten)}</span> : ten);
/** Đợt 42e (N494): bước vừa bắt đầu chạy do thao tác của người xem ở khung này, tô nền ở khối Tuyến. */
export const BuocVuaChay = createContext<ReadonlySet<string>>(new Set());
/** So với trước thao tác (`mocBuoc`), trên Tuyến khung đang có (0 request). Tuyến khác (khoá đổi) hoặc lần lưu mới (`lan`: Mở tuyến, Đổi bước) thì tính lại từ đầu. */
export function useBuocMoi(tuyen: Tuyen | null | undefined, lan?: object | null): ReadonlySet<string> {
  const goc = useRef<{ k: string; truoc: readonly string[]; t: Tuyen; /** Lúc mở. */ mo: number; /** Lúc `t` về. */ luc: number; lan?: object | null } | null>(null);
  if (tuyen) {
    const k = `${tuyen.loai}:${tuyen.khoa}`, g = goc.current, nay = Date.now(), ghi = luGhiCuoi();
    if (g?.k !== k) goc.current = { k, truoc: buocDangChay(tuyen.buoc), t: tuyen, mo: nay, luc: nay, lan };
    else {
      if (lan && lan !== g.lan) { g.lan = lan; g.truoc = buocDangChay(g.t.buoc); }
      if (tuyen !== g.t) { g.truoc = mocBuoc(g.truoc, g.t.buoc, tuyen.buoc, ghi > g.mo, ghi > g.luc); g.t = tuyen; g.luc = nay; }
    }
  }
  return useMemo(() => new Set(tuyen && goc.current ? buocMoi(goc.current.truoc, tuyen.buoc) : []), [tuyen, lan]);
}

/** N284 ①: Tuyến SOS báo số bước đang hiện → dòng "SOS · {HV}" trong danh sách cùng số ngay, 0 request (danh sách chỉ tải lại khi đóng panel — T8). */
export const BaoSoBuoc = createContext<((khoaDong: string, xong: number, tong: number) => void) | null>(null);
/** Số bước chưa xong của tuyến — cùng cách đếm "Xong a/b" (không bước máy, không bước con của dải cùng lúc). */
export const soBuocConMo = (t: Pick<Tuyen, 'buoc'>) => t.buoc.filter((b) => b.khoa !== 'len_sos' && !b.khongDem && !(b.cha && b.cungLuc) && b.trangThai !== 'xong' && b.trangThai !== 'bo').length;

/** Tên đọc màn của trạng thái — đọc TRƯỚC tên bước (dấu khác hình, không chỉ màu). */
const DOC: Record<TrangThaiBuoc, string> = { xong: t('Xong'), dang: t('Đang làm'), cho: t('Chưa tới lượt'), bo: t('Đã bỏ'), tam_dung: t('Tạm dừng') };
export const LOP: Record<TrangThaiBuoc, string> = { xong: 'xong', dang: 'dang', cho: 'cho', bo: 'bo', tam_dung: 'tam' };
/**
 * CHUỖI CHẤM (TUYEN-2, mockup v27 `.cc`): một chấm một bước, cùng hình / màu với dấu của khối Tuyến (xong · đang · chưa tới lượt · bỏ · tạm dừng) — bảng nhiều em.
 * `role="img"` + nhãn "2 xong, 1 đang ở, 3 chưa tới lượt" (không chỉ màu).
 */
export function ChuoiCham({ chuoi }: { chuoi: readonly TrangThaiBuoc[] }) {
  const dem = (k: TrangThaiBuoc) => chuoi.filter((x) => x === k).length;
  const nhan = [[dem('xong'), t('xong')], [dem('dang'), t('đang ở')], [dem('tam_dung'), t('tạm dừng')], [dem('cho'), t('chưa tới lượt')], [dem('bo'), t('đã bỏ')]]
    .filter(([n]) => n).map(([n, c]) => `${n} ${c}`).join(', ');
  return <span className="cc" role="img" aria-label={nhan}>{chuoi.map((x, i) => <i key={i} className={{ xong: 'x', dang: 'd', cho: 'c', tam_dung: 't', bo: 'b' }[x]} />)}</span>;
}
/** S11 (mockup v35 c1, L14): trường riêng theo loại bước (máy chủ `them`) — Điểm · Thiếu (Máy báo SOS) · Lịch họp (+ lần dời gần nhất; bước ghi kết quả họp chỉ giờ họp, như mockup). */
const truongThem = ({ them: x, khoa }: BuocTuyen, ngay: (s: string) => string): [string, string | null][] => [
  [t('Điểm'), x?.diem ? [t('Overall {x}', { x: fmtBand(x.diem.overall) }), x.diem.kyVong != null ? t('kỳ vọng MT{mt} {x}', { mt: x.diem.mt, x: fmtBand(x.diem.kyVong) }) : null,
    x.diem.target != null ? t('Target {x}', { x: fmtBand(x.diem.target) }) : null, x.diem.tam ? t('tạm') : null].filter(Boolean).join(' · ') : null],
  [t('Thiếu'), x?.thieu?.length ? x.thieu.map((k) => `${k.kn} −${fmtBand(k.x)}`).join(' · ') : null],
  [t('Bị huỷ'), x?.huy?.length ? chuBiHuy(x.huy) : null],
  [t('Lịch meeting'), x?.lichHop ? [ngayGioHop(x.lichHop.ngayGio), x.lichHop.doi && !khoa.endsWith(':ket_qua') ? t('đổi {luc} từ {tu}', { luc: ngay(x.lichHop.doi.luc), tu: x.lichHop.doi.tu ? ngayGioHop(x.lichHop.doi.tu) : O_TRONG }) : null].filter(Boolean).join(' · ') : null],
];

/** L14 (mockup c1): nhãn nội dung theo loại bước (máy chủ `nhanNd`) — Kết quả họp / PH, Ghi chú (cùng tên "Ghi chú GVCN" của panel), Lý do từ chối / thu hồi… */
const NHAN_ND: Record<NonNullable<BuocTuyen['nhanNd']>, string> = {
  ket_qua: t('Kết quả'), ghi_chu: t('Ghi chú'), ly_do: t('Lý do'), tra_loi: t('Trả lời'), vi_pham: t('Vi phạm'),
};

export function Dau({ tt }: { tt: TrangThaiBuoc }) {
  return (
    <span className="tb-dau" aria-hidden>
      {tt === 'xong' && <svg viewBox="0 0 12 12"><path d="M2.5 6.2l2.3 2.3 4.7-4.9" /></svg>}
      {tt === 'bo' && <svg viewBox="0 0 12 12"><path d="M3.5 3.5l5 5M8.5 3.5l-5 5" /></svg>}
      {tt === 'tam_dung' && <svg viewBox="0 0 12 12"><path d="M4.5 3.5v5M7.5 3.5v5" /></svg>}
    </span>
  );
}

/** Bước của việc đang mở dùng nút Hoàn thành đầu khung, trừ bước gộp nhiều HV và dòng cũ "Chưa liên hệ được" (`:l…`): chỉ để xem, như `coO` ở máy chủ. */
export const laNutDauKhung = (b: BuocTuyen): boolean => (b.viec?.cung?.length ?? 0) < 2 && !/:l\d+$/.test(b.khoa);
/** Đợt 74 (N574): ô tròn bấm được — rê vào hiện ✓ mờ; đã xong bấm lại = mở lại. */
function DauBam({ tt, xong, id, ten, dang, mo, onBam }: { tt: TrangThaiBuoc; xong: boolean; id: string; ten: string; dang: boolean; mo?: boolean; onBam: () => void }) {
  return (
    <button type="button" id={id} className="tb-dau bam" aria-label={xong ? t('Mở lại {ten}', { ten }) : t('Hoàn thành {ten}', { ten })} title={xong ? t('Mở lại') : t('Hoàn thành')}
      aria-expanded={mo} aria-disabled={dang || undefined} onClick={() => { if (!dang) onBam(); }}>
      {tt === 'tam_dung' && <svg className="goc" viewBox="0 0 12 12" aria-hidden><path d="M4.5 3.5v5M7.5 3.5v5" /></svg>}
      <svg className={xong ? undefined : 've'} viewBox="0 0 12 12" aria-hidden><path d="M2.5 6.2l2.3 2.3 4.7-4.9" /></svg>
    </button>
  );
}

/**
 * KHỐI TUYẾN (TUYEN-1, N72 ②–④; mockup `thiet-ke/v27/tuyen-cong-viec.html` T0, ghi chú mục 1) — một kiểu mọi nơi: nhãn "Tuyến · {tên}" + "Xong a/b" (chủ SP 27/11: bỏ "· đang n"),
 * một dòng một bước (dấu · tên · chi tiết · người · ngày / hạn · ˅). Dữ liệu dựng ở máy chủ (`dungTuyen`) — web không suy người / bước.
 * Bấm dòng có nội dung → mở ngay dưới dòng (không đổi panel). Không quyền xem nội dung → không ˅ (title "Không xem được nội dung").
 * Bước chưa tới lượt (○) chỉ xám ở đây — không thành việc / số / chuông (N72 ③). Bước đã xong luôn hiện đủ, đúng thứ tự (N528).
 */
type PropTuyen = { className?: string;
  /** Bước mở sẵn nội dung — chỉ hồ sơ HV; panel việc không mở sẵn bước nào (N296). */ moSan?: (b: BuocTuyen) => boolean;
  /** Nội dung panel tự vẽ cho một bước (vd Trao đổi với PH: danh sách vi phạm có "Trả lại" ở bước "GV ghi n vi phạm") — thay chữ máy chủ khi mở; null = như thường. */
  thanRieng?: (b: BuocTuyen) => ReactNode | null;
  /**
   * RC06 (PR-28, mockup v41 — mọi tuyến): bước của CHÍNH việc đang mở (cả việc chính, việc đã xong) = "Việc này": chip chữ + vạch trái + nền + dấu vòng-trong-vòng
   * + aria-current, tên không là link. Bước cha và bước con cùng khớp (Bàn giao) → chỉ bước cha.
   */ dang?: (b: BuocTuyen) => boolean;
  /** Đợt 42a: Case đang mở (panel Case) — dòng của nó là "Việc này". */ caseDang?: number;
  /** Đợt 74: thẻ Chờ duyệt — ô tròn chỉ để xem. */ chiXem?: boolean;
  /** Đợt 87: khối chứa đã có tiêu đề "Tuyến". */ anTen?: boolean;
  /** Đợt 41b: panel đã vẽ dòng "Chờ Head duyệt bỏ" của lượt ở đầu (`DaiChoBoLuot`) — không lặp. */ anDaiBo?: boolean;
  /** N434: lượt chưa mở tuyến — các bước `thay` thành các dòng ô tích (`dong`), đầu khối ghi `tien` thay "Xong a/b" (`KhoiChonBuoc`, Đợt 42a: `KhoiDoiBuoc`). */ chon?: { thay: (b: BuocTuyen) => boolean; dong: ReactNode; tien: ReactNode } };
export function KhoiTuyen({ tuyen, anCha, ...o }: PropTuyen & { tuyen: Tuyen | null | undefined; /** CV-2: panel đã có khối "Mô tả việc chính" (việc con của SOS) — không lặp việc chính đầu Tuyến. */ anCha?: boolean }) {
  /* Dựng lại khi đổi tuyến (tải xong sau khối việc) — mở sẵn tính đúng lúc có dữ liệu. */
  if (!tuyen?.buoc.length) return null;
  const than = <ThanTuyen key={`${tuyen.loai}:${tuyen.khoa}`} tuyen={tuyen} {...o} />;
  /* N91: tuyến Phối hợp SOS — việc chính "SOS · {HV}" (mô tả · hạn · trạng thái) đầu khối, mọi việc con thấy chung. Đợt 42a: Case của lượt là dòng trong tuyến ở mọi nơi. */
  return tuyen.cha && !anCha ? <div className="flex flex-col gap-2"><KhoiViecChinh cha={tuyen.cha} conMo={soBuocConMo(tuyen)} />{than}</div> : than;
}
/** Thẻ của dải `DaiChoBoLuot`: có thì bước, kỹ năng chờ bỏ chỉ ghi lý do (N627). */
const theChoBo = (t: Tuyen) => t.buoc.find((x) => x.them?.choBo)?.them?.choBo ?? t.kyNangBo?.find((x) => x.trangThai === 'cho');
export const coChoBo = (t: Tuyen): boolean => t.buoc.some((x) => x.them?.choBo) || !!t.kyNangBo?.some((x) => x.trangThai === 'cho');
/**
 * Đợt 41b: một thẻ cho mọi bước và kỹ năng GVCN xin bỏ lúc mở tuyến — một dòng, một nút Rút lại. Đợt 42a: `onSua` (panel việc chính) → thêm "Sửa" mở Đổi bước, và gộp cả bước xin bỏ sau đó
 * (mỗi bước một thẻ riêng: rút ở "Sửa" hoặc ở panel bước đó).
 */
export function DaiChoBoLuot({ tuyen, onSua }: { tuyen: Tuyen; onSua?: () => void }) {
  const b = tuyen.buoc.filter((x) => x.them?.choBo), k = (tuyen.kyNangBo ?? []).filter((x) => x.trangThai === 'cho'), the = theChoBo(tuyen);
  const sau = onSua ? (tuyen.doiBuoc ?? []).filter((x) => x.trangThai === 'cho' && !b.some((y) => y.khoa === `x${x.id}`)) : [];
  if (!the?.yc && !sau.length) return null;
  return <DaiChoBo yc={sau.length ? null : the!.yc} han={[the?.han, ...sau.map((x) => x.han)].filter((x) => x != null).sort()[0] ?? null} xin={the?.xin ?? null} nhan={t('Chờ Head duyệt bỏ')} onSua={onSua}
    lyDo={[...b.map((x) => dich(bacDu(x.ten))), ...sau.map((x) => dich(x.ten)), ...k.map((x) => x.ten)].join(', ')} />;
}
/** Đợt 42a (khung v75 màn 5): đầu tuyến SOS — "Phối hợp x/n", hết bước thì "Phối hợp xong". Chỉ đếm bước, không đếm Case (cùng số với dòng Công việc). */
const tienSos = (x: Tuyen): ReactNode => (!x.tong ? (coChoBo(x) ? t('Chờ Head duyệt') : null) : x.xong >= x.tong ? t('Phối hợp xong') : <>{t('Phối hợp')} <b>{x.xong}/{x.tong}</b></>);
function ThanTuyen({ tuyen, className, moSan, thanRieng, dang, chon, anDaiBo, anTen, caseDang, chiXem }: PropTuyen & { tuyen: Tuyen }) {
  const { homNay, gioNay } = useNgayNghiepVu();
  const hn = homNay ?? '';
  const ngay = useNgayHan();   // S8 (N176 ②): ngày Tuyến dd/mm/yy trong Công việc, trang khác dd/mm/yyyy
  const moViec = useContext(MoViecBuoc);
  const baoSo = useContext(BaoSoBuoc), vuaChay = useContext(BuocVuaChay);
  useEffect(() => { if (tuyen.loai === 'phoi_hop') baoSo?.(`sos_cha:${tuyen.khoa}`, tuyen.xong, tuyen.tong); }, [baoSo, tuyen.loai, tuyen.khoa, tuyen.xong, tuyen.tong]);
  const htNay = useContext(HtViecNay), htb = useHoanThanhBuoc(tuyen.em?.id || null);
  const [mo, setMo] = useState<ReadonlySet<string>>(() => new Set(moSan ? tuyen.buoc.filter((b) => b.coNoiDung && moSan(b)).map((b) => b.khoa) : []));
  const khop = new Set(dang ? tuyen.buoc.filter(dang).map((b) => b.khoa) : []);
  const nay = (b: BuocTuyen) => khop.has(b.khoa) && !(b.cha && khop.has(b.cha));
  const coDai = !chon && !!theChoBo(tuyen)?.yc;   // dải ở đầu khối này, hoặc ở đầu panel (`anDaiBo`)
  /* v41 (câu 4): bước con của một bước trong dải cùng lúc (GVCN bàn giao → bàn giao chung + từng môn) chỉ bung khi việc đang mở thuộc nhánh đó; panel khác thấy bước cha "x/y việc con xong". */
  const moNhanh = new Set(tuyen.buoc.filter((b) => khop.has(b.khoa)).map((b) => b.cha ?? b.khoa));
  const ds = tuyen.buoc.filter((b) => !(b.cha && b.cungLuc) || moNhanh.has(b.cha)), chen = chon ? ds.find(chon.thay)?.khoa : undefined;
  /* PR-47 ①: việc cháu (việc con của một việc con) thụt thêm một bậc dưới bước việc con. */
  const laCon = new Set(ds.filter((b) => b.cha).map((b) => b.khoa));
  /* N283: việc con dưới một bước cùng lúc vẫn nằm trong dải đó (không tách thành "Cùng lúc" thứ hai) và thụt dưới đúng bước. */
  const buocDai = new Set(ds.filter((b) => b.cungLuc).map((b) => b.khoa));
  const trongDai = (b: BuocTuyen | undefined) => !!b && (b.cungLuc || (!!b.cha && buocDai.has(b.cha)));
  const doi = (k: string) => setMo((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  const dong: ReactNode[] = [];
  /* TUYEN-3 (mockup v27 T9): dòng "Lần trước…" đầu khối (tuyến Vi phạm) — cùng kiểu dòng nhãn nhóm. */
  if (tuyen.lanTruoc) dong.push(<li key="lan-truoc" className="nhom"><span>{dich(tuyen.lanTruoc)}</span></li>);
  const cases = tuyen.cha?.cases ?? [], kyNangBo = tuyen.kyNangBo ?? [];
  const laSos = tuyen.loai === 'phoi_hop' && ds.some((b) => b.khoa === 'len_sos'), dauPh = laSos ? ds.find((b) => b.khoa !== 'len_sos' && !b.khongDem && b.viec)?.khoa ?? ds.find((b) => b.them?.choBo)?.khoa : undefined;
  const trongTieuDe = new Set(tuyen.tieuDe.split(' · '));
  ds.forEach((b, i) => {
    if (chon?.thay(b)) { if (b.khoa === chen) dong.push(<Fragment key={b.khoa}>{chon.dong}</Fragment>); return; }
    /* Song song (`cungLuc`): dòng nhãn "Cùng lúc · n bước" trước dải bước cùng lúc, các bước đó thụt như bước con. */
    /* Đợt 41b (khung v75 màn 5): tuyến SOS chia hai nhóm Phối hợp · Kỹ năng cần PA, thay nhãn "Cùng lúc". */
    if (laSos && !chon && b.khoa === dauPh) dong.push(<li key="nhom-ph" className="nhom"><span>{t('Phối hợp')}</span></li>);
    if (!laSos && b.cungLuc && !trongDai(ds[i - 1])) {
      let n = 0, nCha = 0; while (trongDai(ds[i + n])) { if (!ds[i + n].cha) nCha++; n++; }   // bước con trong dải (Bàn giao · Chuyển lớp) không tính vào "n bước"
      /* TUYEN-3 (mockup v27 T9): các bước cùng lúc CHỜ bước người xem đang giữ → "Sau khi bạn duyệt · cùng lúc" (Head duyệt) / "Sau bước của bạn · cùng lúc". */
      const truoc = ds[i - 1];
      const sauToi = !!truoc?.laToi && truoc.trangThai === 'dang' && ds.slice(i, i + n).every((x) => x.trangThai === 'cho');
      dong.push(<li key={`nhom-${b.khoa}`} className="nhom"><span>{sauToi ? (truoc!.khoa === 'duyet' ? t('Sau khi bạn duyệt · cùng lúc') : t('Sau bước của bạn · cùng lúc')) : t('Cùng lúc · {n} bước', { n: nCha })}</span></li>);
    }
    const con = !!b.cha || b.cungLuc || (laSos && !!b.viec);
    const rieng = thanRieng?.(b) ?? null;
    /* L18 + L14 (chủ SP 07/12, PTA soi #2804): bấm ˅ chỉ ra điều dòng CHƯA ghi — trường ngắn "nhãn | giá trị": nội dung ("Vi phạm" ở bước GV ghi), câu điều kiện của bước ○
       ("Tới lượt · sau khi Head duyệt"), hạn của bước tạm dừng (dòng ghi lý do dừng). Không lặp người / ngày / hạn của dòng; không còn gì → không ˅ (thay CV-2 "mọi bước bung được"). */
    const truong = ([
      ...truongThem(b, ngay),
      [b.nhanNd ? NHAN_ND[b.nhanNd] : t('Nội dung'), b.noiDung ? <ChuDich chu={b.noiDung} nguon={{ bang: 'tuyen_buoc', id: 0, cot: 'noi_dung', tuyen: `${tuyen.loai}:${tuyen.khoa}`, buoc: b.khoa }} /> : null],
      [t('Tới lượt'), b.trangThai === 'cho' && b.chiTiet ? dich(b.chiTiet) : null],
      [t('Hạn'), b.trangThai === 'tam_dung' && b.chiTiet && b.han ? ngay(b.han) : null],
    ] as [string, ReactNode][]).filter(([, v]) => v);
    const coNd = !b.khongQuyen && (truong.length > 0 || !!rieng);
    const moNd = coNd && mo.has(b.khoa);
    /* S11 (mockup v35 c1): bước đã xong không người (máy chủ: null = máy tự làm — "Máy báo SOS", tự xong) → "Máy". */
    const tenNguoi = b.nguoi ? dichDu(b.nguoi) : b.trangThai === 'xong' ? t('Hệ thống') : null;
    const nguoi = b.laToi ? <span className="ban">{t('Bạn')}</span> : tenVua(tenNguoi);
    /* Ngày: đã làm → ngày · đang / tạm dừng → ngày hạn tô theo hạn (chủ SP 16/12: bỏ chữ "hạn", chỉ còn cho trình đọc màn) · chưa tới lượt → trống. */
    const cho = b.trangThai === 'cho';
    const muc = b.han && (b.trangThai === 'dang') && hn ? mucHan(b.han, hn, b.gio, gioNay) : 'xa';
    /* L14 (chủ SP 07/12): bước ○ không ghi câu điều kiện ("sau khi Head duyệt") trên dòng — câu đó nằm trong phần bấm ˅ (L18). */
    const ngayVe = b.them?.choBo ? null : b.trangThai === 'tam_dung' ? (b.chiTiet ?? (b.han ? ngay(b.han) : null))
      : b.han && !b.ngay ? <>{muc === 'qua' && <DauQuaHan />}<span className="sr-only">{t('hạn')} </span>{ngay(b.han)}<GioHan gio={b.gio} /></>
        : b.ngay ? ngay(b.ngay) : null;
    /* CV-2 (mockup v30): tên bước ngắn, phần sau " · " của tên máy chủ thành cột chữ phụ ("Trao đổi gia đình") khi bước chưa có chi tiết. */
    /* KC-3 (N126 ③): nhãn bậc ngắn ở bước Tuyến — "Report 1" → "RP1" (`bacNgan`, cùng hàm dòng Công việc). */
    const tenB = bacDu(b.ten);
    const [tenChinh, ...tenPhu] = tenB.split(' · ');
    /* L14 (chủ SP 07/12 ảnh 2, 3): cột giữa chỉ quyết định / kết quả mới ("đề xuất WL3", "Đã duyệt", "RP1") — bỏ phần tên lặp tên tuyến ("Phối hợp SOS · MT2"). */
    /* PTA soi #2719: "· HV" / "· HV / PH" là người dự trong TÊN bước Meeting CX (sos.ts) — giữ tên đủ, không đẩy sang cột giữa (L14 vẫn bỏ câu điều kiện). */
    const tenDu = tenPhu.length > 0 && tenBuocHien(tenB) === tenB;
    const chiTietGoc = cho || b.trangThai === 'tam_dung' ? null : (b.chiTiet ? bacDu(b.chiTiet) : null) ?? ((tenDu ? [] : tenPhu).filter((x) => !trongTieuDe.has(x)).join(' · ') || null);
    /* Đợt 12 mục 31: chữ máy chủ dựng (luôn Việt) chỉ dịch lúc vẽ — phần so khớp phía trên giữ chữ gốc. */
    const choBo = b.them?.choBo;   // N434: dải ngay dưới dòng ghi hạn duyệt + lý do → cột ngày trống
    const chiTiet = choBo ? (coDai ? null : t('Chờ Head duyệt bỏ')) : chiTietGoc && dich(chiTietGoc);
    const tenBan = dich(tenB);
    /* Đợt 74: bước của việc đang mở = nút Hoàn thành đầu khung; bước khác theo cờ máy chủ `ht`. */
    const cuaNay = nay(b) && laNutDauKhung(b) && (b.trangThai === 'dang' || b.trangThai === 'xong' || b.trangThai === 'tam_dung') ? htNay : null;
    const oBam = chiXem || chon || choBo ? null : cuaNay ? { ...cuaNay, onBam: cuaNay.bam, mo: undefined }
      : b.ht ? { xong: b.trangThai === 'xong', dang: htb.dangGui(b), onBam: () => htb.bam(b), mo: b.ht.kq && b.trangThai !== 'xong' ? htb.dangMo(b) : undefined } : null;
    const kq = oBam && !cuaNay ? htb.oKq(b, tenBan) : null;
    dong.push(
      /* Cả dòng bấm được nhờ lớp phủ `::after` của nút ˅ (`.tb-mo`) — không gắn click lên <li>. */
      <li key={b.khoa} className={`tb ${choBo ? 'bo' : LOP[b.trangThai]}${con ? ' con' : ''}${b.cha && (trongDai(b) || laCon.has(b.cha)) ? ' chau' : ''}${nay(b) ? ' nay' : vuaChay.has(b.khoa) ? ' moi' : ''}`} aria-current={nay(b) ? 'step' : undefined} title={b.khongQuyen ? t('Không xem được nội dung') : undefined}>
        {oBam ? <DauBam tt={b.trangThai} xong={oBam.xong} id={htb.idO(b)} ten={tenBan} dang={oBam.dang} mo={oBam.mo} onBam={oBam.onBam} /> : <Dau tt={choBo ? 'bo' : b.trangThai} />}
        <span className="tb-ten"><span className="sr-only">{DOC[b.trangThai]}: </span>{(() => { const f = b.viec && !khop.has(b.khoa) && moDuocBuoc(b) && moViec?.({ ...b.viec, han: b.han ?? null, gio: b.gio, ten: tenB, nguoi: b.nguoi }, tuyen.em ?? undefined);   /* rà 03/12: tên bước → tiêu đề dòng dựng (panel không vỡ khi thiếu `tieuDe`) */ const ten = dich(tenDu ? tenB : b.chiTiet ? [tenChinh, ...tenPhu.filter((x) => !trongTieuDe.has(x))].join(' · ') : tenChinh); return f
          ? <button type="button" className="tb-lk" onClick={f} aria-label={t('Mở việc {ten}', { ten: tenBan })}>{ten}</button> : ten; })()}{nay(b) && <span className="sr-only"> {t('Việc này')}</span>}</span>
        {/* PR nhỏ (mockup v41 a7, PTA rà PR-28): người TRƯỚC chi tiết ("0/3 việc con xong"). */}
        <span className="tb-ng">{nguoi}</span>
        <span className={`tb-ct${chiTietGoc === TEN_KHONG_NANG ? ' whitespace-nowrap' : ''}`} title={chiTiet ?? undefined}>{chiTiet}</span>
        <span className={`tb-ngay${muc === 'sap' ? ' gan' : muc === 'qua' ? ' qua' : ''}`}>{ngayVe}</span>
        {coNd
          ? <MuiTenMo nho mo={moNd} onMo={() => doi(b.khoa)} nhan={tenBan} doc={moNd ? t('Thu gọn {ten}', { ten: tenBan }) : t('Xem nội dung {ten}', { ten: tenBan })} cl="tb-mo" />
          : <span />}
        {/* 375 (khung ≤ 560 px): tầng hai — người · chi tiết. */}
        <span className="tb-phu2"><span className="tb-phu2-t">{[b.laToi ? t('Bạn') : tenNguoi, chiTiet].filter(Boolean).join(' · ')}</span>{ngayVe ? <span className={`tb-ngay2${muc === 'sap' ? ' gan' : muc === 'qua' ? ' qua' : ''}`}>{ngayVe}</span> : null}</span>
      </li>,
    );
    if (choBo) {
      dong.push(<li key={`cho-bo-${b.khoa}`} className="tb-ly"><span>{choBo.lyDo}</span></li>);
    }
    if (kq) dong.push(<li key={`kq-${b.khoa}`} className="nd tb-kq"><div className="nd-rieng">{kq}</div></li>);
    if (moNd) dong.push(<li key={`nd-${b.khoa}`} className="nd">{rieng ? <div className="nd-rieng">{rieng}</div>
      : <div className="nd-than">{truong.flatMap(([k, v]) => [<span key={k} className="k">{k}</span>, <div key={`${k}:v`}>{v}</div>])}</div>}</li>);
  });

  if (laSos && !chon && cases.length + kyNangBo.length) dong.push(<NhomKyNang key="ky-nang" cases={cases} bo={kyNangBo} dang={caseDang} coDai={coDai} />);

  return (
    <section className={`tn muc-pn ${className ?? ''}`} aria-label={t('Tuyến · {ten}', { ten: dich(tuyen.tieuDe) })}>
      <div className="tn-dau">
        {/* L14 (chủ SP 07/12): không lặp tên tuyến — panel / dòng / thẻ chứa khối đã ghi; tên vẫn đọc qua aria-label của khối. */}
        {!anTen && <DauMuc chu={t('Tuyến')} />}
        <span className="phai">
          <span className="tien">{chon ? chon.tien : laSos ? tienSos(tuyen) : <>{t('Xong')} <b>{tuyen.xong}/{tuyen.tong}</b></>}</span>
          <NutLuat label={t('Về tuyến')} phai>
            <p className="m-0">{t('Xong ✓ · đang làm ◉ · chưa tới lượt ○ · đã bỏ × · tạm dừng ⏸. Dòng tô nền = việc bạn đang mở.')}</p>
            <p className="m-0">{t('Bấm một bước đã xong để xem nội dung, nếu bạn được xem phần đó.')}</p>
          </NutLuat>
        </span>
      </div>
      {!anDaiBo && !chon && <DaiChoBoLuot tuyen={tuyen} />}
      <ul className={`tn-ds${laSos ? ' tn-sos' : ''}`}>{dong}</ul>
    </section>
  );
}

export const thuTuKn = (k: string) => ENTRY_SKILLS.indexOf(k as EntrySkill);
/** Một Case của tuyến SOS: kỹ năng (bấm mở Case tại chỗ) · người giữ · trạng thái · hạn việc tiếp. */
export function DongCase({ c, nay = false }: { c: CaseLuot; nay?: boolean }) {
  const { homNay, gioNay } = useNgayNghiepVu();
  const ngay = useNgayHan();
  const toi = useSession().session?.user?.id;
  const moCase = useContext(MoCaseTaiCho);
  const kn = tenMon(c.ct, c.kyNang), xong = c.trangThai === 'xong' || c.tiepMt != null, han = xong ? null : c.viecTiep?.han ?? null;
  const muc = han && homNay ? mucHan(han, homNay, null, gioNay) : 'xa', ng = c.nguoiGiuId != null && c.nguoiGiuId === toi ? t('Bạn') : c.nguoiGiu, ct = c.tiepMt != null ? t('Tiếp ở {mt}', { mt: `MT${c.tiepMt}` }) : chuTtCase(c.trangThai, cungLoaiPa(c.cacPa), c.choKq);
  const ngayVe = han && <>{muc === 'qua' && <DauQuaHan />}<span className="sr-only">{t('hạn')} </span>{ngay(han)}</>, mau = muc === 'sap' ? ' gan' : muc === 'qua' ? ' qua' : '';
  return <li className={`tb con ${xong ? 'xong' : 'dang'}${nay ? ' nay' : ''}`} aria-current={nay ? 'step' : undefined}><Dau tt={xong ? 'xong' : 'dang'} />
    <span className="tb-ten">{moCase && !nay ? <button type="button" className="tb-lk" onClick={() => moCase(c.id)} aria-label={t('Mở Case {kn} ›', { kn })}>{kn}</button> : kn}{nay && <span className="sr-only"> {t('Việc này')}</span>}</span>
    <span className="tb-ng">{ng === t('Bạn') ? <span className="ban">{ng}</span> : tenVua(ng)}</span><span className="tb-ct">{ct}</span><span className={`tb-ngay${mau}`}>{ngayVe}</span><span />
    <span className="tb-phu2"><span className="tb-phu2-t">{[ng, ct].filter(Boolean).join(' · ')}</span>{ngayVe && <span className={`tb-ngay2${mau}`}>{ngayVe}</span>}</span></li>;
}
/** Đợt 41b, 42a (khung v75 màn 5): nhóm "Kỹ năng cần PA" cuối tuyến SOS — mỗi Case một dòng (bấm tên mở Case tại chỗ; Case đã sang MT sau: xong, "Tiếp ở MT{n}"), rồi kỹ năng đã bỏ kèm lý do và Khôi phục. */
function NhomKyNang({ cases, bo, dang: caseDang, coDai }: { cases: CaseLuot[]; bo: NonNullable<Tuyen['kyNangBo']>; dang?: number; coDai: boolean }) {
  const chuBo = (k: (typeof bo)[number]) => (k.trangThai !== 'cho' ? t('Đã bỏ') : coDai ? null : t('Chờ Head duyệt bỏ'));
  const toast = useToast();
  const [dang, setDang] = useState<number | null>(null);
  const khoiPhuc = async (k: NonNullable<Tuyen['kyNangBo']>[number]) => {
    setDang(k.caseId);
    try {
      await api.post(`/phoi-hop-sos/${k.chonId}/ky-nang/${k.caseId}/khoi-phuc`);
      toast.push('ok', t('Đã khôi phục {ten}', { ten: k.ten }));
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally {
      setDang(null);
      invalidate('/tuyen'); invalidate('/my-work'); invalidate('/yeu-cau'); invalidate('/cases'); invalidate('/students');
    }
  };
  return <>
    <li className="nhom"><span>{t('Kỹ năng cần PA')}</span></li>
    {[...cases].sort((a, b) => thuTuKn(a.kyNang) - thuTuKn(b.kyNang)).map((c) => <DongCase key={c.id} c={c} nay={c.id === caseDang} />)}
    {bo.map((k) => <Fragment key={k.caseId}>
      <li className="tb con bo"><Dau tt="bo" /><span className="tb-ten">{k.ten}</span><span className="tb-ng" />
        <span className="tb-ct">{chuBo(k)}</span>
        <span className="tb-ngay">{k.khoiPhuc && <button type="button" className="link-nho" disabled={dang === k.caseId} aria-label={t('Khôi phục {ten}', { ten: k.ten })} onClick={() => void khoiPhuc(k)}>{t('Khôi phục')}</button>}</span><span />
        <span className="tb-phu2">{chuBo(k)}</span></li>
      {k.lyDo && <li className="tb-ly"><span>{k.lyDo}</span></li>}
    </Fragment>)}
  </>;
}
