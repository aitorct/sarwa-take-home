// Checks that the project's conventions fail lint: module boundaries, translated strings,
// right-to-left styles, restricted imports, and what the workspace's packages may import. It writes
// sample files into a small copy of the app's module layout and the packages in a temporary folder,
// and lints them once with the real ESLint CLI and config.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '../../..');
// ESLint's package exports don't include its CLI, so the test runs the installed file.
const ESLINT_BIN = path.join(REPO_ROOT, 'node_modules', 'eslint', 'bin', 'eslint.js');

// The app's modules that sample files import.
const MODULES = {
  'apps/mobile/tsconfig.json': JSON.stringify({
    compilerOptions: { jsx: 'react-jsx', paths: { '@/*': ['./src/*'] } },
  }),
  'apps/mobile/src/app/_layout.tsx': 'export default function Layout() {\n  return null;\n}\n',
  'apps/mobile/src/features/markets/index.ts': 'export const markets = 1;\n',
  'apps/mobile/src/features/markets/screen.tsx': 'export const Screen = () => null;\n',
  'apps/mobile/src/features/watchlist/index.ts': 'export const watchlist = 1;\n',
  'apps/mobile/src/features/watchlist/store.ts': 'export const store = 1;\n',
  'apps/mobile/src/i18n.ts': 'export {};\n',
  'apps/mobile/src/core/storage/index.ts': 'export const storage = 1;\n',
  // Two core files that import each other, for the import cycle case below.
  'apps/mobile/src/core/storage/cycle.ts':
    "import { a } from './cycle-case';\nexport const b = a;\n",
  'apps/mobile/src/ui/theme/index.ts': 'export const theme = 1;\n',
  'apps/mobile/src/ui/native/index.ts': 'export const RangeSelector = 1;\n',
  'apps/mobile/src/lib/format/index.ts': 'export const format = 1;\n',

  // The workspace's packages, each with its manifest, and stub dependencies to resolve.
  'apps/mobile/package.json': JSON.stringify({ name: '@markets/mobile' }),
  'packages/contracts/package.json': JSON.stringify({
    name: '@markets/contracts',
    type: 'module',
    dependencies: { zod: '*' },
    devDependencies: { vitest: '*' },
  }),
  'packages/contracts/tsconfig.json': JSON.stringify({
    compilerOptions: { module: 'nodenext', allowImportingTsExtensions: true, noEmit: true },
  }),
  'packages/contracts/src/index.ts': 'export const contracts = 1;\n',
  'apps/mock-server/package.json': JSON.stringify({
    name: '@markets/mock-server',
    type: 'module',
    dependencies: { '@markets/contracts': 'workspace:*', fastify: '*' },
  }),
  'apps/mock-server/tsconfig.json': JSON.stringify({
    compilerOptions: { module: 'nodenext', allowImportingTsExtensions: true, noEmit: true },
  }),
  'apps/mock-server/node_modules/@markets/contracts/package.json': JSON.stringify({
    name: '@markets/contracts',
    main: 'index.js',
  }),
  'apps/mock-server/node_modules/@markets/contracts/index.js': 'export const contracts = 1;\n',
  ...Object.fromEntries(
    ['zod', 'fastify', 'vitest'].flatMap((name) => [
      [`node_modules/${name}/package.json`, JSON.stringify({ name, main: 'index.js' })],
      [`node_modules/${name}/index.js`, 'export {};\n'],
    ]),
  ),
};

const cases = [];
function addCase(name, dir, extension, code, rule, fails) {
  const file = `${dir ? `${dir}/` : ''}case-${cases.length}.${extension}`;
  cases.push({ name, file: `apps/mobile/src/${file}`, code, rule, fails });
}
// A case in one of the workspace's packages, by its path from the repository's root.
function addPackageCase(name, dir, extension, code, rule, fails) {
  cases.push({ name, file: `${dir}/case-${cases.length}.${extension}`, code, rule, fails });
}

// Module boundaries: each forbidden import fails both aliased and relative.
const forbidden = [
  ['core importing a feature', 'core/storage', '@/features/markets', '../../features/markets'],
  ['ui importing core', 'ui/theme', '@/core/storage', '../../core/storage'],
  ['ui importing a feature', 'ui/theme', '@/features/markets', '../../features/markets'],
  ['lib importing ui', 'lib/format', '@/ui/theme', '../../ui/theme'],
  ['lib importing core', 'lib/format', '@/core/storage', '../../core/storage'],
  [
    'a feature importing another feature past its index',
    'features/markets',
    '@/features/watchlist/store',
    '../watchlist/store',
  ],
  [
    'a route importing a feature past its index',
    'app',
    '@/features/markets/screen',
    '../features/markets/screen',
  ],
];
for (const [name, dir, aliased, relative] of forbidden) {
  addCase(`${name}, aliased`, dir, 'ts', `import '${aliased}';\n`, 'boundaries/dependencies', true);
  addCase(
    `${name}, relative`,
    dir,
    'ts',
    `import '${relative}';\n`,
    'boundaries/dependencies',
    true,
  );
}

