import { useEffect, useMemo, useRef, useState } from 'react';
import { api, buildQuery } from '../api.js';
import { useToast } from '../components/context.jsx';
import { Icon } from '../components/icons.jsx';
import { PROPERTY_TYPE_MAP, AMENITY_MAP } from '../constants.js';
import { fmtMoney } from '../format.js';
import './site.css';

const THUMB_GRADIENTS = [
  'linear-gradient(135deg,#1e293b,#475569)',
  'linear-gradient(135deg,#0f766e,#14b8a6)',
  'linear-gradient(135deg,#b45309,#d97706)',
  'linear-gradient(135deg,#1d4ed8,#3b82f6)',
  'linear-gradient(135deg,#7c2d12,#ea580c)',
  'linear-gradient(135deg,#1e3a8a,#4f46e5)',
];

const KIND_LABEL = {
  venda: 'Venda',
  locacao: 'Locação',
  venda_locacao: 'Venda e Locação',
};

function waDigits(phone = '') {
  return '55' + phone.replace(/\D/g, '');
}

function waLink(number, text) {
  const t = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${waDigits(number)}${t}`;
}

function priceOf(p) {
  if (p.purpose === 'locacao') return p.price_rent;
  if (p.purpose === 'venda_locacao') return p.price_sale || p.price_rent;
  return p.price_sale;
}

function priceLabel(p) {
  const s = p.price_sale;
  const r = p.price_rent;
  if (p.purpose === 'locacao') return r ? `${fmtMoney(r)}/mês` : '';
  if (p.purpose === 'venda_locacao') {
    const parts = [];
    if (s) parts.push(fmtMoney(s));
    if (r) parts.push(`${fmtMoney(r)}/mês`);
    return parts.join(' · ');
  }
  return s ? fmtMoney(s) : '';
}

function purposeOf(p) {
  if (p.purpose === 'locacao') return 'Locação';
  if (p.purpose === 'venda_locacao') return 'Venda e Locação';
  return 'Venda';
}

function cardType(p) {
  return p.type === 'apartamento' ? 'Apto.' : p.type === 'galpao' ? 'Galpão' : (PROPERTY_TYPE_MAP[p.type]?.label || p.type);
}

function statusLabel(p) {
  const map = {
    disponivel: 'Disponível',
    reservado: 'Reservado',
    vendido: 'Vendido',
    alugado: 'Alugado',
    inativo: 'Inativo',
  };
  return map[p.status] || p.status;
}

function mediaStyle(p, idx) {
  return p.image
    ? { backgroundImage: `url(${p.image})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: THUMB_GRADIENTS[idx % THUMB_GRADIENTS.length] };
}

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    el.classList.add('reveal');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.08 });
    el.querySelectorAll('.reveal-item').forEach((node) => io.observe(node));
    return () => io.disconnect();
  }, []);
  return ref;
}

function useLocations() {
  const [cities, setCities] = useState([]);
  const [neighborhoods, setNeighborhoods] = useState([]);
  useEffect(() => {
    api.get('/locations/cities?uf=PB').then((d) => setCities(d.data || [])).catch(() => {});
    api.get('/locations/neighborhoods').then((d) => setNeighborhoods(d.data || [])).catch(() => {});
  }, []);
  return { cities, neighborhoods };
}

/* ---------------------------------- Cards ---------------------------------- */

function PropertyCard({ p, go, idx }) {
  const fmt = (n) => (n ? `${Number(n).toLocaleString('pt-BR')} m²` : null);
  return (
    <article className="site-card" onClick={() => go(`/site/imovel/${p.id}`)}>
      <div className="site-card-media" style={mediaStyle(p, idx)}>
        <div className="site-card-overlay" />
        <span className="site-chip site-chip-purpose">{purposeOf(p)}</span>
        {!!p.featured && <span className="site-chip site-chip-featured"><Icon.star /> Destaque</span>}
        <span className="site-card-price">{priceLabel(p)}</span>
        {p.photos?.length > 1 && (
          <span className="site-card-photos"><Icon.eye /> {p.photos.length}</span>
        )}
      </div>
      <div className="site-card-body">
        <div className="site-card-title">{p.title}</div>
        <div className="site-card-loc"><Icon.mapPin /> {[p.neighborhood, p.city, p.state].filter(Boolean).join(' · ')}</div>
        <div className="site-card-feats">
          {p.bedrooms > 0 && <span><Icon.bed /> {p.bedrooms}</span>}
          {p.bathrooms > 0 && <span><Icon.bath /> {p.bathrooms}</span>}
          {p.parking_spots > 0 && <span><Icon.car /> {p.parking_spots}</span>}
          {p.area ? <span><Icon.ruler /> {fmt(p.area)}</span> : null}
        </div>
      </div>
    </article>
  );
}

