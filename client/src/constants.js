export const LEAD_STATUSES = [
  { value: 'novo', label: 'Novo lead', color: '#6366f1' },
  { value: 'contatado', label: 'Contatado', color: '#0ea5e9' },
  { value: 'qualificado', label: 'Qualificado', color: '#10b981' },
  { value: 'proposta', label: 'Proposta', color: '#f59e0b' },
  { value: 'negociacao', label: 'Negociação', color: '#f97316' },
  { value: 'ganho', label: 'Ganho', color: '#22c55e' },
  { value: 'perdido', label: 'Perdido', color: '#ef4444' },
];

export const CLIENT_TYPES = [
  { value: 'comprador', label: 'Comprador' },
  { value: 'vendedor', label: 'Vendedor' },
  { value: 'locatario', label: 'Locatário' },
  { value: 'investidor', label: 'Investidor' },
];

export const SOURCES = [
  { value: 'site', label: 'Site' },
  { value: 'portal', label: 'Portal' },
  { value: 'google', label: 'Google' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'indicacao', label: 'Indicação' },
  { value: 'campanha', label: 'Campanha' },
  { value: 'telefone', label: 'Telefone' },
  { value: 'outro', label: 'Outro' },
];

export const PROPERTY_TYPES = [
  { value: 'apartamento', label: 'Apartamento' },
  { value: 'casa', label: 'Casa' },
  { value: 'cobertura', label: 'Cobertura' },
  { value: 'studio', label: 'Studio' },
  { value: 'comercial', label: 'Comercial' },
  { value: 'terreno', label: 'Terreno' },
  { value: 'sala', label: 'Sala' },
  { value: 'galpao', label: 'Galpão' },
];

export const PROPERTY_PURPOSES = [
  { value: 'venda', label: 'Venda' },
  { value: 'locacao', label: 'Locação' },
  { value: 'venda_locacao', label: 'Venda e Locação' },
];

export const PROPERTY_STATUSES = [
  { value: 'disponivel', label: 'Disponível', color: '#10b981' },
  { value: 'reservado', label: 'Reservado', color: '#f59e0b' },
  { value: 'vendido', label: 'Vendido', color: '#6366f1' },
  { value: 'alugado', label: 'Alugado', color: '#0ea5e9' },
  { value: 'inativo', label: 'Inativo', color: '#94a3b8' },
];

export const TASK_PRIORITIES = [
  { value: 'alta', label: 'Alta', color: '#ef4444' },
  { value: 'media', label: 'Média', color: '#f59e0b' },
  { value: 'baixa', label: 'Baixa', color: '#10b981' },
];

export const TASK_STATUSES = [
  { value: 'pendente', label: 'Pendente', color: '#64748b' },
  { value: 'em_andamento', label: 'Em andamento', color: '#f59e0b' },
  { value: 'concluida', label: 'Concluída', color: '#10b981' },
  { value: 'cancelada', label: 'Cancelada', color: '#94a3b8' },
];

export const TASK_CATEGORIES = [
  { value: 'ligacao', label: 'Ligação' },
  { value: 'reuniao', label: 'Reunião' },
  { value: 'seguimento', label: 'Seguimento' },
  { value: 'documento', label: 'Documento' },
  { value: 'visita', label: 'Visita' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'outra', label: 'Outra' },
];

export const VISIT_STATUSES = [
  { value: 'agendada', label: 'Agendada', color: '#6366f1' },
  { value: 'confirmada', label: 'Confirmada', color: '#0ea5e9' },
  { value: 'realizada', label: 'Realizada', color: '#10b981' },
  { value: 'cancelada', label: 'Cancelada', color: '#94a3b8' },
  { value: 'nao_compareceu', label: 'Não compareceu', color: '#ef4444' },
];

export const VISIT_RESULTS = [
  { value: 'proposta', label: 'Gerou proposta' },
  { value: 'interessado', label: 'Interessado' },
  { value: 'sem_interesse', label: 'Sem interesse' },
  { value: 'revender', label: 'Reagendar' },
];

export const PROPOSAL_STATUSES = [
  { value: 'rascunho', label: 'Rascunho', color: '#94a3b8' },
  { value: 'enviada', label: 'Enviada', color: '#0ea5e9' },
  { value: 'em_analise', label: 'Em análise', color: '#f59e0b' },
  { value: 'aceita', label: 'Aceita', color: '#10b981' },
  { value: 'recusada', label: 'Recusada', color: '#ef4444' },
  { value: 'retirada', label: 'Retirada', color: '#64748b' },
];

export const LEASE_STATUSES = [
  { value: 'ativa', label: 'Ativa', color: '#10b981' },
  { value: 'pendente', label: 'Pendente', color: '#f59e0b' },
  { value: 'encerrada', label: 'Encerrada', color: '#94a3b8' },
  { value: 'cancelada', label: 'Cancelada', color: '#ef4444' },
];

export const COMMISSION_STATUSES = [
  { value: 'a_receber', label: 'A receber', color: '#f59e0b' },
  { value: 'recebida', label: 'Recebida', color: '#10b981' },
  { value: 'cancelada', label: 'Cancelada', color: '#94a3b8' },
];

export const CAMPAIGN_STATUSES = [
  { value: 'rascunho', label: 'Rascunho', color: '#94a3b8' },
  { value: 'agendada', label: 'Agendada', color: '#0ea5e9' },
  { value: 'enviada', label: 'Enviada', color: '#10b981' },
  { value: 'pausada', label: 'Pausada', color: '#f59e0b' },
  { value: 'concluida', label: 'Concluída', color: '#6366f1' },
];

