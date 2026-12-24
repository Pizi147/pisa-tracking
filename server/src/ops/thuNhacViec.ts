/**
 * THƯ NHẮC VIỆC 7 GIỜ SÁNG THỨ HAI (Đợt 15 — N361, N368 ③, khung v59 `thu`). Netlify gọi hàm `thu-nhac` theo LICH_THU_NHAC (giờ UTC = 07:00 – 07:55 thứ Hai
 * giờ VN); mỗi lượt làm tiếp những người chưa có dòng `thu_nhac` của tuần, nên hết giờ giữa chừng hay chạy lặp đều không gửi hai lần.
 * Đổi lịch thì sửa CẢ hằng số này lẫn `netlify.toml` (phép kiểm so hai chỗ).
 *
 * Việc trong thư = "Của tôi" của trang Công việc, đếm bằng CHÍNH `donViDem` của badge — số quá hạn trong thư bằng số trên web. Chỉ có tên việc, HV, lớp, hạn:
 * tiêu đề việc PA mang cả nội dung PA nên không đưa vào thư. Log chỉ có số đếm và mã người.
 */
import { db, isInitialised } from '../db.ts';
import { demoToday, gioNay } from '../demoConfig.ts';
import { cauHinhThu, diaChiWeb } from '../moiTruong.ts';
import { can, loadPrincipal } from '../permissions.ts';
import { EMAIL_SUFFIX } from '../platform/accounts.ts';
import { xoaNhoHan } from '../platform/cauHinh.ts';
import { quenNhoCauHinh } from '../platform/cauHinhCaseSos.ts';
import { guiThu, khungThu, type Thu } from '../platform/guiThu.ts';
import { trongBoNho } from '../platform/nguCanhRequest.ts';
import { addDays, nowIso } from '../util.ts';
import { NHOM_VIEC_TVV, myWork, type WorkItem } from '../worklist/mywork.ts';
import { tenNhomNhac } from '../../../shared/domain/chuong.ts';
import { ngayNgan } from '../../../shared/domain/display.ts';
import { daQuaHan, soHanGio } from '../../../shared/domain/hienThiNgay.ts';
import { laChaSos, laViecChamCheo, tachViec } from '../../../shared/domain/gopViec.ts';
import { PERMISSIONS } from '../../../shared/domain/people.ts';
import { donViDem, laDuyetHanVh, laTheoDoiBc, tenNganViec } from '../../../shared/domain/tongQuan.ts';
import { mondayOfDate } from '../../../shared/domain/week.ts';

export const LICH_THU_NHAC = '*/5 0 * * 1';
/** Netlify cắt hàm định kỳ ở giây 30: giây 20 thôi nhận người mới, thư đang gửi (≤ 8 giây) còn kịp xong. */
const HAN_LUOT_MS = 20_000;
/** Gửi cùng lúc mấy thư: đợi Gmail từng thư một thì mỗi lượt chỉ kịp vài người. */
const GUI_CUNG_LUC = 5;
const TOI_DA_DONG = 15;

export type DongThu = { ten: string; o: string; due: string | null; /** N326: giờ của hạn — chỉ để chia nhóm và xếp, không in vào thư. */ gio?: string | null };
type HaiNhom<T> = { quaHan: T[]; tuanNay: T[] };

/** Dòng "Của tôi" của web → dòng trong thư, đúng đơn vị đếm của badge. Bỏ việc web không tính là việc phải làm (chấm chéo chung, duyệt hạn, dòng theo dõi). */
export function dongThu(dong: readonly WorkItem[]): DongThu[] {
  return dong.filter((d) => d.mine && !laViecChamCheo(d) && !laDuyetHanVh(d) && !laTheoDoiBc(d)).flatMap((d) => {
    const dv = donViDem([d]);
    /* Dòng gộp đếm một: giữ tên dòng gộp ("Kết quả PA · 2 HV"), hạn là hạn gấp nhất. Đếm nhiều: từng việc con. */
    return dv.length === 1 ? [{ ...d, due: dv[0].due, gio: dv[0].gio }] : dv;
  }).map((d) => {
    const gop = !!d.con?.length && !laChaSos(d);
    /* N376 ③: tên như trang Công việc — tên ngắn của dòng, không có thì tên loại việc; việc được giao giữ tên người giao đặt. */
    const ten = d.group === 'mgmt' ? tachViec(d).ten : d.ten ?? tenNganViec(d) ?? tenNhomNhac(d);
    const monBanGiao = /^Bàn giao môn (.+?)(?: · |$)/.exec(d.tieuDe)?.[1];
    const mt = /^mt:(\d+)$/.exec(d.luot ?? '')?.[1];   // hai kỳ, hai bài Writing của cùng HV không ra hai dòng giống hệt nhau
    const kn = d.kn === 'writing1' ? ['W1'] : d.kn === 'writing2' ? ['W2'] : d.kyNang ?? [];
    return {
      ten: [ten, ...(mt && !/\bMT\d/.test(ten) ? [`MT${mt}`] : []), ...(monBanGiao ? [monBanGiao] : kn)].join(' '),
      o: (gop ? [d.classCode, d.actionLabel] : [d.studentId !== null ? d.studentName : null, d.classCode]).filter(Boolean).join(' · '),
      due: d.due, gio: d.gio ?? null,
    };
  });
}

