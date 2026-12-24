import { storedChoice } from '../lib/stored-choice'

/** Desktop sidebar (lg and up): full, with labels, or icons only. Kept across visits. */
export const sidebarModes = ['full', 'icons'] as const
export type SidebarMode = (typeof sidebarModes)[number]

const sidebar = storedChoice<SidebarMode>('sidebar', sidebarModes, 'full')
export const useSidebarMode = sidebar.use
export const setSidebarMode = sidebar.set
