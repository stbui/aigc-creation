import { Controller, Get } from '@nestjs/common';

import { AigcLabelService } from './aigc-label.service';

/**
 * C 端公开的角标展示参数。
 *
 * 只回「播放器角标要画成什么样」的几个字段：图片的角标已烙进像素，
 * 视频没有内嵌能力（无 ffmpeg），只能由前端按同一份文案补显式标识。
 * 位图与几何不需要，也不应该外发。
 */
@Controller('aigc-label')
export class AigcLabelController {
  constructor(private readonly label: AigcLabelService) {}

  @Get()
  publicSpec() {
    return this.label.publicSpec();
  }
}
