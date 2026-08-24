import { db, initDb, now } from './db.js';

function daysFromNow(n, h = 10) {
  const d = new Date(Date.now() + n * 86400000);
  d.setHours(h, Math.floor(Math.random() * 60), 0, 0);
  return d.toISOString();
}

function isoDaysAgo(n) {
  return new Date(Date.now() - n * 86400000).toISOString();
}

function dateDaysFromNow(n) {
  return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
}

function isoDaysFromNow(n) {
  return new Date(Date.now() + n * 86400000).toISOString();
}

function isoDateDaysAgo(n) {
  return new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
}

export function seed() {
  initDb();

  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (userCount > 0) return { seeded: false };

  const ts = now();

  // ---------------- USERS (DDD 83 - Paraíba) ----------------
  const users = [
    { name: 'Rafael Andrade', email: 'rafael@imobportal.com.br', phone: '(83) 99912-3344', role: 'corretor', color: '#6366f1' },
    { name: 'Marina Duarte', email: 'marina@imobportal.com.br', phone: '(83) 98876-2211', role: 'corretor', color: '#0ea5e9' },
    { name: 'Carlos Menezes', email: 'carlos@imobportal.com.br', phone: '(83) 97765-4455', role: 'gerente', color: '#10b981' },
    { name: 'Juliana Castro', email: 'juliana@imobportal.com.br', phone: '(83) 96654-7788', role: 'corretor', color: '#f59e0b' },
  ];
  const userIds = {};
  for (const u of users) {
    const r = db.prepare(`INSERT INTO users (name, email, phone, role, color, active, created_at) VALUES (?,?,?,?,?,1,?)`)
      .run(u.name, u.email, u.phone, u.role, u.color, ts);
    userIds[u.name] = Number(r.lastInsertRowid);
  }

  // ---------------- OWNERS (Paraíba) ----------------
  const owners = [
    { name: 'Fernando Almeida', email: 'fernando.almeida@gmail.com', phone: '(83) 98123-4567', whatsapp: '(83) 98123-4567', cpf_cnpj: '321.456.788-10', address: 'Av. Epitácio Pessoa, 1200 - Manaíra, João Pessoa/PB', notes: 'Prefere contato por WhatsApp. Interessado em vender dois apartamentos no mesmo prédio.' },
    { name: 'Patrícia Nogueira', email: 'patricia.nogueira@hotmail.com', phone: '(83) 99876-5432', whatsapp: '(83) 99876-5432', cpf_cnpj: '289.675.431-22', address: 'Av. Oceano Atlântico, 450 - Intermares, Cabedelo/PB', notes: 'Imóvel financiado, pede agilidade na documentação.' },
    { name: 'Espólio - Família Sampaio', email: 'contato@samparinvest.com.br', phone: '(83) 98765-1234', whatsapp: '(83) 98765-1234', cpf_cnpj: '45.823.911/0001-70', address: 'Rua Getúlio Vargas, 2100 - Centro, Santa Rita/PB', notes: 'Inventário em andamento, responsável é o Dr. Sampaio (advogado).' },
    { name: 'Roberta Lima', email: 'roberta.lima@outlook.com', phone: '(83) 97654-3210', whatsapp: '(83) 97654-3210', cpf_cnpj: '567.891.234-33', address: 'Rua Bancário Sérgio Guerra, 88 - Bancários, João Pessoa/PB', notes: 'Flexível para negociação, aceita permuta.' },
    { name: 'Empresa Horizonte Ltda', email: 'financeiro@horizonteimob.com.br', phone: '(83) 4002-8922', whatsapp: '(83) 97711-2233', cpf_cnpj: '28.456.789/0001-12', address: 'Av. Dom Pedro II, 550 - Centro, João Pessoa/PB', notes: 'Portfólio comercial. Contato: Sr. Otávio.' },
    { name: 'Gustavo Peixoto', email: 'gpeixoto@gmail.com', phone: '(83) 98888-7777', whatsapp: '(83) 98888-7777', cpf_cnpj: '712.345.678-99', address: 'Av. da Integração, 310 - Camboinha, Cabedelo/PB', notes: '' },
  ];
  const ownerIds = {};
  for (const o of owners) {
    const r = db.prepare(`INSERT INTO owners (name, email, phone, whatsapp, cpf_cnpj, address, notes, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)`)
      .run(o.name, o.email, o.phone, o.whatsapp, o.cpf_cnpj, o.address, o.notes, ts, ts);
    ownerIds[o.name] = Number(r.lastInsertRowid);
  }

  // ---------------- PROPERTIES (João Pessoa, Cabedelo e Santa Rita) ----------------
  const properties = [
    {
      type: 'apartamento', purpose: 'venda_locacao', title: 'Cobertura Duplex com Vista para o Mar em Manaíra', description: 'Cobertura duplex de 220m² com 3 suítes, living amplo com pé-direito duplo, varanda gourmet com churrasqueira e vista para o mar de Manaíra. 3 vagas de garagem.',
      address: 'Av. Epitácio Pessoa, 1010', neighborhood: 'Manaíra', city: 'João Pessoa', state: 'PB', zip: '58038-972',
      price_sale: 3400000, price_rent: 14500, area: 220, bedrooms: 3, bathrooms: 4, parking_spots: 3, condo_fee: 3200, iptu: 1400,
      status: 'disponivel', featured: 1, owner_id: ownerIds['Fernando Almeida'], agent_id: userIds['Rafael Andrade'],
      amenities: ['varanda_gourmet', 'churrasqueira', 'piscina', 'academia', 'seguranca_24h', 'portaria']
    },
    {
      type: 'apartamento', purpose: 'venda', title: 'Apartamento de Alto Padrão no Tambaú', description: 'Apartamento 3 dormitórios (1 suíte) com 140m², área de serviço, lavabo e 2 vagas. Próximo à praia, comércio e lazer completo.',
      address: 'Av. Rui Barbosa, 210', neighborhood: 'Tambaú', city: 'João Pessoa', state: 'PB', zip: '58039-300',
      price_sale: 1890000, price_rent: null, area: 140, bedrooms: 3, bathrooms: 3, parking_spots: 2, condo_fee: 1800, iptu: 900,
      status: 'disponivel', featured: 1, owner_id: ownerIds['Fernando Almeida'], agent_id: userIds['Marina Duarte'],
      amenities: ['varanda_gourmet', 'academia', 'seguranca_24h', 'portaria', 'piscina']
    },
    {
      type: 'casa', purpose: 'venda', title: 'Casa em Condomínio Fechado com Piscina no Bessa', description: 'Casa térrea de 4 dormitórios (1 suíte), piscina, jardim amplo e churrasqueira em condomínio com segurança 24h, quadra e playground. Terreno de 450m².',
      address: 'Rua dos Ipês, 78', neighborhood: 'Bessa', city: 'João Pessoa', state: 'PB', zip: '58035-310',
      price_sale: 2400000, price_rent: null, area: 310, bedrooms: 4, bathrooms: 4, parking_spots: 4, condo_fee: 0, iptu: 1800,
      status: 'disponivel', featured: 1, owner_id: ownerIds['Patrícia Nogueira'], agent_id: userIds['Rafael Andrade'],
      amenities: ['piscina', 'churrasqueira', 'jardim', 'seguranca_24h', 'quadra']
    },
    {
      type: 'apartamento', purpose: 'locacao', title: 'Apartamento Mobiliado em Intermares', description: 'Apartamento 2 quartos (1 suíte) mobiliado, 65m², a 2 quadras da praia de Intermares. Ideal para temporada ou moradia. Salas integradas, ar-condicionado e 1 vaga.',
      address: 'Av. Oceano Atlântico, 450', neighborhood: 'Intermares', city: 'Cabedelo', state: 'PB', zip: '58103-300',
      price_sale: 980000, price_rent: 4200, area: 65, bedrooms: 2, bathrooms: 2, parking_spots: 1, condo_fee: 850, iptu: 420,
      status: 'alugado', featured: 0, owner_id: ownerIds['Patrícia Nogueira'], agent_id: userIds['Marina Duarte'],
      amenities: ['mobiliado', 'portaria', 'seguranca_24h', 'ar_condicionado']
    },
    {
      type: 'comercial', purpose: 'locacao', title: 'Sala Comercial no Centro de João Pessoa', description: 'Sala comercial de 80m² em torre corporativa, com recepção, copa e 2 vagas na garagem. Piso elevado, forro com iluminação de LED e ar central.',
      address: 'Av. Dom Pedro II, 550', neighborhood: 'Centro', city: 'João Pessoa', state: 'PB', zip: '58013-900',
      price_sale: null, price_rent: 7800, area: 80, bedrooms: 0, bathrooms: 2, parking_spots: 2, condo_fee: 2100, iptu: 1100,
      status: 'disponivel', featured: 1, owner_id: ownerIds['Empresa Horizonte Ltda'], agent_id: userIds['Carlos Menezes'],
      amenities: ['ar_central', 'piso_elevado', 'recepcao', 'seguranca_24h']
    },
    {
      type: 'apartamento', purpose: 'venda', title: 'Studio Novo no Bairro dos Bancários', description: 'Studio de 32m² próximo à UFPB, recém-entregue, com varanda, lazer completo na cobertura e 1 vaga. Ótimo para investimento com retorno de locação.',
      address: 'Rua Bancário Sérgio Guerra, 2100', neighborhood: 'Bancários', city: 'João Pessoa', state: 'PB', zip: '58051-900',
      price_sale: 480000, price_rent: 2400, area: 32, bedrooms: 1, bathrooms: 1, parking_spots: 1, condo_fee: 520, iptu: 210,
      status: 'reservado', featured: 0, owner_id: ownerIds['Espólio - Família Sampaio'], agent_id: userIds['Juliana Castro'],
      amenities: ['piscina', 'academia', 'playground', 'varanda']
    },
    {
      type: 'casa', purpose: 'venda', title: 'Casa com Quintal no Bairro São José', description: 'Casa 3 dormitórios em rua tranquila, quintal com árvores frutíferas, edícula e 2 vagas cobertas. Projeto de reforma já aprovado na prefeitura.',
      address: 'Rua Antônio Santos Coelho, 88', neighborhood: 'São José', city: 'João Pessoa', state: 'PB', zip: '58038-310',
      price_sale: 1150000, price_rent: null, area: 180, bedrooms: 3, bathrooms: 2, parking_spots: 2, condo_fee: 0, iptu: 950,
      status: 'disponivel', featured: 0, owner_id: ownerIds['Roberta Lima'], agent_id: userIds['Rafael Andrade'],
      amenities: ['jardim', 'churrasqueira', 'edícula']
    },
    {
      type: 'terreno', purpose: 'venda', title: 'Terreno 500m² em Cabedelo', description: 'Terreno plano de 500m² a 500m do mar, com escritura registrada e topografia nivelada. Excelente para casa de veraneio ou investimento.',
      address: 'Rua Projetada, 310', neighborhood: 'Ponta de Campina', city: 'Cabedelo', state: 'PB', zip: '58103-900',
      price_sale: 750000, price_rent: null, area: 500, bedrooms: 0, bathrooms: 0, parking_spots: 0, condo_fee: 0, iptu: 380,
      status: 'disponivel', featured: 0, owner_id: ownerIds['Gustavo Peixoto'], agent_id: userIds['Juliana Castro'],
      amenities: ['topografia_plana', 'proximo_praia']
    },
    {
      type: 'apartamento', purpose: 'venda', title: 'Kitnet Reformada no Varadouro', description: 'Kitnet 25m² totalmente reformada, com cozinha integrada, split e móveis planejados. Pronta para morar e alugar. Condomínio organizado.',
      address: 'Rua Vigário Tenório, 450', neighborhood: 'Varadouro', city: 'João Pessoa', state: 'PB', zip: '58010-000',
      price_sale: 320000, price_rent: 1800, area: 25, bedrooms: 1, bathrooms: 1, parking_spots: 0, condo_fee: 380, iptu: 180,
      status: 'vendido', featured: 0, owner_id: ownerIds['Roberta Lima'], agent_id: userIds['Marina Duarte'],
      amenities: ['mobiliado', 'split', 'reformado']
    },
    {
      type: 'comercial', purpose: 'venda_locacao', title: 'Galpão Logístico 1200m²', description: 'Galpão de 1200m² com pé-direito de 9m, docas, pátio de manobra e escritório no mezanino. Localizado no polo industrial de Santa Rita.',
      address: 'BR-230, Km 25', neighborhood: 'Distrito Industrial', city: 'Santa Rita', state: 'PB', zip: '58300-000',
      price_sale: 6900000, price_rent: 48000, area: 1200, bedrooms: 0, bathrooms: 4, parking_spots: 20, condo_fee: 0, iptu: 5200,
      status: 'disponivel', featured: 1, owner_id: ownerIds['Empresa Horizonte Ltda'], agent_id: userIds['Carlos Menezes'],
      amenities: ['docas', 'patio_manobra', 'p_e_direito_alto', 'escritorio']
    },
    {
      type: 'apartamento', purpose: 'venda_locacao', title: 'Apartamento 3 Quartos no Miramar', description: 'Ótimo apartamento de 118m² com 3 dormitórios (2 suítes), sacada com vista livre, cozinha planejada e 2 vagas. Próximo à praia do Cabo Branco.',
      address: 'Rua Rodrigues de Aquino, 1100', neighborhood: 'Miramar', city: 'João Pessoa', state: 'PB', zip: '58032-010',
      price_sale: 1650000, price_rent: 7800, area: 118, bedrooms: 3, bathrooms: 3, parking_spots: 2, condo_fee: 1500, iptu: 780,
      status: 'disponivel', featured: 1, owner_id: ownerIds['Fernando Almeida'], agent_id: userIds['Rafael Andrade'],
      amenities: ['sacada', 'portaria', 'academia', 'piscina']
    },
    {
      type: 'casa', purpose: 'venda', title: 'Sobrado em Condomínio no Cabedelo', description: 'Sobrado de 260m² com 4 quartos (1 suíte), quintal privativo, adega e escritório. Condomínio com portaria 24h, piscina e salão de festas.',
      address: 'Rua Poço Fundo, 305', neighborhood: 'Formosa', city: 'Cabedelo', state: 'PB', zip: '58102-300',
      price_sale: 2750000, price_rent: null, area: 260, bedrooms: 4, bathrooms: 4, parking_spots: 3, condo_fee: 1100, iptu: 1650,
      status: 'disponivel', featured: 0, owner_id: ownerIds['Patrícia Nogueira'], agent_id: userIds['Marina Duarte'],
      amenities: ['piscina', 'portaria', 'adega', 'escritorio']
    },
  ];
  const propIds = [];
  for (const p of properties) {
    const r = db.prepare(`INSERT INTO properties
      (type, purpose, title, description, address, neighborhood, city, state, zip, price_sale, price_rent, area, bedrooms, bathrooms, parking_spots, condo_fee, iptu, status, featured, images, amenities, owner_id, agent_id, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(p.type, p.purpose, p.title, p.description, p.address, p.neighborhood, p.city, p.state, p.zip,
        p.price_sale, p.price_rent, p.area, p.bedrooms, p.bathrooms, p.parking_spots, p.condo_fee, p.iptu,
        p.status, p.featured, '[]', JSON.stringify(p.amenities), p.owner_id, p.agent_id, ts, ts);
    propIds.push(Number(r.lastInsertRowid));
  }

  // ---------------- CLIENTS (leads) ----------------
  const clients = [
    { name: 'André Martins', email: 'andre.martins@gmail.com', phone: '(83) 99123-8877', whatsapp: '(83) 99123-8877', company: '', status: 'ganho', source: 'portal', type: 'comprador', score: 92, budget_min: 1500000, budget_max: 2200000, interest_type: 'apartamento', region: 'Miramar, Tambaú', notes: 'Financiamento pré-aprovado pela Caixa. Busca apartamento 3 dorms com varanda.', assigned_to: userIds['Marina Duarte'], last_contact_at: daysFromNow(-2), created_at: isoDaysAgo(32) },
    { name: 'Beatriz Fonseca', email: 'bia.fonseca@hotmail.com', phone: '(83) 98877-1234', whatsapp: '(83) 98877-1234', company: 'Fonseca & Cia', status: 'negociacao', source: 'indicacao', type: 'comprador', score: 85, budget_min: 2500000, budget_max: 4000000, interest_type: 'cobertura', region: 'Manaíra, Tambaú', notes: 'Indicada pelo cliente Sr. Almeida. Muito interessada na cobertura duplex.', assigned_to: userIds['Rafael Andrade'], last_contact_at: daysFromNow(-1), created_at: isoDaysAgo(21) },
    { name: 'Carlos Eduardo Ramos', email: 'ce.ramos@empresa.com.br', phone: '(83) 97666-9080', whatsapp: '', company: 'Ramos Distribuidora', status: 'proposta', source: 'site', type: 'comprador', score: 78, budget_min: 5000000, budget_max: 8000000, interest_type: 'galpao', region: 'Santa Rita, Distrito Industrial', notes: 'Precisa de galpão com docas para expansão da distribuidora. Avaliando duas opções.', assigned_to: userIds['Carlos Menezes'], last_contact_at: daysFromNow(-3), created_at: isoDaysAgo(18) },
    { name: 'Daniela Rocha', email: 'dani.rocha@gmail.com', phone: '(83) 98222-3344', whatsapp: '(83) 98222-3344', company: '', status: 'contatado', source: 'instagram', type: 'locatario', score: 60, budget_min: 3500, budget_max: 5000, interest_type: 'apartamento', region: 'Intermares, Camboinha', notes: 'Viu post do apartamento mobiliado. Busca imóvel para 1 ano com possibilidade de renovação.', assigned_to: userIds['Marina Duarte'], last_contact_at: daysFromNow(-1), created_at: isoDaysAgo(8) },
    { name: 'Eduardo Silveira', email: 'edu.silveira@outlook.com', phone: '(83) 96555-2211', whatsapp: '(83) 96555-2211', company: 'Silveira Engenharia', status: 'novo', source: 'google', type: 'investidor', score: 55, budget_min: 400000, budget_max: 700000, interest_type: 'studio', region: 'Centro, Varadouro', notes: 'Investidor iniciante buscando studios com bom retorno de locação.', assigned_to: userIds['Juliana Castro'], last_contact_at: null, created_at: isoDaysAgo(1) },
    { name: 'Fernanda Lopes', email: 'fer.lopes@gmail.com', phone: '(83) 98777-6655', whatsapp: '(83) 98777-6655', company: '', status: 'qualificado', source: 'facebook', type: 'vendedor', score: 70, budget_min: 0, budget_max: 0, interest_type: 'casa', region: 'Cabedelo, Camboinha', notes: 'Deseja vender terreno herdado e adquirir casa em condomínio.', assigned_to: userIds['Juliana Castro'], last_contact_at: daysFromNow(-2), created_at: isoDaysAgo(12) },
    { name: 'Gustavo Henrique Alves', email: 'gh.alves@gmail.com', phone: '(83) 99111-2233', whatsapp: '(83) 99111-2233', company: '', status: 'proposta', source: 'portal', type: 'comprador', score: 80, budget_min: 900000, budget_max: 1300000, interest_type: 'casa', region: 'São José, Centro', notes: 'Analisou a casa no São José, aguarda contraproposta do proprietário.', assigned_to: userIds['Rafael Andrade'], last_contact_at: daysFromNow(-4), created_at: isoDaysAgo(15) },
    { name: 'Helena Duarte', email: 'helena.duarte@gmail.com', phone: '(83) 91122-9988', whatsapp: '(83) 91122-9988', company: '', status: 'novo', source: 'site', type: 'locatario', score: 45, budget_min: 1500, budget_max: 2500, interest_type: 'apartamento', region: 'Varadouro, Centro', notes: '', assigned_to: userIds['Rafael Andrade'], last_contact_at: null, created_at: isoDaysAgo(3) },
    { name: 'Igor Santana', email: 'igor.santana@empresa.com.br', phone: '(83) 98999-1122', whatsapp: '', company: 'Santana Consultoria', status: 'qualificado', source: 'indicacao', type: 'comprador', score: 74, budget_min: 400000, budget_max: 550000, interest_type: 'studio', region: 'Bancários, Jardim Cidade Universitária', notes: 'Indicação do Dr. Sampaio. Interesse no studio dos Bancários.', assigned_to: userIds['Juliana Castro'], last_contact_at: daysFromNow(-5), created_at: isoDaysAgo(14) },
    { name: 'Joana Ribeiro', email: 'joana.ribeiro@gmail.com', phone: '(83) 90000-1234', whatsapp: '(83) 90000-1234', company: '', status: 'perdido', source: 'portal', type: 'comprador', score: 30, budget_min: 1000000, budget_max: 1400000, interest_type: 'apartamento', region: 'Miramar, Tambiá', notes: 'Fechou negócio com outra imobiliária.', assigned_to: userIds['Marina Duarte'], last_contact_at: daysFromNow(-9), created_at: isoDaysAgo(40) },
    { name: 'Kleber Moura', email: 'kleber.moura@gmail.com', phone: '(83) 93333-2211', whatsapp: '(83) 93333-2211', company: '', status: 'negociacao', source: 'google', type: 'comprador', score: 88, budget_min: 3000000, budget_max: 5000000, interest_type: 'casa', region: 'Bessa, João Pessoa', notes: 'Negociando valores da casa no Bessa. Proposta de 2.250.000 enviada.', assigned_to: userIds['Rafael Andrade'], last_contact_at: daysFromNow(-1), created_at: isoDaysAgo(25) },
    { name: 'Luana Prado', email: 'luana.prado@hotmail.com', phone: '(83) 94444-8877', whatsapp: '(83) 94444-8877', company: '', status: 'ganho', source: 'campanha', type: 'comprador', score: 95, budget_min: 0, budget_max: 0, interest_type: 'apartamento', region: 'Varadouro, João Pessoa', notes: 'Compradora da kitnet do Varadouro. Negócio fechado e documentação em andamento.', assigned_to: userIds['Marina Duarte'], last_contact_at: daysFromNow(-6), created_at: isoDaysAgo(50) },
    { name: 'Marcos Vinicius', email: 'mv.souza@gmail.com', phone: '(83) 95555-6677', whatsapp: '(83) 95555-6677', company: '', status: 'contatado', source: 'site', type: 'vendedor', score: 62, budget_min: 0, budget_max: 0, interest_type: 'casa', region: 'Cabedelo, Formosa', notes: 'Deseja vender o sobrado em Cabedelo. Avaliação marcada.', assigned_to: userIds['Marina Duarte'], last_contact_at: daysFromNow(-1), created_at: isoDaysAgo(10) },
    { name: 'Natália Campos', email: 'nati.campos@gmail.com', phone: '(83) 96666-5566', whatsapp: '(83) 96666-5566', company: 'Campos Arquitetura', status: 'novo', source: 'indicacao', type: 'locatario', score: 40, budget_min: 6500, budget_max: 9000, interest_type: 'comercial', region: 'Centro, João Pessoa', notes: 'Precisa de sala comercial para escritório de arquitetura (80-120m²).', assigned_to: userIds['Carlos Menezes'], last_contact_at: null, created_at: isoDaysAgo(2) },
    { name: 'Otávio Prata', email: 'otavio.prata@horizonteimob.com.br', phone: '(83) 97711-2233', whatsapp: '(83) 97711-2233', company: 'Horizonte Imob', status: 'proposta', source: 'indicacao', type: 'comprador', score: 82, budget_min: 0, budget_max: 0, interest_type: 'comercial', region: 'João Pessoa', notes: 'Analisando proposta de aquisição de parte do portfólio comercial.', assigned_to: userIds['Carlos Menezes'], last_contact_at: daysFromNow(-2), created_at: isoDaysAgo(20) },
    { name: 'Paula Barbosa', email: 'paula.barbosa@gmail.com', phone: '(83) 92222-7788', whatsapp: '(83) 92222-7788', company: '', status: 'qualificado', source: 'instagram', type: 'comprador', score: 68, budget_min: 1600000, budget_max: 2000000, interest_type: 'apartamento', region: 'Miramar, Tambaú', notes: 'Gostou do apto do Miramar, agendando segunda visita.', assigned_to: userIds['Rafael Andrade'], last_contact_at: daysFromNow(-1), created_at: isoDaysAgo(9) },
  ];
  const clientIds = [];
  for (const c of clients) {
    const r = db.prepare(`INSERT INTO clients
      (name, email, phone, whatsapp, company, status, source, type, score, budget_min, budget_max, interest_type, region, notes, assigned_to, last_contact_at, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(c.name, c.email, c.phone, c.whatsapp, c.company, c.status, c.source, c.type, c.score,
        c.budget_min, c.budget_max, c.interest_type, c.region, c.notes, c.assigned_to, c.last_contact_at, c.created_at, c.created_at);
    clientIds.push(Number(r.lastInsertRowid));
  }
  const clientId = clientIds;
  const cid = (i) => clientId[i];

  // ---------------- TASKS ----------------
  const tasks = [
    { title: 'Ligar para Beatriz Fonseca sobre contraproposta', description: 'Retornar a contraproposta da cobertura de Manaíra (2.900.000).', due_date: dateDaysFromNow(1), due_time: '10:00', priority: 'alta', status: 'pendente', category: 'ligacao', client_id: cid(1), property_id: propIds[0], assigned_to: userIds['Rafael Andrade'], created_at: isoDaysAgo(1) },
    { title: 'Enviar matrícula e documentação ao financeiro', description: 'Encaminhar matrícula do apto 3 dorms do Miramar ao banco.', due_date: dateDaysFromNow(2), due_time: '14:30', priority: 'alta', status: 'pendente', category: 'documento', client_id: cid(0), property_id: propIds[10], assigned_to: userIds['Marina Duarte'], created_at: isoDaysAgo(1) },
    { title: 'Agendar vistoria do galpão logístico', description: 'Confirmar com o Sr. Otávio o horário da vistoria técnica.', due_date: dateDaysFromNow(3), due_time: '09:00', priority: 'media', status: 'pendente', category: 'visita', client_id: cid(2), property_id: propIds[9], assigned_to: userIds['Carlos Menezes'], created_at: isoDaysAgo(1) },
    { title: 'Follow-up lead Instagram (Daniela Rocha)', description: 'Enviar mensagem com fotos reais e valor do apartamento de Intermares.', due_date: dateDaysFromNow(0), due_time: '16:00', priority: 'media', status: 'em_andamento', category: 'seguimento', client_id: cid(3), property_id: propIds[3], assigned_to: userIds['Marina Duarte'], created_at: isoDaysAgo(0) },
    { title: 'Reunir documentos do inventário (Família Sampaio)', description: 'Solicitar certidão de casamento e inventário ao advogado.', due_date: dateDaysFromNow(5), due_time: '11:00', priority: 'media', status: 'pendente', category: 'documento', client_id: null, property_id: propIds[5], assigned_to: userIds['Juliana Castro'], created_at: isoDaysAgo(2) },
    { title: 'Prospectar novos leads via campanha Google', description: 'Analisar relatório da campanha e separar leads para contato.', due_date: dateDaysFromNow(4), due_time: '15:00', priority: 'baixa', status: 'pendente', category: 'outra', client_id: null, property_id: null, assigned_to: userIds['Rafael Andrade'], created_at: isoDaysAgo(1) },
    { title: 'Enviar contrato de locação para assinatura', description: 'Contrato do apartamento de Intermares para a locatária Daniela.', due_date: dateDaysFromNow(1), due_time: '17:00', priority: 'alta', status: 'em_andamento', category: 'documento', client_id: cid(3), property_id: propIds[3], assigned_to: userIds['Marina Duarte'], created_at: isoDaysAgo(0) },
    { title: 'Retorno de avaliação do sobrado em Cabedelo', description: 'Apresentar laudo de avaliação ao Sr. Marcos Vinicius.', due_date: dateDaysFromNow(2), due_time: '10:30', priority: 'media', status: 'pendente', category: 'reuniao', client_id: cid(12), property_id: propIds[11], assigned_to: userIds['Marina Duarte'], created_at: isoDaysAgo(0) },
    { title: 'Negociar comissão do contrato de locação comercial', description: 'Fechar percentual de intermediação com o locatário.', due_date: dateDaysFromNow(6), due_time: '14:00', priority: 'media', status: 'pendente', category: 'reuniao', client_id: cid(13), property_id: propIds[4], assigned_to: userIds['Carlos Menezes'], created_at: isoDaysAgo(1) },
    { title: 'Renovar anúncio dos imóveis destaque', description: 'Atualizar fotos e descrições dos imóveis em destaque nos portais.', due_date: dateDaysFromNow(7), due_time: '09:30', priority: 'baixa', status: 'pendente', category: 'marketing', client_id: null, property_id: null, assigned_to: userIds['Juliana Castro'], created_at: isoDaysAgo(2) },
    { title: 'Concluir proposta de compra do terreno', description: 'Finalizar minuta da proposta para o terreno em Cabedelo.', due_date: dateDaysFromNow(0), due_time: '18:00', priority: 'alta', status: 'concluida', category: 'documento', client_id: cid(6), property_id: propIds[7], assigned_to: userIds['Rafael Andrade'], completed_at: isoDaysAgo(0), created_at: isoDaysAgo(2) },
    { title: 'Verificar pendências do financiamento', description: 'Acompanhar status do financiamento do André Martins.', due_date: dateDaysFromNow(-1), due_time: '11:30', priority: 'alta', status: 'concluida', category: 'seguimento', client_id: cid(0), property_id: propIds[10], assigned_to: userIds['Marina Duarte'], completed_at: isoDaysAgo(1), created_at: isoDaysAgo(4) },
  ];
  for (const t of tasks) {
    db.prepare(`INSERT INTO tasks (title, description, due_date, due_time, priority, status, category, client_id, property_id, assigned_to, created_at, completed_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(t.title, t.description, t.due_date, t.due_time, t.priority, t.status, t.category, t.client_id, t.property_id, t.assigned_to, t.created_at, t.completed_at ?? null);
  }

  // ---------------- VISITS ----------------
  const visits = [
    { client_id: cid(1), property_id: propIds[0], scheduled_at: daysFromNow(1, 15), duration_min: 45, type: 'presencial', status: 'confirmada', feedback: null, result: null, notes: 'Cliente leva cônjuge. Portaria avisada.', created_at: isoDaysAgo(2) },
    { client_id: cid(3), property_id: propIds[3], scheduled_at: daysFromNow(2, 14), duration_min: 30, type: 'virtual', status: 'agendada', feedback: null, result: null, notes: 'Visita por videochamada com tour virtual.', created_at: isoDaysAgo(1) },
    { client_id: cid(15), property_id: propIds[10], scheduled_at: daysFromNow(3, 11), duration_min: 40, type: 'presencial', status: 'agendada', feedback: null, result: null, notes: 'Segunda visita, cliente trará arquiteta.', created_at: isoDaysAgo(1) },
    { client_id: cid(2), property_id: propIds[9], scheduled_at: daysFromNow(4, 9), duration_min: 60, type: 'presencial', status: 'agendada', feedback: null, result: null, notes: 'Vistoria técnica com engenheiro.', created_at: isoDaysAgo(2) },
    { client_id: cid(10), property_id: propIds[2], scheduled_at: isoDaysAgo(1), duration_min: 40, type: 'presencial', status: 'realizada', feedback: 'Gostou muito, quer negociar valores.', result: 'proposta', notes: '', created_at: isoDaysAgo(3) },
    { client_id: cid(0), property_id: propIds[10], scheduled_at: isoDaysAgo(4), duration_min: 40, type: 'presencial', status: 'realizada', feedback: 'Aprovado, decidido a comprar.', result: 'proposta', notes: '', created_at: isoDaysAgo(6) },
    { client_id: cid(12), property_id: propIds[11], scheduled_at: isoDaysAgo(2), duration_min: 30, type: 'presencial', status: 'nao_compareceu', feedback: '', result: null, notes: 'Cliente cancelou em cima da hora.', created_at: isoDaysAgo(4) },
    { client_id: cid(6), property_id: propIds[7], scheduled_at: daysFromNow(5, 10), duration_min: 30, type: 'virtual', status: 'agendada', feedback: null, result: null, notes: 'Tour por drone do terreno.', created_at: isoDaysAgo(1) },
  ];
  for (const v of visits) {
    db.prepare(`INSERT INTO visits (client_id, property_id, scheduled_at, duration_min, type, status, feedback, result, notes, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .run(v.client_id, v.property_id, v.scheduled_at, v.duration_min, v.type, v.status, v.feedback, v.result, v.notes, v.created_at);
  }

  // ---------------- PROPOSALS ----------------
  const proposals = [
    { client_id: cid(0), property_id: propIds[10], kind: 'compra', amount: 1650000, monthly_rent: null, term_months: null, status: 'aceita', counter_amount: null, valid_until: dateDaysFromNow(-2), sent_at: isoDaysFromNow(-6), notes: 'Proposta aceita, em processo de financiamento.', created_at: isoDaysAgo(7), updated_at: isoDaysAgo(5) },
    { client_id: cid(1), property_id: propIds[0], kind: 'compra', amount: 2900000, monthly_rent: null, term_months: null, status: 'em_analise', counter_amount: 2950000, valid_until: dateDaysFromNow(4), sent_at: isoDaysFromNow(-1), notes: 'Aguardando resposta do proprietário sobre contraproposta.', created_at: isoDaysAgo(1), updated_at: isoDaysAgo(1) },
    { client_id: cid(2), property_id: propIds[9], kind: 'compra', amount: 6600000, monthly_rent: null, term_months: null, status: 'enviada', counter_amount: null, valid_until: dateDaysFromNow(6), sent_at: isoDaysFromNow(-2), notes: 'Proposta com pagamento 30% à vista.', created_at: isoDaysAgo(2), updated_at: isoDaysAgo(2) },
    { client_id: cid(6), property_id: propIds[7], kind: 'compra', amount: 700000, monthly_rent: null, term_months: null, status: 'recusada', counter_amount: 750000, valid_until: dateDaysFromNow(-1), sent_at: isoDaysFromNow(-8), notes: 'Proprietário recusou, aguardando novo movimento do cliente.', created_at: isoDaysAgo(9), updated_at: isoDaysAgo(7) },
    { client_id: cid(10), property_id: propIds[2], kind: 'compra', amount: 2250000, monthly_rent: null, term_months: null, status: 'em_analise', counter_amount: null, valid_until: dateDaysFromNow(3), sent_at: isoDaysFromNow(-1), notes: 'Proposta enviada com financiamento de 80%.', created_at: isoDaysAgo(1), updated_at: isoDaysAgo(1) },
    { client_id: cid(3), property_id: propIds[3], kind: 'locacao', amount: 0, monthly_rent: 4200, term_months: 12, status: 'aceita', counter_amount: null, valid_until: dateDaysFromNow(-3), sent_at: isoDaysFromNow(-4), notes: 'Locação de 12 meses, fiador bancário.', created_at: isoDaysAgo(5), updated_at: isoDaysAgo(3) },
    { client_id: cid(8), property_id: propIds[5], kind: 'compra', amount: 455000, monthly_rent: null, term_months: null, status: 'enviada', counter_amount: null, valid_until: dateDaysFromNow(5), sent_at: isoDaysFromNow(-1), notes: '', created_at: isoDaysAgo(1), updated_at: isoDaysAgo(1) },
    { client_id: cid(14), property_id: propIds[4], kind: 'locacao', amount: 0, monthly_rent: 7500, term_months: 36, status: 'rascunho', counter_amount: null, valid_until: dateDaysFromNow(9), sent_at: null, notes: 'Minuta de contrato trienal para o escritório de arquitetura.', created_at: isoDaysAgo(1), updated_at: isoDaysAgo(1) },
    { client_id: cid(11), property_id: propIds[8], kind: 'compra', amount: 320000, monthly_rent: null, term_months: null, status: 'aceita', counter_amount: null, valid_until: dateDaysFromNow(-10), sent_at: isoDaysFromNow(-12), notes: 'Negócio fechado, escritura em andamento.', created_at: isoDaysAgo(13), updated_at: isoDaysAgo(10) },
  ];
  for (const p of proposals) {
    db.prepare(`INSERT INTO proposals (client_id, property_id, kind, amount, monthly_rent, term_months, status, counter_amount, valid_until, sent_at, notes, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(p.client_id, p.property_id, p.kind, p.amount, p.monthly_rent, p.term_months, p.status, p.counter_amount, p.valid_until, p.sent_at, p.notes, p.created_at, p.updated_at);
  }

  // ---------------- LEASES ----------------
  const leases = [
    { property_id: propIds[3], client_id: cid(3), start_date: dateDaysFromNow(-5), end_date: dateDaysFromNow(360), monthly_rent: 4200, condo_included: 0, security_deposit: 12600, payment_day: 10, status: 'ativa', auto_renew: 1, notes: 'Fiador: José Rocha. Seguro fiança contratado.', created_at: isoDaysAgo(5), updated_at: isoDaysAgo(3) },
    { property_id: propIds[4], client_id: cid(13), start_date: dateDaysFromNow(-30), end_date: dateDaysFromNow(1095), monthly_rent: 7800, condo_included: 0, security_deposit: 23400, payment_day: 5, status: 'ativa', auto_renew: 0, notes: 'Contrato trienal com reajuste anual por IPCA.', created_at: isoDaysAgo(30), updated_at: isoDaysAgo(28) },
    { property_id: propIds[6], client_id: cid(7), start_date: dateDaysFromNow(-120), end_date: dateDaysFromNow(245), monthly_rent: 2400, condo_included: 1, security_deposit: 4800, payment_day: 15, status: 'ativa', auto_renew: 0, notes: '', created_at: isoDaysAgo(120), updated_at: isoDaysAgo(120) },
    { property_id: propIds[5], client_id: cid(8), start_date: dateDaysFromNow(15), end_date: null, monthly_rent: 2400, condo_included: 1, security_deposit: 4800, payment_day: 10, status: 'pendente', auto_renew: 0, notes: 'Aguardando assinatura e garantias.', created_at: isoDaysAgo(1), updated_at: isoDaysAgo(1) },
    { property_id: propIds[8], client_id: cid(11), start_date: dateDaysFromNow(-240), end_date: dateDaysFromNow(-30), monthly_rent: 1800, condo_included: 0, security_deposit: 3600, payment_day: 10, status: 'encerrada', auto_renew: 0, notes: 'Encerrado após venda do imóvel.', created_at: isoDaysAgo(240), updated_at: isoDaysAgo(30) },
  ];
  for (const l of leases) {
    db.prepare(`INSERT INTO leases (property_id, client_id, start_date, end_date, monthly_rent, condo_included, security_deposit, payment_day, status, auto_renew, notes, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(l.property_id, l.client_id, l.start_date, l.end_date, l.monthly_rent, l.condo_included, l.security_deposit, l.payment_day, l.status, l.auto_renew, l.notes, l.created_at, l.updated_at);
  }

  // ---------------- COMMISSIONS ----------------
  const commissions = [
    { deal_type: 'venda', client_id: cid(0), property_id: propIds[10], user_id: userIds['Marina Duarte'], amount: 82500, rate: 5, status: 'a_receber', scheduled_payment_date: dateDaysFromNow(45), paid_at: null, notes: 'Venda do apto do Miramar.', created_at: isoDaysAgo(5) },
    { deal_type: 'venda', client_id: cid(11), property_id: propIds[8], user_id: userIds['Marina Duarte'], amount: 16000, rate: 5, status: 'recebida', scheduled_payment_date: dateDaysFromNow(-8), paid_at: isoDaysAgo(8), notes: 'Kitnet do Varadouro.', created_at: isoDaysAgo(12) },
    { deal_type: 'locacao', client_id: cid(3), property_id: propIds[3], user_id: userIds['Marina Duarte'], amount: 4200, rate: 100, status: 'recebida', scheduled_payment_date: dateDaysFromNow(-3), paid_at: isoDaysAgo(3), notes: '1 mês de aluguel - Intermares.', created_at: isoDaysAgo(5) },
    { deal_type: 'venda', client_id: cid(10), property_id: propIds[2], user_id: userIds['Rafael Andrade'], amount: 112500, rate: 5, status: 'a_receber', scheduled_payment_date: dateDaysFromNow(30), paid_at: null, notes: 'Casa do Bessa (em negociação).', created_at: isoDaysAgo(1) },
    { deal_type: 'locacao', client_id: cid(13), property_id: propIds[4], user_id: userIds['Carlos Menezes'], amount: 7800, rate: 100, status: 'a_receber', scheduled_payment_date: dateDaysFromNow(20), paid_at: null, notes: 'Sala comercial do Centro.', created_at: isoDaysAgo(28) },
    { deal_type: 'locacao', client_id: cid(7), property_id: propIds[6], user_id: userIds['Rafael Andrade'], amount: 2400, rate: 100, status: 'recebida', scheduled_payment_date: dateDaysFromNow(-115), paid_at: isoDaysAgo(115), notes: 'Casa do São José - locação.', created_at: isoDaysAgo(120) },
    { deal_type: 'venda', client_id: cid(8), property_id: propIds[5], user_id: userIds['Juliana Castro'], amount: 22750, rate: 5, status: 'a_receber', scheduled_payment_date: dateDaysFromNow(60), paid_at: null, notes: 'Studio dos Bancários.', created_at: isoDaysAgo(1) },
    { deal_type: 'venda', client_id: cid(1), property_id: propIds[0], user_id: userIds['Rafael Andrade'], amount: 170000, rate: 5, status: 'a_receber', scheduled_payment_date: dateDaysFromNow(90), paid_at: null, notes: 'Cobertura de Manaíra (em negociação).', created_at: isoDaysAgo(1) },
  ];
  for (const c of commissions) {
    db.prepare(`INSERT INTO commissions (deal_type, client_id, property_id, user_id, amount, rate, status, scheduled_payment_date, paid_at, notes, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
      .run(c.deal_type, c.client_id, c.property_id, c.user_id, c.amount, c.rate, c.status, c.scheduled_payment_date, c.paid_at, c.notes, c.created_at);
  }

  // ---------------- CAMPAIGNS ----------------
  const campaigns = [
    { name: 'Campanha Google Ads - Apartamentos em João Pessoa', channel: 'google', audience: 'compradores', subject: 'Apartamentos em João Pessoa com financiamento facilitado', content: 'Texto do anúncio + landing page', status: 'concluida', scheduled_at: isoDaysAgo(30), sent_at: isoDaysAgo(30), leads_contacted: 240, leads_converted: 12, budget: 4000, cost: 3850, notes: 'CPL médio de R$ 16,04. Melhor conversão nos bairros de Manaíra e Tambaú.', created_at: isoDaysAgo(30) },
    { name: 'Instagram Stories - Imóveis em Destaque', channel: 'instagram', audience: 'geral', subject: 'Tour pelos imóveis da semana', content: 'Sequência de stories com vídeos dos imóveis', status: 'enviada', scheduled_at: isoDaysAgo(5), sent_at: isoDaysAgo(5), leads_contacted: 580, leads_converted: 9, budget: 2500, cost: 2180, notes: 'Bom alcance orgânico, 3 leads via link na bio.', created_at: isoDaysAgo(6) },
    { name: 'Newsletter de Locação', channel: 'email', audience: 'locacao', subject: 'Novidades em locação na Grande João Pessoa', content: 'Email com lista de imóveis para locação', status: 'enviada', scheduled_at: isoDaysAgo(12), sent_at: isoDaysAgo(12), leads_contacted: 180, leads_converted: 5, budget: 500, cost: 420, notes: 'Lista de 180 contatos.', created_at: isoDaysAgo(13) },
    { name: 'Campanha Facebook - Captação de Imóveis', channel: 'facebook', audience: 'vendedores', subject: 'Venda seu imóvel com a gente', content: 'Anúncio para captação de imóveis para venda', status: 'enviada', scheduled_at: isoDaysAgo(8), sent_at: isoDaysAgo(8), leads_contacted: 310, leads_converted: 7, budget: 1500, cost: 1420, notes: '', created_at: isoDaysAgo(9) },
    { name: 'WhatsApp Marketing - Base de Clientes', channel: 'whatsapp', audience: 'geral', subject: 'Oportunidades exclusivas', content: 'Mensagem disparada para base de contatos com 3 imóveis selecionados', status: 'agendada', scheduled_at: isoDaysFromNow(2), sent_at: null, leads_contacted: 0, leads_converted: 0, budget: 0, cost: 0, notes: 'Disparo agendado para sexta às 18h.', created_at: isoDaysAgo(1) },
    { name: 'Portal - Impulsionamento de Imóveis', channel: 'portal', audience: 'compradores', subject: 'Impulsionamento de 10 imóveis em destaque', content: 'Pacote de impulsionamento no portal', status: 'rascunho', scheduled_at: null, sent_at: null, leads_contacted: 0, leads_converted: 0, budget: 1200, cost: 0, notes: 'Aguardando aprovação do gerente.', created_at: isoDaysAgo(2) },
  ];
  for (const c of campaigns) {
    db.prepare(`INSERT INTO campaigns (name, channel, audience, subject, content, status, scheduled_at, sent_at, leads_contacted, leads_converted, budget, cost, notes, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(c.name, c.channel, c.audience, c.subject, c.content, c.status, c.scheduled_at, c.sent_at, c.leads_contacted, c.leads_converted, c.budget, c.cost, c.notes, c.created_at);
  }

  // ---------------- MESSAGES ----------------
  const messages = [
    { client_id: cid(1), user_id: userIds['Rafael Andrade'], channel: 'whatsapp', direction: 'inbound', subject: '', content: 'Olá, Rafael! Gostaria de agendar uma visita à cobertura de Manaíra. Consigo na quinta à tarde?', sent_at: daysFromNow(-2), created_at: daysFromNow(-2) },
    { client_id: cid(1), user_id: userIds['Rafael Andrade'], channel: 'whatsapp', direction: 'outbound', subject: '', content: 'Perfeito, Beatriz! Quinta às 15h confirmado. Vou avisar a portaria. Te envio a localização.', sent_at: daysFromNow(-2), created_at: daysFromNow(-2) },
    { client_id: cid(0), user_id: userIds['Marina Duarte'], channel: 'email', direction: 'outbound', subject: 'Documentação do financiamento', content: 'André, segue anexa a matrícula atualizada do imóvel e o extrato do condomínio para o banco. Qualquer dúvida estou à disposição.', sent_at: daysFromNow(-3), created_at: daysFromNow(-3) },
    { client_id: cid(3), user_id: userIds['Marina Duarte'], channel: 'whatsapp', direction: 'outbound', subject: '', content: 'Dani, chegou o contrato de locação do apartamento de Intermares. Me avisa que te envio por e-mail para assinatura digital!', sent_at: daysFromNow(-1), created_at: daysFromNow(-1) },
    { client_id: cid(3), user_id: userIds['Marina Duarte'], channel: 'whatsapp', direction: 'inbound', subject: '', content: 'Ótimo, Marina! Pode enviar. A garantia vou usar o seguro fiança mesmo.', sent_at: daysFromNow(-1), created_at: daysFromNow(-1) },
    { client_id: cid(2), user_id: userIds['Carlos Menezes'], channel: 'email', direction: 'inbound', subject: 'Re: Proposta do galpão', content: 'Sr. Carlos, recebemos a proposta. Precisamos de mais 10 dias para aprovação do conselho.', sent_at: daysFromNow(-1), created_at: daysFromNow(-1) },
    { client_id: cid(15), user_id: userIds['Rafael Andrade'], channel: 'instagram', direction: 'inbound', subject: '', content: 'O apartamento do Miramar ainda está disponível? Vi no story de hoje.', sent_at: daysFromNow(-2), created_at: daysFromNow(-2) },
    { client_id: cid(15), user_id: userIds['Rafael Andrade'], channel: 'instagram', direction: 'outbound', subject: '', content: 'Sim, Paula! Está disponível sim. Que tal agendarmos uma visita essa semana?', sent_at: daysFromNow(-2), created_at: daysFromNow(-2) },
    { client_id: cid(10), user_id: userIds['Rafael Andrade'], channel: 'telefone', direction: 'outbound', subject: '', content: 'Ligação para informar contraproposta do proprietário da casa no Bessa.', sent_at: daysFromNow(-1), created_at: daysFromNow(-1) },
    { client_id: cid(12), user_id: userIds['Marina Duarte'], channel: 'email', direction: 'outbound', subject: 'Laudo de avaliação do sobrado', content: 'Marcos, segue o laudo de avaliação do seu sobrado em Cabedelo. Quando puder, me ligue para discutirmos a estratégia de venda.', sent_at: daysFromNow(-2), created_at: daysFromNow(-2) },
    { client_id: cid(6), user_id: userIds['Rafael Andrade'], channel: 'whatsapp', direction: 'inbound', subject: '', content: 'Rafael, posso pagar 700k à vista no terreno? Preciso de resposta até sexta.', sent_at: daysFromNow(-4), created_at: daysFromNow(-4) },
    { client_id: cid(6), user_id: userIds['Rafael Andrade'], channel: 'whatsapp', direction: 'outbound', subject: '', content: 'O proprietário pediu 750k, Gustavo. Fica em aberto para você considerar.', sent_at: daysFromNow(-4), created_at: daysFromNow(-4) },
    { client_id: cid(13), user_id: userIds['Carlos Menezes'], channel: 'whatsapp', direction: 'inbound', subject: '', content: 'Sr. Carlos, sobre a sala do Centro, podemos negociar o valor do condomínio?', sent_at: daysFromNow(-1), created_at: daysFromNow(-1) },
    { client_id: cid(9), user_id: userIds['Marina Duarte'], channel: 'telefone', direction: 'inbound', subject: '', content: 'Cliente informou que fechou negócio com outra imobiliária. Registro de perdimento.', sent_at: daysFromNow(-9), created_at: daysFromNow(-9) },
    { client_id: cid(8), user_id: userIds['Juliana Castro'], channel: 'email', direction: 'outbound', subject: 'Minuta de contrato - Studio dos Bancários', content: 'Igor, segue a minuta do contrato de locação do studio dos Bancários. Confirme o aceite para assinatura.', sent_at: daysFromNow(-1), created_at: daysFromNow(-1) },
  ];
  for (const m of messages) {
    db.prepare(`INSERT INTO messages (client_id, user_id, channel, direction, subject, content, sent_at, created_at)
      VALUES (?,?,?,?,?,?,?,?)`)
      .run(m.client_id, m.user_id, m.channel, m.direction, m.subject, m.content, m.sent_at, m.created_at);
  }

  // ---------------- ACTIVITIES ----------------
  const activityDefs = [
    { kind: 'criado', description: 'Lead criado via campanha Google Ads', client_id: cid(4), property_id: null },
    { kind: 'atualizado', description: 'Status alterado de "novo" para "contatado"', client_id: cid(3), property_id: null },
    { kind: 'visita', description: 'Visita presencial realizada com feedback positivo', client_id: cid(10), property_id: propIds[2] },
    { kind: 'proposta', description: 'Proposta de R$ 2.250.000 enviada para a casa do Bessa', client_id: cid(10), property_id: propIds[2] },
    { kind: 'documento', description: 'Matrícula atualizada enviada ao financeiro', client_id: cid(0), property_id: propIds[10] },
    { kind: 'mensagem', description: 'WhatsApp enviado com contrato de locação', client_id: cid(3), property_id: null },
    { kind: 'comentario', description: 'Anotação: cliente trouxe arquiteta na segunda visita', client_id: cid(15), property_id: null },
    { kind: 'criado', description: 'Lead novo via indicação da Dra. Sampaio', client_id: cid(8), property_id: null },
    { kind: 'status', description: 'Lead movido para negociação no funil', client_id: cid(1), property_id: null },
    { kind: 'tarefa', description: 'Tarefa concluída: verificar pendências do financiamento', client_id: cid(0), property_id: null },
    { kind: 'visita', description: 'Cliente não compareceu à visita agendada', client_id: cid(12), property_id: propIds[11] },
    { kind: 'proposta', description: 'Proposta recusada pelo proprietário (terreno em Cabedelo)', client_id: cid(6), property_id: propIds[7] },
  ];
  let idx = 0;
  for (const a of activityDefs) {
    idx += 1;
    db.prepare(`INSERT INTO activities (kind, description, client_id, property_id, user_id, created_at) VALUES (?,?,?,?,?,?)`)
      .run(a.kind, a.description, a.client_id, a.property_id, userIds['Rafael Andrade'], isoDaysAgo(idx));
  }

  // ---------------- NOTIFICATIONS ----------------
  const notifications = [
    { title: 'Nova proposta recebida', body: 'Proposta de R$ 2.900.000 enviada para a cobertura de Manaíra.', kind: 'proposta' },
    { title: 'Visita confirmada hoje', body: 'Beatriz Fonseca confirmou a visita às 15h na cobertura.', kind: 'visita' },
    { title: 'Tarefa vencendo hoje', body: 'Enviar contrato de locação para assinatura.', kind: 'tarefa' },
    { title: 'Lead qualificado', body: 'Paula Barbosa atingiu score 68 e está aguardando contato.', kind: 'lead' },
    { title: 'Comissão recebida', body: 'R$ 16.000 recebidos pela venda da kitnet do Varadouro.', kind: 'comissao' },
    { title: 'Locação ativa', body: 'Contrato do apto de Intermares assinado (12 meses).', kind: 'locacao' },
    { title: 'Campanha agendada', body: 'WhatsApp Marketing dispara sexta às 18h.', kind: 'marketing' },
    { title: 'Documento pendente', body: 'Contrato da sala comercial aguardando assinatura.', kind: 'documento' },
  ];
  let nIdx = 0;
  for (const n of notifications) {
    nIdx += 1;
    db.prepare(`INSERT INTO notifications (user_id, title, body, kind, read, created_at) VALUES (?,?,?,?,0,?)`)
      .run(userIds['Rafael Andrade'], n.title, n.body, n.kind, isoDaysAgo(nIdx));
  }

  // ---------------- SETTINGS (Paraíba) ----------------
  const settings = [
    ['company_name', 'ImobPortal Gestão'],
    ['company_slogan', 'Soluções inteligentes para imobiliárias'],
    ['default_commission_rate', '5'],
    ['company_email', 'contato@imobportal.com.br'],
    ['company_phone', '(83) 4002-1188'],
    ['company_whatsapp', '(83) 98888-1188'],
    ['company_address', 'Av. Epitácio Pessoa, 1200 - Manaíra, João Pessoa/PB'],
    ['currency', 'BRL'],
    ['crm_title', 'CRM Imobiliário'],
    ['timezone', 'America/Fortaleza'],
  ];
  for (const [k, v] of settings) {
    db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES (?,?)`).run(k, v);
  }

  return { seeded: true, users: 4, owners: 6, properties: properties.length, clients: clients.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  initDb();
  const result = seed();
  console.log(JSON.stringify(result, null, 2));
}
