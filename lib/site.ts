// Public details of the site shown in the footer and legal pages.
// Set NEXT_PUBLIC_CONTACT_EMAIL in Vercel to publish a contact address; until then, the legal pages point to
// the account page, where every data right (download, delete) can be exercised directly.
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";
export const LEGAL_UPDATED = { es: "8 de diciembre de 2026", en: "8 December 2026" };
