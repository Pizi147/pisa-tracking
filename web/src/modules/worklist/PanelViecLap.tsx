import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { hoanTacXoa } from '../../lib/thungRac.ts';
import { fmtDate } from '../../lib/format.ts';
import { useToast } from '../../ui/Toast.tsx';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { AnhNguoi } from '../../ui/AnhNguoi.tsx';
import { BangChung } from '../../ui/BangChung.tsx';
import { IconMoRong } from '../../ui/BieuTuong.tsx';
import { ChuNhe } from '../../ui/ChuDinhDang.tsx';
import { HangAnh, useAnhO, type TepO } from '../../ui/HangAnh.tsx';
import { DsLichSu, LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { ChonNguoi, type NguoiTrongDs } from '../../ui/PeoplePicker.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { OChu } from '../congViec/KhoiGiaoViec.tsx';
import { GIO_HET_NGAY, TRAN_CHU_DAI, cacLan, hanCuaLan, hanTruocBatDau, ngay, ngayGioHop, ngayTheoGioVN, tenNoi, type HanLap, type LichLap, type NguoiChon } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { ChipHangMuc } from './NhomViec.tsx';
import { useTimNguoi } from './MgmtTasksPage.tsx';
import { KhoiDau, OLienQuan, ONutNguoi } from './PanelViecNhap.tsx';
import { ChuHanThat, HaiDongLap, IconLap, OHanLap, chuHan, chuLich, dungViecLap, hanGui, hanLoi, hanTu, lamMoiDs, lapTu, lichLoi, lichTu, thuNgayGio, type HanNhap, type LanToi, type LapNhap } from './LapLai.tsx';

/** Chi tiết `/viec-lap/:id` (máy chủ `chiTietKhung`). */
type NguoiKhung = { id: number; ten: string; nghi: boolean };
export type ViecKhung = { id: number; chinh: boolean; title: string; note: string | null; nguoi: NguoiKhung | null; tenNgoai: string | null; theoDoi: NguoiKhung[]; han: HanLap | null; khan: boolean;
  lop: { id: number; ma: string } | null; hv: { id: number; ten: string }[]; tep: TepO[] };
export type ChiTietKhung = { id: number; ban: number; lich: LichLap; lanToi: string | null; lanCuoi: string | null; dung: { luc: string; boi: string | null } | null; branchId: number | null; hangMuc: string | null;
  nhom: { id: number; ten: string } | null; cha: { id: number; ten: string } | null; giao: { id: number; ten: string }; canSua: boolean; viec: ViecKhung[];
  lichSu: { luc: string; nguoi: string | null; viec: string; tuDong: boolean; doi: { viec?: string; truong: string; cu: string | null; moi: string | null }[] }[] };

// ---------------------------------------------------------------- lưu từng ô

/** Một lần sửa: `khoa` = ô, `gui` = phần gửi máy chủ, `doc` = chữ của ô (nhiều mẩu thì so từng mẩu), `toi` = chữ mình vừa nhập, `hoan` = phần gửi khi Hoàn tác. */
type Sua = { khoa: string; gui: object; doc: (k: ChiTietKhung) => string[]; toi: string[]; hoan: (truoc: ChiTietKhung, sau: ChiTietKhung) => object | null; chu?: string; xong?: () => void };
type Loi = { s: Sua | null; chu: string; mang?: boolean; kia?: { ai: string | null; cua: string; toi: string } };
class XungDot extends ApiError { constructor(e: ApiError, public kia: NonNullable<Loi['kia']>) { super(e.status, e.message, e.details); } }

/**
 * Lưu tại ô: lần lượt từng lần sửa. Người khác vừa sửa ô KHÁC thì gửi lại trên bản mới, không hỏi; sửa đúng ô này thì giữ chữ mình, hiện chữ của họ cho chọn.
 * `go` = chữ đang gõ hoặc chưa lưu được, theo ô; lưu xong mới bỏ.
 */
function useKhung(id: number, viec: number | undefined) {
  const { data: k, error, reload, setData } = useApi<ChiTietKhung>(`/viec-lap/${id}${viec ? `?viec=${viec}` : ''}`, [id, viec]);
  const nay = useRef(k);
  useEffect(() => { nay.current = k; }, [k]);
  const dat = (moi: ChiTietKhung) => { nay.current = moi; setData(moi, true); };
  const [go, setGo] = useState<Record<string, unknown>>({});
  const [loi, setLoi] = useState<Record<string, Loi>>({});
  const [dau, setDau] = useState<{ khoa: string; dang?: boolean; chu?: string; hoan?: () => void } | null>(null);
  const bo = <T,>(m: Record<string, T>, khoa: string) => { const { [khoa]: _, ...con } = m; return con; };
  const datLoi = (khoa: string, l: Loi | null) => setLoi((m) => (l ? { ...m, [khoa]: l } : bo(m, khoa)));
  const datGo = (khoa: string, v: unknown) => setGo((m) => (v === undefined ? bo(m, khoa) : { ...m, [khoa]: v }));
  const hang = useRef<Promise<unknown>>(Promise.resolve());
  /** Ô đang chờ máy chủ trả: bản đã lưu sắp đổi, đừng so với nó để bỏ qua lần sửa kế. */
  const dangLuu = useRef<Record<string, number>>({});
  const gui = (s: Pick<Sua, 'gui' | 'doc' | 'toi'>): Promise<[ChiTietKhung, ChiTietKhung]> => {
    const lam = async (): Promise<[ChiTietKhung, ChiTietKhung]> => {
      for (let lan = 1; ; lan++) {
        const cu = nay.current!;
        try { const moi = await api.patch<ChiTietKhung>(`/viec-lap/${id}`, { ...s.gui, ban: cu.ban }); dat(moi); if (moi.ban !== cu.ban) lamMoiDs(); return [cu, moi]; } catch (e) {
          if (!(e instanceof ApiError) || e.status !== 409 || lan > 3) throw e;
          const moi = await api.get<ChiTietKhung>(`/viec-lap/${id}${viec ? `?viec=${viec}` : ''}`), [a, b] = [s.doc(cu), s.doc(moi)];
          dat(moi);
          const trung = b.flatMap((x, i) => (x !== a[i] && s.toi[i] !== a[i] && x !== s.toi[i] ? [i] : []));
          if (trung.length) throw new XungDot(e, { ai: moi.lichSu[0]?.nguoi ?? null, cua: trung.map((i) => b[i]).join(', ') || t('trống'), toi: trung.map((i) => s.toi[i]).join(', ') || t('trống') });
        }
      }
    };
    const p = hang.current.then(lam, lam);
    hang.current = p.catch(() => {});
    return p;
  };
  const luu = async (s: Sua, chuGo?: unknown) => {
    datLoi(s.khoa, null); setDau({ khoa: s.khoa, dang: true });
    dangLuu.current[s.khoa] = (dangLuu.current[s.khoa] ?? 0) + 1;
    try {
      const [truoc, sau] = await gui(s);
      setGo((m) => (m[s.khoa] === chuGo ? bo(m, s.khoa) : m));   // vừa gõ tiếp trong lúc lưu thì giữ chữ mới
      s.xong?.();
      const ve = s.hoan(truoc, sau);
      setDau(truoc.ban === sau.ban ? null : { khoa: s.khoa, chu: s.chu, hoan: ve ? () => void hoanTac({ gui: ve, doc: s.doc, toi: s.doc(truoc) }, s.khoa) : undefined });
    } catch (e: any) {
      setDau(null);
      datLoi(s.khoa, e instanceof XungDot ? { s, chu: '', kia: e.kia } : { s, chu: e instanceof ApiError && e.status && e.status < 500 ? e.message : t('Mất kết nối, chưa lưu.'), mang: !(e instanceof ApiError) || !e.status || e.status >= 500 });
    } finally { dangLuu.current[s.khoa] -= 1; }
  };
  const hoanTac = async (s: Pick<Sua, 'gui' | 'doc' | 'toi'>, khoa: string) => {
    setDau({ khoa, dang: true });
    try { await gui(s); setDau(null); } catch (e: any) { setDau(null); datLoi(khoa, { s: null, chu: e instanceof XungDot ? t('Người khác vừa sửa, chưa hoàn tác được.') : e?.message ?? t('Chưa hoàn tác được — thử lại.') }); }
  };
  /** Dòng báo ngay dưới ô. */
  const bao = (khoa: string, lop = 'kl-trong'): ReactNode => {
    const l = loi[khoa], chuGo = go[khoa];
    if (l) return <p className={`kl-dau kl-loi ${lop}`} role="alert">{l.kia ? <>
      <b>{t('{ai} vừa đổi thành {x}.', { ai: l.kia.ai ?? t('Người khác'), x: l.kia.cua })}</b>
      <button type="button" className="link" onClick={() => { datGo(khoa, undefined); datLoi(khoa, null); }}>{t('Dùng {x}', { x: l.kia.cua })}</button>
      <button type="button" className="link" onClick={() => void luu(l.s!, chuGo)}>{t('Giữ {x}', { x: l.kia.toi })}</button></>
      : <><b>{l.chu}</b>{l.mang && l.s && <button type="button" className="link" onClick={() => void luu(l.s!, chuGo)}>{t('Thử lại')}</button>}</>}</p>;
    if (dau?.khoa !== khoa) return null;
    return <p className={`kl-dau ${lop}`} role="status">{dau.dang ? t('Đang lưu…') : <><span className="font-semibold text-ok">✓ {dau.chu ?? t('Đã lưu')}</span>
      {dau.hoan && <button type="button" className="link" onClick={dau.hoan}>{t('Hoàn tác')}</button>}</>}</p>;
  };
  return { k, error, reload, dat, go, datGo, loi, datLoi, gui, luu, bao, dangLuu: (khoa: string) => !!dangLuu.current[khoa], conGo: Object.values(go).some((x) => x !== '') };
}

// ---------------------------------------------------------------- ô của một việc trong việc lặp

type OViec = 'title' | 'nguoi' | 'theoDoi' | 'han' | 'khan' | 'lienQuan';
const lqCua = (v: ViecKhung): NguoiTrongDs[] => [...(v.lop ? [{ id: -v.lop.id, ten: v.lop.ma }] : []), ...v.hv];
const GUI: Record<OViec, (v: ViecKhung) => object> = {
  title: (v) => ({ title: v.title }), nguoi: (v) => ({ assigneeUserId: v.nguoi?.id ?? null }), theoDoi: (v) => ({ theoDoiIds: v.theoDoi.map((x) => x.id) }), han: (v) => ({ han: v.han }), khan: (v) => ({ khan: v.khan }),
  lienQuan: (v) => ({ classId: v.lop?.id ?? null, studentIds: v.hv.map((x) => x.id) }),
};
const CHU: Record<OViec, (v: ViecKhung) => string> = {
  title: (v) => v.title, nguoi: (v) => v.nguoi?.ten ?? v.tenNgoai ?? '', theoDoi: (v) => v.theoDoi.map((x) => x.ten).sort().join(', '), han: (v) => (v.han ? chuHan(v.han) : ''), khan: (v) => (v.khan ? t('Khẩn cấp') : t('không khẩn')),
  lienQuan: (v) => lqCua(v).map((x) => x.ten).join(', '),
};
const TEN_DOI: Record<string, string> = { lich: t('Đổi lịch'), bat_dau: t('Đổi ngày bắt đầu'), gio: t('Đổi giờ xuất hiện'), hang_muc: t('Đổi hạng mục'), nhom: t('Đổi loại việc'), ten: t('Sửa tên'), mo_ta: t('Sửa mô tả'), han: t('Đổi hạn'), khan: t('Đổi Khẩn cấp'),
  phu_trach: t('Đổi người phụ trách'), theo_doi: t('Đổi người theo dõi'), lien_quan: t('Đổi Liên quan'), them_con: t('Thêm việc con'), bo_con: t('Bỏ việc con') };
const TEN_VIEC_LS: Record<string, string> = { tao: t('Tạo việc lặp'), dung: t('Tạm dừng'), tiep: t('Tiếp tục'), xoa: t('Xoá việc lặp'), khoi_phuc: t('Khôi phục') };
/** Chữ máy chủ ghi trong lịch sử ("tuan:1,3", "3:ngay:17:00") → chữ hiện. */
function chuDoi(truong: string, x: string | null): string | null {
  if (x === null) return null;
  if (truong === 'lich') { const [kieu, ds] = x.split(':'); return chuLich({ kieu: kieu as LichLap['kieu'], ngay: ds.split(',').map(Number) }); }
  if (truong === 'han') { const [so, dv, ...gio] = x.split(':'); return chuHan({ so: Number(so), dv: dv as HanLap['dv'], gio: gio.join(':') || null }); }
  if (truong === 'hang_muc') return tenNoi(x, null);
  return truong === 'bat_dau' ? ngay(x) : truong === 'khan' ? t('Khẩn cấp') : x;
}

// ---------------------------------------------------------------- form

/**
 * Form "Sửa việc lặp" (N640, mockup v83): việc GỐC của một việc lặp, không phải một việc để làm — không ô Hoàn thành, Tuyến, Bình luận. Mỗi ô lưu ngay, áp dụng từ lần tới; việc đã hiện giữ nguyên.
 * Mở từ mục Việc lặp, từ dòng Lặp lại trong việc (`quayLai`), và ngay sau khi giao. Người không có quyền sửa: chữ thường, không nút.
 */
export function PanelViecLap({ id, viec, onDong, quayLai }: { id: number; /** Việc đang mở, để máy chủ biết người xem đến từ việc nào. */ viec?: number; onDong: () => void; quayLai?: { nhan: string; onClick: () => void } }) {
  const o = useKhung(id, viec), { k } = o;
  const [con, setCon] = useState<number | null>(null);
  const c = k?.viec.find((x) => x.id === con && !x.chinh) ?? null;
  const lui = c ? { nhan: t('việc lặp'), onClick: () => setCon(null), giu: true, dayDu: true } : quayLai && { ...quayLai, giu: true, dayDu: true };
  const sua = !!k?.canSua, tenCon = c && (((o.go[`${c.id}.title`] as string | undefined) ?? c.title).trim() || '…');
  return (
    <KhungPanel tieuDe={c ? t('Việc con: {x}', { x: tenCon! }) : sua || !k ? t('Sửa việc lặp') : t('Việc lặp')} onDong={onDong} quayLai={lui}
      dau={c ? { tieu: sua ? <OTenKhung o={o} v={c} nhan={t('Tên việc con')} /> : c.title, dong2: [<span key="l">{t('Việc con của việc lặp')}</span>], duoiTen: undefined } : { dong2: [] }}
      chan={{ huy: { nhan: t('Đóng'), onClick: onDong }, daSua: o.conGo, tuLuu: true, trai: k && !sua ? <span className="text-dim">{t('Chỉ xem · {ten} giao', { ten: k.giao.ten })}</span> : undefined }}>
      {!k ? <div className="pt-3.5">{o.error ? <ErrorState message={o.error.message} hint={o.error.hint} status={o.error.status} onRetry={o.reload} /> : <Skeleton rows={6} />}</div>
        : sua ? <ThanSua key={c?.id ?? 0} o={o} k={k} c={c} moCon={setCon} veRa={quayLai?.onClick ?? onDong} /> : <ThanXem k={k} c={c} moCon={setCon} />}
    </KhungPanel>
  );
}
type OKhung = ReturnType<typeof useKhung>;

/** Các lần sắp tới: đang dừng thì tính như vừa bấm Tiếp tục. */
function useLanToi(k: ChiTietKhung) {
  const { homNay, gioNay } = useNgayNghiepVu(), boNgay = (x: string) => x.slice(0, 10);
  const ba = k.lanToi ? [k.lanToi, ...cacLan(k.lich, { tuNgay: boNgay(k.lanToi), boNgay: boNgay(k.lanToi) }, 2)] : cacLan(k.lich, { tuNgay: homNay, sau: `${homNay} ${gioNay}`, boNgay: k.lanCuoi && boNgay(k.lanCuoi) }, 3);
  const toi: LanToi = { lich: k.lich, lan: ba[0] ?? null, nhan: k.dung ? t('nếu tiếp tục') : k.lanCuoi ? t('lần tới') : t('lần đầu') };
  return { ba, toi, nhanBa: k.dung ? t('Nếu tiếp tục') : k.lanCuoi ? t('Ba lần tới') : t('Ba lần đầu') };
}

/** Dải đầu form: đang lặp / tạm dừng, lần tới, nút. */
function DaiLap({ k, onDung }: { k: ChiTietKhung; onDung?: (dung: boolean) => void }) {
  return (
    <div className={`kl-dai ${k.dung ? 'dung' : ''}`}>
      <span className="kl-tt"><IconLap dung={!!k.dung} />{k.dung ? t('Tạm dừng') : t('Đang lặp')}</span>
      <span className="kl-toi">{k.dung ? [t('từ {ngay}', { ngay: ngay(ngayTheoGioVN(k.dung.luc)) }), k.dung.boi ?? t('Hệ thống')].join(' · ')
        : <>{k.lanCuoi ? t('Lần tới') : t('Lần đầu')} <b className="tabular-nums">{k.lanToi ? thuNgayGio(k.lanToi) : '–'}</b>{onDung && k.lanCuoi && ` · ${t('sửa là áp dụng từ lần này')}`}</>}</span>
      {onDung && <button type="button" className={k.dung ? 'btn btn-primary' : 'btn'} onClick={() => onDung(!k.dung)}>{k.dung ? t('Tiếp tục') : t('Tạm dừng')}</button>}
    </div>
  );
}

/** Ô tên (việc chính: trong thân; việc con: đầu panel; dòng việc con: `dong`). Rời ô là lưu; để trống thì báo, không lưu. */
function OTenKhung({ o, v, nhan, dong }: { o: OKhung; v: ViecKhung; nhan: string; dong?: boolean }) {
  const khoa = `${v.id}.title`, gt = (o.go[khoa] as string | undefined) ?? v.title, trong = !gt.trim();
  const roi = () => {
    const moi = gt.trim();
    if (!moi) { o.datLoi(khoa, { s: null, chu: t('Tên việc không để trống.') }); return; }
    if (moi === v.title && !o.dangLuu(khoa)) { o.datGo(khoa, undefined); o.datLoi(khoa, null); return; }
    if (!o.loi[khoa]?.kia) luuViec(o, v, 'title', { title: moi }, gt);
  };
  const ta = <textarea rows={1} maxLength={200} className={dong ? `field vt-con-ten ${trong ? 'vt-sai' : ''}` : undefined} value={gt} placeholder={nhan} aria-label={nhan} aria-invalid={trong || undefined}
    onChange={(e) => { o.datGo(khoa, e.target.value.replace(/[\r\n]+/g, ' ')); if (o.loi[khoa]) o.datLoi(khoa, null); }} onBlur={roi} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); } }} />;
  return dong ? ta : <><span className={`vt-ten ${trong ? 'vt-sai' : ''}`}>{ta}</span>{o.bao(khoa, '')}</>;
}
/** Lưu một ô của một việc trong khung. `chuGo` = giá trị đang giữ ở `go` của ô đó. */
function luuViec(o: OKhung, v: ViecKhung, f: OViec, moi: Partial<ViecKhung>, chuGo: unknown, xong?: () => void) {
  const cua = (k: ChiTietKhung) => k.viec.find((x) => x.id === v.id);
  void o.luu({ khoa: `${v.id}.${f}`, gui: { viec: [{ id: v.id, ...GUI[f]({ ...v, ...moi }) }] }, doc: (k) => { const x = cua(k); return [x ? CHU[f](x) : '']; }, toi: [CHU[f]({ ...v, ...moi })],
    /* Trước đó chưa có tài khoản nào nhận: máy chủ không cho bỏ trống người, không có gì để hoàn tác. */
    hoan: (truoc) => (f === 'nguoi' && !cua(truoc)?.nguoi ? null : { viec: [{ id: v.id, ...GUI[f](cua(truoc)!) }] }), xong }, chuGo);
}

