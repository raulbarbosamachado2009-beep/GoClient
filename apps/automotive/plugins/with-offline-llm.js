/**
 * IA offline do Lucas dentro do APK (pedido do usuário em 28/11/2026).
 *
 * - Copia o modelo (`models/lucas-offline.gguf`, baixado pelo workflow do APK; não fica no
 *   git) para os assets do Android. Sem o arquivo, o APK sai sem o modelo e o Lucas usa só a
 *   IA de comandos quando fica sem internet.
 * - Regra do R8 para manter as classes do llama.rn (chamadas pelo código nativo).
 * - Tira do APK a variante do llama.cpp para DSP Hexagon/OpenCL (~12 MB a mais, só ajuda em
 *   alguns Snapdragon novos; o app escolhe outra variante sozinho).
 */
const fs = require('node:fs');
const path = require('node:path');
const { withAppBuildGradle, withDangerousMod } = require('expo/config-plugins');

const MODEL = 'lucas-offline.gguf';
const MARK = '// goclient: llama.rn sem hexagon';

module.exports = function withOfflineLlm(config) {
  config = withDangerousMod(config, [
    'android',
    async (c) => {
      const src = path.join(c.modRequest.projectRoot, 'models', MODEL);
      const dir = path.join(c.modRequest.platformProjectRoot, 'app/src/main/assets/models');
      if (fs.existsSync(src)) {
        fs.mkdirSync(dir, { recursive: true });
        fs.copyFileSync(src, path.join(dir, MODEL));
        const mb = (fs.statSync(src).size / 1048576).toFixed(0);
        console.log(`IA offline: modelo ${MODEL} (${mb} MB) dentro do APK`);
      } else {
        console.warn(`IA offline: ${src} não existe; o APK sai sem o modelo`);
      }
      // R8: o llama.cpp chama classes Java do llama.rn pelo JNI; elas não podem sumir.
      const rules = path.join(c.modRequest.platformProjectRoot, 'app/proguard-rules.pro');
      const keep = '-keep class com.rnllama.** { *; }';
      const cur = fs.existsSync(rules) ? fs.readFileSync(rules, 'utf8') : '';
      if (!cur.includes(keep))
        fs.writeFileSync(rules, `${cur}\n# llama.rn (IA offline)\n${keep}\n`);
      return c;
    },
  ]);
  return withAppBuildGradle(config, (c) => {
    if (!c.modResults.contents.includes(MARK))
      c.modResults.contents += `
${MARK}
android {
  packagingOptions {
    jniLibs {
      excludes += ['**/*hexagon_opencl*.so']
    }
  }
}
`;
    return c;
  });
};
