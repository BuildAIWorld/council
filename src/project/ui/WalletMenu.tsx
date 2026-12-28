import * as Dialog from '@radix-ui/react-dialog'
import { Wallet, X } from 'lucide-react'
import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'
import type { WalletSession } from '../session/useWallet'
import type { View } from '../session/view'

export function WalletMenu({
  slot,
  label,
  open,
  setOpen,
  wallet,
  l,
  children,
}: {
  wallet: WalletSession
  l: View['l']
  children: ReactNode
  slot?: HTMLElement | null
  label: string
  open: boolean
  setOpen: (next: boolean) => void
}) {
  const status = wallet.busy ? l('walletPending') : wallet.selection ? l('connected') : l('connect')
  const trigger = (
    <Dialog.Trigger
      className="wallet"
      data-connected={!!wallet.selection}
      aria-busy={wallet.busy}
      aria-label={label + ' · ' + status}
      title={label + ' · ' + status}
    >
      <Wallet aria-hidden size={22} />
    </Dialog.Trigger>
  )
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      {slot ? createPortal(trigger, slot) : trigger}
      <Dialog.Portal>
        <Dialog.Overlay className="chain-overlay" />
        <Dialog.Content className="dashboard chain-menu wallet-menu">
          <div className="chain-head">
            <div>
              <Dialog.Title>{label}</Dialog.Title>
              <Dialog.Description>{l('onlyDev')}</Dialog.Description>
            </div>
            <Dialog.Close aria-label={l('dismissPanel')}>
              <X size={18} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
