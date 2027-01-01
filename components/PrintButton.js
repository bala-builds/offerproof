'use client';

export default function PrintButton() {
  return (
    <button className="button secondary small" type="button" onClick={() => window.print()}>
      Print or save as PDF
    </button>
  );
}
