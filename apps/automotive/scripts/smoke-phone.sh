#!/bin/sh
# Teste no emulador (celular em pé): abre o app, vai para o Mapa e toca nas abas.
# Salva prints, quem usa o processador e a árvore de telas em out/ para conferir se o app
# responde (o celular do usuário travou no Mapa em 29/11/2026).
set +e
P=com.goclient.automotive
O=out
shot() { python3 apps/automotive/scripts/ui.py dismiss >/dev/null 2>&1; adb shell screencap -p /sdcard/s.png && adb pull /sdcard/s.png "$O/$1.png" >/dev/null; }
probe() {
  echo "=== $1"
  adb shell uiautomator dump /sdcard/ui.xml 2>&1 | tail -1
  adb pull /sdcard/ui.xml "$O/$1.xml" >/dev/null 2>&1 && adb shell rm /sdcard/ui.xml
  # Quem está usando o processador (thread por thread): main = tela, mqt_js = JavaScript.
  pid=$(adb shell pidof $P | tr -d '\r')
  adb shell top -H -b -n 1 -m 12 -p "$pid" | tail -14 | tee "$O/$1-top.txt"
  adb shell dumpsys gfxinfo $P | grep -E "Total frames|Janky" | tee "$O/$1-gfx.txt"
}
adb shell settings put global hide_error_dialogs 1
adb shell settings put global anr_show_background 0
adb shell pm disable-user --user 0 com.google.android.apps.nexuslauncher >/dev/null 2>&1 || true
SIZE=$(adb shell wm size | sed -n 's/.*: \([0-9]*\)x\([0-9]*\).*/\1 \2/p' | tail -1)
W=${SIZE% *}
H=${SIZE#* }
echo "tela ${W}x${H}"; adb shell wm density
# Barra de abas: 5 ícones (Mapa, Kyte, Lucas, WhatsApp, Ajustes), centro a ~72/720 da largura
# acima da borda de baixo (mais a área de gestos).
# Menu (dock) do celular: ícones de 80 com 22 entre eles, no meio de 720 (shell/dock-geometry).
tab() { echo "$((W * (156 + 102 * $1) / 720)) $((H - W * 110 / 720))"; }
adb install -r $O/GoClient-Automotive.apk
adb logcat -c
adb shell pm grant $P android.permission.ACCESS_FINE_LOCATION 2>/dev/null
adb shell pm grant $P android.permission.RECORD_AUDIO 2>/dev/null
adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
sleep 25
shot 0-abertura
adb shell am start -a android.intent.action.VIEW -d "goclient-automotive:///mapa" $P
sleep 30
shot 1-mapa
probe 1-mapa
echo "toque no Kyte: $(tab 1)"; adb shell input tap $(tab 1)
sleep 6
shot 2-kyte
probe 2-kyte
echo "toque no Mapa: $(tab 0)"; adb shell input tap $(tab 0)
sleep 6
shot 3-mapa-de-novo
echo "toque no WhatsApp: $(tab 3)"; adb shell input tap $(tab 3)
sleep 6
shot 3b-whatsapp
echo "toque em Ajustes: $(tab 4)"; adb shell input tap $(tab 4)
sleep 6
shot 4-ajustes
probe 4-ajustes
# Lucas: abre pela aba do meio e confere que ele fica por cima da página (01/12/2026). Os
# registros [gc-lucas] mostram o serviço de voz escolhido, o microfone e o motor de voz.
echo "serviço de voz padrão: $(adb shell settings get secure voice_recognition_service)"
echo "motor de fala padrão: $(adb shell settings get secure tts_default_synth)"
echo "toque no Lucas: $(tab 2)"; adb shell input tap $(tab 2)
sleep 4
shot 5-lucas
sleep 14
shot 6-lucas-depois
probe 6-lucas

# Navegação até um endereço avulso (relato de 08/12/2026: o app fechava ao tocar em "Iniciar").
# GPS simulado perto da Av. Paulista; busca o endereço, escolhe o primeiro resultado, inicia.
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1
adb emu geo fix -46.6565 -23.5614 2>&1 | tail -1
adb shell am start -a android.intent.action.VIEW -d "goclient-automotive:///mapa" $P
sleep 12
python3 apps/automotive/scripts/ui.py dismiss
python3 apps/automotive/scripts/ui.py tap "Buscar cliente ou endereço"
sleep 3
adb shell input text "Avenida%sPaulista%s1000"
sleep 10
shot 8-busca
python3 apps/automotive/scripts/ui.py dump-names > $O/8-busca-nomes.txt 2>&1
python3 apps/automotive/scripts/ui.py tap "Paulista"
sleep 8
shot 9-destino
python3 apps/automotive/scripts/ui.py tap "Iniciar"
sleep 10
shot 10-iniciou
echo "app depois de Iniciar: $(adb shell pidof $P)"
sleep 10
shot 11-navegando
adb logcat -d > $O/logcat-nav.txt
grep -E "FATAL EXCEPTION|AndroidRuntime|Process $P.*died|has died|am_crash|ReactNativeJS.*(Error|error)" $O/logcat-nav.txt | head -30
adb shell pidof $P || (echo "O app fechou ao navegar"; grep -B2 -A40 "FATAL EXCEPTION" $O/logcat-nav.txt | head -80)
# Deitado (multimídia, quando a tela fica larga): confere o menu do canto e a ilha.
adb shell settings put system accelerometer_rotation 0
adb shell settings put system user_rotation 1
adb shell am start -a android.intent.action.VIEW -d "goclient-automotive:///mapa" $P
sleep 12
shot 7-deitado
probe 7-deitado
adb shell settings put system user_rotation 0
adb logcat -d > $O/logcat.txt
echo "=== registros do Lucas"
grep -E "gc-lucas|ExpoSpeechService|TextToSpeech" $O/logcat.txt | tail -60
grep -E "ANR in|Application Not Responding|FATAL EXCEPTION|Choreographer.*Skipped" $O/logcat.txt | head -20
grep -E "ReactNativeJS" $O/logcat.txt | tail -60
adb shell pidof $P || (echo "O app fechou sozinho"; grep -A40 "FATAL EXCEPTION" $O/logcat.txt; exit 1)
echo "O app continua aberto"
