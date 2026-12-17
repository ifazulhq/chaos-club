"use client";

import { useSyncExternalStore } from "react";

export const BOOT_EXIT_EVENT = "chaos:boot-exit";
export const BOOT_STORAGE_KEY = "chaos-booted";

function subscribe(onStoreChange: () => void) {
  window.addEventListener(BOOT_EXIT_EVENT, onStoreChange);
  return () => window.removeEventListener(BOOT_EXIT_EVENT, onStoreChange);
}

function getSnapshot() {
  return document.documentElement.dataset.booted === "1";
}

function getServerSnapshot() {
  return false;
}

export function useBootReady() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}