import { NgaySinh } from '../../classes/TenEm.tsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api, invalidate } from '../../../lib/api.ts';
import { baoXepCoHoanTac } from './hoanTacXep.ts';
import { useApi } from '../../../lib/useApi.ts';
import { useNgayNghiepVu } from '../../../ui/ngayNghiepVu.ts';
import { KhungPanel, Khoi, boChuRoi } from '../../../ui/KhungPanel.tsx';
import { useLoiForm } from '../../../ui/loiForm.tsx';
import { ChonLop } from '../../../ui/ChonLop.tsx';
import { OTrong, Nhan, type ToneNhan } from '../../../ui/Nhan.tsx';
import { useToast } from '../../../ui/Toast.tsx';
import { NutChon } from '../../../ui/ui.tsx';
import { O_TRONG,
  LOP_HET_KHOA, emGiuLaiSauLuu, gomBaiXemTruoc, gomChip, mondayOfDate, kyHieuLop, nhanTuanKhoa, tenMon, tenMonNgan, tomTatHangLoat, tuanLich, tuanMt0DienSan,
  type BaiXemTruoc, type DongHangLoat, type KyNangKH,
  dsLoi,
} from '@shared/domain/index.ts';
import { moiKhoaGui } from '@shared/domain/khoaGui.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { KY, chuTinhTrang, dotCuaEm, emXongDot, khoaDot, laDotMt0, nhanDot, thanDot, type DotChon, type LopKH, type LuoiThuongData } from './kieu.ts';
import { KhungXepLich } from './NganXepLichMt.tsx';
import { TuanNho, resolveTuan, type Tuan } from './TuanNho.tsx';

const TONE_GHI_CHU: Record<BaiXemTruoc['ghiChu'], { tone: ToneNhan; chu: string }> = {
  moi: { tone: 'muted', chu: t('Mới') }, doi: { tone: 'doing', chu: t('Đổi') }, giu: { tone: 'muted', chu: t('Giữ') },
  'canh-bao': { tone: 'soon', chu: t('Cảnh báo') }, chan: { tone: 'bad', chu: t('Chặn') },
};

/** Lớp tự chọn khi mở panel, đổi cấp: còn học và có HV (K8-L15). */
const lopTuChon = (ds: LopKH[]) => ds.find((l) => l.soHv > 0 && l.tomTat !== LOP_HET_KHOA) ?? null;

type Hang = { studentId: number; ten: string; dob?: string | null; o: (d: DotChon) => { attemptId: number | null; kn: Parameters<typeof gomChip>[0] } };

/**
 * XẾP LỊCH TEST — KHUNG LỚP THƯỜNG (R9, mockup 14 (3); PR-XLMT K4-19, Q3: MỘT lớp mỗi lần) — `KhungPanel` rộng 720px: chip chương
 * trình + ô Lớp ở đầu, rồi Đợt · Học viên · Môn · Xem trước; chân dính: Đóng trái, `Lưu lịch cho {a} em · {b} bài` phải. Đợt =
 * Giữa khoá / Cuối khoá theo mốc chương trình, tuần đề xuất của lớp. Khung Fast Track là `NganXepLichMt` (công tắc đầu ngăn).
 * TỰ TẢI lưới của lớp — không nhận lưới từ cha.
 *
 * Xem trước gọi `/ke-hoach-test/hang-loat` với `xemTruoc:true` mỗi khi khối 1–3 đổi. Lưu theo EM (Q1): em có bài bị chặn
 * thì cả em không lưu. R9b: lưu xong mà còn em lỗi thì panel KHÔNG đóng và chỉ còn các em đó — tick mặc định chỉ đặt MỘT
 * LẦN khi đổi đợt (không theo dữ liệu lưới), nên lưới tải lại sau khi lưu không ghi đè danh sách "chỉ em lỗi".
 */
