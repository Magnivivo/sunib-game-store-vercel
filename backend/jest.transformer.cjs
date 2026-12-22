const { transformSync } = require('esbuild');

class EsbuildJestTransformer {
  process(sourceText, sourcePath) {
    const loader = sourcePath.endsWith('.tsx') ? 'tsx' : 'ts';
    const { code, map } = transformSync(sourceText, {
      loader,
      format: 'esm',
      target: 'es2022',
      sourcemap: 'inline',
      sourcefile: sourcePath,
    });

    return { code, map };
  }
}

module.exports = new EsbuildJestTransformer();
