import { useEffect, useRef, useState } from 'react';
import { api, ApiError, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { KhungPanel, NutTiep } from '../../ui/KhungPanel.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { IconKhoa } from '../../ui/BieuTuong.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { BAC_0_NHAN, CHU_TOI_THIEU, dsLoi, BAC_REPORT_TIEP, kindCuaBac, luuRoiTiep, nhanLoaiXuLy, thangCua, ngayNgan, quyCheKhaiBac, bacDu } from '@shared/domain/index.ts';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { dich, dichChu, t } from '@shared/i18n/index.ts';
import { lamMoiYThucCua, type BangLo, type EmLo, type KqEm } from './kieu.ts';

/**
 * Rà #408: một lời gọi phải xong trong ~7,5 s (Netlify) — chia HV thành lô nhỏ, gửi lần lượt, tự gửi tiếp (áp ngay ~6 câu SQL / HV; gửi Head duyệt tốn hơn).
 * Lời gọi hỏng (mạng, 503) thì dừng; HV chưa gửi vẫn còn để Thử lại.
 */
const CO_LO = { guiDuyet: 4, apNgay: 12 };
async function guiTheoLo(ids: readonly number[], co: number, gui: (lo: number[]) => Promise<{ em: KqEm[] }>, moiLo: (em: KqEm[]) => void) {
  for (let i = 0; i < ids.length; i += co) moiLo((await gui(ids.slice(i, i + co))).em);
}
/** Tên bậc khai theo thang của HV (N568: RF có thang riêng). */
export const tenBacKhai = (b: number, rf: boolean) => (b === 0 ? BAC_0_NHAN : nhanLoaiXuLy(kindCuaBac(b, rf)));
/** Bậc khai được: 0 "Chưa có xử lý vi phạm" + các bậc mạch chính của thang HV (khai tối đa WL 2). `dang` = bậc HV đang có: đã quá WL2 thì thêm chip của đúng bậc đó, để chỉ sửa ngày / tháng. */
type BacChon = { bac: number; ten: string };
export const bacChon = (rf: boolean, dang = 0): BacChon[] =>
  [0, ...thangCua(rf).map((x) => x.bac), ...(dang >= BAC_REPORT_TIEP ? [dang] : [])].map((bac) => ({ bac, ten: dich(tenBacKhai(bac, rf)) }));
/** "Đặt bậc" cho HV đã tick: có cả hai thang thì chỉ các bậc chung, tên khác nhau ghi cả hai ("RP 1.1 / RP1"). */
const bacChonChung = (em: readonly EmLo[]): BacChon[] => (em.every((e) => e.rf === em[0]?.rf) ? bacChon(!!em[0]?.rf)
  : bacChon(true).map((x) => { const thuong = dich(tenBacKhai(x.bac, false)); return { bac: x.bac, ten: thuong === x.ten ? x.ten : `${thuong} / ${x.ten}` }; }));
/** Bậc để so và đánh dấu ở dòng HV: đã khai → bậc ĐANG CÓ (Đợt 69: bậc khai lúc đầu mà lưu lại là mất các lần xử lý sau đó); chưa khai → null. */
const bacCo = (e: EmLo): number | null => (e.capBac.khai === null ? null : e.bac);
/** MOCKUP-1111 màn 2: chữ trên chip; bậc 0 ghi "Không" (tên đủ ở `title`), bậc khác một tên (N346). */
export const nganBac = (b: number, rf: boolean) => (b === 0 ? t('Không') : dich(tenBacKhai(b, rf)));

/**
 * KHAI / SỬA CẤP BẬC THEO LỚP — KHAI-BAC-LO (mockup `thiet-ke/v7/khai-bac-lo.html`, chủ SP duyệt 28/10): MỘT bảng mọi em (hoặc các em đã chọn),
 * "Chọn tất cả" một chạm + "Áp bậc … → Áp cho n em" (ô tick CHỈ để Áp), ô Bậc mới mỗi dòng sửa riêng được, tháng (mặc định tháng này) + ghi chú
 * chung TUỲ CHỌN, MỘT nút Lưu. Lưu theo ô Bậc mới ("— giữ nguyên —" không gửi). Sau lưu: "✓ Đã lưu n em · Hoàn tác" (cả lô), panel dùng tiếp;
 * em lỗi báo riêng dòng đó (dữ liệu mới cho thấy em đã khoá → dòng khoá kèm lý do). Quyền do máy chủ quyết (`capBac.duoc` / `lyDo`).
 * N70 (chủ SP 24/11): ô thời điểm nhận NGÀY hoặc THÁNG. GVCN (`!laQl`): em chưa khai lưu là áp ngay, em ĐÃ KHAI → gửi Head duyệt từng em (ghi chú chung = lý do,
 * bắt buộc); sau lưu "n em đã lưu · m em gửi Head duyệt", Hoàn tác đảo phần đã áp + rút phần đã gửi. Head / Quản trị lưu là áp ngay như cũ.
 */
export function KhaiBacLoPanel({ classId, lop, han, studentIds, onClose, onDone, onTiep = null, tenViec }: {
  classId: number; lop?: string | null; han?: string | null;
  /** K2-18: mở từ dòng Công việc → tiêu đề = tên việc (một tên với dòng). */
  tenViec?: string;
  /** Em đã chọn (Chọn nhiều); null = mọi em của lớp. */
  studentIds: number[] | null;
  onClose: () => void; onDone?: () => void;
  /** Việc kế ở danh sách Công việc (GD-4d) — có thì chân thêm "Lưu · việc tiếp ›". */
  onTiep?: (() => void) | null;
}) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const { data, error, reload } = useApi<BangLo>(`/classes/${classId}/y-thuc/lo`, [classId]);
  const [tick, setTick] = useState<Set<number>>(new Set());
  const [loc, setLoc] = useState<'tat' | 'chua' | 'co'>('tat');
  const [bacMoi, setBacMoi] = useState<Record<number, number>>({});
  const [rieng, setRieng] = useState<Set<number>>(new Set());
  const [thang, setThang] = useState(homNay ? homNay.slice(0, 7) : '');
  /* Ô tháng mặc định tháng này cho em KHAI MỚI; em đã khai giữ tháng cũ trừ khi người dùng chạm ô tháng (rà KHAI-BAC-LO: không đè tháng cũ). */
  const [thangCham, setThangCham] = useState(false);
  const [kqHoanTac, setKqHoanTac] = useState<Map<number, KqEm>>(new Map());
  const [ghiChu, setGhiChu] = useState('');
  const [busy, setBusy] = useState(false);
  const [loiLuu, setLoiLuu] = useState<string | null>(null);
  const [kq, setKq] = useState<Map<number, KqEm>>(new Map());
  /* Lô vừa lưu (em ok + bậc trước) — Hoàn tác cả lô. */
  const [loVua, setLoVua] = useState<KqEm[]>([]);
  const tatCaRef = useRef<HTMLInputElement>(null);
  const lf = useLoiForm();
  useEffect(() => { if (!thang && homNay) setThang(homNay.slice(0, 7)); }, [homNay]);

  const tieuDe = tenViec ?? t('Xác nhận / sửa cấp bậc vi phạm');
  const ds: EmLo[] = data ? (studentIds ? data.em.filter((e) => studentIds.includes(e.studentId)) : data.em) : [];
  const duoc = ds.filter((e) => e.capBac.duoc);
  const tickDuoc = duoc.filter((e) => tick.has(e.studentId)).length;
  useEffect(() => {
    if (tatCaRef.current) tatCaRef.current.indeterminate = tickDuoc > 0 && tickDuoc < duoc.length;
  });
  /* R4 P7: đầu panel dựng từ props (hạn · lớp) ngay lúc tải / lỗi; lỗi tải có Thử lại. */
  const dauTai = { loai: t('Việc · Ý thức & Phối hợp'), han: han ? <ChipHan loai="xu-ly-vi-pham" han={han} /> : undefined, dong2: [lop ?? null] };
  if (error) return <KhungPanel hd="xu-ly-vi-pham" tieuDe={tieuDe} dau={dauTai} onDong={onClose}><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></KhungPanel>;
  if (!data) return <KhungPanel hd="xu-ly-vi-pham" tieuDe={tieuDe} dau={dauTai} onDong={onClose}><div className="pt-3"><Skeleton rows={4} /></div></KhungPanel>;

  /* Em gửi = em làm được, có ô Bậc mới khác bậc đang có. */
  const gui = duoc.filter((e) => bacMoi[e.studentId] !== undefined && bacMoi[e.studentId] !== bacCo(e));
  /* N70: GVCN đổi bậc em ĐÃ KHAI, N580: hoặc khai lần đầu thấp hơn bậc đang có = gửi Head duyệt (không áp ngay) — cần lý do ở ô ghi chú chung. */
  const soGuiDuyet = data.laQl ? 0 : gui.filter((e) => e.capBac.khai !== null || bacMoi[e.studentId] < e.bac).length;
  const soKhoa = ds.filter((e) => e.capBac.lyDo).length;
  const chiDoc = !!data && !duoc.length;   // máy chủ báo không khai được cho HV nào → chỉ đọc
  const soOk = loVua.length;
  const soLoi = [...kq.values()].filter((x) => !x.ok).length;
  const boKq = (ids: Iterable<number>) => setKq((m) => { const n = new Map(m); for (const sid of ids) n.delete(sid); return n; });

  const doiTick = (sid: number) => setTick((s) => { const n = new Set(s); if (n.has(sid)) n.delete(sid); else n.add(sid); return n; });
  const tickHet = () => setTick(tickDuoc === duoc.length ? new Set() : new Set(duoc.map((e) => e.studentId)));
  const chonRieng = (sid: number, v: string) => {
    setBacMoi((b) => { const n = { ...b }; if (v === '') delete n[sid]; else n[sid] = Number(v); return n; });
    setRieng((r) => { const n = new Set(r); if (v === '') n.delete(sid); else n.add(sid); return n; });
    boKq([sid]);
  };

  /* Luật N1: bấm Lưu khi chưa đổi em nào → báo còn thiếu "Bậc mới" (không tắt nút im lặng). */
  const loi = dsLoi([{ khoa: 'bac', nhan: t('Bậc mới'), chon: true }, ...(soGuiDuyet ? [{ khoa: 'ghiChu', nhan: t('Lý do sửa'), toiThieu: CHU_TOI_THIEU }] : [])],
    { bac: gui.length ? 'co' : '', ghiChu });
  /** true = mọi em gửi đều lưu được (Lưu · việc tiếp › mới sang việc kế; có em lỗi thì ở lại). */
  const luu = async (): Promise<boolean> => {
    lf.bam();
    if (loi.length) return false;
    setBusy(true); setLoiLuu(null);
    const ids = gui.map((e) => e.studentId);
    const daGui = new Map(gui.map((e) => [e.studentId, bacMoi[e.studentId]]));
    /* Tháng từng em: bậc 0 không gắn tháng · em khai mới lấy ô tháng · em đã khai chỉ khi người dùng chạm ô tháng (không gửi = giữ tháng cũ). */
    const thangCua = (e: EmLo) => (daGui.get(e.studentId) === 0 ? null : e.capBac.khai === null || thangCham ? thang || null : undefined);
    const theoId = new Map(gui.map((e) => [e.studentId, e]));
    const okMoi: KqEm[] = [];
    setKqHoanTac(new Map());
    try {
      /* N70: em gửi Head duyệt tốn nhiều câu hơn em áp ngay (thẻ + chuông Head) → lô nhỏ hơn để một lời gọi vừa giờ Netlify. */
      await guiTheoLo(ids, soGuiDuyet ? CO_LO.guiDuyet : CO_LO.apNgay, (lo) => api.post<{ em: KqEm[] }>(`/classes/${classId}/y-thuc/lo/cap-bac`, {
        /* PR-11 (B4-11): `luc` = mốc khai, `bacDangCo` = bậc đang thấy — người khác vừa khai em đó thì máy chủ trả 409 cho riêng em đó, không đè. */
        em: lo.map((sid) => ({ studentId: sid, bac: daGui.get(sid), thang: thangCua(theoId.get(sid)!), luc: theoId.get(sid)!.capBac.luc, bacDangCo: theoId.get(sid)!.bac })), ghiChu: ghiChu.trim() || undefined,
      }), (em) => {
        okMoi.push(...em.filter((x) => x.ok));
        setKq((m) => { const n = new Map(m); for (const x of em) n.set(x.studentId, x); return n; });
        const xong = new Set(em.filter((x) => x.ok).map((x) => x.studentId));
        /* Chỉ xoá ô bậc khi vẫn đúng giá trị đã gửi — người dùng đổi lại trong lúc đang gửi thì giữ lần đổi đó. */
        setBacMoi((b) => { const n = { ...b }; for (const sid of xong) if (n[sid] === daGui.get(sid)) delete n[sid]; return n; });
        setRieng((r) => { const n = new Set(r); for (const sid of xong) n.delete(sid); return n; });
        setTick((s) => { const n = new Set(s); for (const sid of xong) n.delete(sid); return n; });
      });
    } catch (e: any) {
      setLoiLuu(e instanceof ApiError ? dich(e.message) : String(e?.message ?? e));
    } finally {
      setBusy(false);
      if (okMoi.length) { setLoVua(okMoi); onDone?.(); lamMoiYThucCua({ classId }); if (okMoi.some((x) => x.guiDuyet || theoId.get(x.studentId)?.capBac.cho)) invalidate('/yeu-cau'); reload(); }
      if (okMoi.length === ids.length) lf.datLai();   // lưu hết → bỏ "Còn n ô cần sửa" của lần bấm trước (ô Bậc mới đã trống đúng nghĩa)
    }
    return okMoi.length === ids.length;
  };

  /* Hoàn tác cả lô: mỗi em về bậc trước — máy chủ chỉ trả khi bậc vẫn là bậc vừa lưu. */
  const hoanTac = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ em: KqEm[] }>(`/classes/${classId}/y-thuc/lo/cap-bac/hoan-tac`, {
        /* N70: em vừa gửi Head duyệt → rút đúng thẻ đó; em đã áp → về bậc trước. */
        em: loVua.map((x) => (x.guiDuyet ? { studentId: x.studentId, ycId: x.ycId } : { studentId: x.studentId, bac: x.bac, truoc: x.truoc ?? null })),
      });
      const hong = r.em.filter((x) => !x.ok);
      setLoVua([]); setKq(new Map()); setKqHoanTac(new Map(hong.map((x) => [x.studentId, x])));
      onDone?.(); lamMoiYThucCua({ classId }); invalidate('/yeu-cau'); reload();
      if (hong.length) toast.push('error', t('{n} HV chưa hoàn tác được — thử lại.', { n: hong.length }));
      else toast.push('ok', t('Đã hoàn tác'));
    } catch (e: any) {
      toast.push('error', e instanceof ApiError ? dich(e.message) : String(e?.message ?? e));
    } finally { setBusy(false); }
  };

  const daAp = loVua.filter((x) => !x.guiDuyet);
  const soGui = loVua.length - daAp.length;
  const tomTatOk = () => {
    const dem = new Map<string, number>();
    for (const x of daAp) dem.set(x.nhan ?? '', (dem.get(x.nhan ?? '') ?? 0) + 1);
    return [...dem].map(([nhan, n]) => t('{nhan} ({n} HV)', { nhan: dich(nhan), n })).join(' · ');
  };
  /* Mockup: khoá một dòng ngay chỗ chọn — "Nhờ QL sửa" (có xử lý trên web) / "Chỉ QL sửa" (đã khai); lý do đủ ở `title`. */
  /* N66: khoá chỉ còn khi em chưa có lộ trình (khai / sửa mọi lúc). */
  const lyDoKhoa = (e: EmLo) => (e.capBac.lyDo ? dichChu(e.capBac.lyDo) : t('chưa có lộ trình'));
  /** Hiện tại MỘT dòng: bậc · nguồn ngắn; đang đổi em đã có bậc → "R2 → R1 ↓". Chưa khai mà đổi → giữ "Chưa khai" (chip nền đặc đã nói). */
  const hienTai = (e: EmLo, doi: boolean) => {
    const cu = bacCo(e) ?? (e.bac || null), ngan = (b: number) => nganBac(b, e.rf);   // chưa khai mà đã có bậc nhờ lần xử lý cũng có "từ bậc nào"
    if (doi && cu !== null) return `${ngan(cu)} → ${ngan(bacMoi[e.studentId])}${bacMoi[e.studentId] < cu ? ' ↓' : ''}`;
    if (cu !== null && e.capBac.cho) return `${ngan(cu)} · ${t('chờ duyệt {bac}', { bac: ngan(e.capBac.cho.bac) })}`;   // N70
    /* Bậc tới bằng lần xử lý sau lúc khai thì nguồn là "trên web", không phải ngày khai. */
    return cu !== null && cu === e.capBac.khai ? `${ngan(cu)}${e.capBac.luc ? ` · ${t('khai {ngay}', { ngay: ngayNgan(e.capBac.luc) })}` : ''}`
      : e.bacNhan ? `${bacDu(dich(e.bacNhan))} · ${t('trên web')}` : t('Chưa khai');
  };
  const coXuLy = (e: EmLo) => e.capBac.khai !== null || !!e.bacNhan;
  const dsLoc = loc === 'chua' ? ds.filter((e) => !coXuLy(e)) : loc === 'co' ? ds.filter(coXuLy) : ds;
  const duocLoc = dsLoc.filter((e) => e.capBac.duoc);
  const tickLoc = duocLoc.filter((e) => tick.has(e.studentId)).length;
  /* "Đặt bậc": bấm chip là áp ngay cho các em đã tick (bỏ bước "Áp cho n em"); thanh không giữ chip sáng — bấm lại không đè em đã sửa riêng. */
  const datBac = (b: number) => {
    const ids = duoc.filter((e) => tick.has(e.studentId)).map((e) => e.studentId);
    setBacMoi((m) => { const n = { ...m }; for (const sid of ids) n[sid] = b; return n; });
    setRieng((r) => { const n = new Set(r); for (const sid of ids) n.delete(sid); return n; });
    boKq(ids);
  };
  const chonMot = (e: EmLo, b: number) => chonRieng(e.studentId, bacMoi[e.studentId] === b ? '' : String(b));
  const chiaBac = [...[...gui].sort((a, b) => bacMoi[a.studentId] - bacMoi[b.studentId])
    .reduce((m, e) => { const ten = nganBac(bacMoi[e.studentId], e.rf); return m.set(ten, (m.get(ten) ?? 0) + 1); }, new Map<string, number>())].map(([ten, n]) => `${n} ${ten}`).join(' · ');
  const soHa = gui.filter((e) => bacMoi[e.studentId] < e.bac).length;
  const nutLoc = (k: typeof loc, nhan: string, n: number) => (
    <button type="button" aria-pressed={loc === k} onClick={() => setLoc(k)}
      className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap border-0 px-3 text-[13px] sm:min-h-[32px] ${loc === k ? 'bg-[color:var(--accent-soft)] font-bold text-slate-100 shadow-[inset_0_-2px_0_var(--accent)]' : 'bg-transparent font-medium text-dim'}`}>
      {nhan} <span className="text-xs tabular-nums text-faint">{n}</span>
    </button>
  );

  /* N70: mọi em đổi đều là em đã khai (GVCN) → nút nói đúng việc "Gửi Head duyệt". */
  const nhanLuu = !gui.length ? t('Lưu') : soGuiDuyet === gui.length ? t('Gửi Head duyệt · {n} HV', { n: gui.length }) : t('Lưu · {n} HV', { n: gui.length });
  /* L08 (T4), N346: bảy chip tên mới ("RP 2.1 + M") rộng 416 px; điểm gãy 800 px giữ cột tên ≥ 170 px (panel 768 px ở màn 1280 thì chip xuống hàng hai). */
  const COT = '[@container(min-width:800px)]:grid-cols-[28px_minmax(0,1fr)_150px_418px] [@container(min-width:800px)]:items-center';
  return (
    <KhungPanel hd="xu-ly-vi-pham" tieuDe={tieuDe} onDong={onClose} rong="rong" quyChe={duoc.length ? quyCheKhaiBac() : null}
      dau={{ loai: han ? t('Việc · Ý thức & Phối hợp') : undefined, han: han ? <ChipHan loai="xu-ly-vi-pham" han={han} /> : undefined,
        /* K6-09: bỏ NutLuat ở đầu — L15 không vẽ ⓘ trong panel nên chỉ còn dấu "·" thừa; giải thích bậc ở "?" Quy chế (`quyChe`). */
        dong2: [lop ?? data.classCode, t('{n} HV', { n: ds.length })] }}
      chan={chiDoc ? { chinh: onTiep ? <NutTiep onClick={onTiep} /> : undefined } : {
        daSua: gui.length > 0,
        conThieu: lf.conThieu(loi),
        trai: busy ? <span role="status" className="text-[13px] text-dim">{t('Đang lưu…')}</span>
          : loiLuu ? <span role="alert" className="text-[13px] font-semibold text-bad">{loiLuu}</span>
          : gui.length ? (
            <span className="flex flex-wrap items-center gap-x-2 text-[13px] text-dim">
              <b className="font-semibold text-slate-100">{t('Đổi {n} HV', { n: gui.length })}</b><span>{chiaBac}</span>
              {soHa > 0 && <span className="font-semibold text-soon">· {t('{n} HV hạ bậc', { n: soHa })}</span>}
              {soGuiDuyet > 0 && <span className="font-semibold text-slate-100">· {t('{n} HV gửi Head duyệt', { n: soGuiDuyet })}</span>}
            </span>
          ) : <span className="text-[13px] text-dim">{t('Chưa đổi HV nào')}{soKhoa ? ` · ${t('{n} HV chưa có lộ trình', { n: soKhoa })}` : ''}</span>,
        /* GD-4d (lời 36, dòng 40c ⓪): còn việc kế + người xem khai được → Lưu · "Lưu · việc tiếp ›";
           đã lưu hết, không còn em đổi → "Việc tiếp ›". Không có việc kế → như cũ. */
        ...(onTiep && duoc.length ? {
          phu: <button type="button" data-nut-luu className="btn min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void luu()}>
            {nhanLuu}</button>,
          chinh: !gui.length && soOk > 0
            ? <NutTiep onClick={onTiep} />
            : <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void luuRoiTiep(luu, onTiep)}>{t('Lưu · việc tiếp ›')}</button>,
        } : {
          chinh: (
            <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void luu()}>
              {nhanLuu}</button>
          ),
        }),
      }}>
      <div className="-mx-4 [container-type:inline-size] sm:-mx-5">
        {soOk > 0 && (
          <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b bg-ok-bg px-4 py-2.5 text-[13px] font-semibold text-ok border-ok-line sm:px-5">
            <span>✓ {!soGui ? t('Đã lưu {n} HV: {tom}', { n: soOk, tom: tomTatOk() })
              : daAp.length ? t('{n} HV đã lưu · {m} HV gửi Head duyệt', { n: daAp.length, m: soGui }) : t('{m} HV đã gửi Head duyệt', { m: soGui })}</span>
            <button type="button" className="link min-h-[44px] border-0 bg-transparent p-0 text-[13px] font-semibold appearance-none sm:min-h-0" disabled={busy} onClick={() => void hoanTac()}>{t('Hoàn tác')}</button>
            {soLoi > 0 && <span className="font-normal text-bad">{t('{n} HV chưa lưu', { n: soLoi })}</span>}
          </div>
        )}
        {/* Tháng + ghi chú chung — một hàng đầu panel (375: nhãn cột 96 px thẳng hàng). */}
        {!chiDoc && <div className="surface-2 flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-3 text-[13px] sm:px-5" style={{ borderColor: 'var(--line)' }}>
          <span className="grid grid-cols-[132px_auto] items-center font-semibold text-dim max-sm:w-full sm:inline-flex sm:gap-2"><span className="whitespace-nowrap">{t('Ngày / tháng xử lý')}</span>
            <ONgay kieu="ngay-hoac-thang" value={thang} onChange={(v) => { setThang(v); setThangCham(true); }} toiDa={homNay || null} goiY={t('dd/mm/yyyy hoặc mm/yyyy')} ariaLabel={t('Ngày / tháng xử lý')} gon />
          </span>
          <label className="grid min-w-0 flex-[1_1_14rem] grid-cols-[132px_minmax(0,1fr)] items-center font-semibold text-dim sm:flex sm:gap-2">
            {/* N70: GVCN đổi bậc em đã khai → ô này là lý do gửi Head, bắt buộc. */}
            <span className="whitespace-nowrap">{t('Ghi chú chung')}{soGuiDuyet > 0 && <><span aria-hidden className="text-bad"> *</span><span className="sr-only"> {t('(bắt buộc)')}</span></>}</span>
            <input className={`field min-h-[44px] min-w-0 flex-1 py-1 text-[13px] font-normal sm:min-h-0${lf.loiCua(loi, 'ghiChu') ? ' border-late' : ''}`} value={ghiChu} maxLength={500}
              onChange={(e) => setGhiChu(e.target.value)} {...lf.o(loi, 'ghiChu')}
              placeholder={soGuiDuyet > 0 ? t('Lý do sửa — Head đọc để duyệt') : t('Tuỳ chọn')} aria-label={t('Ghi chú chung')} />
          </label>
        </div>}
        {/* Hàng công cụ (ngoài tiêu đề cột — G9): chưa tick → Chọn tất cả + lọc; có tick → "n em đã chọn · Đặt bậc [chip]". */}
        {tickDuoc > 0 ? (
          <div className="group/dong flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-[color:var(--accent-soft)] px-4 py-2.5 sm:px-5" style={{ borderColor: 'var(--accent)' }}>
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-bold sm:min-h-0">
              <input ref={tatCaRef} type="checkbox" className="h-4 w-4" checked onChange={() => setTick(new Set())} aria-label={t('Bỏ chọn')} />
              {t('{n} HV đã chọn', { n: tickDuoc })}
            </label>
            <span className="text-[13px] font-semibold text-dim">{t('Đặt bậc')}</span>
            <span className="max-sm:w-full">{<ChipBac ds={bacChonChung(duoc.filter((e) => tick.has(e.studentId)))} chon={undefined} cu={null} onPick={datBac} nhan={t('Đặt bậc cho các HV đã chọn')} />}</span>
            <button type="button" className="link ml-auto min-h-[44px] border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0" onClick={() => setTick(new Set())}>{t('Bỏ chọn')}</button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2.5 sm:px-5" style={{ borderColor: 'var(--line)' }}>
            {/* N236: không em nào chọn được (lọc rỗng / đều khoá) → không ô "Chọn tất cả" (không ô xám). */}
            {duocLoc.length > 0 && <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-semibold sm:min-h-0">
              <input ref={tatCaRef} type="checkbox" className="h-4 w-4" checked={false}
                onChange={() => setTick(new Set(duocLoc.map((e) => e.studentId)))} />
              {loc === 'tat' ? t('Chọn tất cả') : t('Chọn {n} HV đang lọc', { n: duocLoc.length })}
            </label>}
            <span role="group" aria-label={t('Lọc')} className="ml-auto inline-flex overflow-hidden rounded-lg border" style={{ borderColor: 'var(--line-strong)' }}>
              {nutLoc('tat', t('Tất cả'), ds.length)}{nutLoc('chua', t('Chưa khai'), ds.filter((e) => !coXuLy(e)).length)}{nutLoc('co', t('Đã có xử lý'), ds.filter(coXuLy).length)}
            </span>
          </div>
        )}
        <div className={`hidden gap-x-2.5 border-b px-4 py-2 text-[12px] font-semibold text-dim sm:px-5 [@container(min-width:800px)]:grid ${COT}`} aria-hidden style={{ borderColor: 'var(--line)' }}>
          <span /><span>{t('Học viên')}</span><span>{t('Hiện tại')}</span><span>{t('Bậc khai')}</span>
        </div>
        <ul className="m-0 list-none p-0">
          {dsLoc.map((e) => {
            const khoa = !e.capBac.duoc;
            const k = kq.get(e.studentId);
            const kh = kqHoanTac.get(e.studentId);
            const doi = bacMoi[e.studentId] !== undefined && bacMoi[e.studentId] !== bacCo(e);
            const lv = loVua.find((x) => x.studentId === e.studentId);
            const vuaLuu = !!lv && !doi;
            const ha = doi && bacMoi[e.studentId] < e.bac;
            const loiDong = kh?.loi ? t('Chưa hoàn tác: {loi}', { loi: dichChu(kh.loi) }) : k && !k.ok && k.loi ? t('Chưa lưu: {loi}', { loi: dichChu(k.loi) }) : null;
            const chuHt = loiDong ?? (vuaLuu ? (lv?.guiDuyet ? `✓ ${t('đã gửi duyệt {bac}', { bac: nganBac(lv.bac ?? 0, e.rf) })}` : '✓') : hienTai(e, doi));
            return (
              <li key={e.studentId} className={`group/dong grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-1.5 border-b px-4 py-2.5 sm:px-5 [@container(min-width:800px)]:h-11 [@container(min-width:800px)]:py-0 ${COT} ${tick.has(e.studentId) && !khoa ? 'bg-[color:var(--accent-soft)]' : ''}`}
                style={{ borderColor: 'var(--line)' }}>
                <span className="flex">
                  {!khoa && (
                    /* Vùng bấm 44 px (cả nhãn bọc ô tick), ô 16 px như mockup. */
                    <label className="-m-3.5 inline-flex h-11 w-11 cursor-pointer items-center justify-center sm:m-0 sm:h-auto sm:w-auto">
                      <input type="checkbox" className="h-4 w-4 cursor-pointer" checked={tick.has(e.studentId)}
                        onChange={() => doiTick(e.studentId)} aria-label={t('Chọn {ten}', { ten: e.ten })} />
                    </label>
                  )}
                </span>
                <span className={`ten-hv text-[14px] font-semibold ${khoa ? 'font-medium text-dim' : 'text-slate-100'}`}>{e.ten}</span>
                <span className="flex min-w-0 items-center gap-2"><span role={loiDong ? 'alert' : undefined} title={chuHt}
                  className={`min-w-0 truncate text-[13px] ${loiDong ? 'font-semibold text-bad' : vuaLuu ? 'font-semibold text-ok' : ha ? 'font-semibold text-soon' : doi ? 'font-semibold text-[color:var(--accent)]' : e.capBac.khai === null && !e.bacNhan ? 'text-faint' : 'text-dim'}`}>
                  {loiDong ? `⚠ ${chuHt}` : chuHt}
                </span>
                {/* PR-11: em người khác vừa khai — tải bảng mới (bậc đang chọn giữ, lưu lại là đè có chủ ý). */}
                {k && !k.ok && k.ma === 409 && <button type="button" className="link min-h-[44px] shrink-0 appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0"
                  onClick={() => { boKq([e.studentId]); reload(); }}>{t('Tải lại')}</button>}</span>
                <span className="col-span-3 min-w-0 [@container(min-width:800px)]:col-span-1">
                  {khoa && !e.capBac.lyDo ? null : khoa ? (
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-faint" title={lyDoKhoa(e)}>
                      <IconKhoa />{lyDoKhoa(e)}
                    </span>
                  ) : <ChipBac ds={bacChon(e.rf, e.bac)} chon={bacMoi[e.studentId]} cu={vuaLuu && !lv?.guiDuyet ? (lv?.bac ?? bacCo(e)) : bacCo(e)} onPick={(b) => chonMot(e, b)} nhan={t('Bậc khai của {ten}', { ten: e.ten })} />}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </KhungPanel>
  );
}

/** Hàng chip một bấm (`ds`: các bậc của thang HV) (MOCKUP-1111 màn 2): chưa chọn = chữ (viền khi rê / focus dòng, 375 luôn viền mảnh) · bậc đang có = nền nhạt · vừa chọn = nền đặc.
 *  Bấm lại chip đang chọn = bỏ đổi. Tên đủ ở `title` + tên đọc màn. */
export function ChipBac({ ds, chon, cu, onPick, nhan, lon = false }: { ds: BacChon[]; chon: number | undefined | null; cu: number | null; onPick: (b: number) => void; nhan: string; lon?: boolean }) {
  /* A1-21 (lời 36): panel một em (`lon`) — chip ghi nhãn bậc (N126 ③ — RP1 · WL1); bảng cả lớp giữ tên ngắn (MOCKUP-1111 màn 2). */
  return (
    /* L08 (T4): 375 — cột chia đều làm gãy chữ ("WL / 1", "RP4 / +M"); cột theo chữ (không xuống dòng), khoảng thừa chia đều. */
    <span role="group" aria-label={nhan} className={lon ? 'flex flex-wrap gap-1.5' : 'grid grid-cols-[repeat(7,auto)] gap-1.5 sm:inline-flex sm:gap-1'}>
      {ds.map(({ bac: i, ten }) => {
        const dang = chon === i;
        return (
          <button key={i} type="button" aria-pressed={dang} title={bacDu(ten)} aria-label={bacDu(ten)} onClick={() => onPick(i)}
            className={`min-h-[44px] whitespace-nowrap rounded-md border text-[13px] font-semibold tabular-nums transition-colors sm:min-w-[38px] ${lon ? 'px-1.5' : 'px-1 sm:px-1.5'} ${lon ? 'sm:h-9 sm:min-w-[44px] sm:px-2.5 sm:text-sm' : 'sm:h-[30px] sm:min-h-0'} ${
              dang ? 'btn-primary'   /* nền đặc = nút chính (token `--nut-chinh-*`) */
                : cu === i ? 'border-[color:var(--accent)] bg-[color:var(--accent-soft)] text-[color:var(--accent)]'
                : `border-[color:var(--line)] text-slate-300 hover:border-[color:var(--accent)] ${lon ? '' : 'sm:border-transparent sm:group-hover/dong:border-[color:var(--line-strong)] sm:group-focus-within/dong:border-[color:var(--line-strong)]'}`}`}>
            {lon ? bacDu(ten) : i === 0 ? t('Không') : ten}
          </button>
        );
      })}
    </span>
  );
}
