# Marketplace integration plan

The Firestore inventory is the source of truth. No listing has been sent to an
external portal. Each adapter needs an authorized dealer/partner API account;
portal subscriptions and listing fees are separate from API implementation.

- mobile.de: Seller API, full listing lifecycle, seller ID and API authorization.
  Sandbox: https://services.sandbox.mobile.de/seller-api/openapi-docs
  Docs: https://services.mobile.de/docs/seller-api.html
- AutoScout24: Listing Creation API, data-partner account and dealer authorization.
  https://www.autoscout24.de/haendlerportal/api/
  https://m.listing-creation.api.autoscout24.com/docs
- Kleinanzeigen: official cooperation with mobile.de places eligible listings
  there under certain conditions. Confirm the dealer package and current terms,
  or use a manual listing/approved partner workflow. Do not automate its website
  with unsupported scraping or assume an independent public upload API.
  https://hilfe.kleinanzeigen.de/hc/de/articles/17087909865116-Informationen-zur-Kategorie-Auto

Before development: confirm each dealer's existing contract, the source of
truth, externally listed vehicles and provider IDs, API access, permitted image
formats and data schemas. Establish a mapping per vehicle and channel; refuse
duplicate listings, drafts, demo vehicles or incomplete offers. At first, use a
manual owner-approved publish action and show channel-specific publication state,
last sync, errors and retry. Test create/update/withdraw in sandbox before live
publication. Future automatic synchronization must be idempotent and only
withdraw an externally linked ad on sale or explicit unpublishing. Never transmit
private inquiries or customer images to marketplaces.
