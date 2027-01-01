const cases = {
  diff: `Dear Candidate, You have been selected for the Data Analyst Intern position at Sahasra Labs Private Limited, Hyderabad. Stipend Rs 18,000 per month. To confirm your seat, pay Rs 900 within 24 hours to UPI nexora.hr@ybl. Send your Aadhaar card.`,
  same: `Dear Candidate, You have been selected for the Frontend Intern position at Nexora Technologies Pvt Ltd. Stipend Rs 20,000 per month. To confirm your seat, pay Rs 900 within 24 hours to UPI nexora.hr@ybl. Send your Aadhaar card.`,
};
for (const [k, text] of Object.entries(cases)) {
  const r = await fetch('http://localhost:3000/api/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
  console.log(k, r.status, JSON.stringify(await r.json()));
}
