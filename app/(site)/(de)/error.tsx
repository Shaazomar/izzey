'use client';
import { ErrorView } from '@/components/site/StatusPages';
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView lang="de" reset={reset} />;
}
