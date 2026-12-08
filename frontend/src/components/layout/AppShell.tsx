import { Outlet } from 'react-router-dom';
import { AssistantChatbot } from '@/components/shared/AssistantChatbot';
import { OnboardingTutorial } from '@/components/shared/OnboardingTutorial';
import { AppHeader } from './AppHeader';
import { AppSidebar } from './AppSidebar';

export function AppShell() {
  return (
    <div className="flex min-h-screen bg-[#F3F3F3]">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-[1440px]">
            <Outlet />
          </div>
        </main>
      </div>
      <OnboardingTutorial />
      <AssistantChatbot />
    </div>
  );
}
