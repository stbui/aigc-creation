import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { CreditService } from './credit.service';
import { CreditLedgerQueryDto, CreditLotsQueryDto } from './dto';

/** C 端积分接口: 用户查自己的余额、批次与流水 */
@Controller('credits')
@UseGuards(JwtAuthGuard)
export class CreditsController {
  constructor(private readonly credit: CreditService) {}

  /** 余额总览 (B-49): 顶导展示用 */
  @Get('balance')
  balance(@CurrentUser() user: AuthUser) {
    return this.credit.balanceOf(user.id);
  }

  /** 批次明细 (B-50) */
  @Get('lots')
  lots(@CurrentUser() user: AuthUser, @Query() query: CreditLotsQueryDto) {
    return this.credit.lotsOf(user.id, query.includeExpired ?? true);
  }

  /** 流水查询 (B-51，支持 limit/offset 分页与 type/direction/businessType 筛选) */
  @Get('ledger')
  ledger(@CurrentUser() user: AuthUser, @Query() query: CreditLedgerQueryDto) {
    return this.credit.ledgerOf(user.id, query.limit ?? 50, {
      offset: query.offset ?? 0,
      type: query.type,
      direction: query.direction,
      businessType: query.businessType,
    });
  }
}
