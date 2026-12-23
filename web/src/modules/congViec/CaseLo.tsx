import { useContext, useEffect, useState } from 'react';
import { invalidate } from '../../lib/api.ts';
import { HienLaiPanel, KhungPanel, NutTiep, KhungTrongCot, boChuRoi } from '../../ui/KhungPanel.tsx';
import { useSession } from '../../lib/session.tsx';
import { phimHangTab } from '../../ui/HangTab.tsx';
import { NganCase, type DaXoaCase } from '../students/NganCase.tsx';
import { DaiDaXoa } from '../cases/TaiCho.tsx';
import { XacNhanPaLo } from './XacNhanPaLo.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { gomTheoCase, khoaCaseLo } from '@shared/domain/index.ts';
import { tenKyNangViec } from '@shared/domain/index.ts';
import { ChipHan } from '../../ui/Nhan.tsx';
import { LOAI_HAN_CUA_VIEC } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { CotDsHv } from '../../ui/CotDsHv.tsx';
import { TheoDoiDauViec } from '../../ui/KhoiPtHan.tsx';
import { BaoHoanTacCase, BaoHoanTacPa, ViecVuaLuu } from '../../ui/KhuonViec.tsx';
import { KhanDongCtx, NutKhanDong, useKhanViec } from '../../ui/NutKhanDong.tsx';
import { useTheoDoiViec } from './theoDoiViec.tsx';

type Em = NonNullable<WorkItem['con']>[number];
/* PTA 17/12 (N266 + K8): mở lại nhóm thì HV đã lưu trong lần mở trước VẪN ở danh sách (✓), tiêu đề giữ đủ N HV, chân "còn n / N".
   Máy chủ chỉ trả việc còn chờ → nhớ ở máy khách theo dòng nhóm (thứ tự HV + việc đã lưu) tới khi tải lại trang (như L20 việc vừa xong ở lại).
   ponytail: nhớ trong bộ nhớ trang — tải lại thì HV đã xong rời nhóm (vào "Đã hoàn thành"); cần giữ qua tải lại thì máy chủ trả kèm việc xong của nhóm. */
const nhoNhom = new Map<string, { ds: readonly Em[]; xong: ReadonlySet<string> }>();
function dsMoLai(it: WorkItem): { ds: Em[]; xong: Set<string> } {
  const con = it.con ?? [];
  const cu = nhoNhom.get(it.key);
  if (!cu) return { ds: [...con], xong: new Set() };
  const conKey = new Set(con.map((x) => x.key));
  const ds = [...cu.ds.filter((x) => cu.xong.has(x.key) || conKey.has(x.key)).map((x) => con.find((c) => c.key === x.key) ?? x),
    ...con.filter((x) => !cu.ds.some((y) => y.key === x.key))];
  return { ds, xong: new Set([...cu.xong].filter((k) => ds.some((x) => x.key === k))) };
}
type LoaiLo = 'mo-ta' | 'xac-nhan-pa' | 'ghi-ket-qua';
const TEN_VIEC: Record<LoaiLo, string> = { 'mo-ta': 'Mô tả Case', 'xac-nhan-pa': 'Phương án', 'ghi-ket-qua': 'Kết quả PA' };
/** Phần mở sẵn của thân Case theo loại việc CỦA TỪNG HV (một dòng Phương án có cả Thêm PA lẫn Xác nhận PA). */
const viecCua = (g: string): 'xac-nhan' | 'ghi-nhan-xet' | 'xac-nhan-pa' | 'them-pa' | 'ghi-ket-qua' | undefined =>
  g === 'nhan_case' ? undefined : g === 'cause' ? 'xac-nhan' : g === 'no_plan' ? 'them-pa' : g === 'xac_nhan_pa' ? 'xac-nhan-pa' : g === 'ghi_ket_qua_pa' || g === 'mini_test' ? 'ghi-ket-qua' : 'ghi-nhan-xet';

