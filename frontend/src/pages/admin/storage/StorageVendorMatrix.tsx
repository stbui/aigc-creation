import { VENDOR_META, VENDOR_ORDER } from './constants';

const THUMB_PARAM: Record<string, string> = {
  aliyun: 'image/resize,w_<n>',
  tencent: 'imageMogr2/thumbnail/!<n>x',
  qiniu: 'imageView2/2/w/<n>',
};

/**
 * 厂商差异的内容区（配置参考 → 厂商差异）。
 *
 * 对齐后端 `cloud-vendors.ts` / `image-process.ts`：Region、访问域名、
 * 签名落点与缩略图语法，不写营销话术。
 */
export function StorageVendorMatrix() {
  return (
    <div>
      <p className="text-[12px] leading-4 text-muted-foreground">
        切换厂商只改变签名、域名与图片处理语法，不改对象 key 与已有文件。
      </p>
      <div className="mt-3 overflow-hidden rounded-[6px] border border-border">
        <table className="w-full border-collapse text-left text-[12px]">
          <thead>
            <tr className="bg-surface-muted text-ink-faint">
              <th scope="col" className="px-3 py-2 font-medium">厂商</th>
              <th scope="col" className="px-3 py-2 font-medium">官方 SDK / 缩略图</th>
              <th scope="col" className="px-3 py-2 font-medium">Region</th>
              <th scope="col" className="px-3 py-2 font-medium">对外访问域名</th>
              <th scope="col" className="px-3 py-2 font-medium">私有签名落点</th>
            </tr>
          </thead>
          <tbody>
            {VENDOR_ORDER.map((vendor) => {
              const meta = VENDOR_META[vendor];
              return (
                <tr key={vendor} className="border-t border-border-row align-top">
                  <th scope="row" className="px-3 py-2.5 font-semibold text-foreground">
                    {meta.label}
                  </th>
                  <td className="px-3 py-2.5">
                    <code className="font-mono text-[12px] text-foreground">{meta.sdk}</code>
                    <div className="mt-0.5 font-mono text-[12px] text-muted-foreground">
                      {THUMB_PARAM[vendor]}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-muted-foreground">{meta.regionText}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{meta.domainText}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{meta.signatureText}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2.5 text-[12px] leading-4 text-muted-foreground">
        缩略图只缩不放，原图保持不变；表达式与签名一起生成，私有桶不能手工拼接参数。
      </p>
    </div>
  );
}
