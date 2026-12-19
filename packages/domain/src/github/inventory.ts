import type { GitHubTreeEntry } from '../ports/github';

/** Bump when a repository must be read again although its commit is the same (new or changed classifications). */
export const INVENTORY_VERSION = 1;

/** Caps for ingestion (P1.6). Content is fetched only for small text files. */
export const INVENTORY_LIMITS = {
  maxFiles: 300,
  maxContentFiles: 60,
  maxFileBytes: 256 * 1024,
  maxContentBytes: 64 * 1024,
  maxTotalContentBytes: 2 * 1024 * 1024,
};

export type Classification =
  | 'readme'
  | 'license'
  | 'governance'
  | 'contributing'
  | 'code_of_conduct'
  | 'security'
  | 'privacy'
  | 'manifest'
  | 'lockfile'
  | 'container'
  | 'ci'
  | 'deployment_doc'
  | 'docs'
  | 'test'
  /** A file that usually holds passwords or keys. Only its name is kept; never read, published or sent to the AI. */
  | 'secret_file';

// Matched per path segment / basename, never with open-ended patterns over the whole path (ReDoS-safe).
const EXCLUDED_DIRS = new Set([
  'node_modules',
  'vendor',
  'vendored',
  'third_party',
  'dist',
  'build',
  'out',
  'target',
  'coverage',
  '.git',
  '.next',
  '.venv',
  'venv',
  '__pycache__',
  'generated',
  'gen',
  '.turbo',
]);
const SECRET_NAMES =
  /^(\.env(\.[\w.-]*)?|id_(rsa|dsa|ecdsa|ed25519)(\.pub)?|\.npmrc|\.pypirc|credentials(\.json)?|secrets?\.(ya?ml|json))$/i;
/** The subset worth warning about: excludes templates like .env.example and public halves like .crt or .pub. */
const LEAKED_NAMES =
  /^(\.env(\.(local|production|prod|staging|live)|\.[\w-]+\.local)?|id_(rsa|dsa|ecdsa|ed25519)|\.pypirc|credentials\.json|secrets\.json)$/i;
const LEAKED_EXT = new Set(['pem', 'key', 'p12', 'pfx', 'jks', 'keystore']);
const SAMPLE_DIRS = new Set([
  'fixtures',
  '__fixtures__',
  'testdata',
  'example',
  'examples',
  'sample',
  'samples',
]);
const SECRET_EXT = new Set(['pem', 'key', 'p12', 'pfx', 'crt', 'cer', 'der', 'jks', 'keystore']);
const BINARY_EXT = new Set([
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'ico',
  'svg',
  'pdf',
  'zip',
  'gz',
  'tgz',
  'tar',
  '7z',
  'rar',
  'jar',
  'war',
  'exe',
  'dll',
  'so',
  'dylib',
  'bin',
  'wasm',
  'mp3',
  'mp4',
  'mov',
  'avi',
  'woff',
  'woff2',
  'ttf',
  'otf',
  'eot',
  'psd',
  'sqlite',
  'db',
]);
const MANIFESTS =
  /^(package\.json|requirements(-\w+)?\.txt|pyproject\.toml|setup\.py|setup\.cfg|Pipfile|go\.mod|Cargo\.toml|pom\.xml|build\.gradle(\.kts)?|composer\.json|Gemfile|mix\.exs|pubspec\.yaml|Package\.swift)$/;
const LOCKFILES =
  /^(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|poetry\.lock|Pipfile\.lock|go\.sum|Cargo\.lock|composer\.lock|Gemfile\.lock|pubspec\.lock|bun\.lockb?|npm-shrinkwrap\.json|uv\.lock|pdm\.lock|mix\.lock|Package\.resolved)$/;
const K8S_DIRS = new Set(['helm', 'k8s', 'kubernetes']);
const TEST_DIRS = new Set(['test', 'tests', '__tests__', 'spec', 'e2e']);

