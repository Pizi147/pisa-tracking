import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../lib/api.ts';
import { resolveWeek } from '../../ui/Filters.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { useBamNgoai } from '../../ui/useBamNgoai.ts';
import { useGiuFocus } from '../../ui/giuFocus.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useKhoaGiay } from '../../ui/khoaGiay.ts';
import { addDaysStr } from '../../lib/format.ts';
import {
  hanNhanTinDoiGv, hanViecBanGiaoGv, mondayOfDate, ngay, tuanLich, xemDen,
  type DoiChoPc, type HieuLucVao, type KetQuaLuuPc, type SlotPhanCong, type XemTruocLuu,
} from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * HỘP NỔI NEO (PC-GV-C): vẽ qua portal, `position: fixed` đặt theo nút neo lúc mở (mép phải nút, dưới nút) — không bị khung bảng cuộn ngang cắt.
 * Cả hộp luôn nằm trong màn: tràn đáy thì dịch lên, cao hơn màn thì phần thân cuộn bên trong (đầu + chân hộp ghim). Vùng cuộn của trang là `<main>`
 * chứ không phải `window` nên KHÔNG tính theo `scrollY` (SUA-HVL-0611: hộp từng đứng yên ngoài màn, không bấm tới được nút chân).
 * `tamDuoi`: < 640 px / thẻ 375 → tấm dưới đáy màn có nền che (mockup v9 khu 5 375). Esc / bấm ra ngoài → `onDong`.
 */
export function NoiNeo({ neo, rong, tamDuoi, canh = 'duoi', nhan, giuFocus = true, onDong, children, className = '' }: {
  neo: HTMLElement | null; rong: number; tamDuoi?: boolean; /** `trai`: cạnh trái phần tử neo, ngang đầu nó (hộp Lưu cạnh panel Thông tin lớp — mockup v9 khu 9). */ canh?: 'duoi' | 'trai'; nhan: string; giuFocus?: boolean; onDong: () => void; children: ReactNode; className?: string;
}) {
  const hop = useRef<HTMLDivElement>(null);
  const [vt, setVt] = useState<{ top: number; left: number } | null>(null);
  useLayoutEffect(() => {
    if (tamDuoi || !neo) return undefined;
    const r = neo.getBoundingClientRect();   // chốt vị trí nút lúc mở: nội dung nạp xong / đổi kích thước thì chỉ dịch lại cho vừa màn, không nhảy theo cuộn
    const dat = () => {
      const w = Math.min(rong, window.innerWidth - 16);
      const h = hop.current?.offsetHeight ?? 0;
      const top0 = canh === 'trai' ? r.top : r.bottom + 6;
      const left = canh === 'trai' ? Math.max(8, r.left - w - 8) : Math.max(8, Math.min(r.right - w, window.innerWidth - 8 - w));
      const top = Math.max(8, Math.min(top0, window.innerHeight - h - 8));
      setVt((p) => (p && p.top === top && p.left === left ? p : { top, left }));
    };
    dat();
    const ro = new ResizeObserver(dat);
    if (hop.current) ro.observe(hop.current);
    window.addEventListener('resize', dat);
    return () => { ro.disconnect(); window.removeEventListener('resize', dat); };
  }, [neo, rong, tamDuoi, canh]);
  useGiuFocus(hop, giuFocus);
  const bam = useBamNgoai(true, () => onDong(), hop);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onDong(); neo?.focus(); } };
    /* Pha bắt: một Esc đóng hộp kể cả khi ô chọn người bên trong đang mở danh sách (giữ giá trị cũ). */
    document.addEventListener('keydown', esc, true);
    return () => document.removeEventListener('keydown', esc, true);
  }, [onDong, neo]);
  return createPortal(
    <>
      {tamDuoi && <div className="pc-che bg-black/60" aria-hidden="true" />}
      <div ref={hop} role="dialog" aria-label={nhan} tabIndex={-1} {...bam}
        className={`pc-hop shadow-xl ${tamDuoi ? 'pc-hop-duoi' : ''} ${className}`}
        style={tamDuoi ? undefined : { width: Math.min(rong, window.innerWidth - 16), top: vt?.top ?? -9999, left: vt?.left ?? 0 }}>
        {children}
      </div>
    </>,
    document.body,
  );
}

