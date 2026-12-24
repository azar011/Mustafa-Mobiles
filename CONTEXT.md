# Project context

Mustafa Mobiles is a mobile shop in Tiruchirappalli. The site sells products and takes repair bookings with doorstep pickup within 20 KM.

## Users
| Who | Login | Can do |
|---|---|---|
| Customer | Mobile number + 4 to 6 digit PIN, `/account` | Buy, book repairs, track, cancel, review |
| Guest | None | Buy, book, and track with order number + phone |
| Admin | Email + password, `/admin/login` | Everything in the admin panel |

Forgot PIN: customer messages the shop on WhatsApp and the admin resets it. A reset signs out all old sessions. There is no OTP, so phone numbers are not verified.

## Payment (manual UPI, no gateway fee)
1. Customer scans the UPI QR and pays.
2. Customer enters the UTR number.
3. Admin checks the bank statement, then approves or rejects it in **Payments**.
4. Only an approved payment marks the order or booking as paid.

The UPI ID comes from **Admin > Settings**. The Razorpay code is dormant.

## Product order
Order placed > paid > admin calls and confirms (stock reduces) > packed > out for delivery or store pickup > delivered.
Cancelling a paid order starts a refund. The admin sends the money and records the UTR.

## Repair booking
Booked > pickup fee > pickup > inspection > quotation > customer approves or declines > repair > payment > delivery.

## Current state
- Database: PostgreSQL on Neon.
- Hosting: live on Vercel, moving to Netlify Free with manual deploys.

## Still open
- Shop owner to confirm the UPI ID and address in **Admin > Settings**.
- Replace the wrong product photos.
- Test one real UPI payment and one full order on a real phone.
- Reviews publish immediately; there is no hide or delete button.
