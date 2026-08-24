#!/bin/bash
# Teste completo da API do CRM Imobiliário
BASE="http://localhost:3001/api"
PASS=0
FAIL=0

# IDs dinâmicos (o seed é regenerado a cada reset)
USER_ID=$(curl -s "$BASE/users" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
CLIENT_ID=$(curl -s "$BASE/clients?limit=1" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
PROPERTY_ID=$(curl -s "$BASE/properties?limit=1" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
OWNER_ID=$(curl -s "$BASE/owners" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)

check() {
  local desc="$1"
  local code="$2"
  if [ "$code" = "200" ] || [ "$code" = "201" ]; then
    PASS=$((PASS+1))
    echo "  OK   $desc"
  else
    FAIL=$((FAIL+1))
    echo "  FAIL $desc (HTTP $code)"
  fi
}

run() {
  local desc="$1"
  local method="$2"
  local path="$3"
  local data="$4"
  local out code
  if [ -n "$data" ]; then
    out=$(curl -s -X "$method" "$BASE$path" -H "Content-Type: application/json" -d "$data" -w "\n%{http_code}")
  else
    out=$(curl -s -X "$method" "$BASE$path" -w "\n%{http_code}")
  fi
  code=$(echo "$out" | tail -1)
  check "$desc" "$code"
  echo "$out" | head -1
}

echo "== Dashboard =="
run "Dashboard geral" GET "/dashboard"
run "Health check" GET "/health"

echo "== Clients / Leads =="
run "Listar leads" GET "/clients?limit=5"
run "Listar por status" GET "/clients?status=negociacao"
run "Buscar leads" GET "/clients?q=Beatriz"
run "Criar lead" POST "/clients" "{\"name\":\"Teste CRM\",\"email\":\"teste@crm.com\",\"phone\":\"(83) 99999-0000\",\"status\":\"novo\",\"source\":\"site\",\"type\":\"comprador\",\"score\":40,\"assigned_to\":$USER_ID}"
CID=$(curl -s "$BASE/clients?q=Teste%20CRM" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
run "Atualizar lead (status)" PATCH "/clients/$CID" '{"status":"qualificado"}'
run "Detalhes relacionados" GET "/clients/$CID/related"
run "Atividades" GET "/activities?limit=5"
run "Remover lead" DELETE "/clients/$CID"

echo "== Pipeline =="
run "Mover lead no funil" PATCH "/clients/$CLIENT_ID" '{"status":"proposta"}'

echo "== Properties / Imóveis =="
run "Listar imóveis" GET "/properties?limit=5"
run "Filtrar imóveis" GET "/properties?status=disponivel&purpose=venda"
run "Buscar imóveis" GET "/properties?q=cobertura"
run "Criar imóvel" POST "/properties" "{\"title\":\"Casa Teste\",\"city\":\"João Pessoa\",\"state\":\"PB\",\"type\":\"casa\",\"purpose\":\"venda\",\"status\":\"disponivel\",\"price_sale\":1000000,\"owner_id\":$OWNER_ID,\"images\":[],\"amenities\":[]}"
PID=$(curl -s "$BASE/properties?q=Casa%20Teste" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
run "Atualizar imóvel" PATCH "/properties/$PID" '{"price_sale":1100000}'
run "Remover imóvel" DELETE "/properties/$PID"

echo "== Owners / Proprietários =="
run "Listar proprietários" GET "/owners"
run "Buscar proprietários" GET "/owners?q=Almeida"
run "Criar proprietário" POST "/owners" '{"name":"Proprietário Teste","email":"p@teste.com","phone":"(83) 91111-1111"}'
OID=$(curl -s "$BASE/owners?q=Propriet%C3%A1rio%20Teste" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
run "Atualizar proprietário" PUT "/owners/$OID" '{"name":"Proprietário Teste 2"}'
run "Remover proprietário" DELETE "/owners/$OID"

echo "== Tarefas =="
run "Listar tarefas" GET "/tasks?limit=5"
run "Tarefas vencidas" GET "/tasks?overdue=1"
run "Tarefas de hoje" GET "/tasks?due_today=1"
run "Criar tarefa" POST "/tasks" "{\"title\":\"Tarefa teste\",\"due_date\":\"2026-12-31\",\"priority\":\"alta\",\"status\":\"pendente\",\"category\":\"ligacao\",\"assigned_to\":$USER_ID}"
TID=$(curl -s "$BASE/tasks?q=Tarefa%20teste" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
run "Concluir tarefa" PATCH "/tasks/$TID" '{"status":"concluida"}'
run "Remover tarefa" DELETE "/tasks/$TID"

echo "== Visitas =="
run "Listar visitas" GET "/visits?limit=5"
run "Próximas visitas" GET "/visits?upcoming=1"
run "Criar visita" POST "/visits" "{\"client_id\":$CLIENT_ID,\"property_id\":$PROPERTY_ID,\"scheduled_at\":\"2026-12-01T15:00:00.000Z\",\"duration_min\":30,\"type\":\"presencial\",\"status\":\"agendada\"}"
VID=$(curl -s "$BASE/visits?upcoming=1" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
run "Confirmar visita" PATCH "/visits/$VID" '{"status":"confirmada"}'
run "Remover visita" DELETE "/visits/$VID"

echo "== Propostas =="
run "Listar propostas" GET "/proposals?limit=5"
run "Criar proposta" POST "/proposals" "{\"client_id\":$CLIENT_ID,\"property_id\":$PROPERTY_ID,\"kind\":\"compra\",\"amount\":1000000,\"status\":\"rascunho\"}"
PRID=$(curl -s "$BASE/proposals?limit=1" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
run "Atualizar proposta" PATCH "/proposals/$PRID" '{"status":"aceita"}'
run "Remover proposta" DELETE "/proposals/$PRID"

echo "== Documentos =="
run "Listar documentos" GET "/documents"
run "Criar documento" POST "/documents" "{\"name\":\"Contrato Teste\",\"kind\":\"contrato\",\"client_id\":$CLIENT_ID,\"property_id\":$PROPERTY_ID}"
TMPFILE=$(mktemp --suffix=.pdf)
echo "Contrato de teste para upload" > "$TMPFILE"
UPOUT=$(curl -s -X POST "$BASE/documents/upload" -F "file=@$TMPFILE" -F "name=Contrato Enviado.pdf" -F "kind=contrato" -F "client_id=$CLIENT_ID" -w "\n%{http_code}")
UPCODE=$(echo "$UPOUT" | tail -1)
check "Upload de arquivo" "$UPCODE"
echo "$UPOUT" | head -1
rm -f "$TMPFILE"
DOCID=$(curl -s "$BASE/documents" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
run "Atualizar documento" PATCH "/documents/$DOCID" '{"notes":"Documento atualizado"}'
run "Remover documento" DELETE "/documents/$DOCID"

echo "== Locações =="
run "Listar locações" GET "/leases?limit=5"
run "Locações ativas" GET "/leases?active=1"

echo "== Comissões =="
run "Listar comissões" GET "/commissions?limit=5"
run "Criar comissão" POST "/commissions" "{\"deal_type\":\"venda\",\"client_id\":$CLIENT_ID,\"user_id\":$USER_ID,\"amount\":50000,\"rate\":5,\"status\":\"a_receber\"}"
COID=$(curl -s "$BASE/commissions?limit=1" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
run "Marcar comissão recebida" PATCH "/commissions/$COID" '{"status":"recebida"}'
run "Remover comissão" DELETE "/commissions/$COID"

echo "== Marketing =="
run "Listar campanhas" GET "/campaigns?limit=5"
run "Criar campanha" POST "/campaigns" '{"name":"Campanha Teste","channel":"email","audience":"geral","status":"rascunho"}'
CAID=$(curl -s "$BASE/campaigns?limit=1" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
run "Enviar campanha" PATCH "/campaigns/$CAID" '{"status":"enviada"}'
run "Remover campanha" DELETE "/campaigns/$CAID"

echo "== Comunicação =="
run "Listar mensagens" GET "/messages?limit=5"
run "Criar mensagem" POST "/messages" "{\"client_id\":$CLIENT_ID,\"user_id\":$USER_ID,\"channel\":\"whatsapp\",\"direction\":\"outbound\",\"content\":\"Mensagem de teste via API\"}"
MID=$(curl -s "$BASE/messages?limit=1" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
run "Remover mensagem" DELETE "/messages/$MID"

echo "== Notificações =="
run "Listar notificações" GET "/notifications"
run "Marcar todas lidas" PATCH "/notifications/read-all"
run "Criar notificação" POST "/notifications" "{\"user_id\":$USER_ID,\"title\":\"Teste\",\"body\":\"Notificação de teste\",\"kind\":\"info\"}"

echo "== Settings / Configurações =="
run "Ler configurações" GET "/settings"
run "Salvar configurações" PUT "/settings" '{"company_name":"ImobPortal Gestão"}'

echo "== Relatórios =="
run "Overview relatórios" GET "/reports/overview"
run "Pipeline relatório" GET "/reports/pipeline"
run "Fontes de leads" GET "/reports/sources"
run "Imóveis relatório" GET "/reports/properties"
run "Performance time" GET "/reports/performance"
run "Financeiro" GET "/reports/finance"

echo "== Busca global =="
run "Busca global" GET "/search?q=cobertura"
run "Busca vazia" GET "/search"

echo ""
echo "RESULTADO: $PASS passaram, $FAIL falharam"
exit $FAIL
