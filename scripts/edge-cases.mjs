const long = `From: Sri Venkateswara Institute of Technology and Management Sciences <hr@srims.edu.in>
Subject: Internship Offer - Campus Relations Intern

Dear Candidate,
You have been selected for the Campus Relations Intern position at Sri Venkateswara Institute of Technology and Management Sciences.
Stipend: Rs 12,000 per month. Duration: 3 months, joining 12 Jan 2027.
To confirm your seat, pay a registration fee of Rs 750 within 30 minutes to UPI srims.hr@ybl.
Also send a photo of your Aadhaar card and your bank passbook for salary setup.
Regards,
S. Rao, HR, srims.hr@ybl`;
const tel = `శుభాకాంక్షలు!

మీకు మా కంపెనీలో ఇంటర్న్షిప్ అవకాశం లభించింది. స్టైపెండ్ నెలకు రూ. 8,000.
సీటు ఖరారు చేసుకోవడానికి 24 గంటల్లో రూ. 500 చెల్లించండి. UPI: campus.hr@ybl
ఆధార్ కార్డు ఫోటో పంపండి.`;
for (const [label, body] of [
  ['long', { text: long, website: 'https://srims.edu.in' }],
  ['telugu', { text: tel }],
]) {
  const r = await fetch('http://localhost:3000/api/analyze', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  console.log(label, r.status, JSON.stringify(await r.json()));
}
