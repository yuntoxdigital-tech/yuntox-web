import { FilePlus } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { TextButton } from '@/shared/ui/text-button';

export interface NewProposalProps {
  /** Starts from an empty first step. */
  onBlankProposal: () => void;
  /** Starts a new proposal with the same conditions. */
  onReuseTerms: () => void;
}

export const NewProposalActions = ({ onBlankProposal, onReuseTerms }: NewProposalProps) => (
  <>
    <Button icon={FilePlus} fullWidth onClick={onBlankProposal}>
      Crear nueva propuesta
    </Button>
    <p className="text-center">
      <TextButton onClick={onReuseTerms}>Usar los datos anteriores</TextButton>
    </p>
  </>
);
