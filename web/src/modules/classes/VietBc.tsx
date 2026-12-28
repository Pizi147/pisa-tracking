import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { api, invalidateGop } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { quenBanXem, useApi } from '../../lib/useApi.ts';
import { fmtBand } from '../../lib/format.ts';
import { taoHangLuu, type TrangThaiO } from '../../lib/luuChac.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { type TtLuu } from '../../ui/KhuonViec.tsx';
import { ODiem } from '../../ui/ODiem.tsx';
import { NgaySinh } from './TenEm.tsx';
import { tenViet } from './NguoiVietBc.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useSession } from '../../lib/session.tsx';
import { ghiQuyCheMo } from '../../lib/hdNgCanh.ts';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { CacTruong, LichSuGap, lucNgan, type Truong } from '../../ui/LichSuThayDoi.tsx';
import {
  MUC_BC, DIEM_CHU_TOI_DA, chuBc, docDiemSua, gioVnHm, kqDiemBc, nhanMucBc, nhanOChu, phanDu, quyCheBaoCaoPh, tieuChiPhan, tuanLich,
  type BanGhiBc, type DiemGocBc, type MucBc, type NguoiViet, type PhanBc,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

export type OBc = 'du' | 'nhap' | null;
export type EmPhan = { id: number; ten: string; dob?: string | null; banGhi: BanGhiBc | null; du: boolean; mucTruoc: Record<string, MucBc> | null; goc: DiemGocBc | null; sua: { ten: string | null; luc: string } | null;
  /** Đợt 32b: người viết riêng HV này (null = theo cột) · người xem viết được ô này. */ nguoi: NguoiViet | null; viet: boolean };
export type DuLieuPhan = { lop: { id: number; ma: string }; dot: { ma: string; nhan: string; han: string }; dotTruoc: string | null; phan: string; viet: boolean; vietHo: boolean; ft: boolean; em: EmPhan[] };

type Form = BanGhiBc;
const rong = (): Form => ({ muc: {}, datSan: [], chu: '', diemSua: null, boDiem: false });
/** Bản đầu của form một em: bản đã lưu, không có thì mức đặt sẵn như đợt trước (ô chữ luôn trống — đặc tả §6). */
const formDau = (e: EmPhan): Form => e.banGhi
  ? { ...e.banGhi }
  : e.mucTruoc ? { muc: { ...e.mucTruoc }, datSan: Object.keys(e.mucTruoc), chu: '', diemSua: null, boDiem: false } : rong();
const json = (f: Form) => JSON.stringify(f);

/** N172: lý do form khoá (người không viết được phần đó) — cùng luật quyền máy chủ `luuBaoCaoPh`. */
export const LY_DO_CHI_DOC = () => t('Chỉ GV phụ trách, Head hoặc Admin viết được báo cáo này.');

/**
 * Đợt 42d-2: RUỘT VIẾT BÁO CÁO PH, một bản cho tab Báo cáo của lớp và khung ở Công việc / Theo dõi (`PanelVietBc`). `useVietBc` giữ form từng HV, gộp lưu 1,5 s,
 * mốc so-và-đổi (409), đẩy lưu khi đổi HV hoặc ẩn trang; `RuotVietBc` vẽ danh sách HV, form, lịch sử. Tệp này là nơi DUY NHẤT gửi bài (`api.put`).
 */
export function useVietBc({ lopId, dot, phan, emDau, cua = () => true, chiDoc: chiDocPhan, onDoi }: {
  lopId: number; dot: string; phan: PhanBc; emDau: number; /** HV thuộc việc đang mở (HV người khác viết riêng không đếm, không nhảy tới). */ cua?: (id: number) => boolean;
  /** Người xem không viết được phần này: lý do; không lưu. */ chiDoc?: string; onDoi: (sid: number, o: OBc) => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const { data, loading, error, reload } = useApi<DuLieuPhan>(`/classes/${lopId}/bao-cao-ph/phan?dot=${encodeURIComponent(dot)}&phan=${encodeURIComponent(phan.khoa)}`, [lopId, dot, phan.khoa]);
  const [chon, setChon] = useState(emDau);
  const [xong, setXong] = useState(false);
  const [, ve] = useState(0);
  /* Mỗi em: form đang sửa + hàng lưu riêng (đổi em không mất chữ / lần lưu đang chạy). */
  const hang = useState(() => taoHangLuu(() => ve((x) => x + 1)))[0];
  /* PR-11 (K10-01): `moc` = `sua_luc` bản đang thấy — gửi kèm mỗi lần lưu (so-và-đổi); `xd` = máy chủ báo người khác vừa lưu ô này (409): chữ giữ, không tự lưu tiếp đè. */
  const ban = useRef(new Map<number, { form: Form; daLuu: Form; o: ReturnType<typeof hang.o>; tt: TrangThaiO; loi: string; luc: string | null; moc: string | null; xd: boolean }>());
  const lay = (e: EmPhan) => {
    let b = ban.current.get(e.id);
    if (!b) {
      const dau = formDau(e);
      const moi = { form: dau, daLuu: e.banGhi ?? rong(), tt: 'idle' as TrangThaiO, loi: '', luc: null as string | null, moc: e.sua?.luc ?? null, xd: false, o: null as any };
      moi.o = hang.o(String(e.id), json(dau), async (v) => {
        const f: Form = JSON.parse(v ?? json(rong()));
        if (moi.xd) return moi.loi;   // đã biết người khác vừa lưu: không gửi lại (vẫn 409) — chữ giữ, chờ "Tải lại"
        try {
          const duTruoc = phanDu(phan, moi.daLuu);
          const r = await api.put<{ du: boolean; suaLuc: string }>(`/classes/${lopId}/bao-cao-ph`, { dot, phan: phan.khoa, studentId: e.id, ...f, suaLuc: moi.moc });
          moi.daLuu = f; moi.luc = r.suaLuc; moi.moc = r.suaLuc; moi.xd = false;
          /* RA-LOI-0611: quên bản vừa xem của tab + panel — mở lại panel trong 10 s không dựng form từ bản cũ (lưu tiếp sẽ xoá chữ vừa lưu). Không tải lại. */
          quenBanXem(`/classes/${lopId}/bao-cao-ph`);
          /* PTA 30/11: em vừa đủ / hết đủ → số việc "Viết Báo cáo PH" đổi — badge / Công việc đánh dấu cũ (gộp, 0 request lúc lưu; tải lại khi đổi trang / ≥ 60 s). */
          if (r.du !== duTruoc) invalidateGop('/my-work');
          onDoi(e.id, r.du ? 'du' : 'nhap');
          return null;
        } catch (err: any) { moi.xd = err?.status === 409; return err?.message ?? ''; }
      }, (tt, lyDo) => { moi.tt = tt; moi.loi = lyDo; ve((x) => x + 1); });
      ban.current.set(e.id, moi);
      b = moi;
    }
    return b;
  };
  /* BC-GOP-HANG (PTA 30/11, giảm compute): thay đổi của MỘT HV gom lại, gửi MỘT PUT cả hàng — sau 1,5 s không gõ · khi rời ô chữ · đổi HV · đóng panel · rời trang.
     `hen` = hẹn giờ chờ gửi theo HV. Ô đang chờ hẹn KHÔNG tính "chưa lưu" cho hộp "Bỏ chữ, đóng" (đóng sẽ đẩy ngay, không bỏ chữ). */
  const hen = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const luuNgayEm = (id: number) => { clearTimeout(hen.current.get(id)); hen.current.delete(id); return ban.current.get(id)?.o.luu() ?? Promise.resolve(); };
  /* PR-11: "Tải lại" (sau 409) — người dùng chọn lấy bản mới nhất của em này: bỏ form đang giữ KHI bản mới về (dựng lại từ máy chủ, mốc mới); em khác giữ nguyên. */
  const taiLaiSau = useRef(new Set<number>());
  const taiLaiEm = (id: number) => {
    clearTimeout(hen.current.get(id)); hen.current.delete(id);
    taiLaiSau.current.add(id);
    quenBanXem(`/classes/${lopId}/bao-cao-ph`);
    reload();
  };
  useEffect(() => {
    if (!taiLaiSau.current.size) return;
    for (const id of taiLaiSau.current) { ban.current.delete(id); hang.chuaLuu.delete(String(id)); }
    taiLaiSau.current.clear();
    ve((x) => x + 1);
  }, [data]);   // eslint-disable-line react-hooks/exhaustive-deps -- chỉ dùng ref
  const xaHet = () => { for (const id of [...hen.current.keys()]) void luuNgayEm(id); };
  const chuaLuu = [...ban.current.entries()].some(([id, b]) => b.tt !== 'dang' && ((b.o.chuaLuu() && !hen.current.has(id)) || b.tt === 'loi'));
  /* Đổi HV (`chon`) / đóng panel (gỡ) → đẩy ngay phần chờ; ẩn tab / rời trang → đẩy ngay, và nếu còn đang gửi / chưa lưu thì để trình duyệt hỏi (không mất chữ). */
  useEffect(() => xaHet, [chon]);   // eslint-disable-line react-hooks/exhaustive-deps -- chỉ dùng ref
  useEffect(() => {
    const an = () => { if (document.visibilityState === 'hidden') xaHet(); };
    const roi = (ev: BeforeUnloadEvent) => { xaHet(); if ([...ban.current.values()].some((b) => b.tt === 'dang' || b.tt === 'loi' || b.o.chuaLuu())) ev.preventDefault(); };
    document.addEventListener('visibilitychange', an); window.addEventListener('beforeunload', roi);
    return () => { document.removeEventListener('visibilitychange', an); window.removeEventListener('beforeunload', roi); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- chỉ dùng ref
  /* RA-LOI-0611: còn ô lưu lỗi → về em đó + nói rõ (trước chỉ vẽ lại, bấm như không có tác dụng). ✕ / Esc / Quay lại đã qua hộp "Bỏ chữ, đóng" → `nut` = false. */
  const toast = useToast();
  const baoChuaLuu = (n: number) => {
    const k = [...hang.chuaLuu.keys()][0];
    if (k) { setXong(false); setChon(Number(k)); }
    toast.push('error', t('Còn {n} ô chưa lưu được — chữ vẫn giữ. Rời ô để lưu lại; bấm Đóng lần nữa thì chữ ở ô lỗi sẽ mất.', { n }));
  };
  const ds = data?.em ?? [];
  const duCua = (e: EmPhan) => phanDu(phan, ban.current.get(e.id)?.daLuu ?? e.banGhi);
  /* Đợt 32b: đếm HV người xem viết được trong việc này; cả panel chỉ đọc thì đếm mọi HV. */
  const dsViet = ds.filter((e) => cua(e.id) && (chiDocPhan || e.viet));
  const soDu = dsViet.filter(duCua).length;
  const con = dsViet.length - soDu;
  const em = ds.find((e) => e.id === chon) ?? ds[0];
  const chiDoc = chiDocPhan ?? (em && !em.viet ? LY_DO_CHI_DOC() : undefined);   // cột của mình, HV này đã giao người khác viết riêng
  const b = em ? lay(em) : null;
  const i = em ? ds.indexOf(em) : -1;
  /* Em kế tiếp còn thiếu (sau em này, vòng lại); hết → thẻ "Đã xong phần của bạn". */
  const keTiep = em ? [...ds.slice(i + 1), ...ds.slice(0, i)].find((e) => dsViet.includes(e) && !duCua(e)) ?? null : null;

  /* Đổi theo bản MỚI NHẤT của form (bấm nhanh nhiều mức liên tiếp không ghi đè nhau). */
  const doiForm = (doi: (f: Form) => Form) => {
    if (!b || !em || chiDoc) return;
    const id = em.id;
    b.form = doi(b.form); b.o.go(json(b.form)); ve((x) => x + 1);
    clearTimeout(hen.current.get(id));
    hen.current.set(id, setTimeout(() => void luuNgayEm(id), 1500));
  };
  /* Không khoá nút khi đang lưu: rời ô chữ (bấm nút) đã bắt đầu lưu — khoá thì cú bấm bị nuốt. Lưu xếp lượt nên bấm hai lần không gửi trùng. */
  const luuTiep = async () => {
    if (!b || !em) return;
    await luuNgayEm(em.id);
    if (b.tt === 'loi') return;  // V12 ②: lỗi → ở lại em này, chữ còn
    /* Hết em thiếu khác → thẻ "Xong phần của bạn", hoặc "Còn n HV" khi HV vừa lưu chưa đủ (Phần tiếp › · Đóng) — PTA 06/11: không đứng im. */
    if (keTiep) setChon(keTiep.id); else setXong(true);
  };
  const tt: TtLuu | null = !b ? null : b.tt === 'dang' ? 'dang' : b.tt === 'loi' ? 'loi' : b.o.chuaLuu() ? 'nhap' : b.luc ? 'da' : null;
  const gio = b?.luc ? gioVnHm(b.luc) : null;
  /* GD-4b Q37–Q40: theo đợt / phần đã nạp; thẻ "Xong phần" không có dòng. L15 (chủ SP 07/12, PTA #2781): không ⓘ trong panel — câu quy chế vào "?" Hướng dẫn (nổi cạnh panel). */
  const qc = data && em && !xong && !chiDoc ? quyCheBaoCaoPh({ ft: data.ft, chung: phan.khoa === 'chung', dot: dich(data.dot.nhan), han: data.dot.han, homNay }) : null;
  useEffect(() => (qc ? ghiQuyCheMo(qc) : undefined), [qc?.chu]);   // eslint-disable-line react-hooks/exhaustive-deps -- chỉ đổi theo câu
  return { data, loading, error, reload, homNay, ban: ban.current, hang, ds, dsViet, soDu, con, em, b, i, setChon, xong, chiDoc, duCua, keTiep, chuaLuu, tt, gio, doiForm, luuNgayEm, luuTiep, taiLaiEm, xaHet, baoChuaLuu };
}
export type VietBc = ReturnType<typeof useVietBc>;

/** Danh sách HV + form một HV + lịch sử ô — phần thân giống nhau ở tab và khung. */
export function RuotVietBc({ v, lopId, dot, phan, nguoiCua, tabs }: {
  v: VietBc; lopId: number; dot: string; phan: PhanBc; /** Dòng "Người viết cho {HV}". */ nguoiCua: (em: EmPhan) => ReactNode; tabs?: ReactNode;
}) {
  const dt = useDienThoai();
  const toiId = useSession().session?.user?.id ?? null;
  const { data, homNay, ban, ds, em, b, i, setChon, chiDoc, duCua, doiForm, luuNgayEm } = v;
  if (!data || !em || !b) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-start">
      {dt ? (
        <div className="mb-3 flex items-center gap-2">
          <button type="button" className="btn h-11 w-11 justify-center" aria-label={t('HV trước')} disabled={i <= 0} onClick={() => setChon(ds[i - 1].id)}>‹</button>
          {/* GD-5 (R5.2 #48): đi tới em bằng ô chọn có tìm — em chưa viết xong lên trước, "Xong" sau; giữ ‹ › hai bên. */}
          <div className="min-w-0 flex-1">
            <ChonNguoi key={em.id} value={{ kieu: 'tai_khoan', id: em.id, ten: em.ten, phu: t('HV {n}', { n: i + 1 }) }} nhom="nhan_vien" choToi={false} choNgoai={false}
              ariaLabel={t('Học viên')} placeholder={t('Gõ tên HV…')} onChange={(v) => { if (v?.kieu === 'tai_khoan') setChon(v.id); }}
              ds={[...ds.map((e, k) => ({ e, k })).filter((x) => !duCua(x.e)), ...ds.map((e, k) => ({ e, k })).filter((x) => duCua(x.e))]
                .map(({ e, k }) => ({ id: e.id, ten: e.ten, phu: t('HV {n}', { n: k + 1 }), nhom: duCua(e) ? t('Xong') : t('Chưa xong') }))} />
          </div>
          <button type="button" className="btn h-11 w-11 justify-center" aria-label={t('HV sau')} disabled={i >= ds.length - 1} onClick={() => setChon(ds[i + 1].id)}>›</button>
        </div>
      ) : (
        /* CV-6 (mockup d14 `.ds-hv`): danh sách HV trong khung viền — viền vàng nét đứt = có nháp, ✓ = đủ (N98, không chữ "nháp" / "đủ"). */
        <ul className="m-0 list-none overflow-hidden rounded-khung border p-0" style={{ borderColor: 'var(--line)' }} aria-label={t('Học viên')}>
          <li className="border-b px-3 py-2 text-[13px] font-medium text-slate-400" style={{ borderColor: 'var(--line)' }}>{t('HV · {n}', { n: ds.length })}</li>
          {ds.map((e) => {
            const bb = ban.get(e.id);
            const du = duCua(e);
            const nhap = !du && (!!e.banGhi || !!bb?.luc || !!bb?.o.chuaLuu());
            return (
              <li key={e.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--line)' }}>
                <button type="button" aria-current={e.id === em.id || undefined} onClick={() => setChon(e.id)}
                  aria-label={`${e.ten}${du ? ` · ${t('Đủ')}` : nhap ? ` · ${t('Nháp')}` : ''}`}
                  className={`flex min-h-[44px] w-full appearance-none items-center gap-2 border-0 px-3 py-1.5 text-left text-sm font-semibold text-slate-100 hover:bg-[color:var(--accent-soft)] ${e.id === em.id ? 'bg-[color:var(--accent-soft)] shadow-[inset_3px_0_0_var(--accent)]' : 'bg-transparent'} ${nhap ? 'outline-dashed outline-1 -outline-offset-4 outline-[color:rgb(var(--soon-rgb))]' : ''}`}>
                  <span className="min-w-0 flex-1 leading-tight">{e.ten}<NgaySinh dob={e.dob} />{e.nguoi && <span className="bc-rieng font-normal">{t('{ten} viết', { ten: tenViet(e.nguoi, toiId) })}</span>}</span>
                  {du && <span aria-hidden className="shrink-0 text-[14px] font-bold text-ok">✓</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {/* N172: Lịch sử ngay dưới form (cùng cột), không xuống dưới cả danh sách HV. */}
      <div className="grid min-w-0 gap-4">
      <div className="flex min-h-[36px] flex-wrap items-center gap-x-2.5 gap-y-1 border-b pb-3 text-sm text-dim" style={{ borderColor: 'var(--line)' }}><span>{t('Người viết cho {ten}', { ten: em.ten })}</span>{nguoiCua(em)}</div>
      <FormEm key={em.id} chiDoc={!!chiDoc} em={em} phan={phan} form={b.form} dotTruoc={data.dotTruoc && dich(data.dotTruoc)} thang={data.ft} homNay={homNay} du={duCua(em)} nhap={!!em.banGhi || !!b.luc || b.o.chuaLuu()}
        onDoi={doiForm} onRoiChu={() => void luuNgayEm(em.id)}
        tabs={tabs} />
      <LichSuO key={`${phan.khoa}:${em.id}`} lopId={lopId} dot={dot} phan={phan} emId={em.id} luc={b.luc} />
      </div>
    </div>
  );
}

/** Dải nút chọn một (cùng dáng hàng Mức `.thang-bc`): radio, roving tabindex, ← → chuyển. Phần ở hộp Đặt nhanh (≤ 4) · "Cả n tiêu chí" ở panel một em. */
export function DaiChon({ nhan, ds, chon, onChon }: { nhan: string; ds: { k: string; chu: string; ten: string }[]; chon: string; onChon: (k: string) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const phim = (ev: KeyboardEvent<HTMLSpanElement>) => {
    const i = ds.findIndex((x) => x.k === chon);
    const j = i < 0 && /^Arrow/.test(ev.key) ? 0 : ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? Math.min(ds.length - 1, i + 1) : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? Math.max(0, i - 1) : null;
    if (j === null) return;
    ev.preventDefault(); onChon(ds[j].k);
    ref.current?.querySelectorAll<HTMLElement>('[role="radio"]')[j]?.focus();
  };
  return (
    <span ref={ref} role="radiogroup" aria-labelledby={nhan} onKeyDown={phim} className="thang-bc">
      {ds.map((x) => (
        <button key={x.k} type="button" role="radio" aria-checked={x.k === chon} tabIndex={x.k === chon || (!chon && x.k === ds[0].k) ? 0 : -1} title={x.ten} aria-label={x.ten} data-chu={x.chu} onClick={() => onChon(x.k)}>{x.chu}</button>
      ))}
    </span>
  );
}

/** Form MỘT em: Điểm → tiêu chí → ô chữ (ghi chú mockup mục 5). */
function FormEm({ em, phan, form, dotTruoc, thang, homNay, du, nhap, onDoi, onRoiChu, tabs, chiDoc = false }: {
  em: EmPhan; phan: PhanBc; form: Form; dotTruoc: string | null; thang: boolean; homNay: string; du: boolean; nhap: boolean; tabs?: ReactNode;
  /** N172: form khoá — mọi ô `disabled` (fieldset gốc), ô chữ chỉ đọc; không "Cả n tiêu chí", không "Bạn đã ghi" / Chèn. */ chiDoc?: boolean;
  onDoi: (doi: (f: Form) => Form) => void; onRoiChu: () => void;
}) {
  /* GD-20a (A2): Chèn = thêm câu vào cuối ô rồi lưu như gõ; Hoàn tác chèn 10 giây gỡ đúng đoạn đó. Ô KHÔNG tự điền (đặc tả §6). */
  const chonMuc = (k: string, m: MucBc) => onDoi((f) => ({ ...f, muc: { ...f.muc, [k]: m }, datSan: f.datSan.filter((x) => x !== k) }));
  /* Chủ SP 15/11: "Cả n tiêu chí" — một bấm đặt mọi tiêu chí của em này một mức (một lần lưu), rồi sửa lẻ từng hàng như cũ.
     Ghi đè mức đã chọn khác → toast Hoàn tác trả đúng bản trước (`onDoi` giữ bản ghi của em này kể cả khi đã sang em khác). */
  const toast = useToast();
  const tc = tieuChiPhan(phan);
  const mot = tc.length && tc.every((x) => form.muc[x.khoa] === form.muc[tc[0].khoa]) ? form.muc[tc[0].khoa] ?? '' : '';
  const datCa = (m: MucBc) => {
    const truoc = { muc: form.muc, datSan: form.datSan };
    onDoi((f) => ({ ...f, muc: Object.fromEntries(tc.map((x) => [x.khoa, m])), datSan: [] }));
    if (tc.some((x) => truoc.muc[x.khoa] && truoc.muc[x.khoa] !== m)) {
      toast.hoanTac(t('Đã đặt cả {n} tiêu chí {muc} · {ten}', { n: tc.length, muc: nhanMucBc(m), ten: em.ten }),
        () => onDoi((f) => ({ ...f, muc: truoc.muc, datSan: truoc.datSan })), { key: `bc-ca-em:${em.id}` });
    }
  };
  return (
    <div className="min-w-0">
      {/* CV-6 (mockup d14): HV đang viết đã tô ở danh sách bên trái (✓ đủ / viền vàng nháp) — không lặp tên + nhãn ở đây; tên còn cho trình đọc màn. */}
      <h3 className="sr-only">{em.ten}{du ? ` · ${t('Đủ')}` : nhap ? ` · ${t('Nháp')}` : ''}</h3>
      {tabs}
      <fieldset disabled={chiDoc} className="m-0 min-w-0 border-0 p-0">
      {phan.coDiem && <DongDiem goc={em.goc} thang={thang} diemSua={form.diemSua} homNay={homNay} onDoi={(v) => onDoi((f) => ({ ...f, diemSua: v }))}
        boDiem={!!form.boDiem} onBoDiem={(v) => onDoi((f) => ({ ...f, boDiem: v }))} chiDoc={chiDoc} />}
      {tc.length > 1 && !chiDoc && (
        <div className="-mx-3 mt-3 flex flex-wrap items-center justify-between gap-x-3.5 gap-y-2 rounded-lg surface-2 px-3 py-2">
          <span id={`ca-em-${em.id}`} className="text-sm font-semibold text-slate-100">{t('Cả {n} tiêu chí', { n: tc.length })}</span>
          <DaiChon nhan={`ca-em-${em.id}`} ds={MUC_BC.map((m) => ({ k: m, chu: nhanMucBc(m), ten: nhanMucBc(m) }))} chon={mot} onChon={(k) => datCa(k as MucBc)} />
        </div>
      )}
      {phan.nhom.map((n, gi) => {
        const san = n.ds.some((x) => form.datSan.includes(x.khoa));
        return (
          <div key={gi} className="mt-3">
            <p className="m-0 mb-1 flex flex-wrap items-center gap-2">
              <span className="border-l-[3px] pl-2 text-[14px] font-bold text-slate-100" style={{ borderColor: 'var(--accent)' }}>{n.vi ? chuBc(n) : t('Tiêu chí')}</span>
              {san && dotTruoc && <span className="rounded surface-2 px-1.5 py-0.5 text-[12px] font-medium text-slate-400">{t('Đặt sẵn như {dot}', { dot: dotTruoc })}</span>}
            </p>
            {n.ds.map((x) => (
              <HangThang key={x.khoa} ten={chuBc(x)} muc={form.muc[x.khoa] ?? null} san={form.datSan.includes(x.khoa)} dotTruoc={dotTruoc} onChon={(m) => chonMuc(x.khoa, m)} />
            ))}
          </div>
        );
      })}
      </fieldset>
      <div className="mt-4">
        <label htmlFor={`bc-chu-${em.id}`} className="mb-1.5 block text-[14px] font-bold text-slate-100">{nhanOChu(phan)}</label>
        <textarea id={`bc-chu-${em.id}`} className="field !min-h-[132px] w-full leading-normal" rows={4} value={form.chu} readOnly={chiDoc}
          placeholder={chiDoc ? t('Chưa viết') : phan.khoa === 'chung' ? t('Viết cho phụ huynh: tình hình chung, ý thức, điều gia đình cần phối hợp') : t('Viết cho phụ huynh: HV cần cải thiện gì, ở nhà giúp thế nào')} onChange={(ev) => { const chu = ev.target.value; onDoi((f) => ({ ...f, chu })); }} onBlur={onRoiChu} />
        {/* N120: nút Dịch cho chữ ĐÃ LƯU (máy chủ đọc chữ trong DB) — đang gõ khác bản lưu thì ẩn, không dịch chữ cũ. */}
        {em.banGhi?.id && form.chu === em.banGhi.chu && (
          <div className="mt-1 text-sm text-slate-300"><ChuDich anGoc chu={em.banGhi.chu} nguon={{ bang: 'bao_cao_ph', id: em.banGhi.id, cot: 'chu' }} /></div>
        )}
      </div>
    </div>
  );
}

/** Hàng một tiêu chí: tên + nhóm radio 5 mức (roving tabindex; ← → / phím 1–5). Đặt sẵn = viền đứt; còn trống = chấm vàng + viền nhóm vàng. */
export function HangThang({ ten, muc, san, dotTruoc, onChon }: { ten: string; muc: MucBc | null; san: boolean; dotTruoc: string | null; onChon: (m: MucBc) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const phim = (ev: KeyboardEvent<HTMLSpanElement>) => {
    const so = Number(ev.key);
    const i = muc ? MUC_BC.indexOf(muc) : -1;
    let j: number | null = null;
    if (so >= 1 && so <= MUC_BC.length) j = so - 1;
    else if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') j = Math.min(MUC_BC.length - 1, i + 1);
    else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') j = Math.max(0, i < 0 ? 0 : i - 1);
    if (j === null) return;
    ev.preventDefault();
    onChon(MUC_BC[j]);
    ref.current?.querySelectorAll<HTMLElement>('[role="radio"]')[j]?.focus();
  };
  const id = useRef(`tc-${Math.random().toString(36).slice(2)}`).current;
  return (
    /* CV-6 (mockup v30 d14): tên tiêu chí TRÊN, dải 5 mức hết bề ngang dưới. */
    <div className="grid gap-1.5 py-1.5">
      {/* BC-PH-KY-NANG (chủ SP 28/11 "không cần chữ 'nên chọn', có dấu vàng ở đầu là được"): mức không bắt buộc — ô chưa chọn chỉ có chấm vàng đầu dòng
          (nhãn đọc màn hình + title "nên chọn", không chỉ bằng màu); không đỏ, không chặn lưu. */}
      <span id={id} className="text-sm leading-[1.45] text-slate-100">{!muc && <span role="img" aria-label={t('nên chọn')} title={t('nên chọn')} className="mr-1.5 align-[2px] text-[12px] leading-none text-soon">●</span>}{ten}</span>
      <span ref={ref} role="radiogroup" aria-labelledby={id} onKeyDown={phim} className={`thang-bc rong${muc ? '' : ' trong'}`}>
        {MUC_BC.map((m, k) => {
          const on = muc === m;
          return (
            <button key={m} type="button" role="radio" aria-checked={on} tabIndex={on || (!muc && k === 0) ? 0 : -1} aria-keyshortcuts={String(k + 1)}
              className={on && san ? 'san' : undefined} aria-description={on && san && dotTruoc ? t('như {dot}', { dot: dotTruoc }) : undefined}
              data-chu={nhanMucBc(m)} onClick={() => onChon(m)}>{nhanMucBc(m)}</button>
          );
        })}
      </span>
    </div>
  );
}

/** Dòng Điểm: "✓ 6.5 · MT4 · W3 NOV · Sửa"; đã sửa: "✗ 6.0 · đã sửa · gốc 6.5 · Về điểm gốc"; ô sửa tại chỗ (Enter / rời ô lưu, sai thì viền đỏ, không lưu). */
/** BCPH-PDF: FT sửa được thành CHỮ tự do ("6.5 - 7.0", như mẫu PDF) — in nguyên chữ, không tô ✓ / ✗; chữ số vẫn kiểm band. */
/** BC-PH-KY-NANG (chủ SP 28/11 "lựa chọn không ghi / để lại điểm"): ô tick "Ghi điểm vào báo cáo" ở mép phải dòng Điểm — bỏ tick thì tệp xuất để trống ô điểm em này. */
function DongDiem({ goc, thang, diemSua, homNay, onDoi, boDiem, onBoDiem, chiDoc = false }: {
  goc: DiemGocBc | null; thang: boolean; diemSua: number | string | null; homNay: string; onDoi: (v: number | string | null) => void; boDiem: boolean; onBoDiem: (v: boolean) => void; chiDoc?: boolean;
}) {
  const [sua, setSua] = useState(false);
  const [chu, setChu] = useState('');
  const [loi, setLoi] = useState<string | null>(null);
  const tong = goc?.tong ?? null;
  /* RA-LOI-0611: chưa có điểm gốc → theo loại đợt (lớp thường không có điểm bài thì máy chủ không cho sửa tay — trước hiện "Sửa", lưu là lỗi mãi). */
  const ft = goc ? goc.tong == null : thang;
  const laChu = typeof diemSua === 'string';
  const so = laChu ? null : diemSua ?? goc?.so ?? null;
  const chuSo = (v: number) => (ft ? fmtBand(v) : String(v));
  const xong = () => {
    const { gt, loi: l } = docDiemSua(chu, ft, tong);
    if (l) { setLoi(l); return; }
    setSua(false); setLoi(null);
    onDoi(gt === goc?.so ? null : gt);
  };
  const coTheSua = thang || tong != null;   // RA-LOI-0611: đúng luật máy chủ (đợt tháng, hoặc có tổng điểm bài)
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="w-14 text-[13px] font-medium text-slate-400">{t('Điểm')}</span>
      {sua ? (
        <span className="inline-flex flex-col">
          <span className="inline-flex items-center gap-1.5">
            <input autoFocus className={`field h-9 tabular-nums ${ft ? 'w-28' : 'w-20'} ${loi ? '!border-bad' : ''}`} inputMode={ft ? 'text' : 'decimal'} aria-label={t('Điểm')} aria-invalid={!!loi}
              maxLength={ft ? DIEM_CHU_TOI_DA : 6} placeholder={ft ? '6.5 - 7.0' : undefined}
              value={chu} onChange={(ev) => { setChu(ev.target.value); setLoi(null); }} onBlur={xong}
              onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); xong(); } if (ev.key === 'Escape') { ev.stopPropagation(); setSua(false); setLoi(null); } }} />
            {!ft && <span className="text-sm text-slate-400">/{tong}</span>}
          </span>
          {loi && <span role="alert" className="mt-0.5 text-[12px] font-semibold text-bad">{loi}</span>}
        </span>
      ) : laChu ? <ODiem kieu="doc" so={diemSua as string} kq={null} nhan={t('Điểm')} />
        : so == null ? <span className="text-sm text-slate-500">{t('Chưa có điểm')}</span>
        : <ODiem kieu={ft ? 'doc' : 'ti-le'} so={chuSo(so)} tong={tong ?? undefined} kq={kqDiemBc(so, goc)} nhan={t('Điểm')} />}
      {!sua && diemSua != null && goc && <span className="rounded surface-2 px-1.5 py-0.5 text-[12px] font-medium text-slate-400">{t('đã sửa · gốc {so}', { so: chuSo(goc.so) })}</span>}
      {!sua && diemSua == null && goc && <span className="rounded surface-2 px-1.5 py-0.5 text-[12px] font-semibold text-slate-300">{goc.luot}{goc.tuan ? ` · ${tuanLich(goc.tuan, homNay)}` : ''}</span>}
      {!sua && coTheSua && !chiDoc && (diemSua != null && goc
        ? <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0" onClick={() => onDoi(null)}>{t('Về điểm gốc')}</button>
        : <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0" onClick={() => { setChu(laChu ? diemSua as string : so == null ? '' : chuSo(so)); setSua(true); }}>{t('Sửa')}</button>)}
      <label className="ml-auto inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-[13px] text-slate-300 sm:min-h-0">
        <input type="checkbox" className="h-4 w-4" checked={!boDiem} onChange={(ev) => onBoDiem(!ev.target.checked)} />{t('Ghi điểm vào báo cáo')}
      </label>
    </div>
  );
}

// ---------------------------------------------------------------- lịch sử một ô

/** Ảnh một ô máy chủ ghi ở `bao_cao_ph_ls` (null = chưa có / đã xoá dòng). */
type AnhBc = { muc: Record<string, MucBc>; chu: string; diemSua: number | string | null; boDiem: boolean; du: boolean } | null;
type DongLsBc = { id: number; luc: string; nguoi: string | null; kieu: 'luu' | 'dat_nhanh' | 'hoan_dat_nhanh'; truoc: AnhBc; sau: AnhBc };

/** Hai ảnh → các trường đổi "trước → sau" (tiêu chí · điểm · ghi điểm · ô chữ · đủ / nháp); không đổi gì → []. */
function doiBc(phan: PhanBc, a: AnhBc, b: AnhBc): Truong[] {
  const out: Truong[] = [];
  const them = (ten: string, cu: string | null, moi: string | null) => { if (cu !== moi) out.push({ ten, cu, moi }); };
  for (const x of tieuChiPhan(phan)) {
    const m = (v: AnhBc) => (v?.muc[x.khoa] ? nhanMucBc(v.muc[x.khoa]) : null);
    them(chuBc(x), m(a), m(b));
  }
  if (phan.coDiem) {
    /* Chưa có bài = mặc định (điểm gốc, có ghi điểm) — dòng đầu chỉ hiện cái người viết đổi khỏi mặc định. */
    const d = (v: AnhBc) => (v?.diemSua == null ? t('điểm gốc') : String(v.diemSua));
    them(t('Điểm'), d(a), d(b));
    them(t('Ghi điểm vào báo cáo'), a?.boDiem ? t('Không') : t('Có'), b?.boDiem ? t('Không') : t('Có'));
  }
  them(nhanOChu(phan), a?.chu.trim() ? a.chu : null, b?.chu.trim() ? b.chu : null);
  const tt = (v: AnhBc) => (!v ? t('Chưa viết') : v.du ? t('Đủ') : t('Nháp'));
  them(t('Trạng thái'), tt(a), tt(b));
  return out;
}

/**
 * N172 (chủ SP 08/12 "vẫn cần phải có phần lịch sử"): lịch sử MỘT ô (đợt, em, phần) dưới form — gập "Lịch sử" (cùng khuôn `LichSuGap` · `.ls-ds` · `CacTruong`),
 * CHỈ nạp khi mở (danh sách / mở panel 0 request thêm); đang mở mà vừa lưu (`luc` đổi) thì đọc lại.
 */
function LichSuO({ lopId, dot, phan, emId, luc }: { lopId: number; dot: string; phan: PhanBc; emId: number; luc: string | null }) {
  const [mo, setMo] = useState(false);
  const { data, error, reload } = useApi<{ dong: DongLsBc[] }>(
    mo ? `/classes/${lopId}/bao-cao-ph/lich-su?dot=${encodeURIComponent(dot)}&phan=${encodeURIComponent(phan.khoa)}&em=${emId}` : null, [mo, luc]);
  const dong = (data?.dong ?? []).map((d) => ({ ...d, truong: doiBc(phan, d.truoc, d.sau) })).filter((d) => d.truong.length);
  return (
    <LichSuGap so={null} onMo={setMo}>
      {error ? <div className="px-3 py-2"><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></div>
        : !data ? <div className="px-3 py-2"><Skeleton rows={2} /></div>
        : !dong.length ? <p className="ls-rong">{t('Chưa có thay đổi nào.')}</p>
        : (
          <ul className="ls-ds">
            {dong.map((d) => (
              <li key={d.id}>
                <time>{lucNgan(d.luc)}</time>
                <div className="min-w-0 break-words">
                  <span className="ai">{d.nguoi ?? '—'}</span>
                  {d.kieu !== 'luu' && <span className="phu">{d.kieu === 'dat_nhanh' ? t('Đặt nhanh') : t('Hoàn tác đặt nhanh')}</span>}
                  <CacTruong ds={d.truong} />
                </div>
                <span />
              </li>
            ))}
          </ul>
        )}
    </LichSuGap>
  );
}
