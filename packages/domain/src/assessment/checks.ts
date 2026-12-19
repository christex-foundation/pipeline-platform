import { APPROVED_LICENSES, detectSpdx } from './spdx';
import type { AssessmentInput, EvidenceRef, RepoFile, RuleOutcome } from './types';

/** Pure deterministic checks, keyed by rule id. Same input → same output (reproducible per commit). */
type Check = (i: AssessmentInput) => RuleOutcome;

export const fileRef = (i: AssessmentInput, f: RepoFile, excerpt?: string): EvidenceRef => ({
  ref: `repo:${f.path}`,
  sourceType: 'REPO_FILE',
  path: f.path,
  sha: f.sha,
  commitSha: i.repo?.commitSha,
  excerpt: excerpt?.slice(0, 300),
  visibility: 'PUBLIC',
});
const files = (i: AssessmentInput, cls: string, rootOnly = false) =>
  (i.repo?.files ?? []).filter((f) => f.classification === cls && (!rootOnly || !f.path.includes('/')));
const noRepo = (what: string): RuleOutcome => ({
  status: 'NOT_MET',
  gaps: ['No repository is connected'],
  actions: [`Connect the project's GitHub repository so Raydr can check ${what}.`],
  evidence: [],
});
const outcome = (
  status: RuleOutcome['status'],
  findings: string,
  evidence: EvidenceRef[],
  gaps: string[] = [],
  actions: string[] = [],
): RuleOutcome => ({
  status,
  confidence: 'high',
  findings,
  evidence,
  gaps,
  actions,
});

const CONTACT = /@[\w-]+\.\w|https?:\/\/\S/;
const notForThisRepo = (rationale: string): RuleOutcome => ({
  status: 'NOT_ASSESSED',
  gaps: [],
  actions: [],
  evidence: [],
  applicable: false,
  rationale,
});
const NO_REPO = 'Checked once a repository is connected.';
const NO_CODE = 'No code packages found in the repository.';
const baseOf = (f: RepoFile) => f.path.split('/').at(-1)!;
/**
 * Package managers that write a lockfile: the manifest, what in it means there are packages to lock, the lockfiles.
 * shortcut: one lockfile anywhere covers every manifest of its kind (workspaces); match by folder if a repository
 * with several unrelated projects gets a pass it shouldn't.
 */
