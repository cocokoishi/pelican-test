import { build } from 'esbuild'
export async function surveySource() {
  const worker = await build({
    entryPoints: ['wild/coast/survey-worker.js'],
    bundle: true,
    write: false,
    minify: true,
    target: 'es2022',
    legalComments: 'inline',
  })
  return worker.outputFiles[0].text
}