function ThanSua({ o, k, c, moCon, veRa }: { o: OKhung; k: ChiTietKhung; c: ViecKhung | null; moCon: (id: number) => void; veRa: () => void }) {
  const toast = useToast();
  const { session } = useSession(), toi = session?.user?.id;
  const { homNay, gioNay } = useNgayNghiepVu();
  const { ba, toi: lanToi, nhanBa } = useLanToi(k);
  const [chinh, ...dsCon] = k.viec;
  const tim = useTimNguoi(k.branchId);
  /** Đổi Phụ trách mà còn việc con của người cũ: hỏi đổi luôn. */
  const [conCu, setConCu] = useState<NguoiKhung | null>(null);
  const conMoi = (o.go.conMoi as string | undefined) ?? null, setConMoi = (x: string | null) => o.datGo('conMoi', x ?? undefined);
  const tepRef = useRef<(() => void) | null>(null);
  const v0 = c ?? chinh;
  /** Việc đang hiện: bản đã lưu + ô vừa chọn chưa lưu xong. */
  const hien = (v: ViecKhung): ViecKhung => ({ ...v, ...(['nguoi', 'theoDoi', 'khan', 'lienQuan'] as const).reduce((a, f) => ({ ...a, ...(o.go[`${v.id}.${f}`] as Partial<ViecKhung> | undefined) }), {}) });
  const v = hien(v0);
  const chon = (x: ViecKhung, f: 'nguoi' | 'theoDoi' | 'khan' | 'lienQuan', moi: Partial<ViecKhung>, xong?: () => void) => { o.datGo(`${x.id}.${f}`, moi); luuViec(o, x, f, moi, moi, xong); };
  const doiNguoi = (x: ViecKhung, n: NguoiChon | null) => {
    if (!n || n.kieu === 'ngoai') return;
    const moi: NguoiKhung = n.kieu === 'toi' ? { id: toi!, ten: session!.user!.fullName, nghi: false } : { id: n.id, ten: n.ten, nghi: false }, cu = x.nguoi;
    if (moi.id !== cu?.id || o.dangLuu(`${x.id}.nguoi`)) chon(x, 'nguoi', { nguoi: moi, tenNgoai: null }, x.chinh && cu && dsCon.some((y) => y.nguoi?.id === cu.id) ? () => setConCu(cu) : undefined);
  };
  const hanCua = (x: ViecKhung) => (o.go[`${x.id}.han`] as HanNhap | undefined) ?? hanTu(x.han);
  const roiHan = (x: ViecKhung) => (h: HanNhap) => {
    const khoa = `${x.id}.han`, moi = hanGui(h, k.lich.gio);
    if (!moi) { o.datLoi(khoa, h.so.trim() ? null : { s: null, chu: t('Gõ số giờ hoặc số ngày') }); return; }   // gõ sai: câu lỗi đã ở dòng dưới ô
    if (x.han && chuHan(moi) === chuHan(x.han) && !o.dangLuu(khoa)) { o.datGo(khoa, undefined); o.datLoi(khoa, null); return; }
    if (o.loi[khoa]?.kia) return;
    o.datGo(khoa, h); luuViec(o, x, 'han', { han: moi }, h);
  };
  const doiHan = (x: ViecKhung) => (h: HanNhap) => { o.datGo(`${x.id}.han`, h); if (o.loi[`${x.id}.han`]) o.datLoi(`${x.id}.han`, null); };

  const lich = (o.go.lich as LapNhap | undefined) ?? lapTu(k.lich, homNay);
  const docLich = (x: ChiTietKhung) => [chuLich(x.lich), ngay(x.lich.batDau), x.lich.gio];
  const luuLich = (l: LapNhap) => {
    o.datGo('lich', l);
    const moi = lichTu(l);
    if (!moi) { o.datLoi('lich', null); return; }   // bỏ hết thứ, ngày 45: câu lỗi ở dòng Lặp lại, chưa lưu
    const som = k.viec.find((x) => x.han && hanTruocBatDau(x.han, moi.gio));
    if (som) { o.datLoi('lich', { s: null, chu: som.chinh ? t('Hạn của việc đang sớm hơn {gio}', { gio: moi.gio }) : t('Hạn “{ten}” đang sớm hơn {gio}', { ten: som.title, gio: moi.gio }) }); return; }
    const cho = o.dangLuu('lich');   // lần sửa trước chưa về: gửi đủ lịch
    const phan = (a: LichLap, b: LichLap) => (cho ? { lich: a } : { lich: { ...(chuLich(a) !== chuLich(b) ? { kieu: a.kieu, ngay: a.ngay } : {}), ...(a.batDau !== b.batDau ? { batDau: a.batDau } : {}), ...(a.gio !== b.gio ? { gio: a.gio } : {}) } });
    if (!Object.keys(phan(moi, k.lich).lich).length) { o.datGo('lich', undefined); o.datLoi('lich', null); return; }
    void o.luu({ khoa: 'lich', gui: phan(moi, k.lich), doc: docLich, toi: docLich({ ...k, lich: moi }), hoan: (truoc) => phan(truoc.lich, moi) }, l);
  };
  /* Lịch vừa chọn bị giữ lại vì hạn quá sớm: hạn sửa xong thì lưu luôn. */
  useEffect(() => { const l = o.go.lich as LapNhap | undefined; if (l && o.loi.lich && !o.loi.lich.s) luuLich(l); }, [k.ban]);   // eslint-disable-line react-hooks/exhaustive-deps

  const noi = { hangMuc: k.hangMuc, groupId: k.nhom?.id ?? null, tenLoai: k.nhom?.ten ?? null };
  const conDoi = conCu ? dsCon.filter((x) => x.nguoi?.id === conCu.id) : [];
  const giao = { id: k.giao.id, ten: k.giao.id === toi ? t('Bạn') : k.giao.ten };
  const coGiao = v.theoDoi.some((x) => x.id === giao.id);
  const themCon = () => {
    const ten = (conMoi ?? '').trim();
    if (!ten || o.dangLuu('conMoi')) return;
    void o.luu({ khoa: 'conMoi', gui: { themCon: { title: ten } }, doc: () => [''], toi: [''], hoan: (truoc, sau) => ({ boCon: sau.viec.find((x) => !truoc.viec.some((y) => y.id === x.id))?.id }) }, conMoi);
  };
  const xoa = async () => {
    try {
      const r = await api.del<{ thungRacId?: number }>(`/viec-lap/${k.id}`);
      hoanTacXoa(toast, r?.thungRacId, t('Đã xoá việc lặp · việc đã tạo vẫn còn'), () => { lamMoiDs(); invalidate('/mgmt-tasks'); });
      lamMoiDs(); veRa();
    } catch (e: any) { toast.push('error', e?.message ?? t('Không xoá được — thử lại.')); }
  };
  const nghi = (x: ViecKhung) => !!x.nguoi?.nghi;

  return (
    <>
      <div className="grid min-w-0 gap-[18px] pt-3.5">
        {!c && <><DaiLap k={k} onDung={(d) => void dungViecLap(toast, k.id, d, o.dat)} /><div className="grid gap-1.5"><OTenKhung o={o} v={chinh} nhan={t('Tên việc')} /></div></>}
        <KhoiDau v={{ nguoi: v.nguoi ? (v.nguoi.id === toi ? { kieu: 'toi' } : { kieu: 'tai_khoan', id: v.nguoi.id, ten: v.nguoi.ten }) : v.tenNgoai ? { kieu: 'ngoai', ten: v.tenNgoai } : null, theo: c || !coGiao ? v.theoDoi : v.theoDoi.filter((x) => x.id !== giao.id), khan: v.khan, han: '', gio: null }}
          doi={(x) => {
            if (x.nguoi !== undefined) doiNguoi(v0, x.nguoi);
            if (x.theo) chon(v0, 'theoDoi', { theoDoi: [...(!c && coGiao ? v.theoDoi.filter((y) => y.id === giao.id) : []), ...x.theo.map((y) => ({ id: y.id, ten: y.ten, nghi: false }))] });
            if (x.khan !== undefined) chon(v0, 'khan', { khan: x.khan });
          }}
          con={!!c} bam={false} batBuoc={false} homNay={homNay} gioNay={gioNay} tim={tim} timTheo={tim} toi={!c && coGiao ? giao : null}
          lap={{ han: hanCua(v0), onHan: doiHan(v0), onRoi: roiHan(v0), gio: k.lich.gio, toi: lanToi }}
          bao={(x) => (x === 'han' ? <>{o.bao(`${v.id}.han`)}{o.bao(`${v.id}.khan`)}</> : <>
            {nghi(v) && <p className="kl-dau kl-trong"><span className="kl-nghi">{k.giao.id === toi ? t('Đã nghỉ, lần tới giao cho bạn') : t('Đã nghỉ, lần tới giao cho {ten}', { ten: k.giao.ten })}</span></p>}
            {o.bao(`${v.id}.nguoi`)}{o.bao(`${v.id}.theoDoi`)}
            {!c && conDoi.length > 0 && v.nguoi && <p className="kl-dau kl-trong" role="status"><span>{t('{n} việc con còn của {ten}', { n: conDoi.length, ten: conCu!.ten })}</span>
              <button type="button" className="link" onClick={() => {
                const gui = (uid: number) => ({ viec: conDoi.map((x) => ({ id: x.id, assigneeUserId: uid })) }), cu = conCu!, moi = v.nguoi!;
                void o.luu({ khoa: 'con', gui: gui(moi.id), doc: (x) => conDoi.map((y) => x.viec.find((z) => z.id === y.id)?.nguoi?.ten ?? ''), toi: conDoi.map(() => moi.ten), hoan: () => gui(cu.id), xong: () => setConCu(null) });
              }}>{t('Đổi luôn sang {ten}', { ten: v.nguoi.ten })}</button></p>}
          </>)}
          duoi={c ? undefined : <HaiDongLap batBuoc hienLoi value={lich} onChange={(l, cho) => (cho ? o.datGo('lich', l) : luuLich(l))} onRoi={() => { if (o.go.lich && !o.loi.lich?.kia) luuLich(lich); }} homNay={homNay} baLan={ba} nhanBaLan={nhanBa} bao={lichLoi(lich) ? null : o.bao('lich')} />} />
        {!c && !k.cha && <div><ChipHangMuc noi={noi} branchId={k.branchId} onDoi={(n) => void o.luu({ khoa: 'hm', gui: { hangMuc: n.hangMuc, groupId: n.groupId }, doc: (x) => [tenNoi(x.hangMuc, x.nhom?.ten)], toi: [tenNoi(n.hangMuc, n.tenLoai)],
          hoan: (x) => ({ hangMuc: x.hangMuc, groupId: x.nhom?.id ?? null }) })} />{o.bao('hm', '')}</div>}
        {!c && k.cha && <p className="vt-nho">{t('Việc chính: {ten}', { ten: k.cha.ten })}</p>}
        <MoTaKhung key={v.id} o={o} v={v0} tepRef={tepRef} />
        <div className="vt-2 kl-mot"><div className="grid content-start gap-1.5"><span className="vt-nhan">{t('Liên quan')}</span>
          <OLienQuan value={lqCua(v)} onChange={(ds) => { const lop = ds.find((x) => x.id < 0); chon(v0, 'lienQuan', { lop: lop ? { id: -lop.id, ma: lop.ten } : null, hv: ds.filter((x) => x.id > 0).map((x) => ({ id: x.id, ten: x.ten })) }); }} />
          {o.bao(`${v.id}.lienQuan`, '')}</div></div>
        {!c && !k.cha && (
          <section className="vt-vc grid gap-2" aria-labelledby="kl-vc-h">
            <div className="flex items-center gap-2"><h3 id="kl-vc-h" className="muc-h m-0">{t('Việc con')}</h3>{dsCon.length > 0 && <span className="text-[13px] tabular-nums text-dim">{dsCon.length}</span>}</div>
            {(dsCon.length > 0 || conMoi !== null) && (
              <div className="vt-ds-con">
                <div className="vt-con kl-cot" aria-hidden><span>{t('Việc')}</span><span>{t('Người thực hiện')}</span><span>{t('Hạn sau khi bắt đầu')}</span></div>
                {dsCon.map((x0, i) => { const x = hien(x0), h = hanCua(x0); return (
                  <div key={x.id} className="vt-con kl-con" role="group" aria-label={t('Việc con {n}', { n: i + 1 })}>
                    <OTenKhung o={o} v={x0} nhan={t('Tên việc con {n}', { n: i + 1 })} dong />
                    <span className="vt-con-ng"><ONutNguoi chu={x.nguoi?.ten ?? x.tenNgoai} trong={t('Người thực hiện')} nhan={t('Người thực hiện việc con {n}', { n: i + 1 })}>
                      {(dong, roi) => <ChonNguoi value={null} onBlur={roi} onChange={(n) => { doiNguoi(x0, n); if (n) dong(); }} nhom="nhan_vien" tim={tim} tinh tuMo choToi choNgoai={false} placeholder={t('Gõ tên người')} ariaLabel={t('Người thực hiện')} tieuDe={t('Người thực hiện')} />}
                    </ONutNguoi>{nghi(x) && <span className="kl-that kl-nghi">{t('đã nghỉ')}</span>}</span>
                    <span className="vt-con-han"><OHanLap value={h} onChange={doiHan(x0)} onRoi={roiHan(x0)} nhan={t('Hạn việc con {n}', { n: i + 1 })} sai={hanLoi(h, k.lich.gio) !== null} /><span className="kl-that"><ChuHanThat han={h} gioBatDau={k.lich.gio} toi={lanToi} /></span></span>
                    <button type="button" className="vt-bo vt-mr" title={t('Mở rộng')} aria-label={t('Mở rộng việc con {n}', { n: i + 1 })} onClick={() => moCon(x.id)}><IconMoRong size={14} /></button>
                    <button type="button" className="vt-bo" aria-label={t('Bỏ việc con {n}', { n: i + 1 })} onClick={() => void o.luu({ khoa: 'con', gui: { boCon: x.id }, doc: () => [''], toi: [''], hoan: () => ({ traCon: x.id }), chu: t('Đã bỏ việc con') })}>✕</button>
                    {(['title', 'nguoi', 'han'] as const).map((f) => <span key={f} className="kl-con-bao">{o.bao(`${x.id}.${f}`, '')}</span>)}
                  </div>
                ); })}
                {conMoi !== null && <div className="vt-con kl-con" role="group" aria-label={t('Việc con mới')}>
                  <textarea rows={1} autoFocus maxLength={200} className="field vt-con-ten" value={conMoi} placeholder={t('Tên việc con')} aria-label={t('Tên việc con')} onChange={(e) => setConMoi(e.target.value.replace(/[\r\n]+/g, ' '))} onBlur={themCon}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); } }} />
                  <span className="vt-con-ng kl-theo-chinh truncate">{chinh.nguoi?.ten ?? chinh.tenNgoai}</span><span className="vt-con-han kl-theo-chinh">{chinh.han && chuHan(chinh.han)}</span><span />
                  <button type="button" className="vt-bo" aria-label={t('Bỏ việc con mới')} onMouseDown={(e) => e.preventDefault()} onClick={() => setConMoi(null)}>✕</button>
                </div>}
              </div>
            )}
            {o.bao('con', '')}{o.bao('conMoi', '')}
            <button type="button" className="btn btn-sm vt-them-con w-fit" disabled={dsCon.length >= 20} onClick={() => setConMoi(conMoi ?? '')}>{t('+ Việc con')}</button>
          </section>
        )}
      </div>
      {!c && <div className="kl-cuoi">
        <NhatKyLap k={k} />
        <button type="button" className="kl-xoa" onClick={() => void xoa()}>{t('Xoá việc lặp')}</button>
      </div>}
    </>
  );
}

