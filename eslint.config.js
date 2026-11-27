// ESLint flat config for the workspace. Plan 003, Decisions 5 and 6, explain the choices.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const boundaries = require('eslint-plugin-boundaries');
const i18next = require('eslint-plugin-i18next');
const prettierConfig = require('eslint-config-prettier');
const pluginQuery = require('@tanstack/eslint-plugin-query');
const globals = require('globals');

const mobilePackage = require('./apps/mobile/package.json');

const MOBILE_SRC = 'apps/mobile/src';
const SOURCE_FILES = [`${MOBILE_SRC}/**/*.{ts,tsx}`];
const TEST_FILES = [`${MOBILE_SRC}/**/__tests__/**`, `${MOBILE_SRC}/**/*.test.{ts,tsx}`];

// Style properties named for a physical side, which don't mirror in right-to-left layouts.
const PHYSICAL_SIDE_PROPERTY =
  '/^(left|right|(margin|padding|border)(Left|Right)(Width|Color|Style)?|border(Top|Bottom)(Left|Right)Radius)$/';
const RTL_MESSAGE =
  'Use start and end instead of left and right, so the layout mirrors in right-to-left languages.';
const STYLE_CONTEXTS = [
  "CallExpression[callee.object.name='StyleSheet'][callee.property.name='create']",
  "JSXAttribute[name.name='style']",
  // Style objects passed as options, such as a screen's contentStyle or headerStyle.
  'Property[key.name=/^style$|Style$/]',
];
// Screen and tab options shown to users, which the JSX string rule doesn't see. Empty titles stay
// allowed, such as the detail screen's before its symbol is known.
const OPTION_TEXT_PROPERTY = '/^(title|headerTitle|headerBackTitle|tabBarLabel)$/';

