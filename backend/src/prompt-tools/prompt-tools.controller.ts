import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { RateLimit } from '../common/rate-limit.guard';
import { PromptToolsService, type PromptToolResult } from './prompt-tools.service';
import { PolishPromptDto } from './dto/polish-prompt.dto';
import { ImageToPromptDto } from './dto/image-to-prompt.dto';

/**
 * 提示词工具接口 —— AI 润色 / 图片转提示词。
 *
 * ## 鉴权
 *
 * 挂 JwtAuthGuard: 线上实拍这两个入口未登录时弹登录框, 不放匿名调用。
 * (「从素材库导入」同理。)
 *
 * ## 错误语义
 *
 * 没有可用文本线路 / 上游全部失败 → `50201` + 面向用户的通用文案, **不回落**。
 * 上游失败的具体原因（基址没配 / 令牌无效 / 超时）只写进程日志与调用记录，
 * 不返回给前台用户。
 */
@Controller('prompt-tools')
@UseGuards(JwtAuthGuard)
// 两个入口都会触发真实文本/多模态上游调用；按用户限流，避免同一账号刷成本。
@RateLimit({ name: 'prompt-tools', scope: 'user', limit: 20, windowSec: 60 })
export class PromptToolsController {
  constructor(private readonly service: PromptToolsService) {}

  /** AI 润色 */
  @Post('polish')
  async polish(@CurrentUser() user: AuthUser, @Body() dto: PolishPromptDto): Promise<PromptToolResult> {
    return this.service.polish(dto.text, dto.textOnly ?? false, user.id);
  }

  /** 图片转提示词 */
  @Post('image-to-prompt')
  async imageToPrompt(
    @CurrentUser() user: AuthUser,
    @Body() dto: ImageToPromptDto,
  ): Promise<PromptToolResult> {
    return this.service.imageToPrompt(user.id, dto.assetId, dto.extra);
  }
}
