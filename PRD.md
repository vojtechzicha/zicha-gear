# zicha-gear: PRD

A single-user inventory of the household's electronics: what each thing is, its paperwork (invoice, warranty,
service), where it is, and what it is plugged into. Built for two jobs: answering "where is it and is it still
under warranty?" in seconds, and walking the flat with a phone for an inventura.

Address: https://gear.zicha.dev. UI in Czech and English (switch in the header; data is stored as entered).

## Decisions (2026-12-13)

| Topic | Decision |
|---|---|
| Stack | Next.js 16 + Payload 3 on MongoDB (Atlas in production), Tailwind 4, pnpm, Vercel; same pattern as manga-reader and szz-flashcards |
| Sign-in | Microsoft personal accounts, sessions in MongoDB. Only `ALLOWED_EMAILS` may sign in; checked at the callback and on every request |
| Files | Invoices, manuals, warranty cards and photos live in OneDrive (`ONEDRIVE_BASE_PATH`) through Microsoft Graph. The app stores the drive item id and link, never the bytes. Uploads go straight from the browser to OneDrive with an upload session (Vercel caps request bodies at ~4.5 MB) |
| Cables and accessories | Tracked, but lightly. An installed cable can be just the spec on a connection; a spare is an item with a quantity in a box. No purchase required |
| Wiring | Physical connections only: HDMI, eARC, Ethernet, USB, RS-232, audio, power. Network config (VLANs, firewall) stays in the UniFi audit |
| Data in git | None. Real inventory (serials, MACs, invoices, flat layout) lives only in the database and OneDrive. The seed file sits outside the repo |
| Imports | Seed from the home map, then Alza orders (Chrome), Apple Mail order confirmations and invoices, Fakturoid expenses, YNAB for prices. All go through the same validated import function (`src/lib/gear/import.ts`) the Claude connector will use |
| Backups | Nightly `mongodump` of Atlas onto vz-nas (a share with snapshots); OneDrive files already reach the NAS through Cloud Sync. Set up last, with the owner's approval |

## Model

- **Place** (`places`): a tree. Flat → room → spot (TV cabinet, behind the TVs, library, working desk) → box/shelf.
  Every place has a short code printed on its label (QR). Rooms can carry floor-plan geometry.
- **Item** (`items`): kind (device, cable, accessory), category, brand, model, serial, status (in use, spare, stored,
  lent, in repair, sold, disposed, lost), exactly one current place with a move history, quantity (accessories and
  spare cables), ports, network identity (MAC, IP, network) for networked devices, warranty, documents, notes.
  Each item gets an asset tag (`ZG-0001`) for its label.
- **Purchase** (`purchases`): shop, order number, date, price, business or personal, invoice; one purchase covers
  many items.
- **Connection** (`connections`): item A port → item B port, medium, label (C1…), the cable as an item or just a spec.
- **Service event** (`service-events`): claim, repair, firmware, battery, maintenance, with cost and documents.
- **Document** (`documents`): a OneDrive file or a link: invoice, manual, warranty card, photo, receipt.
- **Inventura** (`inventories`): a dated walk of one place: each item found, missing or moved here.

## Screens

1. Overview: floor plan with rooms and counts; what needs attention (warranties ending, items with no invoice,
   places not checked for a long time).
2. Place: what is there, sub-places, and the wiring sheet for the place drawn from its connections.
3. Item: identity, where it is and how it got there, purchase and warranty timeline, service history, documents,
   connections.
4. Warranties: everything with a warranty, by end date.
5. Inventura (phone): pick a place, tick off items, scan box labels, record the result.

Editing happens in the admin (`/admin`) at first; the frontend is for finding, reading and the inventura.

## Order of work

1. Skeleton, model, sign-in, local seed (this slice: overview → place → item → wiring sheet).
2. Imports: Alza, Apple Mail, Fakturoid, YNAB.
3. Inventura mode and printable labels.
4. Claude connector (`/api/mcp`, same OAuth pattern as zicha-study).
5. Production: GitHub, Atlas, Vercel, Entra redirect, DNS, NAS backup (each needs the owner's go-ahead).
