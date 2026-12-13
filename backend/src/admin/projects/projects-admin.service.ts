import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AppError } from '../../common/app.exception';
import { runBatch } from '../../common/batch';
import { buildPage, paginate, type PageQueryInput } from '../../common/dto/page-query.dto';
import type { ProjectListQueryDto } from './dto/projects.dto';

export interface ProjectListQueryInput extends PageQueryInput {
  keyword?: string;
  email?: string;
  from?: Date;
  to?: Date;
  ownerId?: string;
}

@Injectable()
export class ProjectsAdminService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ProjectListQueryInput | ProjectListQueryDto) {
    const page = buildPage(query, ['createdAt', 'name'], 'createdAt:desc');
    const where: Record<string, unknown> = { deletedAt: null };
    if (query.keyword) where.name = { contains: query.keyword };
    if (query.ownerId) where.ownerId = query.ownerId;
    if (query.email) where.owner = { email: { contains: query.email } };
    if (query.from || query.to) {
      where.createdAt = {
        ...(query.from ? { gte: query.from } : {}),
        ...(query.to ? { lte: query.to } : {}),
      };
    }

    const [items, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip: page.skip,
        take: page.take,
        orderBy: page.orderBy,
        include: {
          owner: { select: { id: true, email: true, name: true } },
          _count: { select: { assets: true, tasks: true } },
        },
      }),
      this.prisma.project.count({ where }),
    ]);

    return paginate(
      items.map((project) => ({
        id: project.id,
        name: project.name,
        ownerId: project.ownerId,
        ownerEmail: project.owner.email,
        ownerName: project.owner.name,
        assetCount: project._count.assets,
        taskCount: project._count.tasks,
        createdAt: project.createdAt,
      })),
      total,
      page,
    );
  }

  async create(name: string, ownerId: string) {
    const owner = await this.prisma.user.findUnique({
      where: { id: ownerId },
      select: { id: true, status: true },
    });
    if (!owner || owner.status !== 'active') {
      throw new AppError(40001, '所属用户不存在或不可用', 400);
    }
    return this.prisma.project.create({ data: { name: name.trim(), ownerId } });
  }

  async update(id: string, name: string) {
    const project = await this.prisma.project.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!project) throw new AppError(40400, '项目不存在', 404);
    return this.prisma.project.update({ where: { id }, data: { name: name.trim() } });
  }

  async batch(ids: string[], action: 'delete') {
    return runBatch(ids, (id) => {
      if (action !== 'delete') throw new AppError(40001, '不支持的项目批量动作', 400);
      return this.remove(id);
    });
  }

  async remove(id: string, moveAssetsTo?: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      select: {
        id: true,
        ownerId: true,
        deletedAt: true,
        _count: { select: { assets: true, tasks: true } },
      },
    });
    if (!project) throw new AppError(40400, '项目不存在', 404);
    if (project.deletedAt) {
      return {
        id,
        hard: false,
        deprecatedHard: true as const,
        deletedAt: project.deletedAt,
        movedAssets: 0,
        retained: { assets: project._count.assets, tasks: project._count.tasks },
      };
    }

    const targetId = moveAssetsTo?.trim() || undefined;
    if (project._count.assets > 0 && !targetId) {
      throw new AppError(40901, '项目下还有素材，请选择迁移目标项目', 409);
    }
    if (targetId === id) throw new AppError(40001, '迁移目标不能是当前项目', 400);

    const deletedAt = new Date();
    let movedAssets = 0;
    await this.prisma.$transaction(async (tx) => {
      if (project._count.assets > 0 && targetId) {
        const target = await tx.project.findFirst({
          where: { id: targetId, ownerId: project.ownerId, deletedAt: null },
          select: { id: true },
        });
        if (!target) throw new AppError(40001, '迁移目标项目不存在或不可用', 400);
        const moved = await tx.asset.updateMany({
          where: { projectId: id, ownerId: project.ownerId },
          data: { projectId: targetId },
        });
        movedAssets = moved.count;
      }
      await tx.project.update({ where: { id }, data: { deletedAt } });
    });

    return {
      id,
      hard: false,
      deprecatedHard: true as const,
      deletedAt,
      movedAssets,
      retained: {
        assets: Math.max(0, project._count.assets - movedAssets),
        tasks: project._count.tasks,
      },
    };
  }
}
