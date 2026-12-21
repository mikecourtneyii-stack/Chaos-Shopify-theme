# CHAOS theme: review guide for Codex

This repo is the Shopify theme for CHAOS (chaoslooksgoodonher.com), a premium women's lifestyle apparel brand. Claude writes the changes; Codex reviews each pull request; Mike Courtney (owner) approves every merge.

## How the loop works
1. Claude opens a pull request into `preview`. The `preview` branch is connected to the UNPUBLISHED Shopify theme "Chaos-Shopify-theme/preview" (id 163377807551). Merging deploys to that preview theme only, never to the live store.
2. Codex reviews the code. Claude fixes review comments for up to 3 rounds, then hands over to Mike.
3. Mike merges. Anything that goes live (publishing a theme, merging to `main`) needs Mike's explicit approval.
4. Each PR includes desktop (1440px) and mobile (390px) screenshots, because code review can't judge the look.

## Hard boundaries (flag any PR that breaks one as P0)
- No publishing a theme or changing the live (main) theme without Mike's approval.
- No purchases, app installs, paid generation credits or new fees.
- No changes to live product listings, prices, SKUs, discounts, menus, fulfillment or customer emails from theme code or scripts.
- Never put internal mood/AI concept images (assets/mood-*.jpg) into product media, feeds, ads, or anything shoppers could mistake for the product. They are labelled "Mood reference" on the preview only.
- No false advertising: product imagery must match the real product (print, placement, size, color). A color must only show its own photos; hide an image rather than show another color's.
- Never hard-code a price or saving that can drift from Shopify; read prices from Liquid objects. The set saving must match the live automatic discount ($18 off hoodie + joggers).
- No secrets, tokens or customer data in the repo.

## Brand rules to check against
- Look: quiet premium (Alo / SKIMS feel). Palette ink #171716 / #191918, paper/ivory #F8F6F1 / #FAF8F4, oat #EEE5DE, dusty rose #BE858B / #B87980, espresso #493A32. Rectangular controls (2px radius), no pills.
- Type: lowercase "chaos" wordmark; display headings in Unbounded (self-hosted); body in Figtree/DM Sans. Sentence case, no all-caps body copy.
- Voice: short, dry, a little witty. No age jokes, no "front/back explainer" taglines, no looping marquees or tickers.
- Collections: Signature, The Fine Print (dark editorial treatment, "Read it twice."), In Motion ("The Coffee Edit"), Pickleball Club ("Club Essentials").
- Mobile first: tap targets about 38px or more, no horizontal page scroll, images keep their aspect ratios.

## Things worth catching in review
- Liquid errors, unclosed tags, schema names over 25 characters (Shopify rejects them).
- Anything that hides content until JavaScript runs without a fallback (images or cards that stay invisible).
- Accessibility: alt text, aria labels on icon buttons, focus states, reduced-motion support.
- Edits to Horizon core files: keep them minimal and commented with "CHAOS".
- Changes that would affect the live theme, checkout, or product data.
