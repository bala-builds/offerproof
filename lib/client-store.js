'use client';

/* Browser store for the deployed Worker build, where nothing may be written to disk.
   Local runs keep using data/cases.json through the API; this module is only read
   when NEXT_PUBLIC_STORE is 'browser'. The samples ship in the bundle and are always
   present, so cross-case linking has something to match against on a first visit. */

import seeds from '../data/seeds.json';

const KEY = 'offerproof.cases.v1';
const LIMIT = 60;

export const isBrowserStore = process.env.NEXT_PUBLIC_STORE === 'browser';

export function loadCases() {
  if (typeof window === 'undefined') return [...seeds];
  try {
    const raw = window.localStorage.getItem(KEY);
    const mine = raw ? JSON.parse(raw) : [];
    return [...(Array.isArray(mine) ? mine : []), ...seeds];
  } catch {
    return [...seeds];
  }
}

export function getCaseLocal(id) {
  return loadCases().find((c) => c.id === id) || null;
}

export function saveCaseLocal(record) {
  if (typeof window === 'undefined') return record;
  try {
    const raw = window.localStorage.getItem(KEY);
    const mine = raw ? JSON.parse(raw) : [];
    const next = [record, ...(Array.isArray(mine) ? mine : []).filter((c) => c.id !== record.id)].slice(0, LIMIT);
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: the report still renders from the response */
  }
  return record;
}
