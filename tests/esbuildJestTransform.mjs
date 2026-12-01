import { transformSync } from 'esbuild';

export function process(sourceText, sourcePath) {
  const isTsx = sourcePath.endsWith('.tsx');
  const isJsx = sourcePath.endsWith('.jsx');
  const loader = isTsx ? 'tsx' : isJsx ? 'jsx' : 'ts';

  const result = transformSync(sourceText, {
    loader,
    format: 'esm',
    jsx: 'automatic',
    target: 'es2022',
    sourcemap: 'inline',
    sourcefile: sourcePath,
  });

  return {
    code: result.code,
  };
}

export default { process };
