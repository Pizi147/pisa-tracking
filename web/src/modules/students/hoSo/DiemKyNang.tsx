import { MuiChev } from '../../../ui/HangNhom.tsx';
import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { lopMuc } from '../../../ui/TyLe.tsx';
import { bandTuSoCau, mucDiemThuong, type MucSo, mondayOfDate, tuanLich, type BangQuyDoi, type LtTuan } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { addDaysStr, attemptHref, fmtBand } from '../../../lib/format.ts';
import { useApi } from '../../../lib/useApi.ts';
import { Bang, type CotBang } from '../../../ui/Bang.tsx';
import { IconCo, IconGap } from '../../../ui/BieuTuong.tsx';
import { ChuDich } from '../../../ui/ChuDich.tsx';
import type { SkillBoardRow } from '../../cases/SkillBoard.tsx';
import { OVERALL, type ChonKn, type SEx, type ThiThatD } from './duLieuKn.ts';
import { FormTienDo, duongBai, khopKn, useVuaLuu, type Bai, type DsBai } from '../TienDoTrenLop.tsx';
import { BieuDoHaiDuong, type DauLop, type DauMt, type DauThem } from './BieuDoHaiDuong.tsx';
import type { Moc } from './DuongToiTarget.tsx';
import { HopMtThem, type MtThem } from './HopMtThem.tsx';
import { HopThemMt } from '../../test/keHoach/HopThemMt.tsx';
import { LoiLanDo, NhanXetLanDo, ODiem, chenhChu, diemLoTrinh, type LoTrinhHs, type LopQua, type LuotHs, type O } from './oDiem.tsx';

/**
 * ĐIỂM TỪNG KỸ NĂNG (N354, N373, mockup `thiet-ke/v57/ho-so-hv.html` `dongKn`, `bieuDoC`, `doc`, `bangDot`): trái = mỗi kỹ năng một dòng, ba lần đo gần nhất + bài lớp mới
 * nhất, bấm để đổi biểu đồ; phải = hai đường; dưới = nhận xét của điểm đang đọc, hiện sẵn. Kiểu Bảng = điểm cả lộ trình, bấm tên lần đo để đọc nhận xét. Số lấy cùng một
 * nguồn (`duLieuKn`, `mocDuong`), không thêm request (S Ex chỉ gọi khi chọn Speaking, như trước).
 */
const lam = (x: number) => Math.round(x * 100) / 100;
const coKq = (b: Bai) => b.band != null || (b.diem != null && b.thang != null);
const chuBai = (b: Bai) => (b.band != null ? fmtBand(b.band)! : b.diem != null && b.thang != null ? `${lam(b.diem)}/${lam(b.thang)}` : '');
/** N590: chữ điểm lớp thường mang màu của mức; không có mức thì để nguyên màu của ô. */
const toMau = (chu: string, muc: MucSo | null | undefined): ReactNode => (muc ? <span className={lopMuc(muc)}>{chu}</span> : chu);
/** Khoá thường: "Progress Test" → "Progress" ở chỗ hẹp (tên đủ ở nhận xét và kiểu Bảng). */
const ngan = (m: Moc) => m.nhan.replace(/ Test$/, '');
/** Biểu đồ | Bảng nhớ trong phiên (đổi HV vẫn giữ). */
let xemNho: 'bieu' | 'bang' = 'bieu';

