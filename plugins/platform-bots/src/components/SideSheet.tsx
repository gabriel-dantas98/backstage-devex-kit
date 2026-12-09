import type { ReactNode } from 'react';
import { Dialog } from '@backstage/ui';

/** Right-hand sheet. BUI Dialog traps focus and closes on Escape. */
export const SideSheet = ({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
}) => (
  <Dialog
    isOpen
    isDismissable
    onOpenChange={open => {
      if (!open) onClose();
    }}
    className="pb-drawer-dialog"
    aria-label={label}
  >
    <h2 slot="title" className="pb-sr">
      {label}
    </h2>
    {children}
  </Dialog>
);
