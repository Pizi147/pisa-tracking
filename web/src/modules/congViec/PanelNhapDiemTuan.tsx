import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { LuoiTrongPanel } from '../../ui/LuoiTrongPanel.tsx';
import { DauViecCongViec, KhungPanel } from '../../ui/KhungPanel.tsx';
import { chanViec } from './KhungViecChung.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { ChuLuu, dauViec } from '../../ui/KhuonViec.tsx';
import { useSession } from '../../lib/session.tsx';
import { KhoiPtHan } from '../../ui/KhoiPtHan.tsx';
import { ODoiCham, nhomDoiCham } from './ODoiCham.tsx';
import { OPtGhiDe } from './OPtGhiDe.tsx';
import { khoaChamTheoDoi, useTheoDoiViec } from './theoDoiViec.tsx';
import { gioVnNay } from './gioVn.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { duongCham, type Cham } from '../cham/LuoiChamLop.tsx';
import { LuoiNhung } from '../test/lichTest/LuoiNhung.tsx';
import { khopKn } from '../cham/LuoiFT.tsx';
import { demBaiViec, xongViecCham, KHOA_CHAM_SPEAKING, LOAI_HAN_CUA_VIEC, duongLichTest, emCuaViec, tuanLich, quyCheNhapDiem, kyHieuKyNang, laMtFt, laViecChamCheo, tenViecDu } from '@shared/domain/index.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { dich, t } from '@shared/i18n/index.ts';

/** Chân panel việc chấm: "Việc tiếp ›" (nổi bật khi đã đủ phần người xem); không có việc kế → không chân. */
/**
 * CV-4 (mockup v30 d1 · d2 · b2): KHỐI ĐẦU panel chấm — cùng khung `.kgv` của CV-2 (N113): Phụ trách · Hạn. Việc chấm có luồng riêng (lưới tự lưu) nên
 * không nút trạng thái (N105); hạn theo luật chấm (không bấm gia hạn ở đây). Theo dõi: việc chấm chưa có bản ghi giao việc — [XM] khop-khac.
 */
export function KhoiDauCham({ it, theoDoi, onTaiLai }: { it: Pick<WorkItem, 'key' | 'mine' | 'owner' | 'ownerId' | 'due' | 'nguoiGop'> & Partial<Pick<WorkItem, 'doiCham' | 'doiNguoi' | 'classId' | 'classCode' | 'con'>>; theoDoi?: ReactNode; onTaiLai?: () => void }) {
  const { session } = useSession();
  const pt = it.key === KHOA_CHAM_SPEAKING ? t('GV Speaking') : it.nguoiGop?.length ? it.nguoiGop.join(', ')
    : it.mine ? session?.user?.fullName ?? '' : it.owner ?? (it.ownerId === null ? t('Chưa có người') : '');
  /* N369: nhiều người gộp / "GV Speaking" không phải một tài khoản → chỉ chữ. */
  const ptId = it.key === KHOA_CHAM_SPEAKING || it.nguoiGop?.length ? null : it.mine ? session?.user?.id : it.ownerId;
  /* N225: bài đã thi mà GV lúc thi ≠ GV đang dạy, người xem đổi được → tên là ô bấm ▾ (máy chủ chỉ gửi `doiCham` khi bấm được). */
  const doi = nhomDoiCham(it as WorkItem);
  /* Đợt 7 · Việc 2 (N287 ③): Head / GĐCN / QT giao việc Nhập điểm cho BẤT KÌ AI (ô chọn chung, người liên quan lên đầu). PTA 22/12: việc CHƯA giao mà còn ô
     N225 (GV lúc thi ↔ đang dạy — máy chủ bỏ `doiCham` khi đã giao) → giữ ô N225 như cũ; giao ở cột Phụ trách của danh sách. "Về mặc định" → tên người theo luật ngay. */
  const [ptMoi, setPtMoi] = useState<{ ten: string | null } | null>(null);
  if (it.doiNguoi && !doi.length) return <KhoiPtHan pt={<OPtGhiDe it={{ doiNguoi: it.doiNguoi, ownerId: it.ownerId }} ten={ptMoi?.ten ?? pt}
    onDoi={(ten, macDinh) => { setPtMoi(ten !== null ? { ten } : macDinh ? { ten: macDinh } : null); if (ten === null) onTaiLai?.(); }} />} han={it.due} loaiHan={LOAI_HAN_CUA_VIEC.score ?? 'nhap-diem'} theoDoi={theoDoi} />;
  /* key theo nhóm: đổi việc → hộp mới; cùng việc đọc lại sau lưu → giữ trạng thái vừa chọn trong ô. */
  return <KhoiPtHan ptId={ptId} pt={doi.length ? <ODoiCham ptId={ptId} key={doi.map((m) => `${m.classId}|${m.kn}|${m.tuan}`).join(',')} ds={doi} chu={pt} onTaiLai={onTaiLai} /> : pt} han={it.due} loaiHan={LOAI_HAN_CUA_VIEC.score ?? 'nhap-diem'} theoDoi={theoDoi} />;
}
/** GOPY-CON-BAI: gọi `onDaLam` MỘT lần khi `xongViecCham` thành đúng; trả hàm đánh dấu "vừa lưu một ô". */
export function useXongViecCham(con: number | null | undefined, onDaLam: () => void): () => void {
  const [daLuu, setDaLuu] = useState(false);
  const daBao = useRef(false);
  useEffect(() => {
    if (!xongViecCham(daLuu, con) || daBao.current) return;
    daBao.current = true;
    onDaLam();
  }, [daLuu, con]);   // eslint-disable-line react-hooks/exhaustive-deps -- một lần khi hết bài
  return () => setDaLuu(true);
}
/** CV-4 (mockup d1 chân "✓ Đã lưu 15:40 · còn 5 / 11 bài"): chân trái — giờ lưu ô gần nhất (nếu có) + số bài còn của việc. */
export const chanTraiCham = (luc: string | null, dem: { con: number; tong: number } | null) => (luc || dem ? (
  <span className="text-[13px]">{luc && <ChuLuu tt="da" luc={luc} />}{dem && <span className="tabular-nums text-dim">{luc ? ' · ' : ''}{t('còn {con}/{tong} bài', dem)}</span>}</span>
) : null);
export const hetViec = (onTiep: (() => void) | null | undefined) => () => (onTiep ? { nhan: t('Việc tiếp ›'), onClick: onTiep } : null);

