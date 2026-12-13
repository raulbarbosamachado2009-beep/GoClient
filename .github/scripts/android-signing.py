"""Assina o APK com a chave própria do GoClient (segredos ANDROID_KEYSTORE_B64, ANDROID_KEY_PASSWORD).

Roda depois do `expo prebuild`: o projeto gerado assina o release com a chave de debug pública do
Expo, o que permitiria a qualquer pessoa fabricar uma "atualização" do app. Aqui o release passa
a usar a chave privada, lida das variáveis de ambiente (nunca gravada no repositório).
"""
import re, sys

path = "apps/automotive/android/app/build.gradle"
s = open(path).read()
if "signingConfigs.goclient" in s:
    sys.exit(0)
block = (
    "    signingConfigs {\n"
    "        goclient {\n"
    "            storeFile file(System.getenv('GC_KEYSTORE'))\n"
    "            storePassword System.getenv('GC_KEY_PASSWORD')\n"
    "            keyAlias 'goclient'\n"
    "            keyPassword System.getenv('GC_KEY_PASSWORD')\n"
    "        }\n"
)
s, n = re.subn(r"signingConfigs \{\n", block, s, count=1)
if n != 1:
    sys.exit("signingConfigs não encontrado no build.gradle")
i = s.index("buildTypes {")
j = s.index("release {", i)
k = s.index("signingConfigs.debug", j)
s = s[:k] + "signingConfigs.goclient" + s[k + len("signingConfigs.debug"):]
open(path, "w").write(s)
print("APK assinado com a chave do GoClient")
