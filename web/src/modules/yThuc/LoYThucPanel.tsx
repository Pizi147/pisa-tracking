import { useEffect, useMemo, useRef, useState } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { api, ApiError } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { DongQuyChe, Hang2, KhungPanel, QuayLaiPanel, Truong, useNhap, useXoaNhap } from '../../ui/KhungPanel.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { CanLam, NutChu, TrangThaiLuu } from '../../ui/KhuonViec.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { ErrorState, NutChon, Skeleton } from '../../ui/ui.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { BAC_0_NHAN, CHU_TOI_THIEU, THANG, dsLoi, nguoiThanhPayload, nguoiThieu, hanBaoPh, ngay, nhanLoaiXuLy, quyCheXemViPham, quyCheXuLy, type NguoiChon, bacDu, bacNgan } from '@shared/domain/index.ts';
import { dich, dichChu, kem, t } from '@shared/i18n/index.ts';
import { TepCho, taiTepCho, type TepChoMuc } from '../../ui/TepCho.tsx';
import { lamMoiYThucCua, type BangLo, type EmLo, type KqEm } from './kieu.ts';
import { TepTuViPham } from './TepTuViPham.tsx';
const KhaiBacLoPanel = lazyHop(() => import('./KhaiBacLoPanel.tsx').then((x) => x.KhaiBacLoPanel));

export type ViecLo = 'xu-ly' | 'ghi-nhan' | 'cap-bac';
/** Đề xuất 9 (S4): một ngưỡng với máy chủ (`MO_TA_MIN` = `CHU_TOI_THIEU`, xuLy.ts). */
const MO_TA_MIN = CHU_TOI_THIEU;
/** N146: cùng khoá với máy chủ (`lo.ts` CHU_WL_LO) — HV WL chưa có thư cảnh cáo riêng. */
const LOI_WL_LO = kem('Cần thư WL riêng — Sửa riêng để thêm tệp.');
const duocCua = (e: EmLo, viec: ViecLo) => (viec === 'xu-ly' ? e.xuLy : viec === 'ghi-nhan' ? e.ghiNhan : e.capBac);
/**
 * Rà #408: một lời gọi phải xong trong ~7,5 s (Netlify) — chia em thành lô nhỏ, gửi lần lượt, tự gửi tiếp (xử lý ~15 câu SQL / em, cấp bậc /
 * ghi nhận ~6 câu / em). Lời gọi hỏng (mạng, 503) thì dừng; em chưa gửi vẫn còn để Thử lại.
 */
export const CO_LO: Record<ViecLo, number> = { 'xu-ly': 4, 'ghi-nhan': 12, 'cap-bac': 12 };
export async function guiTheoLo(ids: readonly number[], co: number, gui: (lo: number[]) => Promise<{ em: KqEm[] }>, moiLo: (em: KqEm[]) => void) {
  for (let i = 0; i < ids.length; i += co) moiLo((await gui(ids.slice(i, i + co))).em);
}
/** Chip bậc của bảng Xác nhận cấp bậc: bậc 0 "Chưa có xử lý vi phạm" + sáu bậc mạch chính (khai tối đa WL 2). */
const CHIP_BAC = [BAC_0_NHAN, ...THANG.map((k) => nhanLoaiXuLy(k))];

/**
 * Ý THỨC NHIỀU EM CÙNG LÚC (OV-13d, mockup OV-13 mục 4, khuôn panel v3) — MỘT panel cho ba hành động trên các em đã chọn ở tab Ý thức lớp hoặc
 * dòng gộp Ý thức ở Công việc:
 *   xu-ly     Xác nhận xử lý chung: em hợp lệ tick sẵn ("An → Report 2"), Ngày · Người · Mô tả chung, "Sửa riêng" mô tả từng em ngay dưới em.
 *   ghi-nhan  Ghi nhận mọi vi phạm Mới của các em; Hoàn tác ngay trong panel.
 *   cap-bac   Bảng em × chip bậc (bậc 0 "Chưa có xử lý vi phạm"); em đã có xử lý trên web khoá (chỉ QL sửa bậc đã khai). Em chưa chọn bậc không gửi.
 * Em không làm được hành động này nằm ở "Không đưa vào" kèm lý do (máy chủ quyết). Kết quả theo từng em: em xong ✓, em lỗi giữ lại kèm lý do + Thử lại.
 * Danh sách em CHỐT lúc mở (lưu xong em không nhảy nhóm); bậc / bậc kế đọc bản mới nhất.
 */
