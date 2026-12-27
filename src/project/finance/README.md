# Financial evidence

AccountId renders native accounts, delegates, members, recipients and signers. The order form displays the Vara address for a valid payer and accepts earlier Hex bookmarks. Payment messages and transaction hashes keep their original representation.

[Dashboard](../README.md) shows Vault balances and burn orders separately from native proxy balances, approvals and business payments. OrderView resolves the ledger, payer and decimal nonce. Native transfer pages cover bounded block ranges and expose gaps. A balance alone cannot establish the origin of funds. Confirmation uses the SDK in [Duties](../duties/README.md).

The order lookup uses the shared multi-query grid for the ledger, account and nonce. Treasury and native history share the single-field query layout.

Use `npm test` for ledger selection and amount handling, then `npm run test:dev` for public vault and order reads.
