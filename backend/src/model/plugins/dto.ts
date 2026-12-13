/** 插件后台入参 DTO。 */
import { IsBoolean } from 'class-validator';

export class PluginUpdateBodyDto {
  /** 必填：缺省时按「启用」处理会让一次误发的 PATCH 把停用插件放出来 */
  @IsBoolean() enabled: boolean;
}
