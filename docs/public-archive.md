# Vinyl Heritage public collection

The public edition contains 100 recording entries. The unit is a performance, so the Thái Thanh and Elvis Phương versions of Áo Anh Sứt Chỉ Đường Tà have separate pages. All 35 pre-existing slugs are retained. The five additions are Hương Ngọc Lan, Có Phải Em Mùa Thu Hà Nội, Ước Gì, Sắc Màu and Trống Vắng. The last title is distinct from the retired Trống Cơm test.

## Provenance

- The public reader joins guide.json to docs/admin-import-plan.json by slug. Only selected display fields are exposed. The import snapshot remains unchanged.
- The 28 pairs come from the previously published audio inventory in docs/vinylized-upload-verification.json. Local renders and new audio are excluded. The other 72 entries offer opt-in provider players (67 Deezer, five Apple Music) and direct links. Providers control playback, regional availability and duration. These previews are separate from the 28 paired files.
- The 60 Western entries and five new Vietnamese selections carry Deezer track IDs, catalog editions, cover links and ISRCs. Two older entries also have Deezer references. Check metadata at https://api.deezer.com/track/{id}. The guide year can describe the performance while the edition date describes the linked digital release. Neither date establishes when a song was written.
- Short bilingual commentaries and exhibition questions are editorial interpretations. Historical evidence is linked in individual entries. Related performances of the same work are identified separately in the prose. The covers for Chiều Một Mình Qua Phố and Nhớ Mùa Thu Hà Nội are shared illustrations selected by the owner. Artist credits for both remain open.
- The five former placeholder entries have no verified release year. They remain searchable but are omitted from the decade timeline. Individual research essays and independent secondary references are still needed for many titles.

## Operations

The local public catalog runs at /api/recovery. It does not modify the administration database. The listening guide and exhibitions use the same collection. Admin editing, contributions and authentication still depend on the external server.

When the API is restored, export the remote catalog first. Match on stable slugs and exact releases, reconcile publication state and replace local IDs with canonical database IDs. Check references and media before importing. Only switch NEXT_PUBLIC_ARCHIVE_SOURCE to remote after reconciling the catalogs and implementing the playable filter there. A new build is required.

Run node scripts/verify-public-archive.cjs for the inventory checks. Pass a running site's base URL as the first argument to also exercise the public API and bilingual routes.
