module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-empty': [2, 'never'],
    'scope-enum': [2, 'always', [
      'proxy',
      'redaction',
      'config',
      'auth',
      'transport',
      'client',
      'server',
      'docs',
      'deps',
      'build',
      'ci',
      'test',
      'audit',
      'release'
    ]]
  }
};

