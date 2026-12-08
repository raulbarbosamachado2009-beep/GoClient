#!/usr/bin/env python3
"""Ajuda do teste no emulador: toca num elemento pelo texto, usando a árvore de telas (uiautomator).

  ui.py tap "Iniciar"        toca no centro do primeiro elemento com esse texto
  ui.py has "Iniciar"        sai com 0 se o texto está na tela
  ui.py dismiss              fecha a janela "não está respondendo" do sistema (toca em Wait)
"""
import re
import subprocess
import sys
import xml.etree.ElementTree as ET


def dump():
    subprocess.run(["adb", "shell", "uiautomator", "dump", "/sdcard/u.xml"], capture_output=True)
    out = subprocess.run(["adb", "shell", "cat", "/sdcard/u.xml"], capture_output=True, text=True).stdout
    i = out.find("<?xml")
    return ET.fromstring(out[i:]) if i >= 0 else None


def find(root, text):
    t = text.lower()
    for n in root.iter("node"):
        label = (n.get("text") or "") + " " + (n.get("content-desc") or "")
        if t in label.lower():
            m = re.match(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", n.get("bounds") or "")
            if m:
                x1, y1, x2, y2 = map(int, m.groups())
                return (x1 + x2) // 2, (y1 + y2) // 2
    return None


def main():
    cmd = sys.argv[1]
    root = dump()
    if root is None:
        print("sem árvore de telas")
        return 1
    if cmd == "dump-names":
        for n in root.iter("node"):
            if n.get("text") or n.get("content-desc"):
                print(repr(n.get("text")), repr(n.get("content-desc")), n.get("bounds"))
        return 0
    if cmd == "dismiss":
        if find(root, "isn't responding") or find(root, "não está respondendo"):
            p = find(root, "Wait") or find(root, "Aguardar")
            if p:
                subprocess.run(["adb", "shell", "input", "tap", str(p[0]), str(p[1])])
                print("janela do sistema fechada")
        return 0
    p = find(root, sys.argv[2])
    if cmd == "has":
        return 0 if p else 1
    if not p:
        print(f"não achei '{sys.argv[2]}' na tela")
        return 1
    print(f"toque em '{sys.argv[2]}': {p[0]} {p[1]}")
    subprocess.run(["adb", "shell", "input", "tap", str(p[0]), str(p[1])])
    return 0


sys.exit(main())
