"use client";

import { useEffect, type RefObject } from "react";

/** 가로 스크롤을 유지한 채 페이지·모달·내부 목록의 세로 스크롤 경계를 따른다. */
export function useTableHeaderFollow(ref: RefObject<HTMLTableElement | null>, enabled: boolean) {
  useEffect(() => {
    const table = ref.current;
    if (!table || !enabled) return;
    let frame: number | null = null;
    let visible = true;
    let boundaries: HTMLElement[] = [];

    const measureBoundaries = () => {
      boundaries = [];
      for (let parent = table.parentElement; parent; parent = parent.parentElement) {
        if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(parent).overflowY)) boundaries.push(parent);
      }
    };

    const update = () => {
      frame = null;
      if (!visible || !table.tHead) return;
      const header = table.tHead;
      const bounds = table.getBoundingClientRect();
      let top = 0;
      for (const parent of boundaries) {
        top = Math.max(top, parent.getBoundingClientRect().top + parent.clientTop);
      }
      const offset = Math.min(Math.max(0, top - bounds.top), Math.max(0, table.offsetHeight - header.offsetHeight));
      header.style.setProperty("--table-header-offset", `${offset}px`);
    };
    const schedule = () => {
      if (frame === null) frame = requestAnimationFrame(update);
    };
    const resize = () => {
      measureBoundaries();
      schedule();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(table);
    for (let parent = table.parentElement; parent; parent = parent.parentElement) observer.observe(parent);
    const mutation = new MutationObserver(schedule);
    mutation.observe(table, { childList: true, subtree: true });
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
    });
    intersection.observe(table);
    document.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", resize);
    resize();

    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      observer.disconnect();
      mutation.disconnect();
      intersection.disconnect();
      document.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", resize);
      table.tHead?.style.removeProperty("--table-header-offset");
    };
  }, [ref, enabled]);
}