/** Pure: which bucket a path falls into, or null if it is not part of the inventory. */
export function classifyPath(path: string): Classification | null {
  const segments = path.split('/');
  const base = segments.at(-1)!;
  const dirs = segments.slice(0, -1).map((d) => d.toLowerCase());
  const dot = base.lastIndexOf('.');
  const ext = dot > 0 ? base.slice(dot + 1).toLowerCase() : '';
  if (
    (LEAKED_NAMES.test(base) || LEAKED_EXT.has(ext)) &&
    base !== 'debug.keystore' && // Android's shared debug key, public by design
    !dirs.some((d) => EXCLUDED_DIRS.has(d) || TEST_DIRS.has(d) || SAMPLE_DIRS.has(d))
  )
    return 'secret_file';
  if (
    dirs.some((d) => EXCLUDED_DIRS.has(d)) ||
    SECRET_NAMES.test(base) ||
    SECRET_EXT.has(ext) ||
    BINARY_EXT.has(ext)
  )
    return null;
  const top = dirs.length === 0 || (dirs.length === 1 && ['.github', 'doc', 'docs'].includes(dirs[0]!));
  const doc = ['md', 'txt', 'rst', 'html', 'htm'].includes(ext);
  if (LOCKFILES.test(base)) return 'lockfile';
  if (MANIFESTS.test(base) || ext === 'csproj') return 'manifest';
  if (/^readme(\.\w+)?$/i.test(base) && top) return 'readme';
  if (/^(license|licence|copying|notice)([.-][\w.-]+)?$/i.test(base) && top) return 'license';
  if (/^governance(\.\w+)?$/i.test(base)) return 'governance';
  if (/^contributing(\.\w+)?$/i.test(base)) return 'contributing';
  if (/^code[_-]of[_-]conduct(\.\w+)?$/i.test(base)) return 'code_of_conduct';
  if (/^security(\.\w+)?$/i.test(base)) return 'security';
  if (doc && /privacy|data[_-]?protection|gdpr/i.test(base)) return 'privacy';
  if (
    /^(dockerfile|containerfile)(\.[\w-]+)?$/i.test(base) ||
    /^(docker-)?compose(\.[\w-]+)?\.ya?ml$/i.test(base)
  )
    return 'container';
  if ((ext === 'yml' || ext === 'yaml') && dirs.some((d) => K8S_DIRS.has(d))) return 'container';
  if (
    ((ext === 'yml' || ext === 'yaml') && dirs[0] === '.github' && dirs[1] === 'workflows') ||
    ['.gitlab-ci.yml', 'Jenkinsfile', 'azure-pipelines.yml'].includes(path) ||
    path === '.circleci/config.yml'
  )
    return 'ci';
  if (['md', 'rst', 'txt'].includes(ext) && /deploy|install|setup|self[_-]?host|operations|admin/i.test(base))
    return 'deployment_doc';
  if (dirs[0] === 'doc' || dirs[0] === 'docs') {
    if (['md', 'mdx', 'rst', 'txt'].includes(ext)) return 'docs';
  }
  if (dirs.some((d) => TEST_DIRS.has(d))) return 'test';
  return null;
}

const wantsContent = (c: Classification) => c !== 'lockfile' && c !== 'test' && c !== 'secret_file';
const PRIORITY: Classification[] = [
  'secret_file',
  'license',
  'readme',
  'security',
  'code_of_conduct',
  'contributing',
  'governance',
  'privacy',
  'manifest',
  'container',
  'ci',
  'lockfile',
  'deployment_doc',
  'docs',
  'test',
];

/** Pure: picks the inventory under the caps, decisive files first so they survive truncation. */
export function selectInventory(entries: GitHubTreeEntry[], limits = INVENTORY_LIMITS) {
  const ranked = entries
    .map((e) => ({ ...e, classification: classifyPath(e.path) }))
    .filter((e): e is GitHubTreeEntry & { classification: Classification } => e.classification !== null)
    // Lockfiles are often large; only their presence matters, so the size cap is for files we read.
    .filter((e) => e.size <= limits.maxFileBytes || !wantsContent(e.classification))
    .sort(
      (a, b) =>
        PRIORITY.indexOf(a.classification) - PRIORITY.indexOf(b.classification) ||
        a.path.split('/').length - b.path.split('/').length ||
        a.path.localeCompare(b.path),
    )
    .slice(0, limits.maxFiles);
  let files = 0;
  let bytes = 0;
  return ranked.map((e) => {
    const fetchContent =
      wantsContent(e.classification) &&
      e.size <= limits.maxContentBytes &&
      files < limits.maxContentFiles &&
      bytes + e.size <= limits.maxTotalContentBytes;
    if (fetchContent) {
      files++;
      bytes += e.size;
    }
    return { ...e, fetchContent };
  });
}