/**
 * NHẬP ĐIỂM THEO TUẦN THI (OV-13c, Q4; mockup OV-13 §3a): một dòng = một tuần thi của một người giữ việc, có thể nhiều lớp. Panel = lưới điểm của
 * tuần đó từng lớp (`LuoiNhung`, cùng lưới Lịch Test — luật chấm không đổi), lớp đầu mở sẵn. Danh sách lớp giữ như lúc mở: lớp vừa nhập xong
 * không biến khỏi panel khi Công việc tải lại.
 */
export function PanelNhapDiemTuan({ it, tuMo, onDong, onDaLam, onTiep, onTaiLai }: { it: WorkItem; tuMo: boolean; onDong: () => void; onDaLam: () => void; onTiep: (() => void) | null; onTaiLai?: () => void }) {
  const { homNay } = useNgayNghiepVu();
  const [lop] = useState(() => (it.con?.length ? it.con : [it]));
  /* R1-LUU-TIEP: hết bài của người xem ở một lớp → "Lớp tiếp: {mã} ›" (lớp kế của việc, theo thứ tự) mở lớp đó tại panel, con trỏ ô trống đầu;
     lớp cuối → "Việc tiếp ›". ponytail: lớp kế theo thứ tự, không đếm bài còn thiếu (dữ liệu từng lớp nằm trong `LuoiNhung`) — lớp kế đã xong thì hộp báo hết ngay. */
  const [conTro, setConTro] = useState<string | null>(null);
  const hetLop = (x: WorkItem) => () => {
    const ke = lop[lop.indexOf(x) + 1];
    if (!ke) return hetViec(onTiep)();
    return { nhan: t('Lớp tiếp: {lop} ›', { lop: ke.classCode ?? '' }), onClick: () => { setMo(new Set([ke.key])); setConTro(ke.key); } };
  };
  /* GD-3 (mockup v21 K2): một lớp → tiêu đề = tên việc ("Nhập điểm Listening, Reading"), dòng 2 "lớp · tuần · n bài", lưới ngay dưới (không hàng gập lớp). */
  const motLop = lop.length === 1;
  /* Mockup K2 dòng 2 "MB FT 104 · MT1 · W3 SEP · còn 4 / 10 bài": cùng URL lưới `LuoiNhung` đang đọc (`useApi` gộp GET đang bay / vừa xem) → 0 request thêm.
     Bài = ô kỹ năng của việc ở tuần thi này, sửa được; còn = `conThieuFt`. MT ghi khi cả lớp cùng một lượt. */
  /* TOC-PUT #7: chỉ NGHE bản của lưới (`chiNghe`) — lưới thay hàng vừa lưu tại chỗ thì số đếm theo, không tự tải lại cả lưới sau mỗi ô. */
  const dsLop = useApi<Cham>(motLop && lop[0].classId ? duongCham(lop[0].classId, { periodId: lop[0].periodId ?? null, kind: lop[0].kind ?? null }) : null, [motLop], { chiNghe: true }).data;
  const demBai = useMemo(() => {
    const x = lop[0]; const kns = x.kns ?? (x.kn ? [x.kn] : null);
    if (!dsLop?.ft || !it.tuanThi) return null;
    /* NT-SUA: `demBaiViec` — cùng bộ lọc với lưới (em của việc, không ngừng học) → "còn n / m" khớp dòng việc "n bài". */
    const o = demBaiViec(dsLop.ft.rows, { em: emCuaViec(x), tuan: it.tuanThi, cot: (s) => !kns || kns.some((k) => khopKn(s, k)) });
    if (!o.tong) return null;
    return { con: o.con, tong: o.tong, mt: o.mt.length === 1 ? `MT${o.mt[0]}` : null };
  }, [dsLop, it.tuanThi]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* A3-05: người xem không nhập được (CX) — tiêu đề "Điểm …", không mời "Nhập điểm"; lưới vẫn theo quyền máy chủ từng ô (chỉ xem). */
  const chiXem = !!useContext(DauViecCongViec)?.chiXem;
  /* CV-4 (mockup d1): tiêu đề "Nhập điểm · {lớp}", dòng phụ "tuần · lượt · L R" (kỹ năng viết tắt — chủ SP 01/12). Nhiều lớp: "Nhập điểm · {tuần}". */
  const [tieuDe] = useState(() => (motLop
    ? (chiXem ? t('Điểm · {lop}', { lop: it.classCode ?? '' }) : t('Nhập điểm · {lop}', { lop: it.classCode ?? '' }))
    : (chiXem ? t('Điểm · {tuan}', { tuan: it.tuanThi ? tuanLich(it.tuanThi) : '' }) : t('Nhập điểm · {tuan}', { tuan: it.tuanThi ? tuanLich(it.tuanThi) : '' }))));
  const [mo, setMo] = useState<ReadonlySet<string>>(() => new Set([lop[0].key]));
  /* PR Theo dõi việc: việc chấm một người, một lớp — ô Theo dõi + Nhật ký (một request khi mở). */
  const td = useTheoDoiViec('cham', motLop ? khoaChamTheoDoi(it.key) : null);
  /* NHẸ HƠN (v23 C1 chân "✓ Đã lưu 15:40 · 9 / 16 bài"): giờ lưu ô gần nhất (ô đang lưu / lỗi báo ngay tại ô — không lặp ở chân). */
  const [luc, setLuc] = useState<string | null>(null);
  /* GOPY-CON-BAI: một lớp — xong khi "còn" của việc về 0; nhiều lớp (không có số chung) — danh sách tải lại khi đóng panel, máy chủ quyết. */
  const baoLuu = useXongViecCham(motLop ? demBai?.con : null, onDaLam);
  const daLuu = () => { setLuc(gioVnNay()); baoLuu(); };
  const periodId = lop[0].periodId ?? null;
  /* Hạn + Phụ trách ở khối đầu (`KhoiDauCham`); dòng phụ vẫn là link Lịch Test (giữ thao tác mở lưới tuần). Lớp thường: nhãn lượt đã gồm tuần ("Final Test W3 SEP"). */
  /* Đợt 7 (bấm thử, K6): lưới chưa đọc / nhiều lượt trong lưới → lượt + kỹ năng theo trường của việc, như dòng ở danh sách (`luot` mt:n, `kns`). */
  const luotTuan = it.khung === 'thuong' ? dich(it.contextLabel ?? '') : [it.tuanThi ? tuanLich(it.tuanThi) : null, tenViecDu(it).dau ?? demBai?.mt].filter(Boolean).join(' · ');
  const knViec = it.kyNang ?? (it.kns?.length ? kyHieuKyNang(null, ...it.kns) : null);
  /* Nhiều lớp (N627): tuần ở tiêu đề, môn giống nhau ở dòng phụ — khối lớp chỉ ghi phần khác. */
  const tuanDau = it.tuanThi ? tuanLich(it.tuanThi) : '', monCua = (x: WorkItem) => dich(x.phu ?? x.reason);
  const monChung = !motLop && lop.every((x) => monCua(x) === monCua(lop[0])) ? monCua(lop[0]) : '';
  const nhanMon = (mon: string, chu: ReactNode) => (chiXem ? mon : <>{t('Môn của bạn')}: {chu}</>);
  const luotLop = (x: WorkItem) => dich(x.contextLabel ?? '').split(' · ').map((s) => (tuanDau ? s.replace(tuanDau, '') : s).trim()).filter(Boolean).join(' · ');
  const dau = dauViec({
    ngCanh: (<>
      <Link className="link" to={duongLichTest({ periodId })}>
        {motLop ? [luotTuan, knViec?.join(' ')].filter(Boolean).join(' · ') : `${t('{n} lớp', { n: new Set(lop.map((x) => x.classId)).size })} · ${t('{soBai} bài', { soBai: lop.reduce((n, x) => n + (x.soBai ?? 0), 0) })}`}
      </Link>{monChung && <span> · {nhanMon(monChung, monChung)}</span>}
    </>),
  });
  const luoiLop = (x: WorkItem, lopKhung: string) => (
    <LuoiTrongPanel className={lopKhung}>
      <LuoiNhung chiHv={emCuaViec(x)} classId={x.classId!} periodId={x.periodId ?? null} kind={x.kind ?? null} tuanDangXem={x.tuanThi ?? null} kn={x.kn ?? null}
                    hrefDayDu={duongLichTest({ classId: x.classId, periodId: x.periodId })} onDaLuu={daLuu} chiCot={x.kns ?? (x.kn ? [x.kn] : null)}
                    emCoBaiTuan={(!x.kind || laMtFt(x)) && !laViecChamCheo(x)}   /* chấm chéo: HV khác trong tuần là bài của GV khác */
                    /* OV-14b: lớp đầu (mở sẵn) cuộn ngang tới cột của việc + con trỏ ở ô trống đầu cột đó; lớp mở sau không giật trang. */
                    datConTro={(!tuMo && !!x.kn && x.key === lop[0].key) || x.key === conTro} onHet={hetLop(x)} />
    </LuoiTrongPanel>
  );
  const trai = chanTraiCham(luc, motLop ? demBai : null);
  const chan = chanViec({ onDong, onTiep, trai });
  return (
    /* PANEL-GON (v24): khung chung 720 (`rong="bang"` cùng cỡ panel việc). */
    <KhungPanel hd="nhap-diem" rong="bang" tieuDe={tieuDe} dau={dau} onDong={onDong} chan={chan} quyChe={quyCheNhapDiem({ thuong: it.khung === 'thuong', mt0: it.kind === 'mt0', tuanThi: it.tuanThi ?? null, homNay, han: it.due })}>
      <div className="pt-4"><KhoiDauCham it={it} theoDoi={td.o} onTaiLai={onTaiLai} /></div>
      {chiXem && <p className="m-0 pt-2 text-[13px] text-dim">{t('Chỉ xem · GV / Head nhập')}</p>}
      {motLop ? (
        /* PANEL-GON (v24 P1 · P2): một lớp → lưới ngay dưới đầu panel trong một khung viền (lớp · tuần · số bài đã ở đầu panel, không khối lớp lặp lại). */
        luoiLop(lop[0], 'luoi-trong-panel luoi-khung mt-4')
      ) : (
      /* NHẸ HƠN (v23 C1 `.kl` → `.pc-kl` ở index.css): MỖI LỚP MỘT KHỐI — đầu khối nổi (nền surface-2, vạch nhấn trái, mã lớp 16 / 700) · đợt + tuần · kỹ năng của bạn · số bài.
         Bấm đầu khối gập / mở (giữ: lưới chỉ tải khi mở — không thêm request). Không cắt chữ, xuống dòng khi chật. */
      <ul className="m-0 grid list-none gap-2 p-0 pt-3">
        {lop.map((x) => {
          const dangMo = mo.has(x.key);
          const mon = monChung ? '' : monCua(x), luotX = luotLop(x);
          return (
            <li key={x.key} className="pc-kl">
              <button type="button" aria-expanded={dangMo} onClick={() => setMo((s) => { const n = new Set(s); if (dangMo) n.delete(x.key); else n.add(x.key); return n; })}
                className="pc-kl-dau">
                <MuiChev mo={dangMo} cl="text-faint" />
                <span className="pc-kl-ma">{x.classCode}</span>
                <span className="pc-kl-meta">
                  {luotX && <span>{luotX}</span>}
                  {mon && <span>{nhanMon(mon, <b>{mon}</b>)}</span>}
                  <span>{t('{soBai} bài', { soBai: x.soBai ?? 0 })}</span>
                </span>
              </button>
              {dangMo && luoiLop(x, 'luoi-trong-panel px-2 pb-2')}
            </li>
          );
        })}
      </ul>
      )}
      {td.nhatKy && <div className="pt-4">{td.nhatKy}</div>}
    </KhungPanel>
  );
}
