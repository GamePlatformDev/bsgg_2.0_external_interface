module.exports = {
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        compiler: 'ts-patch/compiler',
      },
    ],
  },
  testRegex: '(/__tests__/.*|(\\.|/)(test|spec))\\.tsx?$',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  setupFilesAfterEnv: ['jest-extended/all'],
  testEnvironment: 'node',
};
