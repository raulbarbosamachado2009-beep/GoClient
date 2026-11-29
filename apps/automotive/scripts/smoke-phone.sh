#!/bin/sh
# Teste no emulador (celular em pé): abre o app, vai para o Mapa e toca nas abas.
# Salva prints, quem usa o processador e a árvore de telas em out/ para conferir se o app
# responde (o celular do usuário travou no Mapa em 29/11/2026).
set +e
P=com.goclient.automotive
O=out
shot() { adb shell screencap -p /sdcard/s.png && adb pull /sdcard/s.png "$O/$1.png" >/dev/null; }
probe() {
  echo "=== $1"
  adb shell uiautomator dump /sdcard/ui.xml 2>&1 | tail -1
  adb pull /sdcard/ui.xml "$O/$1.xml" >/dev/null 2>&1 && adb shell rm /sdcard/ui.xml
  # Quem está usando o processador (thread por thread): main = tela, mqt_js = JavaScript.
  pid=$(adb shell pidof $P | tr -d '\r')
  adb shell top -H -b -n 1 -m 12 -p "$pid" | tail -14 | tee "$O/$1-top.txt"
  adb shell dumpsys gfxinfo $P | grep -E "Total frames|Janky" | tee "$O/$1-gfx.txt"
}
SIZE=$(adb shell wm size | sed -n 's/.*: \([0-9]*\)x\([0-9]*\).*/\1 \2/p' | tail -1)
W=${SIZE% *}
H=${SIZE#* }
echo "tela ${W}x${H}"; adb shell wm density
# Barra de abas: 5 ícones (Mapa, Kyte, Lucas, WhatsApp, Ajustes), centro a ~72/720 da largura
# acima da borda de baixo (mais a área de gestos).
tab() { echo "$((W * (2 * $1 + 1) / 10)) $((H - W * 110 / 720))"; }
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
adb shell dumpsys activity top > $O/1-mapa-views.txt
echo "toque no Kyte: $(tab 1)"; adb shell input tap $(tab 1)
sleep 6
shot 2-kyte
probe 2-kyte
echo "toque no Mapa: $(tab 0)"; adb shell input tap $(tab 0)
sleep 6
shot 3-mapa-de-novo
echo "toque em Ajustes: $(tab 4)"; adb shell input tap $(tab 4)
sleep 6
shot 4-ajustes
probe 4-ajustes
adb logcat -d > $O/logcat.txt
grep -E "ANR in|Application Not Responding|FATAL EXCEPTION|Choreographer.*Skipped" $O/logcat.txt | head -20
grep -E "ReactNativeJS" $O/logcat.txt | grep -v gc-frame | tail -40
grep -E "gc-frame" $O/logcat.txt | tail -3
adb shell pidof $P || (echo "O app fechou sozinho"; grep -A40 "FATAL EXCEPTION" $O/logcat.txt; exit 1)
echo "O app continua aberto"