const LOCKABLE: [manifest: RegExp, uses: RegExp, locks: RegExp][] = [
  [
    /^package\.json$/,
    /"(dev|peer|optional)?dependencies"\s*:\s*\{\s*"/i,
    /^(package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?)$/,
  ],
  [/^pyproject\.toml$/, /dependencies/, /^(poetry|uv|pdm)\.lock$/],
  [/^Pipfile$/, /packages/, /^Pipfile\.lock$/],
  [/^go\.mod$/, /\brequire\b/, /^go\.sum$/],
  [/^Cargo\.toml$/, /dependencies/, /^Cargo\.lock$/],
  [/^composer\.json$/, /"require/, /^composer\.lock$/],
  [/^Gemfile$/, /^\s*gem\b/m, /^Gemfile\.lock$/],
  [/^mix\.exs$/, /deps/, /^mix\.lock$/],
  [/^pubspec\.yaml$/, /dependencies/, /^pubspec\.lock$/],
];

export const CHECKS: Record<string, Check> = {
  'I1.sdg_selected': (i) =>
    i.project.sdgs.length > 0
      ? outcome(
          'MET',
          `${i.project.sdgs.length} SDG(s) selected.`,
          i.project.sdgs.map((s) => ({
            ref: `form:sdg:${s.sdgId}`,
            sourceType: 'PROJECT_PROFILE',
            visibility: 'PUBLIC',
          })),
        )
      : outcome(
          'NOT_MET',
          'No SDG selected.',
          [],
          ['No SDG selected'],
          ['Select the SDGs your project advances on the project profile.'],
        ),

  'I2.license_file_present': (i) => {
    if (!i.repo) return noRepo('the license file');
    const lic = files(i, 'license', true);
    return lic.length
      ? outcome(
          'MET',
          `License file found: ${lic.map((f) => f.path).join(', ')}.`,
          lic.map((f) => fileRef(i, f)),
        )
      : outcome(
          'NOT_MET',
          'No license file at the repository root.',
          [],
          ['No LICENSE file'],
          ['Add a LICENSE file at the repository root.'],
        );
  },

  'I2.license_approved': (i) => {
    if (!i.repo) return noRepo('the license');
    const lic = files(i, 'license', true).filter((f) => f.content);
    if (!lic.length)
      return outcome(
        'NOT_MET',
        'No readable license file.',
        [],
        ['License could not be read'],
        ['Add a standard license text to LICENSE.'],
      );
    const found = lic.map((f) => ({ f, id: detectSpdx(f.content!) }));
    const approved = found.filter((x) => x.id && APPROVED_LICENSES.has(x.id));
    if (approved.length)
      return outcome(
        'MET',
        `Approved open license detected: ${[...new Set(approved.map((x) => x.id))].join(', ')}.`,
        approved.map((x) => fileRef(i, x.f, x.id!)),
      );
    const ids = found.map((x) => x.id).filter(Boolean);
    return ids.length
      ? outcome(
          'NOT_MET',
          `Detected license (${ids.join(', ')}) is not on the approved list.`,
          found.map((x) => fileRef(i, x.f)),
          ['License not approved'],
          [
            'Relicense under an OSI-approved (software), Creative Commons (content) or Open Data Commons (data) license.',
          ],
        )
      : {
          ...outcome(
            'HUMAN_VERIFICATION_REQUIRED',
            'License text not recognised; a reviewer must confirm it.',
            found.map((x) => fileRef(i, x.f)),
          ),
          confidence: 'low',
        };
  },

  'I4.core_dependencies_listed': (i) => {
    if (!i.repo) return noRepo('dependency manifests');
    const m = files(i, 'manifest');
    return m.length
      ? outcome(
          'MET',
          `Dependency manifests found: ${m
            .slice(0, 5)
            .map((f) => f.path)
            .join(', ')}.`,
          m.slice(0, 10).map((f) => fileRef(i, f)),
        )
      : outcome(
          'NOT_MET',
          'No dependency manifest found.',
          [],
          ['Dependencies are not declared'],
          ['Declare dependencies in a standard manifest (package.json, requirements.txt, go.mod…).'],
        );
  },

  'I5.readme_present': (i) => {
    if (!i.repo) return noRepo('the README');
    const readme = files(i, 'readme', true)[0];
    if (!readme)
      return outcome(
        'NOT_MET',
        'No README at the repository root.',
        [],
        ['No README'],
        ['Add a README explaining what the project does and how to use it.'],
      );
    const text = readme.content ?? '';
    const headings = (text.match(/^#{1,3}\s+\S/gm) ?? []).length;
    return text.length >= 500 && headings >= 2
      ? outcome('MET', `README with ${headings} sections.`, [fileRef(i, readme)])
      : outcome(
          'PARTIAL',
          'README is present but thin.',
          [fileRef(i, readme)],
          ['README lacks substance'],
          ['Expand the README: purpose, installation, usage and contribution sections.'],
        );
  },

  'I9c.code_of_conduct': (i) => {
    if (!i.repo) return noRepo('the code of conduct');
    const coc = files(i, 'code_of_conduct')[0];
    if (!coc)
      return outcome(
        'NOT_MET',
        'No code of conduct found.',
        [],
        ['No CODE_OF_CONDUCT'],
        ['Adopt a code of conduct (e.g. Contributor Covenant) with a reporting contact.'],
      );
    const text = coc.content ?? '';
    const contact = CONTACT.test(text);
    return contact
      ? outcome('MET', 'Code of conduct with a reporting contact.', [fileRef(i, coc)])
      : outcome(
          'PARTIAL',
          'Code of conduct has no reporting contact.',
          [fileRef(i, coc)],
          ['No reporting contact'],
          ['Add a working reporting email or form to the code of conduct.'],
        );
  },

  'I8.no_secret_files': (i) => {
    if (!i.repo) return notForThisRepo(NO_REPO);
    const found = i.repo.secretFiles ?? [];
    // Names stay in private evidence only: gaps and actions are copied into tasks.
    return found.length
      ? outcome(
          'NOT_MET',
          `${found.length} file(s) that usually hold passwords or keys are in the repository. Raydr has not opened them.`,
          found.slice(0, 20).map((f) => ({ ...fileRef(i, f), visibility: 'PRIVATE' as const })),
          ['Password or key files are in the code'],
          ['Remove them, add them to .gitignore, and replace every password or key they held.'],
        )
      : outcome('MET', 'No password or key files found by name.', []);
  },

  'I8.locked_versions': (i) => {
    if (!i.repo) return notForThisRepo(NO_REPO);
    const locks = files(i, 'lockfile');
    const used = LOCKABLE.map(([manifest, uses, lock]) => ({
      manifests: files(i, 'manifest').filter((f) => manifest.test(baseOf(f)) && uses.test(f.content ?? '')),
      locks: locks.filter((f) => lock.test(baseOf(f))),
    })).filter((x) => x.manifests.length);
    if (!used.length) return notForThisRepo('No packages found that need a lockfile.');
    const open = used.filter((x) => !x.locks.length).flatMap((x) => x.manifests);
    return open.length
      ? outcome(
          open.length === used.flatMap((x) => x.manifests).length ? 'NOT_MET' : 'PARTIAL',
          `No lockfile for ${open
            .slice(0, 5)
            .map((f) => f.path)
            .join(', ')}.`,
          open.slice(0, 10).map((f) => fileRef(i, f)),
          ['Package versions are not locked'],
          ['Commit the lockfile your package manager writes.'],
        )
      : outcome(
          'MET',
          'Package versions are locked.',
          used.flatMap((x) => x.locks.slice(0, 3).map((f) => fileRef(i, f))),
        );
  },

  'I8.tests_on_change': (i) => {
    if (!i.repo) return notForThisRepo(NO_REPO);
    if (!files(i, 'manifest').length) return notForThisRepo(NO_CODE);
    const ci = files(i, 'ci');
    const testing = ci.filter(
      (f) =>
        /\b(tests?|pytest|vitest|jest|tox|rspec|phpunit|ctest)\b/i.test(f.content ?? '') &&
        // A GitHub workflow may run only on a schedule or by hand; other systems run on every push by default.
        (!f.path.startsWith('.github/') || /\b(push|pull_request)\b/.test(f.content ?? '')),
    );
    if (testing.length)
      return outcome(
        'MET',
        'Automated tests are set up to run on changes.',
        testing.slice(0, 5).map((f) => fileRef(i, f)),
      );
    return ci.length
      ? outcome(
          'PARTIAL',
          'Automation is set up, but no test step that runs on every change was found.',
          ci.slice(0, 5).map((f) => fileRef(i, f)),
          ['No tests found in the automation'],
          ['Add a step that runs your tests on every push or pull request.'],
        )
      : outcome(
          'NOT_MET',
          'No automation found that runs on changes.',
          [],
          ['Tests do not run automatically'],
          ['Run your tests on every push or pull request, for example with GitHub Actions.'],
        );
  },

  'I8.security_contact': (i) => {
    if (!i.repo) return notForThisRepo(NO_REPO);
    if (!files(i, 'manifest').length) return notForThisRepo(NO_CODE);
    const doc = files(i, 'security').find((f) => /^security(\.(md|txt|rst|adoc))?$/i.test(baseOf(f)));
    if (!doc)
      return outcome(
        'NOT_MET',
        'No SECURITY file found.',
        [],
        ['No way to report a security problem'],
        ['Add a SECURITY.md that says where to report a security problem in private.'],
      );
    return CONTACT.test(doc.content ?? '')
      ? outcome('MET', 'There is a way to report a security problem.', [fileRef(i, doc)])
      : outcome(
          'PARTIAL',
          'The SECURITY file has no contact.',
          [fileRef(i, doc)],
          ['No contact in the SECURITY file'],
          ['Add an email or link for reporting a security problem in private.'],
        );
  },
};