/** Quá hạn = trước hôm nay, hoặc hôm nay mà đã qua giờ hạn (N326); tuần này = hôm nay tới Chủ nhật; việc không hạn và việc tuần sau không vào thư. Hạn sớm đứng trước (thư cắt ở TOI_DA_DONG). */
export function chiaViec<T extends { due: string | null; gio?: string | null }>(ds: readonly T[], homNay: string, luc = '00:00'): HaiNhom<T> {
  const chuNhat = addDays(mondayOfDate(homNay), 6);
  const xep = [...ds].sort((a, b) => soHanGio(a.due, a.gio, b.due, b.gio));
  const qua = (d: T) => daQuaHan(d.due, d.gio, homNay, luc);
  return {
    quaHan: xep.filter(qua),
    tuanNay: xep.filter((d) => d.due && !qua(d) && d.due <= chuNhat),
  };
}

/** Cùng lời gọi với `/my-work` "Của tôi" (vai không có khu Công việc: chỉ việc TVV). Bộ nhớ đọc như một lượt GET — không có thì chậm gấp sáu. */
export function viecCuaThu(userId: number, homNay: string): HaiNhom<DongThu> {
  return trongBoNho(() => {
    const p = loadPrincipal(userId);
    const kq = myWork(p, can(p, PERMISSIONS.WORK_VIEW, { anyScope: true }) ? { nguoi: 'toi' } : { nguoi: 'toi', chiNhom: NHOM_VIEC_TVV }) as { dong?: WorkItem[] };
    return chiaViec(dongThu(kq.dong ?? []), homNay, gioNay());
  });
}