export function DiemKyNang({ studentId, ten, cy, attempts, rows, lopQua, loTrinhs, chon: chonTrang, onChon, homNay, dotId, tamDung, ketThuc, onMoCase, ketQuaMt, ketQuaThi, mtThem = [], xepMt = false, onDoi }: {
  studentId: number; ten: string; cy: LoTrinhHs; attempts: LuotHs[]; rows: SkillBoardRow[]; lopQua: LopQua[]; loTrinhs: LtTuan[]; chon: ChonKn; onChon: (k: ChonKn) => void; homNay: string;
  /** `?dot=`: lần đo mở sẵn. */ dotId?: number; tamDung?: { tu: string; den: string | null }[]; ketThuc: string | null; onMoCase: (caseId: number, paId?: number) => void;
  ketQuaMt: (a: any) => ReactNode; ketQuaThi: (th: ThiThatD) => ReactNode;
  /** Đợt 44: MT thêm của lộ trình; `xepMt` = có nút "+ MT" và Bỏ. */ mtThem?: MtThem[]; xepMt?: boolean; onDoi: () => void;
}) {
  const [xem, setXem_] = useState(xemNho);
  const setXem = (v: 'bieu' | 'bang') => { xemNho = v; setXem_(v); };
  const [toanBo, setToanBo] = useState(false);
  const [thangCuoi, setThangCuoi] = useState<number | null>(null);
  /** Điểm đang đọc, nhớ theo kỹ năng; không có = mặc định (bài lớp mới nhất, rồi lần đo mới nhất). */
  const [doc, setDoc] = useState<{ kn: string; khoa: string } | null>(null);
  const [moHang, setMoHang] = useState<string | null>(dotId ? `mt${dotId}` : null);

  /** Đợt 44: hộp nhỏ đang mở — id MT thêm, hoặc `moi` = hộp "+ MT". */
  const [hopThem, setHopThem] = useState<number | 'moi' | null>(null), neoThem = useRef<HTMLElement | null>(null);
  const moThem = (x: number | 'moi', neo: Element) => { neoThem.current = neo as HTMLElement; setHopThem(x); };

  /* S Ex chỉ gọi khi đang xem Speaking (lộ trình chỉ học Speaking thì mở ra là Speaking). */
  const sEx = useApi<SEx[]>(chonTrang === 'speaking' || cy.monDangKy?.every((k) => k === 'speaking') ? `/students/${studentId}/s-expert` : null, [studentId, chonTrang, cy.id]);
  const p = diemLoTrinh({ cy, attempts, rows, lopQua, loTrinhs, homNay, ketThuc, sEx: sEx.data ?? [] });
  const { ratio, mon, nay, ds, moc, coOvr, tenKn, tu, den, dl, thiCua, luotCua, fmt, mucDat, nguong, o, daDo, chuyen } = p;
  /** Bài trên lớp của khoá thường: cùng ngưỡng với bài Test của lộ trình; chưa có bài Test nào thì chưa có mốc. */
  const oBai = (b: Bai) => toMau(chuBai(b), ratio && nguong != null && b.diem != null && b.thang ? mucDiemThuong(b.diem / b.thang, nguong) : null);
  /* N450: kỹ năng trang đưa vào không có trong lộ trình (bấm Case của môn không học) → về Overall / môn đầu, không vẽ môn không có. */
  const kn = ds.some((r) => r.category === chonTrang) ? chonTrang : coOvr ? OVERALL : ds[0]?.category ?? OVERALL;
  const hang = kn === OVERALL ? null : ds.find((r) => r.category === kn) ?? null;

  /* Cùng đường với khối Bài trên lớp bên dưới (trang đã tải trước) — hai hook dùng chung một lời gọi. */
  const dsLop = useApi<DsBai>(`/students/${studentId}/bai-tren-lop`, [studentId]).data, baiTatCa = dsLop?.bai ?? [];
  const [suaBai, setSuaBai] = useState<number | null>(null);
  const { vua, xong: luuXong, bao: baoLuu } = useVuaLuu(duongBai(studentId));
  const bai = baiTatCa.filter((b) => b.tuan >= tu && b.tuan <= den).sort((a, b) => a.tuan.localeCompare(b.tuan) || a.id - b.id);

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
    return { khoa: m.khoa, cot: null, loai: m.loai, nhan: ngan(m), tuan: m.iso ? mondayOfDate(m.iso) : m.ngayTruoc ? mondayOfDate(m.ngayTruoc) : tu, v: x.v, kv: x.kv, chu: x.chu, duoi: x.duoi, muc: x.muc, khuyet: x.chuKhuyet ?? (m.iso > nay ? null : m.cho) } as DauMt;
  }).filter((m) => m.v != null || (m.loai !== 'vao' && m.khoa !== 'vao'));
  /* Cột riêng ở hai đầu: đầu vào, và lần thi thật chốt lộ trình (sau nó còn lượt khác thì đứng ở tuần của mình). */
  const cotDau = mt[0]?.khoa === 'vao' ? mt[0] : null, cotCuoi = mt.at(-1)?.khoa === 'thi' ? mt.at(-1)! : null, giua = mt.filter((m) => m !== cotDau && m !== cotCuoi);
  const baiKn = hang ? bai.filter((b) => khopKn(b.skill, kn) && !(b.khongLam && !b.nhanXet)) : [];   // HV không làm: chỉ đọc khi có lời nhận xét, không vẽ lên biểu đồ
  /* Bài L / R chấm theo số câu trên 40: quy ra band CHỈ để đặt chỗ trên biểu đồ (chủ SP 23/12 "vẫn cần line ở trên lớp nữa"); chữ vẫn ghi số câu, không lưu, không tính vào đâu. */
  const knLr = !ratio && (kn === 'listening' || kn === 'reading') && baiKn.some((b) => b.band == null && b.thang === 40) ? kn : null;
  const quyDoi = useApi<BangQuyDoi>(knLr && '/ref/bang-quy-doi', [knLr]).data;
  const choVe = (b: Bai) => (ratio ? (b.diem != null && b.thang ? (100 * b.diem) / b.thang : null) : b.band ?? (knLr && quyDoi && b.diem != null && b.thang === 40 ? bandTuSoCau(quyDoi, knLr, Math.floor(b.diem)) : null));   // N379: chỉ để đặt chỗ, chữ vẫn là số câu; 32,5 câu đặt như 32
  const lop: DauLop[] = [
    ...baiKn.filter((b) => !b.khongLam).map((b) => ({ khoa: `b${b.id}`, tuan: mondayOfDate(b.tuan), v: choVe(b), chu: chuBai(b), ten: b.tenBai ?? t('Bài trên lớp'), cau: b.band == null })),
    ...(d?.sex ?? []).map((s) => ({ khoa: `s${s.tuan}`, tuan: s.tuan, v: s.v, chu: fmtBand(s.v)!, ten: 'S Ex', sex: true })),
  ].sort((a, b) => a.tuan.localeCompare(b.tuan));
  /* MT thêm: ngoài đường Mock Test, không kỳ vọng, không ở ba cột "lần gần nhất" (Đợt 44). */
  const diemThem = (x: MtThem, k: ChonKn) => (k === OVERALL ? x.overall : x.diem[k]) ?? null;
  const them: DauThem[] = mon && kn !== OVERALL && !mon.includes(kn) ? [] : mtThem.flatMap((x) => (x.tuan ? [{ id: x.id, nhan: x.nhan, tuan: x.tuan, v: diemThem(x, kn), chu: fmtBand(diemThem(x, kn)) ?? '' }] : []));
  const coDiemCuoi = mt.filter((m) => m.v != null).at(-1)?.khoa;
  const macDinhDoc = kn === OVERALL ? coDiemCuoi ?? daDo.at(-1)?.khoa ?? null : baiKn.at(-1) ? `b${baiKn.at(-1)!.id}` : coDiemCuoi ?? null;
  const coDot = dotId && moc.some((m) => m.id === dotId) ? `mt${dotId}` : null;
  const dangDoc = doc?.kn === kn ? doc.khoa : (chonTrang === OVERALL ? coDot : null) ?? macDinhDoc;

  /* Tuần hiện: từ đầu lộ trình tới tuần này (lộ trình cũ: tới tuần kết thúc); mặc định ba tháng cuối. */
  const cuoiTuan = [den, ...giua.map((m) => m.tuan), ...lop.map((b) => b.tuan), ...them.map((m) => m.tuan)].sort().at(-1)!, dauCo = [cuoiTuan, ...giua.map((m) => m.tuan), ...them.map((m) => m.tuan), ...bai.map((b) => mondayOfDate(b.tuan)), ...ds.flatMap((r) => r.cases.flatMap((k) => (k.openedOn && k.status !== 'cancelled' ? [mondayOfDate(k.openedOn)] : [])))].sort()[0];
  /* Bỏ khoảng trống đầu lộ trình: bắt đầu một tuần trước dấu đầu tiên của cả lộ trình, ít nhất tám tuần. */
  const dauTuan = [tu, [addDaysStr(dauCo, -7), addDaysStr(cuoiTuan, -49)].sort()[0]].sort()[1];
  const tuan: string[] = [];
  for (let w = dauTuan; w <= cuoiTuan && tuan.length < 260; w = addDaysStr(w, 7)) tuan.push(w);
  const thangCua: string[] = [], dsThang: string[] = [];
  let thTr = '';
  for (const w of tuan) { const c = tuanLich(w).split(' ')[1]; if (c !== thTr) { dsThang.push(c); thTr = c; } thangCua.push(String(dsThang.length - 1)); }
  const nhieu = dsThang.length > 3;
  const thangDoc = Number(thangCua[tuan.indexOf(mt.find((m) => m.khoa === dangDoc)?.tuan ?? lop.find((b) => b.khoa === dangDoc)?.tuan ?? '')] ?? thangCua[tuan.indexOf(mondayOfDate(den))] ?? (mondayOfDate(den) < dauTuan ? 0 : dsThang.length - 1));   // điểm đang đọc nằm ngoài trục (đầu vào) → mở ở tháng này, không ở tháng của Mock Test sắp tới
  const cuoi = Math.min(dsThang.length - 1, Math.max(2, thangCuoi ?? (thangDoc > dsThang.length - 4 ? dsThang.length - 1 : thangDoc + 1)));
  const tuanHien = !nhieu || toanBo ? tuan : tuan.filter((_, i) => Number(thangCua[i]) <= cuoi && Number(thangCua[i]) > cuoi - 3);
  if (cotDau && tuanHien[0] === tuan[0]) cotDau.cot = 'vao';
  if (cotCuoi && tuanHien.at(-1) === tuan.at(-1)) cotCuoi.cot = 'thi';
  const target = ratio ? [] : d?.target ?? (dl.values().next().value?.target ?? []);
  const so = [...mt.flatMap((m) => [m.v, m.kv]), ...lop.map((b) => b.v), ...them.map((m) => m.v), ...target.map((g) => g.v), mucDat].filter((v): v is number => v != null);
  const thang = (() => {
    if (ratio) return { lo: Math.max(0, Math.floor((Math.min(60, ...so) - 8) / 10) * 10), hi: Math.min(100, Math.ceil((Math.max(0, ...so) + 8) / 10) * 10), buoc: 10 };
    const thap = so.length ? Math.min(...so) : 4, cao = so.length ? Math.max(...so) : 7;
    return { lo: thap - 0.32, hi: Math.max(cao, Math.min(9, thap + 1.5)) + 0.32, buoc: 0.5 };   // ít nhất ba nấc để HV mới vẫn thấy có chỗ đi lên
  })();
  const chenh = (x: O, m: Moc) => x.duoi && <em className="hs-kem" title={m.loai === 'thi' ? `Target ${fmt(x.kv!)}` : ratio ? t('Mức đạt {v}', { v: fmt(x.kv!) }) : t('Kỳ vọng {kv} ở {ten}', { kv: fmt(x.kv!), ten: m.ten })}>{toMau(chenhChu(x.v! - x.kv!, ratio), x.muc)}</em>;
  /* ---- nhận xét của điểm đang đọc ---- */
  /* N468 ①: điểm, tuần, "so với Target" đã có ở dòng kỹ năng và biểu đồ → chỉ còn nhận xét (đầu dòng: kỹ năng, lượt) và hai nút. */
  const docMoc = (m: Moc, k: ChonKn) => {
    const x = o(k, m), a = luotCua(m), baiMoi = k !== OVERALL && baiKn.length > 0 && dangDoc !== `b${baiKn.at(-1)!.id}`;
    const dau = `${k === OVERALL ? 'Overall' : tenKn(hang!)}, ${m.ten}`, loi = k === OVERALL ? null : x.d?.nhanXet;
    const cho = x.v == null && (x.khuyet === '–' ? m.cho ?? t('Chưa có điểm') : x.khuyet);
    if (!a && !loi && !cho && !baiMoi) return null;
    return (
      <div className="hs-doc hs-doc-loi" id={m.id ? `dot-${m.id}` : undefined}>
        <div className="grid min-w-0 gap-2">
          {k === OVERALL && a ? <><div className="hs-doc-dau"><h3>{dau}</h3>{cho && <span>{cho}</span>}{!ratio && a.scored ? ketQuaMt(a) : null}</div><LoiLanDo p={p} ten={ten} m={m} /></>
            : loi ? <p className="hs-loi"><b>{dau}</b> {cho && <span className="text-slate-400">{cho}. </span>}{loi}</p> : cho && <p className="hs-loi"><b>{dau}</b> <span className="text-slate-400">{cho}</span></p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {a && <Link className="hs-nut-chu" to={k === OVERALL ? attemptHref(a) : x.d?.href ?? attemptHref(a)}>{t('Mở phiếu Test')}</Link>}
          {baiMoi && <button type="button" className="hs-nut-chu" onClick={() => setDoc({ kn, khoa: `b${baiKn.at(-1)!.id}` })}>{t('Bài lớp mới nhất')}</button>}
        </div>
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
          <span>{tuanLich(b.tuan, homNay)}</span>{chuBai(b) && <span className={`hs-od ${b.band == null ? 'cau' : 'lop'}`}>{oBai(b)}</span>}<h3>{b.tenBai ?? t('Bài trên lớp')}</h3>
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
  const cot = ['minmax(0, 1fr)', ...baLan.map((_, i) => (i === cuoiLan ? '100px' : ratio ? '64px' : '50px')), ...(coLop ? ['74px'] : [])].join(' ');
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
            : i === cuoiLan ? <><span className={`hs-od ${x.muc ? 'vao' : m.loai}`}>{toMau(x.chu, x.muc)}</span>{chenh(x, m)}</> : <b>{toMau(x.chu, x.muc)}</b>}</span>;
        })}
        {coLop && (k === OVERALL ? <span /> : <span className="lop">{l ? <><b>{oBai(l)}</b><em>{tuanLich(l.tuan, homNay)}</em></> : <span className="hs-khuyet">{t('Chưa có')}</span>}</span>)}
      </button></li>
    );
  };
  const nho = (chu: ReactNode, lopChu = '') => <em className={lopChu}>{chu}</em>;

  const nutThem = xepMt && <button type="button" className="btn hs-mtp-nut" aria-haspopup="dialog" aria-expanded={hopThem === 'moi'} onClick={(e) => (hopThem === 'moi' ? setHopThem(null) : moThem('moi', e.currentTarget))}>{t('+ MT')}</button>;
  const xThem = mtThem.find((x) => x.id === hopThem);
  const hop = hopThem === 'moi' ? <HopThemMt neo={neoThem} studentId={studentId} ten={ten} onDong={() => setHopThem(null)} onXong={onDoi} />
    : xThem && <HopMtThem key={xThem.id} neo={neoThem} x={xThem} ten={ten} xepMt={xepMt} homNay={homNay} onDong={() => setHopThem(null)} onDoi={onDoi} />;

  if (!moc.length && !bai.length && !mtThem.length) return <><div className="hs-diem-dau"><h2>{t('Điểm từng kỹ năng')}</h2>{nutThem}</div><p className="hs-trong">{t('Chưa có điểm nào trong lộ trình này')}</p>{hop}</>;
  return (
    <>
      <div className="hs-diem-dau">
        <h2>{xem === 'bang' ? t('Điểm cả lộ trình') : t('Điểm từng kỹ năng')}</h2>
        {xem === 'bang' && <p className="hs-chu-giai"><span><i className="hs-dm" />{ratio ? 'Test' : 'Mock Test'}</span>{bai.some(coKq) && <span><i className="hs-g-cham" />{t('Trên lớp')}</span>}{moc.some((m) => m.loai === 'thi') && <span><i className="hs-dm hs-m-thi" />{t('Thi thật')}</span>}</p>}
        {congTac}{nutThem}
      </div>
      {xem === 'bang' ? bangLanDo() : (
        <>
          <div className="hs-diem">
            <div className="min-w-0" style={{ '--hs-cot': cot } as CSSProperties}>
              <div className={`hs-kn-dau${ratio ? ' hs-ten-dai' : ''}`} aria-hidden><span>{t('Kỹ năng')}</span>{baLan.map((m, i) => <span key={i} className={i === cuoiLan ? 'moi' : 'cu'} title={m.ten}>{m.nhan === 'Test' && m.tuan ? m.tuan : ngan(m)}</span>)}{coLop && <span className="lop">{t('Bài trên lớp')}</span>}</div>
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
              {!mt.some((m) => m.v != null) && !lop.length && !them.length && !hang?.cases.length ? <p className="hs-chua">{t('Chưa có điểm')}</p> : <>
                <BieuDoHaiDuong ten={hang ? tenKn(hang) : 'Overall'} tuan={tuanHien} mt={mt} lop={lop} them={them} onThem={moThem} target={target} mucDat={mucDat} tamDung={tamDung} chuyenLop={chuyen} homNay={homNay} chon={dangDoc}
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
      {hop}
    </>
  );

  /** Kiểu Bảng: mỗi lần đo một hàng, mới nhất ở trên; dòng xanh dưới điểm là bài trên lớp cùng đợt. */
  function bangLanDo() {
    const dsCot: ChonKn[] = [...(coOvr ? [OVERALL] : []), ...ds.map((r) => r.category)], ten1 = (k: ChonKn) => (k === OVERALL ? 'Overall' : tenKn(ds.find((r) => r.category === k)!));
    const cotBang: CotBang[] = [{ key: 'lan', nhan: t('Lần đo'), kieu: 'ten', rong: 236 }, ...dsCot.map((k) => ({ key: k, nhan: ten1(k), kieu: 'chu' as const, rong: 120 }))];
    const xep = moc.filter((m) => m.khoa === 'vao' || m.loai !== 'thi' || thiCua(m)).reverse(), moi = daDo.at(-1) ?? null, dich_ = ratio ? mucDat : cy.target;
    const lopO = (k: ChonKn) => `td${k === OVERALL ? ' ovr' : ''}`;
    const hangLop = (sau: string, toi: string) => chuyen.filter((c) => c.tuan > sau && c.tuan <= toi).reverse().map((c) => <tr key={`c${c.tuan}`}><td className="td hang-lop" colSpan={dsCot.length + 1}><span><i className="hs-g-chuyen" /><b>{c.chu}</b>{tuanLich(c.tuan, homNay)}</span></td></tr>);
    /** MT thêm: hàng mờ xen theo tuần, bấm tên mở hộp nhỏ. */
    const hangThem = (sau: string, toi: string) => mtThem.filter((x) => (x.tuan ?? '9998') > sau && (x.tuan ?? '9998') <= toi).sort((a, b) => (b.tuan ?? '9998').localeCompare(a.tuan ?? '9998')).map((x) => (
      <tr key={`t${x.id}`} className="hs-hang-mtp">
        <td className="td"><button type="button" className="hs-lan-ten" aria-haspopup="dialog" onClick={(e) => moThem(x.id, e.currentTarget)}><i aria-hidden className={`hs-g-mtp${x.overall === null ? ' rong' : ''}`} />{x.nhan}</button><em>{x.tuan ? tuanLich(x.tuan, homNay) : t('Chưa xếp tuần')}</em></td>
        {dsCot.map((k) => <td key={k} className={lopO(k)}><span className="diem">{fmtBand(diemThem(x, k)) ?? '–'}</span></td>)}
      </tr>));
    return (
      <div className="hs-bang">
        <Bang ten={t('Điểm cả lộ trình')} khung={false} the375={false} cot={cotBang} hang={xep} khoa={(m) => m.khoa} cuoi={!xep.length && hangThem('', '9999')} hangRieng={(m) => {
          const i = xep.indexOf(m), truoc = xep[i + 1], a = luotCua(m), mo = moHang === m.khoa, coDoc = !!a || !!thiCua(m), sap = m.iso > nay && m.v == null;
          const dau = <i aria-hidden className={`hs-dm hs-m-${m.loai}${m.v == null && !m.rieng ? ' rong' : ''}`} />;
          return (
            <>
              {i === 0 && dich_ != null && <tr className="dich"><td className="td"><span className="hs-lan-ten"><IconCo size={14} />{ratio ? t('Mức đạt') : 'Target'} {fmt(dich_)}</span></td>{dsCot.map((k) => {
                const x = moi ? o(k, moi) : null;
                return <td key={k} className={lopO(k)}>{x?.v == null || x.phu ? '' : x.v >= dich_ - 1e-9 ? <span className="font-medium text-kq-bang">✓ {t('Đạt')}</span> : chenhChu(x.v - dich_, ratio)}</td>;
              })}</tr>}
              {i === 0 && hangThem(m.iso, '9999')}
              {i === 0 && hangLop(m.iso || tu, '9999')}
              <tr id={m.id ? `dot-${m.id}` : undefined} className={`${m.id && m.id === dotId ? 'dang' : ''}${sap ? ' sap' : ''}`}>
                <td className="td">
                  {coDoc ? <button type="button" className="hs-lan-ten" aria-expanded={mo} onClick={() => setMoHang(mo ? null : m.khoa)}>{dau}{m.ten}<MuiChev noi nho mo={mo} /></button> : <span className="hs-lan-ten">{dau}{m.ten}</span>}
                  <em>{m.tuan}{!ratio && m.loai === 'mt' && m.kyVong != null && <span>{t('kỳ vọng {kv}', { kv: fmtBand(m.kyVong) })}</span>}</em>
                </td>
                {dsCot.map((k) => {
                  const x = o(k, m), l = k === OVERALL || sap || !m.iso ? null : bai.filter((b) => khopKn(b.skill, k) && coKq(b) && b.tuan <= m.iso && b.tuan > (truoc?.iso ?? '')).at(-1);
                  return <td key={k} className={lopO(k)}><span className="diem">{sap ? k === dsCot[0] && <span className="hs-khuyet">{t('Sắp tới')}</span> : <ODiem p={p} ten={ten} k={k} m={m} />}{chenh(x, m)}</span>{x.phu && <em className="du">{x.phu}</em>}{l && <span className="lop" title={l.tenBai ?? undefined}><i aria-hidden className="hs-g-cham" />{oBai(l)}</span>}</td>;
                })}
              </tr>
              {mo && <tr><td className="td hang-doc" colSpan={dsCot.length + 1}><NhanXetLanDo p={p} ten={ten} m={m} ketQuaMt={ketQuaMt} ketQuaThi={ketQuaThi} /></td></tr>}
              {hangThem(truoc?.iso ?? '', m.iso)}
              {truoc && hangLop(truoc.iso || tu, m.iso)}
            </>
          );
        }} />
      </div>
    );
  }
}
