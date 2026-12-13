# Registro de mudanças — GoClient

Toda alteração no projeto é registrada aqui, com data e hora (horário de Brasília, UTC−3).
Leia este arquivo antes de começar qualquer trabalho.

## Estado atual do app

_Última atualização: 2026-12-02 18:15 — **Multimídia, rodada 5 (só no Preview, sem APK; PR empilhado sobre o #58, sem merge)**: no Kyte e no WhatsApp o menu encolhe e desliza para o canto de baixo à esquerda, e o rodapé dessas páginas voltou a ser delas ("Nenhum item" em Vender, totais de débito/crédito em Clientes, "Últimos 30 dias" no Histórico, "Registrar venda" no Início e a barra de escrever do WhatsApp, agora no pé da tela); a lista de conversas do WhatsApp vai até o fim da tela, sem corte, com o menu por cima; no Mapa e em Ajustes o menu continua no meio. A lista de paradas da rota (Lista e "Começar rota?") voltou a rolar. "Para onde vamos?" ganhou a barra de busca de lugares: tocar nela troca os cartões Cliente/Rotas por Casa, Escola, Trabalho e Recentes, e digitar mostra clientes e lugares sugeridos na hora; a ilha mantém o tamanho e o resto rola. Antes, às 18:09 — **Modo celular redesenhado (só no Preview, sem APK; PR em cima do #57, sem merge)**: a barra de abas do celular usa os mesmos ícones de app do menu da multimídia (Mapa, Kyte, Lucas, a logo verde do WhatsApp e Ajustes), com o nome embaixo e a aba ativa em negrito; o WhatsApp do celular ficou mais fiel ao do iPhone (foto padrão cinza do WhatsApp, microfone sem círculo verde quando parado, câmera do campo funcionando); o Mapa do celular segue o "Para onde vamos?" da multimídia (cartões Clientes e Rotas, depois Casa/Trabalho e Recentes) e a aba aberta vai até o rodapé, por trás da barra, sem o corte no meio da lista; o onboarding da multimídia não pisca mais em cinza ao abrir, os cartões de cliente não se mordem, todos flutuam juntos, a troca de etapa é mais curta e sem borrão e as falas do Lucas esmaecem em vez de sumir de uma vez. Antes, às 16:25 — **Ilha dinâmica, rodada 4 (só no Preview, sem APK; PR #57 em cima do #56, sem merge)**: nenhuma barra de rolagem visível no app; Kyte, WhatsApp e Ajustes sobem o próprio cabeçalho para a faixa de cima, ao lado da ilha (títulos e botões perto do topo), e vão até o rodapé; a hora fica numa cápsula preta, legível em qualquer página; a ilha fechada tem largura máxima para os lados serem das páginas; "Registrar venda" e a caixa de mensagem do WhatsApp ficam acima do menu; no cartão do cliente o tempo ("6 min") foi para o lado do nome e a linha de progresso ficou centralizada entre as setas; o Lucas aberto na ilha não mostra mais o nome "LUCAS". Antes, às 13:50 — **Ilha dinâmica, rodada 3 (só no Preview, sem APK)**: na multimídia todas as páginas (WhatsApp, Kyte, Ajustes…) ficam em tela cheia, sem a moldura arredondada, por trás da ilha e do menu do rodapé; o cartão do cliente da rota mostra só os minutos que faltam, as setas de cliente anterior/próximo ficam nas pontas da linha de progresso e só existem quando há cliente para aquele lado (o primeiro não tem "anterior", o último não tem "próximo"), o fechar foi para o canto e a Lista virou cápsula junto de Situação e WhatsApp; a ilha ganhou transições de forma e de efeito (as linhas encolhem e voltam escalonadas ao abrir e fechar, o texto antigo sai enquanto o novo entra, o conteúdo aberto entra escalonado e escolher uma rota passa para os clientes dela deslizando), respeitando "reduzir movimento". O PR #56 continua aberto, sem merge. Antes, às 13:07 — **Ilha dinâmica, rodada 2 (só no Preview, sem APK)**: o Lucas mora na ilha (a nuvem no meio do menu abre a ilha grande com a nuvem, o que a pessoa fala e o que ele responde, e as opções em cápsulas quando ele pede confirmação); os quadradinhos de carregamento só aparecem em processos (rota calculando, Lucas pensando, mensagem enviando); a hora foi para a direita, junto do sinal e da bateria, e o cartão da manobra ficou no canto de cima à esquerda; chegada, tempo e km ficam sempre na ilha; Ir/Encerrar mais perto do canto de baixo; tudo dentro da ilha refeito no Design System da Apple (SF Pro); a notificação do WhatsApp tem o logo do WhatsApp e abre na ilha antes de ir para a conversa; ligação na ilha com tempo, nome, botões redondos e foto; cliente da rota com foto, nome, endereço, linha de progresso azul e botões Situação e WhatsApp; páginas vão até o fim da tela, por trás do menu. O PR #56 fica aberto e **não** vai para a main até o usuário liberar. Antes, às 11:10 — **Ilha dinâmica e menu no rodapé (multimídia)**: o menu de apps foi da lateral para o rodapé (Mapa, Kyte, WhatsApp, Lucas e Ajustes) e o cabeçalho ganhou uma ilha dinâmica preta colada no topo, com a hora e o sinal nas laterais. A ilha mostra o que está acontecendo (data e "Falar com o Lucas" em repouso; "Para onde vamos?" no Mapa; parada, destino, chegada e km na rota) e as mensagens novas do WhatsApp. No Mapa saíram o cartão do cliente e a busca: tocar na ilha abre "Para onde vamos?" (escolher cliente ou rota montada) ou o cliente da rota (Situação, Lista, WhatsApp). Os PRs #53, #54 e #55 entraram junto. Antes, às 08:45 — **Mapa da multimídia em tela cheia**: o mapa vai de borda a borda e o cartão do cliente fica no canto de cima à direita, do tamanho do conteúdo; o cartão do WhatsApp saiu do Mapa (o aviso de mensagem nova no alto da tela vem do PR #55). O cartão da manobra encosta na barra lateral e tem uma setinha que mostra chegada, tempo e km. Fonte um pouco mais fina nos títulos. Antes, em 2026-12-01 20:10 — **Design system da Apple na main (PR #46)**: barra de abas do iOS 26 com nomes (dá para ocultar em Ajustes → Aparência), botões, buscas e seletores em cápsula, listas e títulos do iOS; o Kyte mantém o design oficial do Kyte e o WhatsApp o do WhatsApp. Ajustes no celular vai até o rodapé. Para voltar ao visual de antes, peça "retroceder o design Apple" (reverter o PR #46). Antes, no mesmo dia: **WhatsApp mais fiel ao original na main (PR #47)**: menu de segurar com a mensagem parada e sem cobrir a barra de digitar, reações aparecendo no Safari, Conversas/Encaminhar/ligação como no WhatsApp do iPhone, faixa da ligação minimizada e sem zoom nos campos; **Cartão do cliente no celular**: um cliente só não mostra Lista de outros, Situação fecha tocando no próprio botão e a aba fica do tamanho do conteúdo; **App fluido de novo**: o fundo desfocado atrás das páginas da multimídia deixou de copiar a página a cada troca de aba e a cada 3 s no Preview (isso travava a tela por até 1,5 s, principalmente no WhatsApp e no Kyte); no aparelho a cópia passa a ser a cada 15 s. Os desfoques de movimento do Mapa só existem durante a animação. Antes, no mesmo dia: 15:00 — **Ajustes funcionando**: toda opção faz algo de verdade. 14:45 — **Comanda do Kyte** com PDF. Busca do Mapa reorganizada (14:33), mapa sem internet (07:45). Antes: "Enviar para" escurece a tela toda e fica dentro da moldura (15:15)._

- **Automotive (`apps/automotive`)** é onde está quase todo o produto: Mapa (OSM + OpenRouteService,
  navegação com voz), Kyte (telas próprias sobre a janela do Kyte) e o assistente de voz Lucas.
  **Lucas sem internet:** quando a internet cai, o app troca sozinho para a IA do aparelho
  (IA de comandos + Qwen 0,5B que conversa) e volta para a nuvem quando a internet volta.
  Desde 29/11 o modelo (~390 MB) não vem no APK (48,7 MB): é baixado em Ajustes → Lucas →
  "Lucas sem internet" (ou sozinho no Wi‑Fi). Sem ele, sem internet fica só a IA de comandos. Não há mais Música/Spotify; no lugar entrou a aba **WhatsApp** (número da equipe): desde
  01/12 o app instalado mostra as telas do próprio GoClient com as conversas reais, e o
  WhatsApp Web roda escondido por trás (a página original só aparece se a pessoa pedir). O Lucas (a nuvenzinha do logo) avisa o próximo cliente da rota pelo WhatsApp. Roda no carro (paisagem) e no celular (em pé, com aba puxável estilo Apple Maps).
- **Kyte → Vender** tem o fluxo de vendas inteiro do Kyte em telas próprias (Vender, cliente,
  carrinho, pagamento, dinheiro, venda concluída, recibo); ao concluir, a venda é registrada no
  Kyte por trás. **Imprimir** manda a comanda para a impressora térmica Bluetooth pareada.
  **Compartilhar** abre o "Enviar para" do WhatsApp (no app: clientes do Kyte com telefone,
  a conversa abre com o recibo escrito e a pessoa toca em enviar).
- **Diferencial (29/11):** no Kyte → Vender, com um cliente na venda, o Carrinho avisa os
  produtos em que ele paga diferente do preço cadastrado (valor da compra mais recente desse
  produto) e pergunta "Aplicar valores" ou "Manter padrão". Vale só para a venda atual.
- **Lucas e a conta do cliente (29/11):** "o Claudio comprou (e pagou 75 em dinheiro)",
  "o Claudio pagou 75", "qual o saldo do Claudio". A CONTA do Kyte é a fonte oficial; o
  Lucas nunca registra venda, só recebimento, e sempre confirma o valor antes. Falta testar
  com a conta real do Kyte na multimídia.
- **Mapa:** a rota ou o cliente escolhido continua no Mapa ao ir para outra aba e voltar. A busca tem Favoritos (Casa, Trabalho, Rota de hoje), clientes com tags de região e recentes com "…" (01/12). No cartão do cliente, o botão **Situação** mostra quanto ele deve, as vendas em aberto e a observação delas (parcelas) (01/12).
  Chegada/min/km vêm da rota real no app; no Preview são números de exemplo.
  A busca separa "Clientes" e "Lugares" (qualquer endereço); zoom só na pinça (sem + e −).
  **Sem internet (01/12):** com o mapa da região baixado em Ajustes → Mapa sem internet, o
  mapa, a rota com voz e a busca funcionam sem internet dentro do raio baixado.
- **Bolinha de novidade** nos ícones do Kyte e do WhatsApp no menu (celular e multimídia), só
  quando há venda nova ou mensagem não lida; abrir o app limpa. Os botões não tocam mais som
  (removido em 28/11).
- **Modo claro é o padrão** (o escuro continua em Ajustes → Tema). Login com fundo "aurora" em azuis.
- **Mobile e Web** ainda são telas de diagnóstico; **API** (`apps/api`) com Hono + Drizzle.
- Regras de negócio em `packages/core` (com testes); visual só com `@goclient/design-tokens`.

## Mudanças

### 2026-12-13 15:20 — Rodada 19 (auditoria de segurança)

- Banco: o cadastro de novas contas está fechado (só a conta do GoClient entra); funções internas
  do banco não podem mais ser chamadas de fora.
- Kyte e WhatsApp: os WebViews só abrem os próprios sites (HTTPS); qualquer outro link abre no
  navegador do celular, e o app ignora mensagens de páginas fora da lista (`auth/webview-guard.ts`).
- Android: backup do app desligado (`allowBackup: false`), para não copiar as sessões do
  WhatsApp/Kyte.
- API: recusa o modo de desenvolvimento (sem senha) quando há banco de verdade configurado.
- Pacotes: versões corrigidas de cross-spawn, minimatch, node-forge, css-what e terser;
  `pnpm audit` sem vulnerabilidades.
- Pendente (precisa de decisão): chave de assinatura própria do APK, chaves de mapa/IA dentro do
  APK, e trocar o login local pelo do Supabase.

### 2026-12-13 17:00 — Rodada 22 (versão para iPhone)

- Plataforma iOS ligada (`app.json`): identificador, textos de permissão (câmera, microfone,
  localização, voz) e áudio em segundo plano para a voz da navegação.
- Funções que valiam só no Android passam a valer no app instalado (Android ou iPhone):
  mapa, Kyte, mapa offline, ajustes (`src/platform.ts`); WebView do mapa offline lê os arquivos no iOS.
- Novo workflow `iOS IPA` (servidor Mac do GitHub) gera `GoClient-Automotive-iPhone.ipa`
  sem assinatura; como instalar em `docs/ios.md`.
- Ficam de fora no iPhone: impressora Bluetooth (usa AirPrint), IA offline do Lucas e voz offline.

### 2026-12-13 16:05 — Rodada 21 (chave do mapa fora do app)

- A chave do OpenRouteService deixou de ir dentro do APK: o app logado pede ao servidor
  (função `maps` do Supabase), que guarda a chave, confere o login e só repassa pedidos de
  endereço, rota e ordem de paradas. Só as compilações de teste (debug/**) ainda embutem a chave.
- O mesmo para a IA da Havena (função `brain`, só os dois modelos permitidos).
- Chaves ficam numa tabela privada do banco (`private.app_secrets`), sem acesso pela internet.

### 2026-12-13 15:40 — Rodada 20 (login pelo Supabase)

- O login agora é conferido pelo Supabase (`auth/supabase.ts`); o hash local no código foi removido.
  O app guarda só a sessão renovável, nunca a senha.
- Entrar com o celular: o celular pede ao Supabase um código de uso único (função `pair-device`) e
  manda cifrado pelo ntfy; a multimídia troca o código por uma sessão própria. Antes só ia o e-mail.
- Senha da conta trocada por uma forte (gerada fora do código).

### 2026-12-13 12:10 — Rodada 18 (avisos da navegação em níveis)

- **Avisos da navegação:** o liga/desliga virou uma barra de 5 níveis em Ajustes: Desligado, Mínimo (só a chegada), Reduzido (na hora de virar), Normal (+ ~150 m antes) e Completo (+ ~400 m antes). Padrão: Completo (antes da curva, na curva, retornos e rotatórias, conforme a rota). Regras em `settings/prefs.ts`, com testes.

### 2026-12-13 11:50 — Rodada 17 (lugar sem aba, ilha ajustada à câmera do Android)

- **Lugar solto:** ao escolher um lugar (rua, posto, loja do mapa) a aba puxável não aparece mais; o destino fica só na ilha. Cliente e rota continuam com a aba.
- **Câmera do Android:** novo módulo `display-cutout` lê onde fica a câmera. Furo no meio do topo: a ilha do app fica no mesmo lugar, um pouco mais larga, com um vão do tamanho da câmera e as informações dos lados (como no iPhone). Entalhe largo: como entalhe. Furo no canto: ilha flutuante de sempre. Teste em `layout/device.test.ts`. Precisa de APK novo (código nativo); não testado em aparelho.

### 2026-12-13 11:10 — Rodada 16 (Lugares, busca dividida, figurinhas, WhatsApp sem menu, Kyte mais alto)

- **Lugares:** novo cartão na mesma linha de Clientes e Rotas (celular: a linha rola para o lado; multimídia) com favoritos, recentes e "Próximos" (combustível, restaurantes, cafés, farmácias, mercados, estacionamento). No Preview os próximos são de exemplo; no app, vêm da busca de lugares.
- **Busca dividida:** os resultados saem em seções, de cima para baixo: Lugares, Clientes e Rotas.
- **Favoritos:** Casa, Escola e Trabalho agora têm o lápis de editar (endereço, ou trocar pela busca), além do "−" de apagar.
- **Figurinhas (WhatsApp):** o ícone do campo abre o painel (GIF / IA / figurinhas, "Criar figurinha", Recentes, Favoritas, pacotes e "Gerenciar"); no Preview são figurinhas de exemplo. No app instalado o comando `stickers` lê as figurinhas do WhatsApp Web, ainda não testado com a conta real.
- **WhatsApp:** o menu de navegação some dentro das conversas.
- **Kyte:** a opção "Kyte completo" saiu do menu ☰.
- **Kyte (celular):** o cabeçalho de todas as telas sobe até logo abaixo da ilha (`useKyteTop`).

### 2026-12-08 21:00 — Rodada 15 (favoritos, destino por endereço, voz do Lucas, desfoque no Android)

- **Favoritos:** ao lado de Casa/Trabalho há o botão "Criar" (+): escolhe o lugar, dá o nome e salva. Em "Editar" (celular e multimídia) cada favorito criado pode ser renomeado, trocado de endereço ou apagado. Até 12 criados (`places-model.ts`, `places.ts`, `search-parts.tsx`), com testes.
- **Destino por endereço:** escolher uma rua ou avenida não mostra mais "Avisar cliente", "Última venda" nem "Situação" (só o endereço e "Iniciar").
- **Lucas:** a fala sai em frases curtas (`havena/speech-chunks.ts`): a primeira começa mais cedo e a legenda aparece junto com cada trecho, no ritmo da voz, em vez de a frase inteira antes do som.
- **Rodapé (Android):** o desfoque atrás do menu volta no Android 12+ (placa de vídeo, só uma faixa; o desfoque ao vivo do app continua desligado). Antes do Android 12 fica sem o efeito.
- **Teste no emulador:** o roteiro do celular agora busca um endereço, toca em "Iniciar" e guarda o logcat, para achar o fechamento do app ao navegar. Ainda não reproduzido.

### 2026-12-03 22:00 — Rodada 14 (login, onboarding uma vez, mapa inclinado, Lucas geral, QR)

- **Rodapé:** o desfoque atrás do menu ficou só desfoque, sem cor (web e iOS). No Android o desfoque ao vivo continua desligado no app todo (travava o mapa), então lá o rodapé fica sem o efeito.
- **Onboarding uma vez:** a tela inicial decide pela sessão salva no aparelho — conta aberta vai direto ao Mapa; apresentação já vista vai ao login; só a primeira vez mostra a apresentação (`auth/session.ts`).
- **Login do app:** conta única conferida no aparelho (`auth/account.ts`, impressão PBKDF2, sem e-mail/senha no código); erro "E-mail ou senha incorretos"; sem conta, nenhuma tela do app abre. "Sair da conta" em Ajustes volta para o login.
- **Mapa inclinado:** botão (bússola) no lugar da foto ao lado da busca; liga a câmera deitada e mais perto (MapLibre `pitch` 60°, prédios em 3D onde o mapa tem), lembrado no aparelho.
- **Lucas:** atende a "Lucas" sozinho ou "Lucas, <pergunta/pedido>" (além de "olá/e aí/oi Lucas"); a chamada por voz abre o Lucas na ilha também no celular. Responde assuntos gerais (prompt de assistente geral), hora/data do aparelho e tempo (ferramenta `clima`, Open-Meteo).
- **Entrar na multimídia pelo celular:** código QR real na multimídia; Ajustes do celular → Carro → Conectar a multimídia lê o código (expo-camera) e a multimídia entra sozinha (`auth/pairing.ts`, ntfy.sh, cifrado).

### 2026-12-03 19:00 — Rodada 13b (manobra na ilha, "Iniciar", desfoque do rodapé)

- **Celular navegando:** saiu o cartão de direção do topo; a manobra ("350 m · Av. das Palmeiras", seta) fica na ilha no lugar do nome do cliente.
- **Ilha igual em todas as páginas:** com destino escolhido, a ilha mostra o destino/manobra também no WhatsApp, Kyte etc. (`global` na atividade), em vez de "Qual o destino?".
- **Ilha aberta do cliente (celular):** sem Situação e WhatsApp (estão na aba); "Navegar" virou **Iniciar**.
- **"Iniciar":** botão azul na ilha pequena (ao escolher cliente, lugar ou rota) e no rodapé do cabeçalho da aba do cliente (visível já recolhida).
- **Rodapé:** desfoque atrás do menu, forte embaixo e sumindo para cima (celular).

### 2026-12-03 17:10 — Rodada 13 (aba puxável do cliente no Mapa do celular)

- **Aba do cliente de volta** (`map/client-sheet.tsx`), com o movimento da aba do Google Maps (vídeo do usuário): presa à borda de baixo, largura fixa, três alturas. Recolhida: foto, nome e endereço. Meio (metade da tela): comanda da última venda, com "Ver no Kyte" + logo (abre a venda no Kyte), e quanto deve. Cheia: "Avisar cliente" no WhatsApp, por último.
- **Todas as abas do celular** (`DragSheet`) deixaram de flutuar e de mudar de largura: só sobem e descem, presas embaixo. Nova opção `mid` (altura do meio).
- A ilha continua abrindo o cartão completo do cliente com um toque.

### 2026-12-03 13:15 — Rodada 12 (histórico de vendas do cliente, WhatsApp, ajustes)

- **Kyte — histórico de vendas do cliente** (vídeo do usuário): aba VENDAS da ficha do cliente com busca, filtro (período: todo, 30 dias, hoje, ontem, semana, mês, ano e anteriores; forma de pagamento; só canceladas), dias com a soma ("Terça-feira, 27 de Fev de 2024 · 1 venda, R$ 120,00") e o total do período no rodapé. Tocar abre a venda. Lógica em `kyte/model.ts` (`filterSales`, `groupSalesByDay`, `periodRange`) com testes; tela em `kyte/screens/customer-sales.tsx`. Preview com ~2 anos de vendas de exemplo por cliente.
- **Kyte — Vender:** a barra de categorias ("TUDO") não é mais espremida pela lista.
- **WhatsApp (celular):** mensagens param acima da barra (altura medida, com as mensagens rápidas); campo de várias linhas (até 5, depois rola); ao tocar para escrever o menu de baixo sai e volta ao sair do campo; lista de conversas com os botões na altura da ilha; chave Pix 11 94751-6655.
- **Mapa:** fim da aba cheia ("Compartilhar localização") não fica mais atrás do menu.

### 2026-12-03 10:30 — Rodada 11b (conversa do WhatsApp no celular)

- Barra de mensagem (e mensagens rápidas) acima do menu de baixo, sem ficar atrás dele.
- Cabeçalho da conversa logo abaixo da ilha pequena (`miniBottom` em `layout/device.tsx`), em vez do espaço reservado para a ilha média.

### 2026-12-03 09:00 — Rodada 11 (cartão do cliente na ilha, mensagens rápidas)

- **Celular:** saíram o cartão do cliente (antes de navegar) e o cartão da navegação. Com destino ou rota, um toque na ilha abre o cartão do cliente nela: progresso, Situação, WhatsApp e, antes de começar, **Navegar**. Em trajeto a ilha também abre esse cartão (o Lucas continua podendo abrir).
- **WhatsApp (celular e multimídia):** etiquetas de mensagens rápidas em cima do campo — Chave Pix, Estamos chegando, Agradecer e Oferecer visita (saudação pela hora). Tocar escreve a mensagem no campo; a pessoa confere e envia. A chave Pix é de exemplo (`whatsapp/sim/quick-replies.tsx`).

### 2026-12-03 08:10 — Rodada 10g (cartão da manobra enxuto, falas do Lucas)

- **Ilha média:** nome do cliente/destino maior (16 pt, semibold); linha do título com 24 pt (`MEDIUM_ROW`).
- **Cartão da manobra (celular):** saíram chegada, tempo e km (já estão na ilha) e o cartão encostou na ilha (`GUIDE_GAP`).
- **Lucas no celular:** a ilha alarga e mostra o texto assim que a pessoa fala; quando o Lucas responde, a fala da pessoa continua em cinza acima da resposta.

### 2026-12-03 07:50 — Rodada 10f (ilha flutuante no Preview, toque chama o Lucas, transição)

- **Preview sem câmera simulada:** o Preview roda dentro de outro app, longe da câmera; agora usa por padrão a ilha em cápsula flutuante (`?aparelho=ilha` ainda simula o recorte). Sem ilha de verdade, a ilha do app é uma cápsula de 36 pt a 8 pt do topo (`FLOAT_TOP`/`FLOAT_H`).
- **Ilha pequena:** nuvem + "Qual o destino?" juntos e centralizados, texto 16 pt.
- **Toque:** sem rota ou aviso para mostrar, tocar na ilha chama o Lucas (antes não acontecia nada).
- **Transição:** Lucas ouvindo/pensando com tamanho fixo (a ilha não pula duas vezes) e mola mais macia no celular.

### 2026-12-03 07:30 — Rodada 10e (ilhas menores no celular)

- **Ilha pequena** mais estreita (~32 pt de cada lado da câmera, até ~56 pt para caber o texto) e com o convite "Destino?".
- **Aviso do WhatsApp aberto:** o cabeçalho (logo + WHATSAPP e "agora") sobe para a faixa de cima, um de cada lado da câmera.
- **Lucas no celular:** ilha quadradinha só com a nuvem (ouvindo/pensando); alarga quando ele fala ou pede uma escolha (`LucasIsland` com `compact`/`onWide`).

### 2026-12-02 21:50 — Rodada 10d (ilha do celular no topo, sem "Mapa")

- Com a câmera de verdade, nuvem e texto ficam na própria faixa de cima, um de cada lado dela (sem espaço vazio no alto); o convite fica curto ("Para onde?").
- Saiu o rótulo "Mapa" da ilha. Sem nada a mais para mostrar (Mapa sem destino), o toque não abre um médio igual ao pequeno.

### 2026-12-02 21:30 — Rodada 10c (ilha do celular organizada como a da multimídia)

- **Ilha pequena:** uma só linha centralizada (nuvem + texto); com a câmera de verdade, a linha fica logo abaixo dela.
- **Ilha média:** ícone e assunto de um lado e detalhe do outro (câmera no meio); sem detalhe, o ícone de um lado e o assunto do outro (ou juntos no meio, sem câmera). Título inteiro centralizado embaixo.

### 2026-12-02 21:15 — Rodada 10b (ilha pequena menor, texto legível)

- **Ilha pequena** de volta ao tamanho de antes (até ~250 pt) e com o texto em 14 pt, inteiro e centralizado. Com a câmera de verdade, a nuvem fica ao lado dela e o texto numa linha logo abaixo; sem câmera, nuvem e texto lado a lado.

### 2026-12-02 21:00 — Rodada 10 (ilha estática, onboarding e login refeitos)

Pedido do usuário (02/12, com 5 imagens). Só no Preview, mesma branch.

- **Ilha pequena parada** (`shell/dynamic-island.tsx`): saiu o carrossel (`Ticker`). A ilha cresce (até ~320 pt) para caber a nuvem e o texto inteiro, sem rolar; só passando disso ganha reticências.
- **Ilha média reorganizada:** ícone + assunto à esquerda, detalhe à direita (um de cada lado da câmera) e o título inteiro embaixo. O aviso do WhatsApp ficou: logo + "WhatsApp", remetente e a mensagem.
- **Mapa do celular sem painel na ilha** quando não há cliente (a aba puxável já faz busca e rotas).
- **WhatsApp (multimídia):** lista de conversas um pouco mais larga (648), para o menu do canto cobrir só a lista.
- **Onboarding (multimídia):** cartão claro à direita (sem fio azul cortado), texto à esquerda, fundo aurora; as páginas seguem o tema (a abertura com o logo continua preta). Sem faixa preta no topo do celular.
- **Login (celular e multimídia):** celular com a marca em cima e as ações embaixo, ao alcance do polegar; multimídia com a marca à esquerda e as ações num cartão à direita. Sem faixa preta no topo.

### 2026-12-02 20:40 — Rodada 9 (ilha do celular refinada)

Pedido do usuário (02/12, com 4 imagens). Só no Preview, mesma branch.

- **Sem hora e sinal de mentira** no Preview: só a ilha (a área de status continua reservada).
- **Ilha pequena sempre com texto** (`shell/dynamic-island.tsx`): o destino, ou "Para onde vamos?". Quando não cabe entre a hora e o sinal, o texto vai e volta devagar (`Ticker`). O Mapa do celular agora também conta o destino para a ilha (`MapIsland`).
- **Ilha média baixa** (uma faixa com ícone + assunto e uma linha com o título): termina antes do cartão da manobra e dos cabeçalhos; nos aparelhos sem ilha de verdade a área de cima do celular cresce o necessário (`layout/device.tsx: mediumBottom`).
- **Trajeto iniciado:** a ilha do celular não abre inteira (`setIslandTrip`); só o Lucas trabalha nela, num tamanho limitado, e o resto fica no médio.
- **WhatsApp do celular:** textos como no WhatsApp real ("Todas", "Favoritos", "Pergunte à Meta AI ou pesquise").

### 2026-12-02 20:00 — Rodada 8 (ilha do celular em 3 estágios, menu do canto maior)

Pedido do usuário (02/12, com print do iPhone). Só no Preview, mesma branch.

- **Aparelho detectado** (`layout/device.tsx`, `preview/automotive-frame.tsx`): iPhone com área de status de 54 pt ou mais = ilha de verdade; 44–53 pt = entalhe; o resto = comum. No navegador (Preview) vale `?aparelho=ilha|entalhe|comum` (sem parâmetro simula iPhone com ilha, com hora e sinal de mentira dos dois lados).
- **Ilha do celular** (`shell/dynamic-island.tsx`): estágio 0 pequena (nuvem do Lucas + destino, sem o "Falar com o Lucas"); 1º toque = média (duas linhas); 2º toque = aberta (painel). Com ilha de verdade ela se encaixa no recorte da câmera (126×37 pt, a 11 pt do topo) e cresce a partir dele; sem ela, cola no topo da tela como na multimídia, só que menor. Aviso do WhatsApp e ligação entram já no estágio médio; sem toque ela volta ao pequeno em 6 s. A largura pequena cabe entre a hora e o sinal.
- **Sem sobreposição:** a ilha pequena fica dentro da faixa de status (as páginas já começam abaixo dela); só os estágios médio e aberto passam por cima da página, como no iPhone.
- **Multimídia:** menu minimizado (Kyte e WhatsApp) maior: `CORNER_SCALE` 1 → 1,2 (rodapés ao lado acompanham a altura).

### 2026-12-02 19:45 — Multimídia, rodada 7 (lugar só com destino, menu do Kyte por cima, celular igual à multimídia)

Pedido do usuário (02/12). Só no Preview, na mesma branch da rodada 6.

- **Lugar escolhido** (`map/nav-card.tsx`, `map/phone-sheet.tsx`, `map/island-map.tsx`): só o destino; sem Situação, WhatsApp nem botões de destino anterior/próximo.
- **Menu do canto da mesma altura do "Registrar venda"**: o botão usa `useCornerFooter().height` (= altura do menu).
- **Menu ☰ do Kyte por cima do menu do app** (`screens/kyte.tsx`, `shell/dock.tsx`): enquanto o menu do Kyte está aberto o menu do app some (flag `covered`) e não recebe toques.
- **Celular segue a multimídia** (`app/(main)/_layout.tsx`, `shell/dock.tsx`, `shell/dynamic-island.tsx`): o celular usa o mesmo menu do rodapé (sempre no meio) e a mesma ilha dinâmica (solta abaixo da câmera, sem a faixa e a hora, largura limitada à tela) no lugar da barra de abas, do aviso do topo e da faixa de ligação.

### 2026-12-02 18:45 — Multimídia, rodada 6 (menu do canto, ilha maior, busca de lugares)

Pedido do usuário (02/12, 2 imagens). Só no Preview, PR empilhado sobre o #59.

- **Menu do canto** (Kyte e WhatsApp) não encolhe mais: `CORNER_SCALE` 0,75 → 1 (ícones de 80), com a mesma altura dos cartões do rodapé (`useCornerFooter().height`; `FooterBar` usa `minHeight`).
- **Ilha dinâmica maior** (`shell/dynamic-island.tsx`): fechada de 96 → 120 de altura, textos, ícone e cápsula da hora maiores; `layout.headerHeight` 106 → 132 e `islandMaxW` 520 → 620.
- **Busca de lugares** (`map/island-map.tsx`): texto digitado no mesmo estilo do resto (`T.body`); só o "Cancelar" (o X de apagar foi removido); a ilha acompanha a altura do conteúdo, sem sobra embaixo do último cartão, e rola quando passa do limite.

### 2026-12-02 18:15 — Multimídia, rodada 5 (menu no canto, busca de lugares, lista que rola)

Pedido do usuário (02/12, com 6 imagens). Continua só no Preview (sem merge na main, sem APK); PR empilhado sobre o #58 (celular e onboarding).

- **Menu no canto no Kyte e no WhatsApp** (`shell/dock.tsx`, medidas em `shell/dock-geometry.ts`):
  o menu do rodapé encolhe (ícones de 80 → 60) e desliza por mola para o canto de baixo à
  esquerda quando a página é Kyte ou WhatsApp; no Mapa e em Ajustes volta para o meio.
- **Rodapés de volta ao rodapé**: as telas do Kyte e do WhatsApp ficam dentro de
  `DockCornerProvider` (`shell/kept-screens.tsx`); `useCornerFooter()` e `useTabBarSpace()`
  (`layout/form-factor.tsx`) dão o espaço à direita do menu. Vender ("Nenhum item" e os
  rodapés das telas de venda, `kyte/sell/parts.tsx` → `Bottom`; colunas da direita usam
  `Bottom side`), Clientes (débito/crédito) e Histórico (Últimos 30 dias) via `FooterBar`
  (`kyte/ui.tsx`), e "Registrar venda" no Início (`kyte/screens/home.tsx`).
- **WhatsApp em tela cheia** (`whatsapp/sim/simulated.tsx`): a lista de conversas vai até o pé
  da tela (antes um espaço vazio do tamanho do menu cortava a lista); o menu flutua por cima e o
  fim da lista deixa espaço para ele. A barra de escrever e o menu de anexos voltaram para o
  rodapé da conversa. A ligação em andamento fica sobre a lista, acima do menu.
- **Lista de paradas que rola** (`map/island-map.tsx`): na Lista da rota e em "Começar rota?" a
  lista não era filha direta do `Stagger` (estava dentro do `SheetLock.Provider`), então não
  encolhia e ficava travada. O provider foi para fora e a lista rola por toque e roda do mouse.
- **Busca de lugares em "Para onde vamos?"** (`map/island-map.tsx`): barra de busca no estilo da
  ilha acima dos cartões. Ao tocar, os cartões Cliente e Rotas saem e aparecem Casa, Escola e
  Trabalho (sem endereço: "Adicionar", e o próximo lugar escolhido vira o endereço; segurar
  troca) e os Recentes; digitando, aparecem Clientes e Lugares sugeridos em tempo real
  (`usePlaceSearch`, a mesma busca do Mapa; no app vem do OpenRouteService). Tocar vai até lá
  (`stops.goPlace`/`goNow`). "Cancelar" volta aos cartões. A ilha mantém a altura que tinha com
  os cartões e o que não couber rola, sem barra de rolagem.
- **Escola** entrou nos lugares fixos (`map/places-model.ts`, `map/places.ts`), também na busca
  do celular (`search-parts.tsx`).
- **Preview**: a busca de lugares mostra sugestões de exemplo em Campinas que combinam com o
  texto (`map/place-search.ts`).

### 2026-12-02 18:09 — Modo celular redesenhado e onboarding da multimídia sem cara de "bugado"

Pedido do usuário (02/12, com 6 imagens): "gostei muito do design da multimídia, o modo celular
está horrível". Só no Preview (branch `claude/project-thread-isnqdu`, PR em cima do #57, sem merge
na main e sem APK). Os itens da multimídia da mesma mensagem (menu à esquerda no Kyte/WhatsApp,
busca do Mapa na ilha, lista que não rola) ficam com outra conversa.

- **Menu do celular** (`shell/tab-bar.tsx`): os símbolos monocromáticos viraram os ícones de app
  do menu da multimídia: mapa desenhado, logo do Kyte, nuvem do Lucas, **a logo verde do
  WhatsApp** e a engrenagem cinza. O nome continua embaixo (a aba ativa em negrito) e a bolha de
  vidro continua deslizando atrás da aba aberta.
- **WhatsApp do celular** (`whatsapp/sim/phone-kit.tsx`, `phone-chat.tsx`): quem não tem foto
  aparece com a foto padrão do WhatsApp (círculo cinza com a silhueta branca, no escuro cinza
  com silhueta clara), em vez dos círculos azul e verde-água que pareciam "fake". Na barra de
  escrever, parado, o microfone é só o símbolo (como no iPhone) e o círculo verde aparece quando
  há texto para enviar; a câmera ao lado do campo agora manda uma foto (antes não fazia nada).
- **Mapa do celular** (`map/phone-sheet.tsx`, `map/search-parts.tsx`): a aba mostra o mesmo
  "Para onde vamos?" da multimídia: dois cartões grandes, **Clientes** (abre a lista com as
  tags de região) e **Rotas** (rotas montadas ou montar a do dia), depois Favoritos (Casa e
  Trabalho) e Recentes. "Rota de hoje" saiu dos favoritos (é o cartão Rotas). Na altura média
  a aba desce até a borda de baixo e passa por trás da barra de abas (antes terminava acima
  dela, com a lista cortada no meio). Sem barra de rolagem na aba cheia.
- **Onboarding da multimídia** (proposta mantida, só o que dava cara de erro): a tela já nasce
  preta (antes piscava um quadro cinza-claro antes da nuvem; `app/_layout.tsx`, `app.json` e o
  HTML do Preview); os três cartões de cliente ficaram afastados e menos inclinados (a ponta
  de um aparecia por baixo do outro); todos os cartões de uma cena flutuam no mesmo ritmo (com
  ritmos diferentes eles deslizavam uns sobre os outros); a entrada não quica mais; a troca de
  etapa ficou mais curta e sem o borrão nos cartões (o texto desfoca bem menos); o cartão do
  WhatsApp não fica vazio tanto tempo; e as falas do Lucas esmaecem no fim de cada rodada em vez
  de sumirem de uma vez (`onboarding/scenes.tsx`, `ui/motion.tsx`).

### 2026-12-02 16:25 — Ilha dinâmica, rodada 4 (tela cheia de verdade, sem barras de rolagem)

Pedido do usuário (02/12, com 7 imagens). Continua só no Preview (PR #57, sem merge na main).

- **Sem barras de rolagem**: todas as listas do app desligam o indicador
  (`showsVerticalScrollIndicator`/`showsHorizontalScrollIndicator={false}`) e, na Web, um CSS
  global em `app/_layout.tsx` esconde as barras.
- **Cabeçalho das páginas na faixa de cima** (multimídia): Kyte (`kyte/ui.tsx` → `Header` com a
  altura do cabeçalho e os botões parando antes da hora), Ajustes (título ao lado da ilha) e a
  lista do WhatsApp (o cabeçalho "WhatsApp ☎ +" para antes da ilha). A conversa do WhatsApp
  começa abaixo da ilha, com a cor do cabeçalho dela indo até o topo. Telas sem cabeçalho
  (apresentação e login do Kyte, conectar o WhatsApp) começam abaixo da ilha.
  `layout.headerRight` (espaço da hora) e `layout.islandMaxW` (ilha fechada no máximo 520 de
  largura) em `theme.tsx` dividem a faixa.
- **Até o rodapé**: a lista de conversas do WhatsApp vai até o pé da tela (o fim da lista para
  acima do menu); a barra de escrever continua acima do menu, e a ligação também.
- **Botões fora de trás do menu**: com o cabeçalho do Kyte subindo, "Registrar venda" ficou
  acima do menu.
- **Hora em cápsula preta** à direita, legível em qualquer fundo (Kyte escuro, mapa, claro).
- **Cartão do cliente**: o tempo para chegar foi para o lado do nome; a linha de progresso
  fica centralizada entre as setas (a seta que não existe deixa o espaço dela).
- **Lucas na ilha** sem o nome "LUCAS" no alto (só o estado: Ouvindo, Pensando…).

**Resumo para continuar em outra conversa** (rodadas 1 a 4 da ilha, 02/12): a multimídia tem a
ilha dinâmica no cabeçalho (`shell/dynamic-island.tsx`, estado em `shell/island.ts`, kit Apple em
`shell/island-ui.tsx`), o menu no rodapé (`shell/dock.tsx`) e páginas em tela cheia
(`app/(main)/_layout.tsx`, `TOP_HEADER`). O Mapa abre tudo pela ilha (`map/island-map.tsx`). Está
tudo no PR #56 (base) + PR #57 (rodadas 3 e 4), abertos e **sem merge** até o usuário liberar o
APK. Falta testar no Android real.

### 2026-12-02 13:50 — Ilha dinâmica, rodada 3 (tela cheia, cartão da rota, transições)

Pedido do usuário (02/12, com 2 imagens). Continua só no Preview: o PR #56 fica aberto, sem merge.

- **Todas as páginas em tela cheia na multimídia** (`app/(main)/_layout.tsx`): saiu a moldura de
  cantos arredondados com margens (e o fundo desfocado atrás dela, `shell/page-backdrop*`, que
  ficou sem uso). WhatsApp, Kyte, Ajustes e as outras vão de borda a borda, por trás da ilha e do
  menu do rodapé; o conteúdo começa abaixo da ilha. No WhatsApp o fundo vai até o pé da tela e a
  lista e a barra de escrever param acima do menu (`whatsapp/sim/simulated.tsx`,
  `screens/whatsapp.tsx`).
- **Cartão do cliente da rota** (`map/island-map.tsx`): sem "A caminho" e "Parada 1 de 5", só os
  minutos que faltam para chegar (ou "Você chegou"). Cliente (foto, nome, endereço) em cima com o
  fechar no canto, como nas folhas do iOS; no meio os minutos e a linha de progresso entre as
  setas de cliente anterior e próximo; embaixo Situação, WhatsApp e Lista em cápsulas iguais.
- **Lógica das setas** (`screens/mapa.tsx`): no primeiro cliente da rota não existe "anterior" e
  no último não existe "próximo" (antes a fila dava a volta). Vale também para o celular.
  Passar de cliente pelas setas ou pela Lista mantém a ilha aberta.
- **Transições da ilha** (`shell/dynamic-island.tsx`, `ui/motion.tsx`): ao abrir, as linhas da
  ilha fechada encolhem e somem com desfoque enquanto a ilha cresce, e o conteúdo aberto chega
  crescendo de leve do alto; ao fechar, o conteúdo some primeiro e as linhas voltam quando a ilha
  já está quase fechada. Quando o assunto muda, o texto antigo sai e o novo entra escalonado
  (linha de cima, depois ícone e linha grande). Dentro da ilha, cada bloco entra escalonado
  (`Stagger`): Para onde vamos?, Clientes, Rotas montadas, Começar rota?, cartão do cliente, Lista,
  Situação, mensagem do WhatsApp e ligação. Escolher uma rota passa para os clientes dela com a
  troca deslizante (antes trocava seco). Com "reduzir movimento" ligado, tudo vira fade rápido
  (`useReducedMotion`).

### 2026-12-02 13:07 — Ilha dinâmica, rodada 2 (Lucas na ilha, Apple, ligação, cliente)

Pedido do usuário (02/12, com 8 imagens). Fica só no Preview: o usuário pediu para **não subir
nada para o APK** antes de ajustar tudo, então o PR #56 continua aberto, sem merge.

- **Lucas na ilha** (`havena/island-lucas.tsx`): a nuvem do Lucas é o item do meio do menu do
  rodapé. Tocar nela (ou na ilha em repouso, ou chamar pela voz) abre a ilha grande com a nuvem
  no meio e, embaixo, o que a pessoa fala e o que o Lucas responde. Quando ele pede permissão ou
  uma escolha, as opções aparecem na própria ilha em cápsulas (Sim/Não no app; Enviar/Não enviar
  na conversa de exemplo do Preview).
- **Carregando só em processo** (`shell/pixel-icon.tsx`, `startIslandTask`/`endIslandTask`): os
  quadradinhos aparecem calculando a rota, com o Lucas pensando e enviando a mensagem. Fora disso,
  a ilha mostra o ícone do Lucas. Compartilhar localização ainda não tem um processo para ligar.
- **Hora à direita**, junto do sinal e da bateria; o **cartão da manobra** foi para o canto de
  cima à esquerda e não mostra mais chegada/tempo/km.
- **Chegada, tempo e km** ficam sempre na ilha ("Chegada 11:58 · 1:12 h · 24,6 km").
- **Ir/Encerrar** mais perto do canto de baixo à esquerda.
- **Tudo dentro da ilha aberta no Design System da Apple** (`shell/island-ui.tsx`): cores de
  sistema do modo escuro do iOS, SF Pro nos estilos do iOS, botões em cápsula, listas agrupadas,
  bordas concêntricas. "Para onde vamos?" (Cliente/Rotas), lista de clientes com busca e regiões,
  rotas montadas, "Começar rota?", Situação e Lista foram refeitos sem perder informação
  (`map/island-map.tsx`; `useCustomerSituation` saiu de `map/situation.tsx` para ser reaproveitado).
- **WhatsApp**: a notificação na ilha tem o logo do WhatsApp; tocar abre a ilha com foto, nome e a
  mensagem inteira, com Fechar e Abrir conversa.
- **Ligação** (recebida ou feita, fora da página do WhatsApp): ilha com bolinha e tempo, nome,
  microfone e foto; aberta, mostra botões redondos (encerrar, mudo, alto-falante, abrir) e a foto.
  Contatos sem foto mostram as iniciais.
- **Cliente da rota** (como a imagem 8): foto, nome como título, endereço menor, linha de
  progresso azul com o carro e botões Situação e WhatsApp (com o logo).
- **Páginas até o fim da tela**, por trás do menu do rodapé, com espaço no fim da rolagem para
  nada ficar escondido (Kyte, Ajustes, vendas, comanda). O WhatsApp continua acima do menu (a
  barra de digitar não pode ficar atrás dele) e o painel vazio dele não sobrepõe mais os atalhos.

### 2026-12-02 11:10 — Ilha dinâmica no cabeçalho e menu no rodapé (multimídia)

Pedido do usuário, com um vídeo de referência da ilha: tirar do Mapa o cartão do cliente e a
barra de busca, levar o menu de navegação da multimídia para o rodapé e colar a ilha dinâmica
no cabeçalho.

- **Base:** este trabalho parte da main + PRs #53 (mapa em tela cheia, manobra), #54
  (onboarding novo) e #55 (aviso de mensagem do WhatsApp), que entram junto.
- **Ilha dinâmica** (`shell/dynamic-island.tsx`, estado em `shell/island.ts` + testes): uma
  faixa preta fina no topo da tela e, pendurada nela, a ilha preta com os cantos de cima
  côncavos (derretendo na faixa) e os de baixo arredondados. Duas linhas como no vídeo: em
  cima, pequena e cinza, o contexto; embaixo, grande e branca, o que está acontecendo, com um
  ícone de 3×3 quadradinhos que se acendem em sequência, com brilho leve na cor do assunto
  (azul no Mapa e na rota, azul-claro navegando, verde no WhatsApp, lilás no Lucas). A largura
  acompanha o texto com mola e a troca de texto passa por um desfoque rápido. Sem zoom.
  - Repouso: data ("Quarta, 2 de dezembro") e "Falar com o Lucas" (o toque abre o Lucas).
  - Mapa sem destino: "Mapa" · "Para onde vamos?". Tocar abre a ilha com o mesmo conteúdo do
    antigo cartão: Escolher cliente e Rotas montadas ("Começar rota?" continua igual).
  - Com destino: "Parada 1 de 5 · 18 min" · nome do cliente. Tocar abre o cliente (Ver lista,
    Situação, WhatsApp, setas de parada, fechar). Navegando: "Chegada 11:58 · 1:12 hrs ·
    24,6 km". Ao chegar: "Você chegou".
  - Mensagem nova do WhatsApp: "WhatsApp · nome" e a mensagem, por ~4,5 s; tocar abre a
    conversa. Na multimídia a ilha é a casa desses avisos; o cartão que desce do topo
    (`message-banner.tsx`) continua só no celular.
  - Escolher um destino, começar a rota ou navegar fecha a ilha aberta; tocar fora também.
- **Menu no rodapé** (`shell/dock.tsx`, no lugar de `shell/sidebar.tsx`): bloco arredondado
  centrado embaixo com Mapa, Kyte, WhatsApp, Lucas e, depois de um traço, Ajustes; pontinho
  embaixo do app aberto (desliza por mola) e as bolinhas de novidade. A hora e o sinal subiram
  para as laterais do cabeçalho.
- **Páginas da multimídia** ficam entre o cabeçalho e o rodapé (`layout.headerHeight` e
  `layout.dockHeight` em `theme.tsx`). No Mapa saíram a busca e a coluna do cartão; o cartão
  da manobra fica no canto de cima, abaixo do cabeçalho, e o "Ir"/"Encerrar" no canto de baixo.
- Celular sem mudança.

### 2026-12-02 08:45 — Cartão do cliente no canto e fonte mais fina

Pedido do usuário depois de ver o mapa em tela cheia no Preview:

- **Cartão do cliente no canto de cima à direita** (multimídia), do tamanho do conteúdo. O
  cartão do WhatsApp que ficava no Mapa saiu (mensagens novas chegam pelo aviso no alto da
  tela, feito no PR #55).
- **Chegada, tempo e km saíram do cartão do cliente** e foram para o cartão da manobra (no
  alto, à esquerda). Ele continua como antes e ganhou uma setinha para baixo: tocar abre o
  cartão e mostra chegada, tempo e km; tocar de novo fecha. Antes do "Ir" o cartão mostra o
  destino ("Pronto para navegar, com voz"). O cartão do cliente fica só com nome, endereço,
  Situação, WhatsApp e as setas da rota.
- **Cartão da manobra encostado na barra lateral**, com a mesma folga que a barra tem da
  borda da tela, e alinhado com o topo dela.
- **Fonte um pouco mais fina:** títulos passaram de Bold para Semibold e destaques
  (headline) de Semibold para Medium, na escala do app (`type` em `src/theme.tsx`). Kyte e
  WhatsApp mantêm as fontes deles.

### 2026-12-02 08:20 — Mapa em tela cheia, com os cartões por cima (multimídia)

Pedido do usuário: o mapa passa a ocupar a tela inteira e os cartões do WhatsApp e do
cliente ficam só por cima dele.

- **Multimídia:** o mapa deixou de ficar num quadro à esquerda; agora vai de borda a borda,
  passando por trás da barra lateral (que não tem mais faixa de fundo no Mapa). A busca, a
  orientação e o botão "Ir" continuam à esquerda; a coluna da direita flutua sobre o mapa.
- **Cartões do tamanho do conteúdo:** o WhatsApp fica em cima no tamanho de painel e o
  cartão de baixo ("Para onde vamos?", cliente, rota do dia, Situação, Lista) fica só do
  tamanho do que mostra, encostado embaixo; entre os dois aparece o mapa. Listas longas
  (escolher cliente, rotas, Lista com muitas paradas) crescem até o WhatsApp e rolam por
  dentro. Antes os dois cartões sempre preenchiam a coluna inteira.
- **Mapa centrado na área livre:** o ponto de interesse (você, o cliente ou a rota) fica no
  meio do espaço entre a barra lateral e os cartões, e no app o botão de centralizar fica ao
  lado da coluna de cartões.
- **Celular:** já era mapa em tela cheia com a aba puxável por cima; não mudou.
- Código: `FloatColumn` no lugar de `MorphColumn` em `src/screens/mapa.tsx` (cada cartão
  avisa a altura do conteúdo por `onFit`), `src/map/live-map.tsx` (área livre e botão),
  `src/shell/sidebar.tsx` (sem fundo no Mapa).
### 2026-12-02 08:45 — Aviso de mensagem nova do WhatsApp no alto da tela

Pedido do usuário: quando chegar uma mensagem do WhatsApp, aparece uma notificação no
cabeçalho, um retângulo arredondado com a foto de quem mandou, o nome como título e a mensagem
como subtítulo; desce de cima, fica uns três segundos e sai subindo; o fundo dela desfoca o que
está atrás.

- **Aviso** (`shell/message-banner.tsx`, montado em `app/(main)/_layout.tsx`): no celular, logo
  abaixo da câmera, na largura da tela; na multimídia, centralizado em cima do conteúdo e maior.
  Bordas concêntricas (o canto acompanha a foto redonda). Só movimento vertical, sem zoom. Tocar
  abre a conversa no WhatsApp; arrastar para cima fecha antes da hora. Uma mensagem nova
  enquanto o aviso está na tela troca o aviso. Mensagem da conversa que já está aberta não avisa.
- **Desfoque:** na Web e no iOS é o desfoque do sistema. No Android o desfoque ao vivo continua
  desligado (travava o app); o aviso tira uma foto pequena da tela quando aparece e mostra essa
  foto borrada atrás dele.
- **App instalado:** a ponte do WhatsApp Web passa a ler a lista de conversas também fora da aba
  WhatsApp (a cada ~2 s, sem ler as mensagens); quando sobe o número de não lidas de uma conversa
  e a prévia muda, vira aviso (`whatsapp/incoming.ts` + testes, `live/store.ts`, `live/script.ts`).
- **Ajustes → Notificações:** "Mensagens do WhatsApp" liga/desliga o aviso (fica só a bolinha).
  No Preview, "Simular mensagem recebida": em 3 s uma mensagem fictícia chega (entra na conversa
  com não lida, acende a bolinha e mostra o aviso), dá tempo de ir para o Mapa. No Preview uma
  mensagem também chega sozinha 8 s depois de entrar no app.
- Falta testar no aparelho com o WhatsApp real (leitura da lista fora da aba e a foto do perfil).
### 2026-12-02 08:15 — Onboarding refeito

Pedido do usuário: o onboarding não estava legal; veio uma referência de telas escuras com
cartões empilhados, pontos de página, título grande, subtítulo cinza e botão grande.

- **Sempre escuro** (o resto do app continua claro por padrão): `ThemeScope` em `theme.tsx`
  força o tema só nas telas do onboarding e das permissões. O login (aurora) não mudou.
- **Molde novo** (`onboarding/stage.tsx`): logo pequeno no topo, cartões soltos no meio e uma
  folha com a borda de cima arredondada e um fio azul, com pontos de página, título, texto e
  o botão branco. Celular: a folha sobe de baixo. Multimídia: a folha fica na direita, na
  altura inteira, com tudo grande. "Pular" continua.
- **Quatro etapas** (antes eram três), com cartões novos em `onboarding/scenes.tsx`: clientes do
  Kyte (três cartões coloridos empilhados com valor e "Vender"), rota do dia (paradas ficando
  azuis com ✓ e "Chegada 11:58"), WhatsApp (mensagem pronta do Lucas e o botão de enviar
  pulsando) e Lucas (pergunta e resposta em volta da nuvem). Cores só azul, cinza e anil; o
  verde só no cartão do WhatsApp.
- **Permissões** (localização e microfone) no mesmo molde: ícone grande com anéis pulsando e
  um selo do que a permissão libera; "Permitir" e "Agora não".

### 2026-12-01 20:00 — Cartão do cliente: Lista, Situação e altura (celular)

Pedido do usuário, testando o Preview no celular:

- **Um cliente só não puxa outros:** ao escolher um cliente fora da rota do dia, o cartão não
  mostra mais "Lista" (antes listava as paradas da rota planejada). Na rota do dia com mais
  de um cliente a Lista continua.
- **Situação sem seta de voltar** no celular (aba e cartão de navegação): tocar de novo no
  botão Situação fecha. Na multimídia, onde a Situação cobre o botão, a seta continua.
- **Aba do celular do tamanho do conteúdo:** com pouca informação, a aba do cliente para
  onde o conteúdo acaba em vez de subir até o topo da tela; com mais conteúdo (Situação com
  várias vendas), cresce até o topo e rola. Opção `fit` do `DragSheet` em
  `map/phone-sheet.tsx` (mede o cabeçalho e o conteúdo).

### 2026-12-01 19:35 — Situação do cliente no cartão do Mapa

Pedido do usuário: tirar a palavra "Destino", trocar "Última venda" e o botão da comanda por
um botão **Situação** e deixar os botões mais perto das informações do cliente. A Situação
mostra quanto o cliente deve e por quê; como a Brasil Cosméticos anota as parcelas na
observação da venda, a observação aparece junto.

- **Cartão do cliente** (celular navegando, aba do celular, multimídia com e sem rota): um
  botão "Situação" no lugar de "Última venda" e "Histórico"; o WhatsApp continua. Sem rota,
  não há mais a linha com "Destino" (na rota continua "Ver lista" e "Parada 1 de 5") e os
  botões sobem para perto do nome.
- **Situação:** "Deve R$ 900,00 · de 2 vendas em aberto" (ou "Sem dívidas" / crédito). O valor
  vem do saldo da Conta do Kyte; sem saldo, é calculado pelas vendas fiado menos os
  recebimentos registrados pelo Lucas. Embaixo, "Por que deve": as vendas fiado mais recentes
  até cobrir a dívida (a mais antiga pode aparecer como "falta R$ 300,00, de R$ 450,00"),
  cada uma com data, número, itens e a **observação inteira**, com o número de parcelas
  quando dá para ler ("Observação · 3x"). Tocar numa venda abre a comanda no Kyte. Outras
  vendas recentes com observação aparecem em seguida.
- **Kyte:** a leitura das vendas agora traz a observação (`note`), e a venda feita pelo
  GoClient guarda a observação do carrinho.
- Código: `customerSituation`, `customerFor` e `installmentsIn` em `kyte/model.ts` (+ testes),
  `map/situation.tsx` (novo), `map/nav-card.tsx`, `map/phone-sheet.tsx`, `screens/mapa.tsx`;
  saíram `map/last-sale.tsx` e `map/client-history.tsx`. Exemplos do Preview em
  `kyte/sample.ts` (Menezes Moda Masculina deve R$ 900 em duas vendas parceladas).
- Falta conferir com a conta real do Kyte o nome do campo da observação e do pagamento
  fiado.

### 2026-12-01 19:30 — App fluido de novo (Preview e multimídia)

Pedido do usuário: o app, até no Preview, estava travando e menos fluido. Medido com o
Preview em Chrome com a CPU 4× mais lenta (como um celular), comparando a main de hoje com a
de antes das mudanças do dia e com o design Apple + WhatsApp (#46 e #47).

- **Causa principal:** o fundo desfocado atrás das páginas da multimídia (`PageBackdrop`)
  tirava uma "foto" da página copiando a página inteira (html-to-image) logo ao trocar de aba
  (duas vezes) e depois a cada 3 s. No WhatsApp e no Kyte cada cópia travava a tela por
  0,5 a 1,5 s. Agora no Preview o fundo é a cor do tema, sem cópia
  (`shell/page-backdrop.web.tsx`); no aparelho a foto continua, mas só ao trocar de aba e a
  cada 15 s (a mesma mudança do PR #47). Resultado medido ao abrir o WhatsApp: de 8 para 81
  quadros desenhados no mesmo 1,5 s, e nada de travadas com a página parada (antes ~1 s de
  travada a cada 3 s).
- **Mapa:** os cartões que mudam de forma (busca, coluna da direita, botão Encerrar, cartão
  da navegação) e as trocas com `Morph` guardavam, parados, uma camada de vidro invisível e
  um `filter: blur(0px)`, que obrigam o navegador a redesenhar o cartão à parte. Agora o
  desfoque de movimento só existe durante a animação (`useMotionBlur` em `ui/motion.tsx`).
  O Mapa da multimídia passou de 12 para 3 camadas de desfoque com a tela parada.
- Nenhuma função saiu. As mudanças do dia (Ajustes, busca do Mapa, comanda) não pioraram os
  tempos; o peso vinha do fundo desfocado somado às páginas mais pesadas do WhatsApp.
### 2026-12-01 19:25 — Kyte volta ao design oficial; Ajustes até o rodapé

Pedido do usuário: não mexer no design do Kyte (fica como o Kyte oficial, nada no estilo
Apple); o resto do app continua no estilo Apple. E a página de Ajustes não deve ficar cortada
em cima da barra de abas.

- **Kyte:** desfeita a rodada 2 do design Apple nas telas do Kyte (`kyte/ui.tsx`,
  `kyte/screens/*`, `kyte/sell/*` iguais à main): verde do Kyte, cartão escuro do Início,
  abas com sublinhado, como antes.
- **Ajustes (celular):** a página vai até o rodapé da tela, passando por trás da barra de abas
  flutuante; a última linha ("Sair da conta") para acima da barra.

### 2026-12-01 15:20 — Design system da Apple, rodada 2: Kyte e nomes das abas

Pedido do usuário: a primeira rodada mudou pouco (só a barra de abas); aprofundar o visual
da Apple e poder ligar/desligar os nomes das abas.

- **Kyte no estilo Apple:** fundo agrupado cinza-claro, cartões brancos com cantos de 26,
  rótulos com as cores de sistema e o azul do sistema no lugar do verde/azul-ardósia do Kyte.
  O Início deixa de ter o cartão escuro (valor do dia em preto, "Hoje" em cinza). Abas da
  venda (Itens/Detalhes/Cliente) viram controle segmentado; botões em cápsula, "+" redondo,
  "Voltar" em azul, sem textos em caixa alta. Código: `kyte/ui.tsx` (paleta `KY`),
  `kyte/screens/*`, `kyte/sell/*`.
- **Ajustes → Aparência → Nomes das abas** (só no celular): liga/desliga os nomes embaixo
  dos ícones do menu. Fica salvo no aparelho (`shell/tab-labels.ts`).
- Volta ao visual anterior: reverter o PR #46 (ponto de retorno `c55b57f`).
### 2026-12-01 15:15 — "Enviar para" escurece a tela toda e fica dentro da moldura

Pedido do usuário: no "Compartilhar localização" do Mapa, o fundo escurecia menos o menu de
navegação, e a janela tinha de ficar dentro da moldura da tela, com os cantos arredondados.

- A janela "Enviar para" (Mapa e comanda do Kyte) agora abre numa camada por cima da tela
  inteira (`ui/portal.tsx`, `PortalHost` no layout principal, acima das barras e abaixo do
  Lucas): o escuro cobre também a barra lateral da multimídia e a barra de abas do celular.
- Multimídia: a janela é um cartão solto no meio da tela, com os quatro cantos arredondados
  e a mesma folga em cima e embaixo. Celular: sobe de baixo até perto da câmera, como as
  folhas do iOS, por cima da barra de abas.
- Conferido no Preview (multimídia 1280×600 e celular 390×844), no Mapa e na comanda.

### 2026-12-01 19:20 — WhatsApp: menu de segurar sem cobrir a barra de digitar

Pedido do usuário (print do celular): ao segurar a mensagem, as opções cobriam a barra de
digitar e o conjunto ficava confuso.

- O menu fica entre o cabeçalho e a barra de digitar (`safe` em `MessageMenu`), sem cobrir
  nenhum dos dois. Ordem: lista embaixo da mensagem, lista em cima, lista ao lado do balão
  e, se nada couber, uma **barra compacta** (ícone e nome numa fileira só: Copiar,
  Responder, Encaminhar, Editar, Apagar).
- O fundo escurece mais, para só a mensagem (que continua parada) ficar em destaque.
- Tamanhos das opções calculados, sem medir na tela: nada pula de lugar ao abrir.

### 2026-12-01 15:25 — WhatsApp, segunda rodada (mensagem parada, reações, ligação, leveza)

Pedido do usuário depois de testar o Preview: o app travava, as reações às vezes não
apareciam (ou só o coração), ao segurar a mensagem ela mudava de lugar e o menu ainda
saía da tela, e a ligação não estava igual à do WhatsApp.

- **Segurar a mensagem** (`MessageMenu` em `sim/msg-actions.tsx`): a mensagem fica no mesmo
  lugar e do mesmo tamanho (medida com `measureLayout` ao segurar). O fundo só escurece (sem
  desfoque nem foto da tela, mais leve). Reações em cima da mensagem; opções embaixo, ou em
  cima, ou ao lado do balão quando não cabem; nunca fora da tela.
- **Reações no balão:** o emoji é desenhado grande e reduzido (`SmallEmoji`), porque o Safari
  do iPhone não desenhava emojis pequenos com a tela reduzida (só o coração aparecia).
- **Ligação no celular** (`sim/call-layer.tsx`) igual às fotos do WhatsApp do iPhone:
  minimizar, nome e "Chamando…", adicionar pessoa e mensagem no alto; foto grande; painel com
  Alto-falante, Vídeo, Silenciar, Mais, Encerrar e Compartilhar (Vídeo, Mais, Compartilhar e
  adicionar pessoa ficam apagados: o GoClient não tem vídeo nem tela).
- **Ligação minimizada:** faixa escura no alto com silenciar, "📞 Nome - Chamando" (ou a
  duração) em verde e encerrar (`CallBar`). No celular aparece em qualquer página e as páginas
  descem para ela caber; na multimídia, fora do WhatsApp, vira uma cápsula no canto de cima.
  Substitui o cartão mínimo antigo (`CallMini`).
- **Leveza:** no Preview o fundo da multimídia não tira mais foto da página a cada 3 s (a
  cópia da página travava a tela); no aparelho, a cada 15 s (`shell/page-backdrop.tsx`).

### 2026-12-01 14:30 — WhatsApp mais fiel ao original (menu, reações, encaminhar, ligação, sem zoom)

Pedido do usuário (prints do celular e da multimídia): o menu de segurar a mensagem saía da
tela, a reação não aparecia no balão, não dava para fechar o menu tocando fora, a tela
aproximava sozinha ao tocar na caixa de texto, e a lista de conversas, o encaminhar e a
ligação não estavam iguais aos do WhatsApp.

- **Menu ao segurar** (celular e multimídia, `sim/msg-actions.tsx`): reações, mensagem e
  opções sempre inteiras na tela. Mensagem alta (localização, foto) aparece cortada embaixo e,
  se ainda não couber, o conjunto inteiro diminui por igual. Tocar em qualquer lugar fora das
  reações e das opções fecha o menu (antes só fechava escolhendo uma opção).
- **Reação no balão:** no Safari do iPhone o emoji da reação não desenhava (só o fundo
  branco aparecia) por causa da animação de crescer do zero; agora entra com opacidade.
- **Sem zoom no Preview** (`preview/no-zoom.ts`): viewport sem escala, sem zoom de dois
  toques e, ao tocar num campo de texto, a letra sobe só o bastante para o iPhone não
  aproximar a tela. Vale para todos os campos do app.
- **Conversas no celular** (`sim/phone.tsx`), como no WhatsApp do iPhone: "…" à esquerda
  (Ligações, Ler tudo, Nova conversa), câmera e "+" verde à direita, título grande embaixo,
  filtros Tudo/Não lidas/Favoritas/Grupos sem borda, prévia da última mensagem em até duas
  linhas. A câmera escolhe a conversa e manda a foto.
- **Encaminhar para** (celular e multimídia): Cancelar e título, busca, "Conversas
  recentes" com foto, nome e recado, círculo de seleção à direita; com alguém escolhido sobe
  a barra com "Adicionar mensagem", os nomes e o botão verde de enviar. A mensagem extra vai
  logo depois do encaminhamento (`forwardBatch` em `msg-ops.ts`, com teste; no app
  instalado, `liveForward` em `live/store.ts`).
- **Ligação no celular** (`sim/call-layer.tsx`), no desenho do WhatsApp: fundo escuro com os
  desenhos do papel de parede, minimizar, "Criptografada de ponta a ponta", nome grande,
  foto no meio e a barra arredondada só com ícones (mensagem, alto-falante, silenciar e
  encerrar). Continua sem vídeo.
- Falta testar no Android com a conta real (encaminhar com mensagem extra pelo WhatsApp Web).
### 2026-12-01 14:45 — Comanda: PDF baixa o arquivo, sem Email, "Enviar para" corrigido

Pedido do usuário (prints 10 e 11): tirar o Email da comanda, o PDF só baixar o PDF da
comanda, e a janela "Enviar para" rolava demais (o último contato parava quase no topo) e
tinha a animação de entrada e saída quebrada.

- **PDF** (multimídia e celular): baixa "Comanda N - Cliente.pdf", sem abrir impressão nem
  compartilhar. No Android, na primeira vez o seletor de pasta abre em Download; a pasta
  fica salva e das próximas vezes o PDF vai direto, com o aviso "PDF salvo em Download".
  No Preview é o download do navegador. O arquivo é gerado no próprio app
  (`kyte/print/pdf.ts`, com teste), no formato da comanda impressa.
- **Email** saiu da barra da comanda (ficam PDF, Imprimir e Compartilhar).
- **"Enviar para"** (`whatsapp/share-sheet.tsx`): a lista termina no último contato (sem
  a folga fixa de antes) e, com alguém escolhido, para logo acima da barra de envio. A
  folha só entra depois de medida, sobe e desce no thread nativo, e fechar várias vezes
  seguidas (×, fundo, Enviar) não quebra mais a saída. Ganhou `title` e `thumb` opcionais.
- As listas de contatos do "Enviar para" ficaram num lugar só (`whatsapp/share-targets.ts`),
  usado pelo recibo do Kyte e pelo "Compartilhar localização" do Mapa.
- Falta testar no aparelho: gravar o PDF na pasta escolhida.

### 2026-12-01 14:33 — Busca do Mapa sem opções repetidas

Pedido do usuário: a busca do Mapa repetia o que o cartão do destino já tem (Clientes e
Rotas), o atalho Clientes levava para o Kyte, e o "…" dos recentes e o "Compartilhar
localização" não faziam nada.

- **Favoritos** no lugar dos atalhos Clientes/Rotas (celular e multimídia): **Casa**,
  **Trabalho** e **Rota de hoje**. Casa/Trabalho sem endereço mostram "Adicionar": a busca
  abre para escolher um cliente ou lugar e grava o endereço (segurar troca; "Remover" apaga).
  Com endereço, tocar traça a rota até lá. "Rota de hoje" abre "Começar rota?" com a última
  rota montada (no celular, também dá para montar uma nova).
- **Clientes** aparecem direto na busca, com **tags de região** (no app, os bairros dos
  clientes do Kyte; no Preview, as regiões de exemplo). "Ver todos" mostra a lista inteira
  ali mesmo, sem ir para o Kyte.
- **Recentes de verdade**: todo cliente ou lugar escolhido entra nos recentes (até 8,
  gravados no aparelho). O **"…"** abre embaixo da linha **Editar** (nome e endereço),
  **Compartilhar** e **Apagar**; nada abre por cima da tela, então nada fica cortado.
- **Compartilhar localização** (e Compartilhar de um recente) abre o mesmo "Enviar para" do
  WhatsApp do recibo do Kyte: no app, a conversa abre com o texto e o link do mapa escritos
  e a pessoa toca em enviar; no Preview chega como localização nas conversas simuladas.
- Saíram as repetições: no celular, a seção "Rota de hoje" e "Montar rota do dia" (ficam em
  Rota de hoje); na busca, o chip "Rota de hoje"; na multimídia, a linha "Começar: …".
- Código: `map/places-model.ts` (regras + testes), `map/places.ts` (Casa, Trabalho e
  recentes no aparelho), `map/search-parts.tsx` (Favoritos, Clientes, Recentes),
  `map/share-host.tsx` ("Enviar para" por cima do Mapa), `map/phone-sheet.tsx`,
  `map/car-search.tsx`, `map/stops.tsx` (grava os recentes).
- Falta testar no aparelho: a localização atual (GPS) no texto compartilhado.
### 2026-12-01 14:35 — Design system da Apple (para testar)

Pedido do usuário: deixar o app com a cara da Apple (iOS 26), no celular e na multimídia,
podendo voltar atrás se não gostar. O WhatsApp fica de fora (segue o visual do WhatsApp).

- **Ponto de retorno:** commit `c55b57f` (última versão da main antes desta mudança). Para
  voltar, basta reverter o PR "Design system da Apple"; as outras mudanças do dia continuam.
- **Barra de abas do celular:** como no iOS 26, cada aba tem símbolo cheio monocromático e o
  nome embaixo (Mapa, Kyte, Lucas, WhatsApp, Ajustes); a aba ativa fica no azul do sistema.
- **Componentes:** botões, campos de busca e controle segmentado em cápsula; listas agrupadas
  com cantos mais arredondados no celular (na multimídia continuam concêntricas à moldura);
  células com a altura do iOS no celular; título grande de 34 pt, sem a linha de subtítulo
  embaixo (fica só para leitores de tela).
- **Tokens (`@goclient/design-tokens`):** cores de sistema da Apple no escuro e no claro
  (`lightColors`), escala do Dynamic Type com o espaçamento entre letras do SF Pro, raio de
  26 e molas no estilo do iOS.
- O mapa não mudou (nada a mais é desenhado nele). Código: `ui/primitives.tsx`,
  `shell/tab-bar.tsx`, `packages/design-tokens`. Documentação em `docs/design.md`.

### 2026-12-01 14:30 — Ajustes: toda opção com função de verdade

Pedido do usuário: a tela de Ajustes tinha botões que não faziam nada. Agora cada linha faz
algo no app instalado (sem dados de exemplo) e o que não tinha como funcionar saiu.

- **Conta** (linha do topo): mostra o nome da loja do Kyte (antes era um nome fixo e um
  "plano Pro" que não existe). Abre a subpágina Conta: Kyte (entrar/abrir, diagnóstico, sair),
  WhatsApp (abrir/conectar) e a impressora da comanda escolhida.
- **Respostas por voz** (Lucas): desligado, o Lucas responde só pela legenda e volta a ouvir
  depois do tempo de leitura. Fica salvo no aparelho.
- **Navegação com voz**: liga/desliga a fala das manobras na rota (fica salvo).
- **Modo offline**: ligado, o Lucas e o mapa usam só o que está no aparelho (IA offline,
  mapa baixado), mesmo com internet. Desligado por padrão (antes era um botão sem efeito).
- **Permissões**: subpágina com o estado real de Localização, Microfone e Dispositivos por
  perto (impressora Bluetooth). Toque pede a permissão; recusada de vez, abre os ajustes do
  aparelho. Lê de novo ao voltar dos ajustes.
- **Sobre**: versão e número da compilação do APK, commit, aparelho, "Baixar a versão mais
  nova" (APK do automotive-latest), serviços usados e o tempo de resposta (antes ficava solto
  na lista).
- **Sair da conta**: pede confirmação; sai do Kyte neste aparelho e volta para o início (o
  WhatsApp continua vinculado).
- **Saíram**: Idioma (o app só tem português) e as linhas só informativas "Mapa" e "Kyte" de
  integrações (o Kyte foi para a Conta; os serviços, para Sobre).
- Subpáginas abrem com "‹ Ajustes" e o voltar do Android volta para a lista.
- Código: `src/settings/` (prefs com teste, permissions, bluetooth, pages),
  `app/(main)/configuracoes.tsx`, `havena/voice.ts`, `havena/connectivity.ts`,
  `map/navigation.ts`; o workflow do APK passa número da compilação e commit para o app.
- Falta testar no aparelho: pedidos de permissão e o download do APK pelo navegador.

### 2026-12-01 07:45 — Mapa sem internet (rota, voz e busca na região baixada)

Pedido do usuário: "quero que o mapa seja off-line … eu ando muito em periferia". Obrigatório:
o mapa e o app continuam fluidos, sem travar.

- **Ajustes → Mapa sem internet:** escolhe o raio (25, 50 ou 100 km, cerca de 45, 150 ou
  450 MB) e baixa o mapa em volta de onde o aparelho está. Mostra o andamento, pausa e continua
  de onde parou (também se a internet cair), "Baixar de novo aqui" e "Apagar mapa baixado".
  Fica na pasta interna do app (`mapa-offline/`): blocos do mapa do OpenFreeMap (níveis 0 a 14,
  o mesmo desenho do mapa online), letras, ícones, o estilo e o índice da busca. Não vem no APK.
- **Mapa:** com o pacote, o mapa lê os blocos do aparelho (leitura nativa de arquivo, mais
  rápida que a internet) e só pede à internet o que estiver fora da região. Sem pacote, nada
  muda. `map/map-html.ts` (`gcoff://`), `map/live-map.tsx`.
- **Rota sem internet:** quando não há internet (ou o OpenRouteService não responde em 15 s),
  a rota é calculada no aparelho a partir das ruas do mapa baixado (mão de direção, tipo de
  via e velocidade de cada uma), com as instruções de voz em português ("Vire à direita na
  Rua B"). O cálculo roda numa página invisível com o próprio motor JavaScript, fora da linha
  do app, que só existe enquanto há trabalho: a tela não trava. `map/offline/engine-core.ts`
  (com testes), `map/offline/engine-host.tsx`, `computeRoute` em `map/routing.ts`.
- **Busca sem internet:** ruas, lugares, bairros e cidades da região (com bairro e cidade de
  cada um), sem precisar de acento nem de "rua", o mais perto primeiro. Serve à busca do Mapa,
  à busca de endereço dos clientes e ao Lucas. `map/offline/search.ts` (com testes).
- Sem bibliotecas novas: a leitura dos blocos (`engine-core.ts`) é código próprio, convertido
  para a página do motor por `scripts/vendor-maplibre.mjs`.
- Limites: vale só dentro do raio baixado; sem internet a fila não é reordenada pelo
  OpenRouteService (segue a ordem montada). **Falta testar no aparelho** o download e uma rota
  sem internet.

### 2026-12-01 07:40 — Lucas na frente de tudo, ouvindo e falando no Android, e indo a qualquer lugar

Pedido do usuário (itens 2, 3 e parte do 10 da lista de 01/12): o Lucas aparecia atrás de
botões e cartões, não ouvia nem falava no APK, e só levava até clientes.

- **Lucas por cima de tudo** (celular e multimídia): a camada do Lucas e das janelas ganhou
  `zIndex` e `elevation` 1000 e `collapsable={false}`. No Android a View era "achatada" e a
  página (zIndex 2), os cartões com sombra e a barra de abas (elevação 50) eram desenhados por
  cima dele. Arquivo: `src/app/(main)/_layout.tsx`.
- **Ouvir:** o Lucas usa o reconhecimento de voz do Google quando ele está instalado (muitos
  aparelhos vêm com o da marca como padrão, que não entende pt-BR ou não funciona com outros
  apps). Se o do Google não tiver pt-BR, volta para o padrão. Sem nenhum serviço, ele avisa
  para instalar/atualizar o app Google. Abrir o Lucas sempre pega o microfone, mesmo se a
  página do WhatsApp Web tiver ficado presa nele (antes ele ficava surdo para sempre); a
  ativação por voz volta depois de 10 min nessa situação. Erro "ocupado" fecha e reabre.
- **Falar:** se a voz masculina escolhida falhar ou o motor de voz não der sinal em 3,5 s, ele
  fala de novo com a voz padrão do aparelho (antes a falha era muda e a resposta ficava só na
  legenda). Problemas do microfone agora são ditos em voz alta, com o motivo (sem permissão,
  sem serviço de voz, sem conexão).
- **Registro para diagnóstico:** linhas `[gc-lucas]` no logcat (serviço de voz, permissão,
  erros, voz escolhida). O teste no emulador (`scripts/smoke-phone.sh`) agora abre o Lucas,
  tira print e mostra esses registros.
- **Ir a qualquer lugar pela voz:** "me leva até a Avenida Paulista", "vamos pro shopping",
  "coloca o posto da Rua X na rota" procuram no mapa (com internet), e não só nos clientes. O
  que parece lugar (rua, avenida, bairro, shopping, posto, números…) é procurado no mapa
  primeiro; o resto, nos clientes do Kyte e depois no mapa. Escolhe o resultado mais perto do
  carro e pergunta antes de traçar ("Traço a rota até Avenida Paulista, São Paulo, agora?").
  Não depende da IA da nuvem, então responde mais rápido. Regra `looksLikePlace` em
  `packages/core/src/offline-brain.ts` (com testes); fluxo em `havena/offline-brain.ts`.
- Nada pesa mais o app: sem bibliotecas novas; o mapa não foi alterado.
- Falta testar num aparelho de verdade: falar com o Lucas e ouvir a resposta.

### 2026-12-01 07:30 — WhatsApp com o design do GoClient, menu da mensagem e onda de áudio

Pedido do usuário: no APK o WhatsApp aparecia como o WhatsApp Web cru, e não com o desenho
preparado; segurar a mensagem deve abrir um menu (copiar, responder, reagir, encaminhar,
editar, apagar) com o fundo desfocado; arrastar responde; mensagens com animação de entrada e
saída; onda da gravação de áudio como a do WhatsApp, com barras de alturas diferentes mas
coerentes. Sem deixar o app pesado.

- **Telas do GoClient com as conversas reais:** o WhatsApp Web continua rodando (sessão salva,
  QR só na primeira vez), agora escondido. Um script (`whatsapp/live/script.ts`) lê a lista de
  conversas, as mensagens da conversa aberta e o QR code, e manda ao app só quando algo muda;
  as telas do celular e da multimídia (as mesmas do Preview) mostram esses dados
  (`whatsapp/live/store.ts`). Cada toque vira a ação lá: abrir conversa, enviar, responder,
  reagir, encaminhar, editar, apagar, gravar e tocar áudio, limpar/bloquear/apagar conversa.
  Nada sai sem um toque da pessoa. Fotos de perfil e miniaturas das fotos vêm da página.
- **Conectar:** antes do vínculo, tela própria com o QR code do WhatsApp Web e os três passos.
  "Conectar com número de telefone" (e o "+" de anexos, que as telas ainda não fazem) abre o
  WhatsApp Web original, com o botão "Voltar ao GoClient".
- **Sem dados fictícios no app:** no aparelho não há mais conversas nem ligações de exemplo;
  as Ligações ficam vazias com o aviso de que o WhatsApp Web não faz ligações.
- **Segurar a mensagem** (`whatsapp/sim/msg-actions.tsx`): fundo desfocado (no Android, uma
  foto pequena da conversa borrada uma vez, sem desfoque ao vivo), a mensagem em destaque,
  reações rápidas em cima (👍 ❤️ 😂 😮 😢 🙏 e "+") e o menu Copiar, Responder, Reagir,
  Encaminhar, Editar (só nas próprias mensagens de texto, como no WhatsApp) e Apagar (em
  vermelho; "para todos" ou "para mim"). Encaminhar escolhe uma ou mais conversas.
- **Arrastar para responder:** a própria mensagem para a esquerda, a da outra pessoa para a
  direita; aparece a setinha e, ao soltar, a barra "respondendo" em cima do campo (nome
  colorido, texto ou "Mensagem de voz (0:04)" e o X). A resposta sai com a citação no balão.
  A mesma barra serve para "Editar mensagem".
- **Animações:** mensagens novas sobem com mola; apagadas encolhem e somem, e a lista fecha
  o espaço. Reações aparecem com um pulo. Tudo no driver nativo.
- **Onda da gravação** (`whatsapp/sim/voice.tsx`): barras que entram pela direita e andam
  para a esquerda, cada uma nascendo baixinha e crescendo até a sua altura; o volume é
  suavizado entre vizinhas e cada barra tem uma pequena variação própria. No aparelho o
  volume vem do microfone que o WhatsApp Web está usando.
- **Leveza:** a leitura roda a cada 0,7 s só com a aba WhatsApp aberta (nas outras abas só a
  bolinha de não lidas) e só manda dados quando mudam.
  07:35: também para com o app em segundo plano, e as miniaturas das fotos ficaram menores
  (240 px), para o app não travar (reforço do usuário).
- Testes: `whatsapp/sim/msg-ops.test.ts`. Conferido no Preview (celular e multimídia). **Falta
  testar no Android com a conta real:** o WhatsApp Web muda de tempos em tempos e a leitura
  depende das marcas da página; se algo falhar, o WhatsApp Web original continua acessível.

### 2026-12-01 07:15 — Busca de lugares, mapa sem + e −, "Começar rota?" e cartão da rota no celular

Pedido do usuário (itens 5, 10, 11 e 12 da lista de 01/12). O motor do mapa não mudou.

- **Mapa sem + e −** (multimídia também): o zoom é só na pinça. O botão de centralizar fica no
  canto de cima à direita do quadro do mapa, ao lado do cartão do WhatsApp (em rota, logo abaixo
  da orientação). As margens do mapa na multimídia passaram a contar só o quadro dele (antes
  contavam a coluna de cartões, e o botão ia parar no meio do mapa). `map/map-html.ts`
  (`controls`), `map/live-map.tsx`.
- **Busca com "Clientes" e "Lugares"** (celular e multimídia): além dos clientes, a busca acha
  ruas, bairros, cidades e lojas (OpenRouteService, perto do carro; espera parar de digitar e só
  procura com 3 letras ou mais). Tocar num lugar traça a rota até ele, sem colocá-lo na rota do
  dia; o cartão do lugar não mostra Kyte nem WhatsApp. No APK com o Kyte logado, "Clientes" vem
  do Kyte. Código: `map/place-search.ts`, `goPlace`/`isPlace` em `map/stops.tsx`. No Preview, o
  lugar é um exemplo com o texto digitado.
- **"Começar rota?" reformulada:** uma linha só, tudo na mesma altura — botão de voltar,
  título com a rota e "Ir". Saíram o cabeçalho "Rotas" repetido e o link "‹ Rotas montadas"
  (`map/saved-routes.tsx`).
- **Cartão da rota no celular** (navegando, `map/nav-card.tsx`): o endereço aparece uma vez
  só, embaixo do nome, em letreiro. Tocar abre as opções da multimídia: "Ver lista" e "Parada
  1 de 5", Última venda, Histórico, WhatsApp e as setas de parada. A lista (reordenável), a
  comanda e o histórico abrem no próprio cartão, numa área com rolagem. Saíram o "Pedido", a
  pílula da região e o bloco "Endereço". O cartão antes de navegar (`RouteSheet`) também ganhou
  Lista, Última venda, Histórico e WhatsApp, com o endereço em letreiro.
- Falta conferir no aparelho: o botão de centralizar no quadro da multimídia e a busca de
  lugares com a chave real do OpenRouteService.

### 2026-12-01 07:10 — Kyte real, APK sem dados fictícios, cancelada some, Diferencial rolável

Pedido do usuário (itens 4, 6, 7 e 13 da lista de 01/12).

- **Login do Kyte (item 6):** a página do Kyte abre em `web.kyteapp.com/` e só depois vai para
  o login; o app tratava "fora de /login" como "entrou", então nunca mostrava o login e as telas
  ficavam vazias ("Entre no Kyte para ver os seus dados"). Agora só conta como logado com sinal
  da conta (menu do Kyte logado ou usuário do Firebase guardado pela página); campo de senha ou
  endereço de login = sem conta (`kyte/bridge.ts`). O valor lembrado antigo é ignorado
  (`kyte.logged.v2`) e, se a janela invisível descobre que a conta saiu, a aba Kyte volta para
  o login (`onKyteSession` em `kyte/agent.tsx`). Não existe API pública do Kyte: o caminho
  continua sendo o Kyte Web real dentro do app.
- **Kyte completo:** novo item no menu ☰ do Kyte que abre o Kyte Web real com o menu dele, para
  mexer em tudo da conta (o que as telas do GoClient ainda não fazem). Ao sair, as telas releem
  os dados.
- **Sem dados fictícios no APK (item 4):** `mocks/data.ts` só tem clientes, produtos, rota de
  hoje e regiões ("Centro", "Zona Norte"…) no Preview. No APK os clientes vêm só do Kyte; a
  seção "Recentes" de exemplo do celular some. O Preview continua com os exemplos.
- **Venda cancelada (item 7):** some do Histórico, do Início, da ficha do cliente, da última
  venda, do Diferencial e da conta (filtro em `kyte/store.ts`; ids cancelados guardados em
  `kyte-canceladas.json`). Depois de cancelar, a venda fecha e volta para a lista.
- **Diferencial (item 13):** com mais de 3 produtos (4 no celular) a lista rola dentro de um
  card de tamanho fixo e o card não passa da tela; subtítulo "Quer usar esses valores nessa
  venda?" ("esse valor" com 1 produto).

### 2026-11-29 17:30 — App destravado no celular e mapa sem + e −

Pedido do usuário: o APK do Automotive num celular Android ficava congelado no Mapa.

- **Causa (reproduzida num emulador Pixel 6):** a escuta de ativação do Lucas pedia a
  permissão do microfone toda vez que o app voltava ao primeiro plano. O pedido abre uma
  janela do sistema por cima do app (mesmo com a permissão já dada), o app pausa, volta e pede
  de novo: 82 janelas em 2 minutos, e os toques não chegavam ao app.
- **Correção:** `havena/listener.ts` confere a permissão antes; só o Lucas aberto pela pessoa
  pede. O GPS do Mapa (`map/use-live-map.ts`) também confere antes de pedir. No emulador: 0
  pedidos.
- **Mapa no celular:** sem os botões + e −; fica só o de centralizar (`zoomButtons` em
  `map/map-html.ts`). A multimídia continua com os três.
- **Teste no emulador:** `android-apk.yml` com `smoke` abre o app num Pixel 6, vai ao Mapa,
  toca nas abas e publica prints e logcat no ramo `smoke/<número>`
  (`apps/automotive/scripts/smoke-phone.sh`).
- **Barra de abas no celular (17:45):** ela era montada e medida (640×112), mas ficava por
  baixo do mapa. Agora tem `zIndex` e `elevation` para ficar por cima (`shell/tab-bar.tsx`).
  Falta conferir no aparelho.

### 2026-11-29 15:10 — Aba Conta: linha do tempo e "Situação atual"

Pedido do usuário: manter os cards da aba Conta da ficha do cliente (Kyte → Clientes →
cliente → CONTA), acrescentar as movimentações em forma de linha do tempo e, no rodapé, um
card "Situação atual" com o valor e um botão para atualizar o cliente pelo WhatsApp.

- **Linha do tempo** (mais novas em cima): vendas do cliente lidas do Kyte (fiado em vermelho,
  "Foi para a conta"; pagas na hora em cinza) e recebimentos registrados pelo Lucas (em verde,
  "Abateu da conta"), com data, itens e valor. O Kyte não entrega o extrato da CONTA à página,
  então os recebimentos vêm do registro do próprio app (`kyte-recebimentos.json` no aparelho).
- **Rodapé "Situação atual"**: "Em débito"/"Em crédito"/"Em dia" e o valor à direita
  (vermelho no débito, verde no crédito); botão verde "Atualizar cliente" com o ícone do
  WhatsApp, que abre a conversa do cliente com a mensagem pronta (a pessoa toca em enviar). Se
  o cliente comprou hoje, a mensagem é a mesma do Lucas ("Após a sua compra de hoje…"); senão
  sai "Sua situação atual é de R$ …".
- Código: `kyte/screens/account.tsx`, `accountTimeline` em `kyte/model.ts` (+ teste),
  `rememberAccountPayment`/`useAccountPayments` em `kyte/store.ts`, `afterPurchase` em
  `composeBalanceMessage` (`packages/core/src/account.ts`, + teste). Preview: Claudio Barbeiro
  (fictício) com duas vendas fiado, uma paga na hora e um recebimento de exemplo; no Preview o botão
  abre o WhatsApp simulado, que não tem conversa com esse cliente.

### 2026-11-29 15:05 — Diferencial: preço diferenciado por cliente na venda

Pedido do usuário: tem cliente que paga valores diferentes nos produtos (a Pomada é R$ 8, mas
o Fernando paga R$ 6,50). Ao registrar uma venda no nome de um cliente, o Kyte do GoClient
analisa o histórico dele e, se ele paga diferente em algum produto, mostra a diferença e
pergunta se quer aplicar esse valor nesta venda. Se não houver diferença, nada aparece.

- **Critério do "preço que ele paga":** o valor por unidade da **compra mais recente** daquele
  produto para aquele cliente (total do item ÷ quantidade, então o desconto dado no item
  conta). Vendas canceladas e itens de valor zero (brinde) não contam; o desconto da venda
  inteira também não, porque o Kyte não diz em qual produto ele caiu. As vendas do cliente são
  achadas como no Histórico do Mapa (nome ou telefone, `salesForCustomer`).
- **Onde aparece:** no Carrinho, ao abrir com cliente escolhido. Uma folha "Diferencial —
  Claudio paga diferente em 2 produtos" lista cada produto com o preço do cadastro riscado e o
  valor dele, e a data da última compra (ou "Mesmo valor nas últimas N compras"). Botões
  **Aplicar valores** (troca o valor unitário só nesta venda, como o "Editar valor unitário"
  do Kyte) e **Manter padrão**. Depois de "Manter padrão", uma linha no topo do Carrinho
  ("Claudio paga diferente em 1 produto · Ver") pergunta de novo. Cada produto/valor é
  perguntado uma vez por venda; produto novo no carrinho com diferença faz a pergunta voltar.
- Também avisa quando o cliente paga **mais** que o cadastro. Nada é gravado no cadastro do
  produto no Kyte.
- Código: regra em `packages/core/src/pricing.ts` (+ testes em `pricing.test.ts`); telas em
  `apps/automotive/src/kyte/sell/price-diff.tsx` e `flow.tsx`. Exemplo fictício no Preview:
  o Claudio Barbeiro paga R$ 5,50 na Pomada (cadastro R$ 7) e R$ 16 no Fixador (cadastro R$ 18).
- As telas de venda seguem o visual do Kyte (claro), como o resto do fluxo Vender.
- Falta conferir com o histórico real do Kyte na multimídia (o preço por item depende do que
  a página do Kyte entrega em cada venda).

### 2026-11-29 14:40 — Lucas: comunicação financeira com a CONTA do Kyte

Pedido do usuário: quando ele conta que um cliente comprou, o Lucas consulta a situação
financeira na CONTA do Kyte, registra o pagamento recebido, confere o saldo e avisa o
cliente pelo WhatsApp. Sem integrações novas: usa a janela invisível do Kyte, o WhatsApp Web
do app e o Lucas que já existiam.

- **Como fala:** "Lucas, o Claudio comprou" → "Só um segundo, vou ver a conta no Kyte." →
  "Na conta do Kyte, Claudio deve R$ 150,00. A última compra foi hoje, de R$ 50,00. Claudio
  fez algum pagamento?" → "Pagou 75 em dinheiro" → "Registro o recebimento de R$ 75,00 em
  dinheiro na conta de Claudio?" → "Sim" → registra, lê a CONTA de novo e confere →
  "Recebimento registrado e conferido: Claudio agora deve R$ 75,00. A mensagem está escrita
  no WhatsApp, é só tocar em enviar."
- Também entende tudo numa frase ("o Claudio comprou 50 e pagou 75 no pix"), só o pagamento
  ("o Claudio pagou 75", "recebi 75 do Claudio"), sem pagamento ("comprou e ficou fiado": vai
  direto à mensagem com o saldo) e a consulta ("qual o saldo do Claudio?", "quanto o Claudio
  deve?"). Valores em número ou falados ("setenta e cinco reais", "cem conto").
- **Mensagem** (modelo do usuário, com o cumprimento do horário): "Olá, Claudio, boa tarde,
  tudo bem? Após a sua compra de hoje, sua situação atual é de R$ 75,00. Muito obrigado pela
  preferência e tenha um ótimo dia!" (crédito sai como "R$ 20,00 de crédito"). O app abre a
  conversa com o texto e a pessoa toca em enviar (sem envio automático).
- **Segurança do dinheiro:** nada é gravado sem o "sim" do valor; o Lucas **não registra
  venda** (a venda é feita pela pessoa no Kyte). Se o saldo lido de novo não for o esperado, ele
  avisa ("Confira no Kyte") e não escreve a mensagem.
- **No Kyte:** caminho do próprio Kyte Web (Central de Ajuda, "Gerenciar Fiado"): Clientes →
  cliente → campo "Conta" → "Adicionar" → valor → "Adicionar crédito". Testado numa página
  simulada (saldo −150 → recebe 75 → −75); os textos da página real ainda precisam ser
  conferidos com a conta do Kyte na multimídia.
- Código: `packages/core/src/account.ts` (+ testes: valor falado, pedido, saldo, mensagem),
  `havena/account.ts` (+ teste do fluxo do exemplo), ferramenta `conta_cliente`,
  perguntas no meio do fluxo (`ask` em `havena/tools.ts` e `session.ts`), trabalhos
  `readAccount`/`addAccountPayment` em `kyte/agent-page.ts`, saldo novo na ficha na hora
  (`setCustomerBalance` em `kyte/store.ts`). Preview: cliente de exemplo "Claudio Barbeiro"
  (fictício), devendo R$ 150,00, sem gravar nada.

### 2026-11-29 13:44 — "Última venda" no lugar de "Próxima parada" no cartão do cliente

Pedido do usuário: a próxima parada já aparece em "Ver lista", então o botão saiu do cartão do
cliente (Mapa da multimídia, rota com mais de uma parada). No lugar entrou **Última venda**.

- Tocar em "Última venda" troca o conteúdo do cartão (deslizando, como "Ver lista" e
  "Histórico") pela comanda da venda mais recente daquele cliente no Kyte: data e hora
  ("28/11/2026 às 21:50"), valor total, forma de pagamento com ícone, número da comanda,
  vendedor e itens com quantidade e valor (até 4; o resto aparece como "+ N itens").
- **Ver no Kyte** (com o logo do Kyte do tamanho da letra) abre essa comanda na aba Kyte.
  A seta "<" volta para o cartão do cliente.
- A venda vem do Histórico lido do Kyte, casada pelo nome, nome fantasia ou telefone do
  cliente (mesma regra do Histórico do cartão, `salesForCustomer`). Sem venda, o cartão
  diz "Nenhuma venda para este cliente no Kyte".
- Código: `apps/automotive/src/map/last-sale.tsx`, `comandaDate` e `paymentKind` em
  `src/kyte/model.ts` (com testes), `ClientCard` em `src/screens/mapa.tsx`.

### 2026-11-29 13:20 — "Começar rota?" nas rotas montadas e busca sem Produtos

Pedido do usuário: ao escolher uma rota montada, ver a lista de destinos podendo mudar a fila,
com um título "Começar rota?"; ao tocar em "Ir", um pop-up de carregamento azul "Calculando a
melhor rota"; e tirar a opção Produtos da barra de busca.

- **Rotas montadas** (busca da multimídia, cartão "Para onde vamos?" → Rotas montadas e aba
  Rotas do celular): tocar numa rota abre **"Começar rota?"** com o nome da rota, o número de
  paradas, o botão azul **Ir** (sempre à vista, ao lado do título) e a fila de destinos
  numerada. A fila muda de ordem pela alça (≡), sem ganhar nem perder paradas (Regra 3, ação
  `reorder` de `can()`). "‹ Rotas montadas" volta para a lista. O atalho "Começar: última rota"
  da busca também abre essa tela.
- **Ir:** aparece o pop-up **"Calculando a melhor rota"** com o indicador de carregamento azul
  (cartão sólido no centro, tela escurecida e sem toque atrás). No app ele fica até a rota real
  estar pronta (mínimo 1,6 s, máximo 12 s); no Preview, 1,6 s. Depois a navegação começa
  sozinha. Se a fila não foi mexida, o Mapa usa a melhor ordem calculada; se foi, segue a ordem
  escolhida.
- **Busca do Mapa:** saiu o atalho **Produtos** (multimídia e celular); ficam Clientes e Rotas.
- Código: `map/saved-routes.tsx` (`StartRoute`), `map/route-loading.tsx` (pop-up),
  `map/stops.tsx` (`startSaved(id, { order, go })`, `starting`), `screens/mapa.tsx` (pop-up e
  início da navegação), `map/car-search.tsx` e `map/phone-sheet.tsx` (atalhos).

### 2026-11-29 12:17 — IA offline baixada depois de instalar (APK de 416 MB para 48,7 MB)

Pedido do usuário: o APK estava com 416 MB por causa da IA offline. O modelo sai do APK e é
baixado depois, dentro do app.

- **APK:** 48,7 MB (versão 65; antes 416 MB). Não volta aos ~25 MB de antes da IA offline
  porque o motor do llama.cpp (`llama.rn`, ~24 MB de bibliotecas nativas) continua no APK
  para rodar o modelo baixado. O workflow não baixa mais o modelo e `plugins/with-offline-llm.js` não o coloca nos
  assets (continua a regra do R8 do llama.rn e a remoção da variante Hexagon).
- **Onde fica o modelo:** página de Releases do repositório, versão `lucas-offline-v1`
  (`lucas-offline.gguf` + `lucas-offline.json` com tamanho e SHA-256), publicada pelo workflow
  novo `.github/workflows/offline-model.yml` a partir do Hugging Face. O Hugging Face fica como
  segundo endereço.
- **Ajustes → Lucas → "Lucas sem internet":** botão "Baixar IA offline" com barra de progresso
  (porcentagem e MB), "Pausar"/"Continuar", "Tentar de novo" se der erro, e a opção "Baixar
  sozinho no Wi‑Fi" (ligada por padrão). Se começou sozinho e o Wi‑Fi cai, pausa para não gastar
  os dados móveis. A linha da voz offline do Google virou "Voz sem internet" (só aparece se faltar).
- **Download nativo** (`modules/llm-model`): continua de onde parou (Range) mesmo se a internet
  cair ou o app fechar, tenta de novo sozinho, confere o espaço livre e confere o arquivo inteiro
  pelo SHA-256 antes de usar. O modelo fica na pasta interna do app (sai ao desinstalar). Quem já
  tinha o APK grande aproveita a cópia que já está no aparelho (conferida pelo SHA-256, sem
  baixar de novo).
- **Lucas:** com o modelo baixado, a troca automática sem internet é igual a antes; sem ele, usa
  a IA de comandos. Aparelhos 32 bits ou com pouca RAM não veem o botão ("Este aparelho usa a IA
  de comandos").
- Código: `havena/offline-model.ts` (+ `.web.ts` com download simulado no Preview),
  `havena/offline-model-rules.ts` (+ testes), `havena/local-llm.ts`, `ProgressBar` e `footer` do
  `Row` em `ui/primitives.tsx`, `app/(main)/configuracoes.tsx`.
- Ainda não testado num aparelho de verdade: o download inteiro e a retomada.

### 2026-11-28 23:24 — Histórico do cliente no Mapa, WhatsApp maior e fundo mais rápido

Pedidos do usuário (multimídia):

- **Histórico no cartão de destino:** o botão "Ligar" virou "Histórico" (também no cartão da
  rota do dia). Ao tocar, o cartão mostra as últimas vendas do Kyte daquele cliente (data,
  hora, itens, pagamento e total); tocar numa venda mostra os detalhes (itens, valores e
  total). "Ver mais no Kyte" abre o Histórico do Kyte já filtrado no cliente (e, a partir de
  uma venda, já com a venda aberta). As vendas casam pelo nome do cliente no Kyte (sem
  acentos) ou pelo telefone (`salesForCustomer` em `kyte/model.ts`, com testes). No Preview,
  os clientes do Mapa ganharam vendas de exemplo fictícias. Código: `map/client-history.tsx`.
- **Cartão do WhatsApp no Mapa:** o cartão continua do mesmo tamanho, mas o logo, o título,
  os nomes, as mensagens e os horários ficaram maiores.
- **Fundo desfocado atrás da moldura:** acompanha a página quase na hora. A última foto de
  cada página fica na memória e aparece assim que se troca de página; a foto nova sai em
  ~0,1 s (antes 0,45 s) e entra em 0,22 s (antes 0,6 s). Página sem foto ainda: o fundo vai
  para a cor de fundo em vez de ficar com as cores da página anterior.
- **Tema escuro:** o fundo continua com as cores da página desfocadas, mas escurecido, também
  atrás de páginas claras como o Kyte. A barra lateral fica escura no Kyte também (antes ficava
  clara e destoava).

### 2026-11-28 21:24 — Mensagem de voz no WhatsApp do Preview

Pedido do usuário: o botão de áudio do WhatsApp não funcionava no Preview.

- O WhatsApp simulado (multimídia e celular) agora grava de verdade pelo microfone do
  navegador. Tocar no microfone abre a gravação: lixeira para descartar, bolinha vermelha
  piscando com o tempo, ondas ao vivo e o botão verde para enviar.
- A mensagem chega como bolha de áudio com play/pausa: as ondas são do volume real da
  gravação e se pintam de verde conforme toca, e o tempo corre. Os áudios de exemplo também
  tocam (em silêncio).
- Se o navegador ou a página não deixarem usar o microfone, a gravação é simulada, com o
  mesmo visual. O áudio não sai do navegador.
- Código: `apps/automotive/src/whatsapp/sim/voice.tsx` (gravador, faixa de gravação e bolha),
  usado em `simulated.tsx` (multimídia), `phone-chat.tsx` e `phone.tsx` (celular).

### 2026-11-28 21:00 — Áudio no WhatsApp (mensagem de voz) no celular e na multimídia

Pedido do usuário: a opção de mandar áudio no WhatsApp tem que funcionar.

- **Causa:** a WebView do Android (Chromium) só deixa uma página gravar o microfone se o app
  tiver `RECORD_AUDIO` **e** `MODIFY_AUDIO_SETTINGS`. O APK só tinha a primeira (vinda do
  reconhecimento de voz do Lucas), então o WhatsApp Web não conseguia abrir o microfone.
- **Correção:** plugin `apps/automotive/plugins/with-webview-mic.js` põe as duas permissões no
  APK (`MODIFY_AUDIO_SETTINGS` não abre pop-up). Na primeira gravação o Android pergunta se
  pode usar o microfone; se a pessoa já tinha negado de vez, o app abre os ajustes dele.
- **Lucas e WhatsApp não disputam mais o microfone:** a escuta do "Lucas" fica ligada o tempo
  todo e segurava o microfone. Agora, ao tocar em gravar, a página avisa o app
  (`WHATSAPP_MIC_SCRIPT` em `whatsapp/bridge.ts`), o Lucas para de ouvir e volta quando o
  áudio termina (novo usuário `web` em `havena/mic.ts`, com testes em `mic.test.ts`).
- O Preview não muda (lá o WhatsApp é simulado). Falta testar num Android de verdade.

### 2026-11-28 20:40 — Lucas sem internet (IA que conversa dentro do APK)

Pedido do usuário: uma IA offline dentro do app, que liga sozinha quando o app percebe que
ficou sem internet. O pedido era o APK em ~100 MB, mas um modelo que conversa em português não
cabe nisso; entre as opções, a escolhida foi a **IA que conversa, com o APK em ~450 MB**.

- **IA que conversa** (`havena/local-llm.ts`): Qwen 2.5 0,5B Instruct (Q4_K_M, ~400 MB) com o
  llama.cpp (`llama.rn` 0.12.9), usando as ferramentas do app (cliente, rota, rota do dia,
  avisar chegada, abrir tela). Só em Android 64 bits com 3,4 GB+ de RAM; carrega quando a
  internet cai e solta a memória 3 min depois que ela volta.
- **Modelo dentro do APK:** o workflow do APK baixa o modelo do Hugging Face (com cache) e
  `plugins/with-offline-llm.js` põe em `assets/models/` (o arquivo não fica no git). O módulo
  local `modules/llm-model` copia o modelo para a pasta do app na primeira vez (e a cada versão
  nova) e informa a RAM do aparelho. A variante Hexagon/OpenCL do llama.cpp fica fora (~12 MB).
- **Ordem sem internet:** hora/data e avisos de chegada → comandos fixos → IA de comandos (na
  hora) → IA que conversa → "não entendi". Aparelhos sem RAM (ou 32 bits) ficam com a IA de
  comandos.
- **IA de comandos** (`packages/core/src/offline-brain.ts`, com testes): classificador de
  intenções (Naive Bayes sobre palavras e pedaços de 3 letras, treinado com frases de exemplo ao
  abrir o app), tolerante a palavras mal ouvidas. Entende: me leva até/vamos para (cliente),
  coloca na rota, rota do dia, abrir telas, quanto vendi, cadastrar cliente/produto, mandar
  mensagem, obrigado, ajuda e tchau. Hora/data e "avisa o próximo cliente" já funcionavam
  offline. O que muda algo continua pedindo confirmação; nome mal ouvido vira "Você quis dizer…?".
- **Troca automática** (`havena/connectivity.ts`, `expo-network`): sem rede, ou quando a nuvem
  não responde, o Lucas usa a IA do aparelho (por 45 s depois de uma falha da nuvem, e tenta de
  novo); com a internet de volta, volta para a nuvem. Sem a chave da NVIDIA, usa sempre a offline.
- **Voz sem internet** (`havena/offline-voice.ts`): se o pacote de voz pt-BR do Google estiver no
  aparelho, sem internet o reconhecimento é forçado no aparelho (`requiresOnDeviceRecognition`).
  Com internet, o app pede o pacote sozinho no Android 14+; em Ajustes → Lucas → "Lucas sem
  internet" dá para baixar.
- Sem internet não dá para procurar endereços novos no mapa; clientes do Kyte funcionam pela
  lista salva no aparelho.
- Ainda não testado num aparelho de verdade: a IA que conversa (velocidade e qualidade), a voz offline e a troca ao perder a internet.

### 2026-11-28 19:48 — Sons dos botões removidos e APK bem mais leve

Pedido do usuário: tirar os efeitos sonoros e deixar o app leve (~35 MB) e fluido numa
multimídia de 4 GB, sem mudar funcionalidade, design, transições ou efeitos.

- **Sons:** saíram o som dos botões (`ui/sound.ts`, `assets/sounds/tap.wav`) e a opção
  `sound` do `Touchable`. A voz do Lucas não mudou.
- **Dependências sem uso removidas:** `react-native-maps` (nunca usado; o mapa é o MapLibre
  na WebView; era ele que trazia o WorkManager que o R8 quebrava), `expo-crypto` e
  `expo-audio` (o pedido do microfone agora usa o `expo-speech-recognition`, que o Lucas já
  usa; no Preview, o pedido do navegador).
- **Módulos nativos fora do APK:** `react-native-reanimated`, `react-native-worklets` e
  `react-native-gesture-handler` vinham como opcionais do expo-router, mas nenhum código do
  app chega neles (conferido no mapa do pacote Android). Ficam fora em
  `apps/automotive/react-native.config.js`.
- **APK enxuto** (`apps/automotive/plugins/with-lean-android.js`): R8 ligado, recursos não
  usados fora (shrinkResources) e bibliotecas `.so` compactadas dentro do APK. O APK
  continua com arm64-v8a e armeabi-v7a.
- **Fluidez:** o fundo desfocado da multimídia não troca a foto quando a página não mudou
  (antes decodificava, desfocava e esmaecia de novo a cada 3 s); o desfoque que entra atrás
  das janelas (`BlurBackdrop`) anima sozinho, sem redesenhar a janela inteira a cada quadro.
- **Workflow do APK:** `workflow_dispatch` com `smoke = true` compila para x86_64 e abre o
  app num emulador para conferir que ele não fecha sozinho.

### 2026-11-28 15:03 — Fundo da multimídia é um desfoque da própria página

Pedido do usuário (2 prints): atrás das páginas com moldura, o fundo (antes cor lisa, inclusive
atrás da barra lateral) deve ser um desfoque que imita a página e preenche a tela toda.

- `shell/page-backdrop.tsx`: tira uma foto pequena (192×112) da moldura da página aberta ao
  trocar de página e a cada 3 s, amplia até cobrir a tela, desfoca (`blurRadius`) e troca com
  um esmaecimento. Se a foto falhar, fica a cor de fundo.
- `shell/page-capture.ts` (Android/iOS, `react-native-view-shot` 6.1.1, instalado com
  `expo install`) e `page-capture.web.ts` (Preview, `html-to-image`). PNG para os cantos da
  moldura ficarem transparentes.
- A barra lateral fica sem cor própria fora do Mapa, então o desfoque aparece atrás dela.
- O Mapa não muda. O celular também não.

### 2026-11-28 14:31 — Páginas da multimídia com cantos arredondados, como o Mapa

Pedido do usuário: a moldura das páginas deve ter as bordas arredondadas da página do Mapa (só
na multimídia).

- `app/(main)/_layout.tsx`: na multimídia, Kyte, WhatsApp, Ajustes e as demais páginas ficam
  numa moldura afastada 24 da barra lateral e das bordas, com raio 48 e contorno fino (o mesmo
  painel do Mapa). O celular não muda.
- `layout.pageRadius` (48) no tema; o painel do Mapa usa o mesmo valor.

### 2026-11-28 13:21 — Tema "Automático" segue o horário

Pedido do usuário: com o tema em "Automático", o app fica escuro das 17h às 5h59 e claro das 6h
às 16h59 (as lacunas 5h–6h e 16h–17h foram lidas assim). Vale para celular e multimídia.

- `src/theme-schedule.ts`: `modeAt()` decide pelo horário do aparelho e `useClockMode()` troca
  sozinho na virada da hora, sem reabrir o app. Testes em `theme-schedule.test.ts`.
- `ThemeProvider` usa o horário no lugar do tema do sistema quando a preferência é "Automático".
- Ajustes (multimídia): a linha Tema mostra "Escuro das 17h às 6h" quando "Automático" está ativo.

### 2026-11-28 11:57 — Cartões do Mapa na multimídia com elementos bem maiores

Pedido do usuário (3 prints): aumentar bem mais os elementos dos cartões do Mapa na multimídia.

- **Coluna da direita** mais larga (520 → 600) para caber o texto maior.
- **Cartão da rota** (Parada N de M): "Ver lista" e "Parada" maiores, foto 140, nome 50, endereço
  30, "Próxima parada" maior, botões Ligar/WhatsApp/‹/› de 96 → 116, e chegada/tempo/km em 54.
- **Lista de paradas:** linhas 108 → 136, número 76, nome 36 e endereço 28, alça de arrastar maior.
- **Destino de um cliente só:** foto 132, nome 46, endereço 30, × maior, chegada/tempo/km em 54
  e Ligar/WhatsApp com 108 de altura.

### 2026-11-27 13:19 — Cartão do WhatsApp no Mapa abre a conversa tocada

Pedido do usuário.

- **Multimídia, cartão do WhatsApp no Mapa:** tocar numa conversa abre o WhatsApp direto nela;
  tocar no título "WhatsApp" abre a lista. Com o cartão baixo, tocar abre a conversa mostrada.
  O pedido passa por `requestOpenChat`/`useOpenRequest` (`whatsapp/sim/outbox.ts`), que o
  WhatsApp do celular e o da multimídia atendem. No app (WhatsApp Web) o cartão não lê as
  conversas de verdade, então abre o WhatsApp na lista.

### 2026-11-27 12:52 — Coluna do Mapa sem espaço vazio, "Encerrar" sem moldura e papel de parede escuro

Correções pedidas pelo usuário (3 imagens).

- **Destino de um cliente só (multimídia):** o cartão continua baixo, mas agora fica embaixo e o
  cartão do WhatsApp cresce e ocupa o resto da coluna com as últimas conversas (antes sobrava
  um espaço vazio abaixo do destino).
- **Botão "Encerrar":** sem a moldura branca, como o "Ir"; fundo vermelho-claro sólido, cantos
  e altura iguais aos do "Ir" e sombra leve.
- **Papel de parede do WhatsApp:** na multimídia os ladrilhos cobrem a conversa inteira (antes
  sobrava uma faixa lisa à direita) e no celular a imagem cobre até o rodapé (antes sobrava uma
  faixa lisa embaixo). Vale para o claro e o escuro.

### 2026-11-27 12:39 — WhatsApp com papel de parede e anexos, recibo pelo WhatsApp e ajustes no Mapa

Pedido do usuário (9 itens, com imagens).

- **Papel de parede do WhatsApp** (`whatsapp/sim/wallpaper.tsx`): as duas imagens enviadas (escura
  e clara, em `assets/whatsapp/`), no celular cobrindo a conversa e na multimídia repetidas em
  ladrilhos. O desenho em SVG anterior saiu.
- **Multimídia:** a barra de mensagem não tem mais o botão de emoji (o celular continua igual).
- **"+" da barra de mensagem** (celular e multimídia, `whatsapp/sim/attach.tsx`): abre um mini
  menu com Documento, Fotos, Áudio e Localização atual; cada um manda um anexo de exemplo
  (novos balões de áudio e de localização). A prévia da lista mostra o ícone certo.
- **Recibo → Compartilhar** (`whatsapp/share-sheet.tsx`, `kyte/sell/receipt-share.tsx`): a folha
  "Enviar para" sobe de baixo, com ×, "Novo grupo", Pesquisar, "Contatos frequentes" e
  "Conversas recentes" com o círculo de seleção (✓ verde). Com alguém escolhido, sobe a barra
  com a miniatura do recibo, "Adicione uma mensagem…", os nomes e "Enviar". No Preview o recibo
  chega como documento nas conversas escolhidas (`whatsapp/sim/outbox.ts`); no app são os
  clientes do Kyte com telefone, um por vez, e a conversa abre no WhatsApp com o recibo escrito
  (nada sai sem o toque em enviar). No celular a barra de abas some enquanto a folha está aberta.
- **Busca do Mapa (multimídia):** tocar fora do cartão de busca fecha.
- **Destino de um cliente só (multimídia):** cartão baixo e horizontal, do tamanho do conteúdo
  (foto, nome, endereço, chegada/min/km, Ligar e WhatsApp); o resto da coluna mostra o mapa.
- **Botão "Ir":** sem a moldura branca em volta; fica sozinho sobre o mapa, com sombra leve.
- **Chegada/min/km:** no app, enquanto a rota real não chega, mostra "—" (antes mostrava os
  números de exemplo do Preview).
- **Rota e cliente não somem mais** ao ir para outra aba e voltar: o Mapa guarda o último modo
  (`rememberMap`/`mapHref` em `map/map-nav.ts`) e o menu (barra lateral e barra de abas) volta
  para ele.

### 2026-11-27 07:50 — WhatsApp do celular igual ao do iPhone (conversa, dados do contato e animações)

Pedido do usuário (5 imagens e um vídeo do WhatsApp de verdade). As imagens e o vídeo têm conversas
e dados pessoais reais: **nada deles foi copiado**, só o desenho; o app continua só com dados
fictícios.

- **Conversa** (`whatsapp/sim/phone-chat.tsx`): papel de parede com desenhos de linha bem
  apagados (desenho nosso, em SVG `Pattern`), cabeçalho de vidro com o botão redondo de voltar,
  foto, nome, "toque para mostrar os dados do contato" e a pílula do telefone; balões com
  rabinho na última mensagem de cada sequência, hora e confirmações dentro do balão; separador
  "Hoje" e a faixa "Mensagens não lidas: N" ao abrir uma conversa com não lidas.
- **Rodapé:** "+", campo com o ícone de figurinha, câmera e microfone verde. Ao digitar, a
  câmera recolhe e o microfone gira e vira o botão de enviar.
- **Enviar:** o balão sobe do campo para o fim da conversa e a conversa rola junto; o relógio
  vira ✓ e depois ✓✓ (como no vídeo).
- **Abrir e sair de uma conversa / dos dados do contato** (`PushStack` em `phone.tsx`): a tela
  nova entra inteira pela direita por cima e a de baixo recua e escurece; voltar faz o
  contrário (antes era só um fade curto).
- **Dados do contato** (`whatsapp/sim/phone-profile.tsx`): voltar e "Editar" de vidro, foto
  grande, nome em negrito, telefone, botões Ligar/Mensagem/Favorito/Pesquisar, cartões de mídia,
  notificações, tema, mensagens temporárias, criptografia, "Nenhum grupo em comum", ações em
  verde e em vermelho (Bloquear/Denunciar). Ao rolar, o cabeçalho vira vidro e o título troca
  para o nome.
- Continua **sem chamada de vídeo** (decisão anterior do usuário). Peças comuns foram para
  `whatsapp/sim/phone-kit.tsx`.

### 2026-11-26 23:58 — Cancelamento de venda, bolinhas do menu, onboarding numa página e som

Pedido do usuário (thread "Refazer vendas do Kyte e cards do mapa", 4 imagens). Juntado direto
na main, como na rodada anterior.

- **Cancelar venda (Histórico):** a venda cancelada continuava contando no Início. No Preview o
  cancelamento só mudava a tela aberta; agora marca a venda (`patchSale` também no Preview) e
  os totais do Início saem sem ela. No app, os totais lidos do Kyte são descartados a cada venda
  ou cancelamento e relidos (4 s depois, para o Kyte atualizar). Em "Últimas vendas" a venda
  aparece riscada, com "Cancelada".
- **Kyte no celular maior:** tamanhos do celular em `kyte/ui.tsx` (~+30%) e medidas fixas das
  telas do Kyte e do Vender (+12%).
- **Bolinha de notificação** (`shell/badges.ts`, `shell/badge-dot.tsx`) nos ícones do Kyte e do
  WhatsApp, na barra de abas e na barra lateral. WhatsApp: número de não lidas lido do título do
  WhatsApp Web (só observação, `whatsapp/bridge.ts`); no Preview, as conversas não lidas do
  simulado. Kyte: vendas novas que aparecem numa leitura (o app relê as vendas a cada 3 min).
  O app aberto não ganha bolinha; abrir limpa.
- **Onboarding numa página só** (celular e multimídia): o quadro fica parado; os elementos da
  ilustração saem (sobem, encolhem e desfocam) e os da próxima etapa entram; selo, título e
  texto não se movem, só trocam desfocando (`Morph` em `ui/motion.tsx`, `morph` em
  `OnboardingLayout`). Os textos reservam duas linhas para nada pular.
- **Cartão do cliente na navegação (celular)** mais baixo, com os mesmos elementos: raio 52,
  margem 20, linha 84 (antes 64/28/104).
- **Som nos botões importantes** (`ui/sound.ts`, `Touchable sound`): um toque curto de vidro,
  gerado para o app (`assets/sounds/tap.wav`, 0,16 s). Toca em Continuar/Começar do onboarding,
  botões cheios (Navegar, Ir...), botões verdes do Vender (Pagamento, Concluir...) e no
  encerrar navegação. O Preview embute o `.wav` (`single-file-preview.mjs`).

### 2026-11-26 21:48 — `pnpm check` sem depender do postinstall

- O typecheck da main falhava numa pasta já instalada antes da mudança de velocidade: faltava
  `src/map/vendor/maplibre.generated.ts`, que só era criado no postinstall (o pnpm pula o
  postinstall quando não há nada novo para instalar).
- Agora `typecheck`, `dev`, `web`, `android`, `export:web` e `preview:bundle` do Automotive
  geram o arquivo antes (`scripts/vendor-maplibre.mjs`, que não regrava se nada mudou). O
  arquivo continua fora do git.

### 2026-11-26 21:50 — Vendas do Kyte refeitas, impressora Bluetooth e cartões do Mapa

Pedido do usuário (thread "Refazer vendas do Kyte e cards do mapa", com 4 imagens e um vídeo
do fluxo de vendas do Kyte). O usuário pediu tudo pronto, sem precisar aprovar PR: esta rodada e
a pilha #12 → #13 → #14 foram juntadas direto na main.

- **Celular, navegação (imagem 1):** um botão só para encerrar (antes havia "Encerrar navegação"
  e um "×" com a mesma função; o "Parar" do topo também saiu). Novo cartão `map/nav-card.tsx`:
  começa com o botão vermelho largo e, 2 s depois, se recolhe — o botão vira um quadrado
  arredondado com "×" à direita e ficam a foto, o nome e o endereço (subtítulo). Tocar ou
  arrastar para cima em qualquer canto (menos no "×") abre o tamanho médio (região e ícone do
  WhatsApp) e, de novo, o grande (pedido e endereço completo); mais um toque ou arrastar para
  baixo recolhe. O WhatsApp abre a conversa do cliente no WhatsApp do app com a mensagem de
  "estamos chegando" já escrita (o envio continua sendo o toque da pessoa).
- **Multimídia, Clientes do Mapa (imagem 2):** tudo maior — título, "Ver mais", "×" de 80,
  busca de 96, regiões de 80 e linhas de 128 com ícones maiores (`map/client-picker.tsx`).
- **Multimídia, Mapa (imagem 3):** o cartão do WhatsApp ficou baixo (136, logo de 80, uma linha)
  e o "Para onde vamos?" ocupa o resto da coluna, com título maior e opções maiores perto da
  mão. Coluna da direita de 480 para 520.
- **Kyte → Vender (imagem 4 e vídeo):** o fluxo de vendas do Kyte inteiro em telas próprias
  (`kyte/sell/`), no desenho do Kyte e com entrada/saída de cada página como no vídeo: Vender
  (busca "Item ou código", categorias, "1X", contador no produto, "+👤") → Adicionar cliente
  (busca, última compra, WhatsApp, "Desvincular cliente") → Carrinho (toque no item abre
  quantidade, valor unitário só para esta venda e desconto; "Dar desconto"; "…" com Opções de
  entrega, Adicionar observação, Adicionar desconto e Esvaziar carrinho) → Pagamento (Dinheiro,
  Cartão de Débito/Crédito, Saldo Cliente, Link de Pagamento, Outros, Pix, Venda Fiado, Salvar
  pedido) → Pagamento: Dinheiro (valor recebido e troco) → Venda Concluída (Falar com cliente,
  Recibo, Iniciar outra venda) → Recibo (Configurar recibos, PDF, Email, Imprimir, Compartilhar).
  No Preview a venda é simulada e entra no Histórico; no app, a janela invisível registra a
  venda no Kyte (`JOBS.registerSale`) e, se não conseguir, oferece abrir o Kyte com o carrinho
  montado. Regras do carrinho em centavos em `kyte/sell/cart.ts` (com testes).
- **Impressora Bluetooth:** "Imprimir" manda a comanda direto para a impressora térmica pareada
  no Bluetooth da multimídia, como o Kyte faz no celular. Escolha da impressora, papel 58/80 mm,
  acentos e teste em Recibo → "Configurar recibos". Módulo nativo novo
  `apps/automotive/modules/bt-printer` (Kotlin, SPP) e comanda ESC/POS em `kyte/print/escpos.ts`
  (página 860, com testes). O recibo do Histórico usa a mesma tela.
- Precisa de teste num aparelho de verdade: registrar a venda no Kyte Web (os textos das telas
  de pagamento do Kyte Web foram presumidos a partir do vídeo do app) e imprimir na impressora.

### 2026-11-26 21:03 — Tempo de resposta: Mapa, Kyte e WhatsApp mais rápidos

Pedido do usuário: o app tem que ser extremamente rápido em **tempo de resposta** (abrir telas,
carregar dados, rede), não em animações. Diagnóstico: trocar de aba fechava a tela e o Mapa, o
Kyte e o WhatsApp recarregavam do zero a cada vez.

- **Telas sempre abertas:** Mapa, Kyte e WhatsApp são montados uma vez e ficam por trás
  (`shell/kept-screens.tsx`); trocar de aba só mostra ou esconde. Depois que o app abre, o Kyte
  (1,5 s) e o WhatsApp (4 s) são abertos escondidos, para já estarem prontos. O código das
  telas foi para `src/screens/`; as rotas de `app/(main)/` só marcam a seção. Parâmetros como
  `?rota=dia` e `?secao=clientes` chegam por `useKeptParams`. A navegação continua falando
  mesmo com outra aba aberta. Se o Android fechar uma janela por falta de memória, ela reabre
  sozinha (`onRenderProcessGone`).
- **Mapa:** a biblioteca MapLibre vem dentro do app (sem baixar ~1 MB do unpkg; gerada por
  `scripts/vendor-maplibre.mjs` no `pnpm install`, fora do git); o estilo é pedido antes da
  biblioteca ser lida e o mapa começa na hora com o estilo salvo. Trocar claro/escuro só troca
  o estilo, sem recarregar a página.
- **Endereços:** os já encontrados ficam salvos no aparelho (`map/geo-cache.ts`) e entram na
  hora; os novos são buscados 4 de cada vez e entram juntos (a rota é calculada uma vez só, e
  não a cada pino).
- **Kyte:** a janela de dados abre 2,5 s depois do app (se já entrou no Kyte) e fica aberta 10
  min sem uso (antes: só no primeiro pedido, fechando em 90 s); a espera dela é por aviso, sem
  checar a cada 300 ms; os dados salvos são lidos ao abrir o app. As pausas fixas (1,3 s depois
  da busca, 0,9 s por item na venda, 1,3 s por volta ao ler listas) viraram esperas pelo
  resultado (`A.afterChange`, `A.netQuiet`, `waitFor`).
- **Ajustes → Tempo de resposta:** cronômetro de cada etapa medido no aparelho (mapa pronto,
  ruas desenhadas, endereços, rota, janela do Kyte, leituras do Kyte, WhatsApp pronto), em
  `src/perf.ts`. Aparece só no app Android (no Preview não há medidas).
- Ainda não medido num aparelho de verdade. Abrir a conversa pelo Lucas ainda recarrega o
  WhatsApp Web (o link `/send` só funciona abrindo a página).

### 2026-11-26 14:40 — Nuvem do Lucas sem cortes secos

O usuário mandou um vídeo com a nuvem "travando". Analisando os quadros, os saltos aconteciam
toda vez que o Lucas trocava de expressão (ouvindo → falando → parado): cada troca
substituía a animação em laço por outra, que recomeçava do zero no meio do movimento.

- Cada laço (corpo de cada expressão, olhar para os lados, acenar, falar, rir) agora fica
  numa camada própria. Ao trocar de expressão, a camada que sai volta ao repouso suave a
  partir de onde estava, e a nova começa do repouso. Na web isso usa a Web Animations API e no
  app usa o driver nativo. Continua sem JavaScript a cada quadro.
- A boca falando e rindo varia em torno do tamanho parado, que também muda suave. O formato
  de "D" da risada agora entra com transição.
- Medição no Preview (celular, 22 s de conversa de demonstração): o maior salto da nuvem
  numa troca de expressão caiu de 6 px para 2,7 px por quadro, e esse resto é movimento
  contínuo, sem corte.

### 2026-11-26 14:08 — Nuvem no lugar do logo, login que muda de forma e Lucas com expressões

Sexta rodada (quase toda no celular; o login e o logo valem também para a multimídia):

- **WhatsApp do celular:** o botão de Ligações foi para o lado do "+" verde, na mesma linha
  do título, e "Conversas" (e "Ligações") ficou no topo da tela.
- **Dentro de uma conversa a barra de abas some** (desce e esmaece) e a conversa ocupa a
  tela inteira; o campo de mensagem vai até o rodapé. Ao voltar para a lista, a barra volta.
- **Barra de abas destacava a aba errada** no WhatsApp (marcava o Lucas). O destaque agora
  segue a posição real de cada aba.
- **Mapa:** com a aba puxável minimizada, tocar na busca só abre a aba até a metade; com a
  aba aberta, o toque abre a busca.
- **Logo → nuvem animada em todo o app** (`LogoMark` agora é a nuvem do Lucas em repouso:
  flutua, pisca e olha para os lados, sem o quadrado do ícone). A barra de abas não mudou.
- **Abertura só com a nuvem**, sem o nome "GoClient": ela se forma bolha por bolha, dá um
  pulinho, abre os olhos, olha para os lados, pisca e some (`havena/cloud-intro.tsx`).
- **Login numa tela só que muda de forma:** ao tocar em "Continuar com e-mail", a nuvem
  diminui e sobe, o título troca, o botão preto vira o campo de e-mail e o campo de senha,
  o Entrar e os links entram abrindo espaço. "Voltar" faz o caminho inverso.
- **Transições onboarding → permissões → login mais rápidas e limpas:** sem desfoque nem
  zoom; a página sai deslizando de leve (0,19 s) e a nova entra (0,34 s). A animação da
  pilha de telas foi desligada para não somar outra por cima.
- **Página "Rotas" do onboarding redesenhada:** no lugar do mapa desenhado, um cartão "Rota
  de hoje" no mesmo estilo dos cartões de clientes, com as paradas ligadas por uma linha que
  um marcador percorre (cada parada alcançada vira ✓) e o resumo da viagem embaixo.
- **Lucas com expressões:** ouvindo, ele "compreende" (acena em pares e aperta os olhos de
  leve); falando, a boca abre e fecha mais suave e a cabeça muda de ângulo ao longo da
  frase; com uma piada, ri (olhos fechados de alegria, boca aberta e pulinhos); quando uma
  ação dá erro, fica triste e pede desculpas ("Desculpa, …"). A detecção de piada e o
  pedido de desculpas estão em `havena/mood.ts` (com testes). No Preview a demonstração
  passa também pela piada e pelo pedido de desculpas.
- **Legenda do Lucas** com uma sombra bem leve atrás das letras (halo claro no tema claro,
  sombra escura no escuro), para ler melhor sobre o mapa.

### 2026-11-26 12:46 — Celular: WhatsApp no desenho do iPhone, Lucas no meio da barra e mais fluido

Quinta rodada, só para o celular em pé (a multimídia não muda):

- **WhatsApp do celular** com telas próprias no desenho do WhatsApp do iPhone
  (`whatsapp/sim/phone.tsx`): Conversas (título grande, pesquisa, filtros Todas, Não lidas,
  Favoritos e Grupos), conversa aberta (cabeçalho com voltar, foto, nome e botão de ligar;
  balões; campo de mensagem com microfone), dados do contato com rolagem (o nome aparece no
  cabeçalho ao rolar; Ligar, Mensagem, Favorito; favoritos, limpar e bloquear), Ligações
  (favoritos e ligações recentes com ⓘ) e nova conversa/ligação. **Tela cheia**: o fundo vai
  até as bordas e passa por trás da barra de abas. O botão redondo do canto esquerdo alterna
  Conversas ↔ Ligações. Sem vídeo e só dados fictícios.
- **Ligação em tela cheia** no celular (`CallScreen`): minimizar, nome e "Chamando…"/duração,
  foto no meio e painel com Alto-falante, Encerrar e Silenciar. Minimizada, vira o cartão
  mínimo no canto (toque para abrir de novo).
- **Lucas no meio da barra de abas** do celular.
- **Nuvem do Lucas sem travar:** as animações agora são só `transform`/`opacity` na GPU
  (CSS @keyframes na web, driver nativo no app), sem JavaScript a cada quadro. Mesmos
  movimentos de antes.
- **Desfoque atrás do Lucas mais embaixo** no celular (mesma intensidade, começando mais
  perto do rodapé).

### 2026-11-26 11:38 — Lucas nuvem animado e ligação de voz no WhatsApp

Quarta rodada de ajustes do usuário:

- **Lucas é a nuvenzinha do logo** no lugar da bola azul (`src/havena/cloud.tsx`; o orbe
  `orb.tsx` foi removido). Fundo da imagem removido (`assets/lucas-cloud.png`) e a forma
  redesenhada em vetor para animar olhos, boca e corpo separados. Animação de desenho animado
  (sem só aumentar e diminuir): parado ele flutua, pisca e olha para os lados; ouvindo inclina
  a cabeça, arregala os olhos e acena; pensando olha para cima; falando abre a boca por
  sílabas e quica junto. No Preview a demonstração passa pelos três momentos. Na barra lateral
  e na barra de abas só flutua e pisca (laços do driver nativo).
- **Ligação de voz no WhatsApp simulado** (`whatsapp/sim/call.ts` e `call-layer.tsx`): ligar
  (cabeçalho da conversa, dados do contato, favoritos ou dados da ligação) abre o painel escuro
  do WhatsApp Web embaixo da lista, com foto, nome, "Chamando…" e depois a duração, microfone e
  desligar. Sem câmera (vídeo removido). A conversa ganha o balão "Ligação de voz".
- **Cartão mínimo da chamada:** em qualquer outra página a ligação continua num cartão com
  foto, nome, duração e desligar, no canto superior direito; arrastar para baixo leva ao canto
  inferior (e para cima volta). Tocar no cartão volta ao WhatsApp.

### 2026-11-26 11:25 — Novo logo, cartões do Mapa no estilo CarPlay e WhatsApp com fontes da Apple

Terceira rodada de ajustes do usuário:

- **Mapa:** divisão de cartões no estilo do CarPlay: o cartão do WhatsApp em cima (menor)
  mostra só a mensagem mais recente: logo do WhatsApp à esquerda, nome do cliente, a mensagem
  e o horário à direita; tocar abre o WhatsApp. Ele encolhe quando o cartão de baixo cresce.
- **WhatsApp:** elementos um pouco maiores (×1,85) e lista mais estreita (600 px), para a
  conversa ganhar espaço; **fontes SF Pro** (as da Apple, como no resto do app) no lugar da
  fonte do sistema; conversa aberta com fundo cinza bem claro (#ECECEC) atrás da linha.
- **Sem ligação de vídeo** (cabeçalho da conversa, dados do contato, favoritos, ligações).
- **Interruptor menor** em "Silenciar notificações" e "Sincronizar contato", proporcional à linha.
- **Letreiro "WhatsApp"** em SF Pro Bold verde-claro, mais justo (texto, não a imagem do
  logotipo).
- **Novo logo do GoClient** (nuvem azul enviada pelo usuário): `assets/logo.png`, ícone do app,
  favicon, splash e ícones adaptativos do Android, na multimídia e no celular.

### 2026-11-26 11:00 — WhatsApp maior, login numa página só, cartões visíveis e fundo azul

Segunda rodada de ajustes do usuário:

- **WhatsApp com elementos grandes** como o resto da multimídia: escala do WhatsApp Web ×1,7
  (antes ×1,35) e lista de 680 px; os filtros rolam para o lado se não couberem.
- **O título continua "WhatsApp"** na página de Ligações (antes trocava para "Ligações").
- **Login numa página só:** ao escolher e-mail ou celular (QR), o fundo e o logo ficam; só o
  texto e os botões saem e os campos (ou o QR) aparecem no lugar, sem transição de página.
- **Cartões visíveis no modo claro:** o material dos cartões passou de cinza (igual ao fundo)
  para branco com borda fina (`theme.tsx`, `material.fallback` e `material.border`).
- **Cartão do WhatsApp no Mapa** mostra a última mensagem: logo à esquerda, nome do cliente,
  a mensagem e o horário à direita. Quando o cartão cresce, aparecem as anteriores. No app
  instalado (WhatsApp Web real, sem acesso às conversas) ele mostra só o atalho.
- **Fundo do login em azuis** (royal, céu, anil e ciano sobre azul-claro).
- Arquivos: `whatsapp/sim/simulated.tsx`, `whatsapp/sim/data.ts` (`recentMessages`),
  `app/(main)/mapa.tsx`, `app/onboarding/login.tsx`, `onboarding/layout.tsx`,
  `onboarding/aurora.tsx`, `theme.tsx`.

### 2026-11-26 10:45 — WhatsApp simulado fiel ao WhatsApp Web, modo claro e Mapa com cartão do WhatsApp

Pedidos do usuário (8 itens) e uma correção achada ao verificar o fluxo:

1. **Sem o trilho lateral no WhatsApp simulado.** O botão ao lado do "+" (onde ficavam os ⋮)
   alterna Conversas ↔ Ligações. Também vale no celular (saíram as abas "Conversas/Ligações").
2. **O ícone mostra o destino:** nas Conversas, ícone de ligação; nas Ligações, ícone de
   conversa (com o número de conversas não lidas).
3. **Visual igual ao WhatsApp Web:** fonte do sistema (Segoe UI/Roboto), cores do WhatsApp
   atual (#1DAA61, fundo #F7F5F3, papel de parede bege), proporções do original ×1,35,
   avatares padrão (silhueta azul e de grupo), filtros, balões com "rabinho" e sombra fina,
   aviso de criptografia em amarelo, campo de mensagem flutuante, menu e confirmações no
   formato do WhatsApp, dados do contato com botões redondos e painel vazio com cartão branco.
   Continua tudo com dados fictícios.
4. **Modo claro é o padrão do sistema** (`theme.tsx`, `app.json`). "Automático" agora cai no
   claro quando o aparelho não informa o tema.
5. **Permissões mais simples:** cada tela tem só um ícone pequeno, título ("Permitir
   localização", "Permitir microfone") e um subtítulo curto, com Permitir / Agora não.
6. **Barra lateral visível no modo claro:** o painel é cinza sólido (#DEDEE4) com borda e
   sombra leve em todas as páginas (no Mapa ele sumia no fundo).
7. **Mapa (multimídia): cartão do WhatsApp** quadrado e arredondado no lugar do antigo mini
   player, com "Abrir conversas". Ao tocar em "Escolher cliente" ou "Rotas montadas" (ou com um
   destino), o cartão de baixo cresce e o do WhatsApp encolhe, com animação de forma (altura,
   cantos e desfoque juntos). Ícones novos: pessoa (cliente) e mapa (rotas).
8. **Login com fundo "aurora"** (brilhos roxo, amarelo, rosa e azul sobre lilás → rosa), em
   todas as etapas do login. Feito com react-native-svg, estático (sem animação nem desfoque)
   para não travar; o app não usa Tailwind/shadcn. Saíram os logos flutuando do fundo.
   Exceção à regra "sem gradientes" registrada no CLAUDE.md a pedido do usuário.

- **Correção (verificação do fluxo):** em Ligações, os Favoritos vinham da lista fixa de
  contatos, então quem era adicionado aos favoritos nos dados do contato (ou um contato novo)
  não aparecia lá. Agora vêm da agenda atual.
- Arquivos: `whatsapp/sim/simulated.tsx`, `theme.tsx`, `app.json`, `shell/sidebar.tsx`,
  `app/(main)/mapa.tsx`, `app/onboarding/permissoes.tsx`, `app/onboarding/login.tsx`,
  `onboarding/aurora.tsx` (novo), `onboarding/layout.tsx`; removido
  `onboarding/floating-logos.tsx`.

### 2026-11-26 09:55 — WhatsApp simulado no Preview (multimídia)

Pedido do usuário: como foi feito com o Kyte, a aba WhatsApp do Preview abre um WhatsApp
simulado, sem login, para refinar a interface da multimídia antes das funções reais (a versão
do celular vem depois).

- Telas (com base nos prints do WhatsApp Web enviados): carregamento; conversas com busca e
  filtros (Tudo, Não lidas, Favoritas, Grupos) e painel vazio; conversa aberta com envio de
  mensagens só na tela; menu da conversa só com Pesquisar, Selecionar mensagens, Bloquear,
  Limpar conversa e Apagar conversa (os três últimos pedem confirmação); dados do contato com
  rolagem; botão "+" com Nova conversa e Novo contato; Ligações (favoritos e recentes) e
  Dados da ligação.
- Cores do WhatsApp nos temas claro e escuro, bordas concêntricas, alvos de toque grandes.
- Dados 100% fictícios (`whatsapp/sim/data.ts`); nada dos prints foi copiado.
- No app instalado nada muda: a aba continua abrindo o WhatsApp Web de verdade.
- Arquivos: `apps/automotive/src/whatsapp/sim/simulated.tsx`, `whatsapp/sim/data.ts`,
  `app/(main)/whatsapp.tsx`.

### 2026-11-26 09:15 — WhatsApp no menu e o Lucas avisando o próximo cliente

Pedido do usuário: o WhatsApp entra no lugar do Spotify, no celular e na multimídia, e o
Lucas avisa o cliente que estamos chegando, com mensagem humanizada.

- **Aba WhatsApp** (barra lateral da multimídia e barra de abas do celular, depois do Kyte):
  o WhatsApp Web oficial dentro do app, para a equipe usar o número compartilhado. Antes do
  primeiro uso, uma apresentação no estilo das do Kyte explica o QR code. A sessão fica salva
  no aparelho: a multimídia não precisa de chip e o QR só aparece na primeira vez.
- **Lucas:** "Lucas, avisa o próximo cliente que estamos indo" → "Só um segundo!" → "Posso
  falar para o Adão do Selma que chegamos em 6 minutos?" → "Pode!" → abre a conversa com a
  mensagem escrita → a pessoa toca em enviar → "Enviado!". Também entende o pedido com nome,
  bairro e tempo ("avisa o Adão do Jardim Selma que chego em 10 minutos") e "abre o
  WhatsApp". A mensagem muda a cada envio (cumprimento do horário, corpo e fecho sorteados).
- **Envio com um toque:** o app não aperta enviar sozinho (risco de banir o número). Ele só
  percebe que a mensagem saiu para o Lucas dizer "Enviado!".
- Código: `packages/core/src/arrival.ts` (+ testes), `buildWhatsAppWebSend` em
  `whatsapp.ts`, `apps/automotive/src/whatsapp/` (janela, ponte, ícone, estado),
  `app/(main)/whatsapp.tsx`, `havena/notify.ts`, ferramenta `avisar_chegada`, `map/trip.ts`
  (próxima parada e tempo até ela, publicados pelo Mapa), `ui/app-intro.tsx` (apresentação
  reaproveitada pelo Kyte). Documentação em `docs/integrations.md`.
- Ainda não testado num aparelho de verdade: o login do WhatsApp Web na WebView e o aviso de
  "Enviado!".

### 2026-11-25 23:25 — Spotify removido de todo o app

Pedido do usuário: a integração com o Spotify não é o foco do app e dava muito trabalho. Tudo
que era do Spotify saiu; o WhatsApp entra no lugar numa próxima etapa (ainda não feito).

- Telas: saíram a Música (`/musica`, buscar, biblioteca, playlists), o player (`/player`), o
  mini player e o cartão da música do Mapa.
- Multimídia: a barra lateral fica Mapa · Kyte · Lucas · Ajustes. No Mapa, o cartão de vidro do
  destino ocupa a coluna da direita inteira; em "Para onde vamos?" o título fica em cima e as
  opções embaixo, perto da mão.
- Celular: a barra de abas fica Mapa · Kyte · Lucas · Ajustes.
- Código: removidos `src/spotify/`, `src/music/`, o módulo nativo `modules/spotify-remote`
  (SDK App Remote), as capas de exemplo (`assets/covers*`), a fonte Figtree, as cores e a
  variante de botão da Música, e o estado de reprodução do `PrototypeProvider`.
- Lucas: saíram as ferramentas `musica_controle` e `musica_tocar` e os comandos fixos de música
  (passar, voltar, pausar, continuar); "abre o Spotify/música" não existe mais. Teste novo em
  `apps/automotive/src/havena/offline.test.ts`.
- Ajustes: saiu a linha do Spotify (conta/desconectar).
- Configuração: saiu `EXPO_PUBLIC_SPOTIFY_CLIENT_ID` (app.config.js, `integrations/env.ts` e o
  workflow do APK). O segredo `SPOTIFY_CLIENT_ID` do GitHub pode ser apagado.
- Documentação: seção do Spotify retirada de `docs/integrations.md`, `docs/architecture.md`,
  `docs/design.md`, README e CLAUDE.md; scripts de teste do modelo sem ferramentas de música.

### 2026-11-24 15:44 — Lucas atende a qualquer cumprimento e tudo vai para a main

- Lucas: atende a qualquer cumprimento seguido do nome ("olá", "oi", "bom dia", "boa tarde",
  "boa noite", "salve", "opa", "e aí", "fala aí", "tudo bem"…, também em sequência, como "oi,
  boa tarde, Lucas") e a "Lucas, boa noite". Responde no mesmo tom ("Boa tarde!"). "o Lucas
  comprou" continua sem chamar. As chamadas antigas ("oh IA", "oia", "bom dia") continuam.
  Regras e testes em `packages/core/src/assistant.ts`.
- Legenda: as palavras que a pessoa fala aparecem mais rápido (140 ms, sem desfoque); a fala
  do Lucas continua surgindo palavra a palavra.
- PR #6 entra na main com todas as rodadas de design, os PRs #3, #4 e #5 (Spotify) e o mapa
  mais rápido.

### 2026-11-24 15:28 — Cartão da música vazio no Mapa

- Multimídia, Mapa: antes de escolher uma música, o cartão da música mostra "Selecione uma
  música" e, ao tocar nele, abre a página do Spotify (`/musica`).

### 2026-11-24 15:14 — Troca de música animada e fila reordenável na multimídia

- Cartão da música (Mapa da multimídia): ao trocar de música, capa e nome deslizam para o lado
  da troca (próxima ou anterior) e o fundo desfocado faz fade entre as capas.
- "Ver lista" na multimídia: a fila de clientes agora se reordena arrastando pela alça (≡),
  como no celular (`RouteQueue` ganhou o visual `car`). Tocar numa parada continua indo até ela.
- Regra 3 ajustada: nova ação `reorder` em `can()`. Na multimídia a rota pode ser reordenada,
  mas continua sem pôr nem tirar paradas. Testes do núcleo e da API atualizados.

### 2026-11-24 14:53 — Coluna da direita do Mapa sempre cheia

- Multimídia, Mapa: a música e o destino preenchem a coluna de cima a baixo, sem espaço vazio.
  Com "Para onde vamos?" (cartão baixo) a música cresce e mostra a capa grande; com um destino
  ou a lista de clientes (cartão alto) a música volta ao tamanho de painel.
- Os dois cartões mudam de forma juntos (altura e cantos) com o mesmo desfoque de movimento
  (`MorphColumn` em `app/(main)/mapa.tsx`, que substitui o `MorphCard`).

### 2026-11-24 14:45 — Regra 1 retirada: cadastros do Kyte também na multimídia

Decisão do usuário (thread "Melhorar o design e o onboarding do app"): quem usa o app não vai
cadastrar com o carro andando, então a Regra 1 sai.

- `can()` (`packages/core/src/permissions.ts`) não bloqueia mais escrita manual de clientes e
  produtos no Automotive (motivo `automotive_manual_edit_blocked` removido). A Regra 2
  (Havena/Lucas com confirmação) e a Regra 3 (rotas só no celular) continuam. Testes do núcleo e
  da API atualizados (`GET /v1/me` e `/v1/sync/push` no Automotive).
- O "+" de Produtos e Clientes abre "Novo produto" e "Adicionar cliente" também na multimídia.
- `CLAUDE.md`, `docs/architecture.md` e `docs/integrations.md` atualizados.

### 2026-11-24 14:35 — 9ª rodada: cartão que muda de forma, destino único, cadastros do Kyte

Pedido do usuário (thread "Melhorar o design e o onboarding do app", 9ª rodada).

- **Cartão da direita (multimídia) muda de forma:** no "Para onde vamos?" o cartão tem só a
  altura do conteúdo; ao escolher um destino (ou abrir uma lista) ele cresce até a altura da
  coluna, e volta ao fechar. Altura e cantos andam juntos, com desfoque de movimento no meio
  da troca (`MorphCard` em `app/(main)/mapa.tsx`; uma casca de vidro só, o conteúdo troca
  dentro dela).
- **Destino único:** tudo centralizado no cartão (avatar, nome, endereço), botões largos
  "Ligar" e "WhatsApp" e a faixa de chegada/tempo/km; o × fica no canto de cima.
- **Kyte, botão "+":** no celular abre "Novo produto" (nome e preço, com a prévia do produto) e
  "Adicionar cliente" (nome, celular e endereço); salvar preenche o cadastro no Kyte pela
  janela invisível (no Preview nada é gravado). Na multimídia continua pelo Lucas (Regra 1 em
  `can()`); pergunta feita ao usuário se isso deve mudar.
- **Login por e-mail:** menos logos no fundo (4 na multimídia, 3 no celular).
- Arquivos: `app/(main)/mapa.tsx`, `ui/marquee.tsx`, `kyte/screens/create.tsx` (novo),
  `kyte/screens/nav.ts`, `kyte/screens/products.tsx`, `kyte/screens/clients.tsx`,
  `app/(main)/kyte.tsx`, `onboarding/floating-logos.tsx`, `docs/integrations.md`.

### 2026-11-24 13:51 — 8ª rodada: Encerrar recolhível, endereço em carrossel, Ajustes e transição de páginas

Pedido do usuário (thread "Melhorar o design e o onboarding do app", 8ª rodada).

- **Encerrar (multimídia):** 3 s depois de começar a navegação, o botão se recolhe num
  quadrado só com o "×". A forma muda suavemente (largura, texto e ícone juntos) com desfoque
  de movimento no meio da troca, como a busca. Tocar no quadrado encerra a navegação.
- **Cartão do cliente:** o endereço fica numa linha só e, quando não cabe, passa como um
  carrossel de tempos em tempos (`ui/marquee.tsx`). Com isso a faixa de chegada, tempo e km
  não é mais cortada pelo fim do cartão.
- **Ajustes na multimídia maiores:** linhas de 168, títulos de 38, ícones de 104, avatar de
  140, interruptor de 152 × 92, seletor de tema mais largo, títulos de seção de 32.
- **Nova transição entre páginas** (boas-vindas → permissões → login → mapa,
  `usePageTransition` em `ui/motion.tsx`): a página que sai recua, desfoca e some; a nova chega
  de perto, desfocada, e entra em foco.
- **Login por e-mail:** a logo do GoClient espalhada pelo fundo, desfocada e com profundidade
  (as de perto grandes, as de longe pequenas), entrando com fade e flutuando devagar
  (`onboarding/floating-logos.tsx`).
- Arquivos: `app/(main)/mapa.tsx`, `ui/marquee.tsx` (novo), `ui/motion.tsx`,
  `ui/primitives.tsx`, `app/(main)/configuracoes.tsx`, `app/(main)/_layout.tsx`,
  `app/onboarding/index.tsx`, `app/onboarding/permissoes.tsx`, `app/onboarding/login.tsx`,
  `onboarding/layout.tsx`, `onboarding/floating-logos.tsx` (novo).

### 2026-11-24 12:41 — 7ª rodada: cartão do cliente, "Ver lista" e transições de rota

Pedido do usuário (thread "Melhorar o design e o onboarding do app", 7ª rodada).

- **Cartão do cliente (multimídia):** saiu o resumo (última visita, última compra, pedido em
  aberto). O espaço foi para: avatar e nome maiores, endereço completo, um bloco "Próxima
  parada" (tocar vai para ela) e chegada/tempo/km maiores.
- **"Ver lista":** no canto superior esquerdo (rota com mais de uma parada). Troca o conteúdo
  do cartão, com transição, pela fila de clientes da rota numerada (a atual em azul); tocar num
  cliente vai para aquela parada. "<" volta. "Parada 2 de 5" fica no canto superior direito.
- **Entrar e sair de uma rota sem corte seco (celular e multimídia):** a tela do Mapa não é
  mais montada de novo ao trocar de modo (`map/map-nav.ts`: já no Mapa, só troca os
  parâmetros). O mapa desliza até o novo ponto, a rota e os pinos aparecem e somem com fade
  (`map/world.tsx`), os cartões da direita trocam deslizando (`Swap`), e a busca, o botão
  Ir/Encerrar, a orientação e as abas do celular trocam com fade (`Presence`).
- Arquivos: `app/(main)/mapa.tsx`, `map/map-nav.ts` (novo), `map/world.tsx`, `map/stops.tsx`,
  `map/car-search.tsx`, `map/phone-sheet.tsx`, `map/client-picker.tsx`,
  `app/(main)/clientes.tsx`, `app/(main)/rotas.tsx`, `kyte/screens/clients.tsx`.

### 2026-11-24 11:56 — 6ª rodada: Ir/Encerrar, nome da rota e transições

Pedido do usuário (thread "Melhorar o design e o onboarding do app", 6ª rodada).

- **Lógica da navegação (multimídia):** "Encerrar" só aparece depois de tocar em **Ir**. Antes
  disso, o botão do canto do mapa é "Ir" (azul); com a navegação começada ele troca, com
  transição, para "Encerrar". A manobra ("350 m…") só aparece navegando, com fade.
- **Troca de lugares:** chegada, minutos e km foram para o cartão do cliente (o botão Navegar
  saiu de lá). O cartão ganhou um × para fechar o destino.
- **Nome da rota:** ao montar uma rota no celular, o usuário dá um nome (campo "Nome da rota";
  vazio usa "Rota de <dia>, hh:mm"). O nome aparece em "Rotas montadas".
- **Transições (a mesma da aba "Rotas" do celular, agora `Swap` em `ui/motion.tsx`):**
  "Para onde vamos?" ↔ Rotas montadas ↔ Escolher cliente; busca da multimídia (início, Rotas,
  resultados); busca da aba do celular (abrir e fechar); abas das telas do Kyte (cliente,
  venda, produto); etapas do login.
- **Aparecer e sumir (`Presence`):** menu ☰ do Kyte (com o fundo escurecido) e a manobra do
  mapa.
- Arquivos: `ui/motion.tsx`, `app/(main)/mapa.tsx`, `map/car-search.tsx`, `map/phone-sheet.tsx`,
  `map/route-planner.tsx`, `map/stops.tsx`, `app/(main)/kyte.tsx`, `kyte/screens/clients.tsx`,
  `kyte/screens/sale.tsx`, `kyte/screens/products.tsx`, `app/onboarding/login.tsx`.

### 2026-11-24 11:31 — 5ª rodada: rotas montadas no celular, busca da multimídia e opções em azul

Pedido do usuário (thread "Melhorar o design e o onboarding do app", 5ª rodada).

- **Regra 3 (nova):** rotas são montadas só no celular. Na multimídia elas só são listadas e
  começadas. Está em `can()` (`packages/core/src/permissions.ts`, motivo
  `automotive_route_build_blocked`), vale na API e tem testes; o teste antigo que deixava
  reorganizar rotas no carro foi removido. `CLAUDE.md` atualizado.
- **"Rotas" na aba puxável (celular):** abre duas opções: **Montar nova rota** e a lista
  **Rotas montadas** (tocar começa a rota). Toda rota montada fica salva nessa lista.
- **Multimídia:** "Para onde vamos?" tem Escolher cliente e Rotas montadas; não há mais montar
  rota no carro, só um aviso para usar o celular.
- **Busca do Mapa (multimídia) funciona:** a pílula muda de forma suavemente (largura, altura e
  cantos juntos) até um cartão grande com Atalhos (Clientes, Produtos, Rotas), Recentes e
  "Começar" a última rota. Busca clientes por nome e endereço. Elementos com fade de entrada e
  saída e desfoque de movimento enquanto a forma muda, abrindo e fechando.
- **Opções maiores e em harmonia:** linhas de 140 com ícones de 80 e textos de 30; todas no azul
  do app (círculo azul translúcido), a principal em azul cheio. Raios concêntricos (cartão 52,
  padding 24 → grupo 28).
- **Ainda falta:** a sincronia real das rotas do celular para o carro precisa de um endpoint de
  rotas na API. No Preview aparecem rotas de exemplo.
- Arquivos: `packages/core/src/permissions.ts` (+ teste), `CLAUDE.md`, `map/stops.tsx`,
  `map/saved-routes.tsx` (novo), `map/car-search.tsx` (novo), `map/phone-sheet.tsx`,
  `app/(main)/mapa.tsx`.

### 2026-11-24 11:09 — 4ª rodada: navegar, cartão da música, "Para onde vamos?", ícone do Mapa, barra lateral e Ajustes

Pedido do usuário (thread "Melhorar o design e o onboarding do app", 4ª rodada). Vale para o
celular e a multimídia.

- **Destino único sem setas:** "anterior/próximo" só aparecem na rota do dia com mais de uma
  parada (na multimídia apareciam também para um cliente só).
- **Navegar funciona:** tocar em "Navegar" começa a navegação (também no Preview, com a rota de
  exemplo). O botão vira **Encerrar navegação**, as setas somem e, no celular, a aba recolhe.
  Na multimídia o botão fica no cartão do cliente.
- **Cartão da música (multimídia):** ganhou o botão de voltar (volta ao início da música; nos
  primeiros 3 s, vai para a anterior) e o fundo agora é a capa da música desfocada.
- **"Para onde vamos?" no estilo Apple:** título curto e uma lista agrupada com ícones
  redondos coloridos e seta: Escolher cliente, Montar rota do dia e Rota de hoje (quando há
  paradas). Mesmo espaço de antes.
- **Ícone do Mapa:** novo ícone no estilo dos ícones de app da Apple (desenho próprio: parque,
  avenida, rua, rota azul e marcador), com versão clara e escura.
- **Barra lateral:** o painel é vidro fosco na cor da página aberta — sobre o mapa desfocado no
  Mapa, sobre a capa desfocada no Spotify, claro no Kyte.
- **Ajustes na multimídia maiores:** linhas de 144, textos de 34, ícones de 88, interruptor de
  132 × 80, seletor de tema mais largo e títulos de seção maiores.
- Arquivos: `app/(main)/mapa.tsx`, `map/phone-sheet.tsx`, `shell/sidebar.tsx`,
  `shell/app-icons.tsx`, `ui/primitives.tsx`, `app/(main)/configuracoes.tsx`.

### 2026-11-24 10:45 — 3ª rodada: logo nova, barra lateral, permissões, login, mapa e Kyte

Pedido do usuário (thread "Melhorar o design e o onboarding do app", 3ª rodada).

- **Logo nova** (imagem enviada pelo usuário): `assets/logo.png`, ícone do app, favicon,
  tela de abertura e ícone adaptativo do Android.
- **Abertura animada:** a logo aparece sozinha no centro, desliza para a esquerda e o nome
  "GoClient" surge ao lado; depois tudo some e começa o onboarding.
- **Barra lateral (multimídia) no estilo de painel de carro:** painel arredondado e flutuante
  com hora e sinal em cima, os apps como ícones de app empilhados (Mapa, Spotify, Kyte, Lucas)
  e Ajustes no pé; ícones com borda concêntrica ao painel. **Spotify e Kyte trocaram de lugar**
  na barra lateral e na barra de abas do celular.
- **Permissões refeitas:** saiu o quadro grande vazio. Agora: ícone com anéis pulsando,
  título, uma frase sobre privacidade e uma lista do que a permissão libera (celular: tudo numa
  coluna; multimídia: lista no quadro da esquerda).
- **Login:** campos separados com rótulo em cima, ícone, borda azul em foco e olho para mostrar
  a senha; mais espaço até o botão Entrar.
- **Mapa na multimídia:** o cartão da música ficou baixo e foi para cima; o cartão do cliente
  foi para baixo e é o maior, com última visita, última compra e pedido em aberto no meio.
- **Mapa no celular:** o cartão da manobra no topo ficou menor (seta, distância e faixa de
  chegada/tempo/km com valor e rótulo na mesma linha).
- **Aba puxável:** títulos de seção ("Atalhos", "Recentes"…) com mais espaço em cima que
  embaixo, junto do que nomeiam.
- **Kyte na multimídia:** linhas de produtos, clientes e venda com 148 de altura, miniaturas de
  116 e textos maiores; miniatura com borda concêntrica à linha.
- Arquivos: `assets/*` (logo e ícones), `app/onboarding/index.tsx`, `app/onboarding/permissoes.tsx`,
  `app/onboarding/login.tsx`, `onboarding/layout.tsx`, `onboarding/scenes.tsx`,
  `shell/sidebar.tsx`, `shell/tab-bar.tsx`, `app/(main)/mapa.tsx`, `map/phone-sheet.tsx`,
  `kyte/ui.tsx`, `kyte/screens/products.tsx`, `kyte/screens/sell.tsx`, `kyte/screens/clients.tsx`.

### 2026-11-24 10:11 — Ajustes pedidos depois do Preview: login, Rota, manobra, mapa e player

Pedido do usuário (thread "Melhorar o design e o onboarding do app", 2ª rodada).

- **Login:** saiu a ilustração dos clientes, que repetia a primeira página do onboarding. A
  tela de e-mail ficou centrada, com espaço para os campos (antes ficavam espremidos embaixo).
- **"Rota do dia" na aba puxável (celular):** abrir e fechar agora tem transição (o conteúdo sai
  deslizando e o novo entra pelo outro lado) e a aba sobe inteira. A lista tem **uma rolagem só**
  e o botão **Calcular (n)** fica no título, sempre visível (antes ficava atrás das abas).
- **Chegada, tempo e km (celular):** saíram do cartão de baixo e foram para o cartão da manobra
  no topo ("vire à direita…"), numa faixa de três colunas que se ajusta à largura.
- **Mapa na multimídia em painel:** o mapa fica num quadro arredondado à esquerda; à direita,
  o cartão do destino ("Para onde vamos?" ou o cliente da parada) em cima e o cartão da música
  tocando embaixo (capa, nome, artista, progresso, anterior / tocar-pausar / próxima; tocar na
  capa abre o player). Com um cliente escolhido o cartão da música cresce e mostra o tempo.
- **Player do Spotify na multimídia:** nome (com o selo "E" quando explícita), artista e álbum
  centrados à esquerda; anterior, pausa numa pílula translúcida e próxima; barra de progresso
  com tempo decorrido e restante; aleatório, repetir, curtida e mais opções; capa grande e
  arredondada à direita; fundo da capa desfocado sob um véu cinza. Sem logotipo do Spotify.
- Arquivos: `app/onboarding/login.tsx`, `onboarding/layout.tsx`, `map/phone-sheet.tsx`,
  `map/route-planner.tsx`, `app/(main)/mapa.tsx`, `app/player.tsx`.

### 2026-11-24 09:45 — Spotify: tocar a música certa, player sincronizado e informações reais

**Problemas encontrados:**

- O "tocar" ia pela Web API sem dizer o aparelho. Sem aparelho ativo, o GoClient ligava o
  Spotify por trás e escolhia o primeiro aparelho da conta (podia ser o celular ou o PC), ou
  caía num plano B que tocava a **primeira faixa da janela enviada** (até 10 antes da escolhida)
  ou a playlist **desde o começo / no aleatório**. Daí "começa uma música completamente
  diferente" ou "não toca".
- O estado do player era lido a cada 4 s pela Web API, que mostra o aparelho ativo da conta (não
  necessariamente a multimídia) e, logo depois de um "tocar", ainda devolvia a faixa antiga: o
  player voltava para a música anterior e as informações ficavam trocadas.
- A parte de baixo do player (ao rolar) era fixa: "MC Kevin", "1,2 mi ouvintes", vídeos e
  créditos de exemplo, qualquer que fosse a música. A barra de progresso era sempre 1:16/-2:26,
  e aleatório/repetir não faziam nada.

**O que mudou:**

- **Reprodução pelo próprio aparelho:** com o app do Spotify instalado, tocar, pausar, pular,
  voltar, aleatório, repetir, posição e fila vão pelo SDK App Remote direto para o Spotify da
  multimídia. A faixa escolhida numa playlist, álbum ou nas Curtidas toca pela **posição** dela
  (`skipToIndex`), sempre a certa. Sem o app do Spotify, tudo vai pela Web API, no aparelho
  **ativo** da conta.
- **Sincronia:** o estado chega por evento do SDK (faixa, play/pausa, posição, aleatório,
  repetir, de onde está tocando). Leituras antigas logo depois de um "tocar" são ignoradas por
  até 6 s. A Web API só completa os dados (capa grande, artistas, fila).
- **Player (carro e celular):** progresso real que anda sozinho e aceita toque para pular;
  aleatório e repetir funcionam e ficam verdes quando ligados; cabeçalho mostra "Tocando de
  <playlist>" (ou o álbum). A parte de baixo mostra só dados reais da faixa tocando: artista
  (foto e gêneros), artistas da faixa, próximas da fila e créditos. Vídeos, ouvintes mensais e
  "Conheça" saíram (não existem na API para este app).
- **Playlist:** "Tocar" começa do início com o aleatório desligado; "Aleatório" liga o
  aleatório do Spotify.
- **Assistente:** "toca/põe na fila" agora usa os mesmos comandos (funciona pelo SDK do
  aparelho).
- Arquivos: `apps/automotive/src/spotify/transport.ts` (novo, regras com testes em
  `transport.test.ts`), `spotify/provider.tsx`, `music/now-playing.ts` e
  `music/player-parts.tsx` (novos), `app/player.tsx`, `music/phone-player.tsx`,
  `prototype/state.tsx`, `music/use-play.ts`, `app/(main)/musica/playlist/[id].tsx`,
  `havena/tools.ts`, `modules/spotify-remote` (aleatório, repetir, estado na hora e contexto),
  `docs/integrations.md`. O Automotive ganhou `pnpm test` (Vitest).

### 2026-11-24 09:30 — Assistente vira Lucas

- **Nome:** "Havena" → "Lucas" em todos os textos do app (painel, Ajustes, onboarding,
  permissões do microfone, botões de cadastro no Kyte e instruções do modelo de IA). No código,
  a pasta `havena/` e o canal `havena` das permissões continuam com o nome antigo.
- **Voz masculina:** escolhe uma voz pt-BR masculina instalada no aparelho
  (`pickAssistantVoice` em `packages/core/src/assistant.ts`); sem nenhuma, usa a padrão com
  tom mais grave.
- **Transcrição:** a fala da pessoa aparece inteira e na hora em que é ouvida. Antes a legenda
  recomeçava a cada palavra nova e a frase era cortada no primeiro trecho ("bom" de "bom dia").
  Agora os trechos são juntados e a frase só segue depois de ~1 s de silêncio
  (`havena/listener.ts`).
- **Hora e data:** "que horas são", "que dia é hoje", "que dia da semana", mês e ano são
  respondidos na hora, sem internet (`answerClock`). O modelo de IA também recebe a data e a
  hora de agora.
- **Conversa sem limite:** depois de ativado, o Lucas continua ouvindo até a pessoa fechar o
  painel, mesmo depois de responder ou de um silêncio. O microfone só desliga enquanto ele
  pensa e fala; tocar no círculo interrompe a fala.
- **Ativação por voz:** a chave "Ativar com…" em Ajustes antes não fazia nada. Agora, com o
  app aberto e o Lucas fechado, ele atende a "olá/oi/ei Lucas", "bom dia", "oh IA" e "olá,
  inteligência artificial", e já responde ao que vier junto. A escolha fica salva no aparelho.
- Testes novos em `packages/core/src/assistant.test.ts` (ativação, transcrição, hora/data,
  escolha de voz).

### 2026-11-24 09:40 — Design: bordas concêntricas, vidro, onboarding, Kyte e mapa

Pedido do usuário (thread "Melhorar o design e o onboarding do app").

- **Bordas concêntricas** em todo o app: nova função `concentric(fora, espaçamento)` no tema.
  - Aba do Mapa no celular: raio 64 e 28 de espaço até as peças → cartões, botões, busca e
    avatar com raio 36 (inclui o cartão da parada "Navegar" e os atalhos).
  - Cartões da multimídia no Mapa ("Para onde vamos?", cartão do cliente, barra da viagem),
    menu ☰ do Kyte e cartões de produto seguem a mesma regra.
- **Fundo desfocado (vidro)** na aba do Mapa no celular (atalhos, recentes, cartão do cliente):
  o mapa aparece desfocado atrás. No Android sem desfoque ao vivo vira a cor quase opaca.
- **Onboarding novo** (celular e multimídia): três páginas com ilustração animada num quadro
  arredondado — cartões de clientes flutuando, rota com o carro andando entre as paradas e
  conversa com o assistente — selo, título grande, pontos de página e botão em pílula. Desliza
  para os lados. Permissões no mesmo molde (uma por tela, com anel pulsando).
- **Login novo:** ilustração, marca, "Continuar com e-mail" e, na multimídia, "Entrar com o
  celular" (código QR). Formulário de e-mail e senha em grupo no estilo do iOS.
- **Indicador de carregamento no estilo da Apple** (`src/ui/spinner.tsx`): raios girando em
  passos, igual em Android, iOS e Web. Substitui todos os `ActivityIndicator`.
- **Kyte na multimídia com botões bem maiores:** linhas de 116, cabeçalho de 124, botões de
  ícone de 100, busca e abas de ~100, botão verde de 128 e textos maiores.
- **Mapa mais rápido:** estilo baixado junto com a biblioteca e guardado no aparelho (abre na
  hora da segunda vez em diante), cache da WebView usado antes da rede, rota e pinos entram
  assim que o estilo carrega, blocos sem esmaecer, e uma janela invisível baixa a biblioteca e
  o estilo durante o onboarding/login. Imagens do mapa do Preview recomprimidas (progressivas).
- **Celular:** listas e Ajustes com títulos e legendas no tamanho do iOS (17/15 pt).

### 2026-11-24 09:28 — "Pedido" vira "Rota" no cartão do cliente (Mapa, celular)

- No cartão do cliente do Mapa (aba puxável do celular), o botão **Pedido** foi trocado por **Rota**.
- Tocar em **Rota** troca o conteúdo do cartão, com animação (o conteúdo atual sai deslizando e o
  novo entra pelo outro lado, na curva da Apple), pela lista dos clientes escolhidos para visitar,
  na ordem da visita. A aba abre inteira para mostrar a lista. Tocar de novo em **Rota** volta.
- A ordem pode ser mudada **arrastando pela alça (≡)**, como a fila do Spotify: a linha levantada
  cresce um pouco e ganha sombra, as outras abrem espaço com mola. Enquanto arrasta, a aba não
  sobe/desce nem rola.
- A ordem escolhida passa a valer para o Mapa: "Parada X de Y", próximo/anterior e a navegação
  seguem essa ordem (a otimização automática do roteamento deixa de reordenar até a rota do dia ser
  montada de novo).
- Tocar num cliente da lista leva até aquela parada.
- O bloco "Pedido" com os itens continua nos detalhes do cliente (só aparece quando há itens).
- Arquivos: `apps/automotive/src/map/route-queue.tsx` (novo), `map/sheet-context.tsx` (novo),
  `map/phone-sheet.tsx`, `map/stops.tsx`, `app/(main)/mapa.tsx`;
  `packages/core/src/route-order.ts` (novo, com testes).
