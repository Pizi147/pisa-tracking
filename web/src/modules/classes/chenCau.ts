/**
 * Chèn / Hoàn tác câu tham khảo vào ô nhận xét (N587). "Hoàn tác" chỉ có ở dòng ĐÃ bấm Chèn và chỉ gỡ câu nút đó chèn: chữ GV tự gõ trùng câu thì không đụng.
 * Nhớ theo dòng: chỗ chèn và số lần câu đó đã có sẵn trong ô trước khi chèn.
 */
export type DaChen = { p: number; truoc: number; chen: string };
/** Lệnh thay đoạn `a`…`b` của ô bằng `chu`. */
export type LenhO = { a: number; b: number; chu: string };

const dem = (v: string, c: string) => v.split(c).length - 1;
/** Câu do dòng này chèn còn trong ô (xoá tay, Ctrl + Z thì hết; làm lại thì có). */
export const conChen = (v: string, x: DaChen | undefined, chen: string): boolean => !!x && x.chen === coCham(chen) && dem(v, x.chen) > x.truoc;
/** Đợt 79b: câu tham khảo thiếu dấu kết câu thì chèn kèm dấu chấm, để không dính vào câu sau. */
const coCham = (c: string) => (/[.!?…]["'”’)\]]*\s*$/.test(c) ? c : `${c.trimEnd()}.`);

export function lenhChen(v: string, p: number, cau: string): LenhO & { nho: DaChen } {
  const chen = coCham(cau);
  const dau = p && !/\s/.test(v[p - 1]) ? ' ' : '', cuoi = p < v.length && !/\s/.test(v[p]) ? ' ' : '';
  return { a: p, b: p, chu: dau + chen + cuoi, nho: { p: p + dau.length, truoc: dem(v, chen), chen } };
}

/** Gỡ lần xuất hiện gần chỗ đã chèn nhất, cùng dấu cách đã thêm. Gọi khi `conChen`. */
export function lenhGo(v: string, x: DaChen): LenhO {
  let a = v.indexOf(x.chen);
  for (let i = a; i >= 0; i = v.indexOf(x.chen, i + 1)) if (Math.abs(i - x.p) < Math.abs(a - x.p)) a = i;
  let b = a + x.chen.length;
  if (a && v[a - 1] === ' ' && (b === v.length || /\s/.test(v[b]))) a--;
  else if ((!a || /\s/.test(v[a - 1])) && v[b] === ' ') b++;
  return { a, b, chu: '' };
}

/** Quên một dòng vừa gỡ; dòng khác cùng câu chèn sau nó nay có ít đi một bản đứng trước. */
export function boNho(kho: Map<string, DaChen>, k: string): void {
  const bo = kho.get(k);
  kho.delete(k);
  for (const x of kho.values()) if (bo && x.chen === bo.chen && x.truoc > bo.truoc) x.truoc--;
}
