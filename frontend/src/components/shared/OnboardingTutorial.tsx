import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TUTORIAL_BY_ROLE, TutorialPlacement } from '@/data/tutorialSteps';
import { useAuth } from '@/hooks/useAuth';
import { AppDispatch, RootState } from '@/store';
import { closeTutorial, openTutorial, setTutorialStep } from '@/store/slices/uiSlice';
import { cn } from '@/utils/cn';

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function getStorageKey(userId: string, role: string): string {
  return `bloom_tutorial_seen_v2_${userId}_${role}`;
}

function computePopoverPosition(
  rect: SpotlightRect | null,
  placement: TutorialPlacement,
  popoverWidth: number,
  popoverHeight: number
): { top: number; left: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 16;
  const gap = 14;

  if (!rect) {
    return {
      top: Math.max(margin, (vh - popoverHeight) / 2),
      left: Math.max(margin, (vw - popoverWidth) / 2),
    };
  }

  let top = rect.top + rect.height + gap;
  let left = rect.left;

  if (placement === 'bottom-end') {
    top = rect.top + rect.height + gap;
    left = rect.left + rect.width - popoverWidth;
  } else if (placement === 'right') {
    top = rect.top + rect.height / 2 - popoverHeight / 2;
    left = rect.left + rect.width + gap;
    if (left + popoverWidth > vw - margin) {
      left = Math.max(margin, vw - popoverWidth - margin);
      top = rect.top + rect.height + gap;
    }
  } else if (placement === 'top') {
    top = rect.top - popoverHeight - gap;
    left = rect.left + rect.width - popoverWidth;
    if (top < margin) {
      top = rect.top + rect.height + gap;
    }
  } else {
    // 'bottom'
    top = rect.top + rect.height + gap;
    left = rect.left + rect.width - popoverWidth;
  }

  // Flip vertically if overflowing bottom while space above exists
  if (top + popoverHeight > vh - margin && rect.top - popoverHeight - gap >= margin) {
    top = rect.top - popoverHeight - gap;
  }

  const clampedLeft = Math.min(Math.max(left, margin), Math.max(margin, vw - popoverWidth - margin));
  const clampedTop = Math.min(Math.max(top, margin), Math.max(margin, vh - popoverHeight - margin));

  return { top: clampedTop, left: clampedLeft };
}

