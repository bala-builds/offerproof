import { notFound } from 'next/navigation';
import { getCase, isBrowserStore } from '../../../lib/store';
import { LEVEL_COPY } from '../../../lib/score';
import CaseReport from '../../../components/CaseReport';
import ClientCase from '../../../components/ClientCase';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const record = isBrowserStore ? null : await getCase(id);
  if (!record) return { title: 'Offer check — OfferProof' };
  const company = record.extracted?.company || 'Offer';
  const level = LEVEL_COPY[record.level]?.label || '';
  return {
    title: `${company} · ${record.id} — OfferProof`,
    description: `${level}. Score ${record.score} of 30, ${record.counts.warnings} warning signals, ${record.counts.unknown} checks that could not be made.`,
  };
}

export default async function CasePage({ params }) {
  const { id } = await params;
  if (isBrowserStore) return <ClientCase id={id} />;
  const record = await getCase(id);
  if (!record) notFound();
  return <CaseReport record={record} />;
}