/** ✕ góc đầu hộp — cùng việc với Esc (hộp Lưu: "Quay lại sửa", giữ nháp). Đang lưu thì tắt. */
function NutDongHop({ busy, onDong }: { busy: boolean; onDong: () => void }) {
  return <button type="button" className="btn btn-sm btn-ghost pc-hop-x" aria-label={t('Đóng')} disabled={busy} onClick={onDong}>✕</button>;
}

export type LopLuuPc = { classId: number; code: string; slots: SlotPhanCong[]; phienBan: string };

/** Lưu không cặp A → B (Chưa có → B, A → Chưa có, đổi qua lại cùng người): hôm nay, không hộp. */
export function luuThang(lop: readonly Omit<LopLuuPc, 'code'>[]): Promise<KetQuaLuuPc> {
  return api.post<KetQuaLuuPc>('/phan-cong/luu', { lop: lop.map((l) => ({ classId: l.classId, slots: l.slots, phienBan: l.phienBan })), hieuLuc: { loai: 'hom-nay' } });
}

const KHOA_NHO = 'pc-hieu-luc';
const docNho = (): 'hom-nay' | 'tuan' => { try { return sessionStorage.getItem(KHOA_NHO) === 'tuan' ? 'tuan' : 'hom-nay'; } catch { return 'hom-nay'; } };
const ghiNho = (v: 'hom-nay' | 'tuan') => { try { sessionStorage.setItem(KHOA_NHO, v); } catch { /* chỉ là tiện lợi trong phiên */ } };

/** Ô tuần hiệu lực (GD-13c, mockup ⑥ K6c): ô gõ mã tuần "W4 SEP" + nút lịch (`ONgay` chuẩn) — chỉ thứ Hai từ tuần sau; mốc chờ cũ (đã qua) vẫn hiện để đổi. */
function OTuan({ value, onChange, homNay, nhan }: { value: string; onChange: (v: string) => void; homNay: string; nhan: string }) {
  const dau = addDaysStr(mondayOfDate(homNay), 7);
  return (
    <span className="pc-o-tuan">
      <ONgay kieu="tuan" moc="dau" gon value={value} toiThieu={value && value < dau ? value : dau} ariaLabel={nhan} onChange={(v) => { if (v) onChange(mondayOfDate(v)); }} />
    </span>
  );
}

/** Radio Hiệu lực: Ngay hôm nay {dd/mm} · Từ tuần [W? MON ▾] — dùng chung hộp Lưu và Đổi mốc. */
function ChonHieuLuc({ loai, tuan, homNay, onLoai, onTuan }: {
  loai: 'hom-nay' | 'tuan'; tuan: string; homNay: string; onLoai: (v: 'hom-nay' | 'tuan') => void; onTuan: (v: string) => void;
}) {
  return (
    <div className="pc-hieu-luc" role="radiogroup" aria-label={t('Hiệu lực')}>
      <label className={loai === 'hom-nay' ? 'chon' : ''}>
        <input type="radio" checked={loai === 'hom-nay'} onChange={() => onLoai('hom-nay')} />{t('Ngay hôm nay')} <span className="so">{ngay(homNay, homNay)}</span>
      </label>
      <label className={loai === 'tuan' ? 'chon' : ''}>
        <input type="radio" checked={loai === 'tuan'} onChange={() => onLoai('tuan')} />{t('Từ tuần')}
        <OTuan value={tuan} homNay={homNay} nhan={t('Tuần hiệu lực')} onChange={(v) => { onTuan(v); onLoai('tuan'); }} />
      </label>
    </div>
  );
}

const hieuLucGui = async (loai: 'hom-nay' | 'tuan', tuan: string): Promise<HieuLucVao> =>
  (loai === 'hom-nay' ? { loai: 'hom-nay' } : { loai: 'tuan', tuanId: (await resolveWeek(tuan)).id });