module.exports = defineConfig([
  {
    ignores: [
      '**/node_modules/**',
      'apps/mobile/ios/**',
      'apps/mobile/android/**',
      'apps/mobile/.expo/**',
      'apps/mobile/dist/**',
      'apps/mobile/expo-env.d.ts',
      '.agents/**',
      '.claude/**',
      '.argent/**',
    ],
  },

  expoConfig,

  // TanStack Query's recommended rules. The query functions close over the injected market
  // services, which aren't part of a query's identity, so their type is allowlisted.
  ...pluginQuery.configs['flat/recommended'],
  {
    files: SOURCE_FILES,
    rules: {
      '@tanstack/query/exhaustive-deps': ['error', { allowlist: { types: ['MarketApi'] } }],
      // Modules that import each other print Metro's "Require cycle" warning; plan 005,
      // Decision 9.
      'import/no-cycle': ['error', { ignoreExternal: true }],
    },
  },

  {
    settings: {
      react: { version: mobilePackage.dependencies.react },
      // Resolves the app's @/ alias, so the boundary rules see aliased imports as local files, and
      // the packages' imports, which name their .ts files.
      'import/resolver': {
        typescript: {
          project: [
            'apps/mobile/tsconfig.json',
            'apps/mock-server/tsconfig.json',
            'packages/contracts/tsconfig.json',
          ],
          noWarnOnMultipleProjects: true,
          alwaysTryTypes: true,
        },
      },
    },
  },

  // Configuration files and tooling run on Node.
  {
    files: [
      '*.config.js',
      'apps/mobile/*.config.js',
      'apps/mobile/jest.setup.js',
      'apps/mobile/jest.setup-after-env.js',
      'apps/mobile/tooling/**/*.js',
      'apps/mobile/plugins/**/*.js',
    ],
    languageOptions: { globals: { ...globals.node, ...globals.jest } },
  },

  // The mock server runs on Node.
  {
    files: ['apps/mock-server/**/*.ts'],
    languageOptions: { globals: globals.node },
  },

  // The workspace's packages, from plan 004, Decision 9. A package that imports a workspace package
  // it doesn't declare, such as the app importing the mock server, can't resolve it under pnpm's
  // isolated layout, so import/no-unresolved, from Expo's config, reports it.
  {
    files: ['apps/**/*.{ts,tsx,js}', 'packages/**/*.ts'],
    rules: { 'import/no-relative-packages': 'error' },
  },
  {
    files: ['packages/contracts/**/*.ts', 'apps/mock-server/**/*.ts'],
    rules: {
      // Each package declares what it imports, types included; tests may use dev dependencies.
      'import/no-extraneous-dependencies': [
        'error',
        {
          devDependencies: ['**/*.test.ts'],
          optionalDependencies: false,
          peerDependencies: false,
          includeTypes: true,
        },
      ],
      // Each Zod schema shares its name with the type inferred from it, as Zod documents.
      // TypeScript already reports real redeclarations.
      '@typescript-eslint/no-redeclare': 'off',
    },
  },
  {
    files: ['packages/contracts/**/*.ts'],
    rules: {
      // contracts declares only zod and imports no Node module, so the app can always import it.
      'import/no-nodejs-modules': 'error',
    },
  },

  // Module boundaries, from plan 000, section 7.6, and plan 003, Decision 5.
  {
    files: SOURCE_FILES,
    plugins: { boundaries },
    settings: {
      'boundaries/include': [`${MOBILE_SRC}/**`],
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app' },
        { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
        { type: 'core', pattern: 'src/core/*', capture: ['module'] },
        { type: 'ui-native', pattern: 'src/ui/native' },
        { type: 'ui', pattern: 'src/ui/*', capture: ['module'] },
        { type: 'lib', pattern: 'src/lib/*', capture: ['module'] },
      ],
      'boundaries/files': [{ pattern: `${MOBILE_SRC}/*.{ts,tsx}`, category: 'entry' }],
    },
    rules: {
      'boundaries/no-unknown-files': 'error',
      'boundaries/no-unknown-dependencies': 'error',
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          message:
            '{{from.element.types}} may not import this {{to.element.types}} file. See the module boundaries in CLAUDE.md.',
          policies: [
            // The entry files wire the app together: any module, and each other.
            {
              from: { file: { categories: 'entry' } },
              allow: [
                { to: { element: { types: '*' } } },
                { to: { file: { categories: 'entry' } } },
              ],
            },
            // Routes compose features through their public entry, plus shared code.
            {
              from: { element: { type: 'app' } },
              allow: [
                { to: { element: { types: ['core', 'ui', 'ui-native', 'lib'] } } },
                { to: { element: { type: 'feature', fileInternalPath: 'index.{ts,tsx}' } } },
              ],
            },
            // Features use shared code, and other features only through their index.ts.
            {
              from: { element: { type: 'feature' } },
              allow: [
                { to: { element: { types: ['core', 'ui', 'ui-native', 'lib'] } } },
                { to: { element: { type: 'feature', fileInternalPath: 'index.{ts,tsx}' } } },
              ],
            },
            // core never imports a feature, a route or the UI.
            {
              from: { element: { type: 'core' } },
              allow: { to: { element: { types: ['core', 'lib'] } } },
            },
            // Shared UI stays independent of the app: no core, features or routes.
            {
              from: { element: { types: ['ui', 'ui-native'] } },
              allow: { to: { element: { types: ['ui', 'ui-native', 'lib'] } } },
            },
            // lib is pure helpers.
            { from: { element: { type: 'lib' } }, allow: { to: { element: { type: 'lib' } } } },
          ],
        },
      ],
    },
  },

  // Platform-specific Expo UI and the deprecated native tabs import.
  {
    files: SOURCE_FILES,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'expo-router/unstable-native-tabs',
              message: 'SDK 58 imports native tabs from expo-router/native-tabs.',
            },
          ],
          patterns: [
            {
              regex: '^@expo/ui/(swift-ui|jetpack-compose)(/.*)?$',
              message: 'Only ui/native imports platform Expo UI. Use its wrappers instead.',
            },
          ],
        },
      ],
    },
  },
  {
    files: [`${MOBILE_SRC}/ui/native/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'expo-router/unstable-native-tabs',
              message: 'SDK 58 imports native tabs from expo-router/native-tabs.',
            },
          ],
        },
      ],
    },
  },

  // Every user-facing string, accessibility labels included, comes from the catalogs.
  {
    files: [`${MOBILE_SRC}/**/*.tsx`],
    ignores: TEST_FILES,
    plugins: { i18next },
    rules: {
      'i18next/no-literal-string': [
        'error',
        {
          mode: 'jsx-only',
          'jsx-attributes': {
            include: ['accessibilityLabel', 'accessibilityHint', 'title', 'label', 'placeholder'],
            exclude: ['.*'],
          },
          message: 'Text shown to users comes from the translation catalogs.',
        },
      ],
    },
  },

  // Right-to-left-ready styles, and option strings from the catalogs.
  {
    files: SOURCE_FILES,
    ignores: TEST_FILES,
    rules: {
      'no-restricted-syntax': [
        'error',
        ...STYLE_CONTEXTS.map((context) => ({
          selector: `${context} Property[key.name=${PHYSICAL_SIDE_PROPERTY}]`,
          message: RTL_MESSAGE,
        })),
        ...STYLE_CONTEXTS.map((context) => ({
          selector: `${context} Property[key.name='textAlign'][value.value=/^(left|right)$/]`,
          message: RTL_MESSAGE,
        })),
        {
          selector: `Property[key.name=${OPTION_TEXT_PROPERTY}] > Literal[value=/\\S/]`,
          message: 'Text shown to users comes from the translation catalogs.',
        },
        {
          selector: `Property[key.name=${OPTION_TEXT_PROPERTY}] > TemplateLiteral`,
          message: 'Text shown to users comes from the translation catalogs.',
        },
      ],
    },
  },

  prettierConfig,
]);