/**
 * CV-3b (N106, mockup v30 d4 · d4b · d5c · f10): MỘT khung cho việc Case gộp nhiều HV — danh sách "HV · n" bên trái (✓ HV đã lưu trong lần mở), thân Case của HV đang chọn
 * bên phải (CÙNG `NganCase` của panel một HV, nhúng `KhungTrongCot` — mọi thao tác giữ nguyên); HV có ≥ 2 Case trong nhóm (vd L + R) → tab kỹ năng đầu thân.
 * N259 ②: PA vừa ghi mở lại = khối gọn ✓ (`da-ghi-ket-qua`), không form rỗng.
 * PR-45 (chủ SP 16/12): HV có ≥ 2 PA cùng Case (cùng kỹ năng) → MỘT nút kỹ năng (`gomTheoCase`, thứ tự L → R → W → S); thân Case vẫn đủ mọi PA, mỗi PA một
 * nút "Ghi kết quả". N266 (chủ SP 17/12): Kết quả PA KHÔNG gộp ghi — trái mỗi HV MỘT dòng tên (✓ khi mọi PA của HV đã lưu), không ô tick / Ghi nhanh lô.
 * Thân Case dựng lại theo Case → đổi HV / kỹ năng / HV tiếp / đóng khi còn chữ chưa lưu đi qua `boChuRoi` (hộp "Bỏ chữ?", K5 — agent bấm thử N266).
 * Chân: "còn n / N HV" · "HV tiếp ›"; Phương án thêm "Xác nhận cả n HV" mở form lô sẵn có (`XacNhanPaLo`: nội dung chung + riêng từng HV, HV lỗi giữ lại
 * + Thử lại, Hoàn tác) ngay trong thân.
 * Danh sách HV chốt lúc mở (Công việc tải lại không làm nhảy). Thay lưới `LuoiKetQuaPa` và bung "n HV ˅" của Mô tả Case.
 */
