import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from './components';
import {
  ArrowRight,
  Camera,
  Check,
  ImagePlus,
  Layers3,
  Package,
  Shirt,
  Sparkles,
} from 'lucide-react';

const FEATURE_ITEMS = [
  {
    icon: Shirt,
    title: '按单品拆图',
    description: '勾选上衣、下装、鞋履等单品，每件单独生成一张，适合上架与 SKU 使用。',
  },
  {
    icon: Camera,
    title: '保留实拍细节',
    description: '以同款不同角度或细节图辅助补全，重点保留面料、印花、褶皱、五金与 Logo。',
  },
  {
    icon: Layers3,
    title: '自由安排展示',
    description: '支持平铺俯拍、衣架悬挂和隐形人台，并可按需要输出搭配拼版。',
  },
];

const SCENE_ITEMS = [
  { icon: Package, title: '新品上架', description: '把买家秀或街拍中的单品整理成统一商品图。' },
  { icon: Camera, title: '买家秀复用', description: '从真实穿搭中提取可上架的单品展示素材。' },
  { icon: ImagePlus, title: 'SKU 补图', description: '快速补齐正面、背面或被遮挡区域的单品视图。' },
  { icon: Sparkles, title: '搭配内容', description: '输出整套 OOTD 拼版，用于搭配推荐和内容配图。' },
];

const WORKFLOW_ITEMS = [
  { label: '上传穿搭图', description: '最多 3 张同款不同角度或细节图' },
  { label: '选择单品与展示方式', description: '勾选需要提取的单品，决定呈现形式与布光' },
  { label: '生成并继续加工', description: '结果可继续进入 AI 抠图、商品主图或 SKU 图' },
];

export function ExamplePanel() {
  return (
    <div className="flex min-h-full flex-col gap-4 rounded-[var(--radius-panel)] bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">服饰电商</Badge>
            <span className="text-xs text-muted-foreground">实拍素材整理工具</span>
          </div>
          <h2 className="m-0 text-base leading-6 font-bold text-foreground">把穿搭实拍整理成可用商品图</h2>
          <p className="mt-1.5 mb-0 max-w-2xl text-xs leading-5 text-muted-foreground">
            从模特图、买家秀或街拍中提取指定单品，统一展示方式与底色，减少重新拍摄和手工整理成本。
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="gap-1">
          <CardTitle className="text-sm">功能特点</CardTitle>
          <p className="m-0 text-xs leading-5 text-muted-foreground">适合需要从真实穿搭中整理商品素材的场景。</p>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          {FEATURE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="mb-2 flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Icon aria-hidden />
                </div>
                <h3 className="m-0 text-xs font-semibold text-foreground">{item.title}</h3>
                <p className="mt-1.5 mb-0 text-xs leading-5 text-muted-foreground">{item.description}</p>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-1">
          <CardTitle className="text-sm">适用场景与用途</CardTitle>
          <p className="m-0 text-xs leading-5 text-muted-foreground">根据目标选择输出形式：单品图用于上架，拼版用于搭配内容。</p>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          {SCENE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex min-w-0 gap-3 rounded-lg border border-border bg-background p-3">
                <Icon className="mt-0.5 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0">
                  <h3 className="m-0 text-xs font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-1 mb-0 text-xs leading-5 text-muted-foreground">{item.description}</p>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-1">
          <CardTitle className="text-sm">配套工作流</CardTitle>
          <p className="m-0 text-xs leading-5 text-muted-foreground">从实拍素材到电商成图，按需衔接后续工具。</p>
        </CardHeader>
        <CardContent className="grid gap-2 md:grid-cols-3">
          {WORKFLOW_ITEMS.map((item, index) => (
            <div key={item.label} className="flex min-w-0 items-start gap-2">
              <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {index + 1}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="m-0 text-xs font-semibold text-foreground">{item.label}</h3>
                <p className="mt-1 mb-0 text-xs leading-5 text-muted-foreground">{item.description}</p>
              </div>
              {index < WORKFLOW_ITEMS.length - 1 && (
                <ArrowRight className="mt-1 hidden shrink-0 text-muted-foreground md:block" aria-hidden />
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Alert>
        <Check aria-hidden />
        <AlertTitle>使用边界</AlertTitle>
        <AlertDescription>
          生成模型不直接输出透明底 PNG；需要透明底时，先生成商品图，再进入「AI 抠图」处理。配图文案只使用你填写的内容，留空则保持画面留白。
        </AlertDescription>
      </Alert>
    </div>
  );
}
