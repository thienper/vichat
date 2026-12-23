module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  testPathIgnorePatterns: [
    '/node_modules/',
    'infra[\\\\/]__tests__[\\\\/]platform-fetch\\.spec\\.ts$',
    'modules[\\\\/]channel[\\\\/]__tests__[\\\\/]fb-channel\\.bridge\\.spec\\.ts$',
    'modules[\\\\/]inbox[\\\\/]__tests__[\\\\/]inbox-ai-cooldown\\.spec\\.ts$',
    'modules[\\\\/]ai[\\\\/]__tests__[\\\\/]auto-kb\\.service\\.spec\\.ts$',
    'modules[\\\\/]ai[\\\\/]__tests__[\\\\/]message-variants\\.service\\.spec\\.ts$',
    'modules[\\\\/]ai[\\\\/]__tests__[\\\\/]message-variants\\.util\\.spec\\.ts$',
  ],
  transform: {
    '^.+\\.(t|j)s$': ['ts-jest', { isolatedModules: true, diagnostics: false }],
  },
  collectCoverageFrom: ['**/*.(t|j)s'],
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
};
