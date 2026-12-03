import { useOutletContext } from 'react-router-dom';
import type { LayoutContext } from '../components/Layout';

export function useDataRevision() {
  return useOutletContext<LayoutContext | undefined>()?.dataRevision ?? 0;
}
