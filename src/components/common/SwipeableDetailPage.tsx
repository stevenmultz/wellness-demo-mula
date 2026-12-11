"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface SwipeableDetailPageProps {
  onClose: () => void;
  className?: string;
  children: ReactNode;
  role?: string;
  ariaModal?: boolean;
  ariaLabel?: string;
  onScroll?: React.UIEventHandler<HTMLDivElement>;
  style?: React.CSSProperties;
}

/**
 * Global full-screen detail page wrapper with:
 * - Smooth right-to-left entry (.page-slide-in-right)
 * - Finger-tracking swipe-right gesture
 * - Smooth left-to-right exit (.page-slide-out-right) before calling onClose()
 */
export function SwipeableDetailPage({
  onClose,
  className = "",
  children,
  role,
  ariaModal,
  ariaLabel,
  onScroll,
  style,
}: SwipeableDetailPageProps) {
  const touchStartRef = useRef<{ x: number; y: number; locked?: "h" | "v" } | null>(null);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const triggerSlideOutClose = () => {
    if (isClosing) return;
    setIsDragging(false);
    setIsClosing(true);
    closeTimerRef.current = setTimeout(() => {
      onClose();
    }, 320);
  };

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
    ...(isClosing
      ? {
          transform: "translate3d(100%, 0, 0)",
          transition: "transform 0.32s cubic-bezier(0.32, 0.72, 0, 1)",
          willChange: "transform",
        }
      : isDragging && dragX > 0
        ? {
            transform: `translate3d(${dragX}px, 0, 0)`,
            transition: "none",
            willChange: "transform",
          }
        : dragX === 0 && !isDragging
          ? undefined
          : {
              transform: "translate3d(0, 0, 0)",
              transition: "transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)",
            }),
  };

  return (
    <div
      role={role}
      aria-modal={ariaModal}
      aria-label={ariaLabel}
      onScroll={onScroll}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={computedStyle}
      className={`${!isClosing && !isDragging ? "page-slide-in-right " : ""}${className}`}
    >
      {children}
    </div>
  );
}
