import { useEffect } from 'react';
import { Provider, useSelector } from 'react-redux';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppRouter } from '@/routes/AppRouter';
import { RootState, store } from '@/store';
import { applyThemeToDocument } from '@/store/slices/uiSlice';

function ThemeSynchronizer() {
  const theme = useSelector((state: RootState) => state.ui.theme);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  return null;
}

export function App() {
  return (
    <Provider store={store}>
      <ThemeSynchronizer />
      <TooltipProvider>
        <AppRouter />
        <Toaster />
      </TooltipProvider>
    </Provider>
  );
}

export default App;
