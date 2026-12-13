# Supabase (banco do GoClient)

Projeto `goclient` (região São Paulo, plano grátis), criado em 13/12/2026.
URL: https://lkzdpaxopqjefiaqbuwm.supabase.co

Tabelas (todas com regra por conta: cada usuário só vê e altera o que é dele):
`map_places` (Casa/Escola/Trabalho, favoritos, recentes), `saved_routes` (rotas montadas),
`user_settings` (ajustes), `devices` (aparelhos na conta). Função `ping()` para o keep-alive.

Clientes e vendas continuam no Kyte e o WhatsApp no WhatsApp Web: não vão para este banco.

O plano grátis pausa o projeto após 1 semana sem uso: `.github/workflows/supabase-keepalive.yml`
faz uma chamada por dia. Conferir no painel, depois de alguns dias, que o projeto segue ativo.