const allowed = [
  [
    'a feature importing another feature through its index',
    'features/markets',
    '@/features/watchlist',
  ],
  ['a feature importing core', 'features/markets', '@/core/storage'],
  ['a feature importing ui', 'features/markets', '@/ui/theme'],
  ['a feature importing ui/native', 'features/markets', '@/ui/native'],
  ['a feature importing lib', 'features/markets', '@/lib/format'],
  ['a route importing a feature through its index', 'app', '@/features/markets'],
  ['an entry file importing any module', '', '@/features/markets/screen'],
  ['an entry file importing another entry file', '', '@/i18n'],
  ['ui importing lib', 'ui/theme', '@/lib/format'],
  ['ui/native importing ui', 'ui/native', '@/ui/theme'],
  ['core importing lib', 'core/storage', '@/lib/format'],
];
for (const [name, dir, source] of allowed) {
  addCase(name, dir, 'ts', `import '${source}';\n`, 'boundaries/dependencies', false);
}
addCase(
  'a file outside the known modules',
  'misc',
  'ts',
  'export {};\n',
  'boundaries/no-unknown-files',
  true,
);

// Restricted imports.
for (const source of [
  '@expo/ui/swift-ui',
  '@expo/ui/jetpack-compose',
  '@expo/ui/swift-ui/modifiers',
]) {
  addCase(
    `${source} outside ui/native`,
    'features/markets',
    'ts',
    `import '${source}';\n`,
    'no-restricted-imports',
    true,
  );
}
addCase(
  'platform Expo UI inside ui/native',
  'ui/native',
  'ts',
  `import '@expo/ui/swift-ui';\n`,
  'no-restricted-imports',
  false,
);
addCase(
  'the deprecated native tabs import',
  'app',
  'ts',
  `import 'expo-router/unstable-native-tabs';\n`,
  'no-restricted-imports',
  true,
);

// Translated strings.
addCase(
  'raw text in JSX',
  'features/markets',
  'tsx',
  'export const Sample = () => <Text>Stocks</Text>;\n',
  'i18next/no-literal-string',
  true,
);
addCase(
  'a hard-coded accessibility label',
  'features/markets',
  'tsx',
  'export const Sample = () => <View accessibilityLabel="Price" />;\n',
  'i18next/no-literal-string',
  true,
);
addCase(
  'a literal screen title in options',
  'features/markets',
  'ts',
  "export const options = { title: 'Stocks', headerBackTitle: 'Back' };\n",
  'no-restricted-syntax',
  true,
);
addCase(
  'a translated or empty screen title in options',
  'features/markets',
  'ts',
  "export const options = { title: t('title'), headerTitle: '' };\n",
  'no-restricted-syntax',
  false,
);
addCase(
  'translated text and props that users never see',
  'features/markets',
  'tsx',
  'export const Sample = () => (\n  <View testID="row" accessibilityLabel={t("price")}>\n    <Text>{t("title")}</Text>\n  </View>\n);\n',
  'i18next/no-literal-string',
  false,
);

// Right-to-left styles.
for (const property of [
  'marginLeft: 4',
  'paddingRight: 4',
  'left: 0',
  'borderTopLeftRadius: 4',
  "textAlign: 'right'",
]) {
  addCase(
    `${property} in a style sheet`,
    'features/markets',
    'ts',
    `export const styles = StyleSheet.create({ row: { ${property} } });\n`,
    'no-restricted-syntax',
    true,
  );
}
addCase(
  'marginLeft in an inline style',
  'features/markets',
  'tsx',
  'export const Sample = () => <View style={{ marginLeft: 4 }} />;\n',
  'no-restricted-syntax',
  true,
);
addCase(
  'marginLeft in a header style option',
  'features/markets',
  'ts',
  'export const options = { headerStyle: { marginLeft: 4 } };\n',
  'no-restricted-syntax',
  true,
);
addCase(
  'start and end in a style sheet',
  'features/markets',
  'ts',
  'export const styles = StyleSheet.create({ row: { marginStart: 4, paddingEnd: 4, start: 0 } });\n',
  'no-restricted-syntax',
  false,
);

