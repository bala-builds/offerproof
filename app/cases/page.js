import { isBrowserStore, listCases } from '../../lib/store';
import { LEVEL_COPY } from '../../lib/score';
import CaseLog from '../../components/CaseLog';
import ClientCases from '../../components/ClientCases';

export const dynamic = 'force-dynamic';

export default async function CasesPage() {
  if (isBrowserStore) {
    return (
      <div className="shell">
        <ClientCases />
      </div>
    );
  }

  const cases = await listCases();
  const samples = cases.filter((c) => c.isSample).length;

  return (
    <div className="shell">
      <section style={{ padding: '42px 0 6px' }}>
        <h1 style={{ fontSize: 'clamp(1.8rem, 3.2vw, 2.4rem)' }}>Every offer that has been checked</h1>
        <p className="lede" style={{ marginTop: 12 }}>
          {cases.length} cases, {samples} of them sample data. New submissions are compared against everything here,
          which is how the same UPI ID or the same wording shows up under a second company name.
        </p>
      </section>

      <div style={{ paddingBottom: 60 }}>
        <CaseLog cases={cases} levelCopy={LEVEL_COPY} />
      </div>
    </div>
  );
}
