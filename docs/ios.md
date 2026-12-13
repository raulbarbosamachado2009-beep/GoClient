# GoClient no iPhone

O mesmo código do app Android gera o app do iPhone. O workflow `iOS IPA`
(`.github/workflows/ios-ipa.yml`) compila num servidor Mac do GitHub e anexa
`GoClient-Automotive-iPhone.ipa` à Release `automotive-latest`, ao lado do APK.

O IPA sai **sem assinatura**: a Apple só deixa instalar no iPhone um app assinado. Quem instala
assina com o próprio Apple ID.

## Instalar no iPhone

Opções (qualquer uma serve; precisam de um computador ligado ao iPhone por cabo):

- **Xtool** (https://github.com/xtool-org/xtool): roda em Linux, Windows e macOS. O `xtool` tem os
  comandos `auth` (entrar com o Apple ID), `setup` e `install` ("instalar um arquivo ipa").
  Guia: https://xtool.sh/documentation
- **Sideloadly** ou **AltStore**: alternativas com janela, mais simples no Windows e no Mac.

Conta Apple grátis: o app expira em **7 dias** e precisa ser instalado de novo (os dados ficam na
conta, no Supabase). Conta de desenvolvedor paga (US$ 99/ano): dura 1 ano.

## O que é diferente do Android

| Recurso | iPhone |
| --- | --- |
| Mapa, rotas, endereços, Kyte, WhatsApp, Lucas (IA), login | igual |
| Ilha dinâmica | usa a ilha do próprio iPhone (já era assim); sem o módulo de câmera do Android |
| Impressora Bluetooth do Kyte | não: iPhone não fala com impressora térmica comum. Usa AirPrint (impressão do sistema) |
| IA do Lucas sem internet (modelo baixado) | não por enquanto; sem internet o Lucas entende comandos fixos |
| Voz sem internet | usa o reconhecimento do sistema |
| Salvar PDF | abre a folha de compartilhar (Arquivos, AirDrop…) |
| Atualização pelo app (baixar APK) | não existe; baixe o IPA novo da Release |
| Desfoque do menu | desfoque nativo do iOS (um pouco diferente do Android) |

## Nunca testado num iPhone de verdade

O código foi preparado e o projeto iOS é gerado e compilado pelo GitHub, mas ninguém abriu o app
num iPhone ainda. Os pontos a conferir primeiro: login, mapa, WhatsApp Web (microfone/figurinhas),
Kyte, voz do Lucas e voz da navegação com a tela apagada.
