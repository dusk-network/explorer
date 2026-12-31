# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased

### Added

### Changed

- Load the world map and peer-location data only on the home page instead of bundling them into the shared layout chunk
- Upgrade to `@duskit/css` 3 and `@duskit/ui` 6, whose own tokens replace the explorer's copies of them
- Read the node, the archive, Dusk Domains and Sozu with `@dusk-network/primitives`, `archive`, `contracts` and `protocols` 0.1 and `networks` 0.6, in place of `app-core`

### Removed

### Fixed

- Give the home, blocks, transactions and provisioners pages distinct search and link previews, and make the Dusk Explorer icon legible on light and dark backgrounds

## [2.0.0] - 2026-12-06

### Added

- Describe the explorer to search engines and link previews: a picture for shared links, a robots.txt and sitemap, and, without JavaScript, what the explorer is and its official addresses; testnet's and devnet's pages stay out of search results

### Changed

- Upgrade to SvelteKit 3, `cross-spawn` 7.1.2, and `ws` 8.23.1 in the deploy lockfile

### Fixed

- Keep amounts past 9,007,199 DUSK exact to the LUX, as the node gives them: in their tooltips, totals, order and raw details
- Keep a transaction's sender and receiver whole in a phone's list: the receiver goes to the next line when both don't fit
- Keep both parties whole beside the largest amounts on a 320 px phone: the amount and its time go under them when the row is too narrow
- Line up the numbers of the home page's cards, and keep the line under each inside its card
- Fit the provisioners table on the page from 1024 px, and keep a sorted column's label over its numbers
- Keep an exact amount on one line in its tooltip, the tooltip's arrow on what it's about
- Show button labels' descenders, a switch's knob in its track, and the footer at the window's foot after a search that found nothing
- Let screen readers read a tooltip as the description of what it is about
- Show the home page's numbers when two node locations share one point

## [1.8.0] - 2026-11-21

### Changed

- Link the other networks' explorers at their own domains
- Say the same things in fewer words: units in column headers, short relative times and dates without the weekday
- Head every detail page with what it is and its key fact ("Block 5,807,008", "Transfer of 2,419.879265012 DUSK", "Call to transfer_remote"), with its status and time below
- Show accounts and IDs in full on the pages about them, 6…6 elsewhere and 4…4 in phone lists

### Fixed

- Make tooltip text readable in both themes

## [1.7.5] - 2026-11-03

### Changed

- Move to explorer.dusk.network and explorer.testnet.dusk.network, with old links redirected

## [1.7.4] - 2026-11-03

### Added

