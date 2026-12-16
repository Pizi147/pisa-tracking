import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api, invalidate, invalidateDung } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { fmtBand } from '../../lib/format.ts';
import { Bang, OBang, type CotBang } from '../../ui/Bang.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { FormTienDo, KetQuaBai, type Bai, type VuaLuu } from '../students/TienDoTrenLop.tsx';
import { BAI_LOP_NHAN_XET_TOI_DA, BAI_LOP_TEN_TOI_DA, BAI_LOP_THANG_TOI_DA, duongHoSoHocVien, dongTabHocVien, kiemBand, tenMon, mondayOfDate, type NguCanhDs } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/** `GET /classes/:id/tien-do?tuan=` (S12, `server/src/classes/tienDoLop.ts`). */
type Cot = { skill: string; nhan: string; gv: string[]; ghiDuoc: boolean };
type OLop = { id: number; skill: string; noiDung: string; ghiBoi: string | null; ghiLuc: string; suaBoi: string | null; suaLuc: string | null };
type BaiLop = {
  id: number; studentId: number; skill: string; tenBai: string | null; diem: number | null; thang: number | null; band: number | null;
  nhanXet: string | null; ghiBoi: string | null; ghiLuc: string; suaBoi: string | null; suaLuc: string | null; sua: boolean;
};
type Td = { tuan: string; code: string; truoc: string; sau: string | null; cot: Cot[]; lop: OLop[]; bai: BaiLop[]; ganNhat: { weekStart: string; code: string } | null };
type Em = { id: number; fullName: string; archived: boolean; xemHoSo?: boolean };
type Hang = { loai: 'lop' } | { loai: 'em'; em: Em };
type Kieu = 'khong' | 'diem' | 'band';
/** Bài đang ghi cho cả lớp (chế độ K3): kỹ năng · tên bài · kiểu kết quả · thang. */
type Lo = { skill: string; tenBai: string; kieu: Kieu; thang: number };

const HOAN_TAC_MS = 10_000;
const so = (d: number) => (Number.isInteger(d) ? String(d) : String(Math.round(d * 100) / 100));
const soCua = (v: string) => Number(v.replace(',', '.').replace(/^b/i, ''));
const kqNgan = (b: Pick<BaiLop, 'diem' | 'thang' | 'band'>) => (b.diem != null && b.thang != null ? `${so(b.diem)}/${so(b.thang)}` : b.band != null ? `Band ${fmtBand(b.band)}` : '');
/** Bài của em khớp bài đang ghi cả lớp: cùng kỹ năng, cùng tên, cùng kiểu (cùng thang khi là điểm). */
const khopLo = (b: BaiLop, lo: Lo) => b.skill === lo.skill && (b.tenBai ?? '') === lo.tenBai
  && (lo.kieu === 'diem' ? b.thang === lo.thang : lo.kieu === 'band' ? b.band != null : b.diem == null && b.band == null);
const nutChon = (chon: boolean) => `btn btn-sm min-w-[44px] ${chon ? 'border-[color:var(--accent)] bg-[color:var(--accent-soft)] text-[color:var(--accent)]' : ''}`;

/**
 * TIẾN ĐỘ TRÊN LỚP Ở HỒ SƠ LỚP (S12, mockup v37 `thiet-ke/v37/tien-do-lop.html` K1–K6, chủ SP 09/12) — cách xem thứ tư của tab Học viên.
 * Một tuần một màn (‹ tuần ›, `?tuan=`); hàng đầu "Cả lớp" = ô chữ của lớp (`tien_do_lop`, sửa tại chỗ, rời ô = lưu); hàng em × kỹ năng = `bai_tren_lop`
 * (bấm ô → hộp nhỏ `FormTienDo` ẩn Kỹ năng + Tuần). "+ Ghi bài cả lớp" → hộp chọn bài → cột kỹ năng thành ô điểm, lưu NGAY từng ô (Enter xuống em sau).
 * KHÔNG BẮT BUỘC: không đếm "chưa ghi", không việc / nhắc; ô trống "–". Quyền ghi theo cột (`cot[].ghiDuoc`, máy chủ `cotCua`). Lưu xong chỉ cập nhật ô vừa đổi.
 */