/**
 * HỘP LƯU PHÂN CÔNG (PC-GV-C, mockup v9 khu 5; PR-D dùng ở hồ sơ lớp): mở khi có ít nhất một cặp A → B. Gọi `xem-truoc` MỘT lần; hiệu lực
 * (Ngay hôm nay / Từ tuần, nhớ trong phiên) · mỗi cặp một ô tích "Tạo việc bàn giao" (mặc định có) + dòng Case giữ / nhận ngay (N140) · PA chuyển luôn NGOÀI
 * vùng bấm (việc đang mở luôn chuyển) · tải bàn giao · quyền xem của GV cũ · nút chính nói kết quả. Lỗi lưu (409 / 400 có `classId`) trả về nơi gọi
 * (`onLoi`) — nơi gọi giữ mọi dòng nháp.
 */
export function HopLuuPhanCong({ lop, tuanMacDinh, onQuayLai, onDaLuu, onLoi, neo = 'dong', canh, neoEl, ten }: {
  lop: LopLuuPc[];
  /** Thứ Hai của lịch chờ đang đổi (ô Chờ đổi chọn người khác cùng mốc) — mở sẵn "Từ tuần" đó. */
  tuanMacDinh?: string | null;
  onQuayLai: () => void;
  onDaLuu: (kq: KetQuaLuuPc & { viec: number; nguoiCu: string | null }) => void;
  onLoi?: (e: unknown) => void;
  neo?: 'dong' | 'tam-duoi';
  canh?: 'duoi' | 'trai';
  neoEl?: HTMLElement | null;
  /** Tên người theo id (ứng viên + người giữ ô) — nơi gọi đã nạp. */
  ten: (id: number | null) => string;
}) {
  const { homNay } = useNgayNghiepVu();
  const hn = homNay ?? '';
  const [xt, setXt] = useState<XemTruocLuu | null>(null);
  const [loiXt, setLoiXt] = useState<string | null>(null);
  const [loai, setLoai] = useState<'hom-nay' | 'tuan'>(tuanMacDinh ? 'tuan' : docNho);
  const [tuan, setTuan] = useState(tuanMacDinh ?? (hn ? addDaysStr(mondayOfDate(hn), 7) : ''));
  const [boTao, setBoTao] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let huy = false;
    api.post<XemTruocLuu>('/phan-cong/xem-truoc', { lop: lop.map((l) => ({ classId: l.classId, slots: l.slots })) })
      .then((r) => {
        if (huy) return;
        setXt(r);
        /* PR-08 (B3-06): sửa nhầm trong ngày (người mất ô vừa nhận chính ô này hôm nay) → bỏ tích sẵn "Tạo việc bàn giao" — tích lại được. */
        setBoTao(new Set(r.lop.flatMap((l) => l.cap.filter((c) => c.suaNham).map((c) => `${l.classId}|${c.khoa}`))));
      })
      .catch((e: any) => { if (!huy) setLoiXt(e?.message ?? t('Không đọc được')); });
    return () => { huy = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const khoa = (classId: number, k: string) => `${classId}|${k}`;
  const nhieu = lop.length > 1;
  const cap = (xt?.lop ?? []).flatMap((l) => l.cap.map((c) => ({ ...c, classId: l.classId, soEm: l.soEm, bpxl: l.bpxl ?? '', head: l.head ?? '' })));
  /* #8 (G4-15): ô mà người giao vừa nhận lớp (việc bàn giao còn mở trỏ họ) — máy chủ không tạo việc mới (huỷ / đổi người nhận việc cũ). */
  const tao = cap.filter((c) => !boTao.has(khoa(c.classId, c.khoa)) && !c.cotMo);
  /* Một việc = (lớp, người viết): cùng GV cũ cùng lớp nhiều ô → một việc nhiều cột (đặc tả 2b). */
  const viec = new Map<string, { cot: string[]; soEm: number; nguoi: string }>();
  for (const c of tao) {
    const ai = c.nguoiViet.loai === 'ql' ? 'ql' : String(c.nguoiViet.id);
    const k = `${c.classId}|${ai}`;
    const v = viec.get(k) ?? { cot: [], soEm: c.soEm, nguoi: c.nguoiViet.loai === 'ql' ? (c.head ? `Head ${c.head}` : t('Head chi nhánh')) : ten(c.nguoiViet.id) };
    v.cot.push(c.nhan);
    viec.set(k, v);
  }
  const soViec = viec.size;
  const con = useKhoaGiay(soViec > 0);   // N367: còn ô tích → sắp giao việc, nút chính chờ 5 giây
  const soGopY = [...viec.values()].reduce((n, v) => n + v.cot.length * v.soEm, 0);
  const nguoiCu = [...new Set(cap.map((c) => c.nguoiCu))];
  const nguoiMoi = [...new Set(cap.map((c) => c.nguoiMoi))];
  const motCap = nguoiCu.length === 1 && nguoiMoi.length === 1;
  const tenCu = motCap ? ten(nguoiCu[0]) : t('GV cũ');
  const tenMoi = motCap ? ten(nguoiMoi[0]) : t('GV mới');
  const ngayHl = loai === 'hom-nay' ? hn : tuan;
  const hanBg = ngayHl ? hanViecBanGiaoGv(ngayHl, hn) : hn;   // PR-08 (B3-04): cùng hàm hạn việc thật của máy chủ
  const soO = lop.reduce((n, l) => n + (xt?.lop.find((x) => x.classId === l.classId)?.cap.length ?? 0), 0);
  const soHv = (xt?.lop ?? []).reduce((n, l) => n + l.soEm, 0);

  const luu = async () => {
    if (busy) return;
    setBusy(true);
    ghiNho(loai);
    try {
      const hieuLuc = await hieuLucGui(loai, tuan);
      const kq = await api.post<KetQuaLuuPc>('/phan-cong/luu', {
        lop: lop.map((l) => ({
          classId: l.classId, slots: l.slots, phienBan: l.phienBan,
          banGiao: Object.fromEntries(cap.filter((c) => c.classId === l.classId).map((c) => [c.khoa, !boTao.has(khoa(c.classId, c.khoa))])),
        })),
        hieuLuc,
      });
      /* #8 (G4-15): toast theo số việc máy chủ thật sự tạo (đổi về GV cũ = huỷ việc cũ, không tạo việc). */
      const soThat = kq.viec ?? soViec;
      onDaLuu({ ...kq, viec: soThat, nguoiCu: soThat && motCap ? tenCu : null });
    } catch (e) {
      setBusy(false);
      onLoi?.(e);
    }
  };

  const tieuDe = nhieu ? t('Lưu phân công · {n} lớp', { n: lop.length }) : t('Lưu phân công · {lop}', { lop: lop[0]?.code ?? '' });
  const capHtml = (c: (typeof cap)[number]) => {
    const k = khoa(c.classId, c.khoa);
    /* N140 (PR-08 B3-02): Case của GV cũ giữ tới hết kỳ cuối rồi mới sang; không còn gì (lưu hôm nay) → người nhận chọn Tiếp tục / Dừng hẳn ngay. PA của Case khác chuyển luôn. */
    const soGiu = loai === 'hom-nay' ? c.soGiu : c.soCase;
    const soTha = loai === 'hom-nay' ? c.soTha : 0;
    return (
      <div key={k} className="pc-cap">
        <span className="ky">{c.nhan}</span>
        <span className="doi-ng"><span className="cu">{ten(c.nguoiCu)}{c.nguoiViet.loai !== 'gv-cu' ? ` (${t('đã nghỉ')})` : ''}</span> → <span className="moi">{ten(c.nguoiMoi)}</span></span>
        {c.cotMo ? (
          <span className="ct">{c.cotMo.veLai
            ? t('Không tạo việc — huỷ việc bàn giao của {gv}.', { gv: ten(c.cotMo.nguoiCuViec) })
            : t('Không tạo việc — việc bàn giao của {gv} chuyển người nhận sang {moi}.', { gv: ten(c.cotMo.nguoiCuViec), moi: ten(c.nguoiMoi) })}</span>
        ) : (
          <label className="tao">
            <input type="checkbox" checked={!boTao.has(k)} aria-label={t('Tạo việc bàn giao {mon} cho {gv}', { mon: c.nhan, gv: ten(c.nguoiCu) })}
              onChange={(e) => setBoTao((s) => { const n = new Set(s); if (e.target.checked) n.delete(k); else n.add(k); return n; })} />
            {t('Tạo việc bàn giao · báo BPXL')}
          </label>
        )}
        {/* LPB-2b (mockup v28 L1c / L1d): một tích = hai việc (Bàn giao cho GV cũ + Nhận thông tin cho BPXL), mỗi việc một dòng hạn; bỏ tích nói rõ không việc nào. */}
        {!c.cotMo && (boTao.has(k)
          ? <span className="ct">{t('Không tạo việc nào cho cặp này')}</span>
          : <span className="ct">{t('Bàn giao · hạn {ngay}', { ngay: ngay(hanBg, hn) })}<br />{t('BPXL {ten} nhận thông tin · hạn {ngay}', { ten: c.bpxl, ngay: ngay(ngayHl ? hanNhanTinDoiGv(ngayHl, hn) : hn, hn) }).replace(/ {2,}/g, ' ')}</span>)}
        {soGiu > 0 && <span className="ct">{t('{cu} giữ tới hết kỳ cuối, rồi chuyển sang {gv}: {n} Case.', { cu: c.nguoiGiu.map(ten).join(', '), gv: ten(c.nguoiMoi), n: soGiu })}</span>}
        {soTha > 0 && <span className="ct">{t('{gv} nhận ngay, chọn Tiếp tục / Dừng hẳn: {n} Case.', { gv: ten(c.nguoiMoi), n: soTha })}</span>}
        {c.soPa > 0 && <span className="ct">{t('Luôn chuyển sang {gv}: {ds}.', { gv: ten(c.nguoiMoi), ds: t('{n} PA', { n: c.soPa }) })}</span>}
        {c.nguoiViet.loai !== 'gv-cu' && (
          <span className="ct">{c.nguoiViet.loai === 'gvcn'
            ? t('{gv} đã nghỉ → việc bàn giao do GVCN {x} viết.', { gv: ten(c.nguoiCu), x: ten(c.nguoiViet.id) })
            : t('{gv} đã nghỉ → việc bàn giao do Head chi nhánh viết.', { gv: ten(c.nguoiCu) })}</span>
        )}
      </div>
    );
  };

  return (
    <NoiNeo neo={neoEl ?? null} rong={nhieu ? 560 : 480} tamDuoi={neo === 'tam-duoi'} canh={canh} nhan={tieuDe} onDong={() => { if (!busy) onQuayLai(); }}>
      <div className="pc-hop-dau">
        <NutDongHop busy={busy} onDong={onQuayLai} />
        <h3>{tieuDe}</h3>
        <span className="ng">{nhieu ? `${t('{n} ô đổi', { n: soO })} · ${lop.map((l) => l.code).join(' · ')}` : `${t('{n} ô đổi', { n: soO })} · ${t('{n} HV', { n: soHv })}`}</span>
      </div>
      <div className="pc-hop-than">
        {!xt && !loiXt && <p className="m-0 text-sm text-slate-400">{t('Đang tải…')}</p>}
        {loiXt && <p className="m-0 text-sm text-late" role="alert">{loiXt}</p>}
        {xt && (
          <>
            <div>
              <span className="nhan-t">{nhieu ? t('Hiệu lực · chung cho {n} lớp', { n: lop.length }) : t('Hiệu lực')}</span>
              <ChonHieuLuc loai={loai} tuan={tuan} homNay={hn} onLoai={setLoai} onTuan={setTuan} />
              <div className="chu-hl">
                {nhieu ? t('Lớp cần mốc khác: bấm Lưu ở cuối dòng lớp đó.')
                  : loai === 'hom-nay' ? t('{b} dạy và nhận Case mới / việc từ hôm nay.', { b: tenMoi })
                    : t('Tới hết {truoc} {a} dạy như cũ. Từ {tuan} ({ngay}) {b} dạy, nhận Case mới / việc.', { truoc: tuanLich(addDaysStr(tuan, -7), hn), a: tenCu, tuan: tuanLich(tuan, hn), ngay: ngay(tuan, hn), b: tenMoi })}
              </div>
            </div>
            <div>
              <span className="nhan-t">{t('Đổi người')}</span>
              <div className="pc-ds-cap">
                {nhieu ? xt.lop.filter((l) => l.cap.length).map((l) => {
                  const sv = new Set(l.cap.filter((c) => !boTao.has(khoa(l.classId, c.khoa))).map((c) => (c.nguoiViet.loai === 'ql' ? 'ql' : c.nguoiViet.id))).size;
                  return (
                    <div key={l.classId} className="pc-nhom-cap">
                      <span className="tl">{l.code} <span className="phu">· {t('{n} việc', { n: sv })}</span></span>
                      {cap.filter((c) => c.classId === l.classId).map(capHtml)}
                    </div>
                  );
                }) : cap.map(capHtml)}
              </div>
            </div>
            {soViec > 0 && (
              <div className="pc-ket-bg">
                <span>→ {nguoiCu.length === 1 && soViec === 1
                  ? <><b>{t('1 việc')}</b> {t('cho {gv}', { gv: [...viec.values()][0].nguoi })} · {[...viec.values()][0].cot.join(', ')} × {t('{n} HV', { n: [...viec.values()][0].soEm })} = <b>{t('{n} góp ý', { n: soGopY })}</b></>
                  : <b>{t('{n} việc · {k} góp ý', { n: soViec, k: soGopY })}</b>}</span>
                {/* LPB-2b: hạn là MỘT khối — cả khối xuống dòng cùng nhau, không rơi lẻ một viên. */}
                <span className="pc-han">{t('hạn {ngay}', { ngay: ngay(hanBg, hn) })}</span>
              </div>
            )}
            {cap.length > 0 && (
              <div className="pc-chu-xem">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
                <span>{nhieu ? t('{a} còn xem {n} lớp này ít nhất tới {ngay}.', { a: tenCu, n: lop.length, ngay: ngay(xemDen(ngayHl), hn) })
                  : t('{a} còn xem lớp này ít nhất tới {ngay}.', { a: tenCu, ngay: ngay(xemDen(ngayHl), hn) })} {t('Điểm đã chấm giữ tên GV cũ.')}</span>
              </div>
            )}
          </>
        )}
      </div>
      <div className="pc-hop-chan">
        <button type="button" className="btn btn-sm" disabled={busy} onClick={onQuayLai}>{t('Quay lại sửa')}</button>
        <button type="button" className={`btn btn-sm btn-primary ${soViec ? 'nut-khoa-giay' : ''}`} disabled={busy || !xt || con > 0} onClick={() => void luu()}>
          {busy ? t('Đang lưu…') : soViec === 0 ? t('Lưu') : `${t('Lưu và giao việc')}${con > 0 ? ` (${con})` : ''}`}
        </button>
      </div>
    </NoiNeo>
  );
}

/**
 * HỘP CHỜ ĐỔI (mockup v9 khu 5, nút "Chờ đổi" cuối dòng): các cặp đang chờ + mốc · câu hậu quả · Đổi mốc… (Ngay hôm nay / Từ tuần) · Huỷ lịch đổi.
 * Mọi thao tác có Hoàn tác (`dao`) — nơi gọi dựng toast.
 */
export function HopChoDoi({ code, cho, nhanO, ten, neoEl, tamDuoi, onDong, onXong }: {
  code: string; cho: DoiChoPc[]; nhanO: (khoa: string) => string; ten: (id: number | null) => string;
  neoEl: HTMLElement | null; tamDuoi?: boolean; onDong: () => void;
  onXong: (viec: 'doi-moc' | 'huy', kq: { dao: number }) => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const hn = homNay ?? '';
  const [doiMoc, setDoiMoc] = useState(false);
  const [loai, setLoai] = useState<'hom-nay' | 'tuan'>('tuan');
  const [tuan, setTuan] = useState(cho[0]?.hieuLuc ?? '');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const ids = cho.map((c) => c.id);
  const mon = cho.map((c) => nhanO(c.khoa)).join(', ');
  const chay = async (viec: 'doi-moc' | 'huy') => {
    setBusy(true); setLoi(null);
    try {
      const kq = viec === 'huy' ? await api.post<{ dao: number }>('/phan-cong/cho/huy', { ids })
        : await api.post<{ dao: number }>('/phan-cong/cho/doi-moc', { ids, hieuLuc: await hieuLucGui(loai, tuan) });
      onXong(viec, kq);
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); setBusy(false); }
  };
  const tieuDe = t('Chờ đổi · {lop}', { lop: code });
  return (
    <NoiNeo neo={neoEl} rong={380} tamDuoi={tamDuoi} nhan={tieuDe} onDong={() => { if (!busy) onDong(); }}>
      <div className="pc-hop-dau">
        <NutDongHop busy={busy} onDong={onDong} />
        <h3>{tieuDe}</h3>
        <span className="ng">{t('từ {tuan} ({ngay})', { tuan: tuanLich(cho[0]?.hieuLuc, hn), ngay: ngay(cho[0]?.hieuLuc, hn) })}</span>
      </div>
      <div className="pc-hop-than" style={{ gap: 10 }}>
        <div className="pc-ds-cap">
          {cho.map((c) => (
            <div key={c.id} className="pc-cap">
              <span className="ky">{nhanO(c.khoa)}</span>
              <span className="doi-ng"><span className="cu">{ten(c.nguoiCu)}</span> → <span className="moi">{ten(c.nguoiMoi)}</span></span>
              {c.loi && <span className="ct text-late">⚠ {t('chưa đổi được: {loi}', { loi: c.loi })}</span>}
            </div>
          ))}
        </div>
        {/* Mockup v9 khu 5: "Việc bàn giao của A: a/b em đã viết · hạn" — một dòng mỗi việc (các cặp cùng GV cũ chung một việc). */}
        {[...new Map(cho.filter((c) => c.banGiao).map((c) => [c.banGiao!.id, c] as const)).values()].map((c) => (
          <div key={c.banGiao!.id} className="pc-ket-bg flex-wrap gap-y-1">
            <span>{t('Việc bàn giao của {gv}:', { gv: ten(c.nguoiCu) })} <b>{t('{a}/{b} HV', { a: c.banGiao!.du, b: c.banGiao!.tong })}</b> {t('đã viết')}</span>
            <span className="pc-han">{t('hạn {ngay}', { ngay: ngay(c.banGiao!.han, hn) })}</span>
          </div>
        ))}
        {doiMoc && <ChonHieuLuc loai={loai} tuan={tuan} homNay={hn} onLoai={setLoai} onTuan={setTuan} />}
        <div className="pc-chu-xem"><span>{t('Huỷ lịch đổi = huỷ cả việc bàn giao; phần đã viết giữ ở lịch sử lớp, Hoàn tác được.')}</span></div>
        {loi && <p className="m-0 text-sm text-late" role="alert">{loi}</p>}
      </div>
      <div className="pc-hop-chan">
        {doiMoc
          ? <>
              <button type="button" className="btn btn-sm" disabled={busy} onClick={() => setDoiMoc(false)}>{t('Quay lại')}</button>
              <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={() => void chay('doi-moc')}>{busy ? t('Đang lưu…') : t('Lưu mốc mới')}</button>
            </>
          : <>
              <button type="button" className="btn btn-sm" disabled={busy || !ids.length} onClick={() => setDoiMoc(true)}>{t('Đổi mốc…')}</button>
              <button type="button" className="btn btn-sm" disabled={busy || !ids.length} onClick={() => void chay('huy')}>{t('Huỷ lịch đổi ({mon})', { mon })}</button>
            </>}
      </div>
    </NoiNeo>
  );
}
