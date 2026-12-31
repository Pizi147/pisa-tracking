import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { mondayOfDate, tuanLich, type MucSo } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * BIỂU ĐỒ HAI ĐƯỜNG (N354, N373, mockup `thiet-ke/v57/ho-so-hv.html` `bieuDoC`): hồng = Mock Test (có bóng bên dưới), xanh = bài trên lớp, chung một trục điểm; vạch ngắn =
 * kỳ vọng của chính lượt, nét đứt = Target; dưới là hai hàng "Trên lớp" và "Case", cuối cùng là trục tuần. Đầu vào và thi thật có cột riêng ở hai đầu.
 * Thuần vẽ: dữ liệu do `DiemKyNang` dựng, bấm (hoặc phím mũi tên) một điểm = đọc điểm đó.
 */
export type DauMt = {
  khoa: string; /** `vao` = cột đầu; `thi` = cột cuối; còn lại đứng ở tuần của mình. */ cot: 'vao' | 'thi' | null; loai: 'vao' | 'mt' | 'thi'; nhan: string; /** Thứ Hai của tuần. */ tuan: string;
  v: number | null; kv: number | null; chu: string; duoi: boolean; /** Lớp thường: chữ số chỉ đỏ khi dưới "Học lại dưới" (N594). */ muc?: MucSo | null; /** "Vắng", "Đã huỷ"… khi không có điểm. */ khuyet?: string | null;
};
export type DauLop = { khoa: string; tuan: string; /** Chỗ trên trục điểm; null = bài không có thang điểm, chỉ nằm ở hàng "Trên lớp". */ v: number | null; chu: string; ten: string; /** Ghi số câu đúng: ô viền, không nền xanh. */ cau?: boolean; /** S Ex: không nối vào đường. */ sex?: boolean };
/** Đợt 44: MT thêm — chấm mờ, không nối đường, không ở hàng "Trên lớp"; bấm mở hộp nhỏ ngay dưới chấm. */
export type DauThem = { id: number; nhan: string; tuan: string; v: number | null; chu: string };
export type DauCase = { id: number; tu: string; den: string | null; chu: string; dang: boolean; mo?: () => void };

const L = 66, T = 28, HANG = 26, TRUC = 44, CAO = 344;
const MS_TUAN = 7 * 86_400_000;
const soTuan = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / MS_TUAN);

type Diem = { x: number; y: number; tuan: string };
const net = (p: Diem[]) => p.map((q, i) => `${i ? 'L' : 'M'}${q.x} ${q.y}`).join('');
/** Đường gãy có đi qua ô `[x0, x1] × [y0, y1]` không — để số điểm né đường. */
const cat = (ds: Diem[], [x0, x1, y0, y1]: number[]) => ds.some((b, i) => {
  if (!i) return false;
  const a = ds[i - 1], l = Math.max(a.x, x0), r = Math.min(b.x, x1);
  if (l > r) return false;
  const f = (x: number) => (b.x === a.x ? b.y : a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y));
  return Math.max(f(l), f(r)) > y0 && Math.min(f(l), f(r)) < y1;
});
/** Bỏ bớt nhãn khi sát nhau, luôn giữ cái cuối. */
const thua = <X,>(ds: X[], x: (d: X) => number, kc: number, toi = Infinity) => { let p = toi; return new Set([...ds].reverse().filter((d) => { const ok = p - x(d) >= kc; if (ok) p = x(d); return ok; })); };