export function TienDoLop({ classId, ct, tuan, onTuan, cachXem, daKetThuc = false }: {
  classId: number; ct: string | null; tuan: string | null; onTuan: (tuan: string | null) => void; cachXem?: ReactNode; daKetThuc?: boolean;
}) {
  const { homNay } = useNgayNghiepVu();
  const nay = mondayOfDate(homNay);
  const duong = `/classes/${classId}/tien-do${tuan ? `?tuan=${tuan}` : ''}`;
  const td = useApi<Td>(duong, [duong], { giuCu: true });
  const duongRef = useRef(duong);
  duongRef.current = duong;
  /* Danh sách em: CÙNG đường với bảng Tổng hợp (đã tải khi mở hồ sơ lớp) — không gọi thêm. */
  const roster = useApi<Em[]>(`/classes/${classId}/roster`, [classId]);
  const [mo, setMo] = useState<{ em: Em; skill: string; bai: BaiLop | null; neo: HTMLElement } | null>(null);
  const daSuaHop = useRef(false);
  const [vua, setVua] = useState<{ o: string; x: VuaLuu } | null>(null);
  const [loiHoanTac, setLoiHoanTac] = useState<string | null>(null);
  const [hopLo, setHopLo] = useState<HTMLElement | null>(null);
  const [lo, setLo] = useState<Lo | null>(null);
  useEffect(() => { if (!vua) return undefined; const h = setTimeout(() => setVua(null), HOAN_TAC_MS); return () => clearTimeout(h); }, [vua]);
  /* Đổi tuần → thoát chế độ ghi cả lớp, đóng hộp (bài thuộc tuần đang xem). */
  useEffect(() => { setLo(null); setMo(null); setHopLo(null); setVua(null); }, [duong]);

  const data = td.data;
  if (td.error && !data) return <section className="card p-4"><ErrorState message={td.error.message} hint={td.error.hint} status={td.error.status} onRetry={td.reload} /></section>;
  if (!data || !roster.data) return <section className="card p-4"><Skeleton rows={6} /></section>;

  const ems = dongTabHocVien(roster.data, daKetThuc);
  const ngCanh: NguCanhDs = { loai: 'hoc-vien', ids: ems.map((e) => e.id), nhan: t('Tiến độ trên lớp') };
  /* Tên kỹ năng đầy đủ (mockup K1–K3: Listening · Reading…) cho tiêu đề cột, chip hộp, dải ghi. */
  const cotDs = data.cot.map((c) => ({ ...c, nhan: tenMon(ct, c.skill) }));
  const cotGhi = cotDs.filter((c) => c.ghiDuoc);
  const taiLai = () => { invalidate(`/classes/${classId}/tien-do`); td.reload(); };
  const capNhat = (f: (d: Td) => Td) => td.setData((d) => f(d ?? data));
  const doiBai = (b: BaiLop) => capNhat((d) => ({ ...d, bai: d.bai.some((x) => x.id === b.id) ? d.bai.map((x) => (x.id === b.id ? b : x)) : [...d.bai, b] }));
  const boBai = (id: number) => capNhat((d) => ({ ...d, bai: d.bai.filter((x) => x.id !== id) }));
  const hoanTac = async () => {
    if (!vua) return;
    try { await vua.x.hoanTac(); setVua(null); setLoiHoanTac(null); taiLai(); } catch (e: any) { setLoiHoanTac(e?.message ?? t('Chưa hoàn tác được')); }
  };
  const baoXong = (
    <span className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[13px] font-semibold text-ok" role="status">
      ✓ {vua?.x.chu}
      <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" onClick={() => void hoanTac()}>{t('Hoàn tác')}</button>
      {loiHoanTac && <span className="font-normal text-bad" role="alert">{loiHoanTac}</span>}
    </span>
  );
  /** Bài của tuần đang xem → dạng `Bai` của form hồ sơ HV (cùng đường ghi `/students/:id/bai-tren-lop`). */
  const baiForm = (b: BaiLop): Bai => ({ ...b, classId, lop: '', tuan: data.tuan, tuanMa: data.code });
  const lopForm = [{ classId, code: '', kyNang: cotGhi.map((c) => c.skill) }];

  const cot: CotBang[] = [
    { key: 'ten', nhan: t('Học viên'), kieu: 'ten' },
    /* N263: FT 5 cột kỹ năng (W1 · W2) — sàn 170 để 1280 vừa khung (205 + 140 + 4 × 170), cột vẫn chia đều phần còn lại. */
    ...cotDs.map((c): CotBang => ({ key: c.skill, nhan: c.nhan, kieu: 'chu', linhHoat: true, rong: 170, ...(c.gv.length ? { goiY: c.gv.join(', ') } : {}) })),
  ];
  /* Lớp chưa có em → bảng rỗng "Lớp chưa có học viên" như các cách xem khác (K5 ②), không vẽ riêng hàng Cả lớp. */
  const hang: Hang[] = ems.length ? [{ loai: 'lop' }, ...ems.map((em) => ({ loai: 'em' as const, em }))] : [];

  const oEm = (em: Em, c: Cot): { noiDung: ReactNode; bam?: (el: HTMLElement) => void } => {
    const ds = data.bai.filter((b) => b.studentId === em.id && b.skill === c.skill);
    if (lo && lo.skill === c.skill) {
      const b = ds.find((x) => khopLo(x, lo)) ?? null;
      return { noiDung: <ONhap key={`${em.id}:${b ? `${b.id}:${b.diem}:${b.band}:${b.nhanXet}` : 'moi'}`} classId={classId} em={em} lo={lo} bai={b} tuan={data.tuan} onLuu={(moi, cu, xoa) => {
        invalidate(`/students/${em.id}/bai-tren-lop`);
        /* PR-44b: lưu xong khi đã sang tuần khác (rời ô bằng ‹ ›) → không đổ bài vào tuần đang xem; tuần đã ghi tải lại khi quay về. */
        if (duongRef.current !== duong) { invalidateDung(duong); return; }
        if (xoa) boBai(xoa); else if (moi) doiBai(moi);
        const nhan = moi ? kqNgan(moi) || t('nhận xét') : t('đã xoá');
        setVua({ o: 'lo', x: { id: moi?.id ?? null, chu: t('Đã lưu · {ten} {kq}', { ten: em.fullName, kq: nhan }), hoanTac: async () => {
          if (moi && !cu) await api.del(`/bai-tren-lop/${moi.id}`);
          else if (cu && moi) await api.put(`/bai-tren-lop/${cu.id}`, thanCua(cu, data.tuan));
          else if (cu) await api.post(`/students/${em.id}/bai-tren-lop`, { classId, ...thanCua(cu, data.tuan) });
          invalidate(`/students/${em.id}/bai-tren-lop`);
        } } });
      }} /> };
    }
    const noiDung = ds.length
      ? <span className="grid gap-1">{ds.map((b) => <span key={b.id} className="min-w-0 break-words"><KetQuaBai b={b} />{b.nhanXet && <span className="block"><ChuDich chu={b.nhanXet} nguon={{ bang: 'bai_tren_lop', id: b.id, cot: 'nhan_xet' }} /></span>}</span>)}</span>
      : <span className="text-[color:var(--text-faint)]">–</span>;
    // ponytail: em có 2 bài cùng kỹ năng × tuần → ô liệt kê cả hai, bấm mở bài đầu sửa được; bài kia sửa ở hồ sơ HV. Tách bấm từng bài nếu GV hay ghi 2 bài.
    const baiSua = ds.find((b) => b.sua) ?? null;
    const duoc = ds.length ? !!baiSua : c.ghiDuoc;
    return { noiDung, bam: duoc && !lo ? (el) => { daSuaHop.current = false; setMo({ em, skill: c.skill, bai: baiSua, neo: el }); } : undefined };
  };

  const oCua = (h: Hang, c: CotBang): ReactNode => {
    if (c.key === 'ten') {
      return h.loai === 'lop'
        ? <span className="grid"><b className="text-slate-100">{t('Cả lớp')}</b><span className="text-[13px] text-[color:var(--text-faint)]">{t('tuần này học gì, lớp thế nào')}</span></span>
        : h.em.xemHoSo === false ? <span className="ten-hv font-semibold">{h.em.fullName}</span>
        : <Link className="ten-hv ten-ho-so" to={duongHoSoHocVien(h.em.id)} state={{ ds: ngCanh }}>{h.em.fullName}</Link>;
    }
    const k = cotDs.find((x) => x.skill === c.key)!;
    if (h.loai === 'lop') {
      return <OLopTaiCho key={`${data.tuan}:${k.skill}`} classId={classId} tuan={data.tuan} cot={k} o={data.lop.find((x) => x.skill === k.skill) ?? null}
        tat={!!lo} onDoi={(o) => {
          /* Lưu xong khi đã sang tuần khác (rời ô bằng ‹ ›): không đổ vào tuần đang xem; tuần đã ghi tải lại khi quay về. */
          if (duongRef.current !== duong) { invalidateDung(duong); return; }
          capNhat((d) => ({ ...d, lop: o ? [...d.lop.filter((x) => x.skill !== k.skill), o] : d.lop.filter((x) => x.skill !== k.skill) }));
        }} />;
    }
    const o = oEm(h.em, k);
    const khoa = `${h.em.id}:${k.skill}`;
    return <>{o.noiDung}{vua?.o === khoa && baoXong}</>;
  };

  const hangCua = (h: Hang) => (
    <tr className={h.loai === 'lop' ? 'hang-lop' : undefined}>
      {cot.map((c) => {
        if (c.key === 'ten' || h.loai === 'lop') return <OBang key={c.key} c={c}>{oCua(h, c)}</OBang>;
        const k = cotDs.find((x) => x.skill === c.key)!;
        const o = oEm(h.em, k);
        const dangMo = mo?.em.id === h.em.id && mo.skill === k.skill;
        const nhap = !!lo && lo.skill === k.skill;
        return (
          <OBang key={c.key} c={c} className={`${o.bam ? 'sua-duoc' : ''} ${dangMo ? 'mo' : ''} ${nhap ? 'o-nhap' : ''} ${lo && !nhap ? 'mo-nhat' : ''}`}
            {...(o.bam ? {
              tabIndex: 0, role: 'button', 'aria-label': t('{ten} · {kn} — ghi / sửa', { ten: h.em.fullName, kn: k.nhan }),
              onClick: (e: MouseEvent<HTMLTableCellElement>) => { if (window.getSelection()?.toString() || (e.target as HTMLElement).closest('button,a')) return; o.bam!(e.currentTarget); },
              onKeyDown: (e: KeyboardEvent<HTMLTableCellElement>) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); o.bam!(e.currentTarget); } },
            } : {})}>
            {o.noiDung}{vua?.o === `${h.em.id}:${k.skill}` && baoXong}
          </OBang>
        );
      })}
    </tr>
  );

  const gan = data.ganNhat;
  return (
    <section className="card overflow-clip td-lop">
      <div data-khong-che="" className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b px-4 py-2.5" style={{ borderColor: 'var(--line)' }}>
        {cachXem}
        {cachXem && <span aria-hidden className="h-6 w-px bg-[color:var(--line-strong)] max-sm:hidden" />}
        <span className="inline-flex items-center gap-1.5" role="group" aria-label={t('Tuần')}>
          <button type="button" className="btn h-9 w-9 justify-center px-0 max-sm:h-11 max-sm:w-11" aria-label={t('Tuần trước')} onClick={() => onTuan(data.truoc)}>‹</button>
          <span className="w-[136px]"><ONgay kieu="tuan" gon nutTrong value={data.tuan} toiDa={homNay} ariaLabel={t('Tuần đang xem')} onChange={(w) => { if (w) onTuan(mondayOfDate(w) >= nay ? null : mondayOfDate(w)); }} /></span>
          <button type="button" className="btn h-9 w-9 justify-center px-0 max-sm:h-11 max-sm:w-11" aria-label={t('Tuần sau')} disabled={!data.sau} onClick={() => data.sau && onTuan(data.sau >= nay ? null : data.sau)}>›</button>
        </span>
        {gan && <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[14px]" onClick={() => onTuan(gan.weekStart)}>{t('Xem {tuan}', { tuan: gan.code })}</button>}
        {cotGhi.length > 0 && !lo && ems.length > 0 && (
          <button type="button" className="btn btn-sm ml-auto max-sm:ml-0 max-sm:min-h-[44px]" aria-haspopup="dialog" aria-expanded={!!hopLo}
            onClick={(e) => setHopLo(hopLo ? null : e.currentTarget)}>{t('+ Ghi bài cả lớp')}</button>
        )}
      </div>
      {lo && <DaiGhi lo={lo} code={data.code} nhanKn={cotDs.find((c) => c.skill === lo.skill)?.nhan ?? lo.skill}
        soDaGhi={new Set(data.bai.filter((b) => khopLo(b, lo)).map((b) => b.studentId)).size}
        vua={vua?.o === 'lo' ? baoXong : null} onSua={(el) => setHopLo(el)} onXong={() => { setLo(null); setVua(null); }} />}
      <div className="bang-doc">
        <Bang deu ten={t('Tiến độ trên lớp {tuan}', { tuan: data.code })} cot={cot} hang={hang} khoa={(h) => (h.loai === 'lop' ? 'lop' : h.em.id)}
          oCua={oCua} hangRieng={hangCua} khung={false} dinh lopHang={(h) => (h.loai === 'lop' ? 'hang-lop' : '')}
          rong={{ tieuDe: t('Lớp chưa có học viên') }} />
      </div>
      {mo && (
        <HopNeo neo={{ current: mo.neo }} nhan={t('Ghi tiến độ · {ten}', { ten: mo.em.fullName })} rong={380} onNgoai={() => { if (!daSuaHop.current) setMo(null); }}>
          <FormTienDo duong={`/students/${mo.em.id}/bai-tren-lop`} bai={mo.bai ? baiForm(mo.bai) : null} lop={lopForm} lopNay={classId} knDau={mo.skill} ct={ct} homNay={homNay}
            gon={{ tieuDe: `${mo.em.fullName} · ${cotDs.find((c) => c.skill === mo.skill)?.nhan ?? mo.skill} · ${data.code}`, tuan: data.tuan }}
            onDaSua={(v) => { daSuaHop.current = v; }} onHuy={() => setMo(null)}
            /* ponytail: lưu ở hộp → tải lại tuần (1 GET ~5 câu) thay vì vá tại chỗ — hộp này ít dùng (ghi cả lớp mới là đường chính, đã vá tại chỗ). */
            onXong={(x) => { invalidate(`/students/${mo.em.id}/bai-tren-lop`); setVua({ o: `${mo.em.id}:${mo.skill}`, x }); setMo(null); taiLai(); }} />
        </HopNeo>
      )}
      {hopLo && (
        <HopNeo neo={{ current: hopLo }} nhan={t('Ghi bài cả lớp')} rong={400} onNgoai={() => setHopLo(null)}>
          <HopChonBai code={data.code} cot={cotGhi} bai={data.bai} dau={lo} onHuy={() => setHopLo(null)} onBatDau={(x) => { setLo(x); setHopLo(null); setMo(null); setVua(null); }} />
        </HopNeo>
      )}
    </section>
  );
}