export function CaseLo({ it, loai, onDong, onDaLam, onTiep }: { it: WorkItem; loai: LoaiLo; onDong: () => void; onDaLam: () => void; onTiep?: (() => void) | null }) {
  const [dau] = useState(() => dsMoLai(it));
  const ds = dau.ds;
  const toi = useSession().session?.user?.fullName ?? null;
  const hvs = [...new Map(ds.map((x) => [x.studentId ?? -1, x])).values()];
  const cuaHv = (sid: number | null) => ds.filter((x) => (x.studentId ?? -1) === (sid ?? -1));
  const nhomHv = (sid: number | null) => gomTheoCase(cuaHv(sid));
  const nhomCua = (x: Em) => ds.filter((y) => khoaCaseLo(y) === khoaCaseLo(x));
  const [chon, setChon] = useState<string>((ds.find((x) => !dau.xong.has(x.key)) ?? ds[0])?.key ?? '');
  const [xong, setXong] = useState<ReadonlySet<string>>(dau.xong);
  useEffect(() => { nhoNhom.set(it.key, { ds, xong }); }, [xong]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* N331 (mockup v53): nhóm "Chọn PA" mở thẳng bảng mỗi HV một dòng ba lựa chọn; "‹ Từng HV" về thân Case từng HV. */
  const laChon = loai === 'xac-nhan-pa' && ds.every((x) => x.chonPa);
  const [cheDo, setCheDo] = useState<'mot' | 'lo'>(() => (laChon && new Set(ds.filter((x) => !dau.xong.has(x.key)).map((x) => x.studentId)).size > 1 ? 'lo' : 'mot'));
  /* K5: bảng nhiều HV và thân Case từng HV, đã mở thì GIỮ GẮN (ẩn) tới khi đóng panel — qua lại không mất chữ, lựa chọn, dải Hoàn tác. */
  const [daXem, setDaXem] = useState({ lo: cheDo === 'lo', mot: cheDo === 'mot' });
  const sang = (c: 'mot' | 'lo') => { setCheDo(c); setDaXem((d) => (d[c] ? d : { ...d, [c]: true })); };
  const [dangGui, setDangGui] = useState(false);
  const [bangChon, setBangChon] = useState(laChon);
  /* Đóng sau "Bỏ chữ, đóng": gỡ thân Case trước (form lồng trong thân gỡ nguồn nháp của nó), rồi mới đóng — không bị hộp "rời đi" hỏi lần hai. */
  const [dong, setDong] = useState(false);
  /* ✕ / Esc (khung ngoài hoặc thân Case): còn chữ ở BẤT KỲ thân nào đang giữ (kể cả HV đang ẩn) → hỏi tại thân đó (mở lại đúng HV) rồi mới đóng. */
  const dongPanel = () => boChuRoi(() => setDong(true), t('Bỏ chữ, đóng'));
  useEffect(() => { if (dong) onDong(); }, [dong]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* N236: dải "Đã xoá Case · Hoàn tác" giữ ở CaseLo (theo việc) — Hoàn tác thì HV đó bỏ ✓, làm tiếp được. */
  const [daXoa, setDaXoa] = useState<Readonly<Record<string, DaXoaCase>>>({});
  const em = ds.find((x) => x.key === chon) ?? ds[0];
  /* L53 (chủ SP 07/12): Case của HV đang chọn — ô Theo dõi + Khẩn ở khối đầu chung, Nhật ký cuối thân (như panel một HV). */
  const td = useTheoDoiViec('case', em?.caseId ? String(em.caseId) : null);
  const khan = useKhanViec(em && (em.khanDuoc || em.khan) ? { khoa: em.key, nhom: em.group, khan: !!em.khan, duoc: !!em.khanDuoc } : null);
  const hvXong = (sid: number | null) => cuaHv(sid).every((x) => xong.has(x.key));
  const conLai = hvs.filter((x) => !hvXong(x.studentId)).length;
  const sauHv = () => {
    const i = hvs.findIndex((x) => x.studentId === em?.studentId);
    const ke = [...hvs.slice(i + 1), ...hvs.slice(0, i)].find((x) => !hvXong(x.studentId));
    if (ke) { moNhom(cuaHv(ke.studentId)); sang('mot'); } else if (onTiep) boChuRoi(onTiep);
  };
  /* Mở một nhóm (HV / Case): PA đầu còn chờ ghi, hết thì PA đầu. */
  const moNhom = (cac: Em[]) => setChon((cac.find((x) => !xong.has(x.key)) ?? cac[0]).key);
  /* Thân Case báo đã lưu → ✓ đúng PA vừa lưu (`paId` từ form PA; không có = việc của Case, như cũ ✓ PA đang chọn), chuyển sang PA kế còn chờ của CÙNG
     Case (thân không dựng lại — khoá theo Case). PA lưu không thuộc danh sách (PA chưa tới hạn) → không ✓ gì. */
  const daLuu = (x: Em, paId?: number) => {
    const g = nhomCua(x);
    const da = paId == null ? x : g.find((y) => y.paId === paId);
    if (da) {
      setXong((s) => new Set([...s, da.key]));
      const ke = g.find((y) => y.key !== da.key && !xong.has(y.key));
      if (ke) setChon(ke.key);
    }
    baoXong(da ? [da.key] : []);
  };
  /* N259 ② (PTA 17/12): Hoàn tác lần lưu ở thẻ PA → PA đó về chờ ghi (bỏ ✓, HV vào lại "còn n"). */
  const boXongPa = (paId: number) => setXong((s) => new Set([...s].filter((k) => ds.find((y) => y.key === k)?.paId !== paId)));
  /* N272 a5: Hoàn tác Xác nhận Case → việc của Case về chờ; dòng nhóm bỏ ✓ (nếu cả nhóm đã báo xong). */
  const cv = useContext(ViecVuaLuu);
  const boXongCase = (caseId: number) => { setXong((s) => new Set([...s].filter((k) => ds.find((y) => y.key === k)?.caseId !== caseId))); cv?.bao(null); };
  /* Chỉ báo danh sách "đã làm" (✓ cả dòng nhóm) khi MỌI việc trong nhóm đã lưu — lưu một PA / vài HV thì dòng nhóm vẫn còn (agent bấm thử PR-45). */
  const baoXong = (them: string[]) => { if (ds.every((y) => xong.has(y.key) || them.includes(y.key))) onDaLam(); };
  const tenViec = laChon ? t('Chọn PA · {kn}', { kn: tenKyNangViec(ds[0]) ?? '' }) : t(TEN_VIEC[loai] as 'Mô tả Case');

  const danhSach = (
    <div className="cs-lo-ds" role="list" aria-label={t('Học viên')}>
      <p className="cs-lo-dau">{t('HV · {n}', { n: hvs.length })}</p>
      {hvs.map((h) => {
        const cac = cuaHv(h.studentId);
        const dang = cac.some((x) => x.key === em?.key) && cheDo === 'mot';
        return (
          <div key={h.key} role="listitem" className={`cs-lo-hv ${dang ? 'dang' : ''}`}>
            <button type="button" className="cs-lo-ten" aria-current={dang ? 'true' : undefined} disabled={dangGui} onClick={() => { moNhom(cac); sang('mot'); }}>
              <span className="ten-hv min-w-0">{h.studentName}</span>
              {hvXong(h.studentId) && <span className="text-ok" aria-label={t('Đã lưu')}>✓</span>}
            </button>
          </div>
        );
      })}
    </div>
  );

  const cacCase = em ? nhomHv(em.studentId) : [];
  const kEm = em ? khoaCaseLo(em) : '';
  /* Thân Case đã mở trong lần mở panel này (giữ lại, ẩn) — xem dưới. */
  const [daMo, setDaMo] = useState<readonly string[]>([]);
  useEffect(() => { if (kEm && !daMo.includes(kEm)) setDaMo((m) => (m.includes(kEm) ? m : [...m, kEm])); }, [kEm]);   // eslint-disable-line react-hooks/exhaustive-deps
  const daMoDu = kEm && !daMo.includes(kEm) ? [...daMo, kEm] : daMo;
  /* Tab: tên kỹ năng; tên việc chỉ khi khác tiêu đề panel (vd "Mini Test" trong nhóm Kết quả PA) — tiêu đề đã ghi việc (chủ SP 16/12). */
  const tenNhomViec = (g: string) => g === 'no_plan' || g === 'xac_nhan_pa' ? 'Phương án' : g === 'ghi_ket_qua_pa' ? 'Kết quả PA' : g === 'mini_test' ? 'Mini Test' : g === 'nhan_case' ? 'Nhận Case' : 'Mô tả Case';
  const bang = !dong && daXem.lo && loai === 'xac-nhan-pa' && (
    <div hidden={cheDo !== 'lo'}><HienLaiPanel.Provider value={cheDo === 'lo' ? null : () => sang('lo')}><KhungTrongCot.Provider value>
      <XacNhanPaLo it={{ ...it, con: ds.filter((x) => x.group === 'xac_nhan_pa') }} xongNgoai={xong} onGui={setDangGui} onBangChon={setBangChon} onDong={() => sang('mot')} onDaLam={() => {}} onXong={(ids, da) => {
        const ks = ds.filter((x) => ids.includes(x.paId ?? 0)).map((x) => x.key);
        setXong((s) => new Set(da ? [...s, ...ks] : [...s].filter((k) => !ks.includes(k))));
        if (da) baoXong(ks);
      }} />
    </KhungTrongCot.Provider></HienLaiPanel.Provider></div>
  );
  const than = !dong && daXem.mot && em ? (
    <>
      {cacCase.length > 1 && (
        <div className="cs-lo-tab" role="tablist" aria-label={t('Kỹ năng')} onKeyDown={phimHangTab}>
          {cacCase.map((g) => {
            const x = g[0];
            const chonG = khoaCaseLo(x) === kEm;
            const viec = [...new Set(g.map((y) => tenNhomViec(y.group)))].filter((v) => v !== TEN_VIEC[loai]);
            return (
              <button key={x.key} type="button" role="tab" aria-selected={chonG} tabIndex={chonG ? 0 : -1} className="cs-lo-tab-o"
                onClick={() => { if (!chonG) moNhom(g); }} onFocus={() => { if (!chonG) moNhom(g); }}>
                <b>{tenKyNangViec(x) ?? x.conTen}</b>{/* chủ SP 08/12: tab ghi kỹ năng (Kết quả PA không có `kn`) — không lặp tên HV */}{viec.length > 0 && <span>{viec.map((v) => t(v as 'Mô tả Case')).join(' · ')}</span>}{g.every((y) => xong.has(y.key)) && <span className="text-ok" aria-hidden> ✓</span>}
              </button>
            );
          })}
        </div>
      )}
      {daXoa[kEm] ? (
        <div className="cs-than pt-4">
          <DaiDaXoa key={kEm} chu={<>{t('Đã xoá Case')} <b>{daXoa[kEm].ten}</b>{daXoa[kEm].soPa ? ` ${t('cùng {n} PA', { n: daXoa[kEm].soPa })}` : ''}</>}
            thungRacId={daXoa[kEm].thungRacId} onHet={() => {}} phu={t('Việc của Case này cũng rời danh sách.')}
            onKhoiPhuc={() => {
              const k = kEm; const ks = nhomCua(em).map((x) => x.key);
              setDaXoa(({ [k]: _, ...con }) => con); setXong((s) => { const n = new Set(s); for (const x of ks) n.delete(x); return n; });
              for (const d of ['/my-work', '/cases', '/students']) invalidate(d); onDaLam();
            }} />
        </div>
      ) : (
      <KhungTrongCot.Provider value><TheoDoiDauViec.Provider value={{ theoDoi: null, nhatKy: td.nhatKy }}><BaoHoanTacPa.Provider value={boXongPa}><BaoHoanTacCase.Provider value={boXongCase}>
        {/* PTA 17/12 (K3, K5): thân Case đã mở giữ lại (ẩn) trong lúc panel mở — đổi HV / kỹ năng rồi quay lại vẫn còn chữ đang gõ ở mọi ô, không hỏi.
            Chỉ ✕ / Esc hỏi "Bỏ chữ?"; chữ nằm ở thân đang ẩn → `HienLaiPanel` mở lại đúng HV / kỹ năng đó rồi mới hỏi. */}
        {daMoDu.filter((k) => k === kEm || !daXoa[k]).map((k) => {
          const x = k === kEm ? em : (ds.find((y) => khoaCaseLo(y) === k && !xong.has(y.key)) ?? ds.find((y) => khoaCaseLo(y) === k));
          if (!x) return null;
          const xXong = nhomCua(x).every((y) => xong.has(y.key));
          return (
            <div key={k} hidden={k !== kEm}><HienLaiPanel.Provider value={k === kEm && cheDo === 'mot' ? null : () => { setChon(x.key); sang('mot'); }}>
              <NganCase caseId={x.caseId!} paId={x.paId ?? null} viec={xXong && viecCua(x.group) === 'ghi-ket-qua' ? 'da-ghi-ket-qua' : viecCua(x.group)} hocVien={x.studentName} lop={x.classCode}
                onClose={dongPanel} onChanged={(paId) => daLuu(x, paId)} anPhuTrach
                onDaXoa={(d) => { setDaXoa((m) => ({ ...m, [k]: d })); const ks = nhomCua(x).map((y) => y.key); setXong((s2) => new Set([...s2, ...ks])); }} />
            </HienLaiPanel.Provider></div>
          );
        })}
      </BaoHoanTacCase.Provider></BaoHoanTacPa.Provider></TheoDoiDauViec.Provider></KhungTrongCot.Provider>
      )}
    </>
  ) : null;

  const soXnLo = new Set(ds.filter((x) => !xong.has(x.key) && x.group === 'xac_nhan_pa').map((x) => x.studentId)).size;   // đếm HV (không đếm Case)
  const nutLo = loai === 'xac-nhan-pa' && cheDo === 'mot' && soXnLo > (daXem.lo ? 0 : 1)   // bảng đã mở thì luôn có đường quay lại
    ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" onClick={() => sang('lo')}>{laChon ? t('Chọn cả · {n} HV', { n: soXnLo }) : t('Xác nhận cả · {n} HV', { n: soXnLo })}</button>
    : undefined;
  const chan = {
    trai: <span className="text-[13px] text-dim">{t('còn {n} / {m} HV', { n: conLai, m: hvs.length })}</span>,
    phu: <>{cheDo === 'lo' && <button type="button" className="btn min-h-[44px] sm:min-h-[36px]" disabled={dangGui} onClick={() => sang('mot')}>{t('‹ Từng HV')}</button>}
      {cheDo === 'mot' && hvs.length > 1 && conLai > 0 && <button type="button" className="btn min-h-[44px] sm:min-h-[36px]" onClick={sauHv}>{t('HV tiếp ›')}</button>}
      {!nutLo && onTiep && conLai === 0 && <NutTiep onClick={onTiep} />}</>,
    chinh: nutLo,
  };
  const caNgang = bangChon && cheDo === 'lo';   // bảng ba lựa chọn dùng cả bề ngang, không cột HV
  const phu = [it.classCode, (it.luot ?? it.mt)?.replace(/^(?:mt:|mock)(\d+)$/i, 'MT$1'), it.sos ? `SOS ${it.sos}` : null].filter(Boolean) as string[];
  return (
    <KhungPanel hd="ngan-case" tieuDe={`${tenViec} · ${t('{n} HV', { n: hvs.length })}`} onDong={dongPanel} chan={chan}
      dau={{ dong2: phu }}>
      {/* Khối đầu chung của việc (như khối giao việc N113): người phụ trách dòng việc · hạn — mỗi HV giữ người / hạn riêng trong thân Case. */}
      <div className="kgv mt-4">
        <div className="kgv-o"><span className="kgv-nhan">{t('Phụ trách')}</span><span className="kgv-gt font-semibold">{it.owner ?? (toi ? `${toi} (${t('bạn')})` : t('Bạn'))}</span></div>
        {cheDo === 'mot' && td.o && <div className="kgv-o kgv-theo">{td.o}</div>}
        <div className="kgv-o kgv-han"><span className="kgv-nhan">{t('Hạn')}</span><span className="kgv-gt">{it.due ? <ChipHan loai={LOAI_HAN_CUA_VIEC[it.group] ?? 'viec-van-hanh'} han={it.due} /> : <span className="text-faint">—</span>}
          {cheDo === 'mot' && <KhanDongCtx.Provider value={khan}><NutKhanDong /></KhanDongCtx.Provider>}</span></div>
      </div>
      <div className={caNgang ? '' : 'cs-lo pt-4'}>
        {!caNgang && <CotDsHv rong={240}>{danhSach}</CotDsHv>}
        <div className="cs-lo-than min-w-0">{bang}<div hidden={cheDo === 'lo'}>{than}</div></div>
      </div>
    </KhungPanel>
  );
}
