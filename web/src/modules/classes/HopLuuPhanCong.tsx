import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../lib/api.ts';
import { resolveWeek } from '../../ui/Filters.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { BangHop, BangViec, DongHop3 } from '../../ui/HopGiaoViec.tsx';
import { ChuLuu, NutHoanTac } from '../../ui/KhuonViec.tsx';
import { useBamNgoai } from '../../ui/useBamNgoai.ts';
import { useGiuFocus } from '../../ui/giuFocus.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useKhoaGiay } from '../../ui/khoaGiay.ts';
import { addDaysStr } from '../../lib/format.ts';
import {
  casePaLuuPc, caseVanOPc, laCapBanGiao, mondayOfDate, ngay, tuanLich, viecLuuPc,
  type DoiChoPc, type DoiO, type HieuLucVao, type KetQuaLuuPc, type SlotPhanCong, type XemTruocLuu,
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

const xemTruoc = (lop: readonly Omit<LopLuuPc, 'code'>[]) => api.post<XemTruocLuu>('/phan-cong/xem-truoc', { lop: lop.map((l) => ({ classId: l.classId, slots: l.slots })) });
/** N560 ⑥: lần lưu không cặp A → B mà có ô thành "Chưa có" và người cũ còn giữ Case → trả bản xem trước để mở hộp; còn lại null, lưu thẳng như cũ. */
export async function hopCaseVanO(lop: readonly Omit<LopLuuPc, 'code'>[], doi: readonly DoiO[]): Promise<XemTruocLuu | null> {
  if (doi.some(laCapBanGiao) || !doi.some((d) => d.nguoiCu !== null && d.nguoiMoi === null)) return null;
  const x = await xemTruoc(lop);
  return caseVanOPc(x.lop).length ? x : null;
}

/** Đợt 36b (N487 ③): trạng thái của MỘT ô trống chọn là lưu — `hoanTac` có khi máy chủ trả khoá Hoàn tác (`lo`). */
export type LuuTaiO = { tt: 'dang' | 'da' | 'loi'; loi?: string; hoanTac?: () => Promise<void> };
/** Dòng ngay dưới ô vừa lưu: Đang lưu… · "✓ Đã lưu · Hoàn tác" · câu lỗi + Thử lại (ô giữ người vừa chọn). */
export function DongLuuO({ x, onThuLai, onHoanTac }: { x: LuuTaiO; onThuLai: () => void; onHoanTac: () => void }) {
  if (x.tt === 'loi') {
    return (
      <span className="pc-loi-o" role="alert">{t('Không lưu được: {loi}', { loi: x.loi ?? '' })}{' '}
        <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[12px] font-semibold sm:min-h-0" onClick={onThuLai}>{t('Thử lại')}</button>
      </span>
    );
  }
  return (
    <span className="mx-[9px] mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px]">
      <ChuLuu tt={x.tt} />{x.tt === 'da' && <NutHoanTac hoanTac={x.hoanTac} onHoanTac={onHoanTac} />}
    </span>
  );
}

const KHOA_NHO = 'pc-hieu-luc';
const docNho = (): 'hom-nay' | 'tuan' => { try { return sessionStorage.getItem(KHOA_NHO) === 'tuan' ? 'tuan' : 'hom-nay'; } catch { return 'hom-nay'; } };
const ghiNho = (v: 'hom-nay' | 'tuan') => { try { sessionStorage.setItem(KHOA_NHO, v); } catch { /* chỉ là tiện lợi trong phiên */ } };

/** Ô tuần hiệu lực (GD-13c, mockup ⑥ K6c): ô gõ mã tuần "W4 SEP" + nút lịch (`ONgay` chuẩn) — chỉ thứ Hai từ tuần sau; mốc chờ cũ (đã qua) vẫn hiện để đổi. */
function OTuan({ value, onChange, homNay, nhan }: { value: string; onChange: (v: string) => void; homNay: string; nhan: string }) {
  const dau = addDaysStr(mondayOfDate(homNay), 7);
  return (
    <span className="pc-o-tuan">
      <ONgay kieu="tuan" moc="dau" gon nutTrong value={value} toiThieu={value && value < dau ? value : dau} ariaLabel={nhan} onChange={(v) => { if (v) onChange(mondayOfDate(v)); }} />
    </span>
  );
}

/** Một hàng Hiệu lực: Hôm nay · Từ tuần [W? MON ▾] — dùng chung hộp Lưu và Đổi ngày. Bấm hoặc gõ vào ô tuần = chọn "Từ tuần". */
function ChonHieuLuc({ loai, tuan, homNay, onLoai, onTuan }: {
  loai: 'hom-nay' | 'tuan'; tuan: string; homNay: string; onLoai: (v: 'hom-nay' | 'tuan') => void; onTuan: (v: string) => void;
}) {
  return (
    <div className="pc-hl" role="radiogroup" aria-label={t('Hiệu lực')}>
      <b>{t('Hiệu lực')}</b>
      <label><input type="radio" checked={loai === 'hom-nay'} onChange={() => onLoai('hom-nay')} />{t('Hôm nay')}</label>
      <label><input type="radio" checked={loai === 'tuan'} onChange={() => onLoai('tuan')} />{t('Từ tuần')}</label>
      <span className={loai === 'tuan' ? '' : 'mo'} onClick={() => onLoai('tuan')} onInput={() => onLoai('tuan')}>
        <OTuan value={tuan} homNay={homNay} nhan={t('Tuần hiệu lực')} onChange={(v) => { onTuan(v); onLoai('tuan'); }} />
      </span>
    </div>
  );
}

/** Dòng "ô nào đổi": kỹ năng · GV cũ · GV mới · ô tích "Giao việc" (`children`). */
function DongDoi({ o, cu, moi, loi, children }: { o: string; cu: ReactNode; moi: string; loi?: ReactNode; children?: ReactNode }) {
  return (
    <div className="pc-r" role="row">
      <b role="cell">{o}</b><span role="cell" className="mo">{cu}</span><b role="cell">{moi}</b><span role="cell" className="cuoi">{children}</span>
      {loi && <span role="cell" className="loi">{loi}</span>}
    </div>
  );
}

const cotDoi = (giaoViec: boolean) => [t('Kỹ năng'), t('GV cũ'), t('GV mới'), giaoViec ? t('Giao việc') : ''];

const hieuLucGui = async (loai: 'hom-nay' | 'tuan', tuan: string): Promise<HieuLucVao> =>
  (loai === 'hom-nay' ? { loai: 'hom-nay' } : { loai: 'tuan', tuanId: (await resolveWeek(tuan)).id });

/**
 * HỘP LƯU PHÂN CÔNG (N382, khung `thiet-ke/v63/hop-ten-cot.html`; góc Phân công GV + panel lớp): mở khi có ít nhất một cặp A → B. Gọi `xem-truoc` MỘT lần.
 * Mỗi khối một bảng có tên cột (N390). Trên: mỗi ô đổi một dòng + ô tích "Giao việc" (mặc định có), Hiệu lực một hàng (nhớ trong phiên). Dưới: việc sẽ giao, Case / PA nếu có (N140), việc bàn giao cũ còn mở.
 * Lỗi lưu (409 / 400 có `classId`) trả về nơi gọi (`onLoi`) — nơi gọi giữ mọi dòng nháp.
 */
export function HopLuuPhanCong({ lop, san, tuanMacDinh, onQuayLai, onDaLuu, onLoi, neo = 'dong', canh, neoEl, ten }: {
  lop: LopLuuPc[];
  /** Bản xem trước nơi gọi vừa đọc (`hopCaseVanO`) — hộp không gọi lại. */
  san?: XemTruocLuu | null;
  /** Thứ Hai của lịch chờ đang đổi (ô Chờ đổi chọn người khác cùng mốc) — mở sẵn "Từ tuần" đó. */
  tuanMacDinh?: string | null;
  onQuayLai: () => void;
  /** `soViec` (43c): số dòng "Việc sẽ giao" hộp vừa kê, để khung việc vừa giao ghi cùng số (`viec` chỉ đếm Bàn giao). */
  onDaLuu: (kq: KetQuaLuuPc & { viec: number; soViec: number; nguoiCu: string | null }) => void;
  onLoi?: (e: unknown) => void;
  neo?: 'dong' | 'tam-duoi';
  canh?: 'duoi' | 'trai';
  neoEl?: HTMLElement | null;
  /** Tên người theo id (ứng viên + người giữ ô) — nơi gọi đã nạp. */
  ten: (id: number | null) => string;
}) {
  const { homNay } = useNgayNghiepVu();
  const hn = homNay ?? '';
  const [xt, setXt] = useState<XemTruocLuu | null>(san ?? null);
  const [loiXt, setLoiXt] = useState<string | null>(null);
  const [loai, setLoai] = useState<'hom-nay' | 'tuan'>(tuanMacDinh ? 'tuan' : docNho);
  const [tuan, setTuan] = useState(tuanMacDinh ?? (hn ? addDaysStr(mondayOfDate(hn), 7) : ''));
  const [boTao, setBoTao] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (san) return undefined;
    let huy = false;
    xemTruoc(lop)
      .then((r) => {
        if (huy) return;
        setXt(r);
        /* PR-08 (B3-06): sửa nhầm trong ngày (người mất ô vừa nhận chính ô này hôm nay) → bỏ tích sẵn "Giao việc" — tích lại được. */
        setBoTao(new Set(r.lop.flatMap((l) => l.cap.filter((c) => c.suaNham).map((c) => `${l.classId}|${c.khoa}`))));
      })
      .catch((e: any) => { if (!huy) setLoiXt(e?.message ?? t('Không đọc được')); });
    return () => { huy = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const khoa = (classId: number, k: string) => `${classId}|${k}`;
  const nhieu = lop.length > 1;
  const cap = (xt?.lop ?? []).flatMap((l) => l.cap.map((c) => ({ ...c, classId: l.classId, bpxl: l.bpxl, admin: l.admin, head: l.head, giao: !boTao.has(khoa(l.classId, c.khoa)) })));
  const ngayHl = loai === 'hom-nay' ? hn : tuan;
  const viec = hn && ngayHl ? viecLuuPc(cap, ngayHl, hn, ten) : [];
  /* #8 (G4-15): ô mà người giao vừa nhận lớp (việc bàn giao còn mở trỏ họ) — máy chủ không tạo việc mới, chỉ huỷ / đổi người nhận việc cũ. */
  const viecCu = [...new Map(cap.flatMap((c) => (c.cotMo ? [[`${c.cotMo.nguoiCuViec}|${c.cotMo.veLai}`, c.cotMo] as const] : []))).values()];
  const casePa = casePaLuuPc(cap, (xt?.lop ?? []).flatMap((l) => l.nhanThem));
  const vanO = caseVanOPc(xt?.lop ?? []);
  const con = useKhoaGiay(viec.length > 0);   // N367: còn ô tích → sắp giao việc, nút chính chờ 5 giây
  const nguoiCu = [...new Set(cap.map((c) => c.nguoiCu))];

  const luu = async () => {
    if (busy) return;
    setBusy(true);
    ghiNho(loai);
    try {
      const hieuLuc = await hieuLucGui(loai, tuan);
      const kq = await api.post<KetQuaLuuPc>('/phan-cong/luu', {
        lop: lop.map((l) => ({
          classId: l.classId, slots: l.slots, phienBan: l.phienBan,
          banGiao: Object.fromEntries(cap.filter((c) => c.classId === l.classId).map((c) => [c.khoa, c.giao])),
        })),
        hieuLuc,
      });
      /* #8 (G4-15): toast theo số việc máy chủ thật sự tạo (đổi về GV cũ = huỷ việc cũ, không tạo việc). */
      const soThat = kq.viec ?? 0;
      onDaLuu({ ...kq, viec: soThat, soViec: viec.length, nguoiCu: soThat && nguoiCu.length === 1 && new Set(cap.map((c) => c.nguoiMoi)).size === 1 ? ten(nguoiCu[0]) : null });
    } catch (e) {
      setBusy(false);
      onLoi?.(e);
    }
  };

  const tieuDe = nhieu ? t('Lưu phân công · {n} lớp', { n: lop.length }) : t('Lưu phân công · {lop}', { lop: lop[0]?.code ?? '' });
  /* Ô còn việc bàn giao cũ: bỏ tích chỉ bỏ việc của BPXL, việc cũ vẫn huỷ / đổi người nhận. */
  const coTich = (c: (typeof cap)[number]) => !c.cotMo || !!c.bpxl;
  const dongDoi = (c: (typeof cap)[number]) => {
    const k = khoa(c.classId, c.khoa);
    return (
      <DongDoi key={k} o={c.nhan} cu={<>{ten(c.nguoiCu)}{c.nguoiViet.loai !== 'gv-cu' && ` (${t('đã nghỉ')})`}</>} moi={ten(c.nguoiMoi)}>
        {coTich(c) && (
          <label>
            <input type="checkbox" checked={c.giao} aria-label={t('Giao việc {mon} cho {gv}', { mon: c.nhan, gv: c.cotMo ? c.bpxl : ten(c.nguoiCu) })}
              onChange={(e) => setBoTao((s) => { const n = new Set(s); if (e.target.checked) n.delete(k); else n.add(k); return n; })} />
          </label>
        )}
      </DongDoi>
    );
  };

  return (
    <NoiNeo neo={neoEl ?? null} rong={556} tamDuoi={neo === 'tam-duoi'} canh={canh} nhan={tieuDe} onDong={() => { if (!busy) onQuayLai(); }}>
      <div className="pc-hop-dau">
        <h3>{tieuDe}</h3>
        <NutDongHop busy={busy} onDong={onQuayLai} />
      </div>
      <div className="pc-hop-than">
        {!xt && (loiXt ? <p className="pc-hop-p text-late" role="alert">{loiXt}</p> : <p className="pc-hop-p text-dim">{t('Đang tải…')}</p>)}
        {xt && (
          <>
            <BangHop kieu="pc-b-doi" nhan={tieuDe} cot={cotDoi(cap.some(coTich))}>
              {xt.lop.map((l) => (
                <Fragment key={l.classId}>
                  {nhieu && <div className="pc-lopH" role="row"><span role="cell">{l.code}</span></div>}
                  {cap.filter((c) => c.classId === l.classId).map(dongDoi)}
                  {l.doiKhac.map((c) => <DongDoi key={c.khoa} o={c.nhan} cu={ten(c.nguoiCu)} moi={ten(c.nguoiMoi)} />)}
                </Fragment>
              ))}
            </BangHop>
            <ChonHieuLuc loai={loai} tuan={tuan} homNay={hn} onLoai={setLoai} onTuan={setTuan} />
            {viec.length > 0 && <BangViec viec={viec} homNay={hn} />}
            {viecCu.length > 0 && (
              <BangHop kieu="pc-b-cu" cot={[t('Việc cũ'), t('Người nhận'), t('Thay đổi')]}>
                {viecCu.map((v) => <DongHop3 key={`${v.nguoiCuViec}|${v.veLai}`} dau={t('Bàn giao')} nguoi={[{ ten: ten(v.nguoiCuViec) }]} cuoi={v.veLai ? t('Huỷ') : t('Đổi người nhận')} />)}
              </BangHop>
            )}
            {casePa.length > 0 && (
              <BangHop kieu="pc-b-giu" cot={[t('Đang mở'), t('Người giữ'), t('Thời gian')]}>
                {casePa.map((c) => (
                  <DongHop3 key={c.ai} dau={[c.soCase && t('{n} Case', { n: c.soCase }), c.soPa && t('{n} PA', { n: c.soPa })].filter(Boolean).join(', ')}
                    nguoi={[{ ten: ten(c.ai) }]}
                    cuoi={loai === 'hom-nay' ? t('Nhận ngay') : t('Từ {tuan}', { tuan: tuanLich(tuan, hn) })} />
                ))}
              </BangHop>
            )}
            {vanO.length > 0 && <p className="pc-hop-p">{vanO.map((c) => <span key={c.ai} className="block">{t('{n} Case vẫn ở {ten}', { n: c.n, ten: ten(c.ai) })}</span>)}</p>}
          </>
        )}
      </div>
      <div className="pc-hop-chan">
        <button type="button" className="btn btn-sm" disabled={busy} onClick={onQuayLai}>{t('Quay lại sửa')}</button>
        <button type="button" className={`btn btn-sm btn-primary ${viec.length ? 'nut-khoa-giay' : ''}`} disabled={busy || !xt || con > 0} onClick={() => void luu()}>
          {busy ? t('Đang lưu…') : !viec.length ? t('Lưu') : `${t('Lưu và giao việc')}${con > 0 ? ` · ${con}s` : ''}`}
        </button>
      </div>
    </NoiNeo>
  );
}

/**
 * HỘP CHỜ ĐỔI (N382, N390, khung v63; nút "Chờ đổi" cuối dòng): các cặp đang chờ + mốc · việc bàn giao đang mở · Đổi ngày (Hôm nay / Từ tuần) · Huỷ lịch đổi.
 * Mọi thao tác có Hoàn tác (`dao`) — nơi gọi dựng toast.
 */
export function HopChoDoi({ code, cho, nhanO, ten, neoEl, tamDuoi, onDong, onXong }: {
  code: string; cho: DoiChoPc[]; nhanO: (khoa: string) => string; ten: (id: number | null) => string;
  neoEl: HTMLElement | null; tamDuoi?: boolean; onDong: () => void;
  onXong: (viec: 'doi-moc' | 'huy', kq: { dao: number }) => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const hn = homNay ?? '';
  /* K4-L07: lịch khác tuần là lịch khác — mỗi tuần một nhóm; Đổi ngày, Huỷ chỉ gửi mã của tuần đó. Một tuần: hộp như cũ, nút ở chân. */
  const theoTuan = [...new Set(cho.map((c) => c.hieuLuc))].sort().map((moc) => ({ moc, ds: cho.filter((c) => c.hieuLuc === moc) }));
  const nhieuTuan = theoTuan.length > 1;
  const [doiMoc, setDoiMoc] = useState<string | null>(null);   // mốc đang đổi
  const [loai, setLoai] = useState<'hom-nay' | 'tuan'>('tuan');
  const [tuan, setTuan] = useState('');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const chay = async (viec: 'doi-moc' | 'huy', ids: number[]) => {
    setBusy(true); setLoi(null);
    try {
      const kq = viec === 'huy' ? await api.post<{ dao: number }>('/phan-cong/cho/huy', { ids })
        : await api.post<{ dao: number }>('/phan-cong/cho/doi-moc', { ids, hieuLuc: await hieuLucGui(loai, tuan) });
      onXong(viec, kq);
    } catch (e: any) { if (!e?.huy) setLoi(e?.message ?? t('Không lưu được')); setBusy(false); }   // tự đóng hộp hỏi Mở lại lớp: không phải lỗi
  };
  const tieuDe = t('Chờ đổi · {lop}', { lop: code });
  const nutTuan = (moc: string, ids: number[]) => (doiMoc === moc
    ? <>
        <button type="button" className="btn btn-sm" disabled={busy} onClick={() => setDoiMoc(null)}>{t('Quay lại')}</button>
        <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={() => void chay('doi-moc', ids)}>{busy ? t('Đang lưu…') : t('Lưu')}</button>
      </>
    : <>
        <button type="button" className="btn btn-sm" disabled={busy} onClick={() => void chay('huy', ids)}>{t('Huỷ lịch đổi')}</button>
        <button type="button" className="btn btn-sm" disabled={busy} onClick={() => { setDoiMoc(moc); setLoai('tuan'); setTuan(moc); }}>{t('Đổi ngày')}</button>
      </>);
  return (
    <NoiNeo neo={neoEl} rong={556} tamDuoi={tamDuoi} nhan={tieuDe} onDong={() => { if (!busy) onDong(); }}>
      <div className="pc-hop-dau">
        <h3>{tieuDe}</h3>
        <NutDongHop busy={busy} onDong={onDong} />
      </div>
      <div className="pc-hop-than">
        {theoTuan.map(({ moc, ds }) => (
          <Fragment key={moc}>
            <BangHop kieu="pc-b-doi" nhan={tieuDe} cot={cotDoi(false)}>
              {ds.map((c) => <DongDoi key={c.id} o={nhanO(c.khoa)} cu={ten(c.nguoiCu)} moi={ten(c.nguoiMoi)} loi={c.loi && `⚠ ${t('chưa đổi được: {loi}', { loi: c.loi })}`} />)}
            </BangHop>
            {doiMoc === moc ? <ChonHieuLuc loai={loai} tuan={tuan} homNay={hn} onLoai={setLoai} onTuan={setTuan} />
              : <div className="pc-hl"><b>{t('Hiệu lực')}</b><span>{t('Từ {tuan}', { tuan: tuanLich(moc, hn) })}</span></div>}
            {nhieuTuan && <div className="pc-hop-chan">{nutTuan(moc, ds.map((c) => c.id))}</div>}
          </Fragment>
        ))}
        {/* Một dòng mỗi việc bàn giao đang mở (các cặp cùng GV cũ chung một việc). */}
        {cho.some((c) => c.banGiao) && (
          <BangHop cot={[t('Việc sẽ giao'), t('Người nhận'), t('Hạn')]}>
            {[...new Map(cho.filter((c) => c.banGiao).map((c) => [c.banGiao!.id, c] as const)).values()].map((c) => (
              <DongHop3 key={c.banGiao!.id} dau={t('Bàn giao')} nguoi={[{ ten: `${ten(c.nguoiCu)} · ${t('{a}/{b} HV', { a: c.banGiao!.du, b: c.banGiao!.tong })}` }]} cuoi={ngay(c.banGiao!.han, hn)} />
            ))}
          </BangHop>
        )}
        {loi && <p className="pc-hop-p text-late" role="alert">{loi}</p>}
      </div>
      {theoTuan.length === 1 && <div className="pc-hop-chan">{nutTuan(theoTuan[0].moc, theoTuan[0].ds.map((c) => c.id))}</div>}
    </NoiNeo>
  );
}
