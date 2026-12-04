# Module: Auth

## What it does

Admin sessions for `/admin`. Buyers sign in at checkout with **email + password** (phone stays on the profile).

- Login at `/admin/login` posts to `/api/auth/login`.
- JWT in httpOnly cookie `ss_admin_session`.
- `proxy.js` blocks `/admin/*` except login; logged-in users hitting login go to `/admin`.
- API routes also check `getAdminSessionFromRequest`.
- Logout: `/api/auth/logout`.

Buyer auth (checkout):

- Register / login on `/account` (header links) and on `/checkout` before placing an order.
- JWT in httpOnly cookie `ss_customer_session` (retail and approved distributors only).
- APIs: `/api/auth/customer/register`, `login`, `logout`, `me`, `upload-shop-pic`. Shop photos are stored under `public/uploads` on the server (deploy excludes that folder so uploads persist); browsers load them via `GET /api/files/uploads/[filename]` (`publicUploadUrl` in `lib/utils.js`).
- Roles: `RETAIL` (immediate access) and `DISTRIBUTOR` (`PENDING` until admin approves).
- Admin: `/admin/customers`, `GET /api/customers`, `PATCH /api/customers/[id]` (approve / decline / block / unblock).
- `POST /api/orders` requires an `ACTIVE` buyer session.

Default seed admin: `admin@agmoo.com` / `Admin@123` (from env).

## Key files

- `lib/auth.js`
- `lib/customer.js`
- `lib/validation.js`
- `proxy.js`
- `app/admin/login/page.jsx`
- `app/admin/customers/page.jsx`
- `app/api/auth/login/route.js`
- `app/api/auth/logout/route.js`
- `app/api/auth/me/route.js`
- `app/api/auth/customer/*`
- `app/api/customers/*`
- `components/account/CustomerAuthPanel.jsx`
- `app/checkout/page.jsx`
- `prisma` `Customer` model

## Rules to keep

- Protect every admin page and mutating admin API.
- Orders require buyer sign-in with `ACTIVE` status; admin cookie stays `ss_admin_session`, buyer cookie `ss_customer_session`.
- Distributors cannot sign in until admin approves (`ACTIVE`).

## Requested changes

Write new work here. Newest first. Tick the box when it is done.

- [x] we need login for buyer, when he just aboutt to checkouttt he shold ask for login , withtoutt login no one can place order, while createt accountt required field, name, shop,name, address phone, confirm phone , passowrd , confirm passowrd, no need o add phone verificaion , so while login he will required phone and password.

- [x] insead of phone number we need to keep login singup flow with email, but we will keep phone too — implemented: login uses email; signup collects phone + email.

- [x] we have two kind of role in our projec single customer or distributer, single cusomer signup form will be name, phone , addres, email, passowrd ,confirm passord. after signup he can login — implemented as `RETAIL` role.

- [x] for distributer signup form , will be name shop name, addresss, phone email passowrd confirm passowrd, shop pic, when admin approve disributter form admin then he can login otherwise not admin can approve , deciline blook unblock ditisbuter — implemented with admin Customers UI.

- [x] order of signup form input fiedl you can keep thatt best for user experiance — implemented in `CustomerAuthPanel` (name → contact → address → security; distributor adds shop name + photo).