/* --------------------------------- Header --------------------------------- */

function SiteHeader({ settings, go, onWhats, dark }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const name = settings?.company_name || 'ImobPortal';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const nav = (
    <>
      <a href="#/site" onClick={() => setOpen(false)}>Início</a>
      <a href="#/site#imoveis" onClick={() => setOpen(false)}>Imóveis</a>
      <a href="#/site#anunciar" onClick={() => setOpen(false)}>Anunciar</a>
      <a href="#/site#contato" onClick={() => setOpen(false)}>Contato</a>
    </>
  );

  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''} ${dark ? 'is-dark' : ''}`}>
      <div className="site-container site-header-inner">
        <div className="site-brand" onClick={() => go('/site')}>
          <div className="site-brand-logo">IP</div>
          <div className="site-brand-text">
            <b>{name.replace(' Gestão', '')}</b>
            <span>Imobiliária</span>
          </div>
        </div>
        <nav className="site-nav">{nav}</nav>
        <div className="site-header-actions">
          <button className="site-btn site-btn-whats site-btn-sm" onClick={onWhats}>
            <Icon.whatsapp /> <span className="site-wa-label">WhatsApp</span>
          </button>
          <button className="site-nav-toggle" aria-label="Menu" onClick={() => setOpen((v) => !v)}>
            {open ? <Icon.x /> : <Icon.menu />}
          </button>
        </div>
      </div>
      {open && <nav className="site-nav-mobile">{nav}</nav>}
    </header>
  );
}

/* ---------------------------------- Hero ---------------------------------- */

function SiteHero({ onSearch, total, heroImg, cities, neighborhoods }) {
  const [type, setType] = useState('');
  const [purpose, setPurpose] = useState('');
  const [city, setCity] = useState('João Pessoa');
  const [neighborhood, setNeighborhood] = useState('');

  const cityNeighborhoods = useMemo(() => {
    const c = (cities || []).find((x) => x.name === city);
    if (!c) return [];
    return (neighborhoods || [])
      .filter((n) => n.city_id === c.id)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [cities, neighborhoods, city]);

  const submit = (e) => {
    e.preventDefault();
    onSearch({ type, purpose, city, neighborhood });
  };

  return (
    <section className="site-hero">
      <div className="site-hero-bg" style={heroImg ? { backgroundImage: `url(${heroImg})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
        <div className="site-hero-bg-overlay" />
      </div>
      <div className="site-container site-hero-inner">
        <div className="site-hero-content">
          <span className="site-eyebrow reveal-item">Assessoria imobiliária de alto padrão</span>
          <h1 className="site-hero-title reveal-item">Encontre o imóvel <em>perfeito</em> para o seu momento</h1>
          <p className="site-hero-sub reveal-item">Curadoria exclusiva de apartamentos, casas, coberturas e imóveis comerciais em João Pessoa, Cabedelo e Santa Rita.</p>
          <div className="site-hero-stats reveal-item">
            <div><b>{total || '—'}</b><span>Imóveis exclusivos</span></div>
            <div><b>10+</b><span>Anos de mercado</span></div>
            <div><b>1.500+</b><span>Negócios fechados</span></div>
          </div>
        </div>

        <form className="site-search reveal-item" onSubmit={submit}>
          <div className="site-search-head">
            <span className="site-search-title"><Icon.search /> Buscar imóveis</span>
            <span className="site-search-hint">Filtre pela sua região</span>
          </div>
          <div className="site-search-fields">
            <label className="site-search-field">
              <span>Finalidade</span>
              <select className="site-select" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
                <option value="">Comprar ou alugar</option>
                <option value="venda">Comprar</option>
                <option value="locacao">Alugar</option>
              </select>
            </label>
            <label className="site-search-field">
              <span>Tipo de imóvel</span>
              <select className="site-select" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="">Todos os tipos</option>
                {Object.values(PROPERTY_TYPE_MAP).map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </label>
            <label className="site-search-field">
              <span>Cidade</span>
              <select className="site-select" value={city} onChange={(e) => { setCity(e.target.value); setNeighborhood(''); }}>
                {(cities || []).map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            </label>
            <label className="site-search-field">
              <span>Bairro</span>
              <select className="site-select" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)}>
                <option value="">Todos os bairros</option>
                {cityNeighborhoods.map((n) => <option key={n.id} value={n.name}>{n.name}</option>)}
              </select>
            </label>
            <button className="site-btn site-btn-gold site-search-submit" type="submit">
              Buscar <Icon.chevronRight />
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

