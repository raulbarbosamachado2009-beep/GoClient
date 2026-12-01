/**
 * Registro do Lucas no logcat (`adb logcat | grep gc-lucas`): o que aconteceu com o microfone
 * e com a voz. Serve para diagnosticar o app instalado (o teste no emulador lê estas linhas).
 */
export const lucasLog = (...parts: unknown[]) => console.log('[gc-lucas]', ...parts);
