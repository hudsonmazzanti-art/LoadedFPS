// Bundles the ui test pages into test/ui-out.
const b = require('esbuild');
module.exports = () => b.build({ absWorkingDir: __dirname + '/..', entryPoints: ['test/ui-art.js', 'test/ui-page.js'].filter(f => require('fs').existsSync(__dirname + '/../' + f)), outdir: 'test/ui-out', bundle: true, format: 'esm', loader: { '.woff2': 'dataurl' }, logLevel: 'error' });
if (require.main === module) module.exports();
