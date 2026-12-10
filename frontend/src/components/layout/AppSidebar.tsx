import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import type { ComponentType } from 'react';
import { PanelLeftClose, PanelLeftOpen, ShieldCheck, Sparkles } from 'lucide-react';
import {
  AcquisitionIcon,
  ClientsIcon,
  DashboardIcon,
  DeliveryIcon,
  SalesIcon,
  SocialIcon,
} from './NavIcons';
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
  icon: ComponentType<{ className?: string }>;
  roles: readonly UserRole[];
}

export function getWorkspaceRailItems(role: UserRole): {
  main: WorkspaceRailItem[];
  admin: WorkspaceRailItem | null;
} {
  const allMain: WorkspaceRailItem[] = [
    {
      id: 'pilotage',
      label: 'Tableau de bord',
      to: '/dashboard',
      matchPrefixes: ['/dashboard'],
      icon: DashboardIcon,
      roles: ['ADMIN', 'SALES', 'MARKETING', 'DELIVERY'],
    },
    {
      id: 'acquisition',
      label: 'Acquisition',
      to: role === 'DELIVERY' ? '/acquisition/campaigns' : '/acquisition/leads',
      matchPrefixes: ['/acquisition'],
      icon: AcquisitionIcon,
      roles: ['ADMIN', 'MARKETING', 'SALES', 'DELIVERY'],
    },
    {
      id: 'social',
      label: 'Réseaux sociaux & Publicité',
      to: '/social/overview',
      matchPrefixes: ['/social'],
      icon: SocialIcon,
      roles: ['ADMIN', 'MARKETING', 'SALES', 'DELIVERY'],
    },
    {
      id: 'clients',
      label: 'Clients & Contacts',
      to: '/crm/companies',
      matchPrefixes: ['/crm'],
      icon: ClientsIcon,
      roles: ['ADMIN', 'SALES', 'MARKETING', 'DELIVERY'],
    },
    {
      id: 'ventes',
      label: 'Ventes',
      to: '/sales/pipeline',
      matchPrefixes: ['/sales'],
      icon: SalesIcon,
      roles: ['ADMIN', 'SALES', 'DELIVERY'],
    },
    {
      id: 'delivery',
      label: 'Delivery & Fidélisation',
      to: '/delivery/projects',
      matchPrefixes: ['/delivery', '/retention'],
      icon: DeliveryIcon,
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
          // same left padding in both states so the icon never shifts while the rail animates
          'flex h-[42px] shrink-0 items-center gap-3 overflow-hidden rounded-[10px] px-[15px] text-left transition-colors',
          collapsed ? 'w-12' : 'w-full',
          active
            ? 'bg-[#3B4E72] font-semibold text-white'
            : 'font-medium text-[#D6E1F2] hover:bg-white/10 hover:text-white'
        )}
      >
        <Icon className="h-[18px] w-[18px] shrink-0" />
        {!collapsed && <span className="line-clamp-2 min-w-[150px] text-[13.5px] leading-tight">{item.label}</span>}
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
        'sticky top-0 hidden h-screen shrink-0 flex-col justify-between bg-[#192D55] py-5 text-white transition-all duration-200 md:flex',
        collapsed ? 'w-[72px] items-center px-3' : 'w-[230px] px-3'
      )}
    >
      {/* Haut : Logo + Navigation principale */}
      <div className={cn('flex min-h-0 flex-1 flex-col gap-5', collapsed && 'items-center')}>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className={cn(
            'flex shrink-0 items-center rounded-[10px] transition',
            collapsed ? 'h-10 w-10 justify-center' : 'gap-3 px-1.5 py-0.5 hover:bg-white/5'
          )}
          aria-label="Bloom CRM"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#4275C6] text-white">
            <Sparkles className="h-5 w-5" />
          </span>
          {!collapsed && (
            <div className="min-w-0 text-left">
              <p className="truncate text-[15px] font-bold leading-tight text-white">Bloom CRM</p>
              <p className="mt-0.5 truncate text-[12px] font-medium text-[#A8D5F5]">
                {ROLE_LABELS[user.role]}
              </p>
            </div>
          )}
        </button>

        <div className={cn('h-px shrink-0 bg-white/10', collapsed ? 'w-8' : 'w-full')} />

        <nav
          className={cn(
            'min-h-0 flex-1 space-y-1 overflow-y-auto',
            collapsed ? 'flex flex-col items-center' : 'w-full'
          )}
          aria-label="Navigation principale"
        >
          {main.map(renderNavButton)}
        </nav>
      </div>

      {/* Bas : Administration + Bouton Réduire le menu */}
      <div
        className={cn(
          'flex shrink-0 flex-col gap-2 border-t border-white/10 pt-4',
          collapsed ? 'items-center' : 'w-full'
        )}
      >
        {admin && renderNavButton(admin)}

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => dispatch(toggleSidebar())}
              aria-label={collapsed ? 'Déplier le menu' : 'Réduire le menu'}
              className={cn(
                'flex h-10 items-center rounded-[10px] border border-[#7288AB]/50 text-[#E6EEF9] transition-colors hover:bg-white/10 hover:text-white',
                collapsed ? 'w-11 justify-center' : 'w-full gap-2.5 px-3 text-left'
              )}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4 shrink-0" />
              ) : (
                <>
                  <PanelLeftClose className="h-4 w-4 shrink-0" />
                  <span className="truncate text-[13px] font-medium">Réduire le menu</span>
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