export function NganXepHangLoat({ lopThuong, classIdBanDau, coFt, onDoiKhung, onClose, onDone }: {
  lopThuong: LopKH[]; classIdBanDau: number | null; coFt: boolean; onDoiKhung: (k: 'ft' | 'thuong') => void;
  onClose: () => void; onDone: () => void;
}) {
  const toast = useToast();
  /* Q3: chip chương trình lọc lớp (chỉ chương trình có lớp), rồi chọn MỘT lớp — tuần đề xuất khác nhau theo lớp. */
  const dsCt = useMemo(() => [...new Set(lopThuong.map((l) => l.chuongTrinh).filter((c): c is string => !!c))].sort(), [lopThuong]);
  const lopBanDau = lopThuong.find((l) => l.id === classIdBanDau) ?? lopTuChon(lopThuong.filter((l) => l.hvChuaCoLich > 0)) ?? lopTuChon(lopThuong);
  const [ctChon, setCtChon] = useState<string | null>(lopBanDau?.chuongTrinh ?? null);
  const [classId, setClassId] = useState<number | null>(lopBanDau?.id ?? null);
  const lopTheoCt = lopThuong.filter((l) => !ctChon || l.chuongTrinh === ctChon);
  const th = useApi<LuoiThuongData>(classId ? `/ke-hoach-test/thuong/${classId}` : null);
  const sanSang = !!th.data && th.data.classId === classId;

  const dots: DotChon[] = useMemo(() => [...(th.data?.cot ?? []).filter((c) => !c.bo), ...(th.data?.cotMt0 ? [{ kind: 'mt0', tenBai: undefined }] : [])]
    .map(({ kind, tenBai }) => ({ loai: 'thuong' as const, kind, tenBai })), [th.data]);

  const hangs: Hang[] = useMemo(
    () => (th.data?.hang ?? []).map((h) => ({ studentId: h.studentId, ten: h.ten, dob: h.dob, o: (d) => dotCuaEm({ loai: 'thuong', luoi: th.data!, hang: h }, d) })),
    [th.data],
  );
  /* Đổi lớp: đợt, tick, xem trước làm lại từ đầu. */
  useEffect(() => { setDot(null); daDatTick.current = null; }, [classId]);   // eslint-disable-line react-hooks/exhaustive-deps

  const dotXongCaLop = (d: DotChon) => hangs.length > 0 && hangs.every((h) => emXongDot(h.o(d)));
  const dotConXep = useMemo(() => dots.filter((d) => !dotXongCaLop(d)), [dots, hangs]);   // eslint-disable-line react-hooks/exhaustive-deps

  const [dot, setDot] = useState<DotChon | null>(null);
  useEffect(() => { if (!dot && dotConXep.length) setDot(dotConXep[0]); }, [dot, dotConXep]);
  const dotKey = dot ? khoaDot(dot) : null;
  /** Đợt 50a: các bài đều tên "Test" nên chọn theo tên cột máy chủ gửi ("Test · W2 SEP", "Test mới"). */
  const tenDot = (d: DotChon) => { const c = d.loai === 'thuong' && !laDotMt0(d) ? th.data?.cot.find((x) => x.kind === d.kind) : null; return c?.nhan.startsWith('Test') ? dich(c.nhan) : nhanDot(d); };
  /* K4-16, PF6: lặp ĐÚNG bộ môn của chương trình (Pre FOU một dòng Tổng hợp). N340: MT0 luôn 4 kỹ năng như MT. */
  const laMt0 = !!dot && laDotMt0(dot);
  const ky: readonly KyNangKH[] = laMt0 ? KY : th.data?.boMon ?? [];
  const ct = laMt0 ? null : th.data?.chuongTrinh ?? null;

  const emChuaXong = useMemo(
    () => (dot ? hangs.filter((h) => !emXongDot(h.o(dot))) : []),
    [hangs, dot],   // eslint-disable-line react-hooks/exhaustive-deps
  );

  /* R9b — tick mặc định CHỈ đặt lần đầu của mỗi đợt; `giuLoi` (chỉ em lỗi sau khi lưu) không bị lưới tải lại ghi đè. */
  const [ticked, setTicked] = useState<Set<number>>(new Set());
  const [giuLoi, setGiuLoi] = useState<number[] | null>(null);
  const [loiCuoi, setLoiCuoi] = useState<Map<number, string>>(new Map());
  const daDatTick = useRef<string | null>(null);
  useEffect(() => {
    if (!sanSang || !dotKey || daDatTick.current === dotKey) return;
    daDatTick.current = dotKey;
    setGiuLoi(null); setLoiCuoi(new Map());
    setTicked(new Set(emChuaXong.map((h) => h.studentId)));
  }, [dotKey, sanSang]);   // eslint-disable-line react-hooks/exhaustive-deps

  const dsEm = giuLoi ? emChuaXong.filter((h) => giuLoi.includes(h.studentId)) : emChuaXong;

  /* Kỹ năng + tuần. Mặc định theo Q18 (đặt lại mỗi lần đổi đợt). */
  const [boChon, setBoChon] = useState<ReadonlySet<KyNangKH>>(new Set());
  const chonKn = useMemo(() => Object.fromEntries(ky.map((k) => [k, !boChon.has(k)])) as Record<KyNangKH, boolean>, [ky, boChon]);
  const [tuan, setTuan] = useState<Record<KyNangKH, Tuan | null>>({} as Record<KyNangKH, Tuan | null>);
  const [ap, setAp] = useState<Tuan | null>(null);
  /* 6c (lỗi 5): tuần / môn / HV đã chỉnh tay chưa lưu → ✕ hỏi (tuần tự điền theo đợt không tính). */
  const [daChinh, setDaChinh] = useState(false);
  /* K8-L09: đổi khung, cấp, lớp, đợt đều làm lại từ đầu, nên hỏi như ✕. */
  const doi = (lam: () => void) => boChuRoi(() => { setDaChinh(false); lam(); }, t('Bỏ thay đổi'));
  const nghiepVu = useNgayNghiepVu().homNay;
  const homNay = nghiepVu ? mondayOfDate(nghiepVu) : null;
  useEffect(() => {
    if (!dotKey || !dot) return;
    let huy = false;
    const dat = (sIso: string | null, lrwIso: string | null) => {
      const lam = async () => {
        const s = sIso ? await resolveTuan(sIso) : null;
        const l = lrwIso ? (lrwIso === sIso ? s : await resolveTuan(lrwIso)) : null;
        if (!huy && l) setAp(l);
        if (!huy) setTuan(Object.fromEntries(ky.map((k) => [k, k === 'speaking' ? s : l])) as Record<KyNangKH, Tuan | null>);
      };
      void lam().catch(() => { /* người dùng vẫn chọn tay được */ });
    };
    if (dot.loai === 'thuong') {
      const de = laMt0 ? homNay && tuanMt0DienSan(th.data?.cotMt0?.deXuat, homNay) : th.data?.cot.find((c) => c.kind === dot.kind)?.deXuat ?? homNay;
      dat(de, de);
    }
    return () => { huy = true; };
  }, [dotKey, sanSang]);   // eslint-disable-line react-hooks/exhaustive-deps -- N394: không theo `homNay`, sang tuần mới lúc đang mở thì giữ tuần đã chọn

  const [force, setForce] = useState(true);
  const [dong, setDong] = useState<DongHangLoat[] | null>(null);
  const [dangXem, setDangXem] = useState(false);
  const [busy, setBusy] = useState(false);
  const lf = useLoiForm();
  const soDangXem = useRef(0);
  /* RA-LUONG-17: khoá chống gửi lặp — sinh MỘT lần khi mở panel, giữ qua thử lại; máy chủ so cả nội dung gửi (đổi em / tuần = lần lưu mới). */
  const khoaLuu = useRef(moiKhoaGui('xephl'));

  const studentIds = dsEm.filter((h) => ticked.has(h.studentId)).map((h) => h.studentId);
  const tuanGui = useMemo(() => {
    const o: Partial<Record<KyNangKH, number>> = {};
    for (const k of ky) if (chonKn[k] && tuan[k]) o[k] = tuan[k]!.periodId;
    return o;
  }, [chonKn, tuan, ky]);
  const khoaTuan = JSON.stringify(tuanGui);

  useEffect(() => {
    if (!classId || !dot || !Object.keys(tuanGui).length || !studentIds.length) { setDong(null); setDangXem(false); return; }
    const seq = ++soDangXem.current;
    setDangXem(true);
    const timer = setTimeout(() => {
      api.post<{ dong: DongHangLoat[]; daLuu: number }>('/ke-hoach-test/hang-loat', {
        classId, ...thanDot(dot), studentIds, tuan: tuanGui, xemTruoc: true,
      })
        .then((r) => { if (seq === soDangXem.current) { setDong(r.dong); setDangXem(false); } })
        .catch(() => { if (seq === soDangXem.current) { setDong(null); setDangXem(false); } });
    }, 300);
    return () => clearTimeout(timer);
  }, [classId, dotKey, khoaTuan, studentIds.join(',')]);   // eslint-disable-line react-hooks/exhaustive-deps

  /* Bỏ tick "Vẫn xếp bài có cảnh báo" thì em có cảnh báo không lưu (thành dòng lỗi) — số bài ở nút Lưu theo đó. */
  const dongLuu = useMemo(() => (dong ?? []).map((d) => (
    !force && d.hanhDong !== 'loi' && d.bai.some((b) => b.ghiChu === 'canh-bao') ? { ...d, hanhDong: 'loi' as const } : d
  )), [dong, force]);
  const tomTat = useMemo(() => tomTatHangLoat(dong ?? []), [dong]);
  const luuDuoc = useMemo(() => tomTatHangLoat(dongLuu), [dongLuu]);

  const coKn = ky.some((k) => chonKn[k]);
  const loi = dsLoi([
    { khoa: 'dot', nhan: t('Đợt'), chon: true }, { khoa: 'hoc-vien', nhan: t('Học viên'), chon: true }, { khoa: 'ky-nang', nhan: t('Môn'), chon: true },
  ], { dot, 'hoc-vien': studentIds.length, 'ky-nang': coKn });
  if (coKn && ky.some((k) => chonKn[k] && !tuan[k])) loi.push({ khoa: 'tuan', nhan: t('Tuần'), lyDo: t('Môn đã chọn còn thiếu tuần') });
  const thieu = loi.map((l) => l.nhan);
  const loiCua = (khoa: string) => (lf.daBam ? loi.find((l) => l.khoa === khoa)?.lyDo ?? null : null);
  const dongLoi = (khoa: string) => (loiCua(khoa) ? <span className="block text-xs text-late">{loiCua(khoa)}</span> : null);

  const luu = async () => {
    lf.bam();
    if (busy || thieu.length || !dot || !classId) return;
    if (luuDuoc.soEmLuu === 0) { toast.push('error', t('Chưa có bài nào lưu được — xem cột Ghi chú ở Xem trước.')); return; }
    setBusy(true);
    try {
      const r = await api.post<{ dong: DongHangLoat[]; daLuu: number; dao?: number }>('/ke-hoach-test/hang-loat', {
        classId, ...thanDot(dot), studentIds, tuan: tuanGui, force, xemTruoc: false, idempotencyKey: khoaLuu.current,
      });
      invalidate('/ke-hoach-test'); invalidate('/attempts'); invalidate('/cham');
      const conLai = emGiuLaiSauLuu(r.dong);
      baoXepCoHoanTac(toast, [r.dao], r.daLuu > 0 ? 'ok' : 'error', conLai.length ? t('Đã xếp {n} HV, còn {m} HV lỗi.', { n: r.daLuu, m: conLai.length }) : t('Đã xếp {n} HV.', { n: r.daLuu }), onDone);
      onDone();
      if (!conLai.length) { onClose(); return; }
      /* R9b: giữ panel, chỉ còn các em lỗi được tick sẵn để sửa tuần rồi lưu lại. */
      setLoiCuoi(new Map(r.dong.filter((d) => d.hanhDong === 'loi').map((d) => [d.studentId, d.loi ?? ''])));
      setGiuLoi(conLai); setTicked(new Set(conLai)); setDong(r.dong); lf.datLai();
    } catch (e: any) {
      toast.push('error', e.message ?? t('Không lưu được — thử lại.'));
    } finally {
      setBusy(false);
    }
  };

  const chinh = (
    <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => void luu()} disabled={busy || luuDuoc.soBaiLuu === 0}>
      {busy ? t('Đang lưu…') : t('Lưu lịch cho {n} HV · {b} bài', { n: luuDuoc.soEmLuu, b: luuDuoc.soBaiLuu })}
    </button>
  );
  /* Nút Lưu mờ thì nói còn thiếu gì. Tuần tự điền ngay sau khi mở nên chỉ báo khi đã chỉnh. */
  const thieuGi = !classId || !sanSang || dangXem || luuDuoc.soBaiLuu > 0 ? [] : [...loi.filter((l) => l.khoa !== 'tuan' || daChinh).map((l) => ({ nhan: l.nhan, lyDo: `${l.nhan}: ${l.lyDo}` })),
    ...(!loi.length && dong ? [{ nhan: '', lyDo: t('Chưa có bài nào lưu được — xem cột Ghi chú ở Xem trước.') }] : [])];
  const tatCaKn = ky.length > 0 && ky.every((k) => chonKn[k]);
  /* Chữ theo số môn thật: FT "cả 4 kỹ năng"; lớp thường "cả 4 môn"; Pre FOU "Chọn Tổng hợp". */
  const chuChonCa = ky.length === 1 ? t('Chọn {ten}', { ten: dich(tenMon(ct, ky[0])) }) : t('Chọn cả {n} môn', { n: ky.length });

  return (
    <KhungPanel hd="xep-lich-mt" tieuDe={t('Xếp lịch Test')} rong="rong" onDong={onClose}
      tabs={<KhungXepLich value="thuong" onChange={(k) => { if (k !== 'thuong') doi(() => onDoiKhung(k)); }} coFt={coFt} coThuong />}
      chan={{ huy: { nhan: t('Đóng'), onClick: onClose }, chinh, conThieu: thieuGi.length ? thieuGi : undefined, daSua: daChinh, chiChon: true }}>
      <Khoi tieuDe={t('Lớp')}>
        {dsCt.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {dsCt.map((c) => (
              <NutChon dau={null} key={c} nho chon={ctChon === c} onClick={() => {
                const cung = lopThuong.some((l) => l.id === classId && l.chuongTrinh === c);
                if (cung) setCtChon(c); else doi(() => { setCtChon(c); setClassId(lopTuChon(lopThuong.filter((l) => l.chuongTrinh === c))?.id ?? null); });
              }}>{kyHieuLop(c, null) ?? c}</NutChon>
            ))}
          </div>
        )}
        <ChonLop className="w-full sm:w-64" ariaLabel={t('Lớp')} value={classId} onChange={(id) => { if (id !== classId) doi(() => setClassId(id)); }}
          ds={lopTheoCt.map((l) => ({ id: l.id, ma: l.code, phu: [l.chiNhanh, t('{n} HV', { n: l.soHv })].filter(Boolean).join(' · ') }))} />
      </Khoi>
      {!classId ? <div className="py-6 text-sm text-slate-500">{t('Chọn một lớp để xếp lịch.')}</div> : !sanSang ? <div className="py-6 text-sm text-slate-500">{t('Đang tải lớp…')}</div> : (
        <>
          <Khoi tieuDe={t('Đợt')}>
            <div id={lf.oId('dot')} tabIndex={-1} className="flex flex-wrap gap-1.5 outline-none">
              {dots.map((d) => {
                const xong = dotXongCaLop(d);
                return (
                  <NutChon dau={null} key={khoaDot(d)} disabled={xong} chon={!!dot && khoaDot(dot) === khoaDot(d)} className={xong ? 'opacity-50' : ''}
                    title={xong ? t('Cả lớp đã xong đợt này') : undefined}
                    onClick={() => { if (khoaDot(d) !== dotKey) doi(() => setDot(d)); }}>{tenDot(d)}{xong && <span className="text-slate-400"> · {t('đã xong')}</span>}</NutChon>
                );
              })}
              {!dots.length && <span className="text-xs text-slate-500">{t('Lớp chưa có đợt nào.')}</span>}
            </div>
            {dongLoi('dot')}
          </Khoi>

          <Khoi tieuDe={t('Học viên · {a}/{b} đã chọn', { a: studentIds.length, b: dsEm.length })}>
            <div className="flex justify-end">
              <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0"
                onClick={() => { setDaChinh(true); setTicked(ticked.size === dsEm.length ? new Set() : new Set(dsEm.map((h) => h.studentId))); }}>
                {ticked.size === dsEm.length && dsEm.length > 0 ? t('Bỏ chọn') : t('Chọn cả')}
              </button>
            </div>
            <div id={lf.oId('hoc-vien')} tabIndex={-1} className="surface-2 rounded-lg p-2 outline-none">
              {dsEm.map((h) => {
                const o = dot ? h.o(dot) : { attemptId: null, kn: {} };
                const tinhTrang = o.attemptId ? dich(chuTinhTrang(o.kn, ct)) : t('{maDot} chưa xếp', { maDot: dot ? nhanDot(dot) : '' });
                const loi = loiCuoi.get(h.studentId);
                return (
                  <div key={h.studentId}>
                    <label className="flex min-h-[44px] items-center gap-2 py-1 text-sm text-slate-200 sm:min-h-[32px]">
                      <input type="checkbox" className="accent-sky-400" checked={ticked.has(h.studentId)}
                        onChange={(e) => {
                          const co = e.target.checked;
                          setDaChinh(true);
                          setTicked((s) => { const n = new Set(s); if (co) n.add(h.studentId); else n.delete(h.studentId); return n; });
                        }} />
                      <span className="ten-hv min-w-0 flex-1">{h.ten}<NgaySinh dob={h.dob} /></span>
                      <span className="shrink-0 text-xs text-slate-500">{tinhTrang}</span>
                    </label>
                    {loi && <div className="pb-1 pl-6 text-xs text-bad [overflow-wrap:anywhere]">{loi}</div>}
                  </div>
                );
              })}
              {!dsEm.length && <span className="text-xs text-slate-500">{t('Không có HV nào để xếp.')}</span>}
            </div>
            {dongLoi('hoc-vien')}
          </Khoi>

          <Khoi tieuDe={t('Môn')}>
            {/* Lớp một môn (Pre FOU): ô "Chọn …" trùng với ô môn bên dưới → ẩn. */}
            {ky.length > 1 && (
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-200 sm:min-h-[32px]">
              <input type="checkbox" id={lf.oId('ky-nang')} className="accent-sky-400" checked={tatCaKn}
                onChange={(e) => { setDaChinh(true); setBoChon(new Set(e.target.checked ? [] : ky)); }} />
              {chuChonCa}
            </label>
            )}
            {dongLoi('ky-nang')}
            <div id={lf.oId('tuan')} tabIndex={-1} className="space-y-3 outline-none">
            {ky.map((k) => (
              <DongKyNang key={k} k={k} ct={ct} oId={ky.length === 1 ? lf.oId('ky-nang') : undefined} laFt={false} tick={chonKn[k]} onTick={(v) => { setDaChinh(true); setBoChon((s) => { const n = new Set(s); if (v) n.delete(k); else n.add(k); return n; }); }}
                tuan={tuan[k]} goc={homNay} onTuan={(t) => { setDaChinh(true); setTuan((s) => ({ ...s, [k]: t })); }}
                nhanKhoa={dot?.loai === 'thuong' && tuan[k]
                  ? nhanTuanKhoa(tuan[k]!.weekStart, th.data?.khaiGiang ?? null, th.data?.tongTuan ?? null) : null} />
            ))}
            </div>
            {dongLoi('tuan')}
            <div className="grid items-start gap-2" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
              <div className="min-w-0">
                <span className="mb-1 block text-[12px] font-bold text-slate-200">{t('Áp một tuần cho mọi môn đã chọn')}</span>
                <TuanNho nam d={ap ?? { periodId: null, weekStart: null }} goc={homNay} onTuan={(t) => { setDaChinh(true); setAp(t); }} />
              </div>
              <button type="button" className="btn mt-[22px] min-h-[44px] sm:min-h-[32px]" disabled={!ap}
                onClick={() => setTuan((s) => {
                  const n = { ...s };
                  for (const k of ky) if (chonKn[k]) n[k] = ap;
                  return n;
                })}>{t('Áp')}</button>
            </div>
          </Khoi>

          <Khoi tieuDe={t('Xem trước')}>
            {dangXem ? (
              <div className="text-xs text-slate-500">{t('Đang tính…')}</div>
            ) : !dong ? (
              <div className="text-xs text-slate-500">{t('Chọn đợt, học viên và tuần để xem trước.')}</div>
            ) : (
              <div className="space-y-2">
                <div className="text-xs text-slate-300">
                  {t('{a} bài · {b} lưu được ({c} có cảnh báo) · {d} bị chặn', { a: tomTat.tongBai, b: tomTat.luuDuoc, c: tomTat.coCanhBao, d: tomTat.biChan })}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs" style={{ tableLayout: 'fixed', minWidth: 520 }}>
                    <colgroup><col style={{ width: 150 }} /><col style={{ width: 80 }} /><col style={{ width: 140 }} /><col /></colgroup>
                    <thead>
                      <tr className="text-left text-[12px]  text-slate-500">
                        <th className="py-1 font-bold">{t('Học viên')}</th><th className="py-1 font-bold">{t('Môn')}</th>
                        <th className="py-1 font-bold">{t('Tuần cũ → mới')}</th><th className="py-1 font-bold">{t('Ghi chú')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dong.map((d) => <DongXemTruoc key={d.studentId} d={d} ct={ct} />)}
                    </tbody>
                  </table>
                </div>
                {tomTat.coCanhBao > 0 && (
                  <label className="flex min-h-[44px] items-center gap-2 text-xs text-soon sm:min-h-0">
                    <input type="checkbox" className="accent-sky-400" checked={force} onChange={(e) => setForce(e.target.checked)} />
                    {t('Vẫn xếp {n} bài có cảnh báo', { n: tomTat.coCanhBao })}
                  </label>
                )}
                {tomTat.biChan > 0 && (
                  <div className="text-xs text-bad">{t('Bài bị chặn không lưu — sửa tuần ở khối Kỹ năng hoặc bỏ tích HV đó.')}</div>
                )}
              </div>
            )}
          </Khoi>
        </>
      )}
    </KhungPanel>
  );
}