const thanCua = (b: BaiLop, tuan: string) => ({ skill: b.skill, tuan, tenBai: b.tenBai, diem: b.diem, thang: b.thang, band: b.band, nhanXet: b.nhanXet });

/**
 * Ô CỦA LỚP (hàng "Cả lớp", mockup K4): bấm → ô chữ tại chỗ; rời ô / Ctrl + Enter = lưu (`PUT /classes/:id/tien-do`, chữ rỗng = xoá);
 * "✓ Đã lưu · Hoàn tác" 10 giây; lỗi giữ chữ + "Thử lại". Esc khi chưa gõ khác = đóng. Không nút Huỷ (lưu ngay — đường lui là Hoàn tác).
 * N265: gửi kèm mốc bản đang sửa; người khác đã đổi ô → 409, giữ chữ đang gõ, hiện chữ của họ + "Giữ của tôi" · "Dùng bản mới".
 * Hoàn tác gửi mốc của lần lưu vừa rồi: người khác đã sửa tiếp → mở ô với chữ cần trả lại + cùng hộp báo (không đè im lặng).
 */
function OLopTaiCho({ classId, tuan, cot, o, tat, onDoi }: {
  classId: number; tuan: string; cot: Cot; o: OLop | null; tat: boolean; onDoi: (o: OLop | null) => void;
}) {
  const [sua, setSua] = useState(false);
  const [chu, setChu] = useState('');
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [xong, setXong] = useState<{ cu: string; moc: string | null; oCu: OLop | null } | null>(null);
  const [bo, setBo] = useState<string | null>(null);   // PR-44b: chữ mình vừa bỏ khi "Dùng bản mới" — Hoàn tác đưa lại vào ô
  const [moc, setMoc] = useState<string | null>(null);
  const [xd, setXd] = useState<{ o: OLop | null; moc: string | null; bao: string } | null>(null);
  const goc = o?.noiDung ?? '';
  useEffect(() => { if (!xong) return undefined; const h = setTimeout(() => setXong(null), HOAN_TAC_MS); return () => clearTimeout(h); }, [xong]);
  useEffect(() => { if (bo === null) return undefined; const h = setTimeout(() => setBo(null), HOAN_TAC_MS); return () => clearTimeout(h); }, [bo]);
  /**
   * `mocGui` undefined = không so; `nen` = bản trên máy chủ mà lần ghi này đè lên (sau xung đột là bản của người kia).
   * Hoàn tác: máy chủ tự trả bản cũ (chữ + người + giờ, từ nhật ký); `nen` = bản cũ đó để vẽ lại đúng tên + giờ.
   */
  const ghi = async (noiDung: string, cu: string, laHoanTac = false, mocGui?: string | null, nen: OLop | null = o) => {
    setDang(true); setLoi(null);
    try {
      const r = await api.put<{ doi: boolean; id?: number | null; noiDung?: string | null; nguoi?: string; luc?: string; moi?: boolean }>(`/classes/${classId}/tien-do`,
        laHoanTac ? { skill: cot.skill, tuan, hoanTac: true, moc: mocGui ?? null }
          : mocGui === undefined ? { skill: cot.skill, tuan, noiDung } : { skill: cot.skill, tuan, noiDung, moc: mocGui });
      setSua(false); setXd(null);
      if (r.doi && laHoanTac) { onDoi(r.id && nen ? { ...nen, id: r.id } : null); setXong(null); }
      else if (r.doi) {
        onDoi(r.id ? { id: r.id, skill: cot.skill, noiDung: r.noiDung!, ghiBoi: r.moi ? r.nguoi ?? null : nen?.ghiBoi ?? null, ghiLuc: r.moi ? r.luc! : nen?.ghiLuc ?? r.luc!, suaBoi: r.moi ? null : r.nguoi ?? null, suaLuc: r.moi ? null : r.luc ?? null } : null);
        setXong({ cu, moc: r.noiDung ? r.luc ?? null : null, oCu: nen });
      }
    } catch (e: any) {
      if (e?.status === 409 && e.details?.xungDot) {
        setXd({ o: e.details.o ?? null, moc: e.details.moc ?? null, bao: e.message });
        if (laHoanTac) { setXong(null); setChu(noiDung); setSua(true); }
      }
      else setLoi(e?.message ?? t('Không lưu được'));
    } finally { setDang(false); }
  };
  const moSua = () => { if (!cot.ghiDuoc || tat) return; setChu(goc); setMoc(o ? o.suaLuc ?? o.ghiLuc : null); setLoi(null); setXd(null); setXong(null); setBo(null); setSua(true); };
  const luu = () => { if (dang || xd) return; if (chu.trim() === goc.trim()) { setSua(false); setLoi(null); return; } void ghi(chu, goc, false, moc); };
  const giuCuaToi = () => { if (xd) void ghi(chu, xd.o?.noiDung ?? '', false, xd.moc, xd.o); };
  const dungBanMoi = () => { if (xd === null) return; onDoi(xd.o); setXd(null); setSua(false); setBo(chu); };
  const layLaiChu = () => { if (bo === null) return; const c = bo; moSua(); setChu(c); };
  const phim = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); luu(); }
    if (e.key === 'Escape' && chu === goc) { e.preventDefault(); setSua(false); }
  };
  if (sua) {
    return (
      <span className="grid gap-1">
        <textarea className={`field min-h-[66px] w-full text-[14px] ${loi ? 'border-[color:var(--danger)]' : xd ? 'border-amber-200' : ''}`} autoFocus rows={3} maxLength={BAI_LOP_NHAN_XET_TOI_DA} value={chu} disabled={dang}
          aria-label={t('Cả lớp · {kn}', { kn: cot.nhan })} aria-invalid={!!loi || undefined} onChange={(e) => setChu(e.target.value)} onBlur={luu} onKeyDown={phim} />
        {dang ? <span className="text-[13px] text-slate-400" role="status">{t('Đang lưu…')}</span>
          : xd ? (
            <span className="grid gap-1 text-[13px]" role="alert">
              <span className="font-semibold text-amber-200">⚠ {xd.bao}</span>
              {xd.o && <span className="block break-words border-l-2 border-amber-200/60 pl-2 text-slate-300">{xd.o.noiDung}</span>}
              <span className="flex flex-wrap items-center gap-x-3 font-semibold">
                <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" onMouseDown={(e) => e.preventDefault()} onClick={giuCuaToi}>{t('Giữ của tôi')}</button>
                <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" onMouseDown={(e) => e.preventDefault()} onClick={dungBanMoi}>{xd.o ? t('Dùng bản mới') : t('Để trống')}</button>
              </span>
            </span>
          )
          : loi ? <span className="flex flex-wrap items-center gap-x-2 text-[13px] font-semibold text-bad" role="alert">⚠ {loi} {t('— chữ vẫn còn.')}
            <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" onMouseDown={(e) => e.preventDefault()} onClick={luu}>{t('Thử lại')}</button></span>
          : null}
      </span>
    );
  }
  const baoXong = xong && (
    <span className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[13px] font-semibold text-ok" role="status">
      ✓ {t('Đã lưu')}
      <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" onClick={() => void ghi(xong.cu, '', true, xong.moc, xong.oCu)}>{t('Hoàn tác')}</button>
    </span>
  ) || (bo !== null && (
    <span className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[13px] font-semibold text-slate-400" role="status">
      {t('Đã bỏ chữ của bạn')}
      <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" onClick={layLaiChu}>{t('Hoàn tác')}</button>
    </span>
  ));
  if (!o) {
    return <>{cot.ghiDuoc && !tat
      ? <button type="button" className="ghi-lop" onClick={moSua}>{t('+ Ghi cho lớp')}</button>
      : <span className="text-[color:var(--text-faint)]">–</span>}{baoXong}</>;
  }
  const noiDung = (
    <>
      <span className="block min-w-0 break-words text-slate-200"><ChuDich chu={o.noiDung} nguon={{ bang: 'tien_do_lop', id: o.id, cot: 'noi_dung' }} /></span>
      <span className="mt-1 block text-[13px] text-slate-400">{o.suaBoi ?? o.ghiBoi ?? '—'}</span>
    </>
  );
  return cot.ghiDuoc && !tat ? (
    <span className="block cursor-pointer" role="button" tabIndex={0} aria-label={t('Sửa ghi chú cả lớp · {kn}', { kn: cot.nhan })}
      onClick={(e) => { if (window.getSelection()?.toString() || (e.target as HTMLElement).closest('button,a')) return; moSua(); }}
      onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); moSua(); } }}>
      {noiDung}{baoXong}
    </span>
  ) : <>{noiDung}{baoXong}</>;
}

