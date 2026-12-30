import antfu from '@antfu/eslint-config'

const TYPE = ':matches(TSTypeAliasDeclaration, TSInterfaceDeclaration, ExportNamedDeclaration[declaration.type=/^TS(TypeAlias|Interface)Declaration$/])'
const CODE = ':matches(ClassDeclaration, FunctionDeclaration, VariableDeclaration, ExportNamedDeclaration[declaration.type=/^(Class|Function|Variable)Declaration$/])'

const BLOCKS = [
  'if',
  'for',
  'while',
  'do',
  'switch',
  'try',
  'function',
  'class',
]
const DECLARATIONS = ['const', 'let']

export default antfu(
  {
    type: 'lib',
    typescript: {
      overrides: {
        'ts/no-explicit-any': 'error',
      },
    },
  },
  {
    files: ['**/*.{ts,mts,mjs}'],
    rules: {
      'curly': ['error', 'all'],
      'antfu/curly': 'off',
      'style/padding-line-between-statements': [
        'error',
        {
          blankLine: 'always',
          prev: '*',
          next: [...BLOCKS, 'return', 'throw'],
        },
        {
          blankLine: 'always',
          prev: [
            ...BLOCKS,
            ...DECLARATIONS,
          ],
          next: '*',
        },
        { blankLine: 'any', prev: DECLARATIONS, next: DECLARATIONS },
        // Overloads
        {
          blankLine: 'any',
          prev: 'function-overload',
          next: ['function-overload', 'function'],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: `Program > ${TYPE} ~ ${CODE}`,
          message: 'Types belong at the end of the file.',
        },
      ],
    },
  },
  {
    files: ['src/**/*.ts'],
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        {
          contexts: ['MethodDefinition:not([kind="constructor"])', 'TSDeclareFunction'],
          require: { ClassDeclaration: true, FunctionDeclaration: true },
          checkConstructors: false,
        },
      ],
      'jsdoc/require-param': 'error',
      'jsdoc/require-param-description': 'error',
      'jsdoc/require-returns': 'error',
      'jsdoc/require-returns-description': 'error',
      'jsdoc/check-param-names': 'error',
    },
  },
  {
    files: ['test/**/*.ts'],
    rules: {
      'ts/explicit-function-return-type': 'off',
    },
  },
  {
    // Example outputs are written the way Node prints objects.
    files: ['**/*.md/*.json5'],
    rules: {
      'jsonc/no-nan': 'off',
      'jsonc/quote-props': 'off',
      'jsonc/quotes': 'off',
      'jsonc/valid-json-number': 'off',
    },
  },
)
