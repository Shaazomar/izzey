import React from 'react';

/**
 * Shown when records could not be read from the database. A failed query must never look like an empty list:
 * that makes staff believe their data was deleted (and tempts them to re-create it).
 */
export default function DataLoadError({ what, detail }: { what: string; detail?: string }) {
  return (
    <div role="alert" data-testid="data-load-error" className="bg-rose-50 border border-rose-200 rounded-2xl p-6 space-y-2 text-sm text-rose-900">
      <h2 className="font-heading font-extrabold text-lg">The {what} could not be loaded</h2>
      <p>
        Your {what} have <strong>not</strong> been deleted by this error. The application could not read them from the database.
        Please do not re-create any records. Reload the page, and contact your administrator if the problem remains.
      </p>
      {detail && <p className="font-mono text-xs text-rose-700 break-words">{detail}</p>}
    </div>
  );
}