/* ------------------------------- Price ranges ------------------------------ */

const PRICE_RANGES_SALE = [
  { value: '', label: 'Faixa de preço' },
  { value: 'ate500k', label: 'Até R$ 500 mil' },
  { value: '500k_1m', label: 'R$ 500 mil – R$ 1 mi' },
  { value: '1m_2m', label: 'R$ 1 mi – R$ 2 mi' },
  { value: '2m_5m', label: 'R$ 2 mi – R$ 5 mi' },
  { value: 'acima5m', label: 'Acima de R$ 5 mi' },
];

const PRICE_RANGES_RENT = [
  { value: '', label: 'Faixa de aluguel' },
  { value: 'ate2k', label: 'Até R$ 2 mil' },
  { value: '2k_4k', label: 'R$ 2 mil – R$ 4 mil' },
  { value: '4k_8k', label: 'R$ 4 mil – R$ 8 mil' },
  { value: 'acima8k', label: 'Acima de R$ 8 mil' },
];

function inRange(value, range) {
  if (!value || !range) return true;
  switch (range) {
    case 'ate500k': return value <= 500000;
    case '500k_1m': return value > 500000 && value <= 1000000;
    case '1m_2m': return value > 1000000 && value <= 2000000;
    case '2m_5m': return value > 2000000 && value <= 5000000;
    case 'acima5m': return value > 5000000;
    case 'ate2k': return value <= 2000;
    case '2k_4k': return value > 2000 && value <= 4000;
    case '4k_8k': return value > 4000 && value <= 8000;
    case 'acima8k': return value > 8000;
    default: return true;
  }
}

/* --------------------------------- Showcase -------------------------------- */

const TABS = [
  { key: 'todos', label: 'Todos' },
  { key: 'destaques', label: 'Destaques' },
  { key: 'venda', label: 'Venda' },
  { key: 'locacao', label: 'Locação' },
];

function Showcase({ all, go, filters, setFilters, tab, setTab, cities, neighborhoods }) {
  const cityNeighborhoods = useMemo(() => {
    const c = (cities || []).find((x) => x.name === filters.city);
    if (!c) return [];
    return (neighborhoods || [])
      .filter((n) => n.city_id === c.id)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [cities, neighborhoods, filters.city]);

  const isRent = filters.purpose === 'locacao';
  const ranges = isRent ? PRICE_RANGES_RENT : PRICE_RANGES_SALE;

  const applyTab = (key) => {
    setTab(key);
    if (key === 'destaques') setFilters((f) => ({ ...f, purpose: '', price: '' }));
    else if (key === 'venda') setFilters((f) => ({ ...f, purpose: 'venda', price: '' }));
    else if (key === 'locacao') setFilters((f) => ({ ...f, purpose: 'locacao', price: '' }));
    else setFilters((f) => ({ ...f, purpose: '', price: '' }));
  };

  const changePurpose = (v) => {
    setFilters((f) => ({ ...f, purpose: v, price: '' }));
    setTab(v === 'venda' ? 'venda' : v === 'locacao' ? 'locacao' : 'todos');
  };

  const filtered = useMemo(() => {
    return (all || []).filter((p) => {
      if (tab === 'destaques' && !p.featured) return false;
      if (filters.type && p.type !== filters.type) return false;
      if (filters.city && p.city !== filters.city) return false;
      if (filters.neighborhood && p.neighborhood !== filters.neighborhood) return false;
      if (filters.purpose && p.purpose !== filters.purpose && p.purpose !== 'venda_locacao') return false;
      if (filters.price) {
        const v = isRent ? p.price_rent : (p.price_sale || p.price_rent);
        if (!inRange(v, filters.price)) return false;
      }
      return true;
    });
  }, [all, tab, filters, isRent]);

  const hasFilters = filters.type || filters.neighborhood || filters.purpose || filters.price || filters.city !== 'João Pessoa';

  return (
    <section id="imoveis" className="site-section">
      <div className="site-container">
        <div className="site-section-head">
          <span className="site-eyebrow">Portfólio</span>
          <h2 className="site-section-title">Imóveis disponíveis</h2>
          <p className="site-section-sub">Atualizados em tempo real direto do nosso portfólio.</p>
        </div>

        <div className="site-tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t.key} type="button" className={`site-tab ${tab === t.key ? 'is-active' : ''}`} onClick={() => applyTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="site-filters">
          <select className="site-select" value={filters.type} onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}>
            <option value="">Todos os tipos</option>
            {Object.values(PROPERTY_TYPE_MAP).map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <select className="site-select" value={filters.city} onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value, neighborhood: '' }))}>
            {(cities || []).map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
          <select className="site-select" value={filters.neighborhood} onChange={(e) => setFilters((f) => ({ ...f, neighborhood: e.target.value }))}>
            <option value="">Todos os bairros</option>
            {cityNeighborhoods.map((n) => <option key={n.id} value={n.name}>{n.name}</option>)}
          </select>
          <select className="site-select" value={filters.purpose} onChange={(e) => changePurpose(e.target.value)}>
            <option value="">Venda e Locação</option>
            <option value="venda">Venda</option>
            <option value="locacao">Locação</option>
          </select>
          <select className="site-select" value={filters.price} onChange={(e) => setFilters((f) => ({ ...f, price: e.target.value }))}>
            {ranges.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
          {hasFilters && (
            <button className="site-btn site-btn-clear" onClick={() => { setFilters({ type: '', neighborhood: '', purpose: '', price: '', city: 'João Pessoa' }); setTab('todos'); }}>
              <Icon.x /> Limpar
            </button>
          )}
        </div>

        {filtered.length ? (
          <div className="site-grid">
            {filtered.map((p, i) => <PropertyCard key={p.id} p={p} idx={i} go={go} />)}
          </div>
        ) : (
          <div className="site-empty">
            <Icon.search />
            <b>Nenhum imóvel encontrado</b>
            <span>Ajuste os filtros para ver outras opções.</span>
          </div>
        )}
      </div>
    </section>
  );
}