export function LoYThucPanel(props: Omit<Parameters<typeof LoYThucPanelBa>[0], 'onKhongNang' | 'giuLai'>) {
  /* N126 ⑲ (chủ SP chọn A): "Không nâng…" của một HV → panel Xử lý MỘT HV THAY panel lô (một panel một lúc — không lồng), "‹ Xử lý · n HV" về lại lô;
     KHÔNG mất chữ (CLAUDE.md): mô tả chung là nháp (`useNhap`); tick · Mô tả riêng · tệp bỏ · ngày · người giữ ở `giuLai` qua lượt ‹ về. */
  const [giu, setGiu] = useState<number | null>(null);
  const giuLai = useRef<TrangThaiLo | null>(null);
  /* KHAI-BAC-LO (chủ SP 28/10): Xác nhận cấp bậc theo lô là panel riêng (Chọn tất cả · Áp bậc · một nút Lưu · Hoàn tác) — mọi lối vào cũ đi qua đây. */
  if (props.viec === 'cap-bac') return <KhaiBacLoPanel classId={props.classId} lop={props.lop} han={props.han} studentIds={props.studentIds} onClose={props.onClose} onDone={props.onDone} />;
  if (giu === null) return <LoYThucPanelBa {...props} onKhongNang={setGiu} giuLai={giuLai} />;
  return (
    <QuayLaiPanel.Provider value={{ nhan: props.studentIds ? t('Xử lý · {n} HV', { n: props.studentIds.length }) : t('Xử lý vi phạm'), onClick: () => setGiu(null) }}>
      <XacNhanXuLyPanel key={giu} studentId={giu} cheDo="giu" lop={props.lop} classId={props.classId} onClose={props.onClose} onDone={props.onDone} />
    </QuayLaiPanel.Provider>
  );
}
const XacNhanXuLyPanel = lazyHop(() => import('./XacNhanXuLyPanel.tsx').then((x) => x.XacNhanXuLyPanel));

/** N126 ⑲: phần đang làm dở của panel lô — giữ khi sang panel một HV rồi ‹ về. */
type TrangThaiLo = { tick: Set<number>; rieng: Record<number, string>; moRieng: number | null; tepBo: Record<number, ReadonlySet<number>>; tepRieng: Record<number, TepChoMuc[]>; ngayTh: string; nguoi: NguoiChon | null };