/**
 * HỘP "GHI BÀI CẢ LỚP" (mockup K2): Kỹ năng * (cột mình ghi được) · Tiếp bài đã có (gom bài tuần này theo tên + kiểu) · Tên bài tuỳ chọn ·
 * Kết quả Chỉ nhận xét | Điểm (thang) | Band → "Bắt đầu ghi". Ô bỏ trống = không ghi cho em đó.
 */
function HopChonBai({ code, cot, bai, dau, onHuy, onBatDau }: {
  code: string; cot: Cot[]; bai: BaiLop[]; dau: Lo | null; onHuy: () => void; onBatDau: (lo: Lo) => void;
}) {
  const [skill, setSkill] = useState(dau?.skill ?? cot[0]?.skill ?? '');
  const [tenBai, setTenBai] = useState(dau?.tenBai ?? '');
  const [kieu, setKieu] = useState<Kieu>(dau?.kieu ?? 'diem');
  const [thang, setThang] = useState(dau ? so(dau.thang) : '10');
  const soThang = soCua(thang);
  const loiThang = kieu === 'diem' && (!Number.isFinite(soThang) || soThang <= 0 || soThang > BAI_LOP_THANG_TOI_DA) ? t('Thang lớn hơn 0, không quá {n}', { n: BAI_LOP_THANG_TOI_DA }) : null;
  /* Bài đã có trong tuần của kỹ năng này — gom theo (tên, kiểu, thang): "Part 2 Map · /10 · 8 em". */
  const daCo = new Map<string, { lo: Lo; em: Set<number> }>();
  for (const b of bai.filter((x) => x.skill === skill)) {
    const k: Kieu = b.diem != null ? 'diem' : b.band != null ? 'band' : 'khong';
    const lo: Lo = { skill, tenBai: b.tenBai ?? '', kieu: k, thang: b.thang ?? 10 };
    const khoa = JSON.stringify([lo.tenBai, k, k === 'diem' ? lo.thang : 0]);
    (daCo.get(khoa) ?? daCo.set(khoa, { lo, em: new Set() }).get(khoa)!).em.add(b.studentId);
  }
  const batDau = () => { if (!skill || loiThang) return; onBatDau({ skill, tenBai: tenBai.trim(), kieu, thang: kieu === 'diem' ? soThang : 10 }); };
  return (
    <div className="grid gap-3" onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); batDau(); } if (e.key === 'Escape') onHuy(); }}>
      <h3 className="m-0 text-[16px] font-bold text-slate-100">{t('Ghi bài cả lớp · {tuan}', { tuan: code })}</h3>
      <div className="grid gap-1.5">
        <span className="text-[13px] font-semibold text-slate-400">{t('Kỹ năng')} <span className="text-bad">*</span></span>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('Kỹ năng')}>
          {cot.map((c) => <button key={c.skill} type="button" role="radio" aria-checked={skill === c.skill} className={nutChon(skill === c.skill)} onClick={() => setSkill(c.skill)}>{c.nhan}</button>)}
        </div>
      </div>
      {daCo.size > 0 && (
        <div className="grid gap-1.5">
          <span className="text-[13px] font-semibold text-slate-400">{t('Tiếp bài đã có')}</span>
          <div className="flex flex-wrap gap-1.5">
            {[...daCo.values()].map(({ lo, em }) => (
              <button key={JSON.stringify(lo)} type="button" className="btn btn-sm" onClick={() => onBatDau(lo)}>
                {[lo.tenBai || t('Không tên'), lo.kieu === 'diem' ? `/${so(lo.thang)}` : lo.kieu === 'band' ? 'Band' : t('nhận xét'), t('{n} HV', { n: em.size })].join(' · ')}
              </button>
            ))}
          </div>
        </div>
      )}
      <label className="grid gap-1.5">
        <span className="text-[13px] font-semibold text-slate-400">{t('Tên bài')} <span className="font-normal text-[color:var(--text-faint)]">{t('tuỳ chọn')}</span></span>
        <input className="field w-full" maxLength={BAI_LOP_TEN_TOI_DA} value={tenBai} onChange={(e) => setTenBai(e.target.value)} placeholder={t('Ví dụ: Part 2 Map labelling')} />
      </label>
      <div className="grid gap-1.5">
        <span className="text-[13px] font-semibold text-slate-400">{t('Kết quả')}</span>
        <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label={t('Kiểu kết quả')}>
          {([['khong', t('Chỉ nhận xét')], ['diem', t('Điểm')], ['band', 'Band']] as const).map(([k, chu]) => (
            <button key={k} type="button" role="radio" aria-checked={kieu === k} className={nutChon(kieu === k)} onClick={() => setKieu(k)}>{chu}</button>
          ))}
          {kieu === 'diem' && (
            <label className="ml-1.5 inline-flex items-center gap-1.5 text-[13px] text-slate-400">{t('thang')}
              <input className={`field w-14 text-center tabular-nums ${loiThang ? 'border-[color:var(--danger)]' : ''}`} inputMode="decimal" value={thang} aria-invalid={!!loiThang || undefined} onChange={(e) => setThang(e.target.value)} />
            </label>
          )}
        </div>
        {loiThang && <span className="text-[13px] text-bad" role="alert">{loiThang}</span>}
      </div>
      <div className="flex items-center gap-2 border-t pt-2.5" style={{ borderColor: 'var(--line)' }}>
        <span className="flex-1 text-[13px] text-[color:var(--text-faint)]">{t('Ô bỏ trống = không ghi cho HV đó.')}</span>
        <button type="button" className="btn btn-primary" disabled={!skill || !!loiThang} onClick={batDau}>{kieu === 'diem' ? t('Bắt đầu ghi điểm') : t('Bắt đầu ghi')}</button>
      </div>
    </div>
  );
}

