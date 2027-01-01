/**
 * DẢI NĂM Ô ĐIỂM LỚN của hồ sơ Mock (PR-HSM, §7.6, YC-13.7, YC-13.8, K4-30, K4-31).
 *
 * Nằm ở: Test › một lượt MT (`/mock-test/:id` — mở từ Lịch Test, hồ sơ HV › bảng Mock Test, tên em ở lưới chấm) → ngay dưới
 * đầu trang. Tầng 1 của màn: 4 điểm kỹ năng + Overall.
 *
 * L · R · W · S · Overall cùng cỡ: nhãn 12 px · số 28 px / 700 · MỘT dòng phụ 12 px (câu dài vào tooltip). Ô mở được hộp
 * (`suaDuoc` — từ `cell.canEdit` / `daChot.goDuoc` của máy chủ, web không tự suy quyền) là nút; bấm → hộp nhập điểm (OV-4b,
 * `HopNhapDiem`) neo ngay ô. R1-LUU-TIEP: "Lưu · bài tiếp ›" = ô còn thiếu kế của CHÍNH lượt; hết → "Lưu · em tiếp ›" (danh sách nguồn,
 * `emTiep`) hoặc trạng thái hết + "‹ Về {nguồn}" / Đóng. W: dòng phụ là HAI nút W1 · W2 — hai hộp riêng, mỗi task lưu riêng (K4-31).
 */
import { useRef, type ReactNode } from 'react';
import { O_TRONG, CHU_O_THIEU, ENTRY_SKILLS, chuDoiVang, conThieuFt, ngay, overallTam, skillShort, soKyVong, tuanLich } from '@shared/domain/index.ts';
import { OverallTam } from '../../ui/ODiem.tsx';
import { DauKetQua, lopKq } from '../../ui/BieuTuong.tsx';
import { fmtBand, skillLabel } from '../../lib/format.ts';
import { KetQuaDot } from '../../ui/KetQuaDot.tsx';
import { Han } from '../../ui/Han.tsx';
import { moDuoc, suaDuoc, type Cell, type SaveOpts, type SavePatch } from './ScoreEntry.tsx';
import { HopNhapDiem, nguCanhTaskKia, type KetThucHop, type NguCanhHop } from './HopNhapDiem.tsx';
import { usePhienCham } from '../cham/phienCham.ts';
import { t } from '@shared/i18n/index.ts';

export type KyNangLon = 'listening' | 'reading' | 'writing' | 'speaking';
export const KY_NANG_LON: KyNangLon[] = ['listening', 'reading', 'writing', 'speaking'];
const NHAN: Record<KyNangLon, string> = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };
export const CONG_THUC_W = t('Band Writing = (Task 1 + Task 2 × 2) / 3, khi đủ hai task.');

/** Dòng lịch của một kỹ năng đánh giá (phần `attemptDetail.skillSchedule` mà dải cần). */
export type LichKn = {
  skill: string; required: boolean; weekStart: string | null; sitStatus: string; progress: string; huyQuaHan?: boolean;
  deadline: string | null; absenceMoveCount: number; doiTu: string | null;
  pendingMove: { decideBy: string; toWeek: string | null; moveNo: number } | null;
};

const coDiem = (c: Cell | undefined) => !!c && (c.band !== null || c.rawScore !== null);

/**
 * DÒNG PHỤ của ô chưa có điểm (K4-30) — một câu, theo thứ tự việc cần biết trước. `[chữ, màu, câu đầy đủ]`.
 * Hạn nhập / quá hạn đi qua `<Han>` để cùng một câu ở mọi màn.
 */
