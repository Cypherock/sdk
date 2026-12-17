module.exports = {
  root: true,
  ignorePatterns: ['/*.js'],
  extends: ['@cypherock/eslint-config'],
  parserOptions: {
    tsconfigRootDir: __dirname,
    project: ['./tsconfig.eslint.json'],
  },
};
