import type { ReactNode } from 'react';
import { PublicShell } from '../_shell/public-shell';

const PublicLayout = ({ children }: { children: ReactNode }) => <PublicShell>{children}</PublicShell>;

export default PublicLayout;