/** Một dòng kỹ năng: ô tích · chữ · bộ chọn tuần gọn (+ nhãn tuần trong khoá của lớp thường). */
function DongKyNang({ k, ct, laFt, oId, tick, onTick, tuan, goc, onTuan, nhanKhoa }: {
  /** Mã chương trình lớp — tên môn theo chương trình (FOU G+V/P, Pre FOU Tổng hợp). FT: null. */
  ct: string | null; laFt: boolean;
  /** Lớp một môn không có ô "Chọn …" — ô môn nhận id để lỗi "chưa chọn môn" nhảy tới đúng chỗ. */
  oId?: string;
  k: KyNangKH; tick: boolean; onTick: (v: boolean) => void; tuan: Tuan | null; goc: string | null;
  onTuan: (t: Tuan) => void; nhanKhoa: string | null;
}) {
  return (
    <div className={`grid grid-cols-[20px_92px_minmax(0,1fr)] items-start gap-2 sm:grid-cols-[20px_108px_minmax(0,1fr)] ${tick ? '' : 'opacity-50'}`}>
      <input type="checkbox" id={oId} className="mt-3 accent-sky-400" checked={tick} onChange={(e) => onTick(e.target.checked)}
        aria-label={t('Chọn {ten}', { ten: dich(tenMon(ct, k)) })} />
      <div className="mt-2 text-sm text-slate-200">
        <b title={tenMon(ct, k)}>{tenMonNgan(ct, k)}</b>
        {tenMonNgan(ct, k) !== tenMon(ct, k) && <> <span className="text-slate-400">{tenMon(ct, k)}</span></>}
        {laFt && k === 'writing' && <span className="ml-1 cursor-help text-slate-500" title={t('W = chấm cả W1 và W2')}>ⓘ</span>}
      </div>
      <div className={`min-w-0 max-w-[320px] ${tick ? '' : 'pointer-events-none'}`}>
        <TuanNho nam d={tuan ?? { periodId: null, weekStart: null }} goc={goc} onTuan={onTuan} nhanKhoa={nhanKhoa} />
      </div>
    </div>
  );
}