function trangThaiO(l: LichKn | undefined, c: Cell | undefined, lichSu: boolean, homNay: string): { chu: React.ReactNode; mau?: string; title?: string } {
  if (!l || !l.required) return { chu: t('Ngoài phạm vi') };
  if (l.sitStatus === 'cancelled' || l.progress === 'cancelled') return { chu: l.huyQuaHan ? t('chưa chấm') : t('Đã huỷ') };
  if (l.pendingMove) {
    const cau = t('chờ Head duyệt dời lần {moveNo} · hạn {ngay}', { moveNo: l.pendingMove.moveNo, ngay: ngay(l.pendingMove.decideBy, homNay) });
    return { chu: cau, mau: 'text-muted', title: t('Đề nghị dời sang {x} — Head trả lời trước {ngay}, quá hạn thì huỷ kỹ năng.', { x: l.pendingMove.toWeek ?? t('tuần kế tiếp'), ngay: ngay(l.pendingMove.decideBy, homNay) }) };
  }
  if (l.sitStatus === 'absent') return { chu: t('vắng · chưa dời'), title: t('Đã xác nhận vắng — HV có làm bài thì nhập điểm, hệ thống hỏi rồi đổi thành đã làm bài.') };
  if (lichSu) return { chu: t('Nhập bù, không tính hạn') };
  if (l.doiTu && l.absenceMoveCount > 0) {
    return { chu: chuDoiVang(l.doiTu, homNay), title: t('Dời từ {doiTu} sang {tuan} (vắng lần {x}).', { doiTu: l.doiTu, tuan: tuanLich(l.weekStart, homNay), x: l.absenceMoveCount }) };
  }
  if (c?.noShow) return { chu: c.noShow.text };
  if (!l.weekStart) return { chu: t('Chưa xếp tuần') };
  if (l.progress === 'upcoming') return { chu: t('Làm bài {tuan}', { tuan: tuanLich(l.weekStart, homNay) }) };
  if (l.deadline) return { chu: <Han loai="nhap-diem" han={l.deadline} /> };
  return { chu: t('Chưa có điểm') };
}

type DaiProps = {
  cells: Cell[]; lich: LichKn[]; result: any; lichSu: boolean; homNay: string;
  /** PR-MT0: thay dòng kết luận dưới Overall (MT0 không có kỳ vọng — `MT0 ✓` / chip SOS). */
  ketLuanOverall?: ReactNode;
  /** Bài nhập đang mở hộp (lifted — nút chính "Nhập điểm" của bảng dưới cũng mở đúng bài). */
  mo: string | null; onMo: (k: string | null) => void;
  save: (skill: string, patch: SavePatch, opts?: SaveOpts) => Promise<boolean | 'trung'>;
  /** Đầu hộp: em · lớp · lượt; kỳ vọng; MT0. */
  nguCanh: Omit<NguCanhHop, 'bandTaskKia' | 'diemLucMoKia'>;
  /** R1-LUU-TIEP: trang mở từ một danh sách (lưới) → hết bài của lượt thì "Lưu · em tiếp ›" sang em kế, mở đúng kỹ năng. */
  emTiep?: ((kyNang: string) => void) | null;
  /** Không có danh sách nguồn: nút của trạng thái hết ("‹ Về {nguồn}"); null → Đóng. */
  ve?: KetThucHop['nut'];
};

export function DaiODiemLon(props: DaiProps) {
  const { o, overall, hop } = useODiem(props);
  return (
    <div className="space-y-2">
      {/* N534: mỗi ô rộng theo chữ của nó rồi chia đều phần thừa, hẹp quá thì xuống hàng. Lưới 5 cột bằng nhau bắt cả dải rộng 5 × ô dài nhất, đẩy bảng Lịch MT tràn panel 720. */}
      <div className="flex flex-wrap gap-2 [&>*]:!min-w-min [&>*]:flex-[1_1_110px]">
        {KY_NANG_LON.map((k) => o(k))}
        {overall}
      </div>
      {hop}
    </div>
  );
}

/** N98: W / S mới gõ 1–3 tiêu chí, chưa có band = nháp → số tiêu chí đã có (viền vàng nét đứt, "3/4" như ô ở lưới). */
const soNhap = (c: Cell | undefined): number => (c && c.band === null ? c.criteria.filter((v) => v !== null).length : 0);

