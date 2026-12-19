import { describe, expect, it } from 'vitest';
import { classifyPath } from '../github/inventory';
import { CHECKS } from './checks';
import type { AssessmentInput } from './types';

const input = (repo: Record<string, string> | null): AssessmentInput => {
  const all = Object.entries(repo ?? {}).map(([path, content]) => ({
    path,
    sha: path,
    classification: classifyPath(path)!,
    content,
  }));
  return {
    project: {
      category: null,
      summary: null,
      problem: null,
      intendedUsers: null,
      license: null,
      dpgIntent: null,
      sdgs: [],
    },
    repo: repo && {
      fullName: 'o/r',
      commitSha: 'c',
      files: all.filter((f) => f.classification !== 'secret_file'),
      secretFiles: all.filter((f) => f.classification === 'secret_file'),
    },
    answers: [],
  };
};
const run = (id: string, repo: Record<string, string> | null) => {
  const o = CHECKS[id]!(input(repo));
  return o.applicable === false ? 'N/A' : o.status;
};
const PKG = '{"dependencies": {"next": "16"}}';

describe('security basics', () => {
  it('flags secret files without naming them outside private evidence', () => {
    const o = CHECKS['I8.no_secret_files']!(input({ 'apps/api/.env': 'KEY=1' }));
    expect(o.status).toBe('NOT_MET');
    expect(o.evidence).toMatchObject([{ path: 'apps/api/.env', visibility: 'PRIVATE' }]);
    expect(JSON.stringify([o.findings, o.gaps, o.actions])).not.toContain('apps/api');
    expect(run('I8.no_secret_files', { 'README.md': '' })).toBe('MET');
  });

  it('wants a lockfile only for packages that have one', () => {
    const id = 'I8.locked_versions';
    expect(run(id, { 'package.json': PKG })).toBe('NOT_MET');
    expect(run(id, { 'package.json': PKG, 'pnpm-lock.yaml': '' })).toBe('MET');
    expect(run(id, { 'package.json': PKG, 'yarn.lock': '', 'go.mod': 'require x v1' })).toBe('PARTIAL');
    expect(run(id, { 'package.json': '{"name": "empty", "dependencies": {}}' })).toBe('N/A');
    expect(run(id, { 'pom.xml': '<project/>' })).toBe('N/A');
  });

  it('wants tests that run on changes', () => {
    const id = 'I8.tests_on_change';
    const ci = '.github/workflows/ci.yml';
    expect(run(id, { 'package.json': PKG })).toBe('NOT_MET');
    expect(run(id, { 'package.json': PKG, [ci]: 'on: push\nrun: pnpm test' })).toBe('MET');
    expect(run(id, { 'package.json': PKG, [ci]: 'on: push\nrun: deploy' })).toBe('PARTIAL');
    expect(run(id, { 'package.json': PKG, [ci]: 'on: workflow_dispatch\nrun: pnpm test' })).toBe('PARTIAL');
    expect(run(id, { 'README.md': '' })).toBe('N/A');
  });

  it('wants a contact in the SECURITY file', () => {
    const id = 'I8.security_contact';
    expect(run(id, { 'package.json': PKG })).toBe('NOT_MET');
    expect(run(id, { 'package.json': PKG, 'SECURITY.md': 'Be careful' })).toBe('PARTIAL');
    expect(run(id, { 'package.json': PKG, 'SECURITY.md': 'Write to security@example.org' })).toBe('MET');
  });

  it('asks nothing of a project without a repository', () => {
    for (const id of Object.keys(CHECKS).filter((x) => x.startsWith('I8.')))
      expect(run(id, null)).toBe('N/A');
  });
});
