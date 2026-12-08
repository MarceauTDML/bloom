import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ExternalLink,
  GraduationCap,
  Grip,
  HelpCircle,
  LogOut,
  Search,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { useDebounce } from '@/hooks/useDebounce';
import { useNotifications } from '@/hooks/useNotifications';
import { AppDispatch } from '@/store';
import { useGetCompaniesQuery } from '@/store/api/companiesApi';
import { openTutorial } from '@/store/slices/uiSlice';
import { ROLE_LABELS, UserRole } from '@/types/enums.types';
import { cn } from '@/utils/cn';
import { formatDateTimeFr } from '@/utils/date.util';
import { getWorkspaceRailItems } from './AppSidebar';

type WorkspaceId = 'pilotage' | 'acquisition' | 'social' | 'clients' | 'ventes' | 'delivery' | 'admin';

interface HorizontalNavTab {
  spaceId: WorkspaceId;
  label: string;
  to: string;
  roles: readonly UserRole[];
}

const HORIZONTAL_TABS: readonly HorizontalNavTab[] = [
  { spaceId: 'pilotage', label: 'Tableau de bord', to: '/dashboard', roles: ['ADMIN', 'SALES', 'MARKETING', 'DELIVERY'] },
  { spaceId: 'acquisition', label: 'Leads entrants', to: '/acquisition/leads', roles: ['ADMIN', 'MARKETING', 'SALES'] },
  { spaceId: 'acquisition', label: 'Campagnes', to: '/acquisition/campaigns', roles: ['ADMIN', 'MARKETING', 'SALES', 'DELIVERY'] },
  { spaceId: 'social', label: 'Dossiers clients', to: '/social/overview', roles: ['ADMIN', 'MARKETING', 'SALES', 'DELIVERY'] },
  { spaceId: 'social', label: 'Publications', to: '/social/publications', roles: ['ADMIN', 'MARKETING', 'SALES', 'DELIVERY'] },
  { spaceId: 'social', label: 'Campagnes & Analyses', to: '/social/campaigns', roles: ['ADMIN', 'MARKETING', 'SALES', 'DELIVERY'] },
  { spaceId: 'social', label: 'Liens & Staging', to: '/social/staging', roles: ['ADMIN', 'MARKETING', 'SALES', 'DELIVERY'] },
  { spaceId: 'clients', label: 'Entreprises', to: '/crm/companies', roles: ['ADMIN', 'SALES', 'MARKETING', 'DELIVERY'] },
  { spaceId: 'clients', label: 'Contacts', to: '/crm/contacts', roles: ['ADMIN', 'SALES', 'MARKETING', 'DELIVERY'] },
  { spaceId: 'ventes', label: 'Pipeline', to: '/sales/pipeline', roles: ['ADMIN', 'SALES', 'DELIVERY'] },
  { spaceId: 'delivery', label: 'Projets', to: '/delivery/projects', roles: ['ADMIN', 'DELIVERY', 'MARKETING', 'SALES'] },
  { spaceId: 'delivery', label: 'Tickets', to: '/delivery/tickets', roles: ['ADMIN', 'DELIVERY', 'SALES'] },
  { spaceId: 'delivery', label: 'Contrats', to: '/retention/contracts', roles: ['ADMIN', 'SALES', 'MARKETING', 'DELIVERY'] },
  { spaceId: 'admin', label: 'Import CSV', to: '/admin/import', roles: ['ADMIN', 'MARKETING', 'SALES'] },
  { spaceId: 'admin', label: 'Utilisateurs', to: '/admin/users', roles: ['ADMIN'] },
  { spaceId: 'admin', label: 'Audit Logs', to: '/admin/audit-logs', roles: ['ADMIN'] },
];

const WORKSPACE_TITLES: Record<WorkspaceId, string> = {
  pilotage: 'Pilotage',
  acquisition: 'Acquisition',
  social: 'Social & Ads',
  clients: 'Clients 360°',
  ventes: 'Ventes',
  delivery: 'Delivery & Fidélisation',
  admin: 'Administration',
};

