import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DauMuc } from '../../ui/DauMuc.tsx';
import { api, invalidate } from '../../lib/api.ts';
import { theoLuot } from '../../lib/luuChac.ts';
import { useApi } from '../../lib/useApi.ts';
import { BaoDuongCha, KhungPanel, useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { dauViec } from '../../ui/KhuonViec.tsx';
import { Skeleton } from '../../ui/ui.tsx';
import { DsLichSu, LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { lucVn } from './gioVn.ts';
import { useToast } from '../../ui/Toast.tsx';
import { bacNgan, BUOC_CL, NHAN_LOAI_VIEC, ngayNgan, tenBuocTuyen, TRAN_CHU_DAI } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { KhoiNoiDung, PanelBaoPhTvv } from './PanelBaoPhTvv.tsx';
import { BaoDoiViec, KhoiGiaoViec, dongLichSuGiao, lamMoiGiaoViec, thaoTacChung, useGiaoViec, type KhoiGv, type ThaoTacKhoi } from './KhoiGiaoViec.tsx';
import { nguonEm, nguonLoChung } from './lamTaiCho.ts';
import { DauEmBaoPh, DauXong, chiXemAi, KHOA_BAO_PH, ThanEmBaoPh, useEmBaoPh, type EmBaoPh, type EmLo } from './KhoiEmBaoPh.tsx';

import { BinhLuanViec } from './BinhLuanViec.tsx';
import { MucViecCon, TuyenViecChinh, laBuocCua, useKhungCua } from './MucViecCon.tsx';
type Con = NonNullable<WorkItem['con']>[number];
/** Chữ nguồn của lô (dòng việc): "Vi phạm · Report 1" → tiêu đề "Trao đổi với PH · Vi phạm", dòng 2 "RP1" (RC08). */
const nguonCua = (it: WorkItem) => nguonLoChung(it).map((x) => dich(x));   // N252: cùng luật dòng danh sách (HV khác bậc → bỏ bậc)

/**
 * N171 (mockup v35 `bao-ph-lo`, chủ SP 08/12): TRAO ĐỔI VỚI PH THEO LÔ — tiêu đề nói việc; Phụ trách · Hạn · Theo dõi MỘT lần cho lô (đổi = mọi HV chưa xong, [XM-1]);
 * mỗi HV một dòng gọn (dấu ○ / nháp / ✓ bấm được · tên · kết quả ngắn) — bấm dòng mở Mô tả + ô Kết quả của RIÊNG HV + Xong; Xong → HV chưa xong kế tiếp tự mở.
 * HV xong ở lại với ✓ (danh sách id giữ từ lúc mở). "Tuyến ›" (chân dòng em, N243) mở việc lẻ của HV (‹ về lô, đúng HV).
 * PR-28 (mockup v41 A4): lô có tuyến lô (khung việc chính — Chuyển lớp) → MỘT khối Tuyến sau bảng HV (bước của lô = "Việc này"), bỏ "Tuyến ›" từng dòng.
 */
export function PanelBaoPhNhieu({ it, onDong, onDaLam, onTiep }: { it: WorkItem; onDong: () => void; onDaLam: () => void; onTiep: (() => void) | null }) {
  const [ds] = useState<Con[]>(() => (it.con ?? []).filter((c) => c.viecId));
  const ids = ds.map((c) => c.viecId!);
  /* Một GET cho cả lô: mô tả · trạng thái · Kết quả · quyền từng HV (`/y-thuc/bao-ph-lo`). */
  const { data, reload } = useApi<Record<number, EmLo>>(ids.length ? `/y-thuc/bao-ph-lo?ids=${ids.join(',')}` : null, [it.key]);
  /* Xong / Mở lại của từng HV áp tại chỗ (không GET lại cả lô) — bản máy chủ mới về thì thôi. */
  const [doiTt, setDoiTt] = useState<Record<number, Pick<EmLo, 'trangThai' | 'ngayBao'>>>({});
  useEffect(() => setDoiTt({}), [data]);
  const lo = useMemo(() => data && Object.fromEntries(Object.entries(data).map(([k, v]) => [k, doiTt[+k] ? { ...v, ...doiTt[+k] } : v])) as Record<number, EmLo>, [data, doiTt]);
  const [mo, setMo] = useState<number | null | undefined>(undefined);
  const [le, setLe] = useState<Con | null>(null);
  const toast = useToast();
  const conMo = ds.filter((c) => lo?.[c.viecId!]?.trangThai === 'mo');
  /*
   * N252 (chủ SP 16/12, khuôn "Mô tả chung + Sửa riêng" của LoYThucPanel): ô Kết quả chung trên danh sách + "Hoàn thành {n} HV". HV chưa xong ghi được tick sẵn;
   * HV đang có ≥ 2 nội dung (N223) không tick sẵn ("có thêm nội dung — ghi riêng"). Kết quả riêng của HV (mở dòng gõ như cũ) thắng Kết quả chung.
   */
  const duocChung = conMo.filter((c) => lo?.[c.viecId!]?.coThe);
  const [doiChon, setDoiChon] = useState<Record<number, boolean>>({});
  const chonCua = (c: Con) => doiChon[c.viecId!] ?? !nhieuNoiDung(lo![c.viecId!]);
  const dsChon = duocChung.filter(chonCua);
  const [chung, setChung] = useState('');
  const [ngayChung, setNgayChung] = useState('');
  const [dangChung, setDangChung] = useState(false);
  const [loiChung, setLoiChung] = useState<Record<number, string>>({});
  /* Chữ chung cũ: Kết quả chung của lần vừa Hoàn tác, hoặc (mở lại panel) chữ mọi HV đang chọn cùng có — dòng HV có đúng chữ này là chữ chung, không "Riêng". */
  const [chungVua, setChungVua] = useState('');
  const chuLo = dsChon.map((c) => (lo![c.viecId!].ketQua ?? lo![c.viecId!].ketQuaCu ?? '').trim());
  const chungLo = chuLo.length >= 2 && chuLo[0] && chuLo.every((x) => x === chuLo[0]) ? chuLo[0] : '';
  const chungCu = chungVua || chungLo;
  useEffect(() => { if (chungLo) setChung((c) => (c.trim() ? c : chungLo)); }, [chungLo]);
  const hang = useRef(new Map<number, EmBaoPh>()).current;   // hook của từng dòng (chữ riêng đang gõ, đường Xong) — dòng tự ghi mỗi lần vẽ
  useBaoDangSua(!!chung.trim() && chung.trim() !== chungCu);
  /* PR-28 A7 (mockup v41 a7): người chỉ xem đọc kết quả ngay trên dòng — không tự mở dòng nào; người ghi được → mở sẵn dòng đầu còn mở để gõ.
     N252: ≥ 2 HV ghi được → có Kết quả chung, không mở sẵn dòng nào (sửa riêng thì mở dòng). */
  const moThat = mo === undefined ? (duocChung.length >= 2 ? null : duocChung[0]?.viecId ?? null) : mo;
  /* Đầu lô: khối giao việc của HV chưa xong có hạn sớm nhất (cả lô xong → HV đầu, chỉ đọc). */
  const dai = [...conMo].sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9'))[0] ?? ds[0];
  const gv = useGiaoViec('bao_ph', dai?.viecId);
  const baoDoi = useContext(BaoDoiViec);
  const khung = useKhungCua(gv.g as KhoiGv | null);   // PR-28: tuyến lô (Chuyển lớp) — một GET `/tuyen` khi có khung
  const hn = useNgayNghiepVu().homNay ?? '';
  const hanKhac = conMo.filter((c) => c !== dai && c.due !== dai?.due).length;
  /* [XM-1]: đổi ở đầu lô → HV đại diện qua đường chung, rồi mọi HV chưa xong khác (so-và-đổi bằng giá trị của TỪNG HV); lỗi một phần thì báo số HV chưa đổi. */
  const khac = async (f: (id: number, em: EmLo) => Promise<unknown>) => {
    const ra = await Promise.allSettled(conMo.filter((c) => c !== dai).map((c) => f(c.viecId!, lo![c.viecId!])));
    const hong = ra.filter((r) => r.status === 'rejected').length;
    if (hong) toast.push('error', t('{n} HV chưa đổi được (người khác vừa đổi) — mở HV đó để đổi.', { n: hong }));
    reload();
  };
  const duong = (id: number) => `/giao-viec/bao_ph/${id}`;
  const thaoTac: ThaoTacKhoi = {
    ...thaoTacChung,
    doiNguoi: async (g, userId) => { const r = await thaoTacChung.doiNguoi(g, userId); await khac((id, em) => api.post(`${duong(id)}/phu-trach`, { userId, phuTrachCu: em.ptCu })); return r; },
    hoanTacNguoi: async (g) => { const r = await thaoTacChung.hoanTacNguoi(g); await khac((id) => api.post(`${duong(id)}/phu-trach/hoan-tac`)); return r; },
    suaHan: async (g, han) => { const r = await thaoTacChung.suaHan(g, han); await khac((id, em) => api.post(`${duong(id)}/han`, { han, hanCu: em.hanChon })); return r; },
    themTheoDoi: async (g, u) => { const r = await thaoTacChung.themTheoDoi(g, u); await khac((id) => api.post(`${duong(id)}/theo-doi`, { userIds: u })); return r; },
    boTheoDoi: async (g, u) => { const r = await thaoTacChung.boTheoDoi(g, u); await khac((id) => api.del(`${duong(id)}/theo-doi/${u}`)); return r; },
  };

  /* N223 (mockup ⑥c): lô trộn nguồn (vi phạm + SOS…) hoặc có em nhiều nội dung → "Trao đổi với PH · n HV", dòng 2 = các nguồn; lô một nguồn giữ tiêu đề v35. */
  const cacNguon = [...new Set(ds.flatMap(nguonEm))].map((x) => dich(x));
  const tron = cacNguon.length > 1 || ds.some((c) => c.noiDung);
  const nguon = nguonCua(it);
  const laChuyenLop = ds.length > 0 && ds.every((c) => lo?.[c.viecId!]?.lopMoi);
  const motLop = (k: 'lopCu' | 'lopMoi') => { const s = [...new Set(ds.map((c) => lo?.[c.viecId!]?.[k]))]; return s.length === 1 ? s[0] : null; };
  const tuan = ds.map((c) => lo?.[c.viecId!]?.tuan).filter(Boolean) as string[];
  const tuanChinh = tuan.length ? [...tuan].sort((a, b) => tuan.filter((x) => x === b).length - tuan.filter((x) => x === a).length)[0] : null;
  /* PR-28 RC08 (một khái niệm một tên): lô Chuyển lớp — tiêu đề = tên bước trong Tuyến (`tenBuocTuyen`, cùng hàm máy chủ: "TVV trao đổi với PH · n HV"), lớp cũ → mới xuống dòng phụ (mockup v41 A4 / A7).
     RC08 (H4, PR-33): việc khác — một tên với nhóm ở danh sách (`NHAN_LOAI_VIEC`) "Trao đổi với PH · Vi phạm"; bậc qua `bacNgan` như dòng danh sách (`tenViec`). */
  const nhom = NHAN_LOAI_VIEC.bao_ph_yt;
  const tieu = laChuyenLop ? dich(tenBuocTuyen(BUOC_CL.tvv))
    : nguon[0] && !tron ? `${nhom} · ${bacNgan(nguon[0])}` : nhom;
  const tieuDe = `${tieu} · ${t('{n} HV', { n: ds.length })}`;
  const soBo = ds.filter((c) => lo?.[c.viecId!]?.trangThai === 'bo').length;
  const tong = ds.length - soBo;
  const daBao = ds.filter((c) => lo?.[c.viecId!]?.trangThai === 'xong').length;
  const du = !!lo && tong > 0 && daBao === tong;
  const coThe = ds.some((c) => lo?.[c.viecId!]?.coThe);
  /* Mockup v35 p1 dòng 2: "Progress W4 NOV · HV chưa đạt kỳ vọng" (chữ web theo S3: "Dưới kỳ vọng") — lượt chung của lô (từ mô tả đã tải, không request thêm); lượt khác nhau → chữ nguồn như cũ. */
  const luot = [...new Set(ds.map((c) => lo?.[c.viecId!]?.moTa?.luot).filter(Boolean))] as string[];
  const chuaDat = ds.every((c) => lo?.[c.viecId!]?.moTa?.chuaDat);
  const dong2 = tron ? cacNguon.join(' · ') : laChuyenLop ? [t('Chuyển lớp'), motLop('lopCu') && motLop('lopMoi') ? `${motLop('lopCu')} → ${motLop('lopMoi')}` : motLop('lopCu') ? t('từ {lop}', { lop: motLop('lopCu')! }) : null,
      tuanChinh ? t('vào {tuan}', { tuan: tuanChinh }).replace(/ /g, '\u00a0') : null].filter(Boolean).join(' · ')   // mã tuần một dòng (375)
    : luot.length === 1 ? [dich(luot[0]), chuaDat ? t('Dưới kỳ vọng') : null].filter(Boolean).map((x) => x!.replace(/ /g, '\u00a0')).join(' · ')   // mỗi cụm một dòng (375)
      : bacNgan(nguon.slice(1).join(' · ')) || null;
  const dau = dauViec({ lop: it.classCode, ngCanh: dong2 });
  const sauDoi = (k: number) => (doi: boolean, xong?: boolean, ngay?: string | null) => {
    if (!doi || xong === undefined) { if (doi && baoDoi && gv.g) baoDoi({ loai: 'bao_ph', id: gv.g.id, khan: !!gv.g.khan, han: gv.g.han, taiLai: true }); else if (doi) onDaLam(); reload(); if (doi) setMo(k); return; }   // chưa xong cả việc: tải lại, không tô "✓"
    onDaLam(); setDoiTt((d) => ({ ...d, [k]: { trangThai: xong ? 'xong' : 'mo', ngayBao: ngay ?? null } }));
    if (xong) setMo(conMo.find((c) => c.viecId !== k && ds.indexOf(c) > ds.findIndex((x) => x.viecId === k))?.viecId ?? conMo.find((c) => c.viecId !== k)?.viecId ?? null);
    else setMo(k);
  };

  if (le) return (
    <PanelBaoPhTvv it={{ ...it, ...le, con: undefined } as WorkItem} onDaLam={() => { onDaLam(); reload(); }} onTiep={null}
      quayLai={{ nhan: t('Về nhóm'), giu: true, onClick: () => { setMo(le.viecId!); setLe(null); reload(); } }} onDong={onDong} />
  );
  const tien = <span className={`lo-tien ${du ? 'du' : ''}`}>{du && <svg aria-hidden viewBox="0 0 16 16"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" /></svg>}<b>{daBao}/{tong}</b>&nbsp;{laChuyenLop ? t('HV xong') : t('đã báo')}</span>;
  const khoi = gv.g && <KhoiGiaoViec g={gv.g as KhoiGv} dat={gv.dat} reload={gv.reload} onDaDoi={reload} anChu thaoTac={thaoTac} oHt={tien}
    sauHan={hanKhac ? <span className="text-[13px] text-dim">· {t('{n} HV khác', { n: hanKhac })}</span> : null} />;
  /* PR-28 [XM-A7]: lô dựng từ bước tuyến (`viecCuaBuoc`) chưa có tên HV — lấy từ GET lô. */
  const coTen = (c: Con): Con => c.studentName || !lo?.[c.viecId!]?.ten ? c : { ...c, studentName: lo[c.viecId!].ten!, studentId: c.studentId ?? lo[c.viecId!].emId ?? null };
  const goiY = laChuyenLop ? t('PH đã nắm lịch lớp mới chưa, hỏi gì') : t('PH nói gì, hẹn gì, cần trung tâm làm gì');

  /* N252: HV đã chọn chưa có Kết quả riêng → cần Kết quả chung. Lý do không bấm được đặt cạnh nút (luật 21/10). */
  const laRieng = (chu: string | undefined) => !!chu?.trim() && chu.trim() !== chungCu;
  const canChung = dsChon.some((c) => !laRieng(hang.get(c.viecId!)?.chu));
  const chanChung = !dsChon.length ? t('Chọn HV')
    : canChung && !chung.trim() ? t('Ghi kết quả chung')
      : chung.trim().length > TRAN_CHU_DAI ? t('Quá {n} ký tự — bớt chữ để lưu', { n: chung.trim().length - TRAN_CHU_DAI }) : null;
  /**
   * Hoàn tác cả nhóm: mở lại đúng các việc vừa xong (Hoàn tác nhanh — không dời hạn, không chuông), tối đa 3 lời gọi cùng lúc, làm mới MỘT lần.
   * Kết quả đã ghi vào từng HV GIỮ trên máy chủ (xoá đi thì máy chủ vẫn hiện ghi chú lần báo cuối); panel về như trước khi bấm: chữ chung về ô Kết quả chung
   * (ô đang có chữ gõ thì giữ), dòng HV mang chữ chung không hiện "Riêng" — sửa chữ chung rồi Hoàn thành lại thì HV nhận chữ MỚI (`xongChung` · `chungCu`).
   */
  const hoanTacChung = async (vua: { id: number; cung: number[]; sid: number | null | undefined; viecId: number }[], chuChung: string) => {
    const ra = await theoLuot(vua, 3, (x) => api.post(`/giao-viec/bao_ph/${x.id}/hoan-thanh`, { xong: false, nhanh: true, ...(x.cung.length && { cung: x.cung }) }));
    if (chuChung) { setChungVua(chuChung); setChung((c) => (c.trim() ? c : chuChung)); }
    for (const k of KHOA_BAO_PH) invalidate(k);
    lamMoiGiaoViec(vua.map((x) => x.sid));
    setDoiTt((d) => { const n = { ...d }; for (const x of vua) delete n[x.viecId]; return n; });
    onDaLam();
    /* Như Hoàn tác một HV (`KhoiGiaoViec` · `moLai`): danh sách bỏ giữ dòng "✓ đã xong" của nhóm. */
    if (gv.g) baoDoi?.({ loai: 'bao_ph', id: gv.g.id, khan: !!gv.g.khan, han: gv.g.han, moLai: true });
    const hong = ra.filter((r) => r.status === 'rejected').length;
    if (hong) toast.push('error', t('{n} HV chưa mở lại được — mở HV đó để mở lại.', { n: hong }));
  };
  /** "Hoàn thành {n} HV": mỗi HV qua đường Xong của chính dòng đó (`xongChung`), tối đa 3 HV cùng lúc; MỘT toast + Hoàn tác cả nhóm; HV lỗi giữ nguyên kèm lý do. */
  const hoanThanhChung = async () => {
    if (chanChung || dangChung) return;
    setDangChung(true); setLoiChung({});
    const gui = dsChon;
    const ngay = ngayChung || hn;
    const chuChung = chung.trim();
    const ra = await theoLuot(gui, 3, (c) => hang.get(c.viecId!)!.xongChung(chung, ngay, chungCu));
    const vua: { id: number; cung: number[]; sid: number | null | undefined; viecId: number }[] = [];
    const loi: Record<number, string> = {};
    let daCo = 0;
    ra.forEach((r, i) => {
      const c = gui[i];
      const v = r.status === 'fulfilled' ? r.value : { loi: (r.reason as any)?.message ?? t('Không lưu được') };
      if ('loi' in v) loi[c.viecId!] = v.loi;
      else { setDoiTt((d) => ({ ...d, [c.viecId!]: { trangThai: 'xong', ngayBao: ngay } })); if (v.daCo) daCo++; else vua.push({ id: v.id, cung: v.cung, sid: c.studentId ?? lo?.[c.viecId!]?.emId, viecId: c.viecId! }); }
    });
    setLoiChung(loi); setDangChung(false);
    if (!vua.length && !daCo) return;
    if (!Object.keys(loi).length) { setChung(''); setChungVua(''); }
    setMo(null);
    for (const k of KHOA_BAO_PH) invalidate(k);
    lamMoiGiaoViec(gui.map((c) => c.studentId ?? lo?.[c.viecId!]?.emId));
    onDaLam();
    if (vua.length) toast.hoanTac(t('Đã báo PH · {n} HV', { n: vua.length }), () => void hoanTacChung(vua, chuChung), { key: `bao-ph-chung:${it.key}` });
    else toast.push('ok', t('Việc đã xong từ trước — đã tải lại'));
  };
  const soLoiChung = Object.keys(loiChung).filter((k) => lo?.[+k]?.trangThai === 'mo').length;
  const khoiChung = duocChung.length > 0 && (
    <div className="lo-chung">
      <div className="vb-dau"><label htmlFor="o-kq-chung" className="vb-nhan">{t('Kết quả chung')}</label>
        <span className="vb-tt">{t('{a}/{b} HV đã chọn', { a: dsChon.length, b: duocChung.length })}</span></div>
      <textarea id="o-kq-chung" className="field" rows={3} value={chung} placeholder={goiY} readOnly={dangChung} onChange={(ev) => setChung(ev.target.value)} />
      <div className="lo-chan">
        <span className="lo-ngay !mt-0"><span className="text-[13px] text-dim">{t('Ngày gọi')}</span>
          <span className="w-[170px]"><ONgay kieu="ngay" value={ngayChung || hn} onChange={setNgayChung} toiDa={hn} ariaLabel={t('Ngày gọi · kết quả chung')} /></span></span>
        {chanChung && <span className="lo-chan-ly" id="kq-chung-ly">{chanChung}</span>}
        <button type="button" className="btn btn-primary lo-chinh min-h-[44px] sm:min-h-[36px]" disabled={!!chanChung} aria-describedby={chanChung ? 'kq-chung-ly' : undefined}
          aria-disabled={dangChung || undefined} onClick={() => void hoanThanhChung()}>
          <DauXong />{dangChung ? t('Đang lưu…') : t('Hoàn thành {n} HV', { n: dsChon.length })}</button>
      </div>
    </div>
  );
  return (
    <KhungPanel hd="bao-ph" tieuDe={tieuDe} dau={dau} onDong={onDong}
      chan={{ huy: null,
        trai: !lo ? null : du ? <span role="status" className="font-semibold text-done">✓ {t('Đã báo cả nhóm')}</span>
          : dangChung ? <span role="status">{t('Đang lưu…')}</span>
          : soLoiChung ? <span role="alert" className="font-semibold text-bad">⚠ {t('{n} HV chưa lưu', { n: soLoiChung })}</span>
          : coThe ? <span role="status">{t('Còn {n} HV chưa báo', { n: tong - daBao })}</span> : <span className="text-dim">{chiXemAi(gv.g)}</span>,
        chinh: du && onTiep ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={onTiep}>{t('Việc tiếp ›')}</button> : undefined }}>
      <div className="flex flex-col gap-4 pt-4">
        {/* PR-20b (N242): lô nhiều HV không có MỘT việc chính — khối dùng việc của HV đầu, không báo "Việc chính: SOS" (chữ thừa, không bấm được). */}
        {/* PR-28 [XM-A7] (L16): lô của khung Chuyển lớp — mọi HV chung một việc chính (khung) → giữ "‹ Quay lại việc chính"; lô khác giữ PR-20b (không nút). */}
        {khoi && (khung ? khoi : <BaoDuongCha.Provider value={null}>{khoi}</BaoDuongCha.Provider>)}
        {!lo ? <Skeleton rows={4} /> : <div className="muc-pn">
          <DauMuc chu={t('Học viên')} so={ds.length} />
          {khoiChung}
          <ul className="lo-ds" aria-label={t('Học viên trong nhóm')}>
            {/* PTA 16/12 (mockup v41 a7 `.be-h`): hàng tiêu đề chữ "Học viên | Kết quả" khi dòng ghi Kết quả — chỉ chữ, không điều khiển; 375 ẩn (dòng xếp chồng). */}
            {laChuyenLop && <li className="lo-tieu" aria-hidden><span className="lo-dau" /><span>{t('Học viên')}</span><span>{t('Kết quả')}</span></li>}
            {ds.map((c) => lo[c.viecId!] && <DongEm key={c.viecId} c={coTen(c)} em={lo[c.viecId!]} mo={moThat === c.viecId} tuanChinh={tuanChinh} tuCu={laChuyenLop && !motLop('lopCu')} nguon={laChuyenLop ? t('Chuyển lớp') : nguon[0] ?? ''} goiY={goiY} kq={laChuyenLop}
              onMo={(m) => setMo(m ? c.viecId! : null)} onDoi={sauDoi(c.viecId!)} onLe={khung ? undefined : () => setLe(c)}
              hang={hang} chon={duocChung.includes(c) ? chonCua(c) : undefined} khoaChon={dangChung} chungCu={chungCu} loi={lo[c.viecId!].trangThai === 'mo' ? loiChung[c.viecId!] : undefined}
              onChon={(v) => setDoiChon((d) => ({ ...d, [c.viecId!]: v }))} />)}
          </ul>
        </div>}
        {gv.g && khung && <TuyenViecChinh cha={khung} dang={laBuocCua(gv.g)} chau={{ loai: gv.g.loai, id: gv.g.id, ds: gv.g.viecCon ?? [] }} />}
        {gv.g && <MucViecCon g={gv.g as KhoiGv} onDoi={gv.reload} coTuyen={!!khung} />}
        {/* PTA chốt 09/12 (XM ⋯ mockup p1): không ⋯ một mục — Nhật ký gập cuối lô, cùng kiểu panel lẻ (đổi người / hạn / theo dõi của lô). */}
        <BinhLuanViec loai="bao_ph" id={gv.g?.id} />
        <LichSuGap menu muc so={gv.g?.lichSu.length || null} tieuDe={t('Nhật ký')} phu={t('Người giao · Theo dõi · Lịch sử')}>
          <DsLichSu dong={dongLichSuGiao(gv.g, hn).sort((a, b) => b.luc.localeCompare(a.luc)).map((l, i) => ({ key: i, gio: lucVn(l.luc), ai: l.nguoi, viec: l.tieu, phu: l.phu }))} />
        </LichSuGap>
      </div>
    </KhungPanel>
  );
}

/**
 * PR-20b (N243, chủ SP): cột thứ hai của dòng em = LÝ DO trao đổi, một dòng — không chữ trạng thái ("Chưa báo": dấu ○ / ✓ đã nói, luật 30/11).
 * Sau Test: "MT1 · 5.5 / 6" + kỹ năng trượt (từ mô tả đã tải, 0 request); khác: nguồn của dòng ("Vi phạm · Report 1", "Phối hợp SOS · MT1").
 */
const bo2 = (x: string) => x.replace(/\*\*/g, '');
function lyDoEm(em: Pick<EmLo, 'moTa'>, c: { contextLabel?: string | null }): { chu: string; truot: string[] } | null {
  const mt = em.moTa;
  const ov = mt?.dong.find((d) => d.nhan === 'Overall')?.chu;
  const diem = ov ? bo2(ov).replace(/kỳ vọng\s*/, '').trim() : '';
  const truot = (mt?.dong.find((d) => d.nhan === 'Kỹ năng trượt')?.chu ?? '').split(',').map((x) => bo2(x).trim()).filter(Boolean);
  if (mt?.luot) return { chu: [mt.luot.split(' · ')[0], diem && !diem.startsWith('—') ? diem : null].filter(Boolean).join(' · '), truot };
  return c.contextLabel ? { chu: bacNgan(dich(c.contextLabel)), truot: [] } : null;
}

/** Một HV của lô: dấu (nút) · dòng bấm mở / gập · thân (Mô tả + Kết quả + Xong). Hook trạng thái nằm ở dòng — gập lại không mất chữ đang gõ. */
/** N223: HV đang có ≥ 2 nội dung mở — N252: không tick sẵn ở Hoàn thành {n} HV (ghi riêng từng nội dung). */
const nhieuNoiDung = (em: EmLo | undefined) => em?.trangThai === 'mo' && (em.noiDung?.length ?? 0) >= 2;

function DongEm({ c, em, mo, tuanChinh, tuCu, nguon, goiY, kq, onMo, onDoi, onLe, hang, chon, khoaChon, chungCu, loi, onChon }: {
  c: Con; em: EmLo; mo: boolean; tuanChinh: string | null; tuCu: boolean; nguon: string; goiY: string;
  /** PR-28 A7 (mockup v41 a7): lô Chuyển lớp — dòng = dấu · tên (mã dưới) · Kết quả ngắn ("—" khi TVV chưa ghi); mở dòng mới thấy mô tả đủ. */ kq?: boolean;
  onMo: (mo: boolean) => void; onDoi: (doi: boolean, xong?: boolean, ngay?: string | null) => void; /** PR-28: lô có khối Tuyến lô → không truyền (không "Tuyến ›" từng dòng). */ onLe?: () => void;
  /** N252: hook dòng cho "Hoàn thành {n} HV" · ô tick (undefined = không có: HV đã xong / chỉ xem) · lý do HV này chưa lưu. */
  hang?: Map<number, EmBaoPh>; chon?: boolean; khoaChon?: boolean; chungCu?: string; loi?: string; onChon?: (chon: boolean) => void;
}) {
  /* N223 (mockup ⑥c): em nhiều nội dung — thẻ + ô tích như panel một em; em một nội dung không nguồn TVV — một thẻ (mô tả của nó), không ô tích. */
  const nds = em.trangThai === 'mo' ? em.noiDung ?? [] : [];
  const nhieu = nds.length >= 2;
  const [khongTich, setKhongTich] = useState<ReadonlySet<number>>(new Set());
  const tich = nhieu ? nds.filter((x) => !khongTich.has(x.id)).map((x) => x.id) : [];
  const e = useEmBaoPh(c.viecId!, c.studentId, c.studentName, em, onDoi, nhieu ? { tich, tong: nds.length } : null);
  hang?.set(c.viecId!, e);
  const coChon = chon !== undefined && !e.xong;
  const [chanDau, setChanDau] = useState(false);
  const o = useRef<HTMLTextAreaElement>(null);
  const bo = em.trangThai === 'bo';
  const m = em.moTa?.datMon;
  const lyDo = lyDoEm(em, c);
  const ngan = chanDau && e.chan && !e.xong ? <span role="alert" className="lo-ngan lo-khac">{e.chan}</span>
    : bo ? <span className="lo-ngan">{t('Đã bỏ việc')}</span>
      : e.xong ? <span className="lo-ngan"><span className="text-dim">{e.ngayBao ? t('Đã báo {ngay}', { ngay: ngayNgan(e.ngayBao) }) : t('Đã báo PH')} ·</span> {e.chu}</span>
        : coChon && nhieu ? <span className="lo-ngan">{t('{n} nội dung', { n: nds.length })} · <b className="lo-khac">{t('có thêm nội dung — ghi riêng')}</b></span>
        : coChon && !kq && e.chu.trim() && e.chu.trim() !== chungCu ? <span className="lo-ngan"><b className="font-semibold">{t('Riêng')}:</b> {e.chu}</span>
        : kq ? <span className="lo-ngan">{em.tuan && em.tuan !== tuanChinh && <b className="lo-khac">{t('vào {tuan}', { tuan: em.tuan })} ·</b>}{e.chu.trim() || <span className="text-dim">—</span>}</span>
        : nhieu ? <span className="lo-ngan">{t('{n} nội dung', { n: nds.length })} · {nguonEm(c).map((x) => dich(x)).join(' · ')}</span>
        : nds[0] ? <span className="lo-ngan">{bacNgan([nds[0].ten, nds[0].chiTiet].filter(Boolean).map((x) => dich(x!)).join(' · '))}</span>
        : tuCu && em.lopCu ? <span className="lo-ngan">{t('từ {lop}', { lop: em.lopCu })}</span>   // N193: lô nhiều lớp cũ — dòng em ghi lớp cũ
        : em.lopMoi ? <span className="lo-ngan">{em.tuan ? <b
 className={em.tuan !== tuanChinh ? 'lo-khac' : 'font-normal'}>{t('vào {tuan}', { tuan: em.tuan })}</b> : em.lopMoi}</span>
          : m ? <span className="lo-ngan"><span className="so">{m.dat}/{m.tong}<span className="font-normal text-dim"> {t('môn đạt')}</span></span>{m.truot.map((k) => <span key={k} className="lo-kn" title={t('chưa đạt')}>{k}</span>)}</span>
            : lyDo ? <span className="lo-ngan">{lyDo.chu}{lyDo.truot.map((k) => <span key={k} className="lo-kn" title={t('chưa đạt')}>{k}</span>)}</span> : null;
  return (
    <li className={`lo-hv ${mo ? 'mo' : ''} ${e.xong ? 'xong' : ''}`}>
      <div className="lo-hang">
        {coChon ? (
          <label className="lo-dau nut" title={t('Đưa vào Hoàn thành chung')}>
            <input type="checkbox" className="lo-chon" checked={chon} disabled={khoaChon} onChange={(ev) => onChon?.(ev.target.checked)} aria-label={t('Chọn {ten}', { ten: c.studentName })} />
          </label>
        ) : <DauEmBaoPh e={e} ten={c.studentName} coThe={em.coThe} bo={bo} onChan={() => { setChanDau(true); onMo(true); setTimeout(() => o.current?.focus(), 0); }} />}
        <button type="button" className="lo-dong" aria-expanded={mo} onClick={() => { setChanDau(false); onMo(!mo); }}>
          {kq && em.ma ? <span className="lo-ten-ma"><span className="lo-ten" title={c.studentName}>{c.studentName}</span><span className="lo-ma">{em.ma}</span></span>
            : <span className="lo-ten" title={c.studentName}>{c.studentName}</span>}{ngan}
          <svg aria-hidden viewBox="0 0 16 16" className="lo-chev"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
        </button>
      </div>
      {loi && <p role="alert" className="lo-loi">⚠ {loi}</p>}
      {mo && <ThanEmBaoPh e={e} em={em} ten={c.studentName} nguon={nguon} viecId={c.viecId!} goiY={goiY} oRef={o} onLe={onLe} onDaBo={() => onDoi(true)}
        noiDung={nds.length ? <KhoiNoiDung trongLo ds={nds} khongTich={khongTich} tich={nhieu && em.coThe && !e.xong} daBao={null} onTuyen={() => onLe?.()}
          onTich={(id, co) => setKhongTich((s0) => { const n = new Set(s0); if (co) n.delete(id); else n.add(id); return n; })} /> : undefined} />}
    </li>
  );
}
