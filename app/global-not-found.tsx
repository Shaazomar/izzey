import RootHtml from '@/components/site/RootHtml';
import { NotFoundView } from '@/components/site/StatusPages';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Seite nicht gefunden | Izzey clean & move', robots: { index: false } };

// Rendered for URLs that match no route (German by default, like the site root).
export default function GlobalNotFound() {
  return (
    <RootHtml lang="de">
      <NotFoundView lang="de" />
    </RootHtml>
  );
}