export const CHANNELS = [
  { value: 'email', label: 'E-mail' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'google', label: 'Google Ads' },
  { value: 'telefone', label: 'Telefone' },
  { value: 'portal', label: 'Portal' },
  { value: 'imprensa', label: 'Imprensa' },
  { value: 'outro', label: 'Outro' },
];

export const AUDIENCES = [
  { value: 'geral', label: 'Geral' },
  { value: 'compradores', label: 'Compradores' },
  { value: 'vendedores', label: 'Vendedores' },
  { value: 'locacao', label: 'Locação' },
  { value: 'investidores', label: 'Investidores' },
];

export const DOCUMENT_TYPES = [
  { value: 'contrato', label: 'Contrato' },
  { value: 'proposta', label: 'Proposta' },
  { value: 'matricula', label: 'Matrícula' },
  { value: 'comprovante', label: 'Comprovante' },
  { value: 'documento_pessoal', label: 'Documento pessoal' },
  { value: 'financiamento', label: 'Financiamento' },
  { value: 'laudo', label: 'Laudo' },
  { value: 'outro', label: 'Outro' },
];

export const AMENITIES = [
  { value: 'piscina', label: 'Piscina' },
  { value: 'academia', label: 'Academia' },
  { value: 'churrasqueira', label: 'Churrasqueira' },
  { value: 'varanda_gourmet', label: 'Varanda gourmet' },
  { value: 'varanda', label: 'Varanda' },
  { value: 'jardim', label: 'Jardim' },
  { value: 'portaria', label: 'Portaria' },
  { value: 'seguranca_24h', label: 'Segurança 24h' },
  { value: 'mobiliado', label: 'Mobiliado' },
  { value: 'mobiliado_planejado', label: 'Móveis planejados' },
  { value: 'ar_condicionado', label: 'Ar-condicionado' },
  { value: 'ar_central', label: 'Ar central' },
  { value: 'piso_elevado', label: 'Piso elevado' },
  { value: 'recepcao', label: 'Recepção' },
  { value: 'docas', label: 'Docas' },
  { value: 'patio_manobra', label: 'Pátio de manobra' },
  { value: 'p_e_direito_alto', label: 'Pé-direito alto' },
  { value: 'escritorio', label: 'Escritório' },
  { value: 'split', label: 'Split' },
  { value: 'reformado', label: 'Reformado' },
  { value: 'adega', label: 'Adega' },
  { value: 'playground', label: 'Playground' },
  { value: 'topografia_plana', label: 'Topografia plana' },
  { value: 'proximo_praia', label: 'Próximo à praia' },
  { value: 'sacada', label: 'Sacada' },
];

export const LEAD_STATUS_MAP = Object.fromEntries(LEAD_STATUSES.map((s) => [s.value, s]));
export const PROPERTY_TYPE_MAP = Object.fromEntries(PROPERTY_TYPES.map((s) => [s.value, s]));
export const PROPERTY_STATUS_MAP = Object.fromEntries(PROPERTY_STATUSES.map((s) => [s.value, s]));
export const TASK_PRIORITY_MAP = Object.fromEntries(TASK_PRIORITIES.map((s) => [s.value, s]));
export const TASK_STATUS_MAP = Object.fromEntries(TASK_STATUSES.map((s) => [s.value, s]));
export const VISIT_STATUS_MAP = Object.fromEntries(VISIT_STATUSES.map((s) => [s.value, s]));
export const PROPOSAL_STATUS_MAP = Object.fromEntries(PROPOSAL_STATUSES.map((s) => [s.value, s]));
export const LEASE_STATUS_MAP = Object.fromEntries(LEASE_STATUSES.map((s) => [s.value, s]));
export const COMMISSION_STATUS_MAP = Object.fromEntries(COMMISSION_STATUSES.map((s) => [s.value, s]));
export const CAMPAIGN_STATUS_MAP = Object.fromEntries(CAMPAIGN_STATUSES.map((s) => [s.value, s]));
export const CLIENT_TYPE_MAP = Object.fromEntries(CLIENT_TYPES.map((s) => [s.value, s]));
export const SOURCE_MAP = Object.fromEntries(SOURCES.map((s) => [s.value, s]));
export const CHANNEL_MAP = Object.fromEntries(CHANNELS.map((s) => [s.value, s]));
export const AMENITY_MAP = Object.fromEntries(AMENITIES.map((s) => [s.value, s]));

export const ROLE_MAP = {
  corretor: 'Corretor',
  gerente: 'Gerente',
  admin: 'Administrador',
};

export const ROLE_OPTIONS = [
  { value: 'admin', label: 'Administrador' },
  { value: 'gerente', label: 'Gerente' },
  { value: 'corretor', label: 'Corretor' },
];

export const ACTIVITY_KIND_MAP = {
  criado: { label: 'Criado', color: '#6366f1' },
  atualizado: { label: 'Atualizado', color: '#0ea5e9' },
  status: { label: 'Status', color: '#f97316' },
  visita: { label: 'Visita', color: '#8b5cf6' },
  proposta: { label: 'Proposta', color: '#f59e0b' },
  tarefa: { label: 'Tarefa', color: '#10b981' },
  documento: { label: 'Documento', color: '#64748b' },
  mensagem: { label: 'Mensagem', color: '#0ea5e9' },
  comentario: { label: 'Anotação', color: '#64748b' },
};
