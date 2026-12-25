const STORAGE_KEY = 'saldomesa:welcome-seen'

export const hasSeenWelcome = () => localStorage.getItem(STORAGE_KEY) !== null
export const markWelcomeSeen = () => localStorage.setItem(STORAGE_KEY, '1')