// The workspace's packages, from plan 004, Decision 9.
const CONTRACTS = 'packages/contracts/src';
const SERVER = 'apps/mock-server/src';
addPackageCase(
  'contracts importing a package it doesn’t declare',
  CONTRACTS,
  'ts',
  "import 'fastify';\n",
  'import/no-extraneous-dependencies',
  true,
);
addPackageCase(
  'contracts importing a type from a package it doesn’t declare',
  CONTRACTS,
  'ts',
  "import type { FastifyInstance } from 'fastify';\nexport type App = FastifyInstance;\n",
  'import/no-extraneous-dependencies',
  true,
);
addPackageCase(
  'contracts importing a dev dependency outside its tests',
  CONTRACTS,
  'ts',
  "import 'vitest';\n",
  'import/no-extraneous-dependencies',
  true,
);
addPackageCase(
  'contracts importing zod',
  CONTRACTS,
  'ts',
  "import 'zod';\n",
  'import/no-extraneous-dependencies',
  false,
);
addPackageCase(
  'a contracts test importing a dev dependency',
  CONTRACTS,
  'test.ts',
  "import 'vitest';\n",
  'import/no-extraneous-dependencies',
  false,
);
addPackageCase(
  'contracts importing a Node module',
  CONTRACTS,
  'ts',
  "import { readFileSync } from 'node:fs';\nexport const read = readFileSync;\n",
  'import/no-nodejs-modules',
  true,
);
addPackageCase(
  'the mock server importing a Node module',
  SERVER,
  'ts',
  "import { readFileSync } from 'node:fs';\nexport const read = readFileSync;\n",
  'import/no-nodejs-modules',
  false,
);
addPackageCase(
  'the mock server reaching contracts by a relative path',
  SERVER,
  'ts',
  "import '../../../packages/contracts/src/index.ts';\n",
  'import/no-relative-packages',
  true,
);
addPackageCase(
  'the mock server importing contracts by name',
  SERVER,
  'ts',
  "import '@markets/contracts';\n",
  'import/no-extraneous-dependencies',
  false,
);
addPackageCase(
  'the mock server importing a package it doesn’t declare',
  SERVER,
  'ts',
  "import 'zod';\n",
  'import/no-extraneous-dependencies',
  true,
);
addCase(
  'the app importing the mock server',
  'core/storage',
  'ts',
  "import '@markets/mock-server';\n",
  'import/no-unresolved',
  true,
);

// Import cycles: modules that import each other, which Metro reports as a require cycle.
cases.push({
  name: 'core files that import each other',
  file: 'apps/mobile/src/core/storage/cycle-case.ts',
  code: "import { b } from './cycle';\nexport const a = 1;\nexport const c = b;\n",
  rule: 'import/no-cycle',
  fails: true,
});

let fixtureRoot;
const ruleIdsByFile = new Map();

beforeAll(() => {
  // The real path, because ESLint reports real paths and macOS's temporary folder is a symlink.
  fixtureRoot = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'markets-lint-')));
  const files = { ...MODULES, ...Object.fromEntries(cases.map((c) => [c.file, c.code])) };
  for (const [file, contents] of Object.entries(files)) {
    const target = path.join(fixtureRoot, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, contents);
  }

  let output;
  try {
    output = execFileSync(
      process.execPath,
      [
        ESLINT_BIN,
        '--config',
        path.join(REPO_ROOT, 'eslint.config.js'),
        '--format',
        'json',
        'apps/mobile/src',
        CONTRACTS,
        SERVER,
      ],
      {
        cwd: fixtureRoot,
        env: { ...process.env, ESLINT_PLUGIN_BOUNDARIES_ROOT_PATH: fixtureRoot },
        encoding: 'utf8',
        maxBuffer: 16 * 1024 * 1024,
      },
    );
  } catch (error) {
    // ESLint exits with code 1 when it reports errors, which most cases expect.
    if (error.status !== 1) throw error;
    output = error.stdout;
  }
  for (const result of JSON.parse(output)) {
    const file = path.relative(fixtureRoot, result.filePath);
    ruleIdsByFile.set(
      file,
      result.messages.map((message) => message.ruleId),
    );
  }
}, 60_000);

afterAll(() => {
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
});

describe.each(cases)('$name', ({ file, rule, fails }) => {
  it(fails ? `fails ${rule}` : `passes ${rule}`, () => {
    const ruleIds = ruleIdsByFile.get(file);
    expect(ruleIds).toBeDefined();
    if (fails) expect(ruleIds).toContain(rule);
    else expect(ruleIds).not.toContain(rule);
  });
});
