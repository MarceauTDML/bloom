import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  FolderKanban,
  KanbanSquare,
  LayoutDashboard,
  Megaphone,
  PanelLeftClose,
  PanelLeftOpen,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/hooks/useAuth';
import { AppDispatch, RootState } from '@/store';
import { toggleSidebar } from '@/store/slices/uiSlice';
import { ROLE_LABELS, UserRole } from '@/types/enums.types';
import { cn } from '@/utils/cn';

interface WorkspaceRailItem {
  id: string;
  label: string;
  to: string;
  matchPrefixes: readonly string[];
  icon: typeof LayoutDashboard;
  roles: readonly UserRole[];
}

export function getWorkspaceRailItems(role: UserRole): {
  main: WorkspaceRailItem[];
  admin: WorkspaceRailItem | null;
} {
  const allMain: WorkspaceRailItem[] = [
    {
      id: 'pilotage',
      label: 'Pilotage',
      to: '/dashboard',
      matchPrefixes: ['/dashboard'],
      icon: LayoutDashboard,
      roles: ['ADMIN', 'SALES', 'MARKETING', 'DELIVERY'],
    },
    {
      id: 'acquisition',
      label: 'Acquisition',
      to: role === 'DELIVERY' ? '/acquisition/campaigns' : '/acquisition/leads',
      matchPrefixes: ['/acquisition'],
      icon: Megaphone,
      roles: ['ADMIN', 'MARKETING', 'SALES', 'DELIVERY'],
    },
    {
      id: 'social',
      label: 'Social & Ads',
      to: '/social/overview',
      matchPrefixes: ['/social'],
      icon: Share2,
      roles: ['ADMIN', 'MARKETING', 'SALES', 'DELIVERY'],
    },
    {
      id: 'clients',
      label: 'Clients 360°',
      to: '/crm/companies',
      matchPrefixes: ['/crm'],
      icon: Building2,
      roles: ['ADMIN', 'SALES', 'MARKETING', 'DELIVERY'],
    },
    {
      id: 'ventes',
      label: 'Ventes',
      to: '/sales/pipeline',
      matchPrefixes: ['/sales'],
      icon: KanbanSquare,
      roles: ['ADMIN', 'SALES', 'DELIVERY'],
    },
    {
      id: 'delivery',
      label: 'Delivery & Fidélisation',
      to: '/delivery/projects',
      matchPrefixes: ['/delivery', '/retention'],
      icon: FolderKanban,
      roles: ['ADMIN', 'DELIVERY', 'SALES', 'MARKETING'],
    },
  ];
  const main = allMain.filter((item) => item.roles.includes(role));

  const adminRoles: readonly UserRole[] = ['ADMIN', 'MARKETING', 'SALES'];
  const admin: WorkspaceRailItem | null = adminRoles.includes(role)
    ? {
        id: 'admin',
        label: role === 'ADMIN' ? 'Administration' : 'Import CSV',
        to: role === 'ADMIN' ? '/admin/users' : '/admin/import',
        matchPrefixes: ['/admin'],
        icon: ShieldCheck,
        roles: adminRoles,
      }
    : null;

  return { main, admin };
}

export function AppSidebar() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const collapsed = useSelector((state: RootState) => state.ui.sidebarCollapsed);

  if (!user) return null;

  const { main, admin } = getWorkspaceRailItems(user.role);

  const isItemActive = (item: WorkspaceRailItem) =>
    item.matchPrefixes.some((prefix) => location.pathname.startsWith(prefix));

  const renderNavButton = (item: WorkspaceRailItem) => {
    const Icon = item.icon;
    const active = isItemActive(item);

    const button = (
      <button
        type="button"
        data-tour={`nav-${item.id}`}
        onClick={() => navigate(item.to)}
        aria-label={item.label}
        className={cn(
          'relative flex h-10 items-center rounded-lg transition-colors',
          collapsed ? 'w-11 justify-center' : 'w-full gap-3 px-3 text-left',
          active
            ? 'bg-white/15 text-white font-semibold'
            : 'text-slate-300 hover:bg-white/10 hover:text-white'
        )}
      >
        {active && (
          <span
            className={cn(
              'absolute h-6 w-1 rounded-r-full bg-[#1B96FF]',
              collapsed ? '-left-2.5' : '-left-3'
            )}
          />
        )}
        <Icon className="h-5 w-5 shrink-0" />
        {!collapsed && <span className="truncate text-[13px]">{item.label}</span>}
      </button>
    );

    if (!collapsed) {
      return <div key={item.id}>{button}</div>;
    }

    return (
      <Tooltip key={item.id}>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent side="right">{item.label}</TooltipContent>
      </Tooltip>
    );
  };

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-screen shrink-0 flex-col justify-between bg-[#032D60] py-3 text-white shadow-sm transition-all duration-200 md:flex',
        collapsed ? 'w-16 items-center px-2.5' : 'w-56 px-3'
      )}
    >
      {/* Haut : Logo + Espaces métiers */}
      <div className={cn('flex min-h-0 flex-1 flex-col gap-3', collapsed && 'items-center')}>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className={cn(
            'flex shrink-0 items-center rounded-lg transition',
            collapsed ? 'h-10 w-10 justify-center bg-[#0176D3] hover:bg-[#1B96FF]' : 'gap-2.5 px-1 py-1 hover:bg-white/5'
          )}
          aria-label="Bloom CRM"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0176D3] text-white shadow-xs">
            <Sparkles className="h-5 w-5" />
          </span>
          {!collapsed && (
            <div className="min-w-0 text-left">
              <p className="truncate text-sm font-bold leading-tight text-white">Bloom CRM</p>
              <p className="truncate text-[11px] text-sky-300">{ROLE_LABELS[user.role]}</p>
            </div>
          )}
        </button>

        <div className={cn('h-px shrink-0 bg-white/15', collapsed ? 'w-8' : 'w-full')} />

        <nav
          className={cn(
            'min-h-0 flex-1 space-y-1.5 overflow-y-auto',
            collapsed ? 'flex flex-col items-center' : 'w-full'
          )}
          aria-label="Espaces métiers"
        >
          {main.map(renderNavButton)}
        </nav>
      </div>

      {/* Bas : Admin + Bouton plier/déplier */}
      <div
        className={cn(
          'flex shrink-0 flex-col gap-1.5 border-t border-white/15 pt-3',
          collapsed ? 'items-center' : 'w-full'
        )}
      >
        {admin && renderNavButton(admin)}

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => dispatch(toggleSidebar())}
              aria-label={collapsed ? 'Déplier la sidebar' : 'Plier la sidebar'}
              className={cn(
                'flex h-9 items-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white',
                collapsed ? 'w-11 justify-center' : 'w-full gap-3 px-3 text-left'
              )}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4 shrink-0" />
              ) : (
                <>
                  <PanelLeftClose className="h-4 w-4 shrink-0" />
                  <span className="truncate text-xs font-medium">Plier le menu</span>
                </>
              )}
            </button>
          </TooltipTrigger>
          {collapsed && <TooltipContent side="right">Déplier le menu</TooltipContent>}
        </Tooltip>
      </div>
    </aside>
  );
}