function LoYThucPanelBa({ classId, lop, viec, studentIds, han, onClose, onDone, onKhongNang, giuLai }: {
  /** N126 ⑲: mở panel một HV ở "Không nâng" (`giuLai` giữ phần đang làm dở để ‹ về còn nguyên). */
  onKhongNang: (studentId: number) => void; giuLai: { current: TrangThaiLo | null };
  classId: number; lop?: string | null; viec: ViecLo;
  /** Hạn sớm nhất của dòng việc (Công việc) — chip hạn ở đầu panel. */
  han?: string | null;
  /** Em đã chọn; null = mọi em làm được hành động này (dòng Công việc mở theo lớp). */
  studentIds: number[] | null;
  onClose: () => void; onDone?: () => void;
}) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const { data, error, reload } = useApi<BangLo>(`/classes/${classId}/y-thuc/lo`, [classId]);
  const [ds, setDs] = useState<EmLo[] | null>(null);
  const cu = useRef(giuLai.current).current;   // ‹ về từ panel một HV: khôi phục, không tick lại mặc định
  const [tick, setTick] = useState<Set<number>>(cu?.tick ?? new Set());
  const [rieng, setRieng] = useState<Record<number, string>>(cu?.rieng ?? {});
  const [moRieng, setMoRieng] = useState<number | null>(cu?.moRieng ?? null);
  /** TEP-XU-LY lô (N116 ③, mockup v31 a3c): tệp vi phạm bỏ khỏi lần xử lý — theo từng HV, chọn ở "Sửa riêng"; gửi `tepBo` cùng HV. */
  const [tepBo, setTepBo] = useState<Record<number, ReadonlySet<number>>>(cu?.tepBo ?? {});
  /** N146 (chủ SP 07/12 "Mỗi HV đều phải có thư cảnh cáo riêng"): tệp RIÊNG của HV bước kế WL — chọn ở "Sửa riêng", tải lên nháp của HV lúc Lưu (như panel một HV). */
  const [tepRieng, setTepRieng] = useState<Record<number, TepChoMuc[]>>(cu?.tepRieng ?? {});
  /** Nháp tệp đã tạo mà HV chưa lưu xong — đóng panel thì dọn (như panel một HV). */
  const nhapDo = useRef(new Map<number, number>());
  const [bac, setBac] = useState<Record<number, number>>({});
  const [ngayTh, setNgayTh] = useState(cu?.ngayTh ?? homNay);
  const [nguoi, setNguoi] = useState<NguoiChon | null>(cu?.nguoi ?? { kieu: 'toi' });
  const [moTa, setMoTa] = useNhap('lo-mo-ta', '');
  const khongNang = (sid: number) => { giuLai.current = { tick, rieng, moRieng, tepBo, tepRieng, ngayTh, nguoi }; onKhongNang(sid); };
  const dong = () => {
    for (const id of nhapDo.current.values()) void api.del(`/y-thuc/xu-ly/${id}`).catch(() => { /* nháp đã dùng hoặc đã xoá */ });
    onClose();
  };
  const xoaNhap = useXoaNhap();
  const [busy, setBusy] = useState(false);
  const [loiLuu, setLoiLuu] = useState<string | null>(null);
  const [kq, setKq] = useState<Map<number, KqEm>>(new Map());
  const [tienDo, setTienDo] = useState<{ xong: number; tong: number } | null>(null);
  const lf = useLoiForm();
  const idempotencyKey = useMemo(() => `y-thuc-lo:${classId}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`, [classId]);

  useEffect(() => {
    if (!data || ds) return;
    const chon = studentIds ? new Set(studentIds) : null;
    const em = data.em.filter((e) => (chon ? chon.has(e.studentId) : duocCua(e, viec).duoc && (viec !== 'cap-bac' || e.capBac.khai === null)));
    setDs(em);
    if (!cu) setTick(new Set(em.filter((e) => duocCua(e, viec).duoc).map((e) => e.studentId)));
    setBac(Object.fromEntries(em.filter((e) => e.capBac.khai !== null).map((e) => [e.studentId, e.capBac.khai!])));
  }, [data, ds, studentIds, viec]);

  /* CV-6 (N110, mockup v30 h1 `xu-ly-lo`): cùng tên việc ở danh sách. */
  const tieuDe = viec === 'xu-ly' ? t('Xử lý vi phạm') : viec === 'ghi-nhan' ? t('Ghi nhận') : t('Xác nhận cấp bậc');
  const dau = (n: number) => ({ loai: t('Việc'), han: han ? <ChipHan loai="xu-ly-vi-pham" han={han} /> : undefined, dong2: [<b key="n" className="text-slate-100">{t('{n} HV', { n })}</b>, lop ?? data?.classCode ?? null, t('Ý thức')] });
  /* R4 P7: đầu panel dựng từ props (hạn · lớp) ngay lúc tải / lỗi; lỗi tải có Thử lại. */
  const dauTai = { loai: t('Việc'), han: han ? <ChipHan loai="xu-ly-vi-pham" han={han} /> : undefined, dong2: [lop ?? null, t('Ý thức')] };
  if (error) return <KhungPanel hd="xu-ly-vi-pham" tieuDe={tieuDe} dau={dauTai} onDong={onClose}><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></KhungPanel>;
  if (!ds || !data) return <KhungPanel hd="xu-ly-vi-pham" tieuDe={tieuDe} dau={dauTai} onDong={onClose}><div className="pt-3"><Skeleton rows={4} /></div></KhungPanel>;

  const moiNhat = (e: EmLo) => data.em.find((x) => x.studentId === e.studentId) ?? e;
  const daXong = (sid: number) => !!kq.get(sid)?.ok;
  /* Rà #408 (2): em làm được lúc mở VÀ theo dữ liệu mới nhất (người khác vừa xử lý → xuống "Không đưa vào", không tick, không Thử lại mãi). */
  const duocNay = (e: EmLo) => daXong(e.studentId) || (duocCua(e, viec).duoc && duocCua(moiNhat(e), viec).duoc);
  const duoc = ds.filter(duocNay);
  const khongDua = ds.filter((e) => !duocNay(e));
  const lyDoCua = (e: EmLo) => duocCua(moiNhat(e), viec).lyDo ?? duocCua(e, viec).lyDo;
  const doi = (sid: number) => setTick((s) => { const n = new Set(s); if (n.has(sid)) n.delete(sid); else n.add(sid); return n; });
  /* Cấp bậc: em gửi = em mở khoá đã chọn bậc khác bậc đã khai. */
  const guiCapBac = duoc.filter((e) => !daXong(e.studentId) && bac[e.studentId] !== undefined && bac[e.studentId] !== e.capBac.khai);
  const gui = viec === 'cap-bac' ? guiCapBac.map((e) => e.studentId) : duoc.filter((e) => tick.has(e.studentId) && !daXong(e.studentId)).map((e) => e.studentId);
  const soOk = [...kq.values()].filter((x) => x.ok).length;
  const soLoi = duoc.filter((e) => kq.get(e.studentId)?.ok === false).length;

  /* N56 ③: Mô tả chung tuỳ chọn — em không có mô tả nào thì máy ghi "{BẬC} · {vi phạm}"; có chữ thì ≥ 8 (máy chủ kiểm cùng ngưỡng). */
  const canChung = viec === 'xu-ly' && !!moTa.trim();
  const loi = viec === 'xu-ly' ? dsLoi([
    { khoa: 'em', nhan: t('Học viên'), chon: true },
    ...(canChung ? [{ khoa: 'mo-ta', nhan: t('Mô tả chung'), toiThieu: MO_TA_MIN }] : []),
  ], { em: gui.length ? 'co' : '', 'mo-ta': moTa }) : [];
  const loiNguoi = viec === 'xu-ly' ? nguoiThieu(nguoi, true) : null;

  const luu = async () => {
    lf.bam();
    if (!gui.length || loi.length || loiNguoi) return;
    setBusy(true); setLoiLuu(null);
    let coOk = false, coLoi = false;
    let xong = 0;
    setTienDo({ xong, tong: gui.length });
    try {
      const duong = `/classes/${classId}/y-thuc/lo/${viec}`;
      await guiTheoLo(gui, CO_LO[viec], async (lo) => {
        if (viec !== 'xu-ly') return api.post<{ em: KqEm[] }>(duong, viec === 'ghi-nhan' ? { studentIds: lo } : { em: lo.map((sid) => ({ studentId: sid, bac: bac[sid] })) });
        /* N146: HV bước kế WL — thư cảnh cáo riêng tải lên nháp của HV TRƯỚC; thiếu / tải lỗi → báo tại hàng HV, không gửi HV đó (HV khác vẫn lưu). */
        const loiTruoc: KqEm[] = []; const emGui: Record<string, unknown>[] = [];
        for (const sid of lo) {
          const e = ds.find((x) => x.studentId === sid)!;
          let nhapId: number | undefined;
          if (moiNhat(e).xuLy.canBc) {
            const chon = tepRieng[sid] ?? [];
            if (!chon.length) { loiTruoc.push({ studentId: sid, ten: e.ten, ok: false, loi: LOI_WL_LO }); continue; }
            const n = await api.post<{ id: number }>(`/students/${sid}/y-thuc/xu-ly/nhap`);
            nhapDo.current.set(sid, n.id);
            const daTai = await taiTepCho(chon.map((x) => ({ ...x, xong: undefined, tuId: undefined, loi: undefined, daGui: undefined })), { ownerType: 'discipline_measure', ownerIds: [n.id] });
            setTepRieng((r) => ({ ...r, [sid]: daTai }));
            const hong = daTai.filter((x) => !x.xong).length;
            if (hong) { loiTruoc.push({ studentId: sid, ten: e.ten, ok: false, loi: kem('Chưa lưu — {n} tệp tải lỗi', { n: hong }) }); continue; }
            nhapId = n.id;
          }
          emGui.push({ studentId: sid, note: rieng[sid]?.trim() || undefined, bacDaThay: moiNhat(e).bac, tepBo: tepBo[sid]?.size ? [...tepBo[sid]] : undefined, nhapId });
        }
        const r = emGui.length ? await api.post<{ em: KqEm[] }>(duong, { em: emGui, performedOn: ngayTh, ...nguoiThanhPayload(nguoi), note: moTa.trim(), idempotencyKey }) : { em: [] };
        return { em: [...r.em, ...loiTruoc] };
      }, (em) => {
        for (const x of em) if (x.ok) nhapDo.current.delete(x.studentId);
        setKq((m) => { const n = new Map(m); for (const x of em) n.set(x.studentId, x); return n; });
        coOk ||= em.some((x) => x.ok);
        coLoi ||= em.some((x) => !x.ok);
        xong += em.length;
        setTienDo({ xong, tong: gui.length });
      });
      setMoRieng(null);
    } catch (e: any) {
      coLoi = true;
      setLoiLuu(e instanceof ApiError ? dich(e.message) : String(e?.message ?? e));
    } finally {
      setBusy(false); setTienDo(null);
      /* RA-LUONG-11: còn em chưa lưu → giữ nháp (mô tả chung / riêng) để Thử lại, không xoá chữ đang gõ. */
      if (coOk) { if (!coLoi) xoaNhap(); onDone?.(); lamMoiYThucCua({ classId }); reload(); }
    }
  };

  /* Ghi nhận bấm nhầm: bỏ ghi nhận đúng các vi phạm vừa ghi nhận của từng em (đường một em sẵn có). */
  const hoanTac = async () => {
    const ok = [...kq.values()].filter((x) => x.ok && x.ids?.length);
    setBusy(true);
    const r = await Promise.allSettled(ok.map((x) => api.post(`/students/${x.studentId}/y-thuc/bo-ghi-nhan`, { violationIds: x.ids })));
    setBusy(false);
    const hong = r.filter((x) => x.status === 'rejected').length;
    setKq((m) => { const n = new Map(m); ok.forEach((x, i) => { if (r[i].status === 'fulfilled') n.delete(x.studentId); }); return n; });
    onDone?.(); lamMoiYThucCua({ classId }); reload();
    if (hong) toast.push('error', t('{n} HV chưa hoàn tác được — thử lại.', { n: hong }));
  };

  const xongHet = soOk > 0 && !gui.length;
  const nhanNut = xongHet ? t('Xong')
    : soLoi > 0 && soOk > 0 ? t('Thử lại · {n} HV', { n: gui.length })
    : viec === 'xu-ly' ? t('Xác nhận xử lý · {n} HV', { n: gui.length })
    : viec === 'ghi-nhan' ? t('Ghi nhận · {n} HV', { n: gui.length }) : t('Xác nhận cấp bậc · {n} HV', { n: gui.length });
  const nutChinh = (
    <button type="button" className="btn btn-primary min-h-[40px] px-4 font-bold" disabled={busy || (!xongHet && !gui.length)}
      onClick={xongHet ? onClose : () => void luu()}>{busy ? t('Đang lưu…') : nhanNut}</button>
  );
  const dongTren = busy && tienDo ? <span role="status" className="font-semibold text-slate-300">{t('Đang lưu… {a}/{b} HV', { a: tienDo.xong, b: tienDo.tong })}</span>
    : busy || loiLuu ? <TrangThaiLuu tt={busy ? 'dang' : 'loi'} loi={loiLuu} onThuLai={() => void luu()} />
    : soOk || soLoi ? (
      <span role="status" className="flex w-full flex-wrap items-center gap-2">
        {soOk > 0 && <span className="font-semibold text-ok">✓ {viec === 'ghi-nhan'
          ? t('Đã ghi nhận {so} vi phạm · {n} HV', { so: [...kq.values()].reduce((s, x) => s + (x.ok ? x.ids?.length ?? 0 : 0), 0), n: soOk })
          : t('Đã lưu {n} HV', { n: soOk })}</span>}
        {soLoi > 0 && <span role="alert" className="font-semibold text-bad">⚠ {t('{n} HV chưa lưu', { n: soLoi })}</span>}
        <span className="flex-1" />
        {viec === 'ghi-nhan' && soOk > 0 && <NutChu disabled={busy} onClick={() => void hoanTac()}>{t('Hoàn tác')}</NutChu>}
      </span>
    ) : undefined;

  /** Một dòng em: ô tick (xu-ly / ghi-nhan) · tên + kết quả · dòng phụ; em xong gập ✓, em lỗi hiện lý do. */
  const dongEm = (e: EmLo) => {
    const m = moiNhat(e);
    const k = kq.get(e.studentId);
    const xong = !!k?.ok;
    const phu = viec === 'xu-ly' ? [t('{n} vi phạm', { n: m.xuLy.soViPham }), m.xuLy.tomTat].filter(Boolean).join(' · ')
      : t('{n} vi phạm mới', { n: m.ghiNhan.soMoi });
    return (
      <li key={e.studentId} className="py-1.5">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2">
          {xong ? <span aria-hidden className="w-[18px] text-center text-ok">✓</span>
            : <input type="checkbox" className="h-[18px] w-[18px] cursor-pointer max-sm:m-[13px]" checked={tick.has(e.studentId)}
                onChange={() => doi(e.studentId)} aria-label={t('Chọn {ten}', { ten: e.ten })} />}
          <span className={`min-w-0 text-sm font-semibold ${xong ? 'text-slate-400' : 'text-slate-100'}`}>
            {e.ten}
            {viec === 'xu-ly' && <span className="ml-1.5 font-bold text-[color:var(--accent)]">→ {bacNgan(dich(xong ? k!.nhan ?? '' : m.keTiep.nhan))}</span>}
          </span>
          {viec === 'xu-ly' && !xong && (
            <span className="flex items-center gap-3 max-sm:col-start-2 max-sm:col-end-[-1] max-sm:row-start-3">{/* 375: hàng riêng dưới dòng phụ — tên HV không bị ép */}
              {/* N126 ⑲: mọi chỗ Xử lý có "Không nâng" — lô mở panel một HV (khác mặc định → Head duyệt). Chưa có bậc: mờ + lý do, vẫn mở được để xem. */}
              <span className={e.bac > 0 ? '' : 'opacity-40'} title={e.bac > 0 ? t('Không nâng bậc cho {ten}', { ten: e.ten }) : t('HV chưa có bậc để giữ')}>
                <NutChu onClick={() => khongNang(e.studentId)}>{t('Không nâng…')}</NutChu>
              </span>
              <NutChu onClick={() => setMoRieng((x) => (x === e.studentId ? null : e.studentId))} mo={moRieng === e.studentId}>
                {moRieng === e.studentId ? t('Xong') : t('Sửa riêng')}
              </NutChu>
            </span>
          )}
          {!xong && <span className="col-start-2 col-end-[-1] text-xs text-slate-400">{phu}{rieng[e.studentId]?.trim() && moRieng !== e.studentId ? ` · ${t('mô tả riêng')}` : ''}{tepBo[e.studentId]?.size && moRieng !== e.studentId ? ` · ${t('bỏ {n} tệp', { n: tepBo[e.studentId].size })}` : ''}
            {/* N146: HV bước kế WL — nhắc thư cảnh cáo riêng ngay ở hàng (chữ, không chỉ màu). */}
            {m.xuLy.canBc && (tepRieng[e.studentId]?.length ? ` · ${t('{n} tệp riêng', { n: tepRieng[e.studentId].length })}` : <> · <span className="font-semibold text-late">{t('cần thư WL')}</span></>)}</span>}
          {k && !k.ok && k.loi && <span role="alert" className="col-start-2 col-end-[-1] text-xs font-semibold text-bad">⚠ {dichChu(k.loi)}</span>}
        </div>
        {viec === 'xu-ly' && moRieng === e.studentId && (
          <div className="mt-2 pl-[26px]">
            <Truong nhan={t('Mô tả riêng')}>
              <textarea className="field w-full" rows={2} value={rieng[e.studentId] ?? ''} autoFocus
                onChange={(ev) => setRieng((r) => ({ ...r, [e.studentId]: ev.target.value }))} placeholder={moTa || t('Ví dụ: Đã đưa REPORT 1, nhắc HV trước lớp')} />
            </Truong>
            {/* a3c: tệp các vi phạm trong đợt của HV này tự gộp — ✕ bỏ / ↺ lấy lại (không có tệp thì không vẽ). */}
            <TepTuViPham studentId={e.studentId} ids={m.xuLy.ids} bo={tepBo[e.studentId] ?? new Set()} onBo={(v) => setTepBo((b) => ({ ...b, [e.studentId]: v }))} khoa={busy} />
            {m.xuLy.canBc && (
              <Truong nhan={t('Thư WL')} batBuoc as="div">
                <TepCho value={tepRieng[e.studentId] ?? []} onChange={(v) => setTepRieng((r) => ({ ...r, [e.studentId]: v }))} khoa={busy} />
              </Truong>
            )}
          </div>
        )}
      </li>
    );
  };

  /** Bảng Xác nhận cấp bậc: một hàng một em, chip bậc 0 … WL 2; em khoá hiện bậc + lý do. */
  const hangBac = (e: EmLo) => {
    const k = kq.get(e.studentId);
    const khoa = !duocNay(e) || !!k?.ok;
    const lyDo = lyDoCua(e);
    const dangChon = khoa ? (k?.ok ? bac[e.studentId] : e.capBac.khai ?? (e.bac > 0 ? e.bac : undefined)) : bac[e.studentId];
    return (
      <li key={e.studentId} className="flex flex-col gap-1.5 py-2.5">
        <span className="text-sm font-semibold text-slate-100">
          {k?.ok && <span aria-hidden className="mr-1 text-ok">✓</span>}{e.ten}
          {!duocNay(e) && lyDo && <small className="ml-2 font-normal text-slate-400">{dichChu(lyDo)}</small>}
        </span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('Cấp bậc của {ten}', { ten: e.ten })}>
          {CHIP_BAC.map((nhan, i) => (
            <NutChon key={i} nho chon={dangChon === i} disabled={khoa} onClick={() => setBac((b) => ({ ...b, [e.studentId]: i }))}>{bacDu(dich(nhan))}</NutChon>
          ))}
        </div>
        {k && !k.ok && k.loi && <span role="alert" className="text-xs font-semibold text-bad">⚠ {dichChu(k.loi)}</span>}
      </li>
    );
  };

  return (
    <KhungPanel hd="xu-ly-vi-pham" tieuDe={tieuDe} onDong={dong} dau={dau(viec === 'cap-bac' ? ds.length : duoc.length)} rong={viec === 'cap-bac' ? 'rong' : 'hep'}
      chan={{ v3: true, chinh: nutChinh, daSua: (!soOk || soLoi > 0) && (!!moTa.trim() || Object.values(rieng).some((x) => x.trim()) || Object.values(tepRieng).some((x) => x.length > 0) || guiCapBac.length > 0), dongTren }}>
      <div className="flex flex-col gap-5 pt-4">
        <CanLam>
          {viec === 'cap-bac' ? (
            <>
              <p className="m-0 text-xs text-slate-300">{t('Chọn bậc đã xử lý gần nhất trước khi dùng web. HV chưa chọn bậc không gửi.')}</p>
              <ul className="m-0 list-none divide-y p-0" style={{ borderColor: 'var(--line)' }}>{[...ds].sort((x, y) => Number(y.capBac.duoc) - Number(x.capBac.duoc)).map(hangBac)}</ul>
            </>
          ) : duoc.length === 0 ? (
            <p className="m-0 text-sm text-slate-300">{t('Không HV nào trong số đã chọn làm được việc này.')}</p>
          ) : (
            <div id={lf.oId('em')} tabIndex={-1}>
              <span className="mb-1 block text-[13px] font-semibold text-slate-300">{t('Học viên · {a}/{b}', { a: tick.size, b: duoc.length })}</span>
              <ul className="m-0 list-none divide-y p-0" style={{ borderColor: 'var(--line)' }}>{duoc.map(dongEm)}</ul>
              {lf.loiCua(loi, 'em') && !soOk && <p className="m-0 mt-1 text-xs text-late">{t('Chọn ít nhất một HV.')}</p>}
            </div>
          )}
          {viec === 'xu-ly' && duoc.length > 0 && !xongHet && (
            <>
              <Hang2>
                <Truong nhan={t('Ngày')} batBuoc>
                  <ONgay kieu="ngay" value={ngayTh} onChange={setNgayTh} toiDa={homNay} />
                </Truong>
                <Truong nhan={t('Người')} batBuoc as="div" loi={lf.daBam ? loiNguoi : null}>
                  <ChonNguoi nhom="nhan_vien" value={nguoi} onChange={setNguoi} />
                </Truong>
              </Hang2>
              <Truong nhan={t('Mô tả chung')} tuyChon loi={lf.loiCua(loi, 'mo-ta')} dem={{ co: moTa.trim().length, can: MO_TA_MIN }}>
                <textarea className="field w-full" {...lf.o(loi, 'mo-ta')} rows={3} value={moTa} readOnly={busy} onChange={(ev) => setMoTa(ev.target.value)}
                  placeholder={t('Để trống: máy ghi bậc · vi phạm của từng HV')} />
              </Truong>
            </>
          )}
          {/* GD-4b dòng quy chế (lô): xử lý = Q45 (nhiều TVV, không tên) · ghi nhận = Q44 — ngay trên nút chính. */}
          {!xongHet && viec !== 'cap-bac' && <DongQuyChe px="px-0" qc={viec === 'xu-ly' ? quyCheXuLy('nang', { tvv: null, han: ngay(hanBaoPh(homNay), homNay), soNgay: 0 }) : quyCheXemViPham()} />}
          <div className="max-sm:hidden">{nutChinh}</div>
        </CanLam>
        {khongDua.length > 0 && viec !== 'cap-bac' && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-slate-500">{t('Không đưa vào · {n}', { n: khongDua.length })}</span>
            <dl className="m-0 grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[13px] max-sm:grid-cols-1 max-sm:gap-y-0.5">
              {khongDua.map((e) => (
                <div key={e.studentId} className="contents">
                  <dt className="text-slate-300">{e.ten}</dt>
                  <dd className="m-0 text-slate-400 max-sm:mb-1.5">{lyDoCua(e) ? dichChu(lyDoCua(e)!) : ''}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </KhungPanel>
  );
}