- Open a block by its height, also at `/block/<height>` [#26]
- Add a switch to show provisioners with no stake [#63]

### Removed

- Remove the token pages, which only showed sample data [#90]

### Fixed

- Show the explorer's own page for a page that isn't there
- Say an account address isn't valid, rather than that the network couldn't be read [#30]
- Round the average gas price to two decimals [#71]
- Change the network dot when the node stops answering [#19]

## [1.7.3] - 2026-11-03

### Changed

- Show who generated each block on the home page, and a contract call's method in transaction rows and on the transaction page
- Show a chevron on technical details

### Fixed

- Keep a long hash inside its tooltip

## [1.7.2] - 2026-11-03

### Changed

- Show Copied on the copy button, fade messages in place, open and close technical details, and say what a card loads beside a throbber

## [1.7.1] - 2026-11-02

### Added

- Show who generated each block in the blocks list
- Add a line under each home page number: the price's 24h change, the stake's share of the circulating supply, the last block's age, and public and shielded transactions

### Changed

- Show a block's fees and how full it was in the blocks list, instead of gas used and average gas price
- Fit the home page's number cards to their numbers, with the other numbers beside the map

## [1.7.0] - 2026-11-02

### Added

- Add .dusk name search and primary names on account and transaction pages
- Add From / To and Amount to transaction lists
- Name the contract a call went to, with plain words for common calls
- Add an account's stake and stake rewards to its page
- Add a search to the provisioners page
- Show primary .dusk names in the From / To of transaction lists
- Say at the top of a test network that test DUSK has no value
- Lead the transaction page with one sentence: who sent how much to whom, its status and time
- Name the DuskEVM bridge and Sozu, and show the DuskEVM address a deposit pays
- Find provisioners by .dusk name
- Say by the last block whether new blocks come: Live, or Waiting for blocks
- Say in a row of its own whether a transaction is public or shielded, and what that shows
- Link a deposit's DuskEVM address to the DuskEVM explorer
- Say how much stDUSK an account holds from staking with Sozu
- Add the "/" key to go to the search
- Name DuskEVM's contracts, each of Sozu's contracts and the bridge accounts
- Link a deposit to DuskEVM to the DuskEVM transaction that delivered it

### Changed

- Say "Public" or "Shielded" in words next to the transaction type
- Move gas price and limit from transaction lists to the transaction page
- Lead the transaction page with status, sender, receiver and amount, with full IDs on wide screens
- Show memos as text, with hex as an option
- Round dollar values to cents, give the gas price in LUX and separate thousands everywhere
- Show the full time when hovering a list's relative time
- Lead an account page with the searched name, then its primary name
- Say "Public balance" and what an account page shows
- Say a .dusk name has no public address, not no Moonlight address
- Show search on phones without opening the menu, and say it takes .dusk names
- Keep the search text after a miss, say why nothing was found and offer the .dusk name to try
- Link provisioners to their account page, and keep their rows short on phones
- Move "Show more" and the count to the bottom of lists
- Show no DUSK price, market cap or dollar values off mainnet
- Fold gas, nonce and payload under "Technical details" on the transaction page
- Show transaction types in plain words, with the full method name beside them
- Show DUSK with at most four decimals in lists, and in full on detail pages and on hover
- Show times in the viewer's time zone with its name, and IDs in lists as their first and last six characters
- Say "Completed" or "Failed" for a transaction's status
- Call an account with a stake a provisioner, with an estimated date for its eligibility
- Show a failed search in place of the previous page, and say when a searched ID is shortened
- Match the Dusk web wallet's look: its fonts, calm colours in light and dark, and its top bar
- Move the pages to a bar at the bottom of the screen on phones, in place of the menu
- Show the home page's numbers as cards, with their labels above them
- Show lists as rows: an icon, who and what, then the amount and the time
- Show IDs and addresses in full on the transaction page, their ends set apart, each with Copy
- Give a transaction's status and time once, under its sentence, and leave out an empty memo
- Keep field help to the terms that need it
- Lead the home page with four numbers as cards, the rest in one smaller row
- Leave gas off the home page's blocks, and give a block's average gas price only when it has one
- Lead the block page with its height, time and transaction count, with technical details folded
- Show an account's balances as cards and a provisioner's stake as rows, with the address in full and Copy
- Say Sent, Received or Sent to itself for an account's transfers, with signed amounts
- Show provisioners as rows, with the owner's address when it isn't the staking key
- Move the blocks list's count and "Show more" to the bottom
- Say "Page not found" with a way home, and say plainly when a list is empty or failed to load
- Set section heads, column heads and the numbers' labels in small mono capitals, section heads between grey brackets
- Show the DUSK wordmark and EXPLORER in the top bar
- Show links to blocks, transactions and accounts, and text links, in blue, and block heights in mono
- Lead the home page with the network's map, saying what its rings are, and the four main numbers beside it
- Give a transaction's own ID as text to copy, not as a link to its own page
- Show a transaction's status in green when it went through and in red when it failed
- Mark rounded numbers with "≈" instead of "~"
- Set detail pages' labels in a column on wide screens, each value and its Copy right after it
- Pulse the map's rings softly, and keep them still when motion is reduced
- Show only plain words for a transaction's type in lists, and its function under Technical details
- Call an account's own stake its native stake
- Say where the map's node locations come from and how precise they are
- Give times on the viewer's own clock, 12 or 24 hours, in English words
- Show amounts and fees under 0.01 DUSK with two significant digits
- Shorten IDs with "…", and contract IDs to their first and last six characters
- Call a transaction that carries blobs a "Data blob"
- Shorten IDs the same way as the Dusk wallets and the bridge
- Say Method, Gas used of the limit, and Fee paid, as the Dusk wallets do
- Strike through what a failed transaction would have sent, and say its sender only tried
- Show new blocks as soon as the node accepts them
- Load transactions 25 at a time on the transactions page and an account's page, the next ones with Show more
- Load pages faster
- Say Stake, Unstake or Claim rewards for calls to the stake contract, in lists and in the transaction's sentence

### Fixed

- Fix amounts and fees missing from the transaction page when the DUSK price isn't available
- Fix keyboard focus getting stuck on the memo and payload switches
- Fix staking addresses and transaction IDs shown in capitals on phones
- Fix unnamed switches, copy buttons, search button and block arrows for screen readers
- Fix type badges running into the card edge and the small Dusk Domains link on phones
- Fix float noise in stake amounts
- Fix field help that only worked on hover, and brackets read out in card titles
- Fix low contrast of short addresses beside names
- Fix "60 seconds ago" and other times that should round up to the next unit
- Fix receivers' names cut short in phone lists
- Fix a public sender's address wrapping onto two lines on the transaction page
- Fix a search that found nothing keeping the previous page's address
- Fix long names in lists cut off without an ellipsis
- Fix a transaction's status and time splitting over two lines on phones
- Fix help buttons all named "More information" for screen readers
- Fix an account page's heading holding its ↗ link
- Fix an unnamed contract's ID cut twice in phone lists
- Fix "Records changed" missing for Dusk Domains calls that replace a name's records
- Fix the .dusk name offered after a search miss: one for a subname, none for 0x input
- Fix a .dusk name whose address isn't a valid key opening an account page

## [1.6.0] - 2026-03-25

### Changed

- chore: upgrade to Svelte 5 and Vite 7 [#278]
- chore: dependency update to address newfound vulnerabilities [#279]

## [1.5.0] - 2026-02-04

### Added

- Add Tokens page dusk-network/rusk#3415
- Add support for transactions' blob hashes dusk-network/rusk#3804
- Provisioner table now supports sorting across all columns dusk-network/rusk#3924
- Add rank column for provisioners based on active stake dusk-network/rusk#3924
- Display of owner/consensus key separation for each staker dusk-network/rusk#3925

### Changed

- Replace "TX last 100 blocks" with total historical transaction count from `/on/stats/tx_count` dusk-network/rusk#3626
- Use supply.dusk.network for circulating supply dusk-network/rusk#3757
- The `from` and `to` fields are now always shown in moonlight transactions regardless of the transaction's type dusk-network/rusk#3804
- Explorer now reads circulating supply from `https://supply.dusk.network/` directly. CORS and cache headers applied via Cloudflare dusk-network/rusk#3847
- No longer rely on Vite dev proxy for `/supply` during development dusk-network/rusk#3847
- Hide provisioners with no active or locked stake from the provisioners list dusk-network/rusk#3930
- Change ranking column to take the full provisioner list into account dusk-network/rusk#3931
- Update dependencies to address potential security issues dusk-network/rusk#3985

### Removed

- Deleted API URL plumbing (`makeApiUrl`, `ensureTrailingSlash`) and the `apiGet` helper. Removed `VITE_API_ENDPOINT` environment variable. dusk-network/rusk#3847

## [1.4.0] - 2025-05-22

### Added

- Add account address copy button (Account page) dusk-network/rusk#3698
- Add value property to Transaction Details dusk-network/rusk#3699

### Changed

- Change transaction details arrangement (Transaction Details page) dusk-network/rusk#3720
- Change transaction list to use a single GraphQL query (Account page) dusk-network/rusk#3739

## [1.3.3] - 2025-05-05

### Fixed

- Fix transaction type badges get wrapped dusk-network/rusk#3692
- Fix Transaction and Block entries have different row heights (Home page) dusk-network/rusk#3694

## [1.3.2] - 2025-04-29

### Fixed

- Fix truncated provisioners addresses when copied while on mobile view dusk-network/rusk#3675
- Fix line height and letter spacing not being applied to the account balance's container dusk-network/rusk#3676

## [1.3.1] - 2025-04-16

### Changed

- Change address to use mono font family (Account page) dusk-network/rusk#3667

## [1.3.0] - 2025-04-16

### Added

- Add copy buttons to appropriate fields dusk-network/rusk#3620

### Changed

- Change balance appearance (Account overview page) dusk-network/rusk#3612
- Change transaction API requests to execute in parallel dusk-network/rusk#3655
- Change Addresses and IDs to monospaced font dusk-network/rusk#3640
- Change data arrangement for improved information hierarchy (Provisioners page) dusk-network/rusk#3641

### Fixed

- Fix overview pane spacing (Account page) dusk-network/rusk#3639

## [1.2.0] - 2025-04-07

### Added

- Add "nonce" to transaction details page (Public transactions) dusk-network/rusk#3578
- Add "in/out" indicator for transfer operations (Account page) dusk-network/rusk#3579

### Changed

- Change provisioner rewards column to be more readable dusk-network/rusk#3581

### Fixed

- Fix current balance showing "Loading..." for empty accounts dusk-network/rusk#3576
- Fix Account page does not reload content on key change dusk-network/rusk#3591
- Fix badge widths to maintain consistent sizing dusk-network/rusk#3483

## [1.1.1] - 2025-03-17

- Add current balance (Account page) dusk-network/rusk#3564

## [1.1.0] - 2025-03-17

### Added

- Add Account page dusk-network/rusk#3454

### Changed

- Replace legacy event system with RUES dusk-network/rusk#3425

### Removed

- Remove version number from app title dusk-network/rusk#3338

### Fixed

- Fix wrong owner key shown in provisioners table dusk-network/rusk#3377
- Fix current year not displayed in footer dusk-network/rusk#3545

## [1.0.1] - 2025-01-07

### Fixed

- Fix Owner key (Provisioners page) dusk-network/rusk#3305

## [1.0.0] - 2024-12-22

### Added

- Add stake maturity information (Provisioners page) dusk-network/rusk#3218
- Add "owner" field to provisioners dusk-network/rusk#3215

### Changed

- Change Stake details labels dusk-network/rusk#3218
- Change Transaction Type tooltips dusk-network/rusk#3249

### Fixed

- Fix inactive stake shown as active on mobile dusk-network/rusk#3218

## [0.3.0] - 2024-12-03

### Added

- Add error message for failed transactions dusk-network/rusk#2220
- Add tooltips to current and pending stake to show exact amounts dusk-network/rusk#2363
- Add `memo` and `isDeploy` fields to transactions dusk-network/rusk#2362
- Add `txType` fields in transactions dusk-network/rusk#2347
- Add `json` payload to block details dusk-network/rusk#2364
- Add decode feature for the `memo` field dusk-network/rusk#2527
- Add top node info to StatisticsPanel dusk-network/rusk#2613
- Add Provisioners page dusk-network/rusk#2649
- Add check for transaction existence in mempool dusk-network/rusk#2877

### Changed

- Change `raw` payload to `json` in transaction details dusk-network/rusk#2364
- Change average gas price display value to “lux” dusk-network/rusk#2416
- Update blocks table headers – `FEE` to `GAS`, `AVG` to `AVG PRICE`, and
  `TOTAL` to `USED` dusk-network/rusk#2416
- Update block rewards tooltip information dusk-network/rusk#2166
- Hide "Show More" button when error occurs dusk-network/rusk#2585
- Update footer layout dusk-network/rusk#2640
- Change WorldMap location dusk-network/rusk#2613
- Change network info to fetch locally dusk-network/rusk#2662
- Update Moonlight icon for visual consistency dusk-network/rusk#3038
- Update hosted Explorer links dusk-network/rusk#3064

### Fixed

- Fix improper computation of transaction fees dusk-network/rusk#2348
- Fix shield icons for transaction types dusk-network/rusk#2389
- Fix Gas Used meter behavior when Gas Limit is zero dusk-network/rusk#2668
- Fix Cluster Location layout dusk-network/rusk#3034

## [0.2.0] - 2024-08-26

### Added

- Add DEVNET option to dropdown menu in the navbar dusk-network/rusk#2159
- Add conditional rendering for layout based on screen size dusk-network/rusk#2061
- Add accessible name to gas-used progress bar dusk-network/rusk#2037
- Add accessible name to navbar button on mobile dusk-network/rusk#2036
- Add warning for stale market data dusk-network/rusk#1892

### Changed

- Update separator line colors in StatisticsPanel dusk-network/rusk#2039
- Update labels in StatisticsPanel for clarity dusk-network/rusk#2034
- Update font-display to "swap" for custom fonts, improving performance dusk-network/rusk#2025
- Optimize auto re-renders of relative times dusk-network/rusk#2059

### Fixed

- Fix “Average Fee Paid” label dusk-network/rusk#2057
- Fix list items alignment on mobile dusk-network/rusk#2056

## [0.1.0] - 2024-07-24

### Added

- Add initial release for the Explorer module dusk-network/rusk#2017

<!-- ISSUES -->

dusk-network/rusk#1892: https://github.com/dusk-network/rusk/issues/1892
dusk-network/rusk#2017: https://github.com/dusk-network/rusk/issues/2017
dusk-network/rusk#2025: https://github.com/dusk-network/rusk/issues/2025
dusk-network/rusk#2034: https://github.com/dusk-network/rusk/issues/2034
dusk-network/rusk#2036: https://github.com/dusk-network/rusk/issues/2036
dusk-network/rusk#2037: https://github.com/dusk-network/rusk/issues/2037
dusk-network/rusk#2039: https://github.com/dusk-network/rusk/issues/2039
dusk-network/rusk#2056: https://github.com/dusk-network/rusk/issues/2056
dusk-network/rusk#2057: https://github.com/dusk-network/rusk/issues/2057
dusk-network/rusk#2059: https://github.com/dusk-network/rusk/issues/2059
dusk-network/rusk#2061: https://github.com/dusk-network/rusk/issues/2061
dusk-network/rusk#2159: https://github.com/dusk-network/rusk/issues/2159
dusk-network/rusk#2166: https://github.com/dusk-network/rusk/issues/2166
dusk-network/rusk#2220: https://github.com/dusk-network/rusk/issues/2220
dusk-network/rusk#2347: https://github.com/dusk-network/rusk/issues/2347
dusk-network/rusk#2348: https://github.com/dusk-network/rusk/issues/2348
dusk-network/rusk#2362: https://github.com/dusk-network/rusk/issues/2362
dusk-network/rusk#2363: https://github.com/dusk-network/rusk/issues/2363
dusk-network/rusk#2364: https://github.com/dusk-network/rusk/issues/2364
dusk-network/rusk#2389: https://github.com/dusk-network/rusk/issues/2389
dusk-network/rusk#2416: https://github.com/dusk-network/rusk/issues/2416
dusk-network/rusk#2527: https://github.com/dusk-network/rusk/issues/2527
dusk-network/rusk#2585: https://github.com/dusk-network/rusk/issues/2585
dusk-network/rusk#2613: https://github.com/dusk-network/rusk/issues/2613
dusk-network/rusk#2640: https://github.com/dusk-network/rusk/issues/2640
dusk-network/rusk#2649: https://github.com/dusk-network/rusk/issues/2649
dusk-network/rusk#2662: https://github.com/dusk-network/rusk/issues/2662
dusk-network/rusk#2668: https://github.com/dusk-network/rusk/issues/2668
dusk-network/rusk#2877: https://github.com/dusk-network/rusk/issues/2877
dusk-network/rusk#3034: https://github.com/dusk-network/rusk/issues/3034
dusk-network/rusk#3038: https://github.com/dusk-network/rusk/issues/3038
dusk-network/rusk#3064: https://github.com/dusk-network/rusk/issues/3064
dusk-network/rusk#3215: https://github.com/dusk-network/rusk/issues/3215
dusk-network/rusk#3218: https://github.com/dusk-network/rusk/issues/3218
dusk-network/rusk#3249: https://github.com/dusk-network/rusk/issues/3249
dusk-network/rusk#3305: https://github.com/dusk-network/rusk/issues/3305
dusk-network/rusk#3338: https://github.com/dusk-network/rusk/issues/3338
dusk-network/rusk#3377: https://github.com/dusk-network/rusk/issues/3377
dusk-network/rusk#3425: https://github.com/dusk-network/rusk/issues/3425
dusk-network/rusk#3415: https://github.com/dusk-network/rusk/issues/3415
dusk-network/rusk#3454: https://github.com/dusk-network/rusk/issues/3454
dusk-network/rusk#3483: https://github.com/dusk-network/rusk/issues/3483
dusk-network/rusk#3545: https://github.com/dusk-network/rusk/issues/3454
dusk-network/rusk#3564: https://github.com/dusk-network/rusk/issues/3564
dusk-network/rusk#3564: https://github.com/dusk-network/rusk/issues/3576
dusk-network/rusk#3578: https://github.com/dusk-network/rusk/issues/3578
dusk-network/rusk#3579: https://github.com/dusk-network/rusk/issues/3579
dusk-network/rusk#3581: https://github.com/dusk-network/rusk/pull/3581
dusk-network/rusk#3591: https://github.com/dusk-network/rusk/issues/3591
dusk-network/rusk#3612: https://github.com/dusk-network/rusk/issues/3612
dusk-network/rusk#3620: https://github.com/dusk-network/rusk/issues/3620
dusk-network/rusk#3626: https://github.com/dusk-network/rusk/issues/3626
dusk-network/rusk#3639: https://github.com/dusk-network/rusk/issues/3639
dusk-network/rusk#3640: https://github.com/dusk-network/rusk/issues/3640
dusk-network/rusk#3641: https://github.com/dusk-network/rusk/issues/3641
dusk-network/rusk#3655: https://github.com/dusk-network/rusk/issues/3655
dusk-network/rusk#3667: https://github.com/dusk-network/rusk/issues/3667
dusk-network/rusk#3675: https://github.com/dusk-network/rusk/issues/3675
dusk-network/rusk#3676: https://github.com/dusk-network/rusk/issues/3676
dusk-network/rusk#3692: https://github.com/dusk-network/rusk/issues/3692
dusk-network/rusk#3694: https://github.com/dusk-network/rusk/issues/3694
dusk-network/rusk#3698: https://github.com/dusk-network/rusk/issues/3698
dusk-network/rusk#3699: https://github.com/dusk-network/rusk/issues/3699
dusk-network/rusk#3720: https://github.com/dusk-network/rusk/issues/3720
dusk-network/rusk#3739: https://github.com/dusk-network/rusk/issues/3739
dusk-network/rusk#3757: https://github.com/dusk-network/rusk/issues/3757
dusk-network/rusk#3804: https://github.com/dusk-network/rusk/issues/3804
dusk-network/rusk#3847: https://github.com/dusk-network/rusk/issues/3847
dusk-network/rusk#3924: https://github.com/dusk-network/rusk/issues/3924
dusk-network/rusk#3925: https://github.com/dusk-network/rusk/issues/3925
dusk-network/rusk#3930: https://github.com/dusk-network/rusk/issues/3930
dusk-network/rusk#3931: https://github.com/dusk-network/rusk/issues/3931
dusk-network/rusk#3985: https://github.com/dusk-network/rusk/issues/3985
[#19]: https://github.com/dusk-network/explorer/issues/19
[#26]: https://github.com/dusk-network/explorer/issues/26
[#30]: https://github.com/dusk-network/explorer/issues/30
[#63]: https://github.com/dusk-network/explorer/issues/63
[#71]: https://github.com/dusk-network/explorer/issues/71
[#90]: https://github.com/dusk-network/explorer/issues/90
[#278]: https://github.com/dusk-network/explorer/pull/278
[#279]: https://github.com/dusk-network/explorer/issues/279

<!-- VERSIONS -->

[Unreleased]: https://github.com/dusk-network/explorer/tree/main
[2.0.0]: https://github.com/dusk-network/explorer/tree/explorer-v2.0.0
[1.8.0]: https://github.com/dusk-network/explorer/tree/explorer-v1.8.0
[1.7.5]: https://github.com/dusk-network/explorer/tree/explorer-v1.7.5
[1.7.4]: https://github.com/dusk-network/explorer/tree/explorer-v1.7.4
[1.7.3]: https://github.com/dusk-network/explorer/tree/explorer-v1.7.3
[1.7.2]: https://github.com/dusk-network/explorer/tree/explorer-v1.7.2
[1.7.1]: https://github.com/dusk-network/explorer/tree/explorer-v1.7.1
[1.7.0]: https://github.com/dusk-network/explorer/tree/explorer-v1.7.0
[1.6.0]: https://github.com/dusk-network/explorer/tree/explorer-v1.6.0
[1.5.0]: https://github.com/dusk-network/explorer/tree/explorer-v1.5.0
[1.4.0]: https://github.com/dusk-network/explorer/tree/explorer-v1.4.0
[1.3.3]: https://github.com/dusk-network/explorer/tree/explorer-v1.3.3
[1.3.2]: https://github.com/dusk-network/explorer/tree/explorer-v1.3.2
[1.3.1]: https://github.com/dusk-network/explorer/tree/explorer-v1.3.1
[1.3.0]: https://github.com/dusk-network/explorer/tree/explorer-v1.3.0
[1.2.0]: https://github.com/dusk-network/explorer/tree/explorer-v1.2.0
[1.1.1]: https://github.com/dusk-network/explorer/tree/explorer-v1.1.1
[1.1.0]: https://github.com/dusk-network/explorer/tree/explorer-v1.1.0
[1.0.1]: https://github.com/dusk-network/explorer/tree/explorer-v1.0.1
[1.0.0]: https://github.com/dusk-network/explorer/tree/explorer-v1.0.0
[0.3.0]: https://github.com/dusk-network/explorer/tree/explorer-0.3.0
[0.2.0]: https://github.com/dusk-network/explorer/tree/explorer-0.2.0
[0.1.0]: https://github.com/dusk-network/explorer/tree/explorer-0.1.0
