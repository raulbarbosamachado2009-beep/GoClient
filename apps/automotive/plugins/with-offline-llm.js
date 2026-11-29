/**
 * IA offline do Lucas (llama.rn). Desde 29/11/2026 o modelo não vai mais dentro do APK (o APK
 * voltou a ~25 MB): o app baixa depois de instalar (`src/havena/offline-model.ts`).
 *
 * - Regra do R8 para manter as classes do llama.rn (chamadas pelo código nativo).
 * - Tira do APK a variante do llama.cpp para DSP Hexagon/OpenCL (~12 MB a mais, só ajuda em
 *   alguns Snapdragon novos; o app escolhe outra variante sozinho).
 */
const fs = require('node:fs');
const path = require('node:path');
const { withAppBuildGradle, withDangerousMod } = require('expo/config-plugins');

const MARK = '// goclient: llama.rn sem hexagon';

module.exports = function withOfflineLlm(config) {
  config = withDangerousMod(config, [
    'android',
    async (c) => {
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