export function BieuDoHaiDuong({ ten, tuan, mt, lop, them = [], onThem, cases, target, mucDat, tamDung = [], chuyenLop = [], homNay, chon, onChon, chiTiet, thang, fmt }: {
  ten: string; /** Các tuần đang hiện (thứ Hai, liền nhau). */ tuan: string[]; mt: DauMt[]; lop: DauLop[]; them?: DauThem[]; onThem?: (id: number, neo: Element) => void; cases: DauCase[];
  /** Target bậc thang (đổi Target không tô lại lượt cũ). */ target: { tu: string | null; v: number }[]; /** Khoá thường: ngưỡng đạt %. */ mucDat: number | null;
  tamDung?: { tu: string; den: string | null }[]; chuyenLop?: { tuan: string; chu: string }[]; homNay: string;
  chon: string | null; onChon: (khoa: string) => void; /** Ba tháng: hàng "Trên lớp" ghi điểm từng bài; cả lộ trình: chấm, chỉ bài mới nhất và bài đang đọc ghi điểm. */ chiTiet: boolean;
  thang: { lo: number; hi: number; buoc: number }; fmt: (v: number) => string;
}) {
  const khung = useRef<HTMLDivElement>(null), ma = useId();
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = khung.current;
    if (!el) return undefined;
    const doRong = () => setW(el.clientWidth);
    doRong();
    const ro = new ResizeObserver(doRong);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const nay = mondayOfDate(homNay), n = tuan.length, dau = tuan[0], cuoi = tuan[n - 1];
  const trong = (iso: string) => iso >= dau && iso <= cuoi;
  /* Cột riêng chỉ hiện khi khung đang xem chạm tới đầu / cuối lộ trình (trang đã lọc). */
  const vao = mt.filter((m) => m.cot === 'vao'), thi = mt.filter((m) => m.cot === 'thi'), giua = mt.filter((m) => !m.cot), hien = giua.filter((m) => trong(m.tuan));
  const x0 = vao.length ? 34 : 0, x1 = thi.length ? 56 : 0, phai = w - (mucDat != null ? 72 : 58);
  const pw = Math.max(0, phai - L - x0 - x1) / Math.max(1, n);
  /** `f` = vị trí trong tuần (0 = đầu tuần, 1 = cuối tuần). */
  const X = (iso: string, f = 0) => +(L + x0 + (soTuan(dau, iso) + f) * pw).toFixed(1);   // band-ok: toạ độ hình vẽ
  const xThi = X(cuoi, 1) + 30;

  /* ---- hai hàng dưới biểu đồ ---- */
  const lopHien = lop.filter((b) => trong(b.tuan)), cung = new Map<string, DauLop[]>();
  for (const b of lopHien) cung.set(b.tuan, [...(cung.get(b.tuan) ?? []), b]);
  const tang = chiTiet ? Math.min(3, Math.max(1, ...[...cung.values()].map((d) => d.length))) : 1;
  const hLop = lop.length ? tang * HANG + 6 : 0;
  const caHien = cases.map((c) => ({ c, a: mondayOfDate(c.tu), b: mondayOfDate(c.den ?? homNay) })).filter((k) => k.b >= dau && k.a <= cuoi).sort((p, q) => p.a.localeCompare(q.a) || p.c.id - q.c.id);
  /* Case không trùng thời gian thì chung một hàng. */
  const hetHang: string[] = [], hangCa = caHien.map((k) => { const i = hetHang.findIndex((h) => h < k.a), h = i < 0 ? hetHang.length : i; hetHang[h] = k.b; return h; });
  const hCa = hetHang.length ? hetHang.length * HANG + 6 : 0;
  const day = Math.max(T + 168, CAO - TRUC - hLop - hCa - (hLop || hCa ? 14 : 0)), yL = day + 14, yC = yL + hLop + (hLop && hCa ? 4 : 0), yT = hLop || hCa ? yC + hCa : day, H = yT + TRUC;

  /* ---- trục điểm ---- */
  const { lo, hi, buoc } = thang, Y = (v: number) => +(T + 6 + ((hi - v) / (hi - lo)) * (day - T - 6)).toFixed(1);   // band-ok: toạ độ hình vẽ
  const nhip = ((hi - lo) / buoc) * 17 > day - T ? buoc * 2 : buoc, luoi: number[] = [];
  for (let v = Math.ceil(lo / nhip - 1e-6) * nhip; v <= hi + 1e-6; v += nhip) luoi.push(+v.toFixed(1));   // band-ok: toạ độ hình vẽ

  /* Một tuần có cả bài lớp lẫn lần đo: bài ở nửa trái, lần đo ở nửa phải. Hai lần đo cùng tuần chia nhau. */
  const xm = (m: DauMt) => {
    if (m.cot) return m.cot === 'vao' ? L + 15 : xThi;
    const ds = giua.filter((q) => q.tuan === m.tuan), k = (ds.indexOf(m) + 1) / (ds.length + 1);
    return X(m.tuan, lop.some((b) => b.tuan === m.tuan) ? 0.48 + k * 0.52 : k);
  };
  const xb = (b: DauLop) => { const ds = lop.filter((q) => q.tuan === b.tuan), k = (ds.indexOf(b) + 1) / (ds.length + 1); return X(b.tuan, giua.some((m) => m.tuan === b.tuan) ? k * 0.52 : k); };
  const vungNghi = tamDung.map((k) => ({ tu: mondayOfDate(k.tu), den: mondayOfDate(k.den ?? homNay) }));
  /** Mỗi khoảng học liền là một đoạn: đường gãy ở khoảng tạm dừng. */
  const doan = (ds: Diem[]) => ds.reduce<Diem[][]>((r, p, i) => { if (i && !vungNghi.some((k) => k.tu < p.tuan && k.den > ds[i - 1].tuan)) r.at(-1)!.push(p); else r.push([p]); return r; }, []);
  const diemMt = mt.filter((m) => m.v != null && m.loai !== 'thi').map((m) => ({ x: xm(m), y: Y(m.v!), tuan: m.tuan })), diemLop = lop.filter((b) => b.v != null && !b.sex).map((b) => ({ x: xb(b), y: Y(b.v!), tuan: b.tuan }));
  /* Thi thật nối nét chấm từ lần đo ngay trước, không vào đường Mock Test. */
  const dThi = mt.flatMap((m, i) => { const tr = mt.slice(0, i).filter((q) => q.v != null).at(-1); return m.loai === 'thi' && m.v != null && tr ? [`M${xm(tr)} ${Y(tr.v!)}L${xm(m)} ${Y(m.v)}`] : []; }).join('');
  const bac = target.map((g, i) => ({ v: g.v, tu: Math.max(L, g.tu ? X(g.tu) : L), den: Math.min(phai, target[i + 1]?.tu ? X(target[i + 1].tu!) : phai) })).filter((g) => g.den > g.tu);
  const mucCuoi = mucDat ?? bac.at(-1)?.v ?? null;

  /* Số điểm nằm trên hay dưới ô vuông: bên nào ít đè lên đường, vạch kỳ vọng, mép biểu đồ hơn. */
  const duoi = (m: DauMt) => {
    const x = xm(m), y = Y(m.v!), gia = (z: number[]) => (m.kv != null && m.kv !== m.v && Y(m.kv) > z[2] && Y(m.kv) < z[3] ? 2 : 0) + +cat(diemMt, z) + +cat(diemLop, z) + (z[3] > day + 4 ? 3 : 0) + (z[2] < T - 8 ? 3 : 0);
    const tren = gia([x - 14, x + 14, y - 27, y - 11]), d = gia([x - 14, x + 14, y + 11, y + 27]);
    return d < tren || (d === tren && m.duoi);
  };
  const daHien = [...vao, ...hien, ...thi], tenMt = thua(hien, xm, 34, thi.length ? xThi + 4 : Infinity), soMt = thua(hien.filter((m) => m.v != null), xm, 30);

  /* ---- bàn phím: mũi tên trái / phải đi từng điểm ---- */
  const thuTu = [...daHien.map((m) => ({ k: m.khoa, x: xm(m) })), ...lopHien.map((b) => ({ k: b.khoa, x: xb(b) }))].sort((a, b) => a.x - b.x).map((p) => p.k);
  const diTab = chon && thuTu.includes(chon) ? chon : thuTu.at(-1) ?? null;
  const di = (k: string) => { onChon(k); khung.current?.querySelector<SVGGElement>(`[data-k="${k}"]`)?.focus(); };
  const phim = (e: KeyboardEvent, k: string) => {
    const i = thuTu.indexOf(k), toi = e.key === 'ArrowRight' ? thuTu[i + 1] : e.key === 'ArrowLeft' ? thuTu[i - 1] : e.key === 'Home' ? thuTu[0] : e.key === 'End' ? thuTu.at(-1) : e.key === 'Enter' || e.key === ' ' ? k : undefined;
    if (!toi) return;
    e.preventDefault(); di(toi);
  };
  const nut = (k: string, chu: string) => ({ className: `hs-cham${chon === k ? ' chon' : ''}`, 'data-k': k, role: 'button', tabIndex: diTab === k ? 0 : -1, 'aria-pressed': chon === k, 'aria-label': chu, onClick: () => onChon(k), onKeyDown: (e: KeyboardEvent) => phim(e, k) });
  const chuLop = (b: DauLop) => `${b.ten}, ${tuanLich(b.tuan, homNay)}${b.chu ? `, ${b.chu}` : ''}`;

  /* ---- trục tuần ---- */
  const maTuan = tuan.map((x) => tuanLich(x).split(' ')), thangTuan: { chu: string; tu: number; den: number }[] = [];
  maTuan.forEach(([, th], i) => { const c = thangTuan.at(-1); if (c?.chu === th) c.den = i; else thangTuan.push({ chu: th, tu: i, den: i }); });
  const naiHien = trong(nay) ? nay : null, moiNhat = lop.filter((b) => !b.sex).at(-1), diemLopCuoi = lop.filter((b) => b.v != null && !b.sex).at(-1);

  return (
    <div ref={khung} className="hs-bd" style={{ minHeight: H }}>
      {w > 0 && n > 0 && (
        <svg width={w} height={H} role="group" aria-label={t('{ten}: biểu đồ điểm Mock Test và bài trên lớp theo tuần', { ten })}>
          <defs>
            <clipPath id={`${ma}c`}><rect x={L} y={0} width={Math.max(0, phai - L)} height={H} /></clipPath>
            <linearGradient id={`${ma}g`} x1="0" x2="0" y1="0" y2="1"><stop className="hs-g0" offset="0" /><stop className="hs-g1" offset="1" /></linearGradient>
          </defs>
          {naiHien && <rect className="hs-cot-nay" x={X(naiHien)} y={T - 6} width={pw} height={yT - T + 6} />}
          {vungNghi.map((k) => { const a = Math.max(L + x0, X(k.tu)), b = Math.min(X(cuoi, 1), X(k.den)); return b > a && <g key={k.tu}><rect className="hs-nghi" x={a} y={T - 6} width={b - a} height={day - T + 6} />{b - a > 64 && <text className="hs-ty" x={(a + b) / 2} y={day - 10} textAnchor="middle">{t('Tạm dừng')}</text>}</g>; })}
          {luoi.map((v) => <g key={v}><line className="hs-luoi-ngang" x1={L} x2={phai} y1={Y(v)} y2={Y(v)} /><text className="hs-ty" x={L - 12} y={Y(v) + 4} textAnchor="end">{mucDat != null ? v : fmt(v)}</text></g>)}
          {hLop > 0 && <><rect className="hs-hang" x={L} y={yL} width={phai - L} height={hLop} rx="7" /><text className="hs-t-hang" x="0" y={yL + hLop / 2 + 4.5}>{t('Trên lớp')}</text></>}
          {hCa > 0 && <><rect className="hs-hang" x={L} y={yC} width={phai - L} height={hCa} rx="7" /><text className="hs-t-hang" x="0" y={yC + hCa / 2 + 4.5}>Case</text></>}
          {thangTuan.map((c, i) => <g key={c.tu}>
            {i > 0 && <line className="hs-gioi" x1={X(tuan[c.tu])} x2={X(tuan[c.tu])} y1={hLop || hCa ? yL : yT} y2={H - 4} />}
            {(c.den - c.tu + 1) * pw >= 30 && <text className="hs-t-th" x={(X(tuan[c.tu]) + X(tuan[c.den], 1)) / 2} y={H - 5} textAnchor="middle">{c.chu}</text>}</g>)}
          {pw >= 23 ? tuan.map((iso, i) => <g key={iso}>{iso === nay && <rect className="hs-w-nay" x={X(iso, 0.5) - 14} y={yT + 5} width="28" height="18" rx="5" />}<text className={`hs-t-w${iso === nay ? ' nay' : ''}`} x={X(iso, 0.5)} y={yT + 18} textAnchor="middle">{maTuan[i][0]}</text></g>)
            : naiHien && <text className="hs-t-w tuan-nay" x={Math.min(phai - 26, X(nay, 0.5))} y={yT + 18} textAnchor="middle">{t('Tuần này')}</text>}
          {hien.map((m) => <g key={m.khoa}><line className="hs-vach" x1={xm(m)} x2={xm(m)} y1={T - 6} y2={day} />{tenMt.has(m) && <text className="hs-tm" x={xm(m)} y="14" textAnchor="middle">{m.nhan}</text>}</g>)}
          {thi.length > 0 && <text className="hs-tm" x={xThi} y="14" textAnchor="middle">{t('Thi thật')}</text>}
          {mucDat != null ? <line className="hs-dich" x1={L} x2={phai} y1={Y(mucDat)} y2={Y(mucDat)} /> : bac.map((g, i) => <g key={i}>
            <line className="hs-dich" x1={g.tu} x2={g.den} y1={Y(g.v)} y2={Y(g.v)} />{i > 0 && <line className="hs-dich" x1={g.tu} x2={g.tu} y1={Y(bac[i - 1].v)} y2={Y(g.v)} />}</g>)}
          {mucCuoi != null && <text className="hs-tdich" x={phai + 10} y={Y(mucCuoi) + 4}>{mucDat != null ? t('Mức đạt') : 'Target'}</text>}
          <g clipPath={`url(#${ma}c)`}>
            {doan(diemMt).filter((d) => d.length > 1).map((d) => <path key={d[0].x} fill={`url(#${ma}g)`} d={`${net(d)}L${d.at(-1)!.x} ${day}L${d[0].x} ${day}Z`} />)}
            {doan(diemLop).map((d) => <path key={d[0].x} className="hs-d-lop" d={net(d)} />)}
            {mucDat == null && hien.map((m) => m.kv != null && m.loai === 'mt' && <line key={m.khoa} className="hs-kv" x1={xm(m) - 13} x2={xm(m) + 13} y1={Y(m.kv)} y2={Y(m.kv)} />)}
            <path className="hs-d-thi" d={dThi} />
            {doan(diemMt).map((d) => <path key={d[0].x} className="hs-d-mt" d={net(d)} />)}
          </g>
          {chuyenLop.filter((c) => trong(c.tuan)).map((c) => <g key={c.tuan} className="hs-chuyen"><title>{c.chu}</title><rect x={X(c.tuan) - 12} y={day - 8} width="24" height="20" /><path d={`M${X(c.tuan)} ${day - 1}l5.5 9h-11z`} /></g>)}
          {/* Chấm trên đường và ô ở hàng "Trên lớp" là một bài: chấm chỉ để nhìn và bấm bằng chuột, bàn phím đi qua ô ở hàng. */}
          {lopHien.map((b) => b.v != null && (chiTiet || b.sex || b === diemLopCuoi || b.khoa === chon) && (
            <g key={b.khoa} className={`hs-cham${chon === b.khoa ? ' chon' : ''}`} aria-hidden onClick={() => onChon(b.khoa)}><title>{chuLop(b)}</title>
              <circle className="hs-bat" cx={xb(b)} cy={Y(b.v)} r="11" /><circle className={b.sex ? 'hs-c-sex' : 'hs-c-lop'} cx={xb(b)} cy={Y(b.v)} r={chon === b.khoa ? 6 : 4.5} /></g>))}
          {daHien.map((m) => {
            const x = xm(m), co = m.v != null, cy = co ? Y(m.v!) : day - 12, a = m.loai === 'thi' ? 14 : m.cot === 'vao' ? 11 : 13;
            return (
              <g key={m.khoa} {...nut(m.khoa, `${m.nhan}, ${tuanLich(m.tuan, homNay)}, ${co ? m.chu : m.khuyet ?? t('Chưa có điểm')}`)}>
                <title>{`${m.nhan}, ${tuanLich(m.tuan, homNay)}${co ? `: ${m.chu}` : m.khuyet ? `: ${m.khuyet}` : ''}`}</title>
                <circle className="hs-bat" cx={x} cy={cy} r="14" />
                <rect className={!co ? 'hs-c-cho' : m.loai === 'thi' ? 'hs-c-thi' : m.loai === 'vao' ? 'hs-c-vao' : 'hs-c-mt'} x={x - a / 2} y={cy - a / 2} width={a} height={a} rx={m.loai === 'thi' ? 2 : a * 0.22} transform={co && m.loai === 'thi' ? `rotate(45 ${x} ${cy})` : undefined} />
                {co && (m.cot || soMt.has(m) || m.khoa === chon) && <text className={`hs-t-mt${(m.muc ? m.muc === 'late' : m.duoi) ? ' kem' : ''}${m.cot ? ` ${m.cot}` : ''}`} x={x} y={m.cot === 'thi' ? cy - 15 : m.cot === 'vao' ? cy + (cat(diemMt, [x - 14, x + 14, cy - 26, cy - 10]) ? 24 : -12) : cy + (duoi(m) ? 24 : -13)} textAnchor="middle">{m.chu}</text>}
                {!co && m.khuyet && x - 96 > L && !cat(diemMt, [x - 90, x - 10, day - 24, day - 2]) && !daHien.some((n) => n !== m && n.v == null && xm(n) < x && xm(n) > x - 104) && <text className="hs-tcho" x={x - 12} y={day - 7.5} textAnchor="end">{m.khuyet}</text>}
              </g>
            );
          })}
          {them.filter((m) => trong(m.tuan)).map((m) => {
            const co = m.v != null, x = X(m.tuan, lop.some((b) => b.tuan === m.tuan) ? 0.74 : 0.5), y = co ? Y(m.v!) : day - 12, chu = co ? `${m.nhan} · ${m.chu}` : m.nhan, nua = chu.length * 4;
            const mo = (e: { currentTarget: Element }) => onThem?.(m.id, e.currentTarget);
            return (
              <g key={m.id} className="hs-mtp" role="button" tabIndex={0} aria-haspopup="dialog" aria-label={`${m.nhan}, ${tuanLich(m.tuan, homNay)}, ${co ? m.chu : t('Chưa có điểm')}`} onClick={mo}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mo(e); } }}>
                <circle className="hs-bat" cx={x} cy={y} r="14" /><circle className={`hs-c-mtp${co ? '' : ' rong'}`} cx={x} cy={y} r="5" />
                <text x={Math.max(L + nua, Math.min(phai - nua, x))} y={co && y + 26 < day ? y + 22 : y - 12} textAnchor="middle">{chu}</text>
              </g>
            );
          })}
          {lopHien.map((b) => {
            const ds = cung.get(b.tuan)!, j = ds.length - 1 - ds.indexOf(b);
            if (chiTiet && j >= tang) return null;
            const ghi = b.chu && (chiTiet || b === moiNhat || b.khoa === chon), rg = Math.max(36, Math.min(chiTiet ? Math.max(36, pw - 4) : 46, 46), b.chu.length * 7.4 + 8), y = yL + (chiTiet ? j : 0) * HANG + HANG / 2 + 3, xc = ghi ? Math.min(phai - rg / 2, X(b.tuan, 0.5)) : xb(b);
            return (
              <g key={b.khoa} {...nut(b.khoa, chuLop(b))}><title>{chuLop(b)}</title>
                {ghi ? <><rect className={`hs-o-lop${b.cau ? ' cau' : ''}`} x={xc - rg / 2} y={y - 11} width={rg} height="22" rx="6" /><text className="hs-t-o" x={xc} y={y + 4.5} textAnchor="middle">{b.chu}</text></>
                  : <><rect className="hs-bat" x={xc - Math.max(6, Math.min(12, pw / 2))} y={yL} width={Math.max(12, Math.min(24, pw))} height={hLop} rx="6" /><circle className="hs-c-hang" cx={xc} cy={y} r="4" /></>}
              </g>
            );
          })}
          {caHien.map(({ c, a: tu, b: den }, i) => {
            const a = Math.max(L, tu < dau ? L : X(tu)) + 2, b = Math.min(phai, den > cuoi ? phai : X(den, 1)) - 2, rg = Math.max(10, b - a), y = yC + 5 + hangCa[i] * HANG, dai = Math.floor((rg - 16) / 6.6);
            return (
              <g key={c.id} className={`hs-case${c.dang ? ' dang' : ''}`} {...(c.mo && { role: 'button', tabIndex: 0, 'aria-label': `Case: ${c.chu}`, onClick: c.mo, onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.mo!(); } } })}>
                <title>{`Case: ${c.chu}`}</title><rect x={a} y={y} width={rg} height="22" rx="6" />
                {rg > 60 && <text x={a + 9} y={y + 15}>{c.chu.length <= dai ? c.chu : `${c.chu.slice(0, Math.max(3, dai - 1)).trimEnd()}…`}</text>}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
