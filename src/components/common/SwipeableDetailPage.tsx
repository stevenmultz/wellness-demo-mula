"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTheme } from "@/components/theme/ThemeProvider";

export interface OriginRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const DetailPageCloseContext = createContext<(() => void) | null>(null);

/**
 * Returns the animated right-slide close handler provided by the nearest
 * SwipeableDetailPage ancestor (falling back to `fallback` if none exists).
 */
export function useDetailPageClose(fallback?: () => void): () => void {
  const ctxClose = useContext(DetailPageCloseContext);
  return useCallback(() => {
    if (ctxClose) {
      ctxClose();
    } else {
      fallback?.();
    }
  }, [ctxClose, fallback]);
}

interface SwipeableDetailPageProps {
  onClose: () => void;
  originRect?: OriginRect | null;
  className?: string;
  children: ReactNode | ((ctx: { close: () => void }) => ReactNode);
  role?: string;
  ariaModal?: boolean;
  ariaLabel?: string;
  onScroll?: React.UIEventHandler<HTMLDivElement>;
  style?: React.CSSProperties;
}

const EXIT_DURATION_MS = 420;

/**
 * Centralized full-screen detail page wrapper used across all detail views:
 * - Uniform, smooth right-to-left entry (.page-slide-in-right)
 * - Finger-tracking swipe-right gesture
 * - Uniform, smooth left-to-right exit on both swipe-right and Back button press
 */
export function SwipeableDetailPage({
  onClose,
  originRect: _originRect,
  className = "",
  children,
  role,
  ariaModal,
  ariaLabel,
  onScroll,
  style,
}: SwipeableDetailPageProps) {
  void _originRect;
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const touchStartRef = useRef<{ x: number; y: number; locked?: "h" | "v" } | null>(null);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (!isClosing) return;
    const timer = setTimeout(() => {
      onClose();
    }, EXIT_DURATION_MS);
    return () => clearTimeout(timer);
  }, [isClosing, onClose]);

  const triggerSlideOutClose = useCallback(() => {
    if (isClosing) return;
    setIsDragging(false);
    setIsClosing(true);
  }, [isClosing]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (isClosing) return;
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (isClosing || !touchStartRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;

    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;

    if (!touchStartRef.current.locked) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      touchStartRef.current.locked =
        dx > 0 && Math.abs(dx) > Math.abs(dy) * 1.25 ? "h" : "v";
    }

    if (touchStartRef.current.locked === "h") {
      setIsDragging(true);
      setDragX(Math.max(0, dx));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (isClosing || !start) return;

    const touch = e.changedTouches[0];
    const dx = touch ? touch.clientX - start.x : dragX;
    const dy = touch ? touch.clientY - start.y : 0;

    if (
      (start.locked === "h" && dx > 65) ||
      (dx > 75 && Math.abs(dx) > Math.abs(dy) * 1.4)
    ) {
      triggerSlideOutClose();
      return;
    }

    setIsDragging(false);
    setDragX(0);
  };

  const computedStyle: React.CSSProperties = {
    ...style,
    ...(isClosing && dragX > 0
      ? {
          transform: "translate3d(100%, 0, 0)",
          transition: `transform ${EXIT_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
          willChange: "transform",
        }
      : isDragging && dragX > 0
        ? {
            transform: `translate3d(${dragX}px, 0, 0)`,
            transition: "none",
            willChange: "transform",
          }
        : dragX > 0
          ? {
              transform: "translate3d(0, 0, 0)",
              transition: "transform 0.32s cubic-bezier(0.22, 1, 0.36, 1)",
            }
          : undefined),
  };

  const animClass =
    isClosing && dragX === 0
      ? "page-slide-out-right "
      : !isClosing && !isDragging && dragX === 0
        ? "page-slide-in-right "
        : "";

  return (
    <DetailPageCloseContext.Provider value={triggerSlideOutClose}>
      <div
        role={role}
        aria-modal={ariaModal}
        aria-label={ariaLabel}
        onScroll={onScroll}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={computedStyle}
        className={`${isDark ? "dark dashboard-dark-canvas " : ""}${animClass}${className}`}
      >
        {typeof children === "function" ? children({ close: triggerSlideOutClose }) : children}
      </div>
    </DetailPageCloseContext.Provider>
  );
}
