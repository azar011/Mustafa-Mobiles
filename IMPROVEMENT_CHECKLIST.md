# Mustafa Mobiles - Improvement Checklist

Code padichu eduthadhu (branch `ani`). Local test database la run panni test pannirukku; live la innum illa.
Order padi mela irundhu keezha pannanum.

## 0. Mudhalla confirm panna vendiyadhu (frnd / shop owner)

- [ ] UPI ID `azar1823@slc` yaarodadhu? Kaasu endha account ku poganum?
- [ ] Shop address: Dewas (MP) ah, Trichy (TN) ah?
- [ ] Live database la real customer data irukka?
- [ ] GitHub, Netlify, database access yaar kitta irukku?

## 1. Security (udane - site live la irukku)

- [x] Fake payment accept aagaradha niruthanum (`mock_sig_`, `pay_sim_`)
- [x] Admin API login illaama open aagaradha niruthanum (data reset serthu)
- [x] Orders, bookings, notifications ku login / owner check
- [x] Customer login: phone + PIN (free). OTP illa, so number yaarodadhu nu confirm aagaadhu
- [x] Fake "Google login" ah eduthudanum illa real ah pannanum
- [x] `/api/settings` la secret keys anuppakoodadhu
- [x] Use aagadha OTP and chat code remove
- [x] Code la irukkura default secrets eduthudanum
- [x] Admin password repo la irundhu eduthaachu (live DB la maathanum: `scripts/set-admin-password.mjs`)
- [x] Login, PIN, booking, order, payment, review ku rate limit

## 2. Payment (Rs.0 - UPI QR)

- [x] Dummy "Confirm & Pay", card, net banking screens eduthudanum
- [x] UPI QR + amount kaattanum
- [x] Customer UTR number enter pannanum (same UTR rendu vaati koodadhu)
- [x] Status `Verification Pending`
- [x] Admin panel la Approve / Reject
- [x] Approve aana apram mattum `Paid`
- [x] Refund: admin manual ah anuppi reference number podanum

## 3. Order bugs

- [x] Quantity 0 / negative accept aagakoodadhu
- [x] Coupon usage limit and start date check
- [x] Coupon count payment aana apram mattum koodanum
- [x] Stock mudinja product ah rendu per vaanga mudiyakoodadhu
- [x] Payment approve + order status update ore transaction la

## 4. UI

- [x] Mukkiya pages screenshot review (mobile, desktop); tablet la sideways scroll mattum check pannen; browser la signup, order, UPI, booking, admin repair flow click panni test pannen
- [x] Design: Bricolage Grotesque + Instrument Sans, brand blue, animations (owner OK venum)
- [x] Home pudhu design; Shop pudhu heading
- [x] Product detail page redesign
- [x] Cart, Checkout, Payment screen redesign
- [x] Book Service, Track, Account full redesign
- [x] Admin panel redesign
- [x] Periya page files ah chinna components ah pirikkanum
- [x] Loading, error, page-not-found screens
- [x] Accessibility check (axe): labels, contrast fix; screen reader test pannala

## 5. Hosting (Rs.0)

- [x] Netlify Free la business use allowed (confirmed)
- [x] `netlify.toml` ready
- [ ] Netlify project create (manual deploy: DEPLOY.md)
- [ ] Environment variables add
- [ ] Test deploy panni ella flow um check
- [ ] Ellam work aana apram Vercel niruthanum

## 6. Quality and maintenance

- [x] Database migrations (live ku oru vaati `migrate resolve`: DEPLOY.md)
- [x] Backup script, local restore test (live backup innum edukkala)
- [x] Payment, login, order ku automated tests (`npm test`)
- [x] CI/CD venaam; manual deploy (DEPLOY.md)
- [x] Health check: `/api/health` (uptime monitor account innum create pannanum)
- [x] Live DB la pazhaiya guess panna UPI ID clear panra SQL ready (DEPLOY.md)
- [x] Error and request logs (host logs la). Email/phone alert illa
- [x] Dependency audit: 0 vulnerabilities (Next 15.5.31)
- [x] Local performance test (`npm run perf`); live la innum pannala
- [x] Rollback steps (DEPLOY.md)

## 7. Apram (orders adhigam aana)

- [ ] Razorpay account and KYC
- [ ] Razorpay Checkout, webhook, refund (sumaar 2.36% per payment)

## Daily / weekly maintenance

| Eppo | Enna |
|---|---|
| Daily | Pending payments ah bank statement oda check |
| Weekly | Admin total = bank total ah nu tally; Netlify credits check |
| Monthly | Database backup |
