import { describe, expect, it } from 'vitest';

import { projectFormSchema, toProjectInput } from './utils';

function issuePaths(values: { name: string; ownerId: string }, creating: boolean): string[] {
  const result = projectFormSchema({ creating }).safeParse(values);
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]));
}

describe('projectFormSchema', () => {
  it('项目名称必填', () => {
    expect(issuePaths({ name: '   ', ownerId: 'u1' }, true)).toContain('name');
  });

  it('新建要求选择归属用户', () => {
    expect(issuePaths({ name: '项目', ownerId: '' }, true)).toContain('ownerId');
  });

  it('编辑只改名称，不校验归属用户', () => {
    expect(issuePaths({ name: '项目', ownerId: '' }, false)).not.toContain('ownerId');
  });
});

describe('toProjectInput', () => {
  it('名称去空白，归属用户仅新建时提交', () => {
    expect(toProjectInput({ name: '  项目 A  ', ownerId: 'u1' }, true)).toEqual({
      name: '项目 A',
      ownerId: 'u1',
    });
    expect(toProjectInput({ name: '项目 A', ownerId: 'u1' }, false)).toEqual({
      name: '项目 A',
      ownerId: '',
    });
  });
});
