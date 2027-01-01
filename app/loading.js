export default function Loading() {
  return (
    <div className="shell" style={{ padding: '48px 0 80px' }}>
      <div style={{ height: 12, width: 160, background: 'var(--bg-tint)', borderRadius: 6, marginBottom: 18 }} />
      <div style={{ height: 40, width: '60%', background: 'var(--bg-tint)', borderRadius: 8, marginBottom: 12 }} />
      <div style={{ height: 16, width: '42%', background: 'var(--bg-tint)', borderRadius: 6, marginBottom: 28 }} />
      <div style={{ height: 190, background: 'var(--bg-soft)', borderRadius: 12, border: '1px solid var(--line)' }} />
    </div>
  );
}
