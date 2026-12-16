import { globSync, readFileSync } from 'node:fs';
import { ESLint } from 'eslint';

const protectedRules = [
  '@backstage/no-mixed-plugin-imports',
  '@backstage/no-relative-monorepo-imports',
  '@backstage/no-self-package-imports',
  '@backstage/no-forbidden-package-imports',
  '@backstage/no-undeclared-imports',
];

export async function checkSource(eslint, filePath, source) {
  if (await eslint.isPathIgnored(filePath)) return ['Source ignored by ESLint'];
  const config = await eslint.calculateConfigForFile(filePath);
  const errors = [];
  for (const rule of protectedRules) {
    const [level, ...options] = config.rules[rule] ?? [];
    if (![2, 'error'].includes(level) || options.length) {
      errors.push(`${rule} must be an error with no exemptions`);
    }
  }
  if (!config.linterOptions.noInlineConfig)
    errors.push('Enable noInlineConfig in src');
  const [result] = await eslint.lintText(source, { filePath });
  for (const { line, message, ruleId, severity } of result.messages) {
    if (severity === 2 || !ruleId) {
      errors.push(`line ${line}: ${message} ${ruleId ?? ''}`.trim());
    }
  }
  return errors;
}

if (import.meta.main) {
  const eslint = new ESLint();
  // Enumerate independently of ESLint so a new ignore pattern cannot hide source.
  const files = globSync('plugins/*/src/**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}');
  if (!files.length) throw new Error('No plugin source files found');
  for (const file of files) {
    const errors = await checkSource(eslint, file, readFileSync(file, 'utf8'));
    for (const error of errors) {
      console.error(`${file}: ${error}`);
      process.exitCode = 1;
    }
  }
  if (!process.exitCode)
    console.log(`Validated ESLint policy for ${files.length} source files.`);
}
