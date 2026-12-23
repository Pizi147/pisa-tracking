import { useContext, useEffect, useRef, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { DongQuyChe, KhungPanel, Truong, useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { CanLam, DaiVuaLuu, MucH, TheMuc, TrangThaiLuu, ViecVuaLuu, dauViec } from '../../ui/KhuonViec.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useToast } from '../../ui/Toast.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import {
  CHU_TOI_THIEU, CHU_TOI_THIEU_CASE, GOI_Y_MO_TA_PA, INTERVENTION_KIND_LABEL, TRAN_CHU, LOAI_HAN_CUA_VIEC, addDaysIso, coNguoiDay, datLaiNguoi, noiDungGvCuaPa, quyCheXacNhanPa, type LoiTruong, type NguoiChon,
} from '@shared/domain/index.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { ChonNhom } from '../fasttrack/NhanXet.tsx';
import { oChonPa, tenPa, type DlChonPa, type ODaChon } from '../yThuc/KhoiChonPa.tsx';
import { LuaChonRadio } from './PanelBaoPhTvv.tsx';
import { dich, t } from '@shared/i18n/index.ts';

type Em = NonNullable<WorkItem['con']>[number];
type Rieng = { mo: boolean; moTa: string; batDau: string; nguoi: NguoiChon | null; /** N331: ô GV đã bấm (null = theo máy chủ) · Lý do Giữ. */ chon: ODaChon | null; lyDo: string };
/** Cùng ngưỡng máy chủ (`xacNhanPaQuyChe`: mô tả ≥ 15 ký tự). */
const TOI_THIEU = CHU_TOI_THIEU;   // N50 (6)
const RIENG_TRONG: Rieng = { mo: false, moTa: '', batDau: '', nguoi: null, chon: null, lyDo: '' };
/** Rà #412: ~40 câu SQL / PA, Netlify cắt lời gọi sau 10 s → gửi tuần tự từng lô ≤ 3 PA. */
const LO = 3;
/** Bảng Chọn PA: HV · SOS · PA đang chạy · Chọn PA · Sửa riêng. */
const COT_CHON = 'grid grid-cols-[minmax(0,1fr)_44px_minmax(0,1.16fr)_258px_84px] items-center gap-x-2';

/** N364: HV cùng nhóm mà Case chưa có Mô tả (máy chủ trả kèm lựa chọn PA, không thuộc danh sách việc). */
type Thieu = { caseId: number; luc: string | null; kyNang: string; ct: string | null; hvId: number; hv: string; kind: string; moTa: string | null; nguoi: string | null };
type DongDl = { id: number; chonPa: DlChonPa; thieu?: Thieu };

/** Dòng "Thiếu Mô tả": nhóm nguyên nhân + mô tả viết ngay tại dòng; lưu xong `onXong` đưa HV vào bảng chọn PA. */
function DongThieuMoTa({ x, onXong }: { x: DongDl & { thieu: Thieu }; onXong: () => void }) {
  const { thieu: h, chonPa: cp } = x;
  const [nhom, setNhom] = useState<string[]>([]);
  const [chu, setChu] = useState('');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const luc = useRef(h.luc);   // 409: người khác vừa sửa Case → lần bấm sau gửi mốc mới
  const n = chu.trim().length;
  useBaoDangSua(n > 0 || nhom.length > 0);
  const luu = async () => {
    setBusy(true); setLoi(null);
    try { await api.patch(`/cases/${h.caseId}`, { luc: luc.current, observation: chu.trim(), nhom }); for (const d of ['/cases', '/students', '/my-work']) invalidate(d); onXong(); }
    catch (e: any) { if (e?.status === 409 && e.details?.luc) luc.current = e.details.luc; setLoi(e?.message ?? t('Không lưu được')); setBusy(false); }
  };
  return (
    <li className="border-t px-3 py-2.5" style={{ borderColor: 'var(--line)' }} data-thieu-mo-ta={h.caseId}>
      <div className={COT_CHON}>
        <b className="min-w-0 pl-[26px] font-semibold text-[color:var(--text)]">{h.hv}</b>
        <span className="tabular-nums">{[cp.sosCu, cp.sosMoi].filter((s) => s != null).join(' → ') || '—'}</span>
        <span className="grid min-w-0 gap-1">{cp.paChay.map((g) => <span key={g.id}>{tenPa(g.loai)}</span>)}</span>
        <span className="font-semibold text-soon">{t('Thiếu Mô tả')}</span><span />
      </div>
      <div className="mt-2 flex flex-col gap-2 pl-[26px]">
        <ChonNhom skill={h.kyNang} ct={h.ct} value={nhom} onChange={setNhom} disabled={busy} moTa={t('Nhóm nguyên nhân')} />
        <div className="flex items-start gap-2">
          <textarea className="field min-w-0 flex-1" rows={2} aria-label={`${t('Mô tả')} · ${h.hv}`} value={chu} disabled={busy} maxLength={TRAN_CHU.moTaCase} onChange={(e) => setChu(e.target.value)} />
          <button type="button" className="btn btn-sm" disabled={busy || !nhom.length || n < CHU_TOI_THIEU_CASE} onClick={() => void luu()}>{busy ? t('Đang lưu…') : t('Lưu')}</button>
        </div>
        {n > 0 && (n < CHU_TOI_THIEU_CASE || !nhom.length) && <span className="text-[13px] text-dim">{n < CHU_TOI_THIEU_CASE ? t('Cần ít nhất {n} ký tự để lưu', { n: CHU_TOI_THIEU_CASE }) : t('Chọn Nguyên nhân ở trên để lưu')}</span>}
        {loi && <span role="alert" className="text-[13px] text-bad">⚠ {dich(loi)}</span>}
      </div>
    </li>
  );
}

/**
 * XÁC NHẬN PA CÙNG LÚC (OV-13c, chủ SP 15/10 Q4; mockup OV-13 §3a) — dòng gộp Case SOS FT cùng lớp + tuần thi + mức SOS. Em tick sẵn (bỏ tick được);
 * Nội dung / hướng dẫn * + Bắt đầu DÙNG CHUNG; Người dạy không hỏi ở đây (N339) — PA đã có người thì sửa được ở "Sửa riêng". "Sửa riêng"
 * mở ngay dưới em: nội dung / ngày / người riêng thắng chung; "Đề xuất PA khác cho em này…" mở panel Xác nhận PA của riêng em đó (em đó làm riêng).
 * Gửi một lần (`POST /interventions/xac-nhan-pa-lo`): mỗi PA một giao dịch — em xong gập ✓, em lỗi giữ lại kèm lý do + "Thử lại".
 * Danh sách em giữ như lúc mở (Công việc tải lại không làm mất kết quả lô).
 * N331 (mockup v53 "Nhiều HV"): nhóm "Chọn PA" (`gopViec` tách riêng) → mỗi HV một dòng SOS · PA đang chạy · Chạy thêm | Thay | Giữ; Giữ khác loại có Lý do
 * ngay dưới và chỉ HV đó gửi Head; ô Nội dung / Bắt đầu chung cho HV Chạy thêm / Thay.
 */
export function XacNhanPaLo({ it, onDong, onDaLam, onMo, onTiep, onXong, xongNgoai, onGui, onBangChon }: {
  it: WorkItem; onDong: () => void; onDaLam: () => void; onMo?: (it: WorkItem) => void; onTiep?: (() => void) | null;
  /** PA vừa lưu (`xong`) / vừa Hoàn tác — khung nhóm đếm lại "còn n / N HV". */ onXong?: (paIds: number[], xong: boolean) => void;
  /** Bảng giữ gắn (ẩn) trong khung nhóm: HV đã lưu ở thân Case rời bảng, Hoàn tác ở đó thì về lại. */ xongNgoai?: ReadonlySet<string>;
  /** Đang gửi — khung nhóm khoá chuyển sang thân Case. */ onGui?: (dang: boolean) => void;
  /** Bảng ba lựa chọn cần cả bề ngang. */ onBangChon?: (co: boolean) => void;
}) {
  const toast = useToast();
  const { homNay, ngan: nganNgay } = useNgayNghiepVu();
  const [ds, setDs] = useState<Em[]>(() => it.con ?? []);
  const [tick, setTick] = useState<ReadonlySet<string>>(() => new Set(ds.map((x) => x.key)));
  /* Đợt 8 · N321: Nội dung chung mở ra trống — GV tự ghi (bỏ câu mẫu v33). */
  const [moTa, setMoTa] = useState('');
  const [batDau, setBatDau] = useState('');
  const [rieng, setRieng] = useState<Record<string, Rieng>>({});
  const cv = useContext(ViecVuaLuu);
  const [xong, setXong] = useState<ReadonlySet<string>>(new Set());   // PA lưu Ở BẢNG NÀY
  const daXong = (x: Em) => xong.has(x.key) || !!xongNgoai?.has(x.key);
  const [loiMay, setLoiMay] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [tienDo, setTienDo] = useState<{ n: number; m: number } | null>(null);
  /* HOAN-TAC-XN: PA của lần gửi gần nhất — dải "✓ Đã xác nhận n em · Hoàn tác" (10 s) đảo đúng các PA này; `lan` đổi = dải mới, đếm lại. */
  const [vuaXn, setVuaXn] = useState<{ lan: number; ids: number[] } | null>(null);
  const lf = useLoiForm();
  /* N331: ba lựa chọn từng HV — tải một lần lúc mở; HV vừa lưu giữ bản cũ để Hoàn tác xong còn chọn lại được. */
  /* Bảng mở lúc chưa HV nào phải chọn mà máy chủ báo 409 (vừa có PA chạy ở nơi khác) → tải lựa chọn, bảng đổi sang ba ô; chữ đang gõ giữ. */
  const [taiChon, setTaiChon] = useState(() => ds.some((x) => x.chonPa));
  /* `giuCu`: viết xong Mô tả một HV thì `ds` thêm HV đó → đường đổi; giữ bản cũ tới khi bản mới về, dòng HV khác đang gõ không bị tháo. */
  const { data: dl, error: loiDl, reload: taiDl } = useApi<DongDl[]>(taiChon ? `/interventions/chon-pa?ids=${ds.map((x) => x.paId).join(',')}` : null, [], { giuCu: true });
  const laChon = ds.some((x) => x.chonPa) || !!dl?.length;
  const [cps, setCps] = useState<ReadonlyMap<number, DlChonPa>>(new Map());
  useEffect(() => { if (dl) setCps((m) => new Map([...ds.filter((x) => daXong(x) && m.has(x.paId!)).map((x) => [x.paId!, m.get(x.paId!)!] as const), ...dl.map((x) => [x.id, x.chonPa] as const)])); }, [dl]);   // eslint-disable-line react-hooks/exhaustive-deps

  /* N364: HV thiếu Mô tả viết xong tại dòng → thành một HV của bảng, tick sẵn; HV khác lưu trước được, không chờ. */
  const dsThieu = (dl ?? []).filter((x): x is DongDl & { thieu: Thieu } => !!x.thieu && !ds.some((y) => y.paId === x.id));
  const nhanThieu = (x: DongDl & { thieu: Thieu }) => {
    const h = x.thieu, key = `xac_nhan_pa:${x.id}`;
    setCps((m) => new Map(m).set(x.id, x.chonPa));
    setDs((d) => [...d, { key, group: 'xac_nhan_pa', paId: x.id, caseId: h.caseId, studentId: h.hvId, studentName: h.hv, chonPa: true, pa: { kind: h.kind, moTa: h.moTa, nguoi: h.nguoi }, conPhu: '' } as unknown as Em]);
    setTick((s) => new Set([...s, key]));
  };

  useEffect(() => { onBangChon?.(laChon); }, [laChon]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onGui?.(busy); }, [busy]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* HV vừa được Hoàn tác ở thân Case → về lại bảng, rời dải "vừa lưu" (không hoàn tác lần hai). */
  const ngoaiCu = useRef(xongNgoai);
  useEffect(() => {
    const roi = ds.filter((x) => ngoaiCu.current?.has(x.key) && !xongNgoai?.has(x.key));
    ngoaiCu.current = xongNgoai;
    if (!roi.length) return;
    setXong((s) => new Set([...s].filter((k) => !roi.some((x) => x.key === k))));
    setVuaXn((v) => { const ids = v?.ids.filter((id) => !roi.some((x) => x.paId === id)) ?? []; return v && ids.length ? { ...v, ids } : null; });
    if (taiChon) taiDl();
  }, [xongNgoai]);   // eslint-disable-line react-hooks/exhaustive-deps

  const conLai = ds.filter((x) => !daXong(x));
  const chon = conLai.filter((x) => tick.has(x.key));
  const [ngayMo] = useState(homNay);   // N394: ngày lúc mở — qua nửa đêm ô không tự đổi
  const ngay = batDau || ngayMo;
  const riengCua = (k: string) => rieng[k] ?? RIENG_TRONG;
  const datRieng = (k: string, p: Partial<Rieng>) => setRieng((m) => ({ ...m, [k]: { ...riengCua(k), ...p } }));
  const cpCua = (x: Em) => cps.get(x.paId ?? 0) ?? null;
  const oCua = (x: Em) => { const cp = cpCua(x); return cp && oChonPa(cp, riengCua(x.key).chon); };
  const laGiu = (x: Em) => oCua(x)?.chon === 'giu';
  const guiHead = (x: Em) => laGiu(x) && !!cpCua(x)?.canHead;
  const canForm = chon.filter((x) => !laGiu(x));   // HV cần Nội dung · Bắt đầu
  const soHv = (d: Em[]) => new Set(d.map((x) => x.studentId)).size;
  /* Nội dung chung bắt buộc trừ khi mọi em đang tick đã có nội dung riêng đủ dài, hoặc nội dung người đã ghi ở PA (N272 a7 — nhãn máy gán không tính, N321). */
  const coRieng = (x: Em) => riengCua(x.key).moTa.trim().length >= TOI_THIEU || !!noiDungGvCuaPa(x.pa?.moTa);
  const canChung = canForm.some((x) => !coRieng(x));
  const ngan = t('Nội dung cần ít nhất {n} ký tự', { n: TOI_THIEU });
  const oRieng = (x: Em) => `noi-dung-${x.paId}`, oLyDo = (x: Em) => `ly-do-${x.paId}`, oChon = (x: Em) => `chon-${x.paId}`;
  const dai = (s: string) => t('Tối đa {toiDa} ký tự (đang có {n})', { toiDa: TRAN_CHU.noiDungPa, n: s.trim().length });
  /* TU11 (chủ SP 19/11, mockup Ⓣ1 B2): Xác nhận PA Tutor thôi bắt "Số buổi / 2 tuần" — số buổi ghi "a / b" ở Kết quả. */
  const loi: LoiTruong[] = [
    ...chon.flatMap((x) => {
      const o = oCua(x), n = riengCua(x.key).lyDo.trim().length;
      if (o && (!o.chon || (o.chon === 'thay' && !o.thay.length))) return [{ khoa: oChon(x), nhan: x.studentName, lyDo: o.chon ? t('Tick 1 PA để thay') : t('Chọn PA') }];
      return guiHead(x) && n > 500 ? [{ khoa: oLyDo(x), nhan: x.studentName, lyDo: t('Tối đa {toiDa} ký tự (đang có {n})', { toiDa: 500, n }) }] : [];
    }),
    ...(canChung && moTa.trim().length < TOI_THIEU ? [{ khoa: 'noi-dung', nhan: t('Nội dung / hướng dẫn'), lyDo: moTa.trim() ? ngan : t('Ghi nội dung / hướng dẫn') }] : []),
    ...canForm.filter((x) => { const m = riengCua(x.key).moTa.trim(); return m && m.length < TOI_THIEU; }).map((x) => ({ khoa: oRieng(x), nhan: x.studentName, lyDo: ngan })),
    /* N35: nội dung PA ≤ 200 — ô chung và ô riêng từng em; chữ giữ trong ô. */
    ...(moTa.trim().length > TRAN_CHU.noiDungPa ? [{ khoa: 'noi-dung', nhan: t('Nội dung / hướng dẫn'), lyDo: dai(moTa) }] : []),
    ...canForm.filter((x) => riengCua(x.key).moTa.trim().length > TRAN_CHU.noiDungPa).map((x) => ({ khoa: oRieng(x), nhan: x.studentName, lyDo: dai(riengCua(x.key).moTa) })),
  ];
  const daSua = !!moTa.trim() || !!batDau || conLai.map((x) => riengCua(x.key)).some((r) => r.moTa.trim() || r.batDau || r.nguoi || r.chon || r.lyDo.trim());
  const loai = [...new Set(ds.map((x) => x.pa?.kind).filter((k): k is string => !!k))];
  const tenLoai = loai.map((k) => INTERVENTION_KIND_LABEL[k as keyof typeof INTERVENTION_KIND_LABEL] ?? k).join(' · ');

  const gui = async () => {
    lf.bam();
    if (!chon.length || loi.length) return;
    const theoPa = new Map(chon.map((x) => [x.paId, x.key]));
    const chung = { description: moTa.trim(), batDau: ngay };
    /* N272 a7 + N321: ô chung trống → PA đã có nội dung người ghi giữ nội dung đó (nhãn máy gán "Tutor · đến lúc thi" không tính). */
    const hang = chon.map((x) => {
      const r = riengCua(x.key), o = oCua(x);
      if (o?.chon === 'giu') return { id: x.paId as number, chon: o.chon, ...(guiHead(x) && r.lyDo.trim() ? { lyDo: r.lyDo.trim() } : {}) };
      const cu = moTa.trim() ? '' : noiDungGvCuaPa(x.pa?.moTa);
      return { id: x.paId as number, ...(r.moTa.trim() ? { description: r.moTa.trim() } : cu ? { description: cu } : {}), ...(r.batDau ? { batDau: r.batDau } : {}), ...(r.nguoi ? datLaiNguoi(r.nguoi) : {}),
        ...(o ? { chon: o.chon, ...(o.chon === 'thay' ? { thayIds: o.thay } : {}) } : {}) };
    });
    const m = hang.length;
    const loiMoi: Record<string, string> = {};
    let doiNoiKhac = false;
    let daXong = 0;
    const okLan: number[] = [];
    setBusy(true);
    setTienDo({ n: 0, m });
    try {
      while (hang.length) {
        const lo = hang.splice(0, LO);
        const kq = await api.post<{ ok: number[]; loi: { id: number; loi: string; ma?: number }[]; chuaLam?: number[] }>('/interventions/xac-nhan-pa-lo', { chung, ds: lo });
        for (const l of kq.loi) { loiMoi[theoPa.get(l.id) ?? String(l.id)] = l.loi; if (l.ma === 409) doiNoiKhac = true; }
        if (kq.ok.length) {
          daXong += kq.ok.length;
          okLan.push(...kq.ok);
          setXong((s) => new Set([...s, ...kq.ok.map((id) => theoPa.get(id)!).filter(Boolean)]));
        }
        /* Máy chủ dừng sớm vì gần hết giờ lời gọi: PA chưa làm gửi lại ở lô sau; cả lô chưa làm = máy chủ bận thật → dừng, báo. */
        const chua = new Set(kq.chuaLam ?? []);
        if (chua.size === lo.length) throw new Error(t('Máy chủ đang bận, chưa lưu gì. Thử lại sau ít phút.'));
        hang.unshift(...lo.filter((x) => chua.has(x.id)));
        setTienDo({ n: m - hang.length, m });
      }
    } catch (e: any) { toast.push('error', e.message); } finally {
      /* Lỗi giữa chừng (mạng chập): em đã xong vẫn ✓, em chưa gửi giữ tick — bấm lại chỉ gửi phần còn lại; PA đã xác nhận máy chủ coi là xong. */
      setLoiMay(loiMoi);
      setBusy(false);
      setTienDo(null);
      if (taiChon ? Object.keys(loiMoi).length : doiNoiKhac) { if (taiChon) taiDl(); else setTaiChon(true); }   // PA đang chạy vừa đổi ở nơi khác → lựa chọn mới, chữ đang gõ giữ
      if (daXong) {
        onDaLam();
        onXong?.(okLan, true);
        for (const d of ['/cases', '/students', '/tong-quan', '/my-work']) invalidate(d);
        setVuaXn((v) => ({ lan: (v?.lan ?? 0) + 1, ids: okLan }));
      }
    }
  };
  /* Hoàn tác cả lần gửi (`/interventions/hoan-tac-xac-nhan-pa-lo`): em đảo được về lại danh sách (chữ chung / riêng còn nguyên trong ô); em không đảo được
     giữ ✓, dải báo lý do đầu tiên của máy chủ (403 / 409 + bước tiếp), bấm lại chỉ gửi các em đó. */
  const hoanTacLo = vuaXn ? async () => {
    const kq = await api.post<{ ok: number[]; loi: { id: number; loi: string }[] }>('/interventions/hoan-tac-xac-nhan-pa-lo', { ids: vuaXn.ids });
    const theoPa = new Map(ds.map((x) => [x.paId, x.key]));
    if (kq.ok.length) {
      setXong((s) => { const n = new Set(s); for (const id of kq.ok) n.delete(theoPa.get(id) ?? ''); return n; });
      onXong?.(kq.ok, false);
      if (cv) cv.bao(null); else onDaLam();   // N272 a6: Hoàn tác = về chưa xong — `onDaLam` báo "đã làm" (dòng giữ ✓)
      for (const d of ['/cases', '/students', '/tong-quan', '/my-work']) invalidate(d);
    }
    if (kq.loi.length) {
      setVuaXn({ lan: vuaXn.lan, ids: kq.loi.map((l) => l.id) });
      throw new Error(kq.loi[0].loi);
    }
  } : undefined;

  const coLoi = conLai.some((x) => loiMay[x.key]);
  const soHead = soHv(chon.filter(guiHead)), soXn = soHv(chon.filter((x) => !guiHead(x)));
  const nutChon = !soHead ? t('Xác nhận {n} HV', { n: soXn }) : soXn ? t('Xác nhận {n} · gửi Head {m}', { n: soXn, m: soHead }) : t('Gửi Head duyệt · {n} HV', { n: soHead });
  const nut = conLai.length ? (
    <button type="button" className="btn btn-primary min-h-[44px] px-4 font-bold sm:min-h-[36px]" disabled={busy || !chon.length || (laChon && !dl)} onClick={() => void gui()}>
      {busy ? (tienDo ? t('Đang xác nhận {n}/{m} HV', tienDo) : t('Đang lưu…')) : coLoi ? t('Thử lại · {n} HV', { n: soHv(chon) }) : laChon ? nutChon : t('Xác nhận PA · {n} HV', { n: soHv(chon) })}
    </button>
  ) : onTiep ? <button type="button" className="btn btn-primary min-h-[40px] px-4 font-bold" onClick={onTiep}>{t('Việc tiếp ›')}</button> : undefined;
  const dau = dauViec({
    han: it.due && conLai.length ? <ChipHan loai={LOAI_HAN_CUA_VIEC.xac_nhan_pa ?? 'xac-minh-sos'} han={it.due} /> : null,
    lop: it.classCode, ngCanh: dich(it.contextLabel ?? ''),
  });
  /* Em lỗi lên đầu (mockup 375: lỗi một em không mất phần đã xác nhận). */
  const thuTu = [...conLai].sort((a, b) => Number(!loiMay[a.key]) - Number(!loiMay[b.key]));
  /* Vừa lưu xong: HV gửi Head đếm riêng (việc của HV đó còn chờ Head). */
  const giuHead = ds.filter((x) => xong.has(x.key) && guiHead(x)), daXn = ds.filter((x) => xong.has(x.key) && !guiHead(x));
  const chuXong = [daXn.length ? t('Đã xác nhận {n} HV', { n: soHv(daXn) }) : null, giuHead.length ? t('đã gửi Head {n}', { n: soHv(giuHead) }) : null].filter(Boolean).join(' · ');
  const khoang = { toiThieu: homNay ? addDaysIso(homNay, -30) : null, toiDa: homNay ? addDaysIso(homNay, 30) : null };
  const oNoiDung = (
    <Truong nhan={t('Nội dung / hướng dẫn')} batBuoc={canChung} loi={lf.loiCua(loi, 'noi-dung')} dem={{ co: moTa.trim().length, can: TOI_THIEU }}>
      <textarea className="field w-full" rows={2} value={moTa} disabled={busy} {...lf.o(loi, 'noi-dung')}
        onChange={(e) => setMoTa(e.target.value)} placeholder={GOI_Y_MO_TA_PA} />
    </Truong>
  );
  const oBatDau = (
    <Truong nhan={t('Bắt đầu')} batBuoc>
      <ONgay kieu="ngay" value={ngay} onChange={setBatDau} {...khoang} disabled={busy} />
    </Truong>
  );
  const oTick = (x: Em, nhan?: string) => {
    const co = tick.has(x.key);
    return <input type="checkbox" className="h-4 w-4 shrink-0" checked={co} disabled={busy} aria-label={nhan}
      onChange={() => setTick((s) => { const n = new Set(s); if (co) n.delete(x.key); else n.add(x.key); return n; })} />;
  };
  const nutRieng = (x: Em) => {
    const { mo } = riengCua(x.key);
    return <button type="button" className="btn btn-ghost min-h-[44px] font-semibold text-[color:var(--accent)] sm:min-h-[32px]" aria-expanded={mo}
      onClick={() => datRieng(x.key, { mo: !mo })}>{mo ? t('Xong') : t('Sửa riêng')}</button>;
  };
  const baoMay = (x: Em) => loiMay[x.key] && <p role="alert" className="m-0 mt-1 text-xs text-bad">⚠ {dich(loiMay[x.key])}</p>;
  const khoiRieng = (x: Em) => {
    const r = riengCua(x.key);
    return r.mo && (
      <div className="mt-2 flex flex-col gap-3 border-l-2 pl-3" style={{ borderColor: 'var(--line-strong)' }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Truong nhan={t('Bắt đầu')}>
            <ONgay kieu="ngay" value={r.batDau} onChange={(v) => datRieng(x.key, { batDau: v })} goiY={t('Như ô chung')} {...khoang} disabled={busy} />
          </Truong>
          {x.pa?.nguoi && coNguoiDay(x.pa.kind ?? 'self_study') && (
            <Truong nhan={t('Người dạy')} as="div">
              <ChonNguoi nhom="giao_vien" studentId={x.studentId} value={r.nguoi} onChange={(v) => datRieng(x.key, { nguoi: v })}
                choTrong={t('Để trống')} placeholder={x.pa.nguoi} ariaLabel={t('Người dạy')} disabled={busy} />
            </Truong>
          )}
        </div>
        <Truong nhan={t('Nội dung riêng')} tuyChon loi={lf.loiCua(loi, oRieng(x))} dem={{ co: r.moTa.trim().length }}>
          <textarea className="field w-full" rows={2} value={r.moTa} disabled={busy} {...lf.o(loi, oRieng(x))}
            onChange={(e) => datRieng(x.key, { moTa: e.target.value })} placeholder={t('Trống = nội dung chung')} />
        </Truong>
        {onMo && (
          <button type="button" className="link min-h-[44px] w-fit appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0"
            onClick={() => onMo(x)}>{t('Đề xuất PA khác cho HV này…')}</button>
        )}
      </div>
    );
  };
  /* N331: một HV của bảng Chọn PA. */
  const dongChon = (x: Em) => {
    const r = riengCua(x.key), cp = cpCua(x), o = oCua(x), co = tick.has(x.key);
    const nhieu = o?.chon === 'thay' && !!cp && cp.paChay.length > 1;
    const dat = (p: ODaChon) => datRieng(x.key, { chon: p });
    const loiChon = lf.loiCua(loi, oChon(x)) ?? (o?.chon === 'thay' && !o.thay.length ? t('Tick 1 PA để thay') : null), loiLyDo = lf.loiCua(loi, oLyDo(x));
    return (
      <li key={x.key} className={`border-t px-3 py-2.5 ${co ? '' : 'opacity-60'}`} style={{ borderColor: 'var(--line)' }} data-lo-hv={x.paId}>
        <div className={COT_CHON}>
          <label className="flex min-w-0 cursor-pointer items-center gap-2.5">{oTick(x)}<b className="min-w-0 font-semibold text-[color:var(--text)]">{x.studentName}</b></label>
          <span className="tabular-nums">{cp ? [cp.sosCu, cp.sosMoi].filter((n) => n != null).join(' → ') || '—' : '—'}</span>
          <span className="grid min-w-0 gap-1">
            {cp?.paChay.map((g) => {
              const ten = <span className="min-w-0">{tenPa(g.loai)}{g.tenCase && <span className="text-dim"> · {g.tenCase}</span>}</span>;
              if (!nhieu) return <span key={g.id}>{ten}</span>;
              const thay = o.thay.includes(g.id);
              return <label key={g.id} className="flex min-w-0 cursor-pointer items-center gap-2"><input type="checkbox" className="h-4 w-4 shrink-0" checked={thay} disabled={busy}
                aria-label={t('Thay {pa}', { pa: tenPa(g.loai) })} onChange={() => dat({ chon: 'thay', thay: thay ? o.thay.filter((i) => i !== g.id) : [...o.thay, g.id] })} />{ten}</label>;
            }) ?? <span className="text-faint">{dl ? '—' : t('Đang tải…')}</span>}
          </span>
          {cp && o ? <LuaChonRadio doan deu ten={`lo-chon-${x.paId}`} nhan={t('Chọn PA {ten}', { ten: x.studentName })} value={o.chon} disabled={busy} tat={cp.duBa ? { them: t('Đã đủ 3 PA') } : undefined}
            muc={[['them', t('Chạy thêm')], ['thay', t('Thay')], ['giu', t('Giữ')]]} onChange={(k) => dat({ chon: k, thay: k === 'thay' && !o.thay.length ? cp.thayIds : o.thay })} /> : <span />}
          {laGiu(x) ? <span /> : nutRieng(x)}
        </div>
        {loiChon && <p role="alert" className="m-0 mt-1 text-[13px] text-bad">{loiChon}</p>}
        {guiHead(x) && (
          <div className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 pl-[26px]">
            <label className="text-[13px] font-semibold text-dim" htmlFor={lf.oId(oLyDo(x))}>{t('Lý do')}</label>
            <input className="field w-full" id={lf.oId(oLyDo(x))} value={r.lyDo} disabled={busy} aria-invalid={loiLyDo ? true : undefined} onChange={(e) => datRieng(x.key, { lyDo: e.target.value })} />
            {loiLyDo && <p role="alert" className="col-start-2 m-0 mt-1 text-[13px] text-bad">{loiLyDo}</p>}
          </div>
        )}
        {baoMay(x)}
        {!laGiu(x) && khoiRieng(x)}
      </li>
    );
  };
  const mocs = [...new Set(canForm.map((x) => cpCua(x)?.quyChe).filter((m): m is string => !!m))];
  return (
    /* Bảng nằm trong khung nhóm (`KhungTrongThe`): hàng nút xuống chân panel, bảng đang ẩn thì chân không giữ nút (`useKheChan`). */
    <KhungPanel tieuDe={laChon ? t('Chọn PA') : t('Xác nhận PA cùng lúc')} dau={laChon ? undefined : dau} onDong={onDong}
      chan={{ huy: null, chinh: nut, daSua: daSua && !!conLai.length, conThieu: lf.conThieu(loi), trai: conLai.length && (busy || daSua) ? <TrangThaiLuu tt={busy ? 'dang' : 'nhap'} /> : undefined,
        phu: <button type="button" className="btn min-h-[44px] sm:min-h-[36px]" disabled={busy} onClick={onDong}>{t('‹ Từng HV')}</button> }}>
      <div className="flex flex-col gap-5 pt-4">
        {xong.size > 0 && (
          <div className="flex flex-col gap-1">
            <DaiVuaLuu key={vuaXn?.lan ?? 0} ai={null} onHoanTac={() => setVuaXn(null)}
              x={{ chu: chuXong.charAt(0).toUpperCase() + chuXong.slice(1), phu: ds.filter((x) => xong.has(x.key)).map((x) => x.studentName).join(' · '), hoanTac: hoanTacLo }} />
          </div>
        )}
        {conLai.length > 0 && laChon && <>
          {loiDl && !dl && <p role="alert" className="m-0 text-sm text-bad">{loiDl.message} <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={taiDl}>{t('Thử lại')}</button></p>}
          <div className="overflow-hidden rounded-[10px] border text-sm" style={{ borderColor: 'var(--line-strong)', background: 'var(--surface)' }}>
            <div className={`${COT_CHON} min-h-[36px] px-3 text-[13px] font-semibold text-dim`} aria-hidden><span>{t('HV')}</span><span>SOS</span><span>{t('PA đang chạy')}</span><span>{t('Chọn PA')}</span><span /></div>
            <ul aria-label={t('Học viên')} className="m-0 list-none p-0">{thuTu.map(dongChon)}{dsThieu.map((x) => <DongThieuMoTa key={`thieu-${x.id}`} x={x} onXong={() => nhanThieu(x)} />)}</ul>
          </div>
          {canForm.length > 0 && (
            <section className="flex flex-col gap-3.5">
              <MucH>{t('Phương án · {loai}', { loai: dich(tenLoai) })}<TheMuc>{t('theo quy chế')}</TheMuc>{mocs.length === 1 && <TheMuc>{dich(mocs[0])}</TheMuc>}</MucH>
              {oNoiDung}
              <div className="grid gap-3 sm:grid-cols-2">{oBatDau}</div>
            </section>
          )}
        </>}
        {conLai.length > 0 && !laChon && (
          <CanLam>
            {tenLoai && <span className="text-[14px] font-bold text-slate-100">{dich(tenLoai)}{it.sos ? <span className="ml-2 text-[13px] font-normal text-slate-400">{t('quy chế SOS {sos}', { sos: it.sos })}</span> : null}</span>}
            {oNoiDung}
            <div className="grid gap-3 sm:grid-cols-2">{oBatDau}</div>
            <div>
              <span className="mb-1.5 block text-[13px] font-semibold text-slate-300">{t('Học viên')} · <span className="tabular-nums">{chon.length}/{conLai.length}</span></span>
              <ul className="m-0 list-none divide-y rounded-lg border p-0" style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>
                {thuTu.map((x) => {
                  const co = tick.has(x.key);
                  return (
                    <li key={x.key} className="px-2.5 py-2">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <label className={`flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-center gap-2.5 sm:min-h-0 ${co ? '' : 'opacity-60'}`}>
                          {oTick(x)}
                          <span className="min-w-0">
                            <span className="block font-semibold text-slate-100">{x.studentName}</span>
                            <small className="block text-[12px] text-slate-500">{[dich(x.conPhu), coNguoiDay(x.pa?.kind ?? 'self_study') ? x.pa?.nguoi : null].filter(Boolean).join(' · ')}{co ? '' : ` · ${t('bỏ tick')}`}</small>
                          </span>
                        </label>
                        {nutRieng(x)}
                      </div>
                      {baoMay(x)}
                      {khoiRieng(x)}
                    </li>
                  );
                })}
              </ul>
            </div>
            {/* GD-4b Q14: dòng quy chế cuối form — ngày Bắt đầu chung đang chọn. */}
            <DongQuyChe px="px-0" qc={quyCheXacNhanPa(ngay !== homNay ? nganNgay(ngay) : null)} />
          </CanLam>
        )}
      </div>
    </KhungPanel>
  );
}
