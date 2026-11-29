#!/bin/sh
# Teste no emulador (celular em pé): abre o app, vai para o Mapa e toca nas abas.
# Salva prints e a árvore de telas em out/ para conferir se o app responde.
set +e
P=com.goclient.automotive
O=out
shot() { adb shell screencap -p /sdcard/s.png && adb pull /sdcard/s.png "$O/$1.png" >/dev/null; }
dump() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb pull /sdcard/ui.xml "$O/$1.xml" >/dev/null; }
tap_label() {
  # Toca no centro do elemento com content-desc = $1 (accessibilityLabel).
  b=$(tr '>' '\n' < "$O/$2.xml" | grep "content-desc=\"$1\"" | head -1 | sed -n 's/.*bounds="\[\([0-9]*\),\([0-9]*\)\]\[\([0-9]*\),\([0-9]*\)\]".*/\1 \2 \3 \4/p')
  if [ -z "$b" ]; then echo "não achei '$1' na tela ($2)"; return 1; fi
  set -- $b
  echo "tocando em ($((($1+$3)/2)), $((($2+$4)/2)))"
  adb shell input tap $((($1+$3)/2)) $((($2+$4)/2))
}
adb shell wm size
adb install -r $O/GoClient-Automotive.apk
adb logcat -c
adb shell pm grant $P android.permission.ACCESS_FINE_LOCATION 2>/dev/null
adb shell pm grant $P android.permission.RECORD_AUDIO 2>/dev/null
adb shell monkey -p $P -c android.intent.category.LAUNCHER 1
sleep 25
shot 0-abertura
adb shell am start -a android.intent.action.VIEW -d "goclient-automotive:///mapa" $P
sleep 30
shot 1-mapa
dump 1-mapa
tap_label Kyte 1-mapa
sleep 6
shot 2-kyte
dump 2-kyte
tap_label Mapa 2-kyte
sleep 6
shot 3-mapa-de-novo
sleep 20
shot 4-mapa-20s
dump 4-mapa-20s
adb shell dumpsys gfxinfo $P | head -40 > $O/gfxinfo.txt
adb logcat -d > $O/logcat.txt
grep -E "ANR in|Application Not Responding|FATAL EXCEPTION" $O/logcat.txt | head -20
grep -E "ReactNativeJS" $O/logcat.txt | tail -60
adb shell pidof $P || (echo "O app fechou sozinho"; grep -A40 "FATAL EXCEPTION" $O/logcat.txt; exit 1)
echo "O app continua aberto"
