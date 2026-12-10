import { useDispatch, useSelector } from 'react-redux';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  GraduationCap,
  Grip,
  HelpCircle,
  LogOut,
  Moon,
  Sun,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { AppDispatch, RootState } from '@/store';
import { openTutorial, toggleTheme } from '@/store/slices/uiSlice';
import { toggleThemeWithCircle } from '@/utils/themeTransition';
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

/**
 * Sous-onglets affichés uniquement sur les modules multi-vues non refondus
 * (Réseaux sociaux & Publicité, Delivery & Fidélisation, Administration).
 */
const LEGACY_HORIZONTAL_TABS: readonly HorizontalNavTab[] = [
  { spaceId: 'social', label: 'Dossiers clients', to: '/social/overview', roles: ['ADMIN', 'MARKETING', 'SALES', 'DELIVERY'] },
  { spaceId: 'social', label: 'Publications', to: '/social/publications', roles: ['ADMIN', 'MARKETING', 'SALES', 'DELIVERY'] },
  { spaceId: 'social', label: 'Campagnes & Analyses', to: '/social/campaigns', roles: ['ADMIN', 'MARKETING', 'SALES', 'DELIVERY'] },
  { spaceId: 'social', label: 'Liens & Staging', to: '/social/staging', roles: ['ADMIN', 'MARKETING', 'SALES', 'DELIVERY'] },
  { spaceId: 'delivery', label: 'Projets', to: '/delivery/projects', roles: ['ADMIN', 'DELIVERY', 'MARKETING', 'SALES'] },
  { spaceId: 'delivery', label: 'Tickets', to: '/delivery/tickets', roles: ['ADMIN', 'DELIVERY', 'SALES'] },
  { spaceId: 'delivery', label: 'Contrats', to: '/retention/contracts', roles: ['ADMIN', 'SALES', 'MARKETING', 'DELIVERY'] },
  { spaceId: 'admin', label: 'Import CSV', to: '/admin/import', roles: ['ADMIN', 'MARKETING', 'SALES'] },
  { spaceId: 'admin', label: 'Utilisateurs', to: '/admin/users', roles: ['ADMIN'] },
  { spaceId: 'admin', label: 'Audit Logs', to: '/admin/audit-logs', roles: ['ADMIN'] },
];

