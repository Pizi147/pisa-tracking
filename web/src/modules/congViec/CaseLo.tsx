import { useEffect, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { KhungPanel, KhungTrongCot } from '../../ui/KhungPanel.tsx';
import { useSession } from '../../lib/session.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { phimHangTab } from '../../ui/HangTab.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { NganCase, type DaXoaCase } from '../students/NganCase.tsx';
import { DaiDaXoa } from '../cases/TaiCho.tsx';
import { XacNhanPaLo } from './XacNhanPaLo.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { CHU_TOI_THIEU_CASE, FOLLOWUP_OUTCOMES, TRAN_CHU, kiemSoBuoiTuan, coOTickGhiNhanh, gomTheoCase, khoaCaseLo, lechNhomGhiNhanh, oTickGhiNhanh, loiGhiRieng, luuGhiNhanh, outcomeLabelFor, soBuoiTu, tickGhiNhanhDuoc, type KetQuaLo, type PaGhiNhanh } from '@shared/domain/index.ts';
import { tenKyNangViec } from '@shared/domain/index.ts';
import { ChipHan } from '../../ui/Nhan.tsx';
import { LOAI_HAN_CUA_VIEC } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { CotDsHv } from '../../ui/CotDsHv.tsx';
import { TheoDoiDauViec } from '../../ui/KhoiPtHan.tsx';
import { KhanDongCtx, NutKhanDong, useKhanViec } from '../../ui/NutKhanDong.tsx';
import { useTheoDoiViec } from './theoDoiViec.tsx';

type Em = NonNullable<WorkItem['con']>[number];
type LoaiLo = 'mo-ta' | 'xac-nhan-pa' | 'ghi-ket-qua';
const TEN_VIEC: Record<LoaiLo, string> = { 'mo-ta': 'Mô tả Case', 'xac-nhan-pa': 'Phương án', 'ghi-ket-qua': 'Kết quả PA' };
/** Phần mở sẵn của thân Case theo loại việc CỦA TỪNG HV (một dòng Phương án có cả Thêm PA lẫn Xác nhận PA). */
const viecCua = (g: string): 'xac-nhan' | 'ghi-nhan-xet' | 'xac-nhan-pa' | 'them-pa' | 'ghi-ket-qua' | undefined =>
  g === 'nhan_case' ? undefined : g === 'cause' ? 'xac-nhan' : g === 'no_plan' ? 'them-pa' : g === 'xac_nhan_pa' ? 'xac-nhan-pa' : g === 'ghi_ket_qua_pa' || g === 'mini_test' ? 'ghi-ket-qua' : 'ghi-nhan-xet';
const NHAN_XET_TOI_THIEU = 8;   // CV-M2b: nhận xét chung 8–200 (máy chủ kiểm lại từng PA)

/**
 * CV-3b (N106, mockup v30 d4 · d4b · d5c · f10): MỘT khung cho việc Case gộp nhiều HV — danh sách "HV · n" bên trái (✓ HV đã lưu trong lần mở), thân Case của HV đang chọn
 * bên phải (CÙNG `NganCase` của panel một HV, nhúng `KhungTrongCot` — mọi thao tác giữ nguyên); HV có ≥ 2 Case trong nhóm (vd L + R) → tab kỹ năng đầu thân.
 * N259: ô tick theo HV + kỹ năng, chỉ gộp cùng lớp + cùng kỹ năng; PA vừa ghi mở lại = khối gọn ✓ (`da-ghi-ket-qua`), không form rỗng.
 * PR-45 (chủ SP 16/12): HV có ≥ 2 PA cùng Case (cùng kỹ năng) → MỘT mục (`gomTheoCase`): một tab, một dòng, một ô tick; thân Case vẫn đủ mọi PA, mỗi PA một
 * nút "Ghi kết quả"; Ghi nhanh ghi vào mọi PA ghi nhanh được của kỹ năng đó (máy chủ `ghiKetQuaLo` mỗi PA một savepoint, cùng lớp + kỹ năng).
 * Chân: "còn n / N HV" · "HV tiếp ›" · thao tác cả nhóm theo việc:
 *  · Phương án — "Xác nhận cả n HV" mở form lô sẵn có (`XacNhanPaLo`: nội dung chung + riêng từng HV, HV lỗi giữ lại + Thử lại, Hoàn tác) ngay trong thân.
 *  · Kết quả PA — tick HV ghi nhanh được (máy chủ `ghiNhanh`, gồm PA Tutor — góp ý GV 03/12 B) → "Ghi nhanh HV đã chọn": MỘT Tiến triển + MỘT nhận xét chung
 *    (+ PA Tutor: Số buổi đã học + Nội dung chung, một dòng Tutor tên trống) chép vào từng PA, MỘT lời gọi cả lô (`POST /interventions/ket-qua-lo`, Giữ nguyên);
 *    HV lỗi giữ tick + lý do, chỉ thử lại phần lỗi (f10). HV không tick được ghi "ghi riêng" — sửa riêng ở thân Case.
 * Danh sách HV chốt lúc mở (Công việc tải lại không làm nhảy). Thay lưới `LuoiKetQuaPa` và bung "n HV ˅" của Mô tả Case.
 */
export function CaseLo({ it, loai, onDong, onDaLam, onTiep }: { it: WorkItem; loai: LoaiLo; onDong: () => void; onDaLam: () => void; onTiep?: (() => void) | null }) {
  const [ds] = useState<Em[]>(() => it.con ?? []);
  const toi = useSession().session?.user?.fullName ?? null;
  const hvs = [...new Map(ds.map((x) => [x.studentId ?? -1, x])).values()];
  const cuaHv = (sid: number | null) => ds.filter((x) => (x.studentId ?? -1) === (sid ?? -1));
  const nhomHv = (sid: number | null) => gomTheoCase(cuaHv(sid));
  const nhomCua = (x: Em) => ds.filter((y) => khoaCaseLo(y) === khoaCaseLo(x));
  const [chon, setChon] = useState<string>(ds[0]?.key ?? '');
  const [xong, setXong] = useState<ReadonlySet<string>>(new Set());
  const [cheDo, setCheDo] = useState<'mot' | 'lo'>('mot');
  const [tick, setTick] = useState<ReadonlySet<string>>(new Set());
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
    if (ke) { moNhom(cuaHv(ke.studentId)); setCheDo('mot'); } else if (onTiep) onTiep();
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
  /* Chỉ báo danh sách "đã làm" (✓ cả dòng nhóm) khi MỌI việc trong nhóm đã lưu — lưu một PA / vài HV thì dòng nhóm vẫn còn (agent bấm thử PR-45). */
  const baoXong = (them: string[]) => { if (ds.every((y) => xong.has(y.key) || them.includes(y.key))) onDaLam(); };
  const tenViec = t(TEN_VIEC[loai] as 'Mô tả Case');
  const coTick = loai === 'ghi-ket-qua';
  /* N259 (chủ SP 16/12): ô tick theo HV + kỹ năng (PR-45: một ô cho cả Case, `tick` giữ `khoaCaseLo`); chỉ gộp cùng lớp + cùng kỹ năng — mục tick đầu quyết
     nhóm, mục khác nhóm ô mờ + lý do. N236: cột ô tick chỉ khi gộp còn làm được (có nhóm ≥ 2 HV ghi nhanh được, chưa lưu). */
  const tickDuoc = (g: Em[]) => coTick && g.some((x) => oTickGhiNhanh(x, ds, xong));
  const cotTick = coTick && coOTickGhiNhanh(ds, xong);
  const tickHopLe = ds.filter((x) => tick.has(khoaCaseLo(x)) && tickGhiNhanhDuoc(x, xong));
  const mau = tickHopLe[0] ?? null;
  const lechCua = (g: Em[]) => tick.has(khoaCaseLo(g[0])) ? null : lechNhomGhiNhanh(g[0], mau);
  const oTick = (g: Em[], nhan: string, nho = false) => {
    const k = khoaCaseLo(g[0]);
    const lech = lechCua(g);
    return <>
      <label className={`relative z-[1] -m-[14px] shrink-0 p-[14px] ${lech ? 'cursor-not-allowed' : 'cursor-pointer'}`}><input type="checkbox" className={`m-0 block accent-[color:var(--accent)] ${nho ? 'h-[15px] w-[15px]' : 'h-[18px] w-[18px]'}`}
        aria-label={nhan} checked={tick.has(k)} disabled={!!lech} aria-describedby={lech ? `lech-${k}` : undefined}
        onChange={(e) => setTick((s) => { const n = new Set(s); if (e.target.checked) n.add(k); else n.delete(k); return n; })} /></label>
      {lech && <span id={`lech-${k}`} className="sr-only">{lech}</span>}
    </>;
  };

  const danhSach = (
    <div className="cs-lo-ds" role="list" aria-label={t('Học viên')}>
      <p className="cs-lo-dau">{t('HV · {n}', { n: hvs.length })}</p>
      {hvs.map((h) => {
        const cac = cuaHv(h.studentId);
        const nhom = nhomHv(h.studentId);
        const dang = cac.some((x) => x.key === em?.key) && cheDo === 'mot';
        const daXong = hvXong(h.studentId);
        const tk = nhom.filter(tickDuoc);
        /* N259: HV một kỹ năng tick được → ô ngay dòng HV; HV ≥ 2 kỹ năng (L + R…) → mỗi kỹ năng MỘT dòng con có ô riêng (bấm tên kỹ năng = mở tab đó). */
        const motO = tk.length === 1 && nhom.length === 1;
        const lech1 = motO ? lechCua(tk[0]) : null;
        /* Chủ SP 16/12 (duyệt PR-38c): hai cấp rõ — tên HV = đầu nhóm (đậm, nền nhóm); kỹ năng = dòng con (nhỏ, nhạt, thụt theo đường dọc, ô tick nhỏ). */
        const coCon = cotTick && !motO && nhom.length > 1;
        return (
          <div key={h.key} role="listitem" className={coCon ? 'cs-lo-nhom' : undefined}>
            <div className={`cs-lo-hv ${dang && !coCon ? 'dang' : ''}`}>
              {/* Ô cố định bề rộng: HV không còn ô vẫn giữ chỗ — tên thẳng hàng. */}
              {cotTick && <span className="flex w-[18px] shrink-0 justify-center">{motO && oTick(tk[0], t('Chọn {ten} để ghi nhanh', { ten: h.studentName }))}</span>}
              <button type="button" className="cs-lo-ten" aria-current={dang ? 'true' : undefined} onClick={() => { moNhom(cac); setCheDo('mot'); }}>
                <span className="ten-hv min-w-0">{h.studentName}</span>
                {daXong ? <span className="text-ok" aria-label={t('Đã lưu')}>✓</span>
                  : lech1 ? <span aria-hidden className="shrink-0 text-xs text-faint">{lech1}</span>
                  : cotTick && !tk.length && !coCon && <span className="shrink-0 text-xs text-faint">{t('ghi riêng')}</span>}
              </button>
            </div>
            {coCon && <div className="cs-lo-con-ds">{nhom.map((g) => {
              const x = g[0];
              const duoc = tickDuoc(g);
              const lech = duoc ? lechCua(g) : null;
              const dangG = cheDo === 'mot' && g.some((y) => y.key === em?.key);
              return (
                <div key={x.key} className={`cs-lo-con ${dangG ? 'dang' : ''} ${lech ? 'cs-lo-lech' : ''}`}>
                  <span className="flex w-[15px] shrink-0 justify-center">{duoc && oTick(g, t('Chọn {ten} · {kn} để ghi nhanh', { ten: h.studentName, kn: tenKyNangViec(x) ?? x.conTen }), true)}</span>
                  <button type="button" className="cs-lo-ten" aria-current={dangG ? 'true' : undefined} onClick={() => { moNhom(g); setCheDo('mot'); }}>
                    <span className="min-w-0">{tenKyNangViec(x) ?? x.conTen}</span>
                    {g.every((y) => xong.has(y.key)) ? <span className="text-ok" aria-label={t('Đã lưu')}>✓</span>
                      : lech ? <span aria-hidden className="shrink-0 text-xs text-faint">{lech}</span>
                      : !duoc && <span className="shrink-0 text-xs text-faint">{t('ghi riêng')}</span>}
                  </button>
                </div>
              );
            })}</div>}
          </div>
        );
      })}
    </div>
  );

  const cacCase = em ? nhomHv(em.studentId) : [];
  const kEm = em ? khoaCaseLo(em) : '';
  const emXong = !!em && nhomCua(em).every((x) => xong.has(x.key));
  /* Tab: tên kỹ năng; tên việc chỉ khi khác tiêu đề panel (vd "Mini Test" trong nhóm Kết quả PA) — tiêu đề đã ghi việc (chủ SP 16/12). */
  const tenNhomViec = (g: string) => g === 'no_plan' || g === 'xac_nhan_pa' ? 'Phương án' : g === 'ghi_ket_qua_pa' ? 'Kết quả PA' : g === 'mini_test' ? 'Mini Test' : g === 'nhan_case' ? 'Nhận Case' : 'Mô tả Case';
  const than = cheDo === 'lo' && loai === 'xac-nhan-pa' ? (
    <KhungTrongCot.Provider value>
      <XacNhanPaLo it={{ ...it, con: ds.filter((x) => !xong.has(x.key) && x.group === 'xac_nhan_pa' && !x.chonPa) }} onDong={() => setCheDo('mot')} onDaLam={() => { onDaLam(); }} />
    </KhungTrongCot.Provider>
  ) : cheDo === 'lo' && loai === 'ghi-ket-qua' ? (
    <GhiNhanh ds={tickHopLe} onThoi={() => setCheDo('mot')}
      onDaLuu={(ok) => {
        setXong((s) => new Set([...s, ...ok]));
        /* Bỏ tick mục đã lưu hết PA ghi nhanh được; mục còn PA lỗi giữ tick (thử lại chỉ phần lỗi). */
        const daOk = new Set(ok);
        setTick((s) => new Set([...s].filter((k) => tickHopLe.some((x) => khoaCaseLo(x) === k && !daOk.has(x.key)))));
        baoXong(ok);
      }} />
  ) : em ? (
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
      <KhungTrongCot.Provider value><TheoDoiDauViec.Provider value={{ theoDoi: null, nhatKy: td.nhatKy }}>
        <NganCase key={kEm} caseId={em.caseId!} paId={em.paId ?? null} viec={emXong && viecCua(em.group) === 'ghi-ket-qua' ? 'da-ghi-ket-qua' : viecCua(em.group)} hocVien={em.studentName} lop={em.classCode}
          onClose={onDong} onChanged={(paId) => daLuu(em, paId)} anPhuTrach
          onDaXoa={(x) => { setDaXoa((m) => ({ ...m, [kEm]: x })); const ks = nhomCua(em).map((y) => y.key); setXong((s) => new Set([...s, ...ks])); }} />
      </TheoDoiDauViec.Provider></KhungTrongCot.Provider>
      )}
    </>
  ) : null;

  const soTick = cotTick ? new Set(tickHopLe.map(khoaCaseLo)).size : 0;
  const soXnLo = new Set(ds.filter((x) => !xong.has(x.key) && x.group === 'xac_nhan_pa' && !x.chonPa).map((x) => x.studentId)).size;   // đếm HV (không đếm Case); HV "Chọn PA" làm ở thân Case từng HV
  const nutLo = loai === 'xac-nhan-pa' && cheDo === 'mot' && soXnLo > 1
    ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" onClick={() => setCheDo('lo')}>{t('Xác nhận cả · {n} HV', { n: soXnLo })}</button>
    : loai === 'ghi-ket-qua' && cheDo === 'mot' && soTick > 0
      ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" onClick={() => setCheDo('lo')}>{t('Ghi nhanh HV đã chọn · {n}', { n: soTick })}</button>
      : undefined;
  const chan = {
    huy: null,
    trai: <span className="text-[13px] text-dim">{t('còn {n} / {m} HV', { n: conLai, m: hvs.length })}</span>,
    phu: <>{cheDo === 'lo' && <button type="button" className="btn min-h-[44px] sm:min-h-[36px]" onClick={() => setCheDo('mot')}>{t('‹ Từng HV')}</button>}
      {cheDo === 'mot' && hvs.length > 1 && <button type="button" className="btn min-h-[44px] sm:min-h-[36px]" onClick={sauHv}>{t('HV tiếp ›')}</button>}
      {!nutLo && onTiep && conLai === 0 && <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" onClick={onTiep}>{t('Việc tiếp ›')}</button>}</>,
    chinh: nutLo,
  };
  const phu = [it.classCode, it.luot ? it.luot.replace(/^mt:(\d+)$/i, 'MT$1') : null, it.sos ? `SOS ${it.sos}` : null].filter(Boolean) as string[];
  return (
    <KhungPanel hd="ngan-case" tieuDe={`${tenViec} · ${t('{n} HV', { n: hvs.length })}`} onDong={onDong} chan={chan}
      dau={{ dong2: phu }}>
      {/* Khối đầu chung của việc (như khối giao việc N113): người phụ trách dòng việc · hạn — mỗi HV giữ người / hạn riêng trong thân Case. */}
      <div className="kgv mt-4">
        <div className="kgv-o"><span className="kgv-nhan">{t('Phụ trách')}</span><span className="kgv-gt font-semibold">{it.owner ?? (toi ? `${toi} (${t('bạn')})` : t('Bạn'))}</span></div>
        {cheDo === 'mot' && td.o && <div className="kgv-o kgv-theo">{td.o}</div>}
        <div className="kgv-o kgv-han"><span className="kgv-nhan">{t('Hạn')}</span><span className="kgv-gt">{it.due ? <ChipHan loai={LOAI_HAN_CUA_VIEC[it.group] ?? 'viec-van-hanh'} han={it.due} /> : <span className="text-faint">—</span>}
          {cheDo === 'mot' && <KhanDongCtx.Provider value={khan}><NutKhanDong /></KhanDongCtx.Provider>}</span></div>
      </div>
      <div className="cs-lo pt-4">
        <CotDsHv rong={240}>{danhSach}</CotDsHv>
        <div className="cs-lo-than min-w-0">{than}</div>
      </div>
    </KhungPanel>
  );
}