/** Dải đầu bảng khi đang ghi bài cả lớp (mockup K3): bài · thang · tuần · Sửa bài · "n em đã ghi" · báo vừa lưu · Xong. */
function DaiGhi({ lo, code, nhanKn, soDaGhi, vua, onSua, onXong }: {
  lo: Lo; code: string; nhanKn: string; soDaGhi: number; vua: ReactNode; onSua: (el: HTMLElement) => void; onXong: () => void;
}) {
  const [loi, setLoi] = useState<string[]>([]);
  const xong = () => {
    /* Rời ô đang gõ trước → ô đó lưu (blur); ô còn viền đỏ (lưu lỗi) thì hỏi một lần. */
    (document.activeElement as HTMLElement | null)?.blur?.();
    const ds = [...document.querySelectorAll<HTMLElement>('.td-lop [data-o-loi]')].map((x) => x.dataset.oLoi!);
    if (ds.length && !loi.length) { setLoi(ds); return; }
    onXong();
  };
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b px-4 py-2.5 text-[14px]" style={{ borderColor: 'var(--line)', background: 'var(--accent-soft)' }} role="status">
      <b className="text-slate-100">{t('Ghi bài cả lớp')}</b>
      <span className="inline-flex h-[22px] items-center rounded-md px-2 text-[13px] font-bold" style={{ background: 'var(--surface-2)' }}>{nhanKn}</span>
      <span className="text-slate-200">{[lo.tenBai || null, lo.kieu === 'diem' ? t('thang {n}', { n: so(lo.thang) }) : lo.kieu === 'band' ? 'Band' : t('chỉ nhận xét'), code].filter(Boolean).join(' · ')}</span>
      <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" onClick={(e) => onSua(e.currentTarget)}>{t('Sửa bài')}</button>
      <span className="text-slate-400"><b className="tabular-nums text-slate-100">{soDaGhi}</b> {t('HV đã ghi')}</span>
      {vua}
      {loi.length > 0 && (
        <span className="flex flex-wrap items-center gap-x-2 text-[13px] font-semibold text-bad" role="alert">
          ⚠ {t('{n} ô chưa lưu ({ten})', { n: loi.length, ten: loi.join(', ') })}
          <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" onClick={() => { setLoi([]); document.querySelector<HTMLElement>('.td-lop [data-o-loi] input')?.focus(); }}>{t('Thử lại')}</button>
          <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" onClick={onXong}>{t('Bỏ ô đó')}</button>
        </span>
      )}
      <span className="ml-auto"><button type="button" className="btn btn-sm btn-primary max-sm:min-h-[44px]" onClick={xong}>{t('Xong')}</button></span>
    </div>
  );
}

