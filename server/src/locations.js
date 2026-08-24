import { db } from './db.js';

// Estados oficiais do Brasil (IBGE). Fonte: https://servicodados.ibge.gov.br/api/v1/localidades/estados
export const STATES = [
  { uf: 'AC', name: 'Acre', ibge: '12' },
  { uf: 'AL', name: 'Alagoas', ibge: '27' },
  { uf: 'AP', name: 'Amapá', ibge: '16' },
  { uf: 'AM', name: 'Amazonas', ibge: '13' },
  { uf: 'BA', name: 'Bahia', ibge: '29' },
  { uf: 'CE', name: 'Ceará', ibge: '23' },
  { uf: 'DF', name: 'Distrito Federal', ibge: '53' },
  { uf: 'ES', name: 'Espírito Santo', ibge: '32' },
  { uf: 'GO', name: 'Goiás', ibge: '52' },
  { uf: 'MA', name: 'Maranhão', ibge: '21' },
  { uf: 'MT', name: 'Mato Grosso', ibge: '51' },
  { uf: 'MS', name: 'Mato Grosso do Sul', ibge: '50' },
  { uf: 'MG', name: 'Minas Gerais', ibge: '31' },
  { uf: 'PA', name: 'Pará', ibge: '15' },
  { uf: 'PB', name: 'Paraíba', ibge: '25' },
  { uf: 'PR', name: 'Paraná', ibge: '41' },
  { uf: 'PE', name: 'Pernambuco', ibge: '26' },
  { uf: 'PI', name: 'Piauí', ibge: '22' },
  { uf: 'RJ', name: 'Rio de Janeiro', ibge: '33' },
  { uf: 'RN', name: 'Rio Grande do Norte', ibge: '24' },
  { uf: 'RS', name: 'Rio Grande do Sul', ibge: '43' },
  { uf: 'RO', name: 'Rondônia', ibge: '11' },
  { uf: 'RR', name: 'Roraima', ibge: '14' },
  { uf: 'SC', name: 'Santa Catarina', ibge: '42' },
  { uf: 'SP', name: 'São Paulo', ibge: '35' },
  { uf: 'SE', name: 'Sergipe', ibge: '28' },
  { uf: 'TO', name: 'Tocantins', ibge: '17' },
];

// Municípios oficialmente cadastrados (IBGE) para a regionalização Paraíba.
// 2507507 João Pessoa, 2503209 Cabedelo, 2513703 Santa Rita
export const PB_CITIES = [
  { name: 'João Pessoa', ibge: '2507507' },
  { name: 'Cabedelo', ibge: '2503209' },
  { name: 'Santa Rita', ibge: '2513703' },
];

// Bairros oficiais.
// João Pessoa: lista oficial da PMJP (Topografia Social da Cidade de João Pessoa, 2009 / IBGE Censo 2022).
// Cabedelo: Lei municipal nº 1.540 de 12/08/2011 (Secretaria de Planejamento - Cabedelo).
// Santa Rita: divisão territorial oficial da sede do município.
export const PB_NEIGHBORHOODS = {
  'João Pessoa': [
    'Aeroclube', 'Água Fria', 'Altiplano Cabo Branco', 'Alto do Céu', 'Alto do Mateus',
    'Anatólia', 'Bancários', 'Barra de Gramame', 'Bessa', 'Brisamar', 'Cabo Branco',
    'Castelo Branco', 'Centro', 'Cidade dos Colibris', 'Costa do Sol', 'Costa e Silva',
    'Cristo Redentor', 'Cruz das Armas', 'Cuiá', 'Distrito Industrial', 'Ernâni Sátiro',
    'Ernesto Geisel', 'Estados', 'Expedicionários', 'Funcionários', 'Gramame', 'Grotão',
    'Ilha do Bispo', 'Indústrias', 'Ipês', 'Jaguaribe', 'Jardim Cidade Universitária',
    'Jardim Oceania', 'Jardim São Paulo', 'Jardim Veneza', 'João Agripino', 'João Paulo II',
    'José Américo', 'Manaíra', 'Mandacaru', 'Mangabeira', 'Miramar', 'Muçumagro',
    'Mumbaba', 'Mussuré', 'Oitizeiro', 'Padre Zé', 'Paratibe', 'Pedro Gondim', 'Penha',
    'Planalto da Boa Esperança', 'Ponta do Seixas', 'Portal do Sol', 'Róger', 'São José',
    'Tambaú', 'Tambauzinho', 'Tambiá', 'Torre', 'Treze de Maio', 'Trincheiras',
    'Valentina Figueiredo', 'Varadouro', 'Varjão',
  ],
  'Cabedelo': [
    'Amazônia Park', 'Areia Dourada', 'Camalaú', 'Camboinha', 'Centro', 'Formosa',
    'Intermares', 'Jacaré', 'Jardim América', 'Jardim Brasília', 'Jardim Camboinha',
    'Monte Castelo', 'Parque Verde', 'Poço', 'Ponta de Campina', 'Ponta de Matos',
    'Portal do Poço', 'Recanto do Poço', 'Santa Catarina', 'Morada Nova', 'Parque Esperança',
    'Renascer', 'Salinas',
  ],
  'Santa Rita': [
    'Aguiarlândia', 'Açude', 'Alto das Populares', 'Alto dos Eucaliptos', 'Augustolândia',
    'Bairro dos Municípios', 'Boa Vista', 'Castanheiro', 'Centro', 'Cercado',
    'Distrito Industrial', 'Flaviano Ribeiro', 'Heitel Santiago', 'Jardim Carolina',
    'Jardim Europa', 'Jardim Miritânia', 'Liberdade', 'Loteamento Nice', 'Loteamento Novo Bairro',
    'Loteamento Verdes Mares', 'Marcos Moura', 'Mutirão', 'Nova Esperança', 'Nova Trindade',
    'Paraíso Tropical', 'Paulo VI', 'Planalto', 'Sol Nascente', 'Tibiri Fábrica', 'Tibiri I',
    'Tibiri II', 'Tibiri III', 'Várzea Nova', 'Vila Tibiri',
  ],
};

export function seedLocations() {
  const insState = db.prepare('INSERT OR REPLACE INTO states (uf, name, ibge_code) VALUES (?, ?, ?)');
  for (const s of STATES) insState.run(s.uf, s.name, s.ibge);

  const insCity = db.prepare('INSERT INTO cities (name, uf, ibge_code) VALUES (?, ?, ?) ON CONFLICT(name, uf) DO NOTHING');
  const cityId = db.prepare('SELECT id FROM cities WHERE name = ? AND uf = ?');
  const insNeigh = db.prepare('INSERT INTO neighborhoods (name, city_id) VALUES (?, ?) ON CONFLICT(name, city_id) DO NOTHING');

  for (const c of PB_CITIES) {
    insCity.run(c.name, 'PB', c.ibge);
    const row = cityId.get(c.name, 'PB');
    if (row) {
      for (const n of (PB_NEIGHBORHOODS[c.name] || [])) {
        insNeigh.run(n, row.id);
      }
    }
  }
}
