import { Outlet } from 'react-router-dom';
import { AssistantChatbot } from '@/components/shared/AssistantChatbot';
import { OnboardingTutorial } from '@/components/shared/OnboardingTutorial';
import { AppHeader } from './AppHeader';
import { AppSidebar } from './AppSidebar';

export function AppShell() {
  return (
    <div className="flex min-h-screen bg-[#F3F6FB] text-[#172641]">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <main className="flex-1 px-5 py-6 sm:px-8 sm:py-7">
          <div className="mx-auto max-w-[1260px]">
            <Outlet />
          </div>
        </main>
      </div>
      <OnboardingTutorial />
      <AssistantChatbot />
    </div>
  );
}