/** Mô tả (chữ, ảnh dán, tệp đính) của một việc trong khung: cùng ô bấm-là-sửa với việc thật. */
function MoTaKhung({ o, v, tepRef }: { o: OKhung; v: ViecKhung; tepRef: { current: (() => void) | null } }) {
  const anh = useAnhO({ ownerType: 'khung_viec', ownerId: v.id, khoi: 'mo_ta', tenO: t('Mô tả'), tep: v.tep, onDoi: o.reload });
  const doc = (k: ChiTietKhung) => [k.viec.find((x) => x.id === v.id)?.note ?? ''];
  return (
    <div className="kl-mota grid gap-2">
      <OChu nhan={v.chinh ? t('Mô tả') : t('Mô tả việc con')} chu={v.note} suaDuoc tran={TRAN_CHU_DAI} placeholder={t('Thêm mô tả…')} anh={{ o: anh, coTheGo: () => true }} onTaiLai={o.reload}
        onLuu={async (s) => { await o.gui({ gui: { viec: [{ id: v.id, note: s || null }] }, doc, toi: [s] }); }}
        thanhThem={<button type="button" aria-label={t('Đính tệp')} title={t('Đính tệp')} onClick={() => tepRef.current?.()}><svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
          <path d="M10.5 4.5 5.6 9.4a1.6 1.6 0 0 0 2.3 2.3l5-5a3 3 0 0 0-4.3-4.3l-5 5a4.4 4.4 0 0 0 6.2 6.2l4.2-4.2" /></svg></button>}
        duoi={<BangChung kieu="chip" ownerType="khung_viec" ownerId={v.id} canEdit tieuDe="" onChanged={o.reload} moTep={tepRef} />} />
    </div>
  );
}

