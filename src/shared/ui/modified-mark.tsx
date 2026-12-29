import { Badge } from './badge';

/** Says in words what the orange border shows. */
export const ModifiedMark = ({ id }: { id?: string }) => (
  <span id={id} className="mb-1.5 inline-block">
    <Badge tone="accent">Modificado</Badge>
  </span>
);
