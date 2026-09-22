"use client";
import React, { useRef, useEffect, useId, useLayoutEffect } from "react";
import { twMerge } from "tailwind-merge";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
  children: React.ReactNode;
  showCloseButton?: boolean; // New prop to control close button visibility
  isFullscreen?: boolean; // Default to false for backwards compatibility
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

type ModalSectionProps = {
  children: React.ReactNode;
  className?: string;
};

const openModals: HTMLDivElement[] = [];
let previousBodyOverflow = "";

function focusableElements(panel: HTMLElement) {
  return Array.from(
    panel.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex], [contenteditable="true"]',
    ),
  ).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(":disabled") &&
      !element.closest("[inert]") &&
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== "hidden",
  );
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  children,
  className,
  showCloseButton = true, // Default to true for backwards compatibility
  isFullscreen = false,
  "aria-label": ariaLabel = "대화상자",
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  const closeRef = useRef(onClose);
  useLayoutEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen || !modalRef.current) return;
    const panel = modalRef.current;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!openModals.length) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    const childIndex = openModals.findIndex((open) => panel.contains(open));
    if (childIndex === -1) openModals.push(panel);
    else openModals.splice(childIndex, 0, panel);
    const isTop = () => openModals.at(-1) === panel;
    const focusFirst = () => (focusableElements(panel)[0] ?? panel).focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTop() || event.defaultPrevented) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeRef.current();
      } else if (event.key === "Tab") {
        const items = focusableElements(panel);
        const first = items[0];
        const last = items.at(-1);
        const active = document.activeElement;
        if (
          !first ||
          (event.shiftKey && (active === first || active === panel || !panel.contains(active))) ||
          (!event.shiftKey && (active === last || active === panel || !panel.contains(active)))
        ) {
          event.preventDefault();
          (event.shiftKey ? (last ?? panel) : (first ?? panel)).focus();
        }
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      if (isTop() && !panel.contains(event.target as Node)) focusFirst();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);
    if (isTop() && !panel.contains(document.activeElement)) focusFirst();
    return () => {
      const wasTop = isTop();
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
      const index = openModals.indexOf(panel);
      if (index !== -1) openModals.splice(index, 1);
      if (!openModals.length) document.body.style.overflow = previousBodyOverflow;
      if (wasTop) {
        const parent = openModals.at(-1);
        if (previousFocus?.isConnected && (!parent || parent.contains(previousFocus)))
          previousFocus.focus({ preventScroll: true });
        else if (parent) (focusableElements(parent)[0] ?? parent).focus({ preventScroll: true });
      }
    };
  }, [isOpen]);

  useEffect(() => {
    const panel = modalRef.current;
    if (!isOpen || !panel) return;
    const associate = () => {
      for (const [attribute, selector, explicit] of [
        ["aria-labelledby", "[data-modal-title]", ariaLabelledBy],
        ["aria-describedby", "[data-modal-description]", ariaDescribedBy],
      ] as const) {
        const element = Array.from(panel.querySelectorAll<HTMLElement>(selector)).find(
          (item) => item.closest('[role="dialog"]') === panel,
        );
        const id = explicit || element?.id;
        if (id) panel.setAttribute(attribute, id);
        else panel.removeAttribute(attribute);
      }
    };
    associate();
    const observer = new MutationObserver(associate);
    observer.observe(panel, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [isOpen, ariaLabelledBy, ariaDescribedBy]);

  if (!isOpen) return null;

  const contentClasses = isFullscreen ? "w-full h-full" : "relative w-full rounded-3xl bg-white  ";

  return (
    <div className="modal fixed inset-0 z-99999 flex items-center justify-center overflow-y-auto">
      {!isFullscreen && (
        <div className="fixed inset-0 h-full w-full bg-gray-900/20 backdrop-blur-[10px]" onClick={onClose}></div>
      )}
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        tabIndex={-1}
        className={`${contentClasses} ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {showCloseButton && (
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            className="absolute top-3 right-3 z-999 flex h-9.5 w-9.5 items-center justify-center rounded-full bg-gray-100 text-gray-400 transition-colors hover:bg-gray-200 hover:text-gray-700 sm:top-6 sm:right-6 sm:h-11 sm:w-11"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M6.04289 16.5413C5.65237 16.9318 5.65237 17.565 6.04289 17.9555C6.43342 18.346 7.06658 18.346 7.45711 17.9555L11.9987 13.4139L16.5408 17.956C16.9313 18.3466 17.5645 18.3466 17.955 17.956C18.3455 17.5655 18.3455 16.9323 17.955 16.5418L13.4129 11.9997L17.955 7.4576C18.3455 7.06707 18.3455 6.43391 17.955 6.04338C17.5645 5.65286 16.9313 5.65286 16.5408 6.04338L11.9987 10.5855L7.45711 6.0439C7.06658 5.65338 6.43342 5.65338 6.04289 6.0439C5.65237 6.43442 5.65237 7.06759 6.04289 7.45811L10.5845 11.9997L6.04289 16.5413Z"
                fill="currentColor"
              />
            </svg>
          </button>
        )}
        <div>{children}</div>
      </div>
    </div>
  );
};

export const ModalPanel: React.FC<ModalSectionProps> = ({ children, className = "" }) => {
  return (
    <div className={`rounded-3xl bg-white p-5 shadow-2xl shadow-slate-900/10 sm:p-6 ${className}`}>{children}</div>
  );
};

export const ModalHeader: React.FC<ModalSectionProps> = ({ children, className = "" }) => {
  return <div className={twMerge("pr-10", className)}>{children}</div>;
};

export const ModalTitle: React.FC<ModalSectionProps> = ({ children, className = "" }) => {
  const id = useId();
  return (
    <h3 id={id} data-modal-title className={`text-xl font-semibold text-gray-800 ${className}`}>
      {children}
    </h3>
  );
};

export const ModalDescription: React.FC<ModalSectionProps> = ({ children, className = "" }) => {
  const id = useId();
  return (
    <p id={id} data-modal-description className={`mt-1 text-sm text-gray-500 ${className}`}>
      {children}
    </p>
  );
};

export const ModalBody: React.FC<ModalSectionProps> = ({ children, className = "" }) => {
  return <div className={`mt-6 space-y-5 ${className}`}>{children}</div>;
};

export const ModalFooter: React.FC<ModalSectionProps> = ({ children, className = "" }) => {
  return <div className={`mt-6 flex items-center justify-end gap-2 ${className}`}>{children}</div>;
};
