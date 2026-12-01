import { NumberStepper } from '../../ui';
import { SC_COUNT_ROW, SC_COUNT_LABEL, SC_COUNT_LABEL_SMALL } from './shoppableCarouselClasses';

/**
 * 生成张数步进器。
 *
 * 位置对齐线上实拍实拍：步进器在左栏**最底部、主按钮的正上方**，
 * 而不是配置卡片里的一项 —— 线上实拍的「张数 热门图文多为 6 张 − 6 +」
 * 与「生成带货图文」按钮同属提交区（`docs/design/web/shoppable-carousel-design.md` §4）。
 *
 * 区间由页面按后端 `GET /shoppable-carousel/templates` 的 `countRange`
 * 下发（线上实拍实测 6–10：减号在下界禁用、加号在上界禁用），
 * 组件自己不持有区间常量，避免与后端漂移。
 */
export function ShoppableCarouselStepper({
  count,
  min,
  max,
  onCountChange,
}: {
  count: number;
  min: number;
  max: number;
  onCountChange: (value: number) => void;
}) {
  return (
    <div className={SC_COUNT_ROW}>
      <span className={SC_COUNT_LABEL}>
        张数
        {/* 线上实拍原文「热门图文多为 6 张」; 本站底栏同一行还放了高级设置入口,
            全量文案会被挤成省略号, 故收成同义的短版。 */}
        <small className={SC_COUNT_LABEL_SMALL}>多为 6 张</small>
      </span>
      <NumberStepper
        label="张数"
        inputLabel="生成张数"
        value={count}
        min={min}
        max={max}
        onChange={onCountChange}
      />
    </div>
  );
}
