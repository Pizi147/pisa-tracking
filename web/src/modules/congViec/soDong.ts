/** Đợt 93 (N635): so hai bản của một bình luận theo DÒNG (dãy dòng chung dài nhất), dòng bỏ đứng trước dòng thêm. */
export type DongSo = { k: 'giu' | 'bo' | 'them'; chu: string };
export function soDong(cu: string, moi: string): DongSo[] {
  const a = cu.split('\n'), b = moi.split('\n');
  /* d[i][j] = số dòng chung của a[i…] và b[j…]. ponytail: O(dòng cũ × dòng mới); bình luận trần vài nghìn ký tự nên tối đa vài trăm dòng. */
  const d = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  const ra: DongSo[] = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { ra.push({ k: 'giu', chu: a[i] }); i++; j++; }
    else if (i < a.length && (j === b.length || d[i + 1][j] >= d[i][j + 1])) ra.push({ k: 'bo', chu: a[i++] });
    else ra.push({ k: 'them', chu: b[j++] });
  }
  return ra;
}