/**
 * Ô điểm một kỹ năng + hộp nhập điểm của MỘT lượt — dải ô lớn (`DaiODiemLon`) và bảng kết quả hồ sơ lượt (HSL-FT, `gon`: ô trong dòng,
 * không nhãn kỹ năng, số 20 px, dòng phụ ngoài ô) dùng chung: cùng luật bấm (`suaDuoc`), viền vàng thiếu nhận xét, phiên "Lưu · bài tiếp ›".
 */
export function useODiem({ cells, lich, result, lichSu, homNay, mo, onMo: onMoCha, save, ketLuanOverall, nguCanh, emTiep = null, ve = null }: DaiProps) {
  /* Một lượt: khoá hàng cố định 0; còn thiếu = `conThieuFt` của ô; kỹ năng của người xem theo thứ tự cột. */
  const phien = usePhienCham();
  const mot = () => [0];
  const kyNangToi = ENTRY_SKILLS.filter((k) => cells.some((c) => c.skill === k && c.canEdit));
  const conThieu = (v: { kyNang: string }) => { const c = cells.find((x) => x.skill === v.kyNang); return !!c && conThieuFt(c); };
  const onMo = (k: string | null) => { if (k) phien.mo(mot); else phien.dong(); onMoCha(k); };
  const keMo = mo && !phien.het ? phien.ke({ khoa: 0, kyNang: mo }, conThieu, kyNangToi, mot) : null;
  const tiep = (daLuu: boolean) => {
    if (!mo) return;
    const k = phien.tiep({ khoa: 0, kyNang: mo }, daLuu, conThieu, kyNangToi, mot);
    if (k) onMoCha(k.kyNang);
    else if (emTiep) emTiep(mo);
  };
  const oCua = (k: string) => cells.find((c) => c.skill === k);
  const baiCua = (k: KyNangLon) => (k === 'writing' ? [oCua('writing1'), oCua('writing2')] : [oCua(k)]).filter((c): c is Cell => !!c);
  /* Nút neo của từng bài nhập — hộp mở ngay dưới ô (L/R/S: cả ô; W1/W2: nút nhỏ ở dòng phụ). */
  const neo = useRef<Record<string, HTMLElement | null>>({});

  const ketLuan = result.evaluable ? result.sosLevel === 0 : null;

  /**
   * GD-11c (chủ SP 15/11: "Để W1 W2 thành 2 ô cạnh nhau, hoặc 1 cái trên 1 cái dưới đi, đừng để mỗi W phải bấm chữ"): Writing = HAI ô điểm thật,
   * nhãn W1 / W2, cùng dáng ô L / R — bấm ô nào mở đúng task đó; có điểm thì số task + ✓ / ✗ so kỳ vọng; không nhập được thì ô chỉ đọc.
   */
  const oTask = (c: Cell, gon: boolean) => {
    const nhan = c.skill === 'writing1' ? 'W1' : 'W2';
    const kqT = c.band !== null ? soKyVong(c.band, result.expectation) : null;
    const dangMo = mo === c.skill;
    const nhapT = soNhap(c), chuT = nhapT ? `${nhapT}/4` : c.band === null ? O_TRONG : fmtBand(c.band);
    const thieuT = nhapT ? t('Nháp: {n}/4 tiêu chí', { n: nhapT }) : c.thieuNhanXet ? `${nhan} ${CHU_O_THIEU[c.thieuNhanXet]}` : null;
    const noi = (
      <span className="flex items-center gap-1.5">
        <span className="text-xs font-semibold text-slate-400">{nhan}</span>
        {kqT && <DauKetQua kq={kqT} />}
        <span className={`${gon ? 'text-xl' : 'text-[20px]'} font-bold leading-none tabular-nums ${c.band === null ? 'text-slate-600' : lopKq(kqT) || 'text-slate-100'}`}>
          {chuT}
        </span>
      </span>
    );
    const lop = `flex min-w-0 flex-col justify-center rounded-lg border ${nhapT ? 'border-dashed ' : ''}px-2.5 py-1.5 text-left max-sm:min-h-[44px] ${dangMo ? 'border-[color:var(--accent-strong)] bg-white/[0.04]' : ''}`;
    const vien = dangMo ? undefined : { borderColor: thieuT ? 'rgb(var(--soon-rgb))' : 'var(--line)' };
    const nhapBoiT = c.enteredByName ? t('{skillLabel}: nhập bởi {enteredByName}', { skillLabel: skillLabel(c.skill), enteredByName: c.enteredByName }) : '';
    /* N120: ô chỉ xem có điểm / nhận xét cũng mở CÙNG hộp (chế độ chỉ xem). */
    return moDuoc(c) ? (
      <button key={c.skill} type="button" aria-expanded={dangMo} aria-haspopup="dialog" ref={(el) => { neo.current[c.skill] = el; }}
        aria-label={`${skillLabel(c.skill)} ${chuT}`} aria-description={thieuT ?? undefined}
        title={[thieuT, nhapBoiT, suaDuoc(c) ? t('Bấm để nhập / sửa điểm tại chỗ.') : t('Chỉ xem')].filter(Boolean).join('\n')}
        className={`${lop} bam focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-strong)]`} style={vien}
        onClick={() => onMo(dangMo ? null : c.skill)}>{noi}</button>
    ) : <div key={c.skill} className={lop} style={vien} title={[thieuT, nhapBoiT].filter(Boolean).join('\n') || undefined}>{noi}</div>;
  };

  const oKyNang = (k: KyNangLon, gon = false) => {
    const bai = baiCua(k);
    if (k === 'writing' && bai.length) {
      const bandW: number | null = result.bands?.writing ?? null;
      const vW = result.verdicts?.find((x: any) => x.skill === 'writing');
      const kqW = bandW !== null && vW && vW.passed !== null ? soKyVong(bandW, result.expectation) ?? (vW.passed ? 'bang' : 'duoi') : null;
      /* Hai ô cạnh nhau; chỗ hẹp (375 thẻ) không vừa thì tự xuống dòng — trên / dưới. Band Writing chung = dòng phụ dưới hai ô. */
      const hai = <div className="flex flex-wrap gap-1.5 max-md:justify-end">{bai.map((c) => oTask(c, gon))}</div>;
      const chungW = bandW !== null && (
        <span className={`mt-1 flex items-center gap-1 text-xs ${gon ? 'max-md:justify-end' : ''} text-slate-400`} title={CONG_THUC_W}>
          Writing {kqW && <DauKetQua kq={kqW} />}<b className={`tabular-nums ${lopKq(kqW) || 'text-slate-200'}`}>{fmtBand(bandW)}</b>
        </span>
      );
      return gon ? <div key={k} className="min-w-0">{hai}{chungW}</div> : (
        <div key={k} className="flex min-w-0 flex-col rounded-lg border px-3 py-2.5" style={{ borderColor: 'var(--line)' }}>
          <span className="mb-1.5 block text-xs font-medium text-slate-400">{NHAN[k]}</span>
          {hai}{chungW}
        </div>
      );
    }
    const band: number | null = result.bands?.[k] ?? null;
    const v = result.verdicts?.find((x: any) => x.skill === k);
    const l = lich.find((x) => x.skill === k);
    const laW = k === 'writing';
    const sua = !laW && bai.some(suaDuoc);
    const moO = !laW && bai.some(moDuoc);   // N120: ô chỉ xem cũng bấm mở hộp
    let phu: { chu: React.ReactNode; mau?: string; title?: string };
    if ((k === 'listening' || k === 'reading') && bai[0]?.rawScore != null) {
      phu = { chu: t('{rawScore} câu', { rawScore: bai[0].rawScore }) };
    } else if (k === 'speaking' && bai[0]?.gvCham && band !== null) {   // OV-15b (7): người chấm chỉ hiện khi đã có điểm
      /* PR-S4F #10: tên dài bị cắt (truncate) — title cho đủ tên. */
      phu = { chu: t('GV chấm: {ten}', { ten: bai[0].gvCham.ten }), title: t('GV chấm: {ten}', { ten: bai[0].gvCham.ten }) };
    } else if (band !== null) {
      /* LUAT-NX-MT: bài đã dời do vắng giữ ghi chú "vắng W3 SEP" cả khi đã có điểm. */
      phu = { chu: l?.doiTu && l.absenceMoveCount > 0 ? chuDoiVang(l.doiTu, homNay) : '' };
    } else {
      phu = trangThaiO(l, bai[0], lichSu, homNay);
    }
    const nhapBoi = bai.filter((c) => c.enteredByName).map((c) => t('{skillLabel}: nhập bởi {enteredByName}', { skillLabel: skillLabel(c.skill), enteredByName: c.enteredByName })).join('\n');
    const kq = band !== null && v && v.passed !== null ? soKyVong(band, result.expectation) ?? (v.passed ? 'bang' : 'duoi') : null;
    /* Ô gọn chưa có điểm: một chữ ngắn (Vắng · Không học · Đã huỷ) — câu trạng thái + hạn đã ở cột Trạng thái của bảng. */
    /* Chủ SP 06/11: kỹ năng ngoài đợt mà em vẫn học = "Đã xoá" (Khôi phục ở dòng); "Không học" chỉ cho môn đăng ký (`khongHoc`). */
    const nhapS = laW ? 0 : soNhap(bai[0]);
    const chuRong = nhapS ? `${nhapS}/4` : !gon ? O_TRONG : !l?.required ? (bai.some((c) => c.khongHoc) ? t('Không học') : t('Đã xoá'))
      : l.sitStatus === 'absent' ? t('Vắng') : O_TRONG;
    const so = (
      /* NEN-TYPO-MAU: ✓ / ✗ đứng TRƯỚC số, số tô cùng màu kết quả (`lopKq`). */
      <span className={`flex items-center gap-1.5 ${gon ? '' : 'mt-0.5'}`}>
        {kq && <DauKetQua kq={kq} />}
        <span className={`${gon ? (band === null && chuRong !== O_TRONG ? 'text-sm font-semibold text-slate-300' : 'text-xl font-bold') : 'text-[26px] font-bold'} leading-none tabular-nums ${band === null ? (gon && chuRong !== O_TRONG ? '' : 'text-slate-600') : lopKq(kq) || 'text-slate-100'}`}>
          {band === null ? chuRong : fmtBand(band)}
        </span>
      </span>
    );
    const dongPhu = <span className={`mt-1 block min-h-[1rem] text-xs break-words ${phu.mau ?? 'text-slate-500'}`} title={laW ? undefined : phu.title}>{phu.chu}</span>;
    const noiDung = gon ? so : (
      <>
        <span className="block text-xs font-medium text-slate-400">{NHAN[k]}</span>
        {so}{dongPhu}
      </>
    );
    /* PR-S4F #10: flex-col cho cả nút và ô chỉ đọc — nút căn giữa nội dung theo chiều dọc nên lệch ~3 px so với ô bên cạnh. */
    const dangMo = mo !== null && bai.some((c) => c.skill === mo);
    /* UI-CON-LAI (chủ SP 24/10): thiếu nhận xét MT → viền vàng, không chữ dưới điểm; câu nhắc ở tooltip (Writing ghi task). */
    const thieu = nhapS ? [t('Nháp: {n}/4 tiêu chí', { n: nhapS })] : bai.filter((c) => c.thieuNhanXet).map((c) => `${laW ? `${c.skill === 'writing1' ? 'W1' : 'W2'} ` : ''}${CHU_O_THIEU[c.thieuNhanXet!]}`);
    const vo = `flex min-w-0 flex-col rounded-lg border ${nhapS ? 'border-dashed ' : ''}text-left ${gon ? 'w-fit justify-center px-2.5 py-1.5 max-sm:min-h-[44px] max-sm:min-w-[44px]' : 'px-3 py-2.5'} ${dangMo ? 'border-[color:var(--accent-strong)] bg-white/[0.04]' : ''}`;
    /* Ô gọn (bảng): chỉ ô bấm được / thiếu nhận xét có viền; dòng phụ (câu · W1 W2) dưới ô, chỉ khi có điểm hoặc là Writing. */
    const vienGon = gon && !sua && !thieu.length;
    const o = moO ? (
      <button key={k} type="button" aria-expanded={dangMo} aria-haspopup="dialog" ref={(el) => { neo.current[bai[0].skill] = el; }}
        title={[...thieu, nhapBoi, sua ? t('Bấm để nhập / sửa điểm tại chỗ.') : t('Chỉ xem')].filter(Boolean).join('\n')}
        aria-description={thieu.join(', ') || undefined}
        className={`${vienGon ? 'flex min-w-0 flex-col py-1.5 text-left' : vo} bam focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent-strong)]`}
        style={dangMo || vienGon ? undefined : { borderColor: thieu.length ? 'rgb(var(--soon-rgb))' : 'var(--line)' }}
        onClick={() => onMo(dangMo ? null : bai[0].skill)}>
        {noiDung}
      </button>
    ) : (
      <div key={k} className={vienGon ? 'flex min-w-0 flex-col py-1.5' : vo} style={vienGon ? undefined : { borderColor: thieu.length ? 'rgb(var(--soon-rgb))' : 'var(--line)' }} title={[...thieu, nhapBoi].filter(Boolean).join('\n') || undefined}>{noiDung}</div>
    );
    /* 375: ô gọn chưa có gì để nói ("—") thì không vẽ — trông như nút thu ở góc thẻ. */
    return gon ? <div key={k} className={`min-w-0 ${band === null && chuRong === O_TRONG && !sua && !bai.some(suaDuoc) ? 'max-md:hidden' : ''}`}>{o}{band !== null && phu.chu && dongPhu}</div> : o;
  };

  const kqOverall = soKyVong(result.overall, result.expectation);
  const tam = result.overall === null && !result.khongDuBoMon ? overallTam(result.bands) : null;   // N539 ㉔
  const oMo = mo ? oCua(mo) : undefined;
  const neoMo = mo ? neo.current[mo] : null;
  const overall = (
        <div className="flex min-w-0 flex-col rounded-lg border px-3 py-2.5" style={{ borderColor: 'var(--line)' }}>
          <span className="block text-xs font-medium text-slate-400">Overall</span>
          {/* NEN-TYPO-MAU (04 mục 5.2): Overall so kỳ vọng của lượt, cùng luật tô với kỹ năng. */}
          <span className="mt-0.5 flex items-center gap-1.5">
            {kqOverall && <DauKetQua kq={kqOverall} />}
            {tam ? <OverallTam {...tam} /> : <span className={`text-[26px] font-bold leading-none tabular-nums ${result.overall === null ? 'text-slate-600' : lopKq(kqOverall) || 'text-slate-100'}`}>
              {result.overall === null ? O_TRONG : fmtBand(result.overall)}
            </span>}
          </span>
          <span className="mt-1 block min-h-[1rem] truncate">
            {ketLuanOverall ?? <KetQuaDot phan="overall" coDiem={result.scoredRequired} yeuCau={result.required.length} dat={ketLuan}
              sos={result.sosLevel ?? null} chot={result.chot} kckDuoi={result.kckDuoi}
              duoiKyVong={(result.verdicts ?? []).filter((x: any) => x.passed === false).map((x: any) => skillShort(x.skill))} />}
          </span>
        </div>
  );
  const hop = oMo && neoMo && (
        <HopNhapDiem key={oMo.skill} cell={oMo} anchor={neoMo} onDong={() => onMo(null)} onSave={(p, x) => save(oMo.skill, p, x)}
          onTiep={tiep} nhanTiep={keMo ? skillLabel(keMo.kyNang) : null} tiepEm={!keMo && !!emTiep}
          ketThuc={phien.het ? { phamVi: `${nguCanh.tenHv} · ${nguCanh.luot}`, daLuu: phien.soDaLuu(), nut: ve } : null}
          ctx={{ ...nguCanh, ...nguCanhTaskKia(oMo.skill, oCua) }} />
  );
  return { o: oKyNang, overall, hop };
}
