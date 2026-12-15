import { Camera, Check, Image, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle, Badge, Card, CardContent, CardHeader, CardTitle } from './components';

const FEATURES = [
  { icon: ShieldCheck, title: '商品细节锁定', desc: '外形、材质、颜色和 LOGO 按商品图保持一致。' },
  { icon: Users, title: '人物设定可控', desc: '从人物气质、肤色、年龄到互动方式自由组合。' },
  { icon: Camera, title: '一键生成套图', desc: '一次生成 1–4 套，适合广告投放和内容测试。' },
];

export function ExamplePanel() {
  return (
    <div className="flex min-h-full flex-col gap-4 rounded-[var(--radius-panel)] bg-card p-4">
      <header>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">电商内容</Badge>
          <span className="text-xs text-muted-foreground">真人商品代言图</span>
        </div>
        <h2 className="m-0 text-base leading-6 font-bold text-foreground">让真人自然地使用你的商品</h2>
        <p className="mt-1.5 mb-0 max-w-2xl text-xs leading-5 text-muted-foreground">
          上传商品图，选择人物与场景设定，一键生成适合广告、种草和详情页使用的代言画面。
        </p>
      </header>

      <Card>
        <CardHeader className="gap-1">
          <CardTitle className="text-sm">示例效果</CardTitle>
          <p className="m-0 text-xs leading-5 text-muted-foreground">商品与人物自然互动的代言图示例。</p>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          <figure className="m-0 overflow-hidden rounded-lg border border-border bg-muted/30">
            <img
              src="/endorsement-image/product-endorsement.webp"
              alt="商品代言图示例"
              className="block max-h-[420px] w-full object-contain"
              loading="lazy"
            />
            <figcaption className="border-t border-border px-3 py-2 text-xs leading-5 text-muted-foreground">
              示例图片
            </figcaption>
          </figure>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-1">
          <CardTitle className="text-sm">功能特点</CardTitle>
          <p className="m-0 text-xs leading-5 text-muted-foreground">商品作为主参考，人物参考图只影响气质与姿势。</p>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="mb-2 flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Icon aria-hidden />
                </div>
                <h3 className="m-0 text-xs font-semibold text-foreground">{item.title}</h3>
                <p className="mt-1.5 mb-0 text-xs leading-5 text-muted-foreground">{item.desc}</p>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-1">
          <CardTitle className="text-sm">推荐使用方式</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          <div className="flex gap-3 rounded-lg border border-border bg-background p-3">
            <Image className="mt-0.5 shrink-0 text-primary" aria-hidden />
            <div><h3 className="m-0 text-xs font-semibold text-foreground">商品图</h3><p className="mt-1 mb-0 text-xs leading-5 text-muted-foreground">尽量上传正面、侧面和 LOGO 细节，最多 6 张。</p></div>
          </div>
          <div className="flex gap-3 rounded-lg border border-border bg-background p-3">
            <Sparkles className="mt-0.5 shrink-0 text-primary" aria-hidden />
            <div><h3 className="m-0 text-xs font-semibold text-foreground">人物参考图</h3><p className="mt-1 mb-0 text-xs leading-5 text-muted-foreground">可选 1 张，只参考人物气质、姿势和构图关系。</p></div>
          </div>
        </CardContent>
      </Card>

      <Alert>
        <Check aria-hidden />
        <AlertTitle>使用边界</AlertTitle>
        <AlertDescription>请使用你有权使用的商品与人物素材。未填写配图文案时，画面保持留白。</AlertDescription>
      </Alert>
    </div>
  );
}
