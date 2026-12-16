import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { auditNamedImports, PROJECT_ROOT } from '../../../test/namedImportAudit';
import { SOURCE_TOOL_GROUPS, SOURCE_TOOL_MAP, SOURCE_TOOLS } from '../constants';
import { createDefaultValues, isSourceVisible, validateSourceTool } from '../utils';

describe('source tool module imports', () => {
  it('resolves each internal named import', () => {
    expect(auditNamedImports([resolve(PROJECT_ROOT, 'src/pages/source-tools')])).toEqual([]);
  });
});

describe('source tool catalog', () => {
  it('contains the requested 53 unique routes across three groups', () => {
    expect(SOURCE_TOOLS).toHaveLength(53);
    expect(new Set(SOURCE_TOOLS.map((tool) => tool.slug)).size).toBe(53);
    expect(SOURCE_TOOL_GROUPS.map((group) => group.items.length)).toEqual([13, 19, 21]);
    expect(SOURCE_TOOL_MAP.size).toBe(53);
    SOURCE_TOOLS.forEach((tool) => {
      expect(tool.uploads.length).toBeGreaterThan(0);
      expect(tool.steps.length).toBeGreaterThan(0);
      expect(tool.groups.flatMap((group) => group.fields).every((field) => field.id && field.label)).toBe(true);
      expect(tool.uploads.every((slot) => slot.max === undefined || slot.max > 0)).toBe(true);
    });
  });

  it('shows conditional fields only when their controlling option matches', () => {
    const config = SOURCE_TOOL_MAP.get('photo-style-transfer');
    expect(config).toBeDefined();
    const values = createDefaultValues(config!);
    expect(isSourceVisible(config!.groups[0].fields[2].visibleWhen, values)).toBe(false);
    expect(isSourceVisible(config!.groups[0].fields[2].visibleWhen, { ...values, style: '自定义' })).toBe(true);
  });

  it('validates required uploads locally without creating a task', () => {
    const config = SOURCE_TOOL_MAP.get('ai-edit')!;
    const values = createDefaultValues(config);
    expect(validateSourceTool(config, {}, values)['upload-source']).toContain('上传');
  });
});