export function OnboardingTutorial() {
  const { user } = useAuth();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const location = useLocation();

  const tutorialOpen = useSelector((state: RootState) => state.ui.tutorialOpen);
  const tutorialStep = useSelector((state: RootState) => state.ui.tutorialStep);

  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);
  const [popoverHeight, setPopoverHeight] = useState<number>(210);

  // Auto-lancement à la première connexion pour chaque utilisateur / rôle
  useEffect(() => {
    if (!user) return;
    try {
      const seen = window.localStorage.getItem(getStorageKey(user.id, user.role));
      if (!seen) {
        dispatch(openTutorial());
      }
    } catch {
      // Ignorer si localStorage est indisponible
    }
  }, [user?.id, user?.role, dispatch]);

  const config = user ? TUTORIAL_BY_ROLE[user.role] : null;
  const totalSteps = config?.steps.length ?? 0;
  const safeIndex = Math.min(Math.max(tutorialStep, 0), Math.max(totalSteps - 1, 0));
  const currentStep = config?.steps[safeIndex];

  // S'assurer que l'utilisateur est sur /dashboard pendant la visite guidée
  useEffect(() => {
    if (!tutorialOpen) return;
    if (location.pathname !== '/dashboard') {
      navigate('/dashboard');
    }
  }, [tutorialOpen, location.pathname, navigate]);

  const measureTarget = useCallback(() => {
    if (!tutorialOpen || !currentStep) {
      setTargetRect(null);
      return false;
    }
    const el = document.querySelector<HTMLElement>(currentStep.selector);
    if (!el) {
      setTargetRect(null);
      return false;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) {
      setTargetRect(null);
      return false;
    }
    const pad = 6;
    setTargetRect({
      top: Math.max(4, r.top - pad),
      left: Math.max(4, r.left - pad),
      width: r.width + pad * 2,
      height: r.height + pad * 2,
    });
    return true;
  }, [tutorialOpen, currentStep]);

  // Détection de la cible (avec attente courte si le dashboard finit de charger)
  useEffect(() => {
    if (!tutorialOpen || !currentStep) {
      setTargetRect(null);
      return;
    }

    const scrollIfNeeded = () => {
      const el = document.querySelector<HTMLElement>(currentStep.selector);
      if (el && !el.closest('header, aside')) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };

    scrollIfNeeded();
    measureTarget();

    let attempts = 0;
    const interval = window.setInterval(() => {
      attempts += 1;
      const found = measureTarget();
      if (found || attempts >= 20) {
        if (found && attempts > 1) {
          scrollIfNeeded();
        }
        window.clearInterval(interval);
      }
    }, 100);

    const handleSync = () => {
      measureTarget();
    };

    window.addEventListener('resize', handleSync);
    window.addEventListener('scroll', handleSync, true);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('resize', handleSync);
      window.removeEventListener('scroll', handleSync, true);
    };
  }, [tutorialOpen, currentStep, location.pathname, measureTarget]);

  useLayoutEffect(() => {
    if (popoverRef.current) {
      setPopoverHeight(popoverRef.current.offsetHeight);
    }
  }, [tutorialOpen, safeIndex, targetRect]);

  const markSeenAndClose = useCallback(() => {
    if (user) {
      try {
        window.localStorage.setItem(getStorageKey(user.id, user.role), '1');
      } catch {
        // Ignorer si localStorage est indisponible
      }
    }
    dispatch(closeTutorial());
  }, [user, dispatch]);

  useEffect(() => {
    if (!tutorialOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        markSeenAndClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tutorialOpen, markSeenAndClose]);

  if (!user || !config || !tutorialOpen || !currentStep) {
    return null;
  }

  const handleNext = () => {
    if (safeIndex >= totalSteps - 1) {
      markSeenAndClose();
    } else {
      dispatch(setTutorialStep(safeIndex + 1));
    }
  };

  const handlePrev = () => {
    if (safeIndex > 0) {
      dispatch(setTutorialStep(safeIndex - 1));
    }
  };

  const handleFinalCta = () => {
    markSeenAndClose();
    navigate(config.finalCtaRoute);
  };

  const isLastStep = safeIndex === totalSteps - 1;
  const popoverWidth = Math.min(344, window.innerWidth - 24);
  const { top, left } = computePopoverPosition(
    targetRect,
    currentStep.placement,
    popoverWidth,
    popoverHeight
  );

  return (
    <>
      {/* Couche transparente bloquante pour éviter les clics accidentels pendant la visite */}
      <div
        className="fixed inset-0 z-[55]"
        style={{ backgroundColor: targetRect ? 'transparent' : 'rgba(15, 23, 42, 0.55)' }}
        onClick={markSeenAndClose}
        aria-hidden="true"
      />

      {/* Projecteur (découpe lumineuse autour de l'élément ciblé) */}
      {targetRect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[60] rounded-xl transition-all duration-300 ease-out"
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            border: '2px solid #254FBB',
            boxShadow:
              '0 0 0 9999px rgba(23, 38, 65, 0.55), 0 0 0 4px rgba(37, 79, 187, 0.25)',
          }}
        />
      )}

      {/* Carte d'étape positionnée à côté de l'élément */}
      <div
        ref={popoverRef}
        role="dialog"
        aria-modal="true"
        aria-label={currentStep.title}
        style={{ top, left, width: popoverWidth }}
        className="fixed z-[70] rounded-[15px] border border-[#DFE6F0] bg-white p-5 shadow-2xl transition-all duration-300 ease-out"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#254FBB]">
            Étape {safeIndex + 1} sur {totalSteps} • {config.roleLabel}
          </span>
          <button
            type="button"
            onClick={markSeenAndClose}
            aria-label="Fermer la visite guidée"
            className="rounded-[7px] p-1 text-[#64738B] transition hover:bg-[#F3F6FB] hover:text-[#172641]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <h3 className="mt-1.5 text-[15px] font-bold text-[#172641]">{currentStep.title}</h3>

        <p className="mt-1.5 text-xs leading-relaxed text-[#51617A]">
          {currentStep.description}
        </p>

        {/* Indicateurs de progression façon pilule */}
        <div className="mt-3.5 flex items-center gap-1.5">
          {config.steps.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              onClick={() => dispatch(setTutorialStep(idx))}
              aria-label={`Étape ${idx + 1} : ${st.title}`}
              className={cn(
                'h-1.5 rounded-full transition-all',
                idx === safeIndex
                  ? 'w-5 bg-[#254FBB]'
                  : 'w-1.5 bg-[#CFDAEE] hover:bg-[#7288AB]'
              )}
            />
          ))}
        </div>

        {/* Boutons d'action */}
        {isLastStep ? (
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handlePrev}
                className="h-8 text-xs"
              >
                Précédent
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={markSeenAndClose}
                className="h-8 text-xs"
              >
                Terminer
              </Button>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={handleFinalCta}
              className="h-9 w-full justify-center gap-1.5 bg-[#254FBB] text-xs font-semibold text-white hover:bg-[#1E40A0]"
            >
              <span>{config.finalCtaLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        ) : (
          <div className="mt-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={markSeenAndClose}
              className="text-xs font-medium text-[#5C5C5C] transition hover:text-[#181818]"
            >
              Passer
            </button>

            <div className="flex items-center gap-2">
              {safeIndex > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handlePrev}
                  className="h-8 text-xs"
                >
                  Précédent
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                onClick={handleNext}
                className="h-8 bg-[#254FBB] text-xs font-semibold text-white hover:bg-[#1E40A0]"
              >
                Suivant
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