const WORKSPACE_TITLES: Record<WorkspaceId, string> = {
  pilotage: 'Tableau de bord',
  acquisition: 'Acquisition',
  social: 'Réseaux sociaux & Publicité',
  clients: 'Clients & Contacts',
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

export function TopUtilityActions() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { unreadCount, notifications, markRead, markAllRead } = useNotifications();
  const theme = useSelector((state: RootState) => state.ui.theme);

  if (!user) return null;

  const initials = `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={(e) => toggleThemeWithCircle(e, () => dispatch(toggleTheme()))}
        title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
        aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
        className="h-9 w-9 rounded-full text-[#172641] hover:bg-[#EAF0FF] hover:text-[#254FBB]"
      >
        {theme === 'dark' ? (
          <Sun className="h-[18px] w-[18px]" />
        ) : (
          <Moon className="h-[18px] w-[18px]" />
        )}
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        data-tour="header-help"
        onClick={() => dispatch(openTutorial())}
        title="Visite guidée"
        aria-label="Visite guidée"
        className="h-9 w-9 rounded-full text-[#172641] hover:bg-[#EAF0FF] hover:text-[#254FBB]"
      >
        <HelpCircle className="h-[18px] w-[18px]" />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="relative h-9 w-9 rounded-full text-[#172641] hover:bg-[#EAF0FF] hover:text-[#254FBB]"
            aria-label="Notifications"
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#A12D42] px-1 text-[10px] font-bold text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <div className="flex items-center justify-between px-2.5 py-1.5">
            <span className="text-xs font-semibold text-[#172641]">
              Notifications ({unreadCount} non lues)
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#254FBB] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Tout lire
              </button>
            )}
          </div>
          <DropdownMenuSeparator />
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-[#51617A]">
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
                    <span className="text-xs font-semibold text-[#172641]">{notif.title}</span>
                    {!notif.isRead && <span className="h-2 w-2 rounded-full bg-[#254FBB]" />}
                  </div>
                  <p className="line-clamp-2 text-xs text-[#51617A]">{notif.message}</p>
                  <span className="text-[10px] text-[#64738B]">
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
          <Button
            variant="ghost"
            className="flex h-10 items-center gap-2.5 rounded-full px-2 hover:bg-white/80"
          >
            <Avatar className="h-9 w-9 border border-[#DFE6F0]">
              <AvatarFallback className="bg-[#EAF0FF] text-xs font-bold text-[#254FBB]">
                {initials}
              </AvatarFallback>
            </Avatar>
            <span className="hidden text-[13.5px] font-medium text-[#172641] sm:inline">
              {ROLE_LABELS[user.role]}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            <p className="text-xs font-semibold text-[#172641]">
              {user.firstName} {user.lastName}
            </p>
            <p className="text-[11px] font-normal text-[#51617A]">{user.email}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => dispatch(openTutorial())}>
            <GraduationCap className="mr-2 h-4 w-4 text-[#254FBB]" />
            Relancer la visite guidée
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => toggleThemeWithCircle(e, () => dispatch(toggleTheme()))}>
            {theme === 'dark' ? (
              <Sun className="mr-2 h-4 w-4 text-[#254FBB]" />
            ) : (
              <Moon className="mr-2 h-4 w-4 text-[#254FBB]" />
            )}
            {theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => void logout()} className="text-[#A12D42]">
            <LogOut className="mr-2 h-4 w-4" />
            Se déconnecter
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function AppHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  if (!user) return null;

  const activeSpaceId = resolveActiveSpaceId(location.pathname);
  const visibleTabs = LEGACY_HORIZONTAL_TABS.filter(
    (tab) => tab.spaceId === activeSpaceId && tab.roles.includes(user.role)
  );
  const isUntouchedMultiTabSection = visibleTabs.length > 0;
  const railSpaces = getWorkspaceRailItems(user.role);

  // Sur les pages refondues (Tableau de bord, Acquisition, Clients & Contacts, Ventes),
  // pas de barre blanche Salesforce : uniquement un bouton mobile + actions utilitaires sur mobile/pages sans utilitaires intégrés.
  if (!isUntouchedMultiTabSection) {
    return (
      <header className="sticky top-0 z-20 flex h-12 items-center justify-between border-b border-[#DFE6F0] bg-[#F3F6FB]/95 px-4 backdrop-blur-xs md:hidden">
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-[#172641]" aria-label="Menu">
                <Grip className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel className="text-xs text-[#51617A]">Navigation</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {railSpaces.main.map((space) => {
                const Icon = space.icon;
                return (
                  <DropdownMenuItem key={space.id} onClick={() => navigate(space.to)}>
                    <Icon className="mr-2 h-4 w-4 text-[#254FBB]" />
                    {space.label}
                  </DropdownMenuItem>
                );
              })}
              {railSpaces.admin && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate(railSpaces.admin!.to)}>
                    <railSpaces.admin.icon className="mr-2 h-4 w-4 text-[#172641]" />
                    {railSpaces.admin.label}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <span className="text-sm font-bold text-[#172641]">
            {WORKSPACE_TITLES[activeSpaceId]}
          </span>
        </div>
        <TopUtilityActions />
      </header>
    );
  }

  // Sur les modules multi-vues (Réseaux sociaux & Publicité, Delivery & Fidélisation, Administration),
  // barre légère intégrée au fond #F3F6FB avec onglets segmentés façon Marie + utilitaires droite.
  return (
    <header className="sticky top-0 z-30 border-b border-[#DFE6F0]/80 bg-[#F3F6FB]/95 backdrop-blur-xs">
      <div className="mx-auto flex h-14 max-w-[1260px] items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3 overflow-x-auto">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 text-[#172641] md:hidden"
                aria-label="Menu"
              >
                <Grip className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              {railSpaces.main.map((space) => {
                const Icon = space.icon;
                return (
                  <DropdownMenuItem key={space.id} onClick={() => navigate(space.to)}>
                    <Icon className="mr-2 h-4 w-4 text-[#254FBB]" />
                    {space.label}
                  </DropdownMenuItem>
                );
              })}
              {railSpaces.admin && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate(railSpaces.admin!.to)}>
                    <railSpaces.admin.icon className="mr-2 h-4 w-4 text-[#172641]" />
                    {railSpaces.admin.label}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <nav
            className="inline-flex items-center gap-1 rounded-[9px] bg-[#E8EEF6] p-1"
            aria-label="Sous-navigation"
          >
            {visibleTabs.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                className={({ isActive }) =>
                  cn(
                    'flex shrink-0 items-center rounded-[7px] px-3 py-1.5 text-[12.5px] font-semibold transition-all',
                    isActive
                      ? 'bg-white text-[#254FBB] shadow-xs'
                      : 'text-[#51617A] hover:text-[#172641]'
                  )
                }
              >
                {tab.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <TopUtilityActions />
      </div>
    </header>
  );
}
