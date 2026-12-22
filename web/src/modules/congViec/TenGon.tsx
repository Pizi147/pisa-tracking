import { tenGon } from '@shared/domain/congViecNhe.ts';

/** Tên người ở dòng việc: danh sách rộng ghi đủ, danh sách gọn (đang mở việc) ghi tên đệm + tên gọi. Hai bản đổi nhau bằng CSS theo bề ngang danh sách (`.ten-du` / `.ten-gon`). */
export function TenGon({ ten }: { ten: string }) {
  const gon = tenGon(ten);
  return gon === ten ? <>{ten}</> : <><span className="ten-du">{ten}</span><span className="ten-gon">{gon}</span></>;
}