/**
 * Ô NHẬP CỦA MỘT EM khi ghi bài cả lớp (mockup K3): ô điểm (hoặc band) + "/thang" + nhận xét tuỳ chọn; rời ô = lưu ngay (POST mới / PUT sửa;
 * xoá hết = xoá dòng — Hoàn tác được). Enter ở ô điểm = xuống em sau. Lỗi: viền đỏ + lý do, chữ giữ nguyên; điểm vượt thang chặn tại ô.
 */
function ONhap({ classId, em, lo, bai, tuan, onLuu }: {
  classId: number; em: Em; lo: Lo; bai: BaiLop | null; tuan: string;
  onLuu: (moi: BaiLop | null, cu: BaiLop | null, xoa?: number) => void;
}) {
  const giaTriBai = (b: BaiLop | null) => (b ? (lo.kieu === 'diem' ? (b.diem != null ? so(b.diem) : '') : lo.kieu === 'band' ? (b.band != null ? fmtBand(b.band) : '') : '') : '');
  const [v, setV] = useState(giaTriBai(bai));
  const [nx, setNx] = useState(bai?.nhanXet ?? '');
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [daLuu, setDaLuu] = useState<BaiLop | null>(bai);
  const o = useRef<HTMLSpanElement>(null);
  const dangGui = useRef(false);
  const kiem = (): string | null => {
    if (!v.trim()) return null;
    const n = soCua(v);
    if (lo.kieu === 'diem') return !Number.isFinite(n) || n < 0 || n > lo.thang ? t('Từ 0 tới {n}', { n: so(lo.thang) }) : null;
    if (lo.kieu === 'band') return kiemBand(n);
    return null;
  };
  const luu = async () => {
    if (dangGui.current) return;
    const cuV = giaTriBai(daLuu), cuNx = daLuu?.nhanXet ?? '';
    if (v.trim() === cuV && nx.trim() === cuNx.trim()) { setLoi(null); return; }
    const l = kiem();
    if (l) { setLoi(l); return; }
    const n = v.trim() ? soCua(v) : null;
    const than = {
      skill: lo.skill, tuan, tenBai: lo.tenBai || null, nhanXet: nx.trim() || null,
      diem: lo.kieu === 'diem' && n != null ? n : null, thang: lo.kieu === 'diem' && n != null ? lo.thang : null, band: lo.kieu === 'band' ? n : null,
    };
    const rong = than.diem == null && than.band == null && !than.nhanXet;
    if (rong && !daLuu) { setLoi(null); return; }
    dangGui.current = true; setDang(true); setLoi(null);
    try {
      if (rong && daLuu) {
        await api.del(`/bai-tren-lop/${daLuu.id}`);
        onLuu(null, daLuu, daLuu.id); setDaLuu(null);
      } else if (daLuu) {
        await api.put(`/bai-tren-lop/${daLuu.id}`, than);
        const moi = { ...daLuu, ...than };
        onLuu(moi, daLuu); setDaLuu(moi);
      } else {
        const r = await api.post<{ id: number }>(`/students/${em.id}/bai-tren-lop`, { classId, ...than });
        const moi: BaiLop = { id: r.id, studentId: em.id, ...than, ghiBoi: null, ghiLuc: '', suaBoi: null, suaLuc: null, sua: true };
        onLuu(moi, null); setDaLuu(moi);
      }
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { dangGui.current = false; setDang(false); }
  };
  /* Rời CẢ Ô (điểm + nhận xét) mới lưu — Tab từ điểm sang nhận xét không gửi hai lần. */
  const roi = (e: FocusEvent) => { if (!o.current?.contains(e.relatedTarget as Node | null)) void luu(); };
  const xuong = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
    e.preventDefault();
    const ds = [...document.querySelectorAll<HTMLInputElement>('.td-lop input[data-o-so]')];
    const i = ds.indexOf(e.currentTarget);
    if (ds[i + 1]) ds[i + 1].focus(); else e.currentTarget.blur();
  };
  const luuRoi = !!daLuu && !dang && !loi && v.trim() === giaTriBai(daLuu) && nx.trim() === (daLuu.nhanXet ?? '').trim();
  return (
    <span ref={o} className="grid min-w-0 gap-1" onBlur={roi} data-o-loi={loi ? em.fullName : undefined}>
      <span className="flex min-w-0 items-center gap-1.5">
        {lo.kieu !== 'khong' && (
          <>
            <input data-o-so="" className={`h-8 w-12 shrink-0 rounded-md border text-center text-[14px] font-semibold tabular-nums ${loi ? 'border-[color:var(--danger)] shadow-[0_0_0_1px_var(--danger)]' : dang ? 'border-[color:var(--accent)]' : ''}`}
              style={{ background: 'var(--chim, var(--bg))', borderColor: loi || dang ? undefined : 'var(--line-strong)', color: 'var(--text)' }}
              inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={xuong} aria-invalid={!!loi || undefined}
              aria-label={lo.kieu === 'diem' ? t('Điểm {ten}', { ten: em.fullName }) : t('Band {ten}', { ten: em.fullName })} placeholder={lo.kieu === 'band' ? '6.0' : undefined} />
            {lo.kieu === 'diem' && <span className="text-[13px] tabular-nums text-[color:var(--text-faint)]">/{so(lo.thang)}</span>}
          </>
        )}
        <input {...(lo.kieu === 'khong' ? { 'data-o-so': '', onKeyDown: xuong } : {})} className="h-8 w-0 min-w-0 flex-1 rounded-md border bg-transparent px-2 text-[13px]"
          style={{ borderColor: 'var(--line)', color: 'var(--text)' }} maxLength={BAI_LOP_NHAN_XET_TOI_DA} value={nx} onChange={(e) => setNx(e.target.value)}
          placeholder={t('Nhận xét (tuỳ chọn)')} aria-label={t('Nhận xét {ten}', { ten: em.fullName })} />
        <span className="w-3.5 font-bold text-ok" aria-label={luuRoi ? t('Đã lưu') : undefined}>{luuRoi ? '✓' : ''}</span>
      </span>
      {dang && <span className="text-[13px] text-slate-400" role="status">{t('Đang lưu…')}</span>}
      {loi && <span className="text-[13px] font-semibold text-bad" role="alert">⚠ {loi}</span>}
    </span>
  );
}
