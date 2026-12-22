import { createContext, useContext } from 'react'

export const Confirmation = createContext(null)

export function useConfirmation() {
  return useContext(Confirmation)
}
