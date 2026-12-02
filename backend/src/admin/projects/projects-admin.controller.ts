import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { RequirePermission } from '../admin.decorator';
import { PERMISSIONS } from '../permissions';
import { ProjectsAdminService } from './projects-admin.service';
import {
  CreateAdminProjectDto,
  ProjectBatchDto,
  ProjectListQueryDto,
  UpdateAdminProjectDto,
} from './dto/projects.dto';

@Controller('admin')
export class ProjectsAdminController {
  constructor(private readonly projects: ProjectsAdminService) {}

  @Get('projects')
  @RequirePermission(PERMISSIONS.projectRead)
  list(@Query() query: ProjectListQueryDto) {
    return this.projects.list(query);
  }

  @Post('projects')
  @RequirePermission(PERMISSIONS.projectWrite)
  create(@Body() dto: CreateAdminProjectDto) {
    return this.projects.create(dto.name, dto.ownerId);
  }

  @Patch('projects/:id')
  @RequirePermission(PERMISSIONS.projectWrite)
  update(@Param('id') id: string, @Body() dto: UpdateAdminProjectDto) {
    return this.projects.update(id, dto.name);
  }

  @Post('projects/batch')
  @RequirePermission(PERMISSIONS.projectDelete)
  batch(@Body() dto: ProjectBatchDto) {
    return this.projects.batch(dto.ids, dto.action);
  }

  @Delete('projects/:id')
  @RequirePermission(PERMISSIONS.projectDelete)
  remove(@Param('id') id: string, @Query('moveAssetsTo') moveAssetsTo?: string) {
    return this.projects.remove(id, moveAssetsTo);
  }
}
