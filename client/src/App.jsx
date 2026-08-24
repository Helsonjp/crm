import { useEffect, useState, useMemo, Suspense, lazy } from 'react';
import { Layout } from './components/Layout.jsx';
import { Loading } from './components/ui.jsx';
import { api } from './api.js';
import { useApp } from './components/context.jsx';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Leads = lazy(() => import('./pages/Leads.jsx'));
const Pipeline = lazy(() => import('./pages/Pipeline.jsx'));
const Properties = lazy(() => import('./pages/Properties.jsx'));
const Owners = lazy(() => import('./pages/Owners.jsx'));
const Tasks = lazy(() => import('./pages/Tasks.jsx'));
const Visits = lazy(() => import('./pages/Visits.jsx'));
const Proposals = lazy(() => import('./pages/Proposals.jsx'));
const Leases = lazy(() => import('./pages/Leases.jsx'));
const Commissions = lazy(() => import('./pages/Commissions.jsx'));
const Documents = lazy(() => import('./pages/Documents.jsx'));
const Marketing = lazy(() => import('./pages/Marketing.jsx'));
const Reports = lazy(() => import('./pages/Reports.jsx'));
const Messages = lazy(() => import('./pages/Messages.jsx'));
const SettingsPage = lazy(() => import('./pages/Settings.jsx'));
const PublicSite = lazy(() => import('./site/PublicSite.jsx'));

const ROUTES = {
  '/': { page: Dashboard, title: 'Dashboard' },
  '/leads': { page: Leads, title: 'Leads' },
  '/pipeline': { page: Pipeline, title: 'Funil de Vendas' },
  '/imoveis': { page: Properties, title: 'Imóveis' },
  '/proprietarios': { page: Owners, title: 'Proprietários' },
  '/tarefas': { page: Tasks, title: 'Tarefas' },
  '/visitas': { page: Visits, title: 'Visitas' },
  '/propostas': { page: Proposals, title: 'Propostas' },
  '/locacoes': { page: Leases, title: 'Locações' },
  '/comissoes': { page: Commissions, title: 'Comissões' },
  '/documentos': { page: Documents, title: 'Documentos' },
  '/marketing': { page: Marketing, title: 'Marketing' },
  '/relatorios': { page: Reports, title: 'Relatórios' },
  '/comunicacao': { page: Messages, title: 'Comunicação' },
  '/configuracoes': { page: SettingsPage, title: 'Configurações' },
};

function parseHash() {
  const h = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, query] = h.split('?');
  const path = pathPart.split('#')[0];
  const params = new URLSearchParams(query || '');
  return { path, params };
}

export default function App() {
  const [route, setRoute] = useState(() => parseHash().path);
  const [qs, setQs] = useState(() => parseHash().params);
  const { setSettings, setUsers, setCurrentUser, setNotifUnread } = useApp();

  useEffect(() => {
    const onHash = () => {
      const { path, params } = parseHash();
      setRoute(path);
      setQs(params);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    api.settings().then(setSettings).catch(() => {});
    api.get('/users').then((d) => setUsers(d.data)).catch(() => {});
    api.notifications().then((d) => setNotifUnread(d.unread)).catch(() => {});
    try {
      const saved = localStorage.getItem('crm_current_user');
      if (saved) setCurrentUser(JSON.parse(saved));
    } catch { /* ignore */ }
  }, [setSettings, setUsers, setCurrentUser, setNotifUnread]);

  const go = (to) => { window.location.hash = to; };
  const pageKey = useMemo(() => route + qs.toString(), [route, qs]);

  if (route === '/site' || route.startsWith('/site/')) {
    return (
      <Suspense fallback={<Loading />}>
        <PublicSite key={pageKey} route={route} go={go} />
      </Suspense>
    );
  }

  const spec = ROUTES[route] || ROUTES['/'];
  const Page = spec.page;

  return (
    <Layout route={route} go={go} pageTitle={spec.title}>
      <Suspense fallback={<Loading />}>
        <Page key={pageKey} qs={qs} go={go} />
      </Suspense>
    </Layout>
  );
}
