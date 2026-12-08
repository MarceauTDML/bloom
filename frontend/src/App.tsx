import { Provider } from 'react-redux';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppRouter } from '@/routes/AppRouter';
import { store } from '@/store';

export function App() {
  return (
    <Provider store={store}>
      <TooltipProvider>
        <AppRouter />
        <Toaster />
      </TooltipProvider>
    </Provider>
  );
}

export default App;