function NhatKyLap({ k }: { k: ChiTietKhung }) {
  const dong = k.lichSu.flatMap((l, i) => {
    const chung = { gio: fmtDate(ngayTheoGioVN(l.luc)), ai: l.nguoi ?? t('Hệ thống') };
    if (!l.doi.length) return [{ ...chung, key: String(i), viec: TEN_VIEC_LS[l.viec] ?? t('Sửa việc lặp'), phu: (l.tuDong ? [t('Người giao và người làm đều đã nghỉ')] : []) as (string | null | undefined)[] }];
    return l.doi.map((d, j) => ({ ...chung, key: `${i}.${j}`, viec: TEN_DOI[d.truong] ?? d.truong, phu: [d.viec && t('Việc con: {x}', { x: d.viec }), d.truong === 'mo_ta' ? null : [d.cu, d.moi].map((x) => chuDoi(d.truong, x)).filter((x, n) => x !== null || (n === 1 && d.cu !== null && d.truong !== 'bo_con')).map((x) => x ?? t('trống')).join(' → ')] }));
  });
  return <LichSuGap muc so={dong.length || null} tieuDe={t('Nhật ký')}><DsLichSu dong={dong} gioiHan={20} /></LichSuGap>;
}

/** Người phụ trách, người theo dõi mở việc lặp: chữ thường, không ô nào bấm được. */
function ThanXem({ k, c, moCon }: { k: ChiTietKhung; c: ViecKhung | null; moCon: (id: number) => void }) {
  const { toi } = useLanToi(k), v = c ?? k.viec[0], dsCon = k.viec.slice(1);
  const anh = useAnhO({ ownerType: 'khung_viec', ownerId: v.id, khoi: 'mo_ta', tenO: t('Mô tả'), tep: v.tep });
  const that = (h: HanLap) => { const r = toi.lan && hanCuaLan(k.lich, h, toi.lan); return r ? ngayGioHop(`${r.ngay} ${r.gio ?? GIO_HET_NGAY}`) : '–'; };
  return (
    <div className="grid min-w-0 gap-[18px] pt-3.5">
      {!c && <DaiLap k={k} />}
      <dl className="kl-xem">
        {!c && <><dt>{t('Tên việc')}</dt><dd><b>{v.title}</b></dd>{!k.cha && <><dt>{t('Hạng mục')}</dt><dd>{tenNoi(k.hangMuc, k.nhom?.ten)}</dd></>}</>}
        <dt>{c ? t('Người thực hiện') : t('Phụ trách')}</dt><dd><span className="nguoi-anh">{v.nguoi && <AnhNguoi id={v.nguoi.id} ten={v.nguoi.ten} co={24} />}<b>{v.nguoi?.ten ?? v.tenNgoai ?? t('Chưa giao')}</b></span></dd>
        <dt>{t('Theo dõi')}</dt><dd>{v.theoDoi.map((x) => x.ten).join(', ') || '–'}</dd>
        {!c && <><dt>{t('Lặp lại')}</dt><dd><b>{chuLich(k.lich)} · {k.lich.gio}</b></dd></>}
        <dt>{t('Hạn')}</dt><dd>{v.han ? <><b>{chuHan(v.han)}</b> {t('sau khi bắt đầu')} · {t('hạn')} {toi.nhan} <b className="tabular-nums">{that(v.han)}</b></> : '–'}</dd>
        {lqCua(v).length > 0 && <><dt>{t('Liên quan')}</dt><dd>{lqCua(v).map((x) => x.ten).join(', ')}</dd></>}
      </dl>
      {(v.note || anh.coAnh) && <section className="grid gap-2"><h3 className="muc-h m-0">{c ? t('Mô tả việc con') : t('Mô tả')}</h3><div className="vb-nd">{v.note && <ChuNhe oDiem chu={v.note} />}<HangAnh o={anh} coTheGo={() => false} /></div></section>}
      <BangChung kieu="chip" ownerType="khung_viec" ownerId={v.id} canEdit={false} tieuDe="" />
      {!c && dsCon.length > 0 && <section className="vt-vc grid gap-2"><div className="flex items-center gap-2"><h3 className="muc-h m-0">{t('Việc con')}</h3><span className="text-[13px] tabular-nums text-dim">{dsCon.length}</span></div>
        <div className="vt-ds-con kl-chi"><div className="vt-con kl-con kl-cot" aria-hidden><span>{t('Việc')}</span><span>{t('Người thực hiện')}</span><span>{k.dung ? t('Hạn') : t('Hạn lần tới')}</span></div>
          {dsCon.map((x) => <button key={x.id} type="button" className="vt-con kl-con" onClick={() => moCon(x.id)}><b>{x.title}</b><span>{x.nguoi?.ten ?? x.tenNgoai}</span><span className="tabular-nums">{x.han && (k.dung ? chuHan(x.han) : that(x.han))}</span></button>)}</div></section>}
    </div>
  );
}
