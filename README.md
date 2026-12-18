# One Byte Pass, Late Mod-97: Bulk IBAN Validator

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/linjiangyu52-coder/makefun-iban-validator-p485/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/linjiangyu52-coder/makefun-iban-validator-p485/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the make.fun competition
[Fastest Bulk IBAN Checksum Validator in Node](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9).

`main.ts` (plain JavaScript, Node standard library only) reads the one
`/input/<id>.in` file and writes `/output/<id>.out`, one answer per input
line: `<CC> VALID` or `<CC> INVALID`, with `XX INVALID` when the first two
non-space characters are not both ASCII letters. Spaces are stripped and
letters upper-cased as bytes arrive; a line is valid iff it is then 15..34
characters, matches `/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, and its ISO 13616
rearrangement is 1 mod 97.

The rearrangement is folded into a single byte pass: the first four
characters expand to six decimal digits, so the rearranged value is
`tail * 10^6 + head` and `10^6 mod 97 = 27`, which lets head and tail be
accumulated incrementally with the tail reduced mod 97 only past 10^7 — no
strings, no regex, no BigInt. A line whose answer is already decided (bad
leading letters, a letter in the check digits, punctuation, a 35th
character) is answered immediately and its remainder skipped with the
buffer's native `indexOf`. Answers go straight into a preallocated buffer.

Verified against the competition's three public examples (brief, edges and
the ~95,000-line practice test) byte for byte, plus a 20,000-line randomized
cross-check against a direct implementation of the rule.

## License

MIT
