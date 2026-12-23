import nextConfig from 'eslint-config-next';
import prettierConfig from 'eslint-config-prettier/flat';

const presentationPaths = ['./src/app', './src/components', './src/contexts', './src/features', './src/lib'];
const providerAdapters = './src/adapters/providers';
const providerNames = ['anilist', 'kitsu', 'mal'];
const frameworkModules = String.raw`^(?:(?:react(?:-dom)?|next(?:-intl)?)(?:$|\u002F)|@tanstack\u002F)`;
const frameworkImportMessage = 'Use a presentation adapter for framework-specific code.';

const eslintConfig = [
    {
        ignores: ['.next/*', 'node_modules/*', 'dist/*', 'build/*', 'out/*', 'public/*', '.stylelintrc.js'],
    },
    ...nextConfig,
    prettierConfig,
    {
        files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
        settings: {
            'import/resolver': {
                typescript: {
                    alwaysTryTypes: true,
                },
                node: true,
            },
        },
        rules: {
            '@typescript-eslint/no-explicit-any': 'error',
            'sort-imports': 'off',
            'import/order': [
                'error',
                {
                    groups: ['builtin', 'external', 'internal', ['parent', 'sibling'], 'index', 'object', 'type'],
                    'newlines-between': 'always',
                    alphabetize: { order: 'asc', caseInsensitive: true },
                },
            ],
            'import/no-restricted-paths': [
                'error',
                {
                    zones: [
                        {
                            target: ['./src/domain', './src/application'],
                            from: [...presentationPaths, './src/adapters', './src/composition'],
                            message: 'Domain and application code cannot import adapters or presentation code.',
                        },
                        {
                            target: './src/domain',
                            from: './src/application',
                            message: 'The domain cannot import application code.',
                        },
                        {
                            target: [...presentationPaths, './src/adapters/react-query'],
                            from: providerAdapters,
                            message: 'Use the airing application instead of importing provider adapters directly.',
                        },
                        {
                            target: providerAdapters,
                            from: [...presentationPaths, './src/adapters/react-query', './src/composition'],
                            message: 'Provider adapters depend on the application ports and domain models.',
                        },
                        ...providerNames.map((provider) => ({
                            target: `${providerAdapters}/${provider}`,
                            from: providerAdapters,
                            except: [`./${provider}`, './shared'],
                            message: 'Connect providers through the application ports in src/composition.',
                        })),
                        {
                            target: `${providerAdapters}/shared`,
                            from: providerNames.map((provider) => `${providerAdapters}/${provider}`),
                            message: 'Shared adapter code cannot depend on a particular provider.',
                        },
                        {
                            target: './src/components',
                            from: './src/features',
                            message: 'Shared components cannot import from features.',
                        },
                        {
                            target: './src/lib',
                            from: './src/features',
                            message: 'Lib cannot import from features.',
                        },
                        {
                            target: './src/contexts',
                            from: './src/features',
                            message: 'Contexts cannot import from features.',
                        },
                        {
                            target: './src/components',
                            from: './src/app',
                            message: 'Shared components cannot import from app.',
                        },
                        {
                            target: [
                                './src/lib',
                                './src/adapters/react-query',
                                './src/adapters/storage',
                                './src/composition',
                            ],
                            from: './src/app',
                            message: 'Shared code and adapters cannot import from app.',
                        },
                        {
                            target: './src/contexts',
                            from: './src/app',
                            message: 'Contexts cannot import from app.',
                        },
                        {
                            target: './src/features',
                            from: './src/app',
                            message: 'Features cannot import from app.',
                        },
                    ],
                },
            ],
        },
    },
    {
        files: ['src/{domain,application}/**/*.{ts,tsx,js,jsx}'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    patterns: [
                        {
                            regex: frameworkModules,
                            message: frameworkImportMessage,
                        },
                    ],
                },
            ],
            'no-restricted-syntax': [
                'error',
                {
                    selector: `ImportExpression[source.value=/${frameworkModules}/]`,
                    message: frameworkImportMessage,
                },
                {
                    selector: `ImportExpression > TemplateLiteral[expressions.length=0] > TemplateElement[value.cooked=/${frameworkModules}/]`,
                    message: frameworkImportMessage,
                },
            ],
        },
    },
];

export default eslintConfig;
