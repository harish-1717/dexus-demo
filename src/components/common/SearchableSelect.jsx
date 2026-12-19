import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, ChevronDown, Loader2, Plus, Search, X } from 'lucide-react';

/**
 * Accessible, searchable dropdown styled for DEXUS dark telemetry surfaces.
 * Uses a viewport-aware portal anchored to the trigger button so parent containers
 * never clip the menu, and isolates wheel/touch scrolling to the options listbox.
 */
export default function SearchableSelect({
  id,
  value = '',
  selectedLabel = '',
  options = [],
  onSelect,
  placeholder = 'Select an option...',
  searchPlaceholder = 'Type to search...',
  disabled = false,
  error = false,
  loading = false,
  icon: LeadingIcon = null,
  footerActionLabel = '',
  footerActionActive = false,
  onFooterAction = null,
  emptyMessage = 'No matching departments found.',
}) {
  const generatedId = useId();
  const baseId = id || `searchable-select-${generatedId}`;
  const listboxId = `${baseId}-listbox`;

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const listboxRef = useRef(null);
  const searchInputRef = useRef(null);
  const optionRefs = useRef([]);
  const touchStartYRef = useRef(0);

  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [anchorPos, setAnchorPos] = useState({
    top: 0,
    left: 0,
    width: 280,
    placement: 'bottom',
    maxListHeight: 270,
    popoverMaxHeight: 380,
  });

  const selectedOption = useMemo(
    () =>
      options.find(
        (opt) =>
          opt.value === value ||
          (value && opt.label?.toLowerCase() === String(value).trim().toLowerCase())
      ) || null,
    [options, value]
  );

  const displayLabel = selectedOption?.label || selectedLabel || value || '';

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const hay = [
        opt.label,
        opt.categoryGroup,
        opt.programmeName,
        ...(opt.combinedProgrammes || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [options, searchQuery]);

  // Group filtered options while keeping a flat index for keyboard navigation
  const groupedSections = useMemo(() => {
    const groups = [];
    const groupMap = new Map();
    filteredOptions.forEach((opt, flatIndex) => {
      const groupName = opt.categoryGroup || 'Programmes';
      if (!groupMap.has(groupName)) {
        const entry = { groupName, items: [] };
        groupMap.set(groupName, entry);
        groups.push(entry);
      }
      groupMap.get(groupName).items.push({ option: opt, flatIndex });
    });
    return groups;
  }, [filteredOptions]);

  const updatePopoverPosition = useCallback(() => {
    if (!triggerRef.current || typeof window === 'undefined') return;
    const rect = triggerRef.current.getBoundingClientRect();
    const vv = window.visualViewport;
    const viewportHeight = vv?.height || window.innerHeight || 720;
    const viewportWidth = vv?.width || window.innerWidth || 1024;
    const offsetTop = vv?.offsetTop || 0;
    const offsetLeft = vv?.offsetLeft || 0;
    const vvBottom = offsetTop + viewportHeight;

    const chromeHeight = footerActionLabel && onFooterAction ? 128 : 66;
    const spaceBelow = Math.max(0, vvBottom - rect.bottom - 8);
    const spaceAbove = Math.max(0, rect.top - offsetTop - 8);

    let placement = 'bottom';
    let top = Math.max(offsetTop + 8, rect.bottom + 6);
    let popoverMaxHeight = Math.min(410, Math.floor(spaceBelow));

    if (Math.max(spaceBelow, spaceAbove) < 190) {
      // Virtual keyboard leaves tight space above and below: clamp cleanly inside visualViewport
      placement = 'float';
      top = Math.round(offsetTop + 8);
      popoverMaxHeight = Math.max(140, Math.floor(viewportHeight - 16));
    } else if (spaceBelow < 210 && spaceAbove > spaceBelow) {
      placement = 'top';
      top = Math.round(rect.top - 6);
      popoverMaxHeight = Math.min(410, Math.floor(spaceAbove));
    } else {
      placement = 'bottom';
      top = Math.round(Math.max(offsetTop + 8, rect.bottom + 6));
      popoverMaxHeight = Math.max(140, Math.min(410, Math.floor(vvBottom - top - 8)));
    }

    const maxListHeight = Math.max(64, Math.min(280, popoverMaxHeight - chromeHeight));

    const safeWidth = Math.min(rect.width, Math.max(220, viewportWidth - 16));
    const safeLeft = Math.max(
      8 + offsetLeft,
      Math.min(rect.left, viewportWidth + offsetLeft - safeWidth - 8)
    );

    setAnchorPos({
      top,
      left: safeLeft,
      width: safeWidth,
      placement,
      maxListHeight,
      popoverMaxHeight,
    });
  }, [footerActionLabel, onFooterAction]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePopoverPosition();

    const handleReposition = (event) => {
      if (event?.target && listboxRef.current?.contains(event.target)) return;
      updatePopoverPosition();
    };
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, { passive: true, capture: true });
    window.visualViewport?.addEventListener('resize', handleReposition);
    window.visualViewport?.addEventListener('scroll', handleReposition);

    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, { capture: true });
      window.visualViewport?.removeEventListener('resize', handleReposition);
      window.visualViewport?.removeEventListener('scroll', handleReposition);
    };
  }, [open, updatePopoverPosition]);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      const inTrigger = containerRef.current?.contains(event.target);
      const inPopover = popoverRef.current?.contains(event.target);
      if (!inTrigger && !inPopover) {
        setOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const currentIdx = filteredOptions.findIndex(
        (opt) => opt.value === selectedOption?.value
      );
      setHighlightedIndex(currentIdx >= 0 ? currentIdx : filteredOptions.length > 0 ? 0 : -1);
      const isCoarsePointer =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(pointer: coarse)')?.matches;
      if (!isCoarsePointer) {
        const timer = setTimeout(() => {
          searchInputRef.current?.focus({ preventScroll: true });
        }, 25);
        return () => clearTimeout(timer);
      }
      return undefined;
    }
    setSearchQuery('');
    setHighlightedIndex(-1);
    return undefined;
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep keyboard-highlighted option visible inside listbox without scrolling the window
  useEffect(() => {
    if (!open || highlightedIndex < 0) return;
    const listbox = listboxRef.current;
    const activeEl = optionRefs.current[highlightedIndex];
    if (!listbox || !activeEl) return;

    const elTop = activeEl.offsetTop;
    const elBottom = elTop + activeEl.offsetHeight;
    const viewTop = listbox.scrollTop;
    const viewBottom = viewTop + listbox.clientHeight;

    if (elTop < viewTop) {
      listbox.scrollTop = elTop - 6;
    } else if (elBottom > viewBottom) {
      listbox.scrollTop = elBottom - listbox.clientHeight + 6;
    }
  }, [highlightedIndex, open]);

  // Isolate mouse wheel and mobile touch scrolling strictly inside the open popover/listbox
  useEffect(() => {
    const popover = popoverRef.current;
    const listbox = listboxRef.current;
    if (!open || !popover) return undefined;

    const onWheel = (event) => {
      event.stopPropagation();
      if (!listbox || !listbox.contains(event.target)) {
        event.preventDefault();
        return;
      }
      const { scrollTop, scrollHeight, clientHeight } = listbox;
      if (scrollHeight <= clientHeight) {
        event.preventDefault();
        return;
      }
      if (
        (event.deltaY < 0 && scrollTop <= 0) ||
        (event.deltaY > 0 && scrollTop + clientHeight >= scrollHeight - 1)
      ) {
        event.preventDefault();
      }
    };

    const onTouchStart = (event) => {
      if (event.touches && event.touches.length > 0) {
        touchStartYRef.current = event.touches[0].clientY;
      }
    };

    const onTouchMove = (event) => {
      event.stopPropagation();
      if (!listbox || !listbox.contains(event.target)) {
        event.preventDefault();
        return;
      }
      const { scrollTop, scrollHeight, clientHeight } = listbox;
      if (scrollHeight <= clientHeight) {
        event.preventDefault();
        return;
      }
      const currentY = event.touches?.[0]?.clientY ?? touchStartYRef.current;
      const deltaY = touchStartYRef.current - currentY;
      touchStartYRef.current = currentY;
      if (
        (deltaY < 0 && scrollTop <= 0) ||
        (deltaY > 0 && scrollTop + clientHeight >= scrollHeight - 1)
      ) {
        event.preventDefault();
      }
    };

    popover.addEventListener('wheel', onWheel, { passive: false });
    popover.addEventListener('touchstart', onTouchStart, { passive: true });
    popover.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      popover.removeEventListener('wheel', onWheel);
      popover.removeEventListener('touchstart', onTouchStart);
      popover.removeEventListener('touchmove', onTouchMove);
    };
  }, [open, filteredOptions.length, loading]);

  const handleSelectOption = (option) => {
    onSelect?.(option);
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };

  const handleFooterClick = () => {
    setOpen(false);
    onFooterAction?.();
  };

  const handleKeyDown = (event) => {
    if (disabled) return;

    if (!open) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (filteredOptions.length === 0) return;
      setHighlightedIndex((prev) => (prev + 1) % filteredOptions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (filteredOptions.length === 0) return;
      setHighlightedIndex((prev) =>
        prev <= 0 ? filteredOptions.length - 1 : prev - 1
      );
    } else if (event.key === 'Home') {
      event.preventDefault();
      if (filteredOptions.length > 0) setHighlightedIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      if (filteredOptions.length > 0) setHighlightedIndex(filteredOptions.length - 1);
    } else if (event.key === 'Enter') {
      if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
        event.preventDefault();
        handleSelectOption(filteredOptions[highlightedIndex]);
      }
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  const dropdownMenu = (
    <AnimatePresence>
      {open && !disabled && (
        <div
          ref={popoverRef}
          data-lenis-prevent
          data-lenis-prevent-wheel
          data-lenis-prevent-touch
          style={{
            position: 'fixed',
            top: `${anchorPos.top}px`,
            left: `${anchorPos.left}px`,
            width: `${anchorPos.width}px`,
            ...(anchorPos.placement === 'top'
              ? { transform: 'translateY(-100%)' }
              : {}),
            zIndex: 90,
          }}
        >
        <motion.div
          onKeyDown={handleKeyDown}
          initial={{ opacity: 0, scale: 0.99 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.99 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          style={{
            maxHeight: `${anchorPos.popoverMaxHeight}px`,
          }}
          className="flex flex-col overflow-hidden rounded-2xl border border-slate-300/90 bg-white shadow-[0_20px_50px_rgba(15,23,42,0.18)] backdrop-blur-xl dark:border-white/15 dark:bg-[#090B14] dark:shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
        >
          {/* Sticky Search Filter */}
          <div className="shrink-0 border-b border-slate-200 bg-slate-50 p-2.5 dark:border-white/[0.08] dark:bg-[#0B0E18]">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setHighlightedIndex(0);
                }}
                placeholder={searchPlaceholder}
                aria-label="Filter options"
                className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-600 focus:outline-none dark:border-white/10 dark:bg-[#05070D] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-cyan-400/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus({ preventScroll: true });
                  }}
                  aria-label="Clear filter"
                  className="absolute right-2 rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Options Listbox */}
          <div
            ref={listboxRef}
            id={listboxId}
            role="listbox"
            aria-label="Department options"
            data-lenis-prevent
            data-lenis-prevent-wheel
            data-lenis-prevent-touch
            style={{
              maxHeight: `${anchorPos.maxListHeight}px`,
              WebkitOverflowScrolling: 'touch',
            }}
            className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-y-contain p-1.5"
          >
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-cyan-600 dark:text-cyan-400" />
                Loading college departments...
              </div>
            ) : filteredOptions.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {emptyMessage}
              </div>
            ) : (
              groupedSections.map((section) => (
                <div key={section.groupName} className="mb-1.5 last:mb-0">
                  <div className="px-3 pb-1 pt-2 font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    {section.groupName}
                  </div>
                  <div className="space-y-0.5">
                    {section.items.map(({ option, flatIndex }) => {
                      const isSelected = selectedOption?.value === option.value;
                      const isActive = highlightedIndex === flatIndex;

                      let pillLabel = '';
                      let pillClass = '';
                      if (option.isCombinedTeam) {
                        pillLabel = 'UG + PG';
                        pillClass = 'border-cyan-600/30 bg-cyan-50 text-cyan-800 dark:border-cyan-400/35 dark:bg-cyan-400/10 dark:text-cyan-200';
                      } else if (option.isSelfOnly) {
                        pillLabel = 'Self';
                        pillClass = 'border-amber-600/30 bg-amber-50 text-amber-800 dark:border-amber-400/35 dark:bg-amber-400/10 dark:text-amber-200';
                      } else if (option.isCustom) {
                        pillLabel = 'Custom';
                        pillClass = 'border-fuchsia-600/30 bg-fuchsia-50 text-fuchsia-800 dark:border-fuchsia-400/35 dark:bg-fuchsia-400/10 dark:text-fuchsia-200';
                      }

                      return (
                        <button
                          key={option.value}
                          ref={(el) => {
                            optionRefs.current[flatIndex] = el;
                          }}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onMouseEnter={() => setHighlightedIndex(flatIndex)}
                          onClick={() => handleSelectOption(option)}
                          className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition ${
                            isSelected
                              ? 'bg-cyan-50 font-semibold text-cyan-950 dark:bg-cyan-400/15 dark:text-white'
                              : isActive
                              ? 'bg-slate-100 text-slate-950 dark:bg-white/[0.08] dark:text-white'
                              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]'
                          }`}
                        >
                          <span className="min-w-0 flex-1 break-words leading-snug">
                            {option.label}
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            {pillLabel && (
                              <span
                                className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${pillClass}`}
                              >
                                {pillLabel}
                              </span>
                            )}
                            {isSelected && <Check className="h-4 w-4 text-cyan-700 dark:text-cyan-300" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pinned Last Option: Create New */}
          {footerActionLabel && onFooterAction && (
            <div className="shrink-0 border-t border-slate-200 bg-slate-50 p-1.5 dark:border-white/10 dark:bg-[#0B0E18]">
              <button
                type="button"
                onClick={handleFooterClick}
                className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition sm:text-sm ${
                  footerActionActive
                    ? 'bg-cyan-100 text-cyan-900 dark:bg-cyan-400/20 dark:text-cyan-200'
                    : 'text-cyan-700 hover:bg-cyan-50 hover:text-cyan-900 dark:text-cyan-300 dark:hover:bg-cyan-400/10 dark:hover:text-cyan-200'
                }`}
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 break-words">{footerActionLabel}</span>
              </button>
            </div>
          )}
        </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return (
    <div ref={containerRef} className="relative w-full min-w-0" onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        id={baseId}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        className={`dexus-input flex min-h-[48px] w-full items-center justify-between gap-2 text-left transition ${
          LeadingIcon ? 'pl-11' : 'pl-3.5'
        } pr-10 ${
          disabled
            ? 'cursor-not-allowed opacity-75'
            : 'cursor-pointer hover:border-white/25'
        } ${
          open
            ? 'border-cyan-400/70 ring-2 ring-cyan-400/20'
            : error
            ? 'border-rose-400/70'
            : ''
        }`}
      >
        {LeadingIcon && (
          <LeadingIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        )}

        <span
          className={`min-w-0 flex-1 break-words text-sm leading-snug ${
            displayLabel ? 'text-slate-900 dark:text-white' : 'text-slate-400'
          }`}
        >
          {displayLabel || placeholder}
        </span>

        <span className="pointer-events-none absolute right-3.5 top-1/2 flex -translate-y-1/2 items-center text-slate-400">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-cyan-600 dark:text-cyan-400" />
          ) : (
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${
                open ? 'rotate-180 text-cyan-700 dark:text-cyan-300' : ''
              }`}
            />
          )}
        </span>
      </button>

      {typeof document !== 'undefined' ? createPortal(dropdownMenu, document.body) : dropdownMenu}
    </div>
  );
}