/** Các dòng xem trước của MỘT em: bài cùng tuần/ghi chú gộp một dòng (`L R W — → W1 OCT`). */
function DongXemTruoc({ d, ct }: { d: DongHangLoat; ct: string | null }) {
  const nhom = gomBaiXemTruoc(d.bai);
  if (!nhom.length) {
    return (
      <tr className="border-t" style={{ borderColor: 'var(--line)' }}>
        <td className="ten-hv py-1.5 pr-2 text-slate-200">{d.ten}</td>
        <td className="py-1.5"><OTrong /></td><td className="py-1.5"><OTrong /></td>
        <td className="py-1.5"><Nhan tone="bad">{t('Chặn')}</Nhan> <span className="text-slate-400" title={d.loi ?? ''}>{d.loi}</span></td>
      </tr>
    );
  }
  return (
    <>
      {nhom.map((g, i) => {
        const t = TONE_GHI_CHU[g.ghiChu];
        return (
          <tr key={i} className={i === 0 ? 'border-t' : ''} style={{ borderColor: 'var(--line)' }}>
            <td className="ten-hv py-1.5 pr-2 text-slate-200">{i === 0 ? d.ten : ''}</td>
            <td className="py-1.5 font-bold text-slate-300">{g.kyNang.map((k) => tenMonNgan(ct, k)).join(' ')}</td>
            <td className="py-1.5 text-slate-300">{g.tu ? tuanLich(g.tu) : O_TRONG} → {g.den ? tuanLich(g.den) : O_TRONG}</td>
            <td className="min-w-0 py-1.5">
              <span className="flex min-w-0 items-center gap-1.5">
                <Nhan tone={t.tone}>{t.chu}</Nhan>
                {g.cau && <span className="truncate text-xs text-slate-400" title={g.cau}>{g.cau}</span>}
              </span>
            </td>
          </tr>
        );
      })}
    </>
  );
}