/**
 * Ghi nhanh (N106 + PTA chốt, CV-M2b): MỘT Tiến triển + MỘT nhận xét chung cho các HV đã tick — MỘT lời gọi cả lô; HV lỗi giữ lại + lý do (f10).
 * Góp ý GV 03/12 B: lô có PA Tutor → thêm Số buổi đã học (chung) + Nội dung (≥ 8, dòng Tutor tên trống); HV có nháp khác → "ghi riêng", không gửi.
 */
function GhiNhanh({ ds, onThoi, onDaLuu }: { ds: Em[]; onThoi: () => void; onDaLuu: (keys: string[]) => void }) {
  const { homNay } = useNgayNghiepVu();
  const [outcome, setOutcome] = useState('');
  const [note, setNote] = useState('');
  const [soBuoi, setSoBuoi] = useState('');
  const [noiDung, setNoiDung] = useState('');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [daBam, setDaBam] = useState(false);
  /* Một câu đọc PA của nhóm (kỳ, loại, người dạy, nháp, "b") ngay khi mở — biết lô có PA Tutor; dùng lại lúc lưu. */
  const [pas, setPas] = useState<PaGhiNhanh[] | null>(null);
  const [loiDoc, setLoiDoc] = useState<string | null>(null);
  useEffect(() => {
    let huy = false;
    api.get<{ ds: PaGhiNhanh[] }>(`/interventions/luoi-ket-qua?ids=${ds.map((x) => x.paId).join(',')}`)
      .then((r) => { if (!huy) setPas(r.ds); }).catch((e: any) => { if (!huy) setLoiDoc(e?.message ?? t('Không tải được')); });
    return () => { huy = true; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const lf = useLoiForm();
  const n = note.trim().length;
  const coTutor = !!pas?.some((p) => p.kind === 'tutor');
  const a = soBuoiTu(soBuoi);
  const nd = noiDung.trim().length;
  const thieu = !outcome ? t('Chọn Tiến triển')
    : coTutor && kiemSoBuoiTuan(soBuoi) ? `${t('Số buổi đã học')}: ${kiemSoBuoiTuan(soBuoi)}`
    : coTutor && a ? (nd < CHU_TOI_THIEU_CASE ? t('Nội dung cần ít nhất {n} ký tự', { n: CHU_TOI_THIEU_CASE }) : nd > TRAN_CHU.noiDungPa ? `${t('Nội dung')}: ${t('Tối đa {toiDa} ký tự (đang có {n})', { toiDa: TRAN_CHU.noiDungPa, n: nd })}` : null)
    : null;
  const thieu2 = thieu ?? (n < NHAN_XET_TOI_THIEU ? t('Nhận xét cần ít nhất {n} ký tự', { n: NHAN_XET_TOI_THIEU })
    : n > TRAN_CHU.ketQuaPa ? t('Tối đa {toiDa} ký tự (đang có {n})', { toiDa: TRAN_CHU.ketQuaPa, n }) : null);
  const paCua = new Map((pas ?? []).map((p) => [p.id, p]));
  const rieng = (x: Em) => { const p = x.paId ? paCua.get(x.paId) : undefined; return p ? loiGhiRieng(p, soBuoi) : null; };
  /* PR-45: đếm + chip theo HV + kỹ năng — HV 2 PA cùng kỹ năng là MỘT chip, MỘT HV. */
  const soHv = (xs: Em[]) => new Set(xs.map((x) => x.studentId ?? -1)).size;
  const hvLoi = soHv(ds.filter((x) => loi[x.key]));
  const gui = async () => {
    setDaBam(true); lf.bam();
    if (thieu2 || !ds.length || !pas) return;
    setBusy(true);
    let ok: string[] = [];
    let loiMoi: Record<string, string> = {};
    try {
      ({ ok, loi: loiMoi } = await luuGhiNhanh(ds, pas, { outcome, note, homNay, soBuoi, noiDung }, (items) => api.post<KetQuaLo>('/interventions/ket-qua-lo', { ds: items }),
        t('PA này đã đổi — mở thân Case để ghi'), t('Không lưu được')));
    } catch (e: any) { for (const x of ds) loiMoi[x.key] = e?.message ?? t('Không lưu được'); }
    setBusy(false); setLoi(loiMoi);
    if (ok.length) { for (const d of ['/my-work', '/cases', '/students', '/tong-quan', '/followups']) invalidate(d); onDaLuu(ok); }
    if (!Object.keys(loiMoi).length) onThoi();
  };
  const nhan = (chu: string) => <span className="mb-1.5 block text-[13px] font-semibold text-slate-300">{chu}<span aria-hidden className="text-bad"> *</span></span>;
  return (
    <section className="flex flex-col gap-3" aria-label={t('Ghi nhanh')}>
      <p className="m-0 text-[13px] text-dim">{t('Ghi cùng một Tiến triển và nhận xét cho {n} HV — sửa riêng sau ở thân Case.', { n: soHv(ds) })}</p>
      <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
        {gomTheoCase(ds).map((g) => { const x = g[0]; const l = g.map((y) => loi[y.key] ?? (soBuoi ? rieng(y) : null)).find(Boolean) ?? null; return <li key={x.key} className={`rounded-md border px-2 py-0.5 text-[13px] ${l ? 'border-[color:var(--cs-bad)]' : ''}`} style={l ? undefined : { borderColor: 'var(--line)' }}>
          {x.studentName}{tenKyNangViec(x, true) ? ` · ${tenKyNangViec(x, true)}` : ''}{l && <span className="block text-xs text-bad">⚠ {l}</span>}</li>; })}
      </ul>
      {loiDoc && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loiDoc}</p>}
      <div>
        <span id="gn-tt">{nhan(t('Tiến triển'))}</span>
        <div className="hop-chon" role="group" aria-labelledby="gn-tt">
          {FOLLOWUP_OUTCOMES.map((x) => <button key={x} type="button" className="hop-chon-o" aria-pressed={outcome === x} onClick={() => setOutcome(x)}>{dich(outcomeLabelFor(x))}</button>)}
        </div>
      </div>
      {coTutor && (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col">
            {nhan(t('Số buổi đã học'))}
            <input className="field w-24 text-center tabular-nums" inputMode="numeric" value={soBuoi} onChange={(e) => setSoBuoi(e.target.value)} />
          </label>
          {a ? (
            <label className="flex flex-col gap-1.5">
              <span className="flex items-baseline justify-between text-[13px] font-semibold text-slate-300"><span>{t('Nội dung')}<span aria-hidden className="text-bad"> *</span></span>
                <span className="font-normal tabular-nums text-faint">{nd} / {TRAN_CHU.noiDungPa}</span></span>
              <textarea className="field w-full" rows={2} value={noiDung} onChange={(e) => setNoiDung(e.target.value)} placeholder={t('Ví dụ: luyện Section 2 nghe số, tên riêng')} />
            </label>
          ) : null}
        </div>
      )}
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold text-slate-300">{t('Nhận xét chung')}<span aria-hidden className="text-bad"> *</span></span>
        <textarea className="field w-full" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Ví dụ: HV học được gì, còn yếu gì')} />
      </label>
      {daBam && thieu2 && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {thieu2}</p>}
      <span className="flex justify-end gap-2">
        <button type="button" className="btn min-h-[44px] sm:min-h-[36px]" disabled={busy} onClick={onThoi}>{t('Huỷ')}</button>
        <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" disabled={busy || !ds.length || !pas} onClick={() => void gui()}>
          {busy ? t('Đang lưu…') : hvLoi ? t('Thử lại · {n} HV', { n: hvLoi }) : t('Lưu · {n} HV', { n: soHv(ds) })}</button>
      </span>
    </section>
  );
}