const MA_HTML: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const thoat = (s: string) => s.replace(/[&<>"']/g, (c) => MA_HTML[c]);
const motDong = (s: string) => s.replace(/\s+/g, ' ').trim();

export function thuNhac(toi: string, v: HaiNhom<DongThu>, diaChi: string): Thu {
  const nhom = ([['Quá hạn', v.quaHan, '#9b2c1f'], ['Tuần này', v.tuanNay, '#1a2133']] as const).filter(([, ds]) => ds.length);
  const link = diaChi && `${diaChi}/cong-viec`;
  const o = (chu: string, kieu = '') => `<td style="padding:8px 12px 8px 0;border-top:1px solid #e4e8f0;vertical-align:top;${kieu}">${thoat(motDong(chu))}</td>`;
  const html = nhom.map(([ten, ds, mau]) => `<h3 style="margin:0 0 8px;font-size:14px;line-height:20px;font-weight:600;color:${mau}">${ten}</h3>`
    + `<table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 16px;font:14px/20px 'Be Vietnam Pro',Arial,sans-serif;color:#1a2133">${ds.slice(0, TOI_DA_DONG).map((d) =>
      `<tr>${o(d.ten, 'font-weight:600;width:38%')}${o(d.o)}${o(ngayNgan(d.due), `padding-right:0;text-align:right;white-space:nowrap;color:${mau}`)}</tr>`).join('')}</table>`
    + (ds.length > TOI_DA_DONG ? `<p style="margin:-8px 0 16px;color:#444d63">và ${ds.length - TOI_DA_DONG} việc nữa</p>` : '')).join('')
    + (link && `<a href="${thoat(link)}" style="display:inline-block;padding:8px 16px;border-radius:8px;background:#273c8f;color:#fff;font-weight:600;text-decoration:none">Mở Công việc</a>`);
  const chu = [
    ...nhom.map(([ten, ds]) => [ten, ...ds.slice(0, TOI_DA_DONG).map((d) => `- ${[d.ten, d.o, ngayNgan(d.due)].map(motDong).filter(Boolean).join(' · ')}`),
      ...(ds.length > TOI_DA_DONG ? [`và ${ds.length - TOI_DA_DONG} việc nữa`] : [])].join('\n')),
    ...(link ? [`Mở Công việc: ${link}`] : []),
  ].join('\n\n');
  const tieuDe = [v.quaHan.length && `${v.quaHan.length} việc quá hạn`, v.tuanNay.length && `${v.tuanNay.length} việc đến hạn tuần này`].filter(Boolean).join(', ');
  return { toi, tieuDe, chu, html: khungThu(html) };
}

/** `conLai` = người chưa làm xong tuần này (kể cả người gửi hỏng) — lượt sau làm tiếp; khác 0 ở lượt cuối là có người không nhận được thư. */
export type KetQuaThuNhac = { tuan: string; gui: number; khongViec: number; loi: number; conLai: number; boQua: 'chua-khoi-tao' | 'thu-tat' | null; ms: number };

/** `o` chỉ cho phép kiểm: rút hạn lượt, thay chỗ gửi. */
export async function guiThuNhac(o: { hanMs?: number; gui?: typeof guiThu } = {}): Promise<KetQuaThuNhac> {
  const batDau = Date.now();
  const homNay = demoToday(), tuan = mondayOfDate(homNay);
  const kq: KetQuaThuNhac = { tuan, gui: 0, khongViec: 0, loi: 0, conLai: 0, boQua: null, ms: 0 };
  if (!isInitialised()) return { ...kq, boQua: 'chua-khoi-tao' };
  if (!cauHinhThu().bat) return { ...kq, boQua: 'thu-tat' };
  xoaNhoHan(); quenNhoCauHinh();   // lambda ấm giữ cấu hình cũ (như `chotVangDinhKy`)
  const gui = o.gui ?? guiThu, diaChi = diaChiWeb();
  const conGio = () => Date.now() - batDau < (o.hanMs ?? HAN_LUOT_MS);
  const nguoi = db().prepare(`SELECT u.id, u.email FROM users u
    WHERE u.status = 'active' AND u.approval_state = 'approved' AND u.deleted_at IS NULL AND substr(u.email, -length(?1)) = ?1
      AND EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.status = 'active')
      AND NOT EXISTS (SELECT 1 FROM thu_nhac n WHERE n.user_id = u.id AND n.tuan = ?2)
    ORDER BY u.id`).all(EMAIL_SUFFIX, tuan) as { id: number; email: string }[];
  const giuCho = db().prepare('INSERT OR IGNORE INTO thu_nhac (user_id, tuan, luc, so_viec) VALUES (?, ?, ?, ?)');
  const loi = (id: number, e: any) => { kq.loi += 1; console.error(`[thu-nhac] người ${id}: ${e?.details?.code ?? e?.code ?? e?.name ?? 'KHONG_RO'}`); };

  const lam = async ({ id, email }: { id: number; email: string }) => {
    try {
      const v = viecCuaThu(id, homNay), n = v.quaHan.length + v.tuanNay.length;
      /* Giữ chỗ TRƯỚC khi gửi: hai lượt chạy chồng nhau thì chỉ một lượt gửi. */
      if (!giuCho.run(id, tuan, nowIso(), n).changes) return;
      if (!n) { kq.khongViec += 1; return; }
      try { await gui(thuNhac(email, v, diaChi)); kq.gui += 1; } catch (e) {
        db().prepare('DELETE FROM thu_nhac WHERE user_id = ? AND tuan = ?').run(id, tuan);
        throw e;
      }
    } catch (e) { loi(id, e); }
  };
  let i = 0;
  while (i < nguoi.length && conGio()) {
    const lo: Promise<void>[] = [];
    while (lo.length < GUI_CUNG_LUC && i < nguoi.length && conGio()) lo.push(lam(nguoi[i++]));
    await Promise.all(lo);
  }
  return { ...kq, conLai: nguoi.length - i + kq.loi, ms: Date.now() - batDau };
}
