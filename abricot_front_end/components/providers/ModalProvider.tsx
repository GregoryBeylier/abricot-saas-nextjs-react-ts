'use client'
import { createContext, useContext, useState } from 'react'
import type { Dispatch, JSX, ReactNode, SetStateAction } from 'react'

interface ModalContentType {
  openModal: boolean
  contentModal: JSX.Element
  setOpenModal: Dispatch<SetStateAction<boolean>>
  setContentModal: Dispatch<SetStateAction<JSX.Element>>
}

const ContextModal = createContext<ModalContentType | null>(null)

// Hook d'accès au contexte — lève une erreur claire si utilisé hors du Provider
export function useModal() {
  const context = useContext(ContextModal)
  if (!context) throw new Error('useModal must be used within a ModalProvider')
  return context
}

// Fournit un état global (ouverture + contenu JSX) pour piloter la modale
// depuis n'importe quel composant, sans props drilling
export const ModalProvider = ({ children }: { children: ReactNode }) => {
  const [openModal, setOpenModal] = useState(false)
  const [contentModal, setContentModal] = useState(<></>)

  return (
    <ContextModal.Provider
      value={{
        openModal,
        setOpenModal,
        contentModal,
        setContentModal,
      }}
    >
      {children}
    </ContextModal.Provider>
  )
}