/* --------------------------------- Sell form -------------------------------- */

function SellForm({ settings, go }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', property_type: '', neighborhood: '', observation: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return toast.error('Informe seu nome e telefone');
    setSending(true);
    try {
      const notes = [
        'Anúncio de imóvel via site',
        form.property_type ? `Tipo: ${PROPERTY_TYPE_MAP[form.property_type]?.label || form.property_type}` : '',
        form.neighborhood ? `Região/Bairro: ${form.neighborhood}` : '',
        form.observation ? `Observação do proprietário: ${form.observation}` : '',
      ].filter(Boolean).join('\n');
      await api.post('/clients', {
        name: form.name,
        email: form.email,
        phone: form.phone,
        source: 'site',
        type: 'vendedor',
        region: form.neighborhood,
        notes,
        status: 'novo',
      });
      setSent(true);
      toast.success('Recebemos seu contato! Nosso time vai falar com você em breve.');
    } catch (err) {
      toast.error(err.message);
    } finally { setSending(false); }
  };

  return (
    <section id="anunciar" className="site-section site-section-dark">
      <div className="site-container site-sell">
        <div className="site-sell-copy">
          <span className="site-eyebrow">Quero anunciar meu imóvel</span>
          <h2 className="site-section-title">Venda ou alugue com quem entende de alto padrão</h2>
          <p className="site-section-sub">Nosso time faz avaliação, fotografia profissional e divulgação nos principais portais. Você acompanha tudo e recebe propostas qualificadas.</p>
          <ul className="site-checklist">
            <li><span className="site-check-ic"><Icon.check /></span> Avaliação de mercado gratuita</li>
            <li><span className="site-check-ic"><Icon.check /></span> Foto e vídeo profissional</li>
            <li><span className="site-check-ic"><Icon.check /></span> Divulgação em portais premium</li>
            <li><span className="site-check-ic"><Icon.check /></span> Propostas qualificadas e negociação assistida</li>
          </ul>
          <button className="site-btn site-btn-gold" onClick={() => window.open(waLink(settings?.company_whatsapp, 'Olá! Gostaria de anunciar meu imóvel com vocês.'), '_blank')}>
            <Icon.whatsapp /> Falar no WhatsApp
          </button>
        </div>
        <div className="site-sell-form">
          {sent ? (
            <div className="site-success">
              <div className="site-success-ic"><Icon.check /></div>
              <b>Contato recebido!</b>
              <p>Obrigado pelo interesse. Um dos nossos corretores entrará em contato em breve.</p>
              <button className="site-btn site-btn-gold" onClick={() => { setSent(false); setForm({ name: '', email: '', phone: '', property_type: '', neighborhood: '', observation: '' }); }}>Enviar outro</button>
            </div>
          ) : (
            <form className="site-form" onSubmit={submit}>
              <h3>Fale com um corretor</h3>
              <div className="site-form-row">
                <label>Nome completo *</label>
                <input className="site-input" value={form.name} onChange={set('name')} placeholder="Seu nome" />
              </div>
              <div className="site-form-row">
                <label>Telefone / WhatsApp *</label>
                    <input className="site-input" value={form.phone} onChange={set('phone')} placeholder="(83) 99999-0000" />
              </div>
              <div className="site-form-row">
                <label>E-mail</label>
                <input className="site-input" type="email" value={form.email} onChange={set('email')} placeholder="voce@email.com" />
              </div>
              <div className="site-form-row site-form-row-2">
                <div>
                  <label>Tipo de imóvel</label>
                  <select className="site-input" value={form.property_type} onChange={set('property_type')}>
                    <option value="">Selecione</option>
                    {Object.values(PROPERTY_TYPE_MAP).map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div>
                  <label>Região / Bairro</label>
                  <input className="site-input" value={form.neighborhood} onChange={set('neighborhood')} placeholder="Bairro" />
                </div>
              </div>
              <div className="site-form-row">
                <label>Observação do proprietário</label>
                <textarea className="site-input" rows={3} value={form.observation} onChange={set('observation')} placeholder="Conte um pouco sobre o imóvel: área, vagas, diferenciais, expectativa de valor..." />
              </div>
              <button className="site-btn site-btn-gold site-btn-block" disabled={sending} type="submit">
                {sending ? 'Enviando...' : <><Icon.send /> Quero anunciar meu imóvel</>}
              </button>
              <p className="site-form-note">Seus dados estão seguros e não serão compartilhados.</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------- Footer --------------------------------- */

function SiteFooter({ settings, go }) {
  return (
    <footer id="contato" className="site-footer">
      <div className="site-container site-footer-grid">
        <div>
          <div className="site-brand">
            <div className="site-brand-logo">IP</div>
            <div className="site-brand-text"><b>{(settings?.company_name || 'ImobPortal').replace(' Gestão', '')}</b><span>Imobiliária</span></div>
          </div>
          <p className="site-footer-about">{settings?.company_slogan || 'Soluções inteligentes para imobiliárias'}</p>
          <button className="site-btn site-btn-whats site-btn-sm site-footer-whats" onClick={() => window.open(waLink(settings?.company_whatsapp, 'Olá! Vim pelo site e gostaria de mais informações.'), '_blank')}>
            <Icon.whatsapp /> Chamar no WhatsApp
          </button>
        </div>
        <div>
          <b className="site-footer-title">Navegação</b>
          <a href="#/site">Início</a>
          <a href="#/site#imoveis">Imóveis</a>
          <a href="#/site#anunciar">Anunciar imóvel</a>
          <a href="#/site#contato">Contato</a>
        </div>
        <div>
          <b className="site-footer-title">Contato</b>
          <span className="site-footer-line"><Icon.phone /> {settings?.company_phone || '—'}</span>
          <span className="site-footer-line"><Icon.whatsapp /> {settings?.company_whatsapp || '—'}</span>
          <span className="site-footer-line"><Icon.mail /> {settings?.company_email || '—'}</span>
          <span className="site-footer-line"><Icon.mapPin /> {settings?.company_address || '—'}</span>
        </div>
        <div>
          <b className="site-footer-title">Atendimento</b>
          <p className="site-footer-about">Segunda a sexta, das 9h às 18h.<br />Atendimento via WhatsApp e e-mail.</p>
        </div>
      </div>
      <div className="site-container site-footer-bottom">
        <span>© {new Date().getFullYear()} {(settings?.company_name || 'ImobPortal')}. Todos os direitos reservados.</span>
        <button className="site-btn site-btn-ghost-sm" onClick={() => go('/')}><Icon.lock /> Área do corretor</button>
      </div>
    </footer>
  );
}

/* ---------------------------------- Home ---------------------------------- */

function SiteHome({ go }) {
  const [settings, setSettings] = useState(null);
  const [all, setAll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ type: '', neighborhood: '', purpose: '', price: '', city: 'João Pessoa' });
  const [tab, setTab] = useState('todos');
  const revealRef = useReveal();
  const { cities, neighborhoods } = useLocations();

  useEffect(() => {
    api.settings().then(setSettings).catch(() => {});
    api.properties(buildQuery({ status: 'disponivel', limit: 200, sort: 'recent' }))
      .then((d) => setAll(d.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const scrollToAnchor = () => {
      const m = window.location.hash.match(/#(imoveis|anunciar|contato)/);
      if (m) document.getElementById(m[1])?.scrollIntoView({ behavior: 'smooth' });
    };
    scrollToAnchor();
    window.addEventListener('hashchange', scrollToAnchor);
    return () => window.removeEventListener('hashchange', scrollToAnchor);
  }, []);

  const onWhats = () => window.open(waLink(settings?.company_whatsapp, 'Olá! Vim pelo site e gostaria de mais informações.'), '_blank');

  const heroImg = useMemo(() => {
    const featured = (all || []).find((p) => p.featured && p.image);
    return featured?.image || (all || []).find((p) => p.image)?.image || null;
  }, [all]);

  const handleHeroSearch = (s) => {
    setFilters((f) => ({ ...f, type: s.type, purpose: s.purpose, city: s.city, neighborhood: s.neighborhood || '', price: '' }));
    setTab(s.purpose === 'venda' ? 'venda' : s.purpose === 'locacao' ? 'locacao' : 'todos');
    document.getElementById('imoveis')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="site" ref={revealRef}>
      <SiteHeader settings={settings} go={go} onWhats={onWhats} />
      <SiteHero onSearch={handleHeroSearch} total={all.length} heroImg={heroImg} cities={cities} neighborhoods={neighborhoods} />
      {loading ? <div className="site-loading"><span className="spinner" /></div> : (
        <Showcase all={all} go={go} filters={filters} setFilters={setFilters} tab={tab} setTab={setTab} cities={cities} neighborhoods={neighborhoods} />
      )}
      <SellForm settings={settings} go={go} />
      <SiteFooter settings={settings} go={go} />
    </div>
  );
}

/* --------------------------------- Gallery --------------------------------- */

function PropertyGallery({ photos, title }) {
  const [active, setActive] = useState(0);
  if (!photos?.length) return null;
  const gallery = photos.slice(0, 10);
  const current = gallery[active] || gallery[0];
  const prev = () => setActive((active - 1 + gallery.length) % gallery.length);
  const next = () => setActive((active + 1) % gallery.length);

  return (
    <div className="site-gallery">
      <div className="site-gallery-main">
        <img key={current} src={current} alt={title} className="site-gallery-img" />
        <span className="site-gallery-count"><Icon.eye /> {active + 1} / {gallery.length}</span>
        {gallery.length > 1 && (
          <>
            <button className="site-gallery-nav site-gallery-prev" type="button" aria-label="Anterior" onClick={prev}><Icon.chevronLeft /></button>
            <button className="site-gallery-nav site-gallery-next" type="button" aria-label="Próxima" onClick={next}><Icon.chevronRight /></button>
          </>
        )}
      </div>
      {gallery.length > 1 && (
        <div className="site-gallery-thumbs">
          {gallery.map((u, i) => (
            <button key={u} type="button" className={i === active ? 'is-active' : ''} onClick={() => setActive(i)}>
              <img src={u} alt={`Foto ${i + 1}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------- Detail --------------------------------- */

function DetailSkeleton() {
  return (
    <div className="site-container site-detail-skeleton">
      <div className="sk-media" />
      <div className="site-detail-grid">
        <div className="site-detail-main">
          <div className="sk-line w70" />
          <div className="sk-line w40" />
          <div className="sk-gallery" />
          <div className="sk-specs">
            {[0, 1, 2, 3].map((i) => <div key={i} className="sk-spec" />)}
          </div>
          <div className="sk-line w90" />
          <div className="sk-line w90" />
          <div className="sk-line w60" />
        </div>
        <aside className="site-sidebar">
          <div className="sk-card" />
        </aside>
      </div>
    </div>
  );
}

function PropertyDetail({ id, go }) {
  const toast = useToast();
  const [p, setP] = useState(null);
  const [settings, setSettings] = useState(null);
  const [related, setRelated] = useState([]);
  const [state, setState] = useState('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const revealRef = useReveal();

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    window.scrollTo(0, 0);
    let alive = true;
    setState('loading');
    setP(null);
    setRelated([]);
    api.settings().then((s) => alive && setSettings(s)).catch(() => {});
    api.get(`/properties/${id}`)
      .then((d) => {
        if (!alive) return;
        setP(d);
        setState('ready');
        api.properties(buildQuery({ status: 'disponivel', type: d.type, limit: 3 })).then((r) => {
          if (alive) setRelated((r.data || []).filter((x) => x.id !== d.id).slice(0, 3));
        }).catch(() => {});
      })
      .catch((e) => {
        if (!alive) return;
        setP(null);
        setState(e.status === 404 ? 'notfound' : 'error');
      });
    return () => { alive = false; };
  }, [id, reloadKey]);

  if (state === 'loading') {
    return (
      <div className="site">
        <SiteHeader settings={settings} go={go} onWhats={() => {}} dark />
        <DetailSkeleton />
      </div>
    );
  }

  if (state === 'notfound') {
    return (
      <div className="site">
        <SiteHeader settings={settings} go={go} onWhats={() => {}} dark />
        <div className="site-container site-notfound">
          <Icon.alert />
          <b>Imóvel não encontrado</b>
          <span className="site-notfound-desc">O imóvel que você procura não existe ou não está mais disponível.</span>
          <button className="site-btn site-btn-gold" onClick={() => go('/site')}>Voltar para o site</button>
        </div>
      </div>
    );
  }

  if (state === 'error' || !p) {
    return (
      <div className="site">
        <SiteHeader settings={settings} go={go} onWhats={() => {}} dark />
        <div className="site-container site-notfound">
          <Icon.alert />
          <b>Não foi possível carregar o imóvel</b>
          <span className="site-notfound-desc">Ocorreu um erro ao buscar os dados do imóvel. Tente novamente.</span>
          <div className="site-notfound-actions">
            <button className="site-btn site-btn-gold" onClick={() => setReloadKey((k) => k + 1)}>Tentar novamente</button>
            <button className="site-btn site-btn-ghost-sm" onClick={() => go('/site')}>Voltar para o site</button>
          </div>
        </div>
      </div>
    );
  }

  const waMsg = `Olá! Tenho interesse no imóvel "${p.title}" (${p.neighborhood}, ${p.city} — ${purposeOf(p)}, ${priceLabel(p)}). Poderia me enviar mais informações?`;
  const onWhats = () => window.open(waLink(settings?.company_whatsapp, waMsg), '_blank');

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return toast.error('Informe seu nome e telefone');
    setSending(true);
    try {
      const notes = [
        `Interesse via site no imóvel "${p.title}" (#${p.id})`,
        form.message ? `Mensagem: ${form.message}` : '',
      ].filter(Boolean).join('\n');
      await api.post('/clients', {
        name: form.name,
        email: form.email,
        phone: form.phone,
        source: 'site',
        type: p.purpose === 'locacao' ? 'locatario' : 'comprador',
        interest_type: p.type,
        region: p.neighborhood,
        notes,
        status: 'novo',
      });
      setSent(true);
      toast.success('Interesse registrado! Um corretor entrará em contato.');
    } catch (err) {
      toast.error(err.message);
    } finally { setSending(false); }
  };

  const specs = [
    { icon: 'ruler', label: 'Área', value: p.area ? `${Number(p.area).toLocaleString('pt-BR')} m²` : '—' },
    { icon: 'bed', label: 'Quartos', value: p.bedrooms || '—' },
    { icon: 'bath', label: 'Banheiros', value: p.bathrooms || '—' },
    { icon: 'car', label: 'Vagas', value: p.parking_spots || '—' },
  ];

  const details = [
    { label: 'Endereço', value: [p.address, p.neighborhood, p.city, p.state].filter(Boolean).join(', ') || '—' },
    { label: 'Finalidade', value: purposeOf(p) },
    { label: 'Status', value: statusLabel(p) },
    { label: 'Condomínio', value: p.condo_fee ? fmtMoney(p.condo_fee) : '—' },
    { label: 'IPTU', value: p.iptu ? fmtMoney(p.iptu) : '—' },
    { label: 'Corretor responsável', value: p.agent_name || '—' },
  ];

  return (
    <div className="site" ref={revealRef}>
      <SiteHeader settings={settings} go={go} onWhats={onWhats} dark />

      <section className="site-detail">
        <div className="site-detail-media" style={mediaStyle(p, p.id || 0)}>
          <div className="site-detail-overlay" />
          <button className="site-btn site-btn-back" onClick={() => go('/site')}><Icon.chevronLeft /> Voltar</button>
          <div className="site-container site-detail-media-inner">
            <div className="site-detail-chips">
              <span className="site-chip site-chip-purpose">{purposeOf(p)}</span>
              <span className="site-chip">{cardType(p)}</span>
              {!!p.featured && <span className="site-chip site-chip-featured"><Icon.star /> Destaque</span>}
            </div>
            <h1 className="site-detail-title">{p.title}</h1>
            <div className="site-detail-loc"><Icon.mapPin /> {[p.neighborhood, p.city, p.state].filter(Boolean).join(' · ')}</div>
          </div>
        </div>

        <div className="site-container site-detail-grid">
          <div className="site-detail-main">
            <PropertyGallery photos={p.images} title={p.title} />

            <div className="site-detail-price reveal-item">
              <span>Valor de {p.purpose === 'locacao' ? 'locação' : 'venda'}</span>
              <b>{priceLabel(p)}</b>
            </div>

            <div className="site-specs reveal-item">
              {specs.map((s) => {
                const Ic = Icon[s.icon];
                return (
                  <div key={s.label} className="site-spec">
                    <Ic />
                    <b>{s.value}</b>
                    <span>{s.label}</span>
                  </div>
                );
              })}
            </div>

            {p.description && (
              <div className="site-block reveal-item">
                <h3>Descrição</h3>
                <p>{p.description}</p>
              </div>
            )}

            {p.amenities?.length > 0 && (
              <div className="site-block reveal-item">
                <h3>Comodidades</h3>
                <div className="site-amenities">
                  {p.amenities.map((a) => <span key={a} className="site-amenity"><span className="site-check-ic site-check-ic-sm"><Icon.check /></span> {AMENITY_MAP[a]?.label || a}</span>)}
                </div>
              </div>
            )}

            <div className="site-block reveal-item">
              <h3>Detalhes do imóvel</h3>
              <div className="site-details-list">
                {details.map((d) => <div key={d.label}><span>{d.label}</span><b>{d.value}</b></div>)}
              </div>
            </div>

            {related.length > 0 && (
              <div className="site-block reveal-item">
                <h3>Imóveis relacionados</h3>
                <div className="site-grid site-grid-3">
                  {related.map((rp, i) => <PropertyCard key={rp.id} p={rp} idx={i} go={go} />)}
                </div>
              </div>
            )}
          </div>

          <aside className="site-sidebar">
            <div className="site-sidebar-card">
              <div className="site-sidebar-head">
                <div className="site-agent-ic"><Icon.whatsapp /></div>
                <div>
                  <b>Interessado neste imóvel?</b>
                  <span>Fale direto com um corretor</span>
                </div>
              </div>
              <button className="site-btn site-btn-whats site-btn-block" onClick={onWhats}>
                <Icon.whatsapp /> Chamar no WhatsApp
              </button>
              <div className="site-sidebar-divider">ou preencha o formulário</div>
              {sent ? (
                <div className="site-success">
                  <div className="site-success-ic"><Icon.check /></div>
                  <b>Interesse registrado!</b>
                  <p>Um corretor entrará em contato em breve para agendar uma visita.</p>
                  <button className="site-btn site-btn-gold" onClick={() => { setSent(false); setForm({ name: '', email: '', phone: '', message: '' }); }}>Enviar outro</button>
                </div>
              ) : (
                <form className="site-form" onSubmit={submit}>
                  <div className="site-form-row">
                    <label>Nome completo *</label>
                    <input className="site-input" value={form.name} onChange={set('name')} placeholder="Seu nome" />
                  </div>
                  <div className="site-form-row">
                    <label>Telefone / WhatsApp *</label>
                <input className="site-input" value={form.phone} onChange={set('phone')} placeholder="(83) 99999-0000" />
                  </div>
                  <div className="site-form-row">
                    <label>E-mail</label>
                    <input className="site-input" type="email" value={form.email} onChange={set('email')} placeholder="voce@email.com" />
                  </div>
                  <div className="site-form-row">
                    <label>Mensagem</label>
                    <textarea className="site-input" rows={3} value={form.message} onChange={set('message')} placeholder="Gostaria de agendar uma visita..." />
                  </div>
                  <button className="site-btn site-btn-gold site-btn-block" disabled={sending} type="submit">
                    {sending ? 'Enviando...' : <><Icon.send /> Enviar interesse</>}
                  </button>
                </form>
              )}
            </div>
          </aside>
        </div>
      </section>

      <SiteFooter settings={settings} go={go} />
    </div>
  );
}

export default function PublicSite({ route, go }) {
  const detailMatch = route.match(/^\/site\/imovel\/(\d+)$/);
  if (detailMatch) return <PropertyDetail id={Number(detailMatch[1])} go={go} />;
  return <SiteHome go={go} />;
}
