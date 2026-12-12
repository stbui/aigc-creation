const fs=require("fs");
const file="scripts/smoke-payments.js";
const src=fs.readFileSync(file,"utf8");
const start=src.indexOf("  async function sandboxPay");
const end=src.indexOf("  async function payAndAssert");
if(start<0||end<0) throw new Error("anchor not found");
const body="  async function sandboxPay(order, scenario = 'success') {\n    /*\n     * 真实购买链路是 /payments/intent 先落 pending Payment（绑定实例），\n     * 再由站内模拟置为成功。退款按支付尝试的实例解析配置；跳过 intent\n     * 会得到一笔没有实例的流水，退款只能回落到 default 实例。\n     *\n     * providerId 只能传 C 端可见支付方式：intent 的 DTO 用 VISIBLE_PAYMENT_METHODS\n     * 校验，传 'sandbox' 会在进业务前被 400 打回。\n     */\n    const channels = await call('GET', '/payments/settings', null);\n    const sandboxVisible = (channels.data?.providers ?? []).some((p) => p.id === 'sandbox');\n    const intent = sandboxVisible\n      ? await call('POST', `/payments/${order.id}/intent`, TA, { providerId: 'sandbox' })\n      : await call('POST', `/payments/${order.id}/intent`, TA, {});\n    if (intent.code !== 0) return intent;\n    return call('POST', `/orders/${order.id}/pay`, TA, { scenario });\n  }";
fs.writeFileSync(file, src.slice(0,start) + body + "\n\n" + src.slice(end));
console.log("replaced", start, end);
