import { tenGon } from '@shared/domain/congViecNhe.ts';

/** Tên người ở dòng việc: ghi đủ; đang mở khung việc thì tên đệm + tên gọi (N524). Hai bản đổi nhau bằng CSS (`.co-pn` · `.ten-du` / `.ten-gon`). */
export function TenGon({ ten }: { ten: string }) {
  const gon = tenGon(ten);
  return gon === ten ? <>{ten}</> : <><span className="ten-du">{ten}</span><span className="ten-gon">{gon}</span></>;
}
