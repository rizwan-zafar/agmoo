# Module: Layout & chrome

## What it does

Root App Router layout, fonts, global CSS, and storefront chrome.

- `app/layout.jsx` — Outfit + Inter, CartProvider, ToastProvider, SiteChrome.
- `SiteChrome` hides navbar/footer on `/admin`.
- Navbar: Home, Shop, Categories, Guides, About, Contact, Sign in / Sign up (or account name), cart. White bar, red mark and active states.
- Footer: same links, Agmoo copy. Red field, white type.
- `app/globals.css` — Tailwind v4, red/white brand tokens, homepage 3D, shop fly, admin layout.

## Key files

- `app/layout.jsx`
- `app/globals.css`
- `components/common/SiteChrome.jsx`
- `components/common/Navbar.jsx`
- `components/common/Footer.jsx`
- `lib/siteSettings.js` — footer copy (singleton row)
- `app/api/site-settings/route.js`
- `app/admin/settings/page.jsx` — admin Footer editor

## Rules to keep

- Admin routes must not get the public header/footer.
- Storefront header/footer stay red and white.
- `body:has(.home-studio)` keeps homepage dark including footer spacing.
- `body:has(.admin-studio)` sets the admin background.

## Requested changes

Write new work here. Newest first. Tick the box when it is done.

- [x] Full site rebrand to red and white
- [x] brand color is red and white we need to change Header and footer accordingly

- [x] footer GET in touch part and part thatt is under logo with logo should be editable via admin

- [x] ## Feature: Bill & Warranty Generation

Add a **Calculate Bill / Generate Bill** page in the website footer.

### 1. Bill Information
The form should include the following fields:

- **Bill Generation Date:** Automatically selected with the current date.
- **Shopkeeper Name:** Auto-filled from the logged-in distributor's profile.
- **Shop Name:** Auto-filled from the distributor's profile.
- **Shop Phone Number:** Auto-filled from the distributor's profile.
- **Shop Address:** Auto-filled from the distributor's profile.
- **Customer Name:** Required input.
- **Customer Email:** Required input.
- **Customer Phone Number:** Required input.

If a distributor is logged in, their shop and personal details should automatically populate the relevant fields. These details should remain editable if needed.

### 2. Product Selection
- Provide a searchable product dropdown containing all available Agmoo products.
- Allow the user to search and select a product from the dropdown.
- If the required product is not available in the dropdown, allow the user to enter a custom product name manually.
- The selected or manually entered product should be included in the generated bill.

### 3. Warranty Calculation
- Automatically calculate a **one-year warranty** from the bill generation date.
- Display the warranty start date and expiry date on the bill.
- The warranty expiry date should be calculated automatically, not entered manually.

### 4. Generate Bill
When the user clicks the **Generate Bill** button:

1. Validate all required fields.
2. Generate a professional bill containing shopkeeper, shop, customer, product and warranty details.
3. Save the generated bill in the database.
4. Send the bill to the customer's provided email address.
5. Provide an option to download or save the generated bill as a PDF.

### 5. Distributor Bill History
- Maintain a separate bill history for each distributor.
- When a distributor logs in, they should be able to access their previously generated bills.
- Display relevant information, including:
  - Bill number
  - Bill generation date
  - Customer name
  - Customer email
  - Product name
  - Warranty expiry date
- Allow distributors to view and download previously generated bills as PDFs.

### 6. Important Implementation Requirements
- Each bill must have a unique bill number.
- Every bill must be associated with the distributor who generated it.
- Distributors must only be able to access their own bill history.
- Save a permanent snapshot of shop, customer, product and warranty details in the bill record so historical bills remain unchanged even if distributor or product information is updated later.
- Prevent duplicate bill generation if the user accidentally clicks the Generate Bill button multiple times.
- Show clear success or error messages for PDF generation, database saving and email delivery.

**Expected Outcome:** Distributors should be able to generate professional customer bills with an automatically calculated one-year warranty, email them to customers, download PDFs and maintain their complete bill history through their distributor accounts.