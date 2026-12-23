import type { Metadata } from 'next';
import { Dashboard } from './_components/dashboard';

export const metadata: Metadata = { title: 'Inicio' };

const HomePage = () => <Dashboard />;

export default HomePage;
