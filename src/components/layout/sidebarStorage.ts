const STORAGE_KEY = 'saldomesa:sidebar-collapsed'

export const wasSidebarCollapsed = () => localStorage.getItem(STORAGE_KEY) === '1'
export const saveSidebarCollapsed = (isCollapsed: boolean) =>
  localStorage.setItem(STORAGE_KEY, isCollapsed ? '1' : '0')
