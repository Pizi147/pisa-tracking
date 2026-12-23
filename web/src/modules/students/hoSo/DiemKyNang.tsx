import { Fragment, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { bandTuSoCau, chuWDauVao, mondayOfDate, oWDauVao, tuanLich, type BangQuyDoi } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { addDaysStr, attemptHref, fmtBand } from '../../../lib/format.ts';
import { useApi } from '../../../lib/useApi.ts';
import { Bang, type CotBang } from '../../../ui/Bang.tsx';
import { IconCo, IconGap } from '../../../ui/BieuTuong.tsx';
import { ChuDich } from '../../../ui/ChuDich.tsx';
import { OKhongDiem } from '../../../ui/Nhan.tsx';
import { OTuanDay } from '../../../ui/TuanDayGv.tsx';
import { TuanGoc } from '../../../ui/TuanGoc.tsx';
import type { SkillBoardRow } from '../../cases/SkillBoard.tsx';
import { NutDiemMt } from '../../fasttrack/NutDiemMt.tsx';
import { KN_THI, OVERALL, chuLanTruoc, duLieuKn, thiThatCua, thiThatTruocCua, type ChonKn, type DongKn, type LuotD, type SEx, type ThiThatD } from '../HanhTrinhKyNang.tsx';
import { FormTienDo, khopKn, useVuaLuu, type Bai, type DsBai } from '../TienDoTrenLop.tsx';
import { BieuDoHaiDuong, type DauLop, type DauMt } from './BieuDoHaiDuong.tsx';
import { mocDuong, type LoTrinhMoc, type LuotMoc, type Moc } from './DuongToiTarget.tsx';

/**
 * ĐIỂM TỪNG KỸ NĂNG (N354, N373, mockup `thiet-ke/v57/ho-so-hv.html` `dongKn`, `bieuDoC`, `doc`, `bangDot`): trái = mỗi kỹ năng một dòng, ba lần đo gần nhất + bài lớp mới
 * nhất, bấm để đổi biểu đồ; phải = hai đường; dưới = nhận xét của điểm đang đọc, hiện sẵn. Kiểu Bảng = điểm cả lộ trình, bấm tên lần đo để đọc nhận xét. Số lấy cùng một
 * nguồn (`duLieuKn`, `mocDuong`), không thêm request (S Ex chỉ gọi khi chọn Speaking, như trước).
 */
export type LuotHs = LuotD & LuotMoc & { classCode?: string | null; goc?: string | null; scopeNote?: string | null };
type DauVao = { overall: number | null; listening: number | null; reading: number | null; writing: number | null; speaking: number | null; writing1: number | null; writing2: number | null; grammar: string | null };
export type LoTrinhHs = LoTrinhMoc & { id: number; programmeCode?: string | null; startedAt: string | null; endedAt?: string | null; baseline?: (NonNullable<LoTrinhMoc['baseline']> & { dauVao?: DauVao | null }) | null };
type LopQua = { id: number; classCode: string; startedAt: string; endedAt: string | null };
/** Điểm một kỹ năng ở một lần đo. */
type O = { v: number | null; kv: number | null; chu: string; duoi: boolean; khuyet: ReactNode; chuKhuyet: string | null; d?: DongKn; phu?: string | null };

const pt = (v: number) => `${Math.round(v)}%`;
const lam = (x: number) => Math.round(x * 100) / 100;
const chenhChu = (d: number, ratio: boolean) => (ratio ? `${Math.round(d)}%` : d.toFixed(1));
const coKq = (b: Bai) => b.band != null || (b.diem != null && b.thang != null);
const chuBai = (b: Bai) => (b.band != null ? fmtBand(b.band)! : b.diem != null && b.thang != null ? `${lam(b.diem)}/${lam(b.thang)}` : '');
/** Khoá thường: "Progress Test" → "Progress" ở chỗ hẹp (tên đủ ở nhận xét và kiểu Bảng). */
const ngan = (m: Moc) => m.nhan.replace(/ Test$/, '');
/** Biểu đồ | Bảng nhớ trong phiên (đổi HV vẫn giữ). */
let xemNho: 'bieu' | 'bang' = 'bieu';

export function DiemKyNang({ studentId, ten, cy, attempts, rows, lopQua, chon: chonTrang, onChon, homNay, dotId, tamDung, ketThuc, onMoCase, ketQuaMt, ketQuaThi }: {
  studentId: number; ten: string; cy: LoTrinhHs; attempts: LuotHs[]; rows: SkillBoardRow[]; lopQua: LopQua[]; chon: ChonKn; onChon: (k: ChonKn) => void; homNay: string;
  /** `?dot=`: lần đo mở sẵn. */ dotId?: number; tamDung?: { tu: string; den: string | null }[]; ketThuc: string | null; onMoCase: (caseId: number, paId?: number) => void;
  ketQuaMt: (a: any) => ReactNode; ketQuaThi: (th: ThiThatD) => ReactNode;
}) {
  const [xem, setXem_] = useState(xemNho);
  const setXem = (v: 'bieu' | 'bang') => { xemNho = v; setXem_(v); };
  const [toanBo, setToanBo] = useState(false);
  const [thangCuoi, setThangCuoi] = useState<number | null>(null);
  /** Điểm đang đọc, nhớ theo kỹ năng; không có = mặc định (bài lớp mới nhất, rồi lần đo mới nhất). */
  const [doc, setDoc] = useState<{ kn: string; khoa: string } | null>(null);
  const [moHang, setMoHang] = useState<string | null>(dotId ? `mt${dotId}` : null);

  const ratio = cy.ratio, mon = cy.monDangKy ?? null, nay = mondayOfDate(homNay);
  const ds = rows.filter((r) => !r.tuLopTruoc && (!mon || r.ratio || mon.includes(r.category) || r.band !== null));
  /* Đã thi / đã kết thúc: lượt chưa điểm từ ngày đó trở đi không còn là lượt sắp tới (A3-21). */
  const chot = cy.thiThat?.ngay ?? ketThuc;
  const luot = attempts.filter((a) => a.status !== 'cancelled' && (!chot || a.scored || !a.weekStart || a.weekStart < chot));
  const moc = mocDuong(cy, luot, homNay);
  /** Học lại 1–3 kỹ năng: không có Overall. */
  const coOvr = ratio ? ds.length > 1 : !mon || moc.some((m) => m.v != null) || ds.length > 3;
  const kn = chonTrang === OVERALL && !coOvr ? ds[0]?.category ?? OVERALL : chonTrang;
  const hang = kn === OVERALL ? null : ds.find((r) => r.category === kn) ?? null;
  const tenKn = (r: SkillBoardRow) => dich(r.label);

  const tu = mondayOfDate(cy.startedAt ?? moc.find((m) => m.iso)?.iso ?? homNay), den = cy.endedAt ? mondayOfDate(cy.endedAt) : null;
  /* Cùng đường với khối Bài trên lớp bên dưới (trang đã tải trước) — hai hook dùng chung một lời gọi. */
  const dsLop = useApi<DsBai>(`/students/${studentId}/bai-tren-lop`, [studentId]).data, baiTatCa = dsLop?.bai ?? [];
  const [suaBai, setSuaBai] = useState<number | null>(null);
  const { vua, xong: luuXong, bao: baoLuu } = useVuaLuu(studentId);
  const bai = baiTatCa.filter((b) => b.tuan >= tu && (!den || b.tuan <= den)).sort((a, b) => a.tuan.localeCompare(b.tuan) || a.id - b.id);
  const sEx = useApi<SEx[]>(kn === 'speaking' ? `/students/${studentId}/s-expert` : null, [studentId, kn]);
  const dl = new Map(ds.map((r) => [r.category, duLieuKn({ kn: r.category, row: r, attempts: luot, cy, sEx: r.category === kn ? sEx.data ?? [] : [], homNay, tenKn: tenKn(r), ten: (a) => `MT${a.attemptNo}`, onMoCase })]));

  const thTruoc = thiThatTruocCua(cy, homNay), thNay = thiThatCua(cy, homNay);
  const thiCua = (m: Moc): ThiThatD | null => { const x = m.khoa === 'thi' ? thNay : m.khoa.startsWith('thi-truoc') ? thTruoc[Number(m.khoa.slice(9))]?.th : null; return x && x !== 'khong' ? x : null; };
  const luotCua = (m: Moc) => (m.id ? luot.find((a) => a.id === m.id) : undefined);
  const dv = cy.baseline?.dauVao ?? null;
  const fmt = ratio ? pt : (v: number) => fmtBand(v)!;
  const dung = (v: number | null, kv: number | null, con: Partial<O> = {}): O => ({ v, kv, chu: v != null ? fmt(v) : '', duoi: v != null && kv != null && v < kv, khuyet: '–', chuKhuyet: null, ...con });
  const nguong = luot.find((a) => a.nguongDat != null)?.nguongDat ?? null;
  const mucDat = ratio && nguong != null ? nguong * 100 : null;
  const o = (k: ChonKn, m: Moc): O => {
    if (k === OVERALL) return dung(m.v != null && ratio ? m.v * 100 : m.v, m.loai === 'thi' ? thiCua(m)?.target ?? null : m.loai === 'vao' || m.du ? null : ratio ? mucDat : m.kyVong ?? null, { phu: m.du ? t('{du} kỹ năng', { du: m.du }) : null, chuKhuyet: m.cho ?? null, khuyet: '–' });
    if (m.loai === 'thi' && m.khoa !== 'vao') { const th = thiCua(m), c = KN_THI[k]; return dung(th?.diem[c] ?? null, th?.target ?? null, { phu: th && c && chuLanTruoc(th, c) ? t('Lần thi trước') : null }); }
    if (m.khoa === 'vao') {
      const w = k.startsWith('writing') && dv ? oWDauVao(dv) : null;
      return dung(w ? (w.kieu === 'w12' ? (k === 'writing1' ? w.w1 : w.w2) ?? null : dv!.writing) : (dv as Record<string, number | null> | null)?.[k] ?? null, null,
        { phu: w && w.kieu !== 'w12' && dv!.writing != null ? t('Writing chung') : null, khuyet: w && w.kieu !== 'w12' && dv!.writing == null && chuWDauVao(w) ? chuWDauVao(w) : '–' });
    }
    const d = dl.get(k)?.diem.find((x) => x.a?.id === m.id), a = luotCua(m);
    if (!d || !a) return dung(null, null);
    const vang = d.loai === 'vang' && !a.huyKn?.[k];
    return dung(d.v, d.kv, { d, chuKhuyet: d.loai === 'khong' ? t('Không học') : vang ? t('Vắng') : null, khuyet: d.loai === 'khong' ? t('Không học') : vang ? t('Vắng') : a.huyKn?.[k] ? <OKhongDiem huyKn={a.huyKn} vangKn={a.vangKn} k={k} /> : '–' });
  };
  const daDo = moc.filter((m) => m.v != null || (m.iso <= nay && (m.cho || m.rieng)) || (m.loai === 'mt' && ds.some((r) => o(r.category, m).v != null)));
  /* Ba cột = ba lần gần nhất ĐÃ có điểm; lần chưa chấm vẫn ở biểu đồ và kiểu Bảng. */
  const coDiem = daDo.filter((m) => m.v != null || ds.some((r) => o(r.category, m).v != null));
  const baLan = (coDiem.length ? coDiem : daDo).slice(-3), cuoiLan = baLan.length - 1;
  /** Môn không nằm trong lộ trình này (mọi lần đo đều "Không học"): một chữ dưới tên, ô điểm để trống. */
  const boHoc = (k: string) => daDo.some((m) => m.loai === 'mt') && daDo.every((m) => m.loai !== 'mt' || dl.get(k)?.diem.find((x) => x.a?.id === m.id)?.loai === 'khong');
  const lopMoi = (k: string) => bai.filter((b) => khopKn(b.skill, k) && coKq(b)).at(-1) ?? null;
  const caseMo = (r: SkillBoardRow) => r.cases.some((c) => c.status !== 'done' && c.status !== 'cancelled');

  /* ---- biểu đồ của kỹ năng đang chọn ---- */
  const d = hang ? dl.get(kn)! : null;
  const mt: DauMt[] = moc.filter((m) => m.khoa === 'vao' || daDo.includes(m) || m.loai === 'mt').map((m) => {
    const x = o(kn, m);
    return { khoa: m.khoa, cot: null, loai: m.loai, nhan: ngan(m), tuan: m.iso ? mondayOfDate(m.iso) : m.ngayTruoc ? mondayOfDate(m.ngayTruoc) : tu, v: x.v, kv: x.kv, chu: x.chu, duoi: x.duoi, khuyet: x.chuKhuyet ?? (m.iso > nay ? null : m.cho) } as DauMt;
  }).filter((m) => m.v != null || (m.loai !== 'vao' && m.khoa !== 'vao'));
  /* Cột riêng ở hai đầu: đầu vào, và lần thi thật chốt lộ trình (sau nó còn lượt khác thì đứng ở tuần của mình). */
  const cotDau = mt[0]?.khoa === 'vao' ? mt[0] : null, cotCuoi = mt.at(-1)?.khoa === 'thi' ? mt.at(-1)! : null, giua = mt.filter((m) => m !== cotDau && m !== cotCuoi);
  const baiKn = hang ? bai.filter((b) => khopKn(b.skill, kn)) : [];
  /* Bài L / R chấm theo số câu trên 40: quy ra band CHỈ để đặt chỗ trên biểu đồ (chủ SP 23/12 "vẫn cần line ở trên lớp nữa"); chữ vẫn ghi số câu, không lưu, không tính vào đâu. */
  const knLr = !ratio && (kn === 'listening' || kn === 'reading') && baiKn.some((b) => b.band == null && b.thang === 40) ? kn : null;
  const quyDoi = useApi<BangQuyDoi>(knLr && '/ref/bang-quy-doi', [knLr]).data;
  const choVe = (b: Bai) => (ratio ? (b.diem != null && b.thang ? (100 * b.diem) / b.thang : null) : b.band ?? (knLr && quyDoi && b.diem != null && b.thang === 40 ? bandTuSoCau(quyDoi, knLr, b.diem) : null));
  const lop: DauLop[] = [
    ...baiKn.map((b) => ({ khoa: `b${b.id}`, tuan: mondayOfDate(b.tuan), v: choVe(b), chu: chuBai(b), ten: b.tenBai ?? t('Bài trên lớp'), cau: b.band == null })),
    ...(d?.sex ?? []).map((s) => ({ khoa: `s${s.tuan}`, tuan: s.tuan, v: s.v, chu: fmtBand(s.v)!, ten: 'S Ex', sex: true })),
  ].sort((a, b) => a.tuan.localeCompare(b.tuan));
  const macDinhDoc = kn === OVERALL ? daDo.at(-1)?.khoa ?? null : baiKn.at(-1) ? `b${baiKn.at(-1)!.id}` : mt.filter((m) => m.v != null).at(-1)?.khoa ?? null;
  const coDot = dotId && moc.some((m) => m.id === dotId) ? `mt${dotId}` : null;
  const dangDoc = doc?.kn === kn ? doc.khoa : (chonTrang === OVERALL ? coDot : null) ?? macDinhDoc;

  /* Tuần hiện: từ đầu lộ trình tới tuần này (lộ trình cũ: tới tuần kết thúc); mặc định ba tháng cuối. */
  const cuoiTuan = [den ?? nay, ...giua.map((m) => m.tuan), ...lop.map((b) => b.tuan)].sort().at(-1)!, dauCo = [cuoiTuan, ...giua.map((m) => m.tuan), ...bai.map((b) => mondayOfDate(b.tuan)), ...ds.flatMap((r) => r.cases.flatMap((k) => (k.openedOn && k.status !== 'cancelled' ? [mondayOfDate(k.openedOn)] : [])))].sort()[0];
  /* Bỏ khoảng trống đầu lộ trình: bắt đầu một tuần trước dấu đầu tiên của cả lộ trình, ít nhất tám tuần. */
  const dauTuan = [tu, [addDaysStr(dauCo, -7), addDaysStr(cuoiTuan, -49)].sort()[0]].sort()[1];
  const tuan: string[] = [];
  for (let w = dauTuan; w <= cuoiTuan && tuan.length < 260; w = addDaysStr(w, 7)) tuan.push(w);
  const thangCua: string[] = [], dsThang: string[] = [];
  let thTr = '';
  for (const w of tuan) { const c = tuanLich(w).split(' ')[1]; if (c !== thTr) { dsThang.push(c); thTr = c; } thangCua.push(String(dsThang.length - 1)); }
  const nhieu = dsThang.length > 3;
  const thangDoc = Number(thangCua[tuan.indexOf(mt.find((m) => m.khoa === dangDoc)?.tuan ?? lop.find((b) => b.khoa === dangDoc)?.tuan ?? '')] ?? dsThang.length - 1);
  const cuoi = Math.min(dsThang.length - 1, Math.max(2, thangCuoi ?? (thangDoc > dsThang.length - 4 ? dsThang.length - 1 : thangDoc + 1)));
  const tuanHien = !nhieu || toanBo ? tuan : tuan.filter((_, i) => Number(thangCua[i]) <= cuoi && Number(thangCua[i]) > cuoi - 3);
  if (cotDau && tuanHien[0] === tuan[0]) cotDau.cot = 'vao';
  if (cotCuoi && tuanHien.at(-1) === tuan.at(-1)) cotCuoi.cot = 'thi';
  const target = ratio ? [] : d?.target ?? (dl.values().next().value?.target ?? []);
  const so = [...mt.flatMap((m) => [m.v, m.kv]), ...lop.map((b) => b.v), ...target.map((g) => g.v), mucDat].filter((v): v is number => v != null);
  const thang = (() => {
    if (ratio) return { lo: Math.max(0, Math.floor((Math.min(60, ...so) - 8) / 10) * 10), hi: Math.min(100, Math.ceil((Math.max(0, ...so) + 8) / 10) * 10), buoc: 10 };
    const thap = so.length ? Math.min(...so) : 4, cao = so.length ? Math.max(...so) : 7;
    return { lo: thap - 0.32, hi: Math.max(cao, Math.min(9, thap + 1.5)) + 0.32, buoc: 0.5 };   // ít nhất ba nấc để HV mới vẫn thấy có chỗ đi lên
  })();
  const chuyen = (() => {
    const l = [...lopQua].filter((e) => e.startedAt !== e.endedAt).sort((a, b) => a.startedAt.localeCompare(b.startedAt) || a.id - b.id);
    return l.flatMap((e, i) => (i && l[i - 1].classCode !== e.classCode && mondayOfDate(e.startedAt) > tu && (!den || mondayOfDate(e.startedAt) <= den) ? [{ tuan: mondayOfDate(e.startedAt), chu: t('Chuyển sang lớp {code}', { code: e.classCode }) }] : []));
  })();

  const chenh = (x: O, m: Moc) => x.duoi && <em className="hs-kem" title={m.loai === 'thi' ? `Target ${fmt(x.kv!)}` : ratio ? t('Mức đạt {v}', { v: fmt(x.kv!) }) : t('Kỳ vọng {kv} ở {ten}', { kv: fmt(x.kv!), ten: m.ten })}>{chenhChu(x.v! - x.kv!, ratio)}</em>;
  const soSanh = (x: O, laThi: boolean) => (x.v == null || x.kv == null ? null : x.duoi
    ? <span className="text-bad">{laThi || ratio ? t('{chenh} so với {ten} {v}', { chenh: chenhChu(x.v - x.kv, ratio), ten: ratio ? t('Mức đạt').toLowerCase() : 'Target', v: fmt(x.kv) }) : t('{chenh} so với kỳ vọng {v}', { chenh: chenhChu(x.v - x.kv, ratio), v: fmt(x.kv) })}</span>
    : <span className="text-kq-bang">{laThi ? t('Đạt Target') : ratio ? t('Đạt') : x.v > x.kv ? t('Trên kỳ vọng {v}', { v: fmt(x.kv) }) : t('Đúng kỳ vọng {v}', { v: fmt(x.kv) })}</span>);
  /** Ô điểm một kỹ năng ở một lần đo: Mock Test bấm mở hộp chấm, thi thật bấm mở hộp Tuần dạy (như trước). */
  const oDiem = (k: string, m: Moc, x: O, lop_ = '') => {
    if (x.v == null) return <span className="hs-khuyet">{x.khuyet}</span>;
    const a = luotCua(m), th = m.loai === 'thi' ? thiCua(m) : null, nhan = `${k === OVERALL ? 'Overall' : tenKn(ds.find((r) => r.category === k)!)} · ${m.nhan}: ${x.chu}`;
    const so_ = <b className={lop_}>{x.chu}</b>;
    if (a && k !== OVERALL && !ratio) return <NutDiemMt attemptId={a.id} skill={k} nhan={nhan}>{so_}</NutDiemMt>;
    if (th && k !== OVERALL) return <OTuanDay kn={KN_THI[k]} cycleId={cy.id} ten={ten} diem={th.diem} target={th.target} nhan={nhan}>{so_}</OTuanDay>;
    return so_;
  };

  /* ---- nhận xét của điểm đang đọc ---- */
  const docMoc = (m: Moc, k: ChonKn, trongBang = false) => {
    const x = o(k, m), a = luotCua(m), th = m.loai === 'thi' ? thiCua(m) : null;
    const loiTung = k === OVERALL && a ? ds.map((r) => ({ r, x: o(r.category, m) })).filter(({ x: q }) => q.v != null || q.d?.nhanXet) : [];
    return (
      <div className="hs-doc" id={!trongBang && m.id ? `dot-${m.id}` : undefined}>
        {!trongBang && <div className="hs-doc-dau">
          {m.tuan && <span>{m.tuan}</span>}
          {x.v != null && <span className={`hs-od ${m.loai}`}>{oDiem(k, m, x)}</span>}
          <h3>{m.ten}</h3>
          {x.v == null ? <span>{x.khuyet === '–' ? m.cho ?? t('Chưa có điểm') : x.khuyet}</span> : soSanh(x, !!th)}
          {x.phu && <span>{x.phu}</span>}
          {k === OVERALL && a && !ratio && a.scored ? ketQuaMt(a) : null}
          {a && <Link className="hs-nut-chu" to={k === OVERALL ? attemptHref(a) : x.d?.goi.href ?? attemptHref(a)}>{t('Mở phiếu Test')}</Link>}
          {k !== OVERALL && baiKn.length > 0 && dangDoc !== `b${baiKn.at(-1)!.id}` && <button type="button" className="hs-nut-chu ml-auto" onClick={() => setDoc({ kn, khoa: `b${baiKn.at(-1)!.id}` })}>{t('Bài lớp mới nhất')}</button>}
        </div>}
        {trongBang && <div className="hs-doc-dau">
          {a && !ratio && a.scored ? ketQuaMt(a) : th ? ketQuaThi(th) : null}
          {a && <Link className="hs-nut-chu" to={attemptHref(a)}>{t('Mở phiếu Test')}</Link>}
        </div>}
        {a?.scopeNote && k === OVERALL && <p>{dich(a.scopeNote)}</p>}
        {k !== OVERALL ? x.d?.nhanXet ? <p className="hs-loi">{x.d.nhanXet}</p> : null
          : loiTung.length > 0 && <dl className="hs-loi-kn">{loiTung.map(({ r, x: q }) => <div key={r.category}><dt>{tenKn(r)}</dt><dd className="so">{oDiem(r.category, m, q, q.duoi ? 'kem' : '')}</dd><dd>{q.d?.nhanXet ?? ''}</dd></div>)}</dl>}
      </div>
    );
  };
  const phanDoc = () => {
    const m = moc.find((q) => q.khoa === dangDoc);
    if (m) return docMoc(m, kn);
    const s = d?.sex.find((q) => `s${q.tuan}` === dangDoc);
    if (s) return <div className="hs-doc"><div className="hs-doc-dau"><span>{tuanLich(s.tuan, homNay)}</span><span className="hs-od lop">{fmtBand(s.v)}</span><h3>S Ex</h3><span>{t('Không tính vào MT')}</span></div></div>;
    const b = baiKn.find((q) => `b${q.id}` === dangDoc);
    if (!b) return vua ? <div className="hs-doc">{baoLuu}</div> : null;   // vừa xoá bài cuối cùng: vẫn còn chỗ Hoàn tác
    if (suaBai === b.id && dsLop) {
      return <div className="hs-doc"><div className="max-w-[560px]"><FormTienDo key={b.id} duong={`/students/${studentId}/bai-tren-lop`} bai={b} lop={dsLop.lop} lopNay={b.classId} knDau={kn} ct={cy.programmeCode ?? null} homNay={homNay}
        onHuy={() => setSuaBai(null)} onXong={(x) => { setSuaBai(null); luuXong(x); }} /></div></div>;
    }
    return (
      <div className="hs-doc">
        <div className="hs-doc-dau">
          <span>{tuanLich(b.tuan, homNay)}</span>{chuBai(b) && <span className={`hs-od ${b.band == null ? 'cau' : 'lop'}`}>{chuBai(b)}</span>}<h3>{b.tenBai ?? t('Bài trên lớp')}</h3>
          {b === baiKn.at(-1) ? <span>{t('Bài lớp mới nhất')}</span> : <button type="button" className="hs-nut-chu ml-auto" onClick={() => setDoc(null)}>{t('Bài lớp mới nhất')}</button>}
        </div>
        {b.nhanXet && <div className="hs-loi"><ChuDich chu={b.nhanXet} nguon={{ bang: 'bai_tren_lop', id: b.id, cot: 'nhan_xet' }} /></div>}
        {(b.ghiBoi || b.sua) && <p className="hs-doc-chan">{b.ghiBoi && <span>{b.ghiBoi}</span>}{b.sua && <button type="button" className="hs-nut-chu" onClick={() => setSuaBai(b.id)}>{t('Sửa')}</button>}</p>}
        {vua && baoLuu}
      </div>
    );
  };

  /* Chỉ những cột có dữ liệu: khoá thường hai lần Test thì hai cột, chưa ghi bài lớp thì không có cột Trên lớp. */
  const coLop = ds.some((r) => lopMoi(r.category));
  const cot = ['minmax(0, 1fr)', ...baLan.map((_, i) => (i === cuoiLan ? '100px' : '50px')), ...(coLop ? ['74px'] : [])].join(' ');
  const congTac = (
    <span className="hs-doi" role="group" aria-label={t('Kiểu xem')}>
      {(['bieu', 'bang'] as const).map((k) => <button key={k} type="button" aria-pressed={xem === k} onClick={() => setXem(k)}>{k === 'bieu' ? t('Biểu đồ') : t('Bảng')}</button>)}
    </span>
  );
  const dong = (k: ChonKn, tenDong: string, phu: ReactNode) => {
    const l = k === OVERALL ? null : lopMoi(k);
    return (
      <li key={k}><button type="button" className="hs-kn" aria-pressed={kn === k} onClick={() => { setDoc(null); setThangCuoi(null); onChon(k); }}>
        <span className="ten"><b>{tenDong}</b>{phu}</span>
        {baLan.map((m, i) => {
          const x = !(k !== OVERALL && boHoc(k)) && o(k, m);
          return <span key={i} className={i === cuoiLan ? 'moi' : 'cu'} title={x && x.v != null ? `${m.ten}, ${m.tuan ?? ''}` : undefined}>{!x ? '' : x.v == null ? <span className="hs-khuyet" title={x.chuKhuyet ?? undefined}>{i < cuoiLan ? '–' : x.khuyet}</span>
            : i === cuoiLan ? <><span className={`hs-od ${m.loai}`}>{x.chu}</span>{chenh(x, m)}</> : <b>{x.chu}</b>}</span>;
        })}
        {coLop && (k === OVERALL ? <span /> : <span className="lop">{l ? <><b>{chuBai(l)}</b><em>{tuanLich(l.tuan, homNay)}</em></> : <span className="hs-khuyet">{t('Chưa có')}</span>}</span>)}
      </button></li>
    );
  };
  const nho = (chu: ReactNode, lopChu = '') => <em className={lopChu}>{chu}</em>;

  if (!moc.length && !bai.length) return <><div className="hs-diem-dau"><h2>{t('Điểm từng kỹ năng')}</h2></div><p className="hs-trong">{t('Chưa có điểm nào trong lộ trình này')}</p></>;
  return (
    <>
      <div className="hs-diem-dau">
        <h2>{xem === 'bang' ? t('Điểm cả lộ trình') : t('Điểm từng kỹ năng')}</h2>
        {xem === 'bang' && <p className="hs-chu-giai"><span><i className="hs-dm" />{ratio ? 'Test' : 'Mock Test'}</span>{bai.some(coKq) && <span><i className="hs-g-cham" />{t('Trên lớp')}</span>}{moc.some((m) => m.loai === 'thi') && <span><i className="hs-dm hs-m-thi" />{t('Thi thật')}</span>}</p>}
        {congTac}
      </div>
      {xem === 'bang' ? bangLanDo() : (
        <>
          <div className="hs-diem">
            <div className="min-w-0" style={{ '--hs-cot': cot } as CSSProperties}>
              <div className="hs-kn-dau" aria-hidden><span>{t('Kỹ năng')}</span>{baLan.map((m, i) => <span key={i} className={i === cuoiLan ? 'moi' : 'cu'} title={m.ten}>{ngan(m)}</span>)}{coLop && <span className="lop">{t('Bài trên lớp')}</span>}</div>
              <ul className="hs-ds-kn">
                {coOvr && dong(OVERALL, 'Overall', baLan.at(-1)?.du ? nho(t('{du} kỹ năng', { du: baLan.at(-1)!.du! })) : null)}
                {ds.map((r) => dong(r.category, tenKn(r), boHoc(r.category) || (mon && !ratio && !mon.includes(r.category)) ? nho(t('Không học')) : caseMo(r) ? nho(t('Case đang mở'), 'vang') : null))}
              </ul>
            </div>
            <figure className="hs-hinh">
              <div className="hs-hinh-dau">
                <h3>{hang ? tenKn(hang) : 'Overall'}</h3>
                {nhieu && !toanBo && <span className="hs-lui">
                  <button type="button" aria-label={t('Tháng trước')} disabled={cuoi <= 2} onClick={() => setThangCuoi(cuoi - 1)}><IconGap mo={false} /></button>
                  <b>{dsThang[cuoi - 2]} – {dsThang[cuoi]}</b>
                  <button type="button" aria-label={t('Tháng sau')} disabled={cuoi >= dsThang.length - 1} onClick={() => setThangCuoi(cuoi + 1)}><IconGap mo={false} /></button>
                </span>}
                {nhieu && <span className="hs-doi nho" role="group" aria-label={t('Khoảng thời gian')}>
                  <button type="button" aria-pressed={!toanBo} onClick={() => setToanBo(false)}>{t('3 tháng')}</button><button type="button" aria-pressed={toanBo} onClick={() => setToanBo(true)}>{t('Toàn bộ')}</button>
                </span>}
              </div>
              {kn === 'speaking' && sEx.error && <p className="hs-trong" role="status">{t('Không tải được S Ex.')} <button type="button" className="hs-nut-chu" onClick={sEx.reload}>{t('Thử lại')}</button></p>}
              {!mt.some((m) => m.v != null) && !lop.length && !hang?.cases.length ? <p className="hs-chua">{t('Chưa có điểm')}</p> : <>
                <BieuDoHaiDuong ten={hang ? tenKn(hang) : 'Overall'} tuan={tuanHien} mt={mt} lop={lop} target={target} mucDat={mucDat} tamDung={tamDung} chuyenLop={chuyen} homNay={homNay} chon={dangDoc}
                  onChon={(khoa) => setDoc({ kn, khoa })} thang={thang} fmt={fmt} chiTiet={!nhieu || !toanBo}
                  cases={(hang?.cases ?? []).filter((c) => c.openedOn && c.status !== 'cancelled').map((c) => ({ id: c.id, tu: c.openedOn!, den: c.status === 'done' ? c.closedOn ?? c.touchedOn ?? c.openedOn : null, dang: c.status !== 'done', chu: c.plans.filter((q) => q.status !== 'cancelled').at(-1)?.name ?? c.title, mo: () => onMoCase(c.id) }))} />
                <p className="hs-chu-giai">
                  {mt.some((m) => m.loai === 'mt') && <span><i className="hs-dm" />{ratio ? 'Test' : 'Mock Test'}</span>}
                  {lop.some((b) => !b.sex) && <span><i className="hs-g-lop" />{t('Trên lớp')}</span>}
                  {!ratio && mt.some((m) => m.loai === 'mt' && m.kv != null && tuanHien.includes(m.tuan)) && <span><i className="hs-g-kv" />{t('Kỳ vọng')}</span>}
                  {cotDau?.cot && cotDau.loai === 'vao' && <span><i className="hs-dm hs-m-vao" />{t('Đầu vào')}</span>}
                  {mt.some((m) => m.loai === 'thi' && (m.cot || tuanHien.includes(m.tuan))) && <span><i className="hs-dm hs-m-thi" />{t('Thi thật')}</span>}
                  {lop.some((b) => b.sex) && <span><i className="hs-g-sex" />S Ex</span>}
                  {chuyen.some((c) => tuanHien.includes(c.tuan)) && <span><i className="hs-g-chuyen" />{t('Chuyển lớp')}</span>}
                </p>
              </>}
            </figure>
          </div>
          {phanDoc()}
        </>
      )}
    </>
  );

  /** Kiểu Bảng: mỗi lần đo một hàng, mới nhất ở trên; dòng xanh dưới điểm là bài trên lớp cùng đợt. */
  function bangLanDo() {
    const dsCot: ChonKn[] = [...(coOvr ? [OVERALL] : []), ...ds.map((r) => r.category)], ten1 = (k: ChonKn) => (k === OVERALL ? 'Overall' : tenKn(ds.find((r) => r.category === k)!));
    const cotBang: CotBang[] = [{ key: 'lan', nhan: t('Lần đo'), kieu: 'ten', rong: 236 }, ...dsCot.map((k) => ({ key: k, nhan: ten1(k), kieu: 'chu' as const, rong: 120 }))];
    const xep = moc.filter((m) => m.khoa === 'vao' || m.loai !== 'thi' || thiCua(m)).reverse(), moi = daDo.at(-1) ?? null, dich_ = ratio ? mucDat : cy.target;
    const lopO = (k: ChonKn) => `td${k === OVERALL ? ' ovr' : ''}`;
    const hangLop = (sau: string, toi: string) => chuyen.filter((c) => c.tuan > sau && c.tuan <= toi).reverse().map((c) => <tr key={`c${c.tuan}`}><td className="td hang-lop" colSpan={dsCot.length + 1}><span><i className="hs-g-chuyen" /><b>{c.chu}</b>{tuanLich(c.tuan, homNay)}</span></td></tr>);
    return (
      <div className="hs-bang">
        <Bang ten={t('Điểm cả lộ trình')} khung={false} the375={false} cot={cotBang} hang={xep} khoa={(m) => m.khoa} hangRieng={(m) => {
          const i = xep.indexOf(m), truoc = xep[i + 1], a = luotCua(m), mo = moHang === m.khoa, coDoc = !!a || !!thiCua(m), sap = m.iso > nay && m.v == null;
          const dau = <i aria-hidden className={`hs-dm hs-m-${m.loai}${m.v == null && !m.rieng ? ' rong' : ''}`} />;
          return (
            <>
              {i === 0 && dich_ != null && <tr className="dich"><td className="td"><span className="hs-lan-ten"><IconCo size={14} />{ratio ? t('Mức đạt') : 'Target'} {fmt(dich_)}</span></td>{dsCot.map((k) => {
                const x = moi ? o(k, moi) : null;
                return <td key={k} className={lopO(k)}>{x?.v == null || x.phu ? '' : x.v >= dich_ ? <span className="font-medium text-kq-bang">✓ {t('Đạt')}</span> : chenhChu(x.v - dich_, ratio)}</td>;
              })}</tr>}
              {i === 0 && hangLop(m.iso || tu, '9999')}
              <tr id={m.id ? `dot-${m.id}` : undefined} className={`${m.id && m.id === dotId ? 'dang' : ''}${sap ? ' sap' : ''}`}>
                <td className="td">
                  {coDoc ? <button type="button" className="hs-lan-ten" aria-expanded={mo} onClick={() => setMoHang(mo ? null : m.khoa)}>{dau}{m.ten}<IconGap mo={mo} /></button> : <span className="hs-lan-ten">{dau}{m.ten}</span>}
                  <em>{a ? <TuanGoc goc={a.goc} hien={a.weekStart!} homNay={homNay} /> : m.tuan}{!ratio && m.loai === 'mt' && m.kyVong != null && <span>{t('kỳ vọng {kv}', { kv: fmtBand(m.kyVong) })}</span>}</em>
                </td>
                {dsCot.map((k) => {
                  const x = o(k, m), l = k === OVERALL || sap || !m.iso ? null : bai.filter((b) => khopKn(b.skill, k) && coKq(b) && b.tuan <= m.iso && b.tuan > (truoc?.iso ?? '')).at(-1);
                  return <td key={k} className={lopO(k)}><span className="diem">{sap ? k === dsCot[0] && <span className="hs-khuyet">{t('Sắp tới')}</span> : oDiem(k, m, x)}{chenh(x, m)}</span>{x.phu && <em className="du">{x.phu}</em>}{l && <span className="lop" title={l.tenBai ?? undefined}><i aria-hidden className="hs-g-cham" />{chuBai(l)}</span>}</td>;
                })}
              </tr>
              {mo && <tr><td className="td hang-doc" colSpan={dsCot.length + 1}>{docMoc(m, OVERALL, true)}</td></tr>}
              {truoc && hangLop(truoc.iso || tu, m.iso)}
            </>
          );
        }} />
      </div>
    );
  }
}
