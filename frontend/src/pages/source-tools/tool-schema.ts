import { SCHEMA_TOOLS_IMAGE } from './SCHEMA_TOOLS_IMAGE';
import { SCHEMA_TOOLS_MODEL } from './SCHEMA_TOOLS_MODEL';
import { SCHEMA_TOOLS_POD } from './SCHEMA_TOOLS_POD';
import type { SchemaTool } from './schema-types';

/** 49 个目标站工具的本地表单 schema（按模特图 / 图片 POD / 图片工具分组）。 */
export const SCHEMA_TOOL_MAP: Record<string, SchemaTool> = {
  ...SCHEMA_TOOLS_MODEL,
  ...SCHEMA_TOOLS_POD,
  ...SCHEMA_TOOLS_IMAGE,
};

export function getSchemaTool(slug: string): SchemaTool | undefined {
  return SCHEMA_TOOL_MAP[slug];
}