function resolveActiveSpaceId(pathname: string): WorkspaceId {
  if (pathname.startsWith('/acquisition')) return 'acquisition';
  if (pathname.startsWith('/social')) return 'social';
  if (pathname.startsWith('/crm')) return 'clients';
  if (pathname.startsWith('/sales')) return 'ventes';
  if (pathname.startsWith('/delivery') || pathname.startsWith('/retention')) {
    return 'delivery';
  }
  if (pathname.startsWith('/admin')) return 'admin';
  return 'pilotage';
}

export function AppHeader() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { unreadCount, notifications, markRead, markAllRead } = useNotifications();
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 250);

  const searchQuery = useGetCompaniesQuery(
    { page: 1, limit: 6, search: debouncedSearch },
    { skip: debouncedSearch.trim().length < 2 }
  );

  if (!user) return null;

  const initials = `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();
  const activeSpaceId = resolveActiveSpaceId(location.pathname);
  const activeSpaceTitle = WORKSPACE_TITLES[activeSpaceId];
  const visibleTabs = HORIZONTAL_TABS.filter(
    (tab) => tab.spaceId === activeSpaceId && tab.roles.includes(user.role)
  );
  const railSpaces = getWorkspaceRailItems(user.role);

  return (
    <header className="sticky top-0 z-30 bg-white shadow-xs">
      {/* 1. Barre utilitaire globale (recherche centrée + actions droite) */}
      <div className="flex h-12 items-center justify-between gap-4 border-b border-[#E5E5E5] px-4 sm:px-6">
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-sm font-bold tracking-tight text-[#032D60]">Bloom</span>
          <span className="hidden rounded bg-[#EEF4FF] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#014486] sm:inline-block">
            {ROLE_LABELS[user.role]}
          </span>
        </div>

        {/* Recherche globale centrée façon Salesforce Lightning */}
        <div data-tour="global-search" className="relative mx-auto w-full max-w-lg">
          <Search className="pointer-events-none absolute left-3 top-2 h-4 w-4 text-[#5C5C5C]" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher une entreprise, un compte client..."
            className="h-8 rounded-md border-[#D8D8D8] bg-[#F8F9FA] pl-9 text-xs focus:bg-white"
          />
          {debouncedSearch.trim().length >= 2 && searchQuery.data && (
            <div className="absolute left-0 right-0 top-9 z-50 rounded-lg border border-[#E5E5E5] bg-white p-1 shadow-lg">
              {searchQuery.data.data.length === 0 ? (
                <p className="px-3 py-2 text-xs text-[#5C5C5C]">Aucune entreprise trouvée.</p>
              ) : (
                searchQuery.data.data.map((company) => (
                  <button
                    key={company.id}
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      navigate(`/crm/companies/${company.id}`);
                    }}
                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs hover:bg-[#F3F8FE]"
                  >
                    <span className="font-semibold text-[#181818]">{company.name}</span>
                    <Badge variant={company.isClient ? 'success' : 'secondary'}>
                      {company.isClient ? 'Client' : 'Prospect'}
                    </Badge>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Utilitaires droite : Formulaire Public Démo + Aide/Visite guidée + Notifications + Profil */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/capture-lead"
            className="hidden items-center gap-1 rounded-md border border-[#E5E5E5] bg-[#FAFAFB] px-2.5 py-1 text-[11px] font-medium text-[#444444] transition hover:border-[#0176D3] hover:text-[#0176D3] xl:inline-flex"
          >
            <ExternalLink className="h-3 w-3" />
            Formulaire Public Démo
          </Link>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            data-tour="header-help"
            onClick={() => dispatch(openTutorial())}
            title="Visite guidée"
            aria-label="Visite guidée"
            className="h-8 w-8 text-[#444444] hover:bg-[#EEF4FF] hover:text-[#0176D3]"
          >
            <HelpCircle className="h-4 w-4" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative h-8 w-8 text-[#444444]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#BA0517] px-1 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <div className="flex items-center justify-between px-2.5 py-1.5">
                <span className="text-xs font-semibold">Notifications ({unreadCount} non lues)</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllRead()}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0176D3] hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Tout lire
                  </button>
                )}
              </div>
              <DropdownMenuSeparator />
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-[#5C5C5C]">
                    Aucune notification.
                  </p>
                ) : (
                  notifications.map((notif) => (
                    <DropdownMenuItem
                      key={notif.id}
                      onClick={() => {
                        if (!notif.isRead) {
                          void markRead(notif.id);
                        }
                        if (notif.actionUrl) {
                          navigate(notif.actionUrl);
                        }
                      }}
                      className="flex flex-col items-start gap-1 py-2.5"
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#181818]">{notif.title}</span>
                        {!notif.isRead && <span className="h-2 w-2 rounded-full bg-[#0176D3]" />}
                      </div>
                      <p className="line-clamp-2 text-xs text-[#5C5C5C]">{notif.message}</p>
                      <span className="text-[10px] text-[#767676]">
                        {formatDateTimeFr(notif.createdAt)}
                      </span>
                    </DropdownMenuItem>
                  ))
                )}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex h-8 items-center gap-2 px-1.5">
                <Avatar className="h-7 w-7">
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <span className="hidden text-xs font-medium text-[#181818] md:inline">
                  {user.firstName} {user.lastName}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <p className="text-sm font-semibold text-[#181818]">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-xs font-normal text-[#5C5C5C]">{user.jobTitle}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => dispatch(openTutorial())}>
                <GraduationCap className="h-4 w-4 text-[#0176D3]" />
                Relancer le tutoriel
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/capture-lead')}>
                <ExternalLink className="h-4 w-4 text-[#0176D3]" />
                Formulaire Public Démo
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={async () => {
                  await logout();
                  navigate('/login');
                }}
                className="text-[#BA0517] focus:text-[#BA0517]"
              >
                <LogOut className="h-4 w-4" />
                Déconnexion
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* 2. Barre de navigation secondaire horizontale (App Launcher 9 points + Espace actif + Onglets) */}
      <div className="flex h-11 items-center gap-3 border-b border-[#E5E5E5] bg-white px-4 sm:px-6">
        <div className="flex shrink-0 items-center gap-2.5 pr-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="App Launcher"
                className="flex h-7 w-7 items-center justify-center rounded-md text-[#5C5C5C] transition hover:bg-[#EEF4FF] hover:text-[#0176D3]"
              >
                <Grip className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60">
              <DropdownMenuLabel>Espaces Bloom Lightning</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {railSpaces.main.map((space) => {
                const Icon = space.icon;
                return (
                  <DropdownMenuItem key={space.id} onClick={() => navigate(space.to)}>
                    <Icon className="h-4 w-4 text-[#0176D3]" />
                    <span>{space.label}</span>
                  </DropdownMenuItem>
                );
              })}
              {railSpaces.admin && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate(railSpaces.admin!.to)}>
                    <railSpaces.admin.icon className="h-4 w-4 text-[#0176D3]" />
                    <span>{railSpaces.admin.label}</span>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <span className="text-[14px] font-bold tracking-tight text-[#181818]">
            {activeSpaceTitle}
          </span>
          <span className="h-4 w-px bg-[#E5E5E5]" />
        </div>

        <nav
          className="flex h-full flex-1 items-center gap-1 overflow-x-auto"
          aria-label="Navigation principale"
        >
          {visibleTabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                cn(
                  'inline-flex h-full shrink-0 items-center border-b-[3px] px-3 text-[12.5px] font-medium transition-colors',
                  isActive
                    ? 'border-[#0176D3] bg-[#F3F8FE]/70 font-semibold text-[#0176D3]'
                    : 'border-transparent text-[#444444] hover:border-[#C9DDFB] hover:text-[#0176D3]'
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